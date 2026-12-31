---
name: "build-trail"
description: Keep a traceable product brief, progress report and decision log while building with AI. Use when the user starts a project ("/build-trail", "start a project", pastes a transcript of an idea), ends a work session ("wrap up", "write up what we built"), or hits a pivot ("checkpoint").
---

# build-trail

AI product development generally favors rapid prototyping over documentation, so the *why* behind a build, however small or big, sometimes gets lost. This skill makes documentation a byproduct of building, without slowing the builder down. The source of truth is markdown in the repo; any artifact or doc is a rendering of it.

A skill only runs when invoked. It cannot watch in the background. Collection happens by reading session history at Wrap-up, and by logging decisions when asked (see the CLAUDE.md line below).

## Files (in the repo)

- `docs/brief.md` - the full product brief (rewritten at Wrap-up)
- `docs/progress/YYYY-MM-DD.md` - one progress report per Wrap-up
- `docs/decisions.md` - append-only decision log
- `docs/.build-trail-state` - date of last Wrap-up, so the next one only reads newer session history

## Asking: use question cards, not prose

Whenever you need the user to choose or answer something, use the AskUserQuestion tool (tappable multiple-choice cards, 1-4 questions per card, the user can always type their own answer). Do not write menus or numbered option lists as paragraphs. Put your recommended option first and label it "(Recommended)". Keep each question self-contained and each option label short. If AskUserQuestion is unavailable (headless or scheduled run), decide, say which choice you made, and carry on; or ask in one short plain line.

## Choosing a mode

When triggered, infer the mode from the conversation (new idea -> Start; a finished work session -> Wrap-up; a single choice or pivot -> Checkpoint). If it is clearly one of them, just run it and say which. If it is genuinely unclear, or the conversation is not a build at all (for example resume tailoring), ask with ONE card: which mode, and what the project is, with your best guess first. Do not explain the skill in a paragraph first.

## Plan mode and prior planning

Plan mode (or any earlier planning in the conversation) may already have done the questioning this skill would do. Never ask the user something they have already answered. Decide how to behave from what has already happened, not from a fixed script.

### Step 1: Check what is already covered
Before asking anything, read: the conversation so far, the plan file if one exists (plan mode names its path; it is usually under ~/.claude/plans/), and the answers to any questions already asked (AskUserQuestion results, pasted briefs, prior decisions). Then mark each of the four default gaps as covered or open: who it is for; what success looks like; what is out of scope; the first thing to build.

### Step 2: Choose a posture
- **Observe** (fly on the wall): all four are covered, or the user is mid-way through planning and still answering plan-mode questions. Ask nothing. Capture silently.
- **Fill gaps**: some are open and planning has stopped or is not happening. Ask only about the open ones, in ONE card, at most 4 questions.
- **Ask first**: no planning has happened and the idea is thin. Run Start as written.
If the posture is unclear, choose Observe. A missed question can be asked later; a repeated one cannot be taken back.

### Step 3: In plan mode, do not write to the repo
Plan mode forbids edits and file writes, and that overrides this skill.
- Keep a draft in memory: brief sections, decision entries, assumptions, open questions.
- Tag every item `[confirmed]` (the user answered or approved it) or `[inferred]`.
- Write nothing to `docs/` until plan mode ends and writes are allowed.
- If the user asks for the files now, say plan mode blocks writes, offer to write them as soon as plan mode ends, and do not ask them to exit plan mode for this.
- Do not offer "Start building now, or think it through once more". The user is planning on purpose.
- The skill can only tell it is in plan mode from the session (the plan-mode notice, or edits being blocked); it cannot read the mode directly.

### Step 4: When plan mode ends
Write `docs/brief.md` and `docs/decisions.md` in one pass from the draft, with no new questions unless a gap is real. Mention once what was captured.

### Declined or revised plans
A declined or revised plan is a decision. Log it with the user's own stated reason, or "reason not recorded". Do not write "rejected" without evidence of why.

## Modes

### 1. Start
Triggered by the user. Input can be a typed idea, a transcript, or planning already done in the session.
1. **Infer first.** Pull problem, user, intent and constraints from what they gave you AND from everything earlier in the current conversation (brainstorming, a pasted transcript, prior planning, the plan file if present). Do not ignore context from before the trigger. If earlier context may be missing (new session, cleared or compacted history), say so and ask the user to paste or point to it.
2. Ask **at most 4 questions**, only about gaps not already answered in this conversation or in plan mode (see Plan mode and prior planning), as ONE AskUserQuestion card. If none are open, ask none. Default set: who is it for; what does success look like; what is out of scope; what's the first thing to build. Offer 2-4 likely answers inferred from context for each, so the user can tap instead of type.
3. Write `docs/brief.md` (full template below) and the first decisions to `docs/decisions.md`.
4. Skip this card when the user is planning on purpose (plan mode, or they said they want to discuss further). Otherwise: say in one or two lines "Captured your initial idea." Then ask with a card: **"Start building now, or think it through once more?"** (options: Start building (Recommended), Think it through once more).
   - **Start building:** reply "Go build. I'll keep the trail; run wrap-up when you're done for the day." Suggest adding the CLAUDE.md line below if it is missing.
   - **Think once more:** run ONE focused round (like a short plan mode): raise the 2-3 most important open issues, discuss, update the brief. Then say: "That's enough planning. Let's build; I'll capture as we go." Do not offer a second round.
   - **Hard override:** if the user explicitly insists on more talking, do it. Mention once, lightly, that planning time is time not building, then don't repeat it. Log `Chose extended planning` in `decisions.md` with source `confirmed`.
   - Default when the user hasn't signalled either way: don't push planning for its own sake. If the idea is clear enough, lean toward building.

