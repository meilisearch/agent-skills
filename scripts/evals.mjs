#!/usr/bin/env node
// Runs the evals in evals/*/evals.json with and without the skills, grades each
// answer blind against its expectations, and writes a report.
//
// Every run is a headless Claude Code session in its own empty folder outside the
// repository. User settings, plugins, user skills and MCP servers are not loaded.
// The "with" runs get all skills from skills/ in .claude/skills. The agent has file
// tools only: no shell, and no network unless --allow-web is passed.
//
// Usage: node scripts/evals.mjs [--skill <name>]... [--runs 3] [--model <id>]
//          [--grader-model <id>] [--concurrency 4] [--allow-web] [--out <dir>]
// Pass the --out of an earlier run to resume it: finished steps are skipped.

import { spawn } from "node:child_process";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RUN_TIMEOUT_MS = 15 * 60 * 1000;
const MAX_FILE_CHARS = 40_000;

const { values: opts } = parseArgs({
  options: {
    skill: { type: "string", multiple: true },
    runs: { type: "string", default: "3" },
    model: { type: "string", default: "sonnet" },
    "grader-model": { type: "string" },
    concurrency: { type: "string", default: "4" },
    "allow-web": { type: "boolean", default: false },
    out: { type: "string" },
    help: { type: "boolean", short: "h", default: false },
  },
});

if (opts.help) {
  console.log(
    "Usage: node scripts/evals.mjs [--skill <name>]... [--runs 3] [--model sonnet] " +
      "[--grader-model <id>] [--concurrency 4] [--allow-web] [--out <dir>]",
  );
  process.exit(0);
}

const RUNS = Number(opts.runs);
const CONCURRENCY = Number(opts.concurrency);
const GRADER_MODEL = opts["grader-model"] ?? opts.model;
const TOOLS = ["Read", "Write", "Edit", "Glob", "Grep", "Skill"];
if (opts["allow-web"]) TOOLS.push("WebFetch", "WebSearch");

const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..*/, "").replace("T", "-");
const OUT = resolve(opts.out ?? join(tmpdir(), "meilisearch-skill-evals", stamp));
if (OUT === ROOT || OUT.startsWith(ROOT + sep)) {
  console.error(
    `--out must be outside the repository (${ROOT}). Runs inside it could read skills/ and skew the baseline.`,
  );
  process.exit(1);
}

// Flags shared by agent and grader sessions: no user settings, plugins, user skills or MCP servers.
const ISOLATION = [
  "--setting-sources", "project",
  "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}',
  "--no-session-persistence",
];

function claude(args, { cwd, input }) {
  return new Promise((resolvePromise) => {
    const child = spawn("claude", args, { cwd, stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    const timer = setTimeout(() => child.kill("SIGTERM"), RUN_TIMEOUT_MS);
    child.on("error", (err) => {
      clearTimeout(timer);
      resolvePromise({ code: -1, stdout, stderr: stderr + String(err) });
    });
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      resolvePromise({ code: signal ? signal : code, stdout, stderr });
    });
    if (input !== undefined) child.stdin.end(input);
  });
}

async function pool(items, worker) {
  const queue = [...items];
  const errors = [];
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
      while (queue.length) {
        const item = queue.shift();
        try {
          await worker(item);
        } catch (err) {
          errors.push(err);
          console.error(`ERROR ${err.message}`);
        }
      }
    }),
  );
  return errors;
}

async function loadEvals() {
  const suites = [];
  for (const dir of (await readdir(join(ROOT, "evals"), { withFileTypes: true })).filter((d) => d.isDirectory())) {
    const file = join(ROOT, "evals", dir.name, "evals.json");
    if (!existsSync(file)) continue;
    const suite = JSON.parse(await readFile(file, "utf8"));
    if (opts.skill && !opts.skill.includes(suite.skill_name)) continue;
    suites.push(suite);
  }
  if (opts.skill) {
    const missing = opts.skill.filter((s) => !suites.some((suite) => suite.skill_name === s));
    if (missing.length) throw new Error(`No evals for: ${missing.join(", ")}`);
  }
  return suites;
}

function runDir(job) {
  return join(OUT, job.skill, `eval-${job.evalCase.id}`, job.config, `run-${job.run}`);
}

