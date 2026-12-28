# Product measurement design (not implemented)

The site collects **no** analytics today and has no server-side store. These are the measures proposed for AgentBench 2.0 and how they could be collected without sensitive prompts.

| Measure | Event (no free text) |
|---|---|
| Completion rate | `request_submitted`, `result_shown` |
| Actionable guidance rate | `result_shown` with `kind` in {level1, documented, single} vs {none, unknown_category} |
| Evidence-level distribution | `result_shown.levels` (array of 1/2/3) |
| Helpfulness | one-tap `helpful: yes/no` |
| Refinement rate | `refine_clicked.chip` (chip id only) |
| Comparison engagement | `section_opened.id` |
| Evaluation requests | `eval_request_started`, `eval_request_saved` (counts only) |
| Repeat usage | an unlinkable weekly cohort id, not an identity |
| Knowledge-base coverage | computed offline from the registry, not from users |
| Unsupported-claim frequency | computed offline by tests and review samples, not from users |

Rules: never record the request text, the profile, or the contact; aggregate counts only; consent before any collection; do not trade accuracy for coverage (for example, never relax the "unknown is not supported" rule to raise the actionable-guidance rate). This needs an owner decision on where aggregate counts would be stored.
