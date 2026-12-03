---
"uniskin": minor
"@uniskin/shadcn": minor
"@uniskin/daisyui": minor
"@uniskin/bootstrap": minor
"@uniskin/flowbite": minor
"@uniskin/radix": minor
---

Add `ui-button-group` (vocabulary v1.22): a wrapper that joins direct
`ui-button` children into one horizontal or vertical control cluster. The
group has no competing intent, style, size or state modifiers; those stay on
the child buttons. Internal radii are removed with logical properties, seams
collapse by 1px, and hover, focus, pressed/selected and disabled children
rise above their neighbours so borders and rings remain visible.
`data-orientation="vertical"` stacks the group, RTL flips the join without
physical left/right rules, and `--ui-button-group-radius`,
`--ui-button-group-separator` and `--ui-button-group-shadow` are the
component hooks. Every built-in adapter defines the component, keeping the
Bootstrap, Flowbite and Radix Themes adapters at full coverage (344 of 344).
The same verification pass pins the daisyUI button foreground/text mixes that
fell below AA in the grouped examples.
