# @uniskin/bootstrap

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
