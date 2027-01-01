# uniskin

## 1.8.1

### Patch Changes

- 01b927c: Fix `uniskin add --jsx` to emit inline styles as React style objects with camelCase property names and quoted CSS custom properties.

## 1.8.0

### Minor Changes

- df13c25: Declarative JSON themes: `adapter: "./my-theme.json"` loads a theme written as data. The file is parsed with `JSON.parse` and validated before merging, so nothing in it runs. Ships `uniskin/adapter.schema.json` for editor completion and validation.

### Patch Changes

- eafc3d3: A custom adapter whose `name` is `"default"` is now applied. It used to be ignored without a warning.
- 728d4fa: Rewrite all HTML/SVG attributes that React spells differently (`tabindex`, `maxlength`, `colspan`, `autocomplete`, `contenteditable`, `datetime`, `inputmode`, `popovertarget`, `stroke-width`) alongside `class` and `for` in `uniskin add --jsx`.
- 916b5f5: Let `uniskin add` find a snippet by any of its classes, so part names such as `card-header` or `toggle-group` no longer fail with `No snippet`.
- 705bfdb: `uniskin check` no longer reports `clean` when it scanned no files (it now exits 1), and `--prefix uk-` works like `--prefix uk`.
- 3067bfa: Convert CSS `<angle>` hue units (`turn`, `rad`, `grad`) to degrees for `hsl()` and `oklch()` in `readableOn()`/`contrastOn()`, and clamp `hsl()` saturation and lightness to `0–100%`.
- b5590a7: Numbers and fallback arrays in adapter declarations are emitted as written. They used to be dropped, turned into objects, or could crash the build.
- 2c3fad0: `uniskin init` no longer rejects a declared Tailwind range that leaves parts open, such as `^4` or `>=4`, before Tailwind is installed.
- 406ad6d: `ui-rating` shows its value in forced-colors mode. Filled and empty stars used to be drawn in the same colour.
- 972e086: Improve text contrast for menu and command items on soft, highlighted and active backgrounds.
- ef74e6a: A component name that is not in the vocabulary (`components: { buton: … }`) in a JS adapter now gives a warning, and `checkAdapter` lists it in `unknownSlots`. Its CSS is still emitted.

## 1.7.0

### Minor Changes

- a188f0e: `uniskin check` now scans PHP, Twig and ERB files and skips class names built
  at runtime. `uniskin --version` prints the installed version.

### Patch Changes

- a188f0e: Fix a build crash on keyframe names with RegExp characters and on `undefined`
  token values (which now keep the default). `uniskin check` no longer reports
  `data-class` attributes, and `uniskin add constructor` is rejected.
- ada8ef1: Add npm keywords so the package is easier to find.

## 1.6.0

### Minor Changes

- 64cf046: Add `colorVariant(color, foreground)` to `uniskin/adapter`: one call gives a component a colour of your own, with solid, outline, soft and ghost looks.
- 0dda746: Text fields can show focus by the border colour alone: set `--ui-field-focus-ring: none` to remove the ring.
- 7ba54c2: Headless libraries such as Radix can drop the accordion and collapsible frame and chevron with `--ui-accordion-*` and `--ui-collapsible-*` hooks, and position a toast viewport themselves with `data-placement="custom"`.
- 07c4878: Skeletons can drop their border, highlight and animation with `--ui-skeleton-border`, `--ui-skeleton-shine` and `--ui-skeleton-animation`.

### Patch Changes

- 8b6a27c: A sticky table header with two or more rows keeps them stacked instead of collapsing them onto each other.

## 1.5.0

### Minor Changes

- 0506d86: Add `uniskin add <component>` to the CLI: it prints the component's
  documented markup (the same snippet the docs site shows, extracted from
  `docs/vocabulary.md`), with `--list` to enumerate components and `--jsx`
  to rewrite `class`/`for` for React.
- eee82f9: Add `uniskin check [paths...]` to the CLI: it scans `class`/`className`
  attributes for `ui-*` classes that don't exist, modifiers a component can't
  take (checked against the coverage matrix), and modifiers without a
  component — exiting non-zero for CI. `--prefix` covers custom prefixes and
  `--allow` accepts adapter variant classes.
- 967f13b: Add `uniskin snippets` to the CLI: it writes `.vscode/uniskin.code-snippets`
  so editors expand `ui-<component>` prefixes into the documented markup;
  `--stdout` prints the JSON instead for other editors.
