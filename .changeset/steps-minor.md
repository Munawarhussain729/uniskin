---
"uniskin": minor
"@uniskin/shadcn": minor
"@uniskin/daisyui": minor
"@uniskin/bootstrap": minor
"@uniskin/flowbite": minor
"@uniskin/radix": minor
---

Add `ui-steps` and `ui-step` in vocabulary v1.27.

`ui-steps` is an ordered, non-interactive progress indicator. It is horizontal
by default, stacks with `data-orientation="vertical"`, and uses CSS counters
for numeric markers. Exactly one step is current with `aria-current="step"`;
completed steps use the narrow `data-state="completed"` hook and replace the
number with a check mark whose generated alternative text is empty. Consumers
provide accessible completion text when completion matters. Connectors use
logical directions so they follow RTL layouts.

The default theme and the shadcn, daisyUI, Bootstrap, Flowbite and Radix
Themes adapters all define the new component. Bootstrap, Flowbite and Radix
Themes remain at full conformance: 382 of 382 combinations.