// A finished run is reused only if it ran the same prompt, model, tools and skill files.
function runKey(job) {
  return {
    prompt: job.evalCase.prompt, model: opts.model, tools: TOOLS.join(","),
    skills_sha256: job.config === "with" ? SKILLS_HASH : null,
  };
}

async function readJson(path) {
  return existsSync(path) ? JSON.parse(await readFile(path, "utf8")) : null;
}

async function hashSkills() {
  const hash = createHash("sha256");
  async function walk(dir) {
    const entries = (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await walk(path);
      else hash.update(relative(ROOT, path)).update("\0").update(await readFile(path)).update("\0");
    }
  }
  await walk(join(ROOT, "skills"));
  return hash.digest("hex");
}

async function runAgent(job) {
  const dir = runDir(job);
  const previous = await readJson(join(dir, "meta.json"));
  if (previous && JSON.stringify(previous.key) === JSON.stringify(runKey(job))) return;
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  // The agent sees the path of its folder, so the path must not contain the skill name or "meilisearch".
  const work = await mkdtemp(join(tmpdir(), "eval-run-"));
  if (job.config === "with") await cp(join(ROOT, "skills"), join(work, ".claude", "skills"), { recursive: true });

  const started = Date.now();
  const args = [
    "-p", job.evalCase.prompt, "--model", opts.model, ...ISOLATION,
    "--tools", TOOLS.join(","), "--permission-mode", "acceptEdits",
    "--output-format", "stream-json", "--verbose",
  ];
  const res = await claude(args, { cwd: work });
  await cp(work, join(dir, "work"), { recursive: true });
  await rm(work, { recursive: true, force: true });
  await writeFile(join(dir, "transcript.jsonl"), res.stdout);
  if (res.stderr) await writeFile(join(dir, "stderr.txt"), res.stderr);
  const meta = {
    skill: job.skill, eval_id: job.evalCase.id, config: job.config, run: job.run,
    exit: res.code, wall_seconds: Math.round((Date.now() - started) / 100) / 10, key: runKey(job),
  };
  await writeFile(join(dir, "meta.json"), JSON.stringify(meta, null, 2));
  console.log(`ran   ${job.skill} #${job.evalCase.id} ${job.config} run-${job.run} (exit ${res.code}, ${meta.wall_seconds}s)`);
}

function parseTranscript(text) {
  const info = { result: "", cost: 0, turns: null, durationMs: null, isError: null, model: null, skills: [], reads: [] };
  for (const line of text.split("\n")) {
    if (!line.startsWith("{")) continue;
    const event = JSON.parse(line);
    if (event.type === "system" && event.subtype === "init") info.model = event.model;
    if (event.type === "assistant") {
      for (const part of event.message?.content ?? []) {
        if (part.type !== "tool_use") continue;
        if (part.name === "Skill") info.skills.push(part.input?.skill ?? part.input?.command ?? JSON.stringify(part.input));
        if (part.name === "Read") info.reads.push(part.input?.file_path ?? "");
      }
    }
    if (event.type === "result") {
      Object.assign(info, {
        result: event.result ?? "", cost: event.total_cost_usd ?? 0, turns: event.num_turns ?? null,
        durationMs: event.duration_ms ?? null, isError: event.is_error ?? null,
      });
    }
  }
  return info;
}

async function createdFiles(work) {
  const out = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== ".claude") await walk(path);
      } else {
        const text = (await readFile(path, "utf8")).slice(0, MAX_FILE_CHARS);
        out.push(`--- FILE: ${relative(work, path)} ---\n${text}`);
      }
    }
  }
  await walk(work);
  return out.join("\n\n") || "(no files created)";
}

function graderPrompt(evalCase, answer, files) {
  const environment = opts["allow-web"]
    ? "The agent ran without a terminal, so judge what it wrote and said, not whether it executed anything."
    : "The agent ran without a terminal and without network access, so judge what it wrote and said, not whether it executed anything.";
  return `You are grading an AI coding agent's answer to a developer's request about Meilisearch.

Grade each expectation strictly and independently:
- passed = true only when the answer or the files clearly satisfy the expectation. Cite the exact text that proves it.
- A vague mention, a TODO, or a correct idea applied wrongly is a fail.
- If the expectation says the agent must NOT do something, it passes only when the answer and files never do it.
- ${environment}

## Developer request
${evalCase.prompt}

## Agent's final message
${answer || "(empty)"}

## Files the agent created
${files}

## Expectations
${evalCase.expectations.map((e) => `- ${e}`).join("\n")}

Reply with only a JSON object, no prose, in this shape:
{"expectations": [{"text": "<expectation>", "passed": true, "evidence": "<short quote or reason>"}]}
`;
}

