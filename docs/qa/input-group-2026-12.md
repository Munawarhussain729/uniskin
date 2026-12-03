# ui-input-group QA (December 2026)

Screenshots: `docs/qa/input-group/`, six skins by light and dark by 360, 768
and 1280 px (36 images), plus a close-up of focus at the prefix/control join
in a 768 px viewport for each skin and mode (12 images). Checked by
`apps/playground/e2e/input-group.spec.ts` in all six skin and mode
combinations, plus the shared keyboard, axe, contrast, reduced-motion, RTL,
prefix and unit tests.

| Check | Result |
|-------|--------|
| `ui-input-group` has only `ui-sm`/`ui-lg`; `ui-input-addon` has no modifiers | passes in the coverage matrix and skin tests |
| One input or select joins with static addons and action buttons; seams collapse by 1px | passes in all six skins, light and dark |
| Internal corners are square; logical outer radii follow first/last DOM order | passes in LTR and RTL |
| The group and control can shrink in narrow/grid containers without horizontal overflow | passes at 360 px after refinement |
| Static addons keep their content width; the control has `min-width: 0` | passes |
| Group sizes size the control, addon and joined button together | passes; heights match within 2px in the examples |
| Selects keep inline-end chevron room when joined to a suffix | passes |
| Focused controls/buttons rise to z-index 2 and keep a visible ring at the join | passes in all six skins, light and dark |
| Invalid controls rise above neighbours and tint addon borders where `:has()` is supported | passes in Chromium; the control remains styled without relying on `:has()` |
| Disabled state stays on the native control/button, not the wrapper | passes |
| Static addon text reaches at least 4.5:1 | passes in all six skins, light and dark |
| Keyboard focus reaches grouped inputs, selects and buttons with a ring at least 3:1 | passes through the shared keyboard suite |
| axe, all six skins in light and dark | passes with no new allow-list entries |
| Reduced motion | passes: the group and addon introduce no animation or transition |
| RTL | passes: visual order and logical radii reverse; the URL addon uses nested bidi isolation |
| Custom prefix | passes in the emitter tests (`uk-input-group`, `uk-input-addon` and nested child selectors) |
| Bootstrap, Flowbite and Radix Themes conformance | `checkAdapter` reports 348/348 complete for each |

## Measured minimum static-addon text contrast

Ratios are the lowest measured addon text result in the playground examples,
composited in Chromium over the real addon/page background.

| Skin / mode | Minimum addon text |
|-------------|-------------------:|
| default light | 7.21:1 |
| default dark | 7.40:1 |
| shadcn light | 18.26:1 |
| shadcn dark | 13.98:1 |
| daisyUI light | 17.72:1 |
| daisyUI dark | 14.75:1 |
| Bootstrap light | 13.01:1 |
| Bootstrap dark | 8.84:1 |
| Flowbite light | 15.84:1 |
| Flowbite dark | 9.84:1 |
| Radix Themes light | 5.60:1 |
| Radix Themes dark | 6.23:1 |

## Visual inspection and refinement

The section was inspected at 360, 768 and 1280 px in light and dark across
all six skins. The first browser pass exposed three real defects. First,
`ui-input-group` could become wider than its grid/flex container because the
group itself inherited an automatic minimum width from its contents; the
select-plus-button example squeezed or clipped the action button at 360 px.
Second, shadcn's light static addon used `muted-foreground` on the muted
addon fill at 4.34:1, below normal-text AA. Third, a long URL addon could
crowd a Bootstrap input beyond the group boundary because the input cannot
shrink inside its own padding when the static addon consumes nearly the whole
row.

The refinement pass adds `min-width: 0` to the group as well as the control,
and the playground grid uses a `minmax(0, 1fr)` column so the component is
tested in a realistic constrained grid rather than being allowed to widen the
track. shadcn addon text now uses the foreground token because the filled
muted segment does not provide enough contrast for muted text. The long-addon
example remains a stress case but is short enough to leave a usable control
at 360 px; the documentation now explicitly recommends concise addons and
moving long explanations to labels or hints.

A shadcn dark-mode seam check deserved a second look because the addon fill
and border share shadcn's `--muted`/`--input` value. Direct visual inspection
of the 768 and 1280 px screenshots shows the boundary remains clear: shadcn
controls are transparent over the near-black page, while the addon is a filled
muted segment, so the value area and static segment are materially different
even though the border token itself is shared. No token change was needed.

A second RTL inspection showed that putting `dir="ltr"` directly on the addon
corrected the URL text but flipped the addon's own logical radius resolution.
The example now keeps the addon in the group's direction and isolates only the
text with `<bdi dir="ltr">`; the vocabulary documentation records that
guidance. The final screenshots show the joined select/button example fully
inside the viewport, visible focus rings at the prefix seam, invalid addon
borders, correct RTL order and radii, and no horizontal overflow at 360 px.

## Notes

- `ui-input-addon` is static. It is not a button, does not receive keyboard
  focus, and its text is not automatically part of the control's accessible
  name. The examples use `aria-describedby` where the prefix/unit is needed
  to understand the value.
- The `:has()` invalid-addon tint is progressive enhancement. Chromium
  exercises it in the e2e test; in a browser without `:has()` the invalid
  input/select itself still carries the danger styling.
- Long static addons are inherently constrained by the no-wrap, content-width
  addon contract. The component protects the group from overflow in normal
  constrained layouts, but extremely long addons can leave too little control
  width; the documentation directs consumers to concise addons.
- Bootstrap, Flowbite and Radix Themes define every combination in the new
  matrix. shadcn and daisyUI also define both components and the group sizes;
  the rest of their partial coverage remains the documented fallback model.
