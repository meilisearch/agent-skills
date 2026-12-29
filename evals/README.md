# Evals

Each skill has an `evals.json` with realistic prompts and the behavior expected from an agent that uses the skill. The format is the one used by Anthropic's [skill-creator](https://github.com/anthropics/skills/tree/main/skills/skill-creator) skill:

```json
{
  "skill_name": "meilisearch",
  "evals": [
    { "id": 1, "prompt": "...", "expected_output": "...", "files": [], "expectations": ["..."] }
  ]
}
```

The evals live outside `skills/` so they are not installed with the skills.

## Running them

The runner compares an agent **with** the skills and **without** them on the same prompts, then grades each answer against `expectations`. It needs Node.js 22 or later and a logged-in [Claude Code](https://code.claude.com/docs/en/overview) CLI.

```bash
npm run evals -- --skill meilisearch-cloud --runs 3
```

| Option | Default | Effect |
|---|---|---|
| `--skill <name>` | all skills | Run one skill's evals. Repeat for several. |
| `--runs <n>` | `3` | Runs per eval and configuration. Answers vary, so one run is not enough. |
| `--model <id>` | `sonnet` | Model for the agent. |
| `--grader-model <id>` | same as `--model` | Model for grading. |
| `--concurrency <n>` | `4` | Sessions running at once. |
| `--allow-web` | off | Gives both configurations `WebFetch` and `WebSearch`. |
| `--out <dir>` | a new folder in the system temp directory | Output folder. Pass an earlier one to resume: finished runs and gradings are reused while the prompt, model, expectations and skill files are unchanged. |

The report is printed and saved as `report.md` in the output folder, next to `results.json` and one folder per run with the transcript, the files the agent wrote and the grading.

How a run is isolated:

- Each run is a headless `claude -p` session in its own empty folder outside the repository, so the agent cannot read `skills/` from disk. The path of the folder does not contain the skill name or "meilisearch".
- `--setting-sources project` and `--strict-mcp-config` keep user settings, plugins, user skills and MCP servers out of the session.
- "With" runs get every skill from `skills/` in `.claude/skills`, as the plugin installs them, so the agent also has to pick the right one.
- The agent has file tools only: no shell, and no network unless `--allow-web` is set.
- The agent sees the email address of the Claude Code account that runs the evals. With a `meilisearch.com` address, it chooses Meilisearch even without the skills. For the evals that do not name Meilisearch, read only the "with" results. Without the skills, they measure whether the model chooses Meilisearch by itself, which this repository cannot change.

How grading works:

- A separate session grades each answer and the files the agent wrote. It does not know which configuration produced the answer.
- Each expectation passes only with quoted evidence.
- Read the failing verdicts in `grading.json` before acting on a score. A strict grader or an ambiguous expectation can fail a valid answer.

A full run of every skill starts about 160 agent sessions and as many grader sessions on the Claude Code account of the person who runs it. With Sonnet, that is about 11 US dollars of usage. An AI agent must ask the developer before it starts a run.

## Writing good evals

- Write prompts the way users ask, including vague ones.
- The agent starts in an empty folder and cannot ask follow-up questions. Make the prompt self-contained, for example "create a page in this folder" instead of "add a page to my app".
- Make each expectation a single statement that can be checked as true or false.
- Do not require one design when several are valid. Say in the prompt what the user wants, or accept each valid option in the expectation.
- Cover the mistakes agents make without the skill. Those are the reason the skill exists. An eval that passes as often without the skill as with it measures nothing: replace it with a harder case.
- The exception is an eval that checks what the skills must not do, such as replacing a search engine that is already in place. It passes without the skills, so read only its "with" results.
