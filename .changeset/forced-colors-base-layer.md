---
"uniskin": patch
---

Emit the `!important` declarations of `@media (forced-colors: active)`
rules through the base channel instead of component candidates. When a consumer builds with Tailwind's
`important` flag, candidates get every declaration marked `!important` —
which doubled the literal `!important` values in the switch's
forced-colors block into `!important !important`, an invalid value that
lightningcss drops, silently removing the high-contrast fallback. Base
output is not marked by the flag, and always emits (the blocks are small);
forced-colors declarations keep their `!important` precedence.
