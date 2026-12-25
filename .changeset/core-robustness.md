---
"uniskin": patch
---

Fix a build crash on keyframe names with RegExp characters and on `undefined`
token values (which now keep the default). `uniskin check` no longer reports
`data-class` attributes, and `uniskin add constructor` is rejected.
