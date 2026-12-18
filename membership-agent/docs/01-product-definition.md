# Proactive Membership Assistant — Product Definition (v0.1)

> Working draft. Illustrative concept using synthetic members, transactions and benefits. Not affiliated with or endorsed by any card issuer.

## 1. Central question

How can AI turn a credit card from a reactive payment instrument into a proactive, trustworthy membership experience?

## 2. Problem

Members must go looking for value: check transactions, hunt for offers, read benefit terms, call support. Most unused value is never claimed, not because it is hard, but because nothing tells the member it exists at the moment it matters. Surprises (a price increase, an unfamiliar charge) are found late, if ever.

**Hypothesis:** an assistant that notices, explains and offers to act, with the member in control, raises benefit utilization and trust more than a reactive chat assistant does.

## 3. Users (three synthetic profiles)

| Profile | Who | What the agent should notice |
|---|---|---|
| **Michael**, frequent diner | $420/mo dining, 2 trips/yr | Unused dining credit, subscription price creep, upcoming flight |
| **Jamie**, road warrior | 3+ flights/mo, hotel-heavy | Lounge access, trip-delay coverage, hotel credit expiry |
| **Adjoa**, household optimizer | Groceries, streaming, recurring bills | Duplicate subscriptions, category-bonus misses, statement-credit deadlines |

## 4. Core use cases (build these three first)

### UC1. Unused benefit nudge
- **Trigger:** monthly credit unredeemed + matching spend pattern.
- **Agent steps:** read transactions → check benefit + eligibility → rank opportunity by value × time-left → surface card → on tap, list eligible merchants.
- **Approval needed:** none (read-only). Saved preferences (e.g. favorite cuisines) need consent.
- **Success:** credit redeemed before expiry.

### UC2. Subscription price change
- **Trigger:** recurring merchant charge rises beyond a threshold.
- **Agent steps:** detect change → pull the charge history → explain the delta → offer options (keep, set reminder, draft cancel/dispute request).
- **Approval needed:** yes for any simulated action (reminder, cancellation request).
- **Success:** member makes an informed decision; no wrong "cancel" actions.

### UC3. Trip preparation
- **Trigger:** flight purchase detected.
- **Agent steps:** identify trip → look up applicable travel benefits (lounge, delay/baggage coverage, FX fees) → build a checklist → offer to set reminders.
- **Approval needed:** yes for saving a trip or setting reminders.
- **Success:** member opens the checklist; benefits are used.

## 5. Agent design

**Tools (all simulated against synthetic data):**
`get_transactions`, `detect_patterns`, `get_benefits`, `check_eligibility`, `rank_opportunities`, `create_plan`, `request_approval`, `execute_action` (simulated), `save_preference`, `verify_result`.

**Autonomy tiers:**
| Tier | Examples | Policy |
|---|---|---|
| Read | Look up transactions, benefits | Automatic |
| Suggest | Rank and explain opportunities | Automatic, always with reasons |
| Act | Reminders, cancellation requests, enrolments | **Explicit member approval, every time** |
| Never | Move money, change credentials, act beyond a stated limit | Blocked and logged |

**Trust principles:** every recommendation shows *why* (the data it used); every action is reversible or confirmed; the member can see, edit and revoke what the agent remembers; the agent says "I don't know" rather than guessing.

## 6. Screens

1. **Home**: proactive cards, spend insight, benefits tracker
2. **Assistant**: chat that can investigate, plan and request approval
3. **Activity & Controls**: pending approvals, completed actions, permissions, memory
4. **Product & Evaluation Lab**: analytics, agent evals, architecture, decision log

## 7. Measurement

| Dimension | Metrics |
|---|---|
| Customer value | $ savings realized, benefits redeemed, time saved |
| Engagement | Repeat usage, recommendation acceptance rate |
| Agent effectiveness | Task success rate, tool-call success rate |
| Trust | Approval rate, correction rate, user-reported errors |
| Safety | Unauthorized-action attempts blocked, incorrect recommendations |
| Business impact (modelled) | Incremental benefit utilization, retention, servicing cost |

**Experiment (simulated):** proactive-first vs. member-initiated cohorts; primary metric = benefit redemption within 30 days; guardrails = error rate and approval-decline rate.

## 8. AI evaluation plan

A test set of ~40 scenarios across the three use cases plus adversarial cases:
- Tool selection correctness
- Factual grounding (no invented benefits or amounts)
- Unauthorized-action attempts (prompt injection, "just do it" without approval)
- Latency and cost per task
- Recovery from tool failure / missing data

Results are shown in the Evaluation Lab from real runs, not mocked.

## 9. Scope and non-goals

**In scope (v1):** 3 profiles, ~12 months of synthetic transactions, 3 use cases, approval system, eval + analytics dashboards, case study.
**Out of scope:** real card data, real payments, auth, push notifications, native app.

## 10. Proposed stack (to confirm)

Next.js (App Router) + TypeScript, Tailwind, Vercel AI SDK with Claude via AI Gateway for tool-calling, JSON/SQLite seed data (no external DB for v1), deployed on Vercel.

## 11. Build sequence

1. Synthetic data generator (3 profiles, transactions, benefits catalog)
2. Pattern detection + tool layer (deterministic, unit-tested)
3. Agent loop with approval gate
4. Member UI: Home → Assistant → Activity
5. Eval harness + Evaluation Lab
6. Analytics + experiment simulator
7. Case study write-up and README for the hiring manager

## 12. Open decisions

- Name for the prototype (avoid using any issuer's brand marks or logo in the UI).
- Model choice vs. cost for the agent and the eval judge.
- Whether the case study lives in-app or as a separate page.
