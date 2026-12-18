# Decision log (append-only)

### 2026-12-17 - Build a proactive membership assistant, not another concierge
- Decision: build a proactive, agentic card-membership experience as the application prototype.
- Alternatives considered/rejected: Intelligent Transaction Resolution, Agentic Shopping and Payments, Proactive Financial Companion; a generic AI concierge.
- Why: plays to product analytics, customer behavior and AI strengths; differentiates from a concierge. Reason for choosing it over the other three beyond that: not recorded.
- Reversible? yes
- Source: confirmed

### 2026-12-17 - Build an app (mobile-first web), hosted on Vercel
- Decision: a responsive web app with four screens (Home, Assistant, Activity & Controls, Product & Evaluation Lab), deployed on Vercel.
- Alternatives considered/rejected: not recorded.
- Why: Jamie can open a link and use it immediately.
- Reversible? yes
- Source: confirmed

### 2026-12-17 - Simulate all external transactions; use synthetic data
- Decision: no real card data or real payments.
- Alternatives considered/rejected: not recorded.
- Why: safety and feasibility; reason beyond that not recorded.
- Reversible? no (would change the product's risk profile)
- Source: confirmed

### 2026-12-17 - Define the product before writing code
- Decision: write the product definition first, then scaffold.
- Alternatives considered/rejected: not recorded.
- Why: show product management capability, not just app-building.
- Reversible? yes
- Source: confirmed

### 2026-12-17 - Keep all issuer branding out of the prototype
- Decision: no issuer logo, name or marks in the UI; label it an illustrative concept with synthetic data.
- Alternatives considered/rejected: not recorded.
- Why: avoid it being mistaken for an official product. Proposed by Claude; not yet explicitly approved.
- Reversible? yes
- Source: inferred

### 2026-12-17 - Give the project its own GitHub repo
- Decision: move `membership-agent/` out of the personal-projects repo into its own repository.
- Alternatives considered/rejected: keeping it as a folder in `mfquansah/projects` (current state).
- Why: reason not recorded.
- Reversible? yes
- Source: confirmed

### 2026-12-18 - Turn the app into a portfolio website under one URL
- Decision: add a desktop-first site (Overview, Product Case Study, Evaluation Lab, Launch App) around the app. The app moves to `/app`; the site and the app share one Vercel project and one codebase.
- Alternatives considered/rejected: a second Vercel project for the site; keeping the app at `/` with the site elsewhere.
- Why: one shareable link for product leaders and hiring managers; the app's logic is reused, not copied. Old links redirect to `/app`.
- Reversible? yes
- Source: confirmed

### 2026-12-18 - Replace the app's Lab tab with an "About" link to the site
- Decision: the app's fourth tab now links to the project site. Case-study and evaluation content stay out of the consumer experience.
- Alternatives considered/rejected: keeping a Lab tab inside the app.
- Why: keep the consumer-facing experience realistic and separate from the portfolio content.
- Reversible? yes
- Source: confirmed

### 2026-12-18 - Desktop app: persistent docked assistant at 1024px and up
- Decision: on desktop the assistant is a docked panel owned by the shared app layout, so the conversation survives moving between Home and Activity. Phones keep the one-screen-at-a-time design.
- Alternatives considered/rejected: a separate desktop app; a centred phone frame.
- Why: reuse the existing components and logic; make better use of wide screens.
- Reversible? yes
- Source: proposed by Claude, approved from the renderings

### 2026-12-18 - Record full traces for evaluation runs from run 7 onward
- Decision: save tool inputs and outputs, expected outcomes, approval events, latency and token use per case. Runs 1 to 6 are kept untouched and are labelled as recording tool names only. Nothing is backfilled.
- Alternatives considered/rejected: reconstructing traces for earlier runs (would be invented data).
- Why: make individual cases inspectable without overstating what earlier runs measured. The runner refuses to save a result that contains credential-like strings.
- Reversible? yes
- Source: confirmed

### 2026-12-18 - Limit the public chat endpoint
- Decision: cap conversation length (30 questions), message length (600 characters), request size and output tokens per step.
- Alternatives considered/rejected: no limits.
- Why: the link is public and the agent runs on a prepaid AI Gateway balance. A spend budget and a rate-limit rule on the Vercel project are still recommended; they are dashboard settings.
- Reversible? yes
- Source: proposed by Claude

### 2026-12-18 - Integrate final website copy
- Decision: replaced the draft copy with the supplied content. Case study and Lab tables render from data files (`src/content/`). Lab numbers (suite counts, percentiles, run history) are computed from the saved run files; the success-criteria table shows proposed targets next to the latest observed value and says "Not measured" where nothing measures it. The Product Measurement Strategy is a separate, labelled "Proposed" section.
- Alternatives considered/rejected: hardcoding the supplied suite counts and run table (would go stale or hide drift).
- Why: keep every displayed result traceable to a saved artifact.
- Reversible? yes
- Source: confirmed

### 2026-12-18 - Footer names the issuer in its disclaimer
- Decision: the site footer uses the supplied disclaimer, which states the project is not affiliated with American Express. The in-app disclaimer is unchanged and no issuer branding appears in the UI.
- Alternatives considered/rejected: generic "any card issuer" wording used before.
- Why: supplied text. Naming the issuer is a deliberate choice to revisit if it is not wanted.
- Reversible? yes
- Source: confirmed

### 2026-12-18 - Rename demo members and square the app's buttons
- Decision: Priya is now Jamie and Dana is now Adjoa (links use `?m=jamie` and `?m=adjoa`; old `priya` and `dana` links still work). Internal member ids are unchanged. App buttons use squared corners like the site. The Overview suggests opening the site on a phone.
- Why: owner's request. Saved evaluation runs 1 to 7 are kept as recorded, so they still show the old names in prompts and answers; the x04 case text now says Jamie for future runs.
- Reversible? yes
- Source: confirmed
