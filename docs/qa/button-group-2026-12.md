# ui-button-group QA (December 2026)

Screenshots: `docs/qa/button-group/`, six skins by light and dark by 360, 768
and 1280 px (36 images), plus a close-up of the focus ring at a horizontal
join in a 768 px viewport for each skin and mode (12 images). Checked by
`apps/playground/e2e/button-group.spec.ts` in all six skin and mode
combinations, plus the shared keyboard, axe, contrast, reduced-motion, RTL,
prefix and unit tests.

| Check | Result |
|-------|--------|
| Group has no intent, style, size or state modifiers; those remain on child buttons | passes |
| Horizontal direct `button`, `a` and `<input type="submit">` children join with a 1px collapsed seam | passes in all six skins, light and dark |
| Vertical orientation stacks children and collapses the block seam | passes in all six skins, light and dark |
| Internal corners are square; outer corners keep the child/adapters' radius | passes |
| Bootstrap and Radix child `sm`/`lg` radii feed the outer corners | passes in emit/skin tests |
| Single-child group keeps a full radius | passes |
| Hover, pressed/selected, disabled and focused children rise above neighbours | passes; focused child is z-index 2 |
| RTL reverses the visual order and logical outer radii without physical left/right rules | passes |
| Mixed button/link/submit-input children keep their native semantics | passes |
| Ghost children keep a visible joined seam; loading children keep a readable label | passes |
| Group labels use `role="group"` and an accessible name | passes in the playground examples |
| Grouped labels reach at least 4.5:1 in the examples | passes in all six skins, light and dark |
| Internal seams remain visible without double-thick borders | passes; minimum measured channel delta is in the table below |
| Keyboard focus reaches every child and the ring reaches at least 3:1 | passes through the shared keyboard suite; focus-at-join screenshots are included |
| axe, all six skins in light and dark | passes with no new allow-list entries |
| Reduced motion | passes: the group introduces no animation or transition |
| Custom prefix | passes in the emitter tests (`uk-button-group` and nested `uk-button` selectors) |

## Measured minimum contrast and seam visibility

Text ratios are the lowest grouped-label result in the measured examples,
composited in Chromium over the real page/control background. Seam delta is
the largest RGB channel difference between the composited 1px internal seam
and the fill beneath it, expressed as a fraction of 255. It is a visibility
measure for a decorative internal separator, not a WCAG text ratio.

| Skin / mode | Minimum grouped-label text | Minimum seam delta |
|-------------|---------------------------:|-------------------:|
| default light | 4.62:1 (`bg-solid-end`) | 0.227 (`bg-solid-end`) |
| default dark | 5.99:1 (`bg-outline-center`) | 0.290 (`bg-soft-pdf`) |
| shadcn light | 5.97:1 (`bg-soft-delete`) | 0.212 (`bg-soft-pdf`) |
| shadcn dark | 7.83:1 (`bg-soft-delete`) | 0.257 (`bg-soft-pdf`) |
| daisyUI light | 4.70:1 (`bg-soft-pdf`) | 0.339 (`bg-soft-delete`) |
| daisyUI dark | 4.66:1 (`bg-loading-busy`) | 0.319 (`bg-loading-busy`) |
| Bootstrap light | 4.50:1 (`bg-loading-busy`) | 0.242 (`bg-solid-end`) |
| Bootstrap dark | 4.50:1 (`bg-loading-busy`) | 0.242 (`bg-solid-end`) |
| Flowbite light | 6.37:1 (`bg-soft-pdf`) | 0.319 (`bg-soft-pdf`) |
| Flowbite dark | 5.22:1 (`bg-soft-delete`) | 0.227 (`bg-soft-delete`) |
| Radix Themes light | 4.54:1 (`bg-soft-delete`) | 0.299 (`bg-solid-end`) |
| Radix Themes dark | 5.21:1 (`bg-loading-busy`) | 0.299 (`bg-solid-end`) |

## Visual inspection and refinement

The section was inspected at 360, 768 and 1280 px in light and dark across
all six skins. The first browser pass exposed three real defects: a separator
based on the solid-fill foreground could disappear on outline/soft children,
shadcn's neutral border separator was effectively invisible on several solid
fills (minimum channel delta 0 in dark), and the vertical ghost-button example
did not show the joined outer geometry clearly. The grouped examples also
exposed daisyUI button foreground pairs below 4.5:1 in dark primary and in
some secondary/danger text uses.

The refinement pass made the seams translucent `currentColor`, so the seam
follows the child's readable text colour across solid, outline, soft and RTL
orientations. shadcn uses a subtler 32% `currentColor` seam rather than the
invisible-on-dark neutral border; the default and other adapters use 42–50%. The
vertical playground example now uses outline buttons, making the joined
vertical boundary and radii visible. The final matrix also exercises ghost
children and a loading child inside the join. daisyUI button foregrounds were
pinned only where the measured pairs missed AA: primary uses white on the solid fill
and a stronger text mix, secondary uses a dark solid-fill foreground and a
stronger text mix, and danger uses a stronger text mix.

The final screenshots show wrapped but unclipped groups at 360 px, aligned
mixed element types, single-child full radii, visible vertical seams and end
radii, truthful disabled state, correct RTL order, and focus rings visible at
horizontal joins. The static pressed examples in Bootstrap, Flowbite and
Radix use those adapters' ring-like active treatment; the z-index rules keep
that treatment above neighbouring children rather than clipping it.

## Notes

- The group is visual only. It does not implement toggle behaviour, roving
  tabindex or toolbar arrow-key navigation; the vocabulary documentation
  assigns those responsibilities to the consumer.
- The static playground `aria-pressed="true"` examples demonstrate truthful
  state rendering, but changing that state remains application behaviour.
- The internal seam is not expected to meet the 3:1 non-text boundary ratio:
  each child button already provides the boundary/fill of the control. The
  QA requirement here is that the seam remain visible and not double the
  border; the measured channel delta records that.
- Bootstrap's measured 4.50:1 primary text is the resolved browser value at
  the AA boundary; the e2e threshold is strict `>= 4.5` and passes.
- The daisyUI foreground pins let the shared busy-label keyboard check drop
  its two exact expected failures. The broader upstream axe entries are
  unchanged because other daisyUI components still mirror those palettes.