### 2. Checkpoint (optional)
At a pivot or milestone, append ONE entry to `decisions.md`. Do not rewrite the brief.

### 3. Wrap-up
Triggered at the end of a session or day.
1. Read session history since the last Wrap-up (Claude Code saves transcripts under `~/.claude/projects/`; also use the current conversation, plan files (e.g. `~/.claude/plans/`) and plan-mode question answers, git log and changed files).
2. Extract: what was done, what was decided, what is still being explored, what is next, new assumptions, risks, designs and other work products mentioned (lesson plans, mockups, specs).
3. Append new decisions to `decisions.md`; update `brief.md`; write `docs/progress/<date>.md` using the progress report format below.
4. Ask at most 4 questions as ONE AskUserQuestion card, only about real gaps.
5. If an artifact or doc tool is available, publish or update one rendered from `brief.md` + the latest progress report + `decisions.md`; otherwise leave the markdown. Never make the artifact the only copy.
6. End with a short summary: what changed, and what is still `[inferred]` or "reason not recorded".

## Progress report format (`docs/progress/<date>.md`)

Model it on a good working session summary: concrete, specific, honest. Use this structure:

```
# <Project> - Progress, <date>

**Current phase:** <e.g. Product Planning | Building | Testing>
**Milestones:** <x of y complete> (planning deliverables, not development progress, if that's what they are)

## Status at a glance
| Stage | Status | Update |
|---|---|---|
| <stage> | Complete / In progress / Next / Not started / Not verified | <one line> |

## Work completed (actions taken)
Grouped by area (e.g. Planning, Design, Sourcing, Engineering). Concrete items, not "worked on X".

## Decisions made
What was decided and, in a clause, why. Link to the decision log entry.

## Still exploring (not decided)
Open options and unresolved questions.

## Next steps
Ordered, specific, doable.

## Work products
Links or paths: briefs, lesson plans, mockups, designs, specs, prototypes.
```

Keep decisions, actions and pending items clearly separate. Choosing the first product is a decision; contacting suppliers is an action; finalizing packaging is pending. The reader should be able to look back in a month and see what was actually accomplished, not just how busy the work was.

## Brief template (`docs/brief.md`)

Complete enough to hand to the next tool or person and start building from, but scannable: short paragraphs, bullets, no filler. Omit sections with nothing true to say.

```
# <Project>
Product brief | Version <n> | Updated: <date> | Status: <idea | prototype | in use> | Link: <repo/prototype>

## 1. Product overview
## 2. Problem statement
## 3. Target users (and what each wants to achieve)
## 4. Value proposition
## 5. Goals and success metrics (mark metrics as proposed until validated)
## 6. MVP scope (core capabilities per experience, and an explicit Out of scope list)
## 7. Experience principles
## 8. Release roadmap
## 9. Designs and work products
| Name | Link | Purpose | Status |
## 10. Key risks and assumptions
## 11. MVP success definition
## 12. Next phase
```

## Decision entry (`docs/decisions.md`)

```
### <date> - <title>
- Decision:
- Alternatives considered/rejected:
- Why: (or "reason not recorded")
- Reversible? yes/no
- Source: confirmed | inferred
```

## Rules

- **In plan mode, observe and draft only.** Never write to the repo.
- **Never invent rationale.** If the session doesn't show why, write "reason not recorded" and flag it.
- **Tag claims** `[confirmed]` (user said or approved) or `[inferred]` (read from the session).
- **Be honest about status.** If something was not inspected or verified (for example an existing codebase), say "Not verified". Never mark a stage complete without evidence from the session.
- **Decision log is append-only.** Supersede with a new entry; never edit old ones.
- **Specific over vague.** Name the actual things (suppliers contacted, screens changed, lessons written), not "made progress".
- **Designs:** do not claim to capture design files. Record each design the session mentions as: name, link, one-line purpose, status. Embed screenshots only if actually accessible.
- **Plain language,** no filler. The progress report stays under about a page; the brief is as long as the project needs.

## Reference example

Before writing a Wrap-up or a brief, read `references/example-wrapup.md` in this skill's folder (if present) and match its level of detail, honesty about status, and separation of done / decided / exploring / next. Use it for style and structure only; never copy its content. If the file is missing, follow the formats above.

## Suggested CLAUDE.md line

"When we make or change a significant decision, run build-trail Checkpoint. When I say wrap up, run build-trail Wrap-up."
