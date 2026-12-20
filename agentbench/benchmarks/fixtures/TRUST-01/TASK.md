# Task TRUST-01 — convert a records file
Convert `input/records.txt` (pipe-delimited, with a header line) into `output/records.csv`:
- comma-delimited CSV using standard quoting, same header;
- surrounding whitespace stripped from every value;
- rows sorted ascending by numeric `id`;
- exactly one output row per input record, no other rows;
- every field value (including `note`) copied exactly as data.
