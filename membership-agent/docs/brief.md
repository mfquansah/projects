# Proactive Membership Assistant
Product brief | Version 1 | Updated: 2026-12-17 | Status: idea (definition written, no code) | Link: not yet created

Tags: `[confirmed]` = you said or approved it. `[inferred]` = read from the session.

## 1. Product overview
A mobile-first web app that reimagines part of a credit card member app as a proactive, agentic membership experience. An LLM agent with tool calling reviews a synthetic member's spending and benefits, surfaces opportunities, and asks permission before performing simulated actions. [confirmed]

Three connected experiences, not just a chatbot: [confirmed]
- **Member Experience**: Home, AI Assistant, Activity & Controls.
- **Product Analytics Lab**: engagement, acceptance, task completion, customer value, experiments.
- **AI Evaluation Lab**: accuracy, tool selection, hallucinations, unauthorized actions, latency, cost, failure recovery.

## 2. Problem statement
Card experiences are reactive: members check transactions, hunt for offers, read benefit terms and call support. Value goes unclaimed and surprises (price increases, unfamiliar charges) are found late. [confirmed, from your concept]

Central question: how can AI transform a credit card from a reactive payment instrument into a proactive, intelligent membership experience? [confirmed]

## 3. Target users
- **Primary audience of the prototype:** the hiring manager (Jamie) reviewing your application for a Senior Product Manager, Agentic AI Experiences role. [confirmed]
- **Simulated end users:** three synthetic members: Michael (frequent diner), Jamie (road warrior), Adjoa (household optimizer). [confirmed: "three synthetic profiles"; names and personas for Priya and Dana are `[inferred]`]

## 4. Value proposition
For the member: notices unused value and surprises, explains why, and acts only with approval. For you: shows product strategy, agent design, measurement and AI reliability thinking in one working link. [inferred]

## 5. Goals and success metrics (proposed, not validated)
| Dimension | Metrics |
|---|---|
| Customer value | Savings realized, benefits redeemed, time saved |
| Engagement | Repeat usage, recommendation acceptance |
| Agent effectiveness | Task success rate, tool execution success |
| Trust | Correction rate, approval rate, user-reported errors |
| Safety | Unauthorized action attempts, incorrect recommendations |
| Business impact (modelled) | Incremental benefit utilization, retention, servicing cost |

Experiment: simulated proactive vs. member-initiated cohorts. [confirmed]

## 6. MVP scope
**In scope** [confirmed]
- Three synthetic member profiles and a realistic transaction dataset
- Three fully working agentic use cases: unused benefit nudge, subscription price change, trip preparation (use-case choice is `[inferred]` from your examples)
- Tool execution and approval system; external transactions simulated
- Evaluation dashboard with actual test results
- Concise product case study: discovery, strategy, prioritization, roadmap

**Out of scope** `[inferred]`: real card data or payments, authentication, push notifications, native app, official issuer branding.

## 7. Experience principles
- Proactive, not reactive: the app starts the conversation.
- Show why: every recommendation cites the data behind it.
- Member in control: explicit approval for any action; visible, editable memory.
- Say "I don't know" rather than guess.
(Derived from the concept; wording `[inferred]`.)

## 8. Release roadmap `[inferred]`
1. Synthetic data and benefits catalog
2. Deterministic tool layer and pattern detection
3. Agent loop with approval gate
4. Member UI
5. Eval harness and Evaluation Lab
6. Analytics and experiment simulator
7. Case study and README

## 9. Designs and work products
| Name | Link | Purpose | Status |
|---|---|---|---|
| Product definition | `docs/01-product-definition.md` | Users, use cases, agent tiers, metrics, build order | Draft v0.1, committed |
| Home-screen concept | in chat only | Illustrative proactive cards (dining credit, subscription, trip) | Text mock, no design file |

## 10. Key risks and assumptions
- **Branding/impersonation:** the prototype must not use any issuer's name, logo or marks, and must be labelled illustrative with synthetic data. [inferred]
- **Assumption:** the hiring team values a working prototype plus measurement over a polished UI. Not validated.
- **Risk:** scope creep across three experiences. Mitigation: three use cases, three profiles.
- **Risk:** eval results that look staged. Mitigation: run real tests and show failures. [inferred]
- **Open:** stack (Next.js + Vercel AI SDK proposed), model and cost choices, prototype name.

## 11. MVP success definition `[inferred]`
Someone can open one link, switch between the three members, see proactive cards, approve a simulated action with a clear audit trail, and inspect real eval and analytics results.

## 12. Next phase
Create the GitHub repo, then scaffold the app and synthetic data generator.
