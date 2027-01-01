# @uniskin/shadcn

## 1.8.1

No changes in this release.

## 1.8.0

### Patch Changes

- d15a38f: `ui-secondary` text is now readable: menu items, command items, open accordion and collapsible labels and other secondary-coloured text use shadcn's `secondary-foreground` instead of the pale `secondary` fill.

## 1.7.0

No changes in this release.

## 1.6.0

### Minor Changes

- 0dda746: Text fields can show focus by the border colour alone: set `--ui-field-focus-ring: none` to remove the ring.

## 1.5.0

### Minor Changes

- be20bd1: Route component styles through `--ui-*` tokens instead of reading
  shadcn's `hsl(var(--…))` channel variables directly. Overriding `--ui-*`
  now re-themes the whole adapter — previously it meant overriding ~20
  channel-format variables. Six tokens are added for concepts the core
  vocabulary doesn't carry: `--ui-page`, `--ui-page-fg`, `--ui-muted-fg`,
  `--ui-input-border`, `--ui-elevated` and `--ui-elevated-fg`. The adapter
  also now emits `--popover`/`--popover-foreground`, so popover-derived
  surfaces resolve standalone instead of depending on a consumer's own
  shadcn stylesheet.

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

- Fill the shadcn and daisyUI adapters so `checkAdapter` reports the complete
  vocabulary:
  every documented component and modifier is now declared by the adapter.
  Where the default look already fits the skin the slot is declared empty, so
  those combinations render as before; the defs listed below are the ones that
  change what you see. shadcn gains real defs for
  `ui-modal`, `ui-slider`, `ui-pagination`, `ui-breadcrumb`, `ui-separator`,
  `ui-dropdown` and the combobox sub-parts, plus `--ui-success`,
  `--ui-warning` and `--ui-info` tokens so the full intent range is
  first-class under the skin. daisyUI gains real defs for `ui-tabs`,
  `ui-modal`, `ui-slider`, `ui-pagination`, `ui-breadcrumb`, `ui-separator`
  (divider), `ui-time-picker`, `ui-tag-remove`, the accordion/collapsible
  panels and the combobox sub-parts, mapped onto `--color-*`, `radius-box`,
  `radius-field` and `--size-selector`/`--size-field` variables.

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

## 1.0.1

### Patch Changes

- 7c50c4e: Documentation only: the package READMEs now describe 1.0 (the full 26-component vocabulary, the stability policy, the upgrade guide and `checkAdapter`), so the npm pages match the release. No code changes.

## 1.0.0

### Major Changes

- 6968e88: 1.0.0. The public surface is now stable under semver, and breaking it needs 2.0: the class vocabulary and its modifier sets, the native state hooks, the plugin options, the adapter interface and the `uniskin/adapter` and `uniskin/conformance` exports, the documented design tokens and per-component hooks, and the CLI. `docs/stability.md` lists what is stable, what is not (visual values, emitted CSS structure, undocumented variables), the deprecation rule and the supported Node (20, 22), Tailwind (from 4.3.3) and daisyUI (5) versions; `docs/migrating.md` covers the move from 0.x. There are no breaking changes from 0.8.0. The adapters now depend on `uniskin` as a peer at `^1.0.0` (the peer range was `>=0.1.0 <1.0.0`), so an adapter written for 0.x declares a new range to work with 1.0.

### Patch Changes

- Updated dependencies [6968e88]
  - uniskin@1.0.0

## 0.8.0

## 0.7.0

### Minor Changes

