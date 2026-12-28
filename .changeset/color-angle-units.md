---
"uniskin": patch
---

Convert CSS `<angle>` hue units (`turn`, `rad`, `grad`) to degrees for `hsl()` and `oklch()` in `readableOn()`/`contrastOn()`, and clamp `hsl()` saturation and lightness to `0–100%`.
