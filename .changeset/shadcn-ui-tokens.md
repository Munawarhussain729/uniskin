---
"@uniskin/shadcn": minor
---

Route component styles through `--ui-*` tokens instead of reading
shadcn's `hsl(var(--…))` channel variables directly. Overriding `--ui-*`
now re-themes the whole adapter — previously it meant overriding ~20
channel-format variables. Six tokens are added for concepts the core
vocabulary doesn't carry: `--ui-page`, `--ui-page-fg`, `--ui-muted-fg`,
`--ui-input-border`, `--ui-elevated` and `--ui-elevated-fg`. The adapter
also now emits `--popover`/`--popover-foreground`, so popover-derived
surfaces resolve standalone instead of depending on a consumer's own
shadcn stylesheet.
