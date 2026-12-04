# QA — site header and skin picker, 2026-12

Covers the site chrome only: the wrapped `.head-row` and the `.seg`
adapter picker, not the vocabulary.

## What was checked

- No horizontal overflow at 360, 545, 600, 700, 768, 800 and 1280 px in
  Chromium 156, Firefox 157 and WebKit 27.2, light and dark.
- `.seg` focus ring: `.seg` now scrolls horizontally at every width, so the
  ring is drawn with `outline-offset: -2px` (inside the segment, never
  clipped by the scroll container).
- Ring contrast ≥3:1 (WCAG non-text): unselected `--ring` on `--paper`
  is 5.3:1 light / 7.4:1 dark; checked uses `--paper` on `--ink` at
  14.9:1 / 14.6:1 because `--ring` on `--ink` is only 2.8:1 / 2.0:1.
- Automated: `e2e/home.spec.ts` asserts the ring's geometry stays inside
  the `.seg` padding box and measures the contrast ratio — it fails if the
  ring is clipped again.

## Screenshots

`docs/qa/site-header/` — `<engine>-<theme>-<state>.png` for Chromium,
Firefox and WebKit × light/dark × checked/unchecked segment focus. Only the
checked segment is keyboard-focusable (roving tabindex); the unchecked
state is captured by flipping `aria-checked` on the focused segment, which
renders the identical CSS state.

## Not covered

Real screen readers and forced-colors; listed in the post-1.3.0 live audit
report's manual checklist.
