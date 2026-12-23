# Contributing

Thank you for helping improve the Meilisearch agent skills.

## Reporting a problem

Open an issue when a skill makes an agent do something wrong. Include:

- the skill and the agent you used (for example Claude Code or Cursor),
- the prompt,
- what the agent did and what it should have done,
- your Meilisearch version.

## Proposing a change

1. Fork the repository and create a branch.
2. Install the tooling: `npm install` (Node.js 22 or later).
3. Make your change, following the rules in [AGENTS.md](AGENTS.md).
4. Run `npm run validate`.
5. Open a pull request that explains the change and links to the docs or source code that back it.

## Proposing a new skill

Open an issue first describing:

- what the skill covers, and why the existing skills do not cover it,
- the prompts that should trigger it,
- two or three test prompts with the expected behavior.

Each new skill needs a folder in `skills/`, evals in `evals/<name>/evals.json`, and a line in the README table.

## Pull request checklist

- [ ] Facts checked against the current docs, OpenAPI files or SDK source
- [ ] `npm run validate` passes
- [ ] Evals added or updated when behavior changes
- [ ] No secrets, real keys or private data
- [ ] `CHANGELOG.md` updated