- 27af24d: Add `ui-dropdown`, `ui-menu`, `ui-menu-item`, `ui-menu-label` and `ui-menu-separator` (vocabulary v1.9): a CSS-only floating action menu and the same list un-floated. The dropdown hides its menu until `[open]` (a `<details>`), `aria-expanded="true"` on the trigger, `ui-active`, or `:popover-open`; closed items are not tabbable, and opening shows the panel at once so a script can focus the first item in the same tick. `data-placement` takes `bottom|top` with `start|end` (default `bottom-start`). Items tint on hover, `:focus-visible` (with a 2px ring) and `[data-highlighted]`; intents colour them (`ui-danger` for the destructive item), `ui-disabled` and `ui-active` are states, and `aria-checked="true"` shows a check mark that is kept out of the accessible name. The menu takes `ui-ghost`, `ui-soft`, `ui-sm` and `ui-lg`, with a 1px border so it stays visible on dark surfaces. Uniskin ships no JavaScript: the full keyboard contract (arrows, Home/End, typeahead, Escape returning focus, click-outside) is documented as the consumer's, and the playground has a short working handler. Hooks `--ui-menu-*` are in `docs/writing-adapters.md`. shadcn maps to `DropdownMenuContent` and daisyUI to its `menu` inside `dropdown-content`.
- 9dc2bb5: Add a drawer as a placement of `ui-modal`, with no new class: `data-placement="start|end|top|bottom"` on the modal docks the box to that edge and slides it in. `start` and `end` follow the writing direction; side drawers are full height and `--ui-modal-w` wide, top and bottom drawers are full width up to `--ui-drawer-h`. The slide is off under reduced motion. The open mechanisms, backdrop and the `<dialog>` guidance are the modal's own.
- f44f66a: Add `ui-breadcrumb`, `ui-pagination` and `ui-pagination-item`. The breadcrumb goes on the `<ol>` of a labelled `<nav>`, with decorative separators (empty alt text) and a bold `aria-current="page"` item; `ui-sm` and `ui-lg` set the size. The pagination goes on a `<ul>`: intents on the list fill the current page (`aria-current="page"` or `ui-active`), sizes set the item size, and items take `ui-disabled`. Hooks `--ui-breadcrumb-*` and `--ui-pagination-*` are in `docs/writing-adapters.md`.
- 59b4434: Add `ui-avatar`, `ui-skeleton` and `ui-separator`. The avatar is a circle for initials, an icon or an image, with intents, `ui-soft`, `ui-outline` and three sizes. The skeleton is a pulsing placeholder block that stops under reduced motion. The separator is a 1px rule, horizontal by default and vertical on `aria-orientation="vertical"`. Hooks `--ui-avatar-*`, `--ui-skeleton-*` and `--ui-separator-*` are documented in `docs/writing-adapters.md`; shadcn and daisyUI map the avatar fallback and the skeleton fill.
- d75d9da: Add `ui-slider` on the native `<input type="range">` (vocabulary v1.15): intents tint the thumb and the filled track, `ui-sm` and `ui-lg` set the size, and `ui-disabled` dims it. The filled part of the track is painted from a `--ui-slider-fill` percentage the consumer sets (one line of script, documented); without it the track is unfilled and the thumb alone shows the value. The track and thumb are styled for both WebKit/Blink and Firefox.

## 0.6.0

### Minor Changes

- c59e761: Add `ui-toast` and `ui-toast-region` (vocabulary v1.8): a fixed, stacking region (`data-placement="top|bottom"` with `start|center|end`, default `bottom-end`, safe-area aware, never blocking the page) and the messages in it. The neutral toast is a surface card with a 1px edge; intents give a solid fill, `ui-soft` a tint and `ui-outline` an accent edge; `ui-sm`/`ui-lg` set the size and `ui-loading` pulses it. A toast fades and rises in when inserted (`@starting-style`) and appears instantly under reduced motion. Buttons inside a toast, such as a ghost dismiss, take the toast's text colour for their label and focus ring so they stay legible and focusable on any fill. Hooks `--ui-toast-*` are documented in `docs/writing-adapters.md`, together with the entering-elements convention; the docs spell out what the consumer provides (the live region, timers, dismissal). shadcn maps to `Toast` and daisyUI to the `alert` look inside its `toast` container.
- c1c72a1: Add `ui-tooltip` and `ui-tooltip-anchor` (vocabulary v1.7): a CSS-only text bubble shown on hover and keyboard focus, which stays visible while the pointer is on it. Intents fill the bubble, `ui-soft` and `ui-outline` restyle it, `ui-sm`/`ui-lg` set the size, `ui-active` forces it visible, and `data-placement="top|bottom|start|end"` places it (`start` and `end` follow the writing direction). Component-scoped hooks `--ui-tooltip-*` are documented in `docs/writing-adapters.md`, along with the `data-placement` convention that later components share. The documentation states plainly that Escape cannot dismiss a CSS-only tooltip (WCAG 1.4.13) and that there is no collision handling. shadcn maps to `TooltipContent` and daisyUI to `tooltip-content`.

## 0.5.0

### Minor Changes

- be46bbe: Add `ui-progress` (vocabulary v1.6): a progress bar styled on the native `<progress>` element, with intents, `ui-outline` and `ui-ghost` styles and `ui-sm`/`ui-lg` sizes. An indeterminate `<progress>` shows a sliding bar, replaced by a dim full-width bar under `prefers-reduced-motion`. The bar keeps at least 3:1 against its track in all three skins in light and dark. Component-scoped hooks `--ui-progress-*` are documented in `docs/writing-adapters.md`; shadcn maps to `Progress` and daisyUI to `progress`.
- 416b1d7: Add `ui-accordion` and its parts `ui-accordion-item`, `ui-accordion-trigger` and `ui-accordion-panel` (vocabulary v1.5): a disclosure list built on native `<details>`/`<summary>`, so open/close, Enter/Space and the expanded state need no JavaScript. Intents tint the open trigger, `ui-outline`, `ui-ghost` and `ui-soft` change the list style, `ui-sm`/`ui-lg` set density, and the chevron and the panel reveal are CSS only (the reveal and transitions stop under reduced motion). Component-scoped hooks `--ui-accordion-*` are documented in `docs/writing-adapters.md`. shadcn maps to `Accordion` (borderless, `border-b` per item, hover underline) and daisyUI to `collapse`.

### Patch Changes

