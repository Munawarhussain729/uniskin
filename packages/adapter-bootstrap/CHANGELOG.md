# @uniskin/bootstrap

## 1.8.1

No changes in this release.

## 1.8.0

No changes in this release.

## 1.7.0

No changes in this release.

## 1.6.0

### Minor Changes

- 0dda746: Text fields can show focus by the border colour alone: set `--ui-field-focus-ring: none` to remove the ring.

## 1.5.0

No changes in this release.

## 1.4.0

### Minor Changes

- 7ea06e2: Add `ui-calendar`, `ui-rating`, `ui-tree`, `ui-timeline` and `ui-dropzone` with their parts, in vocabulary v1.33.

  All five are CSS only. `ui-calendar` draws a month grid whose day states come from `aria-pressed`, `aria-current`, `data-range`, `data-outside` and `data-marker`; the consumer supplies the dates and the behaviour. `ui-rating` is a read-only star display driven by `--ui-rating-value` (half steps included) or an interactive control built from native radios. `ui-tree` is ARIA tree markup with indentation, expand chevrons from `<details>` or `aria-expanded`, optional connector lines and selected rows. `ui-timeline` is an ordered event list with vertical, horizontal and alternating layouts, intent-coloured markers and RTL support. `ui-dropzone` is a file-drop region whose native file input fills it, with drag-over, invalid and disabled states and a file list row.

  Bootstrap, Flowbite and Radix Themes define all 465 of 465 combinations; shadcn and daisyUI define the new components and fall back to the default style for the rest.

- a431afa: Add a categorical chart palette — `--ui-chart-1` … `--ui-chart-8`, `--ui-chart-muted` and `--ui-chart-grid` — to every skin in both modes (each mark at least 3:1 against the surface), plus the surrounding parts: `ui-chart-legend` (auto-cycles series colours over its items), `ui-chart-swatch` (square or `data-shape="circle"`) and `ui-chart-tooltip`. A recipe doc shows how to feed the tokens into a charting library.
- 8719449: Add the date and time pieces: `ui-time-picker` with its scrollable column and option parts, the `ui-calendar` additions (month/year `ui-calendar-select` in the header, a week-number column via `data-week-numbers`, a `ui-calendar-footer` actions row and the `data-range="preview"` hover band), and the documented date-field composition (input group, calendar button and a popover holding the calendar and picker). Every adapter styles the new components; the consumer supplies the values, keyboard handling and selection.
- a906973: Add the disclosure, overlay, toggle and palette surfaces to the CSS vocabulary (vocabulary v1.32): `ui-collapsible` (with its trigger and panel parts), `ui-hover-card` (with its content part), `ui-toggle` and `ui-toggle-group`, and `ui-command` with its input, list, group, heading, item, shortcut and empty-state parts. All are CSS only; the consumer supplies the open, hover, pressed, filtering and keyboard behaviour. Every adapter styles the new components.
- 55cba9a: Add `ui-editor` — the frame of a rich-text editor with a toolbar row, command buttons (`aria-pressed` active state, sizes), separators and the editable region (placeholder, caret, selection, capped scroll, invalid and read-only markers) — and `ui-prose`, token-based typography for rich content (heading scale, lists, task items, quotes, code, links, measure cap). Every adapter styles both; the consumer supplies the editable element, the commands and the selection.
- 05ba669: Add the `ui-info` and `ui-dark` colours to every component that takes a colour, and a `variants` slot in the adapter interface for names of your own (`variants: { save: { … } }` emits `.ui-button.ui-save`).
- bddb801: Add `ui-scroll-area`, `ui-aspect-ratio`, `ui-carousel` (with its track, slide,
  prev, next, dots and dot parts) and `ui-menubar` (with `ui-menubar-trigger`)
  in vocabulary v1.29.

  - `ui-scroll-area` is a bounded scroll region with thin themed scrollbars, a
    horizontal variant via `data-orientation` and optional edge hints via
    `data-hints`. It is CSS only; the consumer makes it focusable and labelled.
  - `ui-aspect-ratio` holds a ratio from `--ui-aspect-ratio` (or the pair
    `--ui-aspect-w` and `--ui-aspect-h`, default 16 / 9) and crops its media
    child, or contains it with `data-fit="contain"`.
  - `ui-carousel` is a horizontal scroll-snap carousel. The track is a native
    scroller that works without script; `--ui-carousel-peek` shows a sliver of
    the next slide. Controls and dots are wired by the consumer. Reduced motion
    turns off its smooth scrolling.
  - `ui-menubar` is a horizontal application menu bar. Triggers open the
    existing `ui-dropdown` and `ui-menu` panels, and the open state is shown by
    `aria-expanded`, with a caret. Keyboard behaviour is the consumer's.

  `ui-navbar-link` now resets button chrome, so a `<button>` can serve as a
  navigation flyout trigger. `ui-menu-separator` gains a vertical form for
  `aria-orientation="vertical"`.

  Bootstrap, Flowbite and Radix Themes define every component: `checkAdapter`
  reports 424 of 424 combinations for each.

