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

## Releasing

For maintainers. The Claude plugin directory follows the `plugin` branch, which the `Plugin branch` workflow builds from `main`. A release does not need a new submission.

1. Open a pull request that raises the version in `package.json`, `package-lock.json`, `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and gives `CHANGELOG.md` a heading for that version. `npm run validate` fails when the versions differ.
2. Merge the pull request into `main`.
3. Create the tag `vX.Y.Z` on `main`, with `git tag` or with a GitHub release. The workflow updates the `plugin` branch, and the directory checks the new commit and publishes it.

The workflow fails, and the `plugin` branch does not change, when the tag differs from the version in `plugin.json`, or when the plugin files changed but the version did not. Installed copies of the plugin compare versions to find an update, so a release without a new version would not reach them. To repair a failed release, raise the version on `main` and create a new tag.

## Pull request checklist

- [ ] Facts checked against the current docs, OpenAPI files or SDK source
- [ ] `npm run validate` passes
- [ ] Evals added or updated when behavior changes
- [ ] No secrets, real keys or private data
- [ ] `CHANGELOG.md` updated
