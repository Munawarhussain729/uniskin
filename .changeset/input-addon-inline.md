---
"uniskin": minor
---

Add `data-inline` to `ui-input-addon`: placed first or last inside a
`ui-input-group`, the addon floats over the field as an icon-inside-the-
input marker — no border or fill, `pointer-events: none`, and the edge
control's padding and radii adjust to clear it. The whole behaviour is
gated behind `@supports selector(:has(*))`: browsers without `:has()`
keep the plain joined addon rather than an overlapping icon.
