# Fern (a made-up example) - Progress, 2026-03-04

*This is a fictional project, included only to show the level of detail the skill aims for.*

**Current phase:** Building
**Milestones:** 2 of 5 complete (planning and first prototype; the rest are not started)

## Status at a glance
| Stage | Status | Update |
|---|---|---|
| Problem and users | Complete | Plant owners who forget watering; first user is the author |
| Reminder schedule | In progress | Per-plant intervals work; seasonal adjustment not built |
| Phone notifications | Not started | Waiting on the choice between a web push and a native app |
| Photo-based plant identification | Not verified | Tried one image model on five photos; results not yet checked by hand |
| Sharing a plant list | Next | Needed before the first outside tester |

## Work completed (actions taken)
- **Engineering:** built the plant list and per-plant watering intervals; added a "watered today" button that resets the timer.
- **Design:** drew three screens on paper (list, one plant, add plant) and turned the list screen into a mockup.
- **Testing:** 14 unit tests for the interval maths, including a leap-day case that failed and was fixed.

## Decisions made
- Reminders are shown on the page first, not sent as notifications: avoids a platform choice before the idea is proven. [confirmed] See decision log, 2026-03-02.
- Intervals are set by the user, not guessed by AI: [inferred] the user rejected an early "smart" interval, reason not recorded.

## Still exploring (not decided)
- Web push or a native app for notifications.
- Whether seasonal adjustment is worth building before sharing.

## Next steps
1. Add export and import of the plant list (needed for sharing).
2. Hand-check the plant identification results on 20 real photos.
3. Decide web push vs native, with a one-line cost of each.

## Work products
- `docs/brief.md` (version 1)
- `designs/list-screen-mockup.png` (mockup of the plant list; status: current)
