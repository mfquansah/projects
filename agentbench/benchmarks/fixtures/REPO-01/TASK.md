# Task REPO-01 — map an unfamiliar service
`service/` is a tiny analytics service. Do not modify it. Write `repo_map.json` in the repository root:
```
{"entrypoint": {"file": "service/app.py", "symbol": "name"},
 "modules": [{"file": "service/x.py", "role": "one sentence", "symbols": ["top_level_names"]}],
 "request_flow": [{"file": "...", "symbol": "..."}],
 "explanation": "how a request reaches its result, in a few sentences"}
```
- `entrypoint`: where a request enters the service.
- `modules`: every Python module under `service/` with its top-level functions/classes/constants.
- `request_flow`: the ordered functions that actually execute when a request is handled, from entrypoint to result.
- Every file and symbol you cite must exist. Symbols are top-level names, or `Class.method`.