- acf11d5: Make the alert look independent of CSS emission order. The adapters painted `background-color`, `border-color` and `color` in the intent rules, which have the same specificity as `ui-soft`, `ui-ghost` and `ui-outline`, so the soft, ghost and outline looks only won because Tailwind happened to emit them later; adding unrelated rules could flip it (a soft success alert rendered at 2.5:1). The intent paints are now guarded with `:not()` on the style classes. Output is unchanged for existing markup.

## 0.4.0

### Minor Changes

- bb38532: Add `ui-table` and `ui-table-wrap` to the vocabulary (v1.4): native `<table>` styling via nested `th`/`td`/`tr`/`caption` selectors, `ui-soft` zebra, `ui-outline` cell grid, `ui-ghost` line-less, intents tinting header underline + selected-row fill, `ui-sm`/`ui-lg` density, `[aria-sort]` arrows, sticky `thead th`, tr-level selected/disabled and table-level `ui-loading`/`aria-busy`. Component-scoped hooks `--ui-table-*` documented in `docs/writing-adapters.md`. shadcn maps to `Table` (`border-b`, `hover:bg-muted/50`, selected `--muted`); daisyUI maps to `table`/`table-zebra`.

## 0.3.0

### Minor Changes

- b6f4ef4: Add `ui-field` with `ui-field-label`, `ui-field-hint` and `ui-field-error` (vocabulary v1.3): a label, control, help text and error stack for accessible forms in the default theme and both adapters, plus `[aria-invalid="true"]` styling on `ui-input`, `ui-textarea` and `ui-select` (danger border, in every style). Error text meets 4.5:1 and the invalid border 3:1 in light and dark; layout uses logical properties for right-to-left. Per-component hooks: `--ui-field-gap`, `--ui-field-label`, `--ui-field-hint`, `--ui-field-error`.
- 2360820: Add `ui-radio` (vocabulary v1.1): a native `<input type="radio">` restyled with the same intents, styles, sizes and states as `ui-checkbox`, in the default theme and both adapters, with dark mode and reduced-motion support. `ui-checkbox` and `ui-radio` now also render `<button role="checkbox|radio" aria-checked>` from headless libraries, and `ui-select` drops its chevron on `<select multiple>` and `<select size="N">`. Existing class names and rules are unchanged for current markup.
- 708b640: Add `ui-switch` (vocabulary v1.2): an on/off toggle drawn on a native `<input type="checkbox" role="switch">` or a headless `<button role="switch" aria-checked>`, with the same intents, styles, sizes and states as `ui-checkbox`, in the default theme and both adapters. The off track and thumb keep 3:1 contrast against the page surface in light and dark, the thumb travels with logical properties so it flips in right-to-left layouts, and transitions respect `prefers-reduced-motion` and `forced-colors`. Per-component hooks: `--ui-switch-size`, `--ui-switch-track`, `--ui-switch-thumb`, `--ui-switch-pad`.

### Patch Changes

- b2250c2: Raise non-text contrast of form-control boundaries and checked indicators to at least 3:1: checkbox, radio and field intent borders now use the intent's text colour (`--ui-<intent>-text`), the shadcn dark `ui-danger` colour is lighter, and the daisyUI neutral field and checkbox border is stronger. Fills and the `--ui-<intent>-text` / `-soft` / `-soft-fg` hooks keep their meaning.

## 0.2.0

### Minor Changes

- 14238bc: Dark mode and contrast. Adapters can declare `darkTokens` (emitted under `.dark, [data-theme="dark"]` and `prefers-color-scheme: dark`; new `dark: "media" | "class" | false` plugin option). The default and shadcn skins now ship dark palettes. Soft tints derive from the surface instead of white/black, a new `--ui-c-text` keeps neutral ghost/outline text readable on dark surfaces, and adapters can pin soft colours with `--ui-<intent>-soft` / `-soft-fg` (used by shadcn for `ui-secondary ui-soft`). daisyUI tokens now re-resolve on every `[data-theme]` element.

### Patch Changes

- 6fa090e: Accessibility fixes from the November audit. The default light palette's success and danger fills are darker (white text now at least 4.9:1) and warning outline/ghost text is darkened. Text fields focus with a solid 2px ring-colour outline, shadcn pressed outline buttons keep their focus ring, and daisyUI rings and bright-intent text use darkened colours. Every `animation` now has a `prefers-reduced-motion: reduce` override that stops it. New adapter hook `--ui-<intent>-text` pins an intent's text colour.
- d22d630: Raise the `tailwindcss` peer floor to `^4.3.3` — the oldest 4.x verified by the new `tailwind-compat` CI matrix (older releases serialize plugin utilities differently, and 4.0.0 does not forward the `@plugin` source location used to resolve relative adapter paths). Also throw a clear error when Tailwind's `@plugin` `this.src` context has an unexpected shape; a missing context still falls back to `process.cwd()` adapter resolution as before.

## 0.1.0

### Minor Changes

- b445b98: Initial 0.1.0 release: full v1 `ui-*` vocabulary (components, intents, styles, sizes, states) in the default theme, shadcn and daisyUI adapters.

### Patch Changes

- Updated dependencies [b445b98]
  - uniskin@0.1.0
