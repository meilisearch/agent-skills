# Working in this repository

This repository publishes the official Meilisearch Agent Skills. It is public: everything committed here is read by users and loaded into their AI agents.

## Layout

- `skills/<name>/SKILL.md`: one skill per folder. Optional `references/` holds detail loaded on demand.
- `evals/<name>/evals.json`: test prompts and expectations for each skill, in the skill-creator format.
- `.claude-plugin/marketplace.json` and `.claude-plugin/plugin.json`: the Claude Code marketplace and the `meilisearch` plugin, which serves `skills/`.
- `scripts/validate.mjs`: run with `npm run validate` after every change.

## Rules for skills

Format (from the [Agent Skills specification](https://agentskills.io/specification), enforced by the validator):

- `name`: 1 to 64 characters, lowercase letters, digits and single hyphens, identical to the folder name.
- `description`: at most 1024 characters. Say what the skill does **and** when to use it, with the words users actually type. The description decides whether an agent loads the skill, so avoid overlap with the other skills.
- Only `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools` are allowed in the frontmatter. `metadata` values must be strings.
- Keep `SKILL.md` under 500 lines. Move detail to `references/*.md`, link each one from `SKILL.md`, and keep them one level deep.

Content:

- **Every fact must be verified** against the current Meilisearch docs (https://www.meilisearch.com/docs/llms.txt, pages available as `.md`), the OpenAPI files, or SDK source code. Do not write API names, defaults or limits from memory.
- Put judgment in the skill: rules, pitfalls, decisions, safe defaults. Link to the docs for exhaustive reference instead of copying it.
- Start each skill with the rules that always apply, then a working example, then pointers to references.
- Code examples must run as written. Read URLs and keys from environment variables. Never show a master or admin key in front-end code.
- Ask the agent to confirm with the user before actions that cost money, delete data or break running applications.
- Update `metadata.meilisearch-version` when content is checked against a newer Meilisearch release.
- No secrets, customer names, internal URLs or internal process details.

Writing style: short sentences, active voice, one idea per sentence, tables for reference data. Write for an agent that will act on every sentence.

## Changing a skill

1. Edit the skill and its references.
2. Add or update evals in `evals/<name>/evals.json` when behavior should change.
3. Run `npm run validate`.
4. Run the evals with and without the skill when the change is significant: `npm run evals -- --skill <name>` (see `evals/README.md`). Ask the developer before you start a run: it starts many Claude Code sessions on their account.

## Versions

`package.json`, `.claude-plugin/plugin.json` and the marketplace entry share one version. The validator fails when they differ. Record changes in `CHANGELOG.md`.

## Plugin branch

The Claude plugin directory follows the `plugin` branch, not `main`. The `.github/workflows/plugin-branch.yml` workflow rebuilds it on each `v*` tag with `.claude-plugin/plugin.json`, `.claude-plugin/icon.png`, `skills/`, `README.md` and `LICENSE` only. Never commit on this branch by hand. Keep `skills/` free of code files, binaries and links to files outside `skills/`: the directory refuses them.
