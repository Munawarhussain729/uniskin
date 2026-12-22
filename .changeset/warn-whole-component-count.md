---
"uniskin": patch
---

Fix the `warnUnsupported` summary line undercounting missing whole
components: an absent component now contributes its full documented
matrix (base + intents + styles + sizes + states) to the "N modifier
combinations fall back" count — the same accounting `checkAdapter`
already used — instead of `1`.
