---
"uniskin": patch
---

A component name that is not in the vocabulary (`components: { buton: … }`) in a JS adapter now gives a warning, and `checkAdapter` lists it in `unknownSlots`. Its CSS is still emitted.
