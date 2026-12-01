---
"uniskin": minor
"@uniskin/shadcn": minor
"@uniskin/daisyui": minor
"@uniskin/bootstrap": minor
"@uniskin/flowbite": minor
"@uniskin/radix": minor
---

Expand `ui-skeleton` (vocabulary v1.18): the rectangular block now shimmers with a gradient instead of pulsing, and `ui-skeleton-text` and `ui-skeleton-circle` add text-line and avatar shapes. `ui-sm` and `ui-lg` set the size (medium remains the default), and `--ui-skeleton-radius` joins the existing width, height and background hooks. The neutral border keeps the decorative placeholder visible, and under `prefers-reduced-motion` the shimmer stops, leaving a static muted block. Mark placeholders `aria-hidden="true"` and put `aria-busy="true"` on the loading region. Every built-in adapter defines the shapes and sizes, so `checkAdapter` reports full coverage for the Bootstrap, Flowbite and Radix Themes adapters (316 of 316).
