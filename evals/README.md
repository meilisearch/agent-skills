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

The goal is to compare an agent **with** the skill and **without** it on the same prompts, then grade each answer against `expectations`.

With Claude Code and the skill-creator skill installed, ask:

```text
Run the evals in evals/meilisearch/evals.json against skills/meilisearch, with and without the skill, and grade them.
```

Manual run with Claude Code in headless mode, from the repository root:

```bash
PROMPT="$(jq -r '.evals[0].prompt' evals/meilisearch/evals.json)"
RUN="$(mktemp -d)"
mkdir -p "$RUN/without" "$RUN/with/.claude/skills"
cp -r skills/meilisearch "$RUN/with/.claude/skills/"

(cd "$RUN/without" && claude -p "$PROMPT" > ../without-skill.md)
(cd "$RUN/with" && claude -p "$PROMPT" > ../with-skill.md)
echo "Answers in $RUN"
```

Skills installed in `~/.claude/skills` or through plugins also load in both runs. Disable them first for a clean comparison.

Then check each answer against the `expectations` list.

## Writing good evals

- Write prompts the way users ask, including vague ones.
- Make each expectation a single statement that can be checked as true or false.
- Cover the mistakes agents make without the skill. Those are the reason the skill exists.