- e2a6291: Add `data-inline` to `ui-input-addon`: placed first or last inside a
  `ui-input-group`, the addon floats over the field as an icon-inside-the-
  input marker — no border or fill, `pointer-events: none`, and the edge
  control's padding and radii adjust to clear it. The whole behaviour is
  gated behind `@supports selector(:has(*))`: browsers without `:has()`
  keep the plain joined addon rather than an overlapping icon.

### Patch Changes

- ab63d0d: Strengthen adapter validation: modules whose exports have the adapter
  shape but malformed fields (non-string `name`, non-record `tokens`,
  non-object `components`, …) are now rejected with a message naming the
  field instead of producing half-merged CSS. Path adapters resolving
  outside the project root now print a one-time warning — loading an
  adapter executes its code in the build; see SECURITY.md's new "Trust
  boundary" section.
- 3a0a308: Emit the `!important` declarations of `@media (forced-colors: active)`
  rules through the base channel instead of component candidates. When a consumer builds with Tailwind's
  `important` flag, candidates get every declaration marked `!important` —
  which doubled the literal `!important` values in the switch's
  forced-colors block into `!important !important`, an invalid value that
  lightningcss drops, silently removing the high-contrast fallback. Base
  output is not marked by the flag, and always emits (the blocks are small);
  forced-colors declarations keep their `!important` precedence.
- fd92b3d: Fix the `warnUnsupported` summary line undercounting missing whole
  components: an absent component now contributes its full documented
  matrix (base + intents + styles + sizes + states) to the "N modifier
  combinations fall back" count — the same accounting `checkAdapter`
  already used — instead of `1`.
- 81bbf73: Fix `init --dry-run` printing backslash paths in the diff header on Windows
  (forward slashes now), and drop `shell: true` from the CLI's package-manager
  spawns — modern Node resolves `.cmd` executables via PATHEXT itself, and the
  shell turned any future user-influenced argument into an injection sink.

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
- 0fa6132: Warn when `@plugin "uniskin"` receives unknown options (with suggestions for common typos) instead of silently ignoring them.

- Handle EOF / cancelled readline prompts cleanly in the `uniskin` CLI instead of throwing an uncaught `ERR_USE_AFTER_CLOSE` error.

- Preserve existing `@media (prefers-reduced-motion: reduce)` declarations when adding `animation: none` in `buildRules`.

- Recognize Windows absolute paths (such as `C:\path\to\adapter.js`) as file paths in `resolveAdapter`.

- Use a negative lookahead (`(?![-\w])`) when re-prefixing keyframe names so hyphenated custom animations like `ui-spin-custom` are not rewritten.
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
- aba18e6: Add `@uniskin/flowbite`, a Flowbite adapter that defines the whole vocabulary: `checkAdapter` reports 297 of 297 combinations, so nothing falls back to the default skin. Flowbite is Tailwind utilities, so its tokens are Tailwind's palette: every colour is a `var(--color-*)` with the palette value as the fallback, and overriding `--color-blue-700` in `@theme` re-themes the skin. Dark mode is Flowbite's `.dark` class (also `[data-theme="dark"]` and `prefers-color-scheme`). Where a Flowbite value misses WCAG AA the adapter adjusts it and says so in its README: form-control borders (3:1), a solid 4px focus ring, and darker intent text on light pages. `npx uniskin init --adapter flowbite` installs and wires it, and `adapter: "flowbite"` is treated as built in. The shared accessibility, contrast, keyboard and motion tests now run a fifth skin.
- c57192c: Add `@uniskin/radix`, a Radix Themes adapter that defines the whole vocabulary: `checkAdapter` reports 297 of 297 combinations, so nothing falls back to the default skin. Colours are Radix's 12-step scales, read as `var(--blue-9, #3e63dd)` with the Radix value as the fallback, so loading Radix Themes' stylesheet (or overriding a step) carries a custom scale through and leaving it out still renders the default Radix look. Steps keep their Radix roles (3 soft, 9 solid, 10 hover, 11 text, 12 high-contrast). Dark mode is Radix's `.dark` / `.dark-theme` (also `[data-theme="dark"]` and `prefers-color-scheme`). Where a Radix value misses WCAG AA the adapter adjusts it and says so in its README: solid green and red fills, soft success and warning text, text-field borders (3:1) and a solid focus ring. `npx uniskin init --adapter radix` installs and wires it, and `adapter: "radix"` is treated as built in. The shared accessibility, contrast, keyboard and motion tests now run a sixth skin.

### Patch Changes

- c57192c: Lighten the default menu-item hover tint from 9% to 6% of the item's text colour. Measured on the settled colours (the earlier test sampled mid-fade), the danger and warning items fell to 4.4 to 4.5:1 on hover; at 6% every intent stays at or above 4.5:1 apart from the recorded daisyUI dark primary.

