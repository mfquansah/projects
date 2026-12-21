# build-trail

A [Claude skill](https://docs.claude.com) that keeps a **product brief, a decision log and a progress report** while you build with AI, so the *why* behind what you built doesn't get lost.

Building with AI is fast. It's easy to end up with a working prototype and no record of why you chose one approach over another, what you left out on purpose, or what you never checked. This skill makes that record a by-product of building, instead of a document you write afterwards.

## What it does

It has three modes. It never runs in the background: you invoke it.

| Mode | When | What it writes |
|---|---|---|
| **Start** | You describe an idea | `docs/brief.md` and the first entries in `docs/decisions.md` |
| **Checkpoint** | A pivot or significant decision | One new entry in `docs/decisions.md` |
| **Wrap-up** | End of a session or day | Updates the brief, appends decisions, writes `docs/progress/<date>.md` |

The markdown files in your repo are the source of truth. Any page or document made from them is just a rendering.

## Rules it follows

- **Never invents a reason.** If the session doesn't show why something was decided, the entry says "reason not recorded".
- **Tags every claim** as *confirmed* (you said or approved it) or *inferred* (read from the session).
- **Is honest about status:** if something wasn't verified, it says "Not verified".
- **The decision log is append-only.** Changes are new entries that supersede old ones.
- **Doesn't repeat questions** you already answered in planning.

## Install

**Claude Code:** copy the skill folder into your skills directory.

```bash
mkdir -p ~/.claude/skills && cp -R skills/build-trail ~/.claude/skills/
```

(Or into `.claude/skills/` inside a single project to use it only there.) Then ask Claude to run it, for example: *"run build-trail Start"*, *"checkpoint this decision"* or *"wrap up"*.

**Claude.ai:** zip the `build-trail` folder and add it under Settings → Capabilities → Skills. Check Anthropic's current documentation for the exact steps, as they change.

Optional but useful: add this line to your project's `CLAUDE.md`:

> When we make or change a significant decision, run build-trail Checkpoint. When I say wrap up, run build-trail Wrap-up.

## What you get

```
docs/
  brief.md              # the full product brief, rewritten at each wrap-up
  decisions.md          # append-only log of decisions
  progress/
    2026-03-04.md       # one progress report per wrap-up
```

`skills/build-trail/references/example-wrapup.md` shows the level of detail a progress report should have, using a made-up project.

## Notes

- The skill asks questions with Claude Code's multiple-choice cards (the `AskUserQuestion` tool). Where that tool isn't available, it asks in one short line instead.
- It reads your session history and git log at wrap-up, so it works best when you keep working in the same project folder.
- This is a work in progress. Issues and suggestions are welcome.

## Licence

MIT. See [LICENSE](LICENSE). Fork it, change it, make it fit how you work.
