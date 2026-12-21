---
"uniskin": minor
---

Add `uniskin check [paths...]` to the CLI: it scans `class`/`className`
attributes for `ui-*` classes that don't exist, modifiers a component can't
take (checked against the coverage matrix), and modifiers without a
component — exiting non-zero for CI. `--prefix` covers custom prefixes and
`--allow` accepts adapter variant classes.