## 1.0.1

### Patch Changes

- 7c50c4e: Documentation only: the package READMEs now describe 1.0 (the full 26-component vocabulary, the stability policy, the upgrade guide and `checkAdapter`), so the npm pages match the release. No code changes.

## 1.0.0

### Major Changes

- 6968e88: 1.0.0. The public surface is now stable under semver, and breaking it needs 2.0: the class vocabulary and its modifier sets, the native state hooks, the plugin options, the adapter interface and the `uniskin/adapter` and `uniskin/conformance` exports, the documented design tokens and per-component hooks, and the CLI. `docs/stability.md` lists what is stable, what is not (visual values, emitted CSS structure, undocumented variables), the deprecation rule and the supported Node (20, 22), Tailwind (from 4.3.3) and daisyUI (5) versions; `docs/migrating.md` covers the move from 0.x. There are no breaking changes from 0.8.0. The adapters now depend on `uniskin` as a peer at `^1.0.0` (the peer range was `>=0.1.0 <1.0.0`), so an adapter written for 0.x declares a new range to work with 1.0.

## 0.8.0

### Minor Changes

- 73526ca: Add `uniskin/conformance` with `checkAdapter(adapter)`: compares an adapter with the documented coverage matrix and reports how many combinations it defines, which components and modifiers fall back to the default style, and any slot keys that are never emitted. Nothing in an adapter is required; this shows how far a port has got. The unit tests also prove the contract with a deliberately different third adapter that defines almost nothing. The coverage matrix no longer lists `disabled` and `active` for `ui-table`: those are `<tr>` selectors inside the table's base rule, not slots.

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
- 5f1e5ca: `ui-badge`, `ui-alert` and `ui-card.ui-outline` now read their border colour from `--ui-c-border`, so an adapter can pin it per intent with `--ui-<intent>-border`. The fallback is the accent colour, so nothing changes unless a pin is set.

## 0.4.0

### Minor Changes