- 2303d72: - New `primary` and `primary-foreground` plugin options, and `--primary` /
  `--primary-foreground` on `uniskin init`, which prints the foreground it picked
  and its contrast ratio. Unset, each adapter keeps its own colour.
  - Tailwind utilities now override uniskin rules: they are emitted in a `uniskin`
    sublayer of `utilities`. **Behaviour change:** a utility such as `bg-blue-600`
    now also wins over that property's hover and state styles; add `hover:bg-*` or
    `hover:brightness-90` for hover feedback.
  - New `data-ui-theme` attribute: token aliases such as `hsl(var(--primary))`
    resolve again on the element that carries it, so scoped themes reach components.
  - shadcn: primary and danger hover follow `--ui-primary` / `--ui-danger` (and their
    `-hover` pins). **Visual change:** the default dark-mode danger hover is lighter.
- 518c2b5: Declare Node 22+ support in published package engines and refresh CI/stability docs to cover Node 22 and 24 plus Chromium, Firefox and WebKit.
- 4f3667f: Add `ui-resizable` with its panel and handle parts (vocabulary v1.34): horizontal and vertical splits, 1px separators inside 24px-or-larger hit areas, optional grip dots, hover/focus/dragging styles, outline panels, `sm` and `lg` hit sizes, and min/max/size hooks. Every adapter styles the new components; the consumer supplies the ARIA values and resize behaviour.
- 1349072: Add the table state hooks and drag parts: `ui-table-sort` (sortable header cells with an unsorted hint and `aria-sort` carets), `data-sticky="column"` (sticky first column in a scrolling wrap), a non-colour cue on selected rows (inline-start bar), `data-dragging` on a row (lifted frame above and below), `ui-drag-handle` (grip dots) and `ui-drop-indicator` (the 2px insertion rule, on a row or standalone). The consumer supplies the sort values and the drag logic.
- 34c9c3c: Add `ui-tag` with its `ui-tag-remove` control, and `ui-combobox` with its input, trigger, clear, list, option, group, heading and empty parts, in vocabulary v1.34.

  Both are CSS only. `ui-tag` is a removable chip with all seven intents, outline and soft styles, sm and lg sizes and disabled and active states; the remove control is a real button the consumer labels. `ui-combobox` is a searchable select that takes the look and states of `ui-select` and the popup look of `ui-command`. The popup opens from `aria-expanded`, `data-open` or `ui-active`, the option highlight comes from `data-highlighted` or `ui-active`, selection from `aria-selected` with a check mark, and the loading state shows a spinner in place of the chevron. Multi-select puts tags inside the field. The consumer supplies the filtering, the keyboard model and the ARIA values.

  Bootstrap, Flowbite and Radix Themes define every combination; shadcn and daisyUI define the new components and fall back to the default style for the rest.

- 3edcff4: Add two integration recipes under `docs/recipes/`: a complete token map for full-page calendar libraries and one for popup date/time pickers, with selector overrides for the looks that have no variable.

- Add `ui-input-otp` with its `ui-input-otp-slot` and `ui-input-otp-separator`
  parts (vocabulary v1.39): a row of joined single-character cells for
  one-time codes, like `ui-input-group` children. Each cell is a real
  `<input>` (or a headless OTP input rendering these classes), so typing,
  paste and the keyboard stay native. All seven intents recolour the focus
  border, the caret and the filled-cell edge; `ui-sm`/`ui-lg` size the cells;
  `ui-disabled`/`aria-disabled` fades the row; `data-filled` (or
  `data-state="filled"`) marks progress and `aria-invalid` takes the danger
  boundary. `--ui-otp-slot` is the component hook. Every built-in adapter
  defines the component.

