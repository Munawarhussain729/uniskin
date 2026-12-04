# Final accessibility and visual pass — December 2026

Scope: the complete playground vocabulary (40 components and their parts) in
the default skin and all five adapters — shadcn, daisyUI, Bootstrap, Flowbite
and Radix Themes — in light and dark mode. This is the final 1.3.0 pass over
the whole vocabulary; the component-level QA notes and screenshots remain the
detailed evidence for each component.

## Artifacts

- Full-page overview captures: `docs/qa/final-pass/`, six skins × light/dark ×
  360, 768 and 1280 px (36 images). They are reduced-scale JPEGs intended for
  layout review; use the component directories for pixel-level detail.
- Component evidence: the directories under `docs/qa/` for `link`, `file`,
  `button-group`, `input-group`, `list`, `stat`, `empty`, `steps`, `navbar`
  and the earlier components.
- axe output: `apps/playground/tests/__out__/axe-<adapter>-<mode>.json` when
  the browser suite runs locally.

## Method

- Rebuilt the workspace and rendered the playground in Chromium for every
  skin, mode and width above.
- Measured page overflow and out-of-viewport content in all 36 combinations.
- Inspected the full-page overview captures for hierarchy, spacing, surface
  separation, wrapping and dark/light consistency, with closer inspection of
  the dense mobile page chrome after the refinement below.
- Ran the shared browser accessibility matrix: axe, keyboard traversal,
  focus-ring contrast, component contrast, reduced motion, RTL and prefix
  coverage. The matrix covers all six skins in light and dark.
- Ran the unit, compile and site suites together with the browser matrix via
  `pnpm test`.

## Results

| Check | Result |
|-------|--------|
| Horizontal overflow at 360, 768 and 1280 px | passes in all six skins, light and dark: `scrollWidth` equals the viewport width |
| Out-of-viewport rendered content | passes in all 36 combinations; no rendered element inside `<main>` crosses the viewport edge |
| Playground composition | all 22 component groups render in every combination; 369 native or tabindex-addressable interactive elements are present for the shared keyboard scan |
| axe serious/critical violations | passes in all six skins, light and dark, within the documented upstream-only allow-list |
| Keyboard, focus-ring contrast, component contrast, reduced motion, RTL and prefix suites | pass in the shared six-skin matrix |
| Bootstrap, Flowbite and Radix Themes conformance | `checkAdapter` reports 399/399 combinations for each |
| Full workspace verification | `pnpm lint`, `pnpm -r typecheck`, `pnpm build` and `pnpm test` pass |

## Visual refinement

The pass found one integration defect outside the component vocabulary: the
playground's own six-skin switcher no longer fit at 360 px and pushed the page
251 px beyond the mobile viewport. That was page chrome rather than a component
style, but it made small-viewport review unreliable. The switcher now wraps,
and the post-fix measurement is exactly 360 px with no out-of-viewport pills in
any skin or mode.

The final overview captures show consistent section spacing and hierarchy,
readable light and dark surfaces, wrapping rather than clipping in dense form
and navigation examples, and the expected visual identity of each adapter. No
new component-level visual defect was found. The remaining contrast exceptions
are the intentional upstream palette exceptions already documented in
`docs/qa/a11y-2026-11.md`; no new allow-list entries were added for this pass.
