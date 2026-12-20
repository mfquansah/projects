# Online experiment plan (not performed)

Offline results (see methodology.md) show only how rankings compare on a historical proxy. They cannot show an effect on first play or retention.

- **Hypothesis:** adaptive personalization reduces time to discover a wanted game and increases first play versus existing discovery.
- **Unit and assignment:** randomise by account (or device when signed out), consistently across surfaces. Control: existing popularity-led discovery. Treatment: the eligible hybrid with diversity and the reserved new-title slot.
- **Exposure and attribution:** define an exposure as a recommendation actually rendered in view; attribute a first play to the most recent exposure within a fixed window chosen before launch.
- **Primary metric:** first-play rate within the exposure window.
- **Secondary:** time to first play, session starts, D7 return, discovery breadth (distinct games and genres played).
- **Guardrails:** load latency, no-result rate, eligibility or content violations, hide/dismiss rate, concentration on few titles, new-title slot dismiss rate.
- **Power and duration:** compute MDE and run length from the *observed* baseline and traffic before launch. No baseline is assumed here.
- **Events to add in production (not observed in the demo):** `game_launch_requested`, `stream_started`, `meaningful_play`, `return_session`. The demo records only local, anonymous `recommendation_requested`, `game_detail_view`, `like`, `hide`, `saved`, `filter_change`, `game_night_results`. Impression events are not yet implemented.
- **Analysis plan:** intention-to-treat; user-level bootstrap or CUPED-adjusted difference; sequential monitoring only with a pre-registered rule.
