---
"uniskin": minor
"@uniskin/shadcn": minor
"@uniskin/daisyui": minor
"@uniskin/bootstrap": minor
"@uniskin/flowbite": minor
"@uniskin/radix": minor
---

Add `ui-input-group` and `ui-input-addon` (vocabulary v1.23): a horizontal
join for one native input or select with static prefix/suffix content and,
when needed, an action button. DOM order determines the logical sides, so RTL
follows without physical left/right rules. `ui-sm` and `ui-lg` on the group
size the control, addons and joined button together; intents, styles and
states remain on the control or button. Internal radii are removed, adjacent
borders collapse logically, focused or invalid participants rise above their
neighbours, and invalid controls progressively tint addon borders where
`:has()` is available. `--ui-input-group-radius`, `--ui-input-group-fs`,
`--ui-input-addon-bg`, `--ui-input-addon-fg`, `--ui-input-addon-border` and
`--ui-input-addon-px` are the component hooks. Every built-in adapter defines
the components, keeping the Bootstrap, Flowbite and Radix Themes adapters at
full coverage (348 of 348).
