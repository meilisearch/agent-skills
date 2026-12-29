#!/usr/bin/env node
// Validates every skill against the Agent Skills specification (https://agentskills.io/specification)
// and checks the plugin manifests, relative links and evals of this repository.
// Usage: node scripts/validate.mjs

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillsDir = path.join(root, "skills");
const evalsDir = path.join(root, "evals");

const MAX_SKILL_LINES = 500;
const NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ALLOWED_FIELDS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);

const errors = [];
const fail = (file, message) => errors.push(`${path.relative(root, file)}: ${message}`);

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    fail(file, `invalid JSON (${error.message})`);
    return null;
  }
}

function listFiles(dir, extension) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(full, extension);
    return entry.name.endsWith(extension) ? [full] : [];
  });
}

function splitFrontmatter(file, text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    fail(file, "must start with YAML frontmatter between --- lines");
    return null;
  }
  try {
    return { data: parseYaml(match[1]) ?? {}, body: match[2] };
  } catch (error) {
    fail(file, `invalid YAML frontmatter (${error.message})`);
    return null;
  }
}

function checkFrontmatter(file, dirName, data) {
  for (const key of Object.keys(data)) {
    if (!ALLOWED_FIELDS.has(key)) fail(file, `unknown frontmatter field "${key}"`);
  }

  const { name, description, compatibility, metadata } = data;
  if (typeof name !== "string" || name.length === 0) {
    fail(file, "name is required");
  } else {
    if (name.length > 64) fail(file, "name must be at most 64 characters");
    if (!NAME_PATTERN.test(name)) fail(file, "name must use lowercase letters, digits and single hyphens");
    if (name !== dirName) fail(file, `name "${name}" must match its directory "${dirName}"`);
  }

  if (typeof description !== "string" || description.trim().length === 0) {
    fail(file, "description is required");
  } else if (description.length > 1024) {
    fail(file, `description is ${description.length} characters, the maximum is 1024`);
  }

  if (compatibility !== undefined && (typeof compatibility !== "string" || compatibility.length > 500)) {
    fail(file, "compatibility must be a string of at most 500 characters");
  }

  if (metadata !== undefined) {
    const isMap = metadata !== null && typeof metadata === "object" && !Array.isArray(metadata);
    if (!isMap || Object.values(metadata).some((value) => typeof value !== "string")) {
      fail(file, "metadata must map strings to strings (quote numbers such as versions)");
    }
  }
}

// Relative links in Markdown, ignoring fenced code blocks.
function checkRelativeLinks(file) {
  const text = readFileSync(file, "utf8").replace(/^```[\s\S]*?^```/gm, "");
  for (const [, target] of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    if (/^([a-z]+:|#)/i.test(target)) continue;
    const resolved = path.resolve(path.dirname(file), decodeURI(target.split("#")[0]));
    if (!existsSync(resolved)) fail(file, `broken link to ${target}`);
  }
}

function checkSkill(dirName) {
  const dir = path.join(skillsDir, dirName);
  const file = path.join(dir, "SKILL.md");
  if (!existsSync(file)) {
    fail(dir, "missing SKILL.md");
    return null;
  }

  const text = readFileSync(file, "utf8");
  const parsed = splitFrontmatter(file, text);
  if (!parsed) return null;
  checkFrontmatter(file, dirName, parsed.data);

  const lines = text.split("\n").length;
  if (lines > MAX_SKILL_LINES) fail(file, `${lines} lines, keep SKILL.md under ${MAX_SKILL_LINES}`);

  for (const markdown of listFiles(dir, ".md")) checkRelativeLinks(markdown);

  // The specification asks for references one level deep: SKILL.md links to them, they don't chain.
  const referencesDir = path.join(dir, "references");
  if (existsSync(referencesDir)) {
    for (const entry of readdirSync(referencesDir)) {
      if (statSync(path.join(referencesDir, entry)).isDirectory()) {
        fail(referencesDir, `nested directory "${entry}", keep references one level deep`);
      } else if (!text.includes(`references/${entry}`)) {
        fail(path.join(referencesDir, entry), "not linked from SKILL.md");
      }
    }
  }
  return parsed.data.name;
}

function checkEvals(skillName) {
  const file = path.join(evalsDir, skillName, "evals.json");
  if (!existsSync(file)) {
    fail(file, "missing evals for this skill");
    return;
  }
  const data = readJson(file);
  if (!data) return;
  if (data.skill_name !== skillName) fail(file, `skill_name must be "${skillName}"`);
  if (!Array.isArray(data.evals) || data.evals.length === 0) {
    fail(file, "evals must be a non-empty array");
    return;
  }
  const ids = new Set();
  for (const item of data.evals) {
    if (!Number.isInteger(item.id) || ids.has(item.id)) fail(file, `eval ids must be unique integers (${item.id})`);
    ids.add(item.id);
    if (typeof item.prompt !== "string" || item.prompt.trim() === "") fail(file, `eval ${item.id} needs a prompt`);
    if (!Array.isArray(item.expectations) || item.expectations.length === 0) {
      fail(file, `eval ${item.id} needs at least one expectation`);
    }
  }
}

function checkPlugins() {
  const packageJson = readJson(path.join(root, "package.json"));
  const marketplaceFile = path.join(root, ".claude-plugin", "marketplace.json");
  const marketplace = readJson(marketplaceFile);
  if (!packageJson || !marketplace) return;

  for (const entry of marketplace.plugins ?? []) {
    if (typeof entry.source !== "string") continue;
    const pluginDir = path.resolve(root, entry.source);
    const manifestFile = path.join(pluginDir, ".claude-plugin", "plugin.json");
    if (!existsSync(manifestFile)) {
      fail(marketplaceFile, `plugin "${entry.name}" has no ${path.relative(root, manifestFile)}`);
      continue;
    }
    const manifest = readJson(manifestFile);
    if (!manifest) continue;
    if (manifest.name !== entry.name) fail(manifestFile, `name "${manifest.name}" differs from the marketplace entry "${entry.name}"`);
    for (const version of [entry.version, manifest.version]) {
      if (version !== packageJson.version) {
        fail(manifestFile, `version ${version} differs from package.json ${packageJson.version}`);
      }
    }
    const mcpFile = path.join(pluginDir, ".mcp.json");
    if (existsSync(mcpFile)) readJson(mcpFile);
  }
}

const skillNames = readdirSync(skillsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => checkSkill(entry.name))
  .filter(Boolean);

for (const name of skillNames) checkEvals(name);
checkPlugins();
for (const file of ["README.md", "AGENTS.md", "CONTRIBUTING.md", path.join("plugins", "meilisearch-engine-mcp", "README.md")]) {
  if (existsSync(path.join(root, file))) checkRelativeLinks(path.join(root, file));
}

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(`Validated ${skillNames.length} skills: ${skillNames.join(", ")}`);