- a3ed9df: Adapters can now declare their own `@keyframes` (`keyframes`, merged over the built-in `spin`/`pulse` and re-prefixed with the consumer's `prefix`) and choose where dark tokens are emitted (`darkRootSelector`, default `.dark, [data-theme="dark"]`). Both are optional, so existing adapters are unaffected.
- 10f416e: New optional tokens, all defaulting to today's look: `--ui-overlay` and `--ui-overlay-soft` for the modal scrim and soft veil (light and dark sets), and per-intent pins `--ui-<intent>-hover`, `--ui-<intent>-border` and `--ui-<intent>-soft-hover` (exposed as `--ui-c-hover`, `--ui-c-border`, `--ui-c-soft-hover` on every intent). Scale-driven adapters can now remap tokens instead of rewriting button style slots.
- bb38532: Add `ui-table` and `ui-table-wrap` to the vocabulary (v1.4): native `<table>` styling via nested `th`/`td`/`tr`/`caption` selectors, `ui-soft` zebra, `ui-outline` cell grid, `ui-ghost` line-less, intents tinting header underline + selected-row fill, `ui-sm`/`ui-lg` density, `[aria-sort]` arrows, sticky `thead th`, tr-level selected/disabled and table-level `ui-loading`/`aria-busy`. Component-scoped hooks `--ui-table-*` documented in `docs/writing-adapters.md`. shadcn maps to `Table` (`border-b`, `hover:bg-muted/50`, selected `--muted`); daisyUI maps to `table`/`table-zebra`.

### Patch Changes

- f88f506: Adapter warnings are more accurate. `warnUnsupported` now checks an adapter against the documented coverage matrix instead of every modifier, so a conforming adapter is no longer warned about combinations that are not part of the vocabulary. Slot keys outside the known modifier sets (for example `styles: { classic: … }`) are now reported instead of being silently dropped.

## 0.3.0

### Minor Changes

- c25280a: Stop printing the long "adapter does not define" warning for the built-in adapters (`default`, `shadcn`, `daisyui`), whose fallbacks to the default style are intentional. Third-party adapters now get a single summary line. Add a `debug` plugin option (or `UNISKIN_DEBUG=1`) that prints the full detailed list. Generated CSS is unchanged.
- b6f4ef4: Add `ui-field` with `ui-field-label`, `ui-field-hint` and `ui-field-error` (vocabulary v1.3): a label, control, help text and error stack for accessible forms in the default theme and both adapters, plus `[aria-invalid="true"]` styling on `ui-input`, `ui-textarea` and `ui-select` (danger border, in every style). Error text meets 4.5:1 and the invalid border 3:1 in light and dark; layout uses logical properties for right-to-left. Per-component hooks: `--ui-field-gap`, `--ui-field-label`, `--ui-field-hint`, `--ui-field-error`.
- 2360820: Add `ui-radio` (vocabulary v1.1): a native `<input type="radio">` restyled with the same intents, styles, sizes and states as `ui-checkbox`, in the default theme and both adapters, with dark mode and reduced-motion support. `ui-checkbox` and `ui-radio` now also render `<button role="checkbox|radio" aria-checked>` from headless libraries, and `ui-select` drops its chevron on `<select multiple>` and `<select size="N">`. Existing class names and rules are unchanged for current markup.
- 708b640: Add `ui-switch` (vocabulary v1.2): an on/off toggle drawn on a native `<input type="checkbox" role="switch">` or a headless `<button role="switch" aria-checked>`, with the same intents, styles, sizes and states as `ui-checkbox`, in the default theme and both adapters. The off track and thumb keep 3:1 contrast against the page surface in light and dark, the thumb travels with logical properties so it flips in right-to-left layouts, and transitions respect `prefers-reduced-motion` and `forced-colors`. Per-component hooks: `--ui-switch-size`, `--ui-switch-track`, `--ui-switch-thumb`, `--ui-switch-pad`.

### Patch Changes

- b2250c2: Raise non-text contrast of form-control boundaries and checked indicators to at least 3:1: checkbox, radio and field intent borders now use the intent's text colour (`--ui-<intent>-text`), the shadcn dark `ui-danger` colour is lighter, and the daisyUI neutral field and checkbox border is stronger. Fills and the `--ui-<intent>-text` / `-soft` / `-soft-fg` hooks keep their meaning.

## 0.2.0

### Minor Changes

- 6fa090e: Accessibility fixes from the November audit. The default light palette's success and danger fills are darker (white text now at least 4.9:1) and warning outline/ghost text is darkened. Text fields focus with a solid 2px ring-colour outline, shadcn pressed outline buttons keep their focus ring, and daisyUI rings and bright-intent text use darkened colours. Every `animation` now has a `prefers-reduced-motion: reduce` override that stops it. New adapter hook `--ui-<intent>-text` pins an intent's text colour.
- acd7a8f: Add a `uniskin` CLI: `npx uniskin init` installs the packages for an adapter (default, shadcn or daisyui) with the detected package manager and idempotently adds the `@plugin` line(s) to your Tailwind v4 stylesheet (`--adapter`, `--css`, `--yes`, `--dry-run`), and `npx uniskin new-adapter <name>` scaffolds an adapter. The plugin entry is unchanged and the CLI has no dependencies.
- 14238bc: Dark mode and contrast. Adapters can declare `darkTokens` (emitted under `.dark, [data-theme="dark"]` and `prefers-color-scheme: dark`; new `dark: "media" | "class" | false` plugin option). The default and shadcn skins now ship dark palettes. Soft tints derive from the surface instead of white/black, a new `--ui-c-text` keeps neutral ghost/outline text readable on dark surfaces, and adapters can pin soft colours with `--ui-<intent>-soft` / `-soft-fg` (used by shadcn for `ui-secondary ui-soft`). daisyUI tokens now re-resolve on every `[data-theme]` element.

### Patch Changes

- d3939b8: Resolve `adapter` relative to the stylesheet that declared `@plugin` (falling back to the process cwd for direct JS use), so relative adapter paths and adapter package names work when Tailwind runs from a different directory — e.g. a monorepo root or a CSS file in a subfolder. ESM-only adapters and `.ts` adapter files load wherever the Node runtime can load them, and resolution failures now name the module path and the underlying cause.
- 12c343e: Emit `@keyframes` and `animation:` references under the configured `prefix` (e.g. `uk-spin`, `uk-pulse`) instead of the hard-coded `ui-*` names.
- d22d630: Raise the `tailwindcss` peer floor to `^4.3.3` — the oldest 4.x verified by the new `tailwind-compat` CI matrix (older releases serialize plugin utilities differently, and 4.0.0 does not forward the `@plugin` source location used to resolve relative adapter paths). Also throw a clear error when Tailwind's `@plugin` `this.src` context has an unexpected shape; a missing context still falls back to `process.cwd()` adapter resolution as before.

## 0.1.0

### Minor Changes

- b445b98: Initial 0.1.0 release: full v1 `ui-*` vocabulary (components, intents, styles, sizes, states) in the default theme, shadcn and daisyUI adapters.