- Add `ui-sidebar` with its `ui-sidebar-inset`, `ui-sidebar-header`,
  `ui-sidebar-footer`, `ui-sidebar-group` and `ui-sidebar-label` parts
  (vocabulary v1.40): an app-shell side panel with its own surface and a
  hairline to the content, docked to the inline start (or the end with
  `data-placement="end"`, RTL-aware with no second rule). All seven intents
  tint the panel's `ui-navbar-link` items, `ui-ghost` and `ui-soft` re-point
  the surface, `ui-sm`/`ui-lg` set the width. `--ui-sidebar-w`,
  `--ui-sidebar-bg`, `--ui-sidebar-border`, `--ui-sidebar-pad` and
  `--ui-sidebar-inset-bg` are the component hooks. Every built-in adapter
  defines the component.

- Unblock headless-library consumers (Radix/shadcn-style markup) across the
  vocabulary (v1.41). Everything is additive: CSS-only consumers see no change.

  - **Specificity:** component rules now emit inside a `@layer uniskin` sublayer
    of `utilities`, so a consumer's own Tailwind utilities (`bg-*`, `mt-4`,
    `border-none`) always win over `.ui-*` rules regardless of selector
    specificity. Adapter `base` overrides are unaffected.
  - **State bridges:** `ui-accordion-item`, `ui-collapsible`, `ui-dropdown`'s
    `ui-menu`, `ui-popover` and `ui-tooltip` respond to `data-state="open"` (and
    Radix's `delayed-open`/`instant-open` on tooltips) exactly like their native
    `[open]`, `[aria-expanded]` and `:popover-open` hooks. Accordion and
    collapsible triggers also match through a nested header, the Radix shape.
    `ui-menu-item` styles `[data-highlighted]` like `:hover`, and renders a
    check mark for `[aria-checked]` items unless `--ui-menu-item-check: none`
    opts out when the library draws its own indicator.
  - **Surface parts:** `ui-tooltip-surface` and `ui-popover-surface` carry only
    the skin (fill, border, radius, padding, shadow, type) with no positioning
    or visibility machinery, for portaled content a library places itself.
  - **New components:** `ui-progressbar` + `ui-progressbar-indicator` (the
    headless Root > Indicator shape, filled from `--ui-progress-value`, with
    `data-state="indeterminate"`), and the `ui-navigation-menu` family —
    `navigation-list`, `navigation-item`, `navigation-trigger`,
    `navigation-link`, `navigation-content`, `navigation-viewport` and
    `navigation-indicator` — matching a Radix `NavigationMenu`.
  - **`ui-input-group`:** joined parts are matched by descendant selectors and
    `:has()`, so controls wrapped in React icon/label containers still join
    correctly.
  - The docs gain a "Headless / Radix usage" section mapping library parts to
    uniskin classes, and every built-in adapter defines all 788 combinations.

### Patch Changes

- c2ec8fa: Keep closed `.ui-modal` overlays at `display: none` (with `@starting-style` and `transition-behavior: allow-discrete`) instead of `visibility: hidden`, so native `<dialog>.showModal()` moves focus inside the dialog in WebKit/Safari. Trade-off: browsers that cannot transition `display` on close, Safari among them, now close the modal without a fade.

## 1.3.0

### Minor Changes

- 8aa322b: Add `ui-button-group` (vocabulary v1.22): a wrapper that joins direct
  `ui-button` children into one horizontal or vertical control cluster. The
  group has no competing intent, style, size or state modifiers; those stay on
  the child buttons. Internal radii are removed with logical properties, seams
  collapse by 1px, and hover, focus, pressed/selected and disabled children
  rise above their neighbours so borders and rings remain visible.
  `data-orientation="vertical"` stacks the group, RTL flips the join without
  physical left/right rules, and `--ui-button-group-radius`,
  `--ui-button-group-separator` and `--ui-button-group-shadow` are the
  component hooks. Every built-in adapter defines the component, keeping the
  Bootstrap, Flowbite and Radix Themes adapters at full coverage (344 of 344).
  The same verification pass pins the daisyUI button foreground/text mixes that
  fell below AA in the grouped examples.
- c1a5ded: Add `ui-empty`, `ui-empty-title`, `ui-empty-description` and
  `ui-empty-actions` in vocabulary v1.26.

  `ui-empty` is centred explanatory content plus optional native actions. It is
  neutral content layout rather than an alert or card: `ui-sm` and `ui-lg`
  control padding, type scale and spacing, while the parts have no modifiers.
  Consumers compose it in `ui-card` when a panel is needed and own any dynamic
  live-region behaviour.

  The default theme and the shadcn, daisyUI, Bootstrap, Flowbite and Radix
  Themes adapters all define the new component and parts. Bootstrap, Flowbite
  and Radix Themes remain at full conformance: 373 of 373 combinations.

- 5500060: Add `ui-file` (vocabulary v1.21): a native `<input type="file">` class that
  skins the browser's real selector button without a wrapper, shadow tree or
  JavaScript. It supports all five intents, outline/ghost/soft styles,
  `ui-sm`/`ui-lg`, disabled/loading/active state, `[aria-invalid="true"]`,
  logical RTL filename spacing and reduced motion. `--ui-file-min-h`,
  `--ui-file-gap`, `--ui-file-button-bg`, `--ui-file-button-fg`,
  `--ui-file-button-hover-bg`, `--ui-file-button-border`,
  `--ui-file-button-radius`, `--ui-file-button-pad-x` and
  `--ui-file-button-pad-y` are the component hooks. Every built-in adapter
  defines the component, keeping the Bootstrap, Flowbite and Radix Themes
  adapters at full coverage (343 of 343).
- 32528d6: Add `ui-input-group` and `ui-input-addon` (vocabulary v1.23): a horizontal
  join for one native input or select with static prefix/suffix content and,
  when needed, an action button. DOM order determines the logical sides, so RTL
  follows without physical left/right rules. `ui-sm` and `ui-lg` on the group
  size the control, addons and joined button together; intents, styles and
  states remain on the control or button. Internal radii are removed, adjacent
  borders collapse logically, focused or invalid participants rise above their
  neighbours, and invalid controls progressively tint addon borders where
  `:has()` is available. `--ui-input-group-radius`, `--ui-input-group-fs`,
  `--ui-input-addon-bg`, `--ui-input-addon-fg`, `--ui-input-addon-border` and
  `--ui-input-addon-px` are the component hooks. Every built-in adapter defines
  the components, keeping the Bootstrap, Flowbite and Radix Themes adapters at
  full coverage (348 of 348).
- 5afe22d: Add `ui-link` (vocabulary v1.20): a native text-link class for inline
  navigation, separate from `ui-button`. It keeps an underline at rest and on
  hover, supports all five intents, `ui-sm`/`ui-lg`, `ui-disabled`, `ui-active`
  and `[aria-current]`, and uses weight plus underline thickness so active and
  current state are never colour-only. `--ui-link-color`,
  `--ui-link-hover-color`, `--ui-link-underline-color`,
  `--ui-link-underline-offset` and `--ui-link-underline-thickness` are the
  component hooks. Every built-in adapter defines the component, keeping the
  Bootstrap, Flowbite and Radix Themes adapters at full coverage (329 of 329).
- 44da884: Add `ui-list` and `ui-list-item` in vocabulary v1.24.

  `ui-list` is a simple bordered, ghost or soft list container with small and
  large density. `ui-list-item` is a full-width static row or a native
  link/button row with intents, disabled and active states. Current navigation
  rows can use `aria-current`; active and current rows use weight plus a
  logical inline-start marker rather than colour alone. The component does not
  implement menu, listbox, roving-tabindex or selection behaviour.

  The default theme and the shadcn, daisyUI, Bootstrap, Flowbite and Radix
  Themes adapters all define the new components. Bootstrap, Flowbite and Radix
  Themes remain at full conformance: 361 of 361 combinations.

- 1ed8195: Add `ui-navbar` and its inner, brand, navigation, link and actions parts in
  vocabulary v1.28.

  The navbar is a CSS-only page navigation header: a bordered surface bar,
  centred wrapping inner layout, semibold brand, native navigation links and a
  logical trailing action cluster. All five intents accent hover/current
  treatment; `ui-ghost` and `ui-soft` change the bar surface; `ui-sm` and
  `ui-lg` control density. Current links use `aria-current`, stronger weight
  and an inset line rather than colour alone. Responsive disclosure and drawer
  behaviour remain consumer-owned compositions, with no JavaScript runtime or
  automatic breakpoint hiding added.

  Bootstrap, Flowbite and Radix Themes remain at full conformance: 399 of 399
  combinations.

- ccb7abe: Add `ui-stat`, `ui-stat-label`, `ui-stat-value` and `ui-stat-hint` in
  vocabulary v1.25.

  `ui-stat` is one compact numeric fact: a small muted label, a large semibold
  value with lining/tabular figures where available, and an optional secondary
  hint. `ui-sm` and `ui-lg` control value scale and spacing. The component has
  no intents, styles, states, card chrome, automatic trend colour or implicit
  live-region behaviour; trend meaning belongs in text.

  The default theme and the shadcn, daisyUI, Bootstrap, Flowbite and Radix
  Themes adapters all define the new component and parts. Bootstrap, Flowbite
  and Radix Themes remain at full conformance: 367 of 367 combinations.

- b7ced03: Add `ui-steps` and `ui-step` in vocabulary v1.27.

  `ui-steps` is an ordered, non-interactive progress indicator. It is horizontal
  by default, stacks with `data-orientation="vertical"`, and uses CSS counters
  for numeric markers. Exactly one step is current with `aria-current="step"`;
  completed steps use the narrow `data-state="completed"` hook and replace the
  number with a check mark whose generated alternative text is empty. Consumers
  provide accessible completion text when completion matters. Connectors use
  logical directions so they follow RTL layouts.

  The default theme and the shadcn, daisyUI, Bootstrap, Flowbite and Radix
  Themes adapters all define the new component. Bootstrap, Flowbite and Radix
  Themes remain at full conformance: 382 of 382 combinations.

## 1.2.0

### Minor Changes

- 14fa3e8: Add `ui-popover` (vocabulary v1.17): a small anchored panel on the native Popover API. Put `popover` on the element and point a button at it with `popovertarget`; the browser supplies the top layer, light dismiss, Escape and focus return. `data-placement` (`bottom-start`, `bottom-end`, `top-start`, `top-end`) uses CSS anchor positioning with flip fallbacks, and a browser without it shows the panel centred. `ui-sm` and `ui-lg` set the size, and `--ui-popover-w`, `--ui-popover-max-w`, `--ui-popover-pad`, `--ui-popover-gap` and `--ui-popover-shadow` are the hooks. The fade is removed under `prefers-reduced-motion`. Every built-in adapter defines it, so `checkAdapter` reports full coverage for the Bootstrap, Flowbite and Radix Themes adapters (308 of 308).
- f1e85fe: Add `ui-spinner` (vocabulary v1.16): a CSS-only busy indicator, a ring with a rotating arc. The five intents colour the arc, `ui-sm` and `ui-lg` set the size, and `--ui-spinner-size`, `--ui-spinner-width`, `--ui-spinner-color` and `--ui-spinner-track` are the hooks. Under `prefers-reduced-motion` the rotation stops and the ring stays as a static mark. Give it `role="status"` and an accessible name. Every built-in adapter defines it, so `checkAdapter` reports full coverage for the Bootstrap, Flowbite and Radix Themes adapters (305 of 305).
- 3188acd: Expand `ui-skeleton` (vocabulary v1.18): the rectangular block now shimmers with a gradient instead of pulsing, and `ui-skeleton-text` and `ui-skeleton-circle` add text-line and avatar shapes. `ui-sm` and `ui-lg` set the size (medium remains the default), and `--ui-skeleton-radius` joins the existing width, height and background hooks. The neutral border keeps the decorative placeholder visible, and under `prefers-reduced-motion` the shimmer stops, leaving a static muted block. Mark placeholders `aria-hidden="true"` and put `aria-busy="true"` on the loading region. Every built-in adapter defines the shapes and sizes, so `checkAdapter` reports full coverage for the Bootstrap, Flowbite and Radix Themes adapters (316 of 316).
- d83628e: Add `ui-kbd` (vocabulary v1.19): an inline keyboard-key indicator for `<kbd>` with a monospace face, muted key-cap fill, small radius, tight padding, `white-space: nowrap` and a slightly heavier bottom edge. `ui-sm` and `ui-lg` set the size (medium remains the default), with no intents, styles or states. `--ui-kbd-bg` and `--ui-kbd-radius` are the component hooks. Every built-in adapter defines the component and sizes, so `checkAdapter` reports full coverage for the Bootstrap, Flowbite and Radix Themes adapters (319 of 319).

## 1.1.0

### Minor Changes

- 59d256b: Add `@uniskin/bootstrap`, a Bootstrap 5.3 adapter that defines the whole vocabulary: `checkAdapter` reports 297 of 297 combinations, so nothing falls back to the default skin. Colours, radii, type scale, hover shades and the `-subtle` / `-text-emphasis` pairs are Bootstrap's own, each as `var(--bs-*)` with Bootstrap's default as the fallback, so loading Bootstrap's stylesheet carries a customised theme through and leaving it out still renders Bootstrap's default look. Dark mode follows `data-bs-theme="dark"` as well as `.dark`, `[data-theme="dark"]` and `prefers-color-scheme`. Where a Bootstrap value misses WCAG AA the adapter adjusts it and says so in its README: form-control borders (3:1), a solid focus ring at Bootstrap's 0.25rem size, and darker intent text on light pages. `npx uniskin init --adapter bootstrap` installs and wires it, and `adapter: "bootstrap"` is treated as built in. The playground and the accessibility, contrast, keyboard and motion tests now cover a fourth skin.
