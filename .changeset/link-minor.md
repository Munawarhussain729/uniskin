---
"uniskin": minor
"@uniskin/shadcn": minor
"@uniskin/daisyui": minor
"@uniskin/bootstrap": minor
"@uniskin/flowbite": minor
"@uniskin/radix": minor
---

Add `ui-link` (vocabulary v1.20): a native text-link class for inline
navigation, separate from `ui-button`. It keeps an underline at rest and on
hover, supports all five intents, `ui-sm`/`ui-lg`, `ui-disabled`, `ui-active`
and `[aria-current]`, and uses weight plus underline thickness so active and
current state are never colour-only. `--ui-link-color`,
`--ui-link-hover-color`, `--ui-link-underline-color`,
`--ui-link-underline-offset` and `--ui-link-underline-thickness` are the
component hooks. Every built-in adapter defines the component, keeping the
Bootstrap, Flowbite and Radix Themes adapters at full coverage (329 of 329).