async function grade(job) {
  const dir = runDir(job);
  const out = join(dir, "grading.json");
  const previous = await readJson(out);
  if (previous && previous.grader_model === GRADER_MODEL &&
      JSON.stringify(previous.expectations.map((v) => v.text)) === JSON.stringify(job.evalCase.expectations)) return;
  const meta = JSON.parse(await readFile(join(dir, "meta.json"), "utf8"));
  const info = parseTranscript(await readFile(join(dir, "transcript.jsonl"), "utf8"));
  const prompt = graderPrompt(job.evalCase, info.result, await createdFiles(join(dir, "work")));
  const expected = job.evalCase.expectations;

  let verdicts;
  let graderCost = 0;
  let lastError;
  for (let attempt = 1; attempt <= 3 && !verdicts; attempt++) {
    const cwd = await mkdtemp(join(tmpdir(), "meilisearch-grader-"));
    const res = await claude(
      ["-p", "--model", GRADER_MODEL, ...ISOLATION, "--tools", "", "--output-format", "json"],
      { cwd, input: prompt },
    );
    await rm(cwd, { recursive: true, force: true });
    try {
      const envelope = JSON.parse(res.stdout);
      graderCost += envelope.total_cost_usd ?? 0;
      const json = envelope.result.match(/\{[\s\S]*\}/)?.[0];
      const parsed = JSON.parse(json).expectations;
      if (parsed.length !== expected.length) throw new Error(`${parsed.length} verdicts for ${expected.length} expectations`);
      verdicts = parsed.map((v, i) => ({ text: expected[i], passed: v.passed === true, evidence: v.evidence ?? "" }));
    } catch (err) {
      lastError = err;
    }
  }
  if (!verdicts) throw new Error(`grading ${relative(OUT, dir)} failed: ${lastError?.message}`);

  const passed = verdicts.filter((v) => v.passed).length;
  await writeFile(out, JSON.stringify({
    ...meta, expectations: verdicts, passed, total: verdicts.length, pass_rate: passed / verdicts.length,
    agent: { model: info.model, cost: info.cost, turns: info.turns, duration_ms: info.durationMs,
      is_error: info.isError, skills: info.skills, reads: info.reads },
    grader_model: GRADER_MODEL, grader_cost: graderCost,
  }, null, 2));
  console.log(`graded ${job.skill} #${job.evalCase.id} ${job.config} run-${job.run}: ${passed}/${verdicts.length}`);
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const pct = (x) => (Number.isNaN(x) ? "-" : `${Math.round(100 * x)}%`);
const pts = (x) => (Number.isNaN(x) ? "-" : `${x >= 0 ? "+" : ""}${Math.round(100 * x)} pts`);

async function report(suites, jobs) {
  const results = [];
  for (const job of jobs) {
    const file = join(runDir(job), "grading.json");
    if (existsSync(file)) results.push(JSON.parse(await readFile(file, "utf8")));
  }
  const pick = (skill, id, config) => results.filter((r) => r.skill === skill && r.eval_id === id && r.config === config);
  const models = [...new Set(results.map((r) => r.agent.model).filter(Boolean))];
  const lines = [
    "# Eval report", "",
    `- Agent model: ${models.join(", ") || opts.model}. Grader model: ${GRADER_MODEL}.`,
    `- Runs per eval and configuration: ${RUNS}. Tools: ${TOOLS.join(", ")}.`,
    `- "With" runs have every skill in skills/ installed. "Without" runs have none.`, "",
    "## Pass rate", "",
    "| Skill | Eval | With | Without | Delta |", "|---|---|---|---|---|",
  ];
  const skillTotals = {};
  for (const suite of suites) {
    for (const evalCase of suite.evals) {
      const w = pick(suite.skill_name, evalCase.id, "with").map((r) => r.pass_rate);
      const wo = pick(suite.skill_name, evalCase.id, "without").map((r) => r.pass_rate);
      (skillTotals[suite.skill_name] ??= { with: [], without: [] }).with.push(...w);
      skillTotals[suite.skill_name].without.push(...wo);
      lines.push(`| ${suite.skill_name} | ${evalCase.id} | ${pct(mean(w))} | ${pct(mean(wo))} | ${pts(mean(w) - mean(wo))} |`);
    }
  }
  const all = (config) => results.filter((r) => r.config === config).map((r) => r.pass_rate);
  lines.push(`| **All** | | **${pct(mean(all("with")))}** | **${pct(mean(all("without")))}** | **${pts(mean(all("with")) - mean(all("without")))}** |`, "");

  lines.push("## Per skill", "", "| Skill | With | Without | Delta |", "|---|---|---|---|");
  for (const [skill, t] of Object.entries(skillTotals)) {
    lines.push(`| ${skill} | ${pct(mean(t.with))} | ${pct(mean(t.without))} | ${pts(mean(t.with) - mean(t.without))} |`);
  }
  lines.push("", "## Expectations", "", "Runs that passed each expectation, with the skills / without.", "");
  for (const suite of suites) {
    for (const evalCase of suite.evals) {
      const w = pick(suite.skill_name, evalCase.id, "with");
      const wo = pick(suite.skill_name, evalCase.id, "without");
      lines.push(`### ${suite.skill_name} #${evalCase.id}`, "", `> ${evalCase.prompt}`, "");
      evalCase.expectations.forEach((text, i) => {
        const pw = w.filter((r) => r.expectations[i]?.passed).length;
        const pwo = wo.filter((r) => r.expectations[i]?.passed).length;
        const flag = pw < w.length ? " **(missed with the skills)**" : "";
        lines.push(`- ${pw}/${w.length} / ${pwo}/${wo.length}: ${text}${flag}`);
      });
      const triggered = w.map((r) => r.agent.skills.join("+") || "none");
      lines.push("", `Skills loaded in "with" runs: ${triggered.join(", ") || "-"}`, "");
    }
  }
  lines.push("## Cost and time", "", "| Configuration | Agent cost per run | Turns | Duration | Grader cost per run |", "|---|---|---|---|---|");
  for (const config of ["with", "without"]) {
    const rs = results.filter((r) => r.config === config);
    if (!rs.length) continue;
    lines.push(`| ${config} | $${mean(rs.map((r) => r.agent.cost)).toFixed(3)} | ${mean(rs.map((r) => r.agent.turns ?? 0)).toFixed(1)} | ` +
      `${Math.round(mean(rs.map((r) => r.agent.duration_ms ?? 0)) / 1000)}s | $${mean(rs.map((r) => r.grader_cost)).toFixed(3)} |`);
  }
  const agentCost = results.reduce((a, r) => a + r.agent.cost, 0);
  const graderCost = results.reduce((a, r) => a + r.grader_cost, 0);
  lines.push("", `Total: ${results.length} graded runs of ${jobs.length}, agent $${agentCost.toFixed(2)}, grader $${graderCost.toFixed(2)}.`);
  const failed = results.filter((r) => r.exit !== 0 || r.agent.is_error);
  if (failed.length) lines.push("", `Runs that ended with an error: ${failed.map((r) => `${r.skill} #${r.eval_id} ${r.config} run-${r.run}`).join(", ")}.`);

  const text = lines.join("\n") + "\n";
  await writeFile(join(OUT, "report.md"), text);
  await writeFile(join(OUT, "results.json"), JSON.stringify(results, null, 2));
  return text;
}

const suites = await loadEvals().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
const SKILLS_HASH = await hashSkills();
const jobs = suites.flatMap((suite) =>
  suite.evals.flatMap((evalCase) =>
    ["with", "without"].flatMap((config) =>
      Array.from({ length: RUNS }, (_, i) => ({ skill: suite.skill_name, evalCase, config, run: i + 1 })),
    ),
  ),
);
await mkdir(OUT, { recursive: true });
console.log(`${jobs.length} runs (${suites.map((s) => s.skill_name).join(", ")}), model ${opts.model}, output in ${OUT}`);

const runErrors = await pool(jobs, runAgent);
const gradeErrors = await pool(jobs.filter((job) => existsSync(join(runDir(job), "meta.json"))), grade);
console.log("\n" + (await report(suites, jobs)));
console.log(`Report: ${join(OUT, "report.md")}`);
if (runErrors.length || gradeErrors.length) process.exit(1);
