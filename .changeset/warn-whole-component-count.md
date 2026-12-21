---
"uniskin": patch
---

Fix `warnUnsupported` undercounting fallbacks when an adapter omits an
entire component: it now counts the component's base plus every documented
modifier, matching what `checkAdapter` reports.
