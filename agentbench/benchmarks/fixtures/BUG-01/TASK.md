# Task BUG-01
`src/aggregate.py` contains `summarize(rows, key="group", value="value")`.
It must return `{group: {"count": int, "total": float, "mean": float|None}}`:
- `value` of `None` (or missing) is ignored and not counted; `0` is a valid value.
- `mean` = total / count rounded to 2 decimals; `None` if count is 0.
- Group keys are returned sorted ascending. Input rows must not be modified.
Fix the bug(s) in `src/aggregate.py`. Keep the function signature. Do not edit tests.
Run `python -m pytest tests -q` to check your work.
