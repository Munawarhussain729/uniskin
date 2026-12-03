# Vocabulary reference

Every class in Uniskin vocabulary v1.28, grouped by component. The prefix is
`ui-` by default — if you set `prefix: "uk"` in the `@plugin` options,
read every `ui-*` class below as `uk-*`.

Classes are emitted on demand by Tailwind's automatic content detection
and modifiers compile to compound selectors (`.ui-button.ui-primary`),
so the same modifier can mean different things on different components.

## Modifier kinds

| Kind   | Classes | Omitted means |
|--------|---------|---------------|
| Intent | `ui-primary`, `ui-secondary`, `ui-success`, `ui-warning`, `ui-danger` | neutral |
| Style  | `ui-outline`, `ui-ghost`, `ui-soft` | solid |
| Size   | `ui-sm`, `ui-lg` | md |
| State  | `ui-disabled`, `ui-loading`, `ui-active` | — |

Intents and styles combine freely — `ui-danger ui-outline` needs no
special rule. Intents set the `--ui-c*` accent variables on the element;
styles map those variables to real properties. Not every component
supports every modifier; each section below lists exactly what applies.

## States and their native equivalents

Per [decision 002](decisions/002-vocabulary-modifiers-and-state.md),
each state class is emitted together with its native-attribute
selectors, so either form produces the same styling:

| Class         | Also matches |
|---------------|--------------|
| `ui-disabled` | `:disabled`, `[aria-disabled="true"]` |
| `ui-loading`  | `[aria-busy="true"]` |
| `ui-active`   | `[aria-selected="true"]`, `[aria-pressed="true"]` |

Prefer the attribute whenever the element supports it — the same state
is then both styled and accessible. The class exists for elements with
no native equivalent (a `<div>` modal, an `<a>` button) and for
imperative toggling from JS.

## Components

### `ui-button`

Action element — `<button>`, `<a>`, or `<input type="submit">`.

```html
<button class="ui-button ui-primary">Save</button>
<button class="ui-button ui-danger ui-outline ui-sm">Delete</button>
<a class="ui-button ui-ghost" href="/docs">Docs</a>
```

- **Intents:** all five; unset is neutral.
- **Styles:** `ui-outline` (bordered, fills on hover), `ui-ghost`
  (transparent, soft tint on hover), `ui-soft` (tinted background).
- **Sizes:** `ui-sm`, `ui-lg`.
- **States:** `ui-disabled`, `ui-loading` (spinner via `::after`),
  `ui-active` (pressed inset).
- **Native equivalents:** `:disabled`, `[aria-disabled="true"]`,
  `[aria-busy="true"]`, `[aria-pressed="true"]`. `ui-loading` also
  disables pointer events; pair it with `aria-busy="true"` for
  assistive tech.
- Every variant has `:focus-visible` ring styling.

### `ui-button-group`

A set of related `ui-button`s joined into one visual control cluster. The
wrapper only joins geometry: intents, styles, sizes and states stay on the
child buttons, links or submit inputs.

```html
<div class="ui-button-group" role="group" aria-label="Text alignment">
  <button class="ui-button ui-outline">Start</button>
  <button class="ui-button ui-outline ui-active" aria-pressed="true">Center</button>
  <button class="ui-button ui-outline">End</button>
</div>

<div class="ui-button-group" data-orientation="vertical" role="group" aria-label="Export">
  <button class="ui-button ui-outline">CSV</button>
  <button class="ui-button ui-outline">PDF</button>
</div>
```

- **Modifiers:** none on the group. Use the existing `ui-button` intents,
  styles, sizes and states on the children instead.
- **Orientation:** horizontal by default; `data-orientation="vertical"`
  stacks the children. There is no responsive orientation.
- **Children:** direct `.ui-button` elements (`button`, `a` or
  `<input type="submit">`) are joined. Internal radii are removed, outer
  radii use logical directions for RTL, adjacent borders collapse by 1px,
  and hover/focus/active/disabled children rise above their neighbours.
- **Hooks:** `--ui-button-group-radius` (outer radius, default the button
  radius), `--ui-button-group-separator` (internal seam colour) and
  `--ui-button-group-shadow` (default none).
- **Consumer provides:** `role="group"` plus `aria-label` or
  `aria-labelledby` when the visible labels do not already make the
  relationship clear. Use `role="toolbar"` only for a real toolbar and supply
  the toolbar keyboard pattern yourself. Every child remains a real button or
  link, so Tab navigation is native. Toggle behaviour is not created by the
  visual group: a single-select or multi-select group needs truthful
  `aria-pressed`/`aria-selected` state and behaviour from the consumer.
  Disabled children use `:disabled` or `aria-disabled` truthfully. Keep
  labels short or handle wrapping outside the component; a joined group does
  not wrap internally because wrapped rows make the joined radius ambiguous.

### `ui-link`

A text link for inline navigation. It is intentionally separate from
`ui-button`: a link navigates, a button performs an action. Medium inherits
the surrounding text size, so the link can sit inside prose or headings.

```html
<p>
  Read the <a class="ui-link ui-primary" href="/docs">documentation</a>
  or <a class="ui-link ui-danger ui-sm" href="/refund">request a refund</a>.
</p>
```

- **Intents:** all five. Unset is neutral body text with an underline, not an
  unlabelled colour-only link.
- **Styles:** none. `ui-outline`, `ui-ghost` and `ui-soft` do not apply.
- **Sizes:** `ui-sm`, `ui-lg`; medium inherits the surrounding text size.
- **States:** `ui-disabled` and `ui-active`. There is no loading state.
- **Native/current equivalents:** `[aria-disabled="true"]` for disabled and
  `[aria-selected="true"]`/`[aria-pressed="true"]` for `ui-active` through the
  shared state emitters. `[aria-current]` is styled as a current navigation
  link. Current and active links use weight and a thicker underline in
  addition to colour.
- **Focus:** the shared visible `:focus-visible` ring, with a small radius.
- **Hooks:** `--ui-link-color`, `--ui-link-hover-color`,
  `--ui-link-underline-color`, `--ui-link-underline-offset` and
  `--ui-link-underline-thickness`.
- **Consumer provides:** a real `<a href>` whenever navigation is possible.
  Do not put `ui-link` on a button merely to make it look like a link. For a
  disabled link, remove `href` or otherwise prevent activation, set
  `aria-disabled="true"`, and remove it from keyboard order; the class alone
  is not accessible. Use `aria-current="page"` (or the correct token) for the
  current location, and write meaningful link text. If the link opens a new
  context or downloads a file, the content must say so where required.

### `ui-file`

Native file picker — `<input type="file">`. The browser keeps the filename
text, activation behaviour and keyboard operation; Uniskin styles the control
and the standard `::file-selector-button` pseudo-element. There is no wrapper
or replacement button.

```html
<div class="ui-field">
  <label class="ui-field-label" for="avatar">Avatar</label>
  <input class="ui-file ui-primary" id="avatar" type="file" accept="image/*" aria-describedby="avatar-hint" />
  <p class="ui-field-hint" id="avatar-hint">PNG or JPEG, at most 2 MB.</p>
</div>
```

- **Intents:** all five; tint the boundary, focus and selector-button accent.
- **Styles:** `ui-outline` (accent border), `ui-ghost` (borderless until
  focus), `ui-soft` (filled background), matching the text-field controls.
- **Sizes:** `ui-sm`, `ui-lg`; they scale the control and selector-button
  padding.
- **States:** `ui-disabled`, `ui-loading`, `ui-active`.
- **Native equivalents:** `:disabled`, `[aria-disabled="true"]`,
  `[aria-busy="true"]`, `[aria-selected="true"]` and `[aria-pressed="true"]`
  through the shared state emitters. `[aria-invalid="true"]` gets the danger
  boundary in `base`, as it does on `ui-input`.
- **Hooks:** `--ui-file-min-h`, `--ui-file-gap` (logical space before the
  filename), `--ui-file-button-bg`, `--ui-file-button-fg`,
  `--ui-file-button-hover-bg`, `--ui-file-button-border`,
  `--ui-file-button-radius`, `--ui-file-button-pad-x` and
  `--ui-file-button-pad-y`.
- **Consumer provides:** a persistent visible label, appropriate `accept` and
  `multiple` attributes, constraints in hint text connected with
  `aria-describedby`, and validation through `aria-invalid` plus error text.
  Upload progress, removal, previews and drag-and-drop are outside this
  component. Safari and Chromium lay the native filename out differently;
  do not fixed-width the control so narrowly that either the button or the
  filename clips.

### `ui-input`

Single-line text field — `<input>` (text, email, number, …).

```html
<input class="ui-input" placeholder="you@example.com" />
<input class="ui-input ui-danger ui-sm" value="bad value" />
```

- **Intents:** all five; tint the border and the focus ring.
- **Styles:** `ui-outline` (accent border), `ui-ghost` (borderless until
  focus), `ui-soft` (filled background).
- **Sizes:** `ui-sm`, `ui-lg`.
- **States:** `ui-disabled`, `ui-loading`, `ui-active`.
- **Native equivalents:** `:disabled`, `[aria-disabled="true"]`,
  `[aria-busy="true"]`, `[aria-selected="true"]`.

### `ui-textarea`

Multiline text field — `<textarea>`. Same contract as `ui-input`, with a
default `min-height` and vertical resize.

```html
<textarea class="ui-textarea ui-soft ui-lg" rows="4"></textarea>
```

- **Intents / styles / sizes / states:** identical to `ui-input`.
- **Native equivalents:** identical to `ui-input`.

### `ui-select`

Dropdown — `<select>`. Renders an inline chevron (no extra markup), so
keep the element's own `<option>` children.

```html
<select class="ui-select ui-primary">
  <option>Small</option>
  <option>Large</option>
</select>
```

- **Intents / styles / sizes / states:** identical to `ui-input`; the
  size modifiers also adjust the chevron padding.
- **Native equivalents:** identical to `ui-input`.
- **Listbox selects:** `<select multiple>` and `<select size="N">` (N > 1)
  render as a list, so the chevron is dropped and the element grows to
  fit its rows. `<optgroup>` and `<option>` keep the browser's own
  styling; Uniskin does not restyle the popup.

### `ui-input-group`, `ui-input-addon`

A text input or select joined to static prefix/suffix content and, when
needed, one action button. DOM order is the visual order: the first child is
the inline-start side, the last child the inline-end side, and RTL follows
that logical order. There is exactly one primary control in a group.

```html
<div class="ui-field">
  <label class="ui-field-label" for="site">Website</label>
  <div class="ui-input-group">
    <span class="ui-input-addon" id="site-prefix">https://</span>
    <input class="ui-input" id="site" type="url" aria-describedby="site-prefix" />
  </div>
</div>

<div class="ui-input-group ui-sm">
  <input class="ui-input" type="search" aria-label="Search" />
  <button class="ui-button ui-primary" type="button">Search</button>
</div>
```

- **Group sizes:** `ui-sm` and `ui-lg` on `ui-input-group`; they size the
  control, static addons and any joined button together. Medium is the
  default. There are no intent, style or state modifiers on the group or
  addon: intents and styles stay on the `ui-input`/`ui-select`, and states
  stay on the control or button itself.
- **Children:** direct `ui-input`, `ui-select`, `ui-input-addon` and
  `ui-button` children participate in the join. `ui-input-addon` is static
  text or icon content. `ui-file` is not part of the contract because its
  native selector button and layout are browser-specific.
- **Geometry:** the group is flex, nowrap and full width. Addons keep their
  content width while the control can shrink (`min-width: 0`). Internal radii
  are removed, outer radii use logical directions, and adjacent borders
  collapse by 1px. Hover, invalid, active and focused controls/buttons rise
  above neighbours so their boundary and ring are not clipped.
- **Selects:** size modifiers preserve inline-end padding for the native
  chevron even when a suffix follows. Keep suffix addons concise.
- **Hooks:** `--ui-input-group-radius`, `--ui-input-group-fs`,
  `--ui-input-addon-bg`, `--ui-input-addon-fg`, `--ui-input-addon-border` and
  `--ui-input-addon-px`.
- **Consumer provides:** the control still needs its own accessible name;
  addon text is visual and is not automatically part of that name. When addon
  text is needed to understand the value (`https://`, a unit or currency),
  give the addon an `id` and reference it with `aria-describedby` on the
  control. Decorative icons use `aria-hidden="true"`. Keep labels, hints and
  errors in `ui-field` outside the group. `aria-invalid`, `aria-disabled` and
  `:disabled` belong on the control, not the wrapper. Joined buttons remain
  real buttons with their own labels. Do not put two primary controls in one
  group. Keep addons short; long prefix text can crowd the control at small
  widths, so move long explanations into the label or hint instead. Use normal
  bidirectional isolation (for example `<bdi dir="ltr">`) when addon text such
  as a URL does not share the surrounding direction; keep direction-changing
  attributes off the addon element itself so its logical radii continue to
  follow the group.

### `ui-checkbox`

Native checkbox restyled — `<input type="checkbox">`. The check mark is
drawn with `::after`; no wrapper needed.

```html
<label>
  <input type="checkbox" class="ui-checkbox ui-success" checked />
  Subscribe
</label>
```

- **Intents:** all five; set the checked fill color.
- **Styles:** `ui-outline` (accent border, mark drawn in the accent
  color), `ui-ghost` / `ui-soft` (muted box, soft fill when checked).
- **Sizes:** `ui-sm`, `ui-lg` (box size via `--ui-check-size`).
- **States:** `ui-disabled`, `ui-loading`, `ui-active`.
- **Native equivalents:** `:disabled`, `[aria-disabled="true"]`,
  `[aria-busy="true"]`. Checked and indeterminate styling comes from the
  real `:checked` / `:indeterminate` pseudo-classes — no extra classes.
- **Headless checkboxes:** `<button role="checkbox" aria-checked="true">`
  (or `"mixed"`) renders checked / indeterminate too, so Radix, Ark and
  similar libraries work without extra classes. The library owns the
  click and Space handling.
- **Indeterminate needs JS:** no HTML attribute sets `:indeterminate`;
  it only exists as a DOM property, so set it from script:
  `input.indeterminate = true`. It clears when the user toggles the box
  and has no effect on the submitted value.

### `ui-radio`

Native radio restyled — `<input type="radio">`. The dot is drawn with
`::after`; no wrapper needed. Put the class on the **input**, not on a
`<label>`.

```html
<fieldset>
  <legend>Plan</legend>
  <label><input type="radio" name="plan" class="ui-radio ui-primary" checked /> Free</label>
  <label><input type="radio" name="plan" class="ui-radio ui-primary" /> Pro</label>
</fieldset>
```

- **Intents:** all five; set the checked fill color.
- **Styles:** `ui-outline` (accent border, dot in the accent color),
  `ui-ghost` / `ui-soft` (muted circle, soft fill when checked).
- **Sizes:** `ui-sm`, `ui-lg` (circle size via `--ui-radio-size`, dot
  size via `--ui-radio-dot-size`, dot color via `--ui-radio-dot`).
- **States:** `ui-disabled`, `ui-loading`, `ui-active`.
- **Native equivalents:** `:checked`, `:disabled`,
  `[aria-disabled="true"]`, `[aria-busy="true"]`, and
  `[aria-checked="true"]` for `<button role="radio">` from a headless
  library.
- **You provide:** a shared `name`, a visible label (wrapping `<label>`
  or `for`) and a group label (`<fieldset>` + `<legend>`, or
  `role="radiogroup"` with `aria-labelledby`). Single selection, one tab
  stop and arrow-key movement are native for same-`name` inputs; for
  `role="radio"` buttons the library owns roving tabindex and arrows.

### `ui-switch`

On/off toggle. The track is the element's own background and the thumb is
drawn with `::after`; no wrapper needed. Put the class on the **input**
(or the `<button>`), not on a `<label>`.

```html
<label>
  <input type="checkbox" role="switch" class="ui-switch ui-success" checked />
  Notifications
</label>
<!-- headless / non-native -->
<button type="button" role="switch" aria-checked="true" aria-label="Wi-Fi" class="ui-switch"></button>
```

- **Intents:** all five; set the on-state track color. The off track is a
  neutral grey that keeps at least 3:1 against the page surface.
- **Styles:** `ui-outline` (transparent track, accent border and thumb),
  `ui-ghost` / `ui-soft` (muted or tinted track, soft fill when on).
- **Sizes:** `ui-sm`, `ui-lg` (height via `--ui-switch-size`, width is
  1.75 times the height; thumb inset via `--ui-switch-pad`, off track via
  `--ui-switch-track`, thumb via `--ui-switch-thumb`).
- **States:** `ui-disabled`, `ui-loading` (the thumb pulses), `ui-active`.
- **Native equivalents:** `:checked`, `:disabled`,
  `[aria-disabled="true"]`, `[aria-busy="true"]`, and
  `[aria-checked="true"]` for `<button role="switch">` from a headless
  library. Use `aria-checked`, not `aria-pressed` / `ui-active`: a
  `ui-button ui-active` is a toggle button, a switch is a different role.
- **You provide:** an accessible name (visible label, `aria-label` or
  `aria-labelledby`); for `<button role="switch">` also the click and
  Space handling and the `aria-checked` value. The native checkbox
  version toggles with Space and submits with its form.
- **Notes:** the thumb moves with `margin-inline-start`, so it flips in
  right-to-left layouts. `ui-switch` and `ui-checkbox` are different
  components and never share an element. In forced-colors mode the track
  and thumb use system colors (`Canvas`, `ButtonText`, `Highlight`).

### `ui-field`, `ui-field-label`, `ui-field-hint`, `ui-field-error`

Form-field layout: a vertical stack of label, control, help text and error
message. CSS only; it supplies spacing, type and colour, **you** supply the
wiring that makes it accessible.

```html
<div class="ui-field">
  <label class="ui-field-label" for="email">Email</label>
  <input class="ui-input" id="email" type="email" value="oops"
         aria-invalid="true" aria-describedby="email-hint email-error" />
  <p class="ui-field-hint" id="email-hint">We only use it for receipts.</p>
  <p class="ui-field-error" id="email-error">Enter an email like name@example.com.</p>
</div>
```

- **Parts:** `ui-field` (the stack), `ui-field-label` (put it on a
  `<label for>`), `ui-field-hint` (help text), `ui-field-error` (error
  message). None take intents, styles, sizes or states.
- **`aria-invalid`:** `ui-input`, `ui-textarea` and `ui-select` with
  `aria-invalid="true"` get the `ui-danger` border, also with `ui-outline`,
  `ui-ghost` and `ui-soft`. No class needed; the attribute is both the
  styling hook and the accessible state. Set it only after validation, and
  remove it (or set `"false"`) when the value becomes valid.
- **You provide:** `for`/`id` on the label, `aria-describedby` on the control
  listing the hint and error ids (space separated), `aria-invalid`, and
  `role="alert"` (or `aria-live`) on the error if it appears while the user is
  typing. An empty `ui-field-hint` / `ui-field-error` is hidden
  (`:empty`), so you can keep a live slot in the DOM.
- **Hooks:** `--ui-field-gap` (default `0.375rem`), `--ui-field-label`,
  `--ui-field-hint`, `--ui-field-error` (text colours).
- **Notes:** error text uses the danger text colour (`--ui-danger-text`,
  falling back to `--ui-danger`), at least 4.5:1 in every shipped skin; never
  rely on colour alone, the message itself says what is wrong. Spacing and
  alignment use logical properties, so fields flip in right-to-left layouts.
  For a checkbox, radio or switch row, keep the `<label>` wrapping the
  control inside the field and use the hint and error parts below it.

### `ui-card`, `ui-card-header`, `ui-card-body`, `ui-card-footer`

Content container with optional header/body/footer parts. `ui-card` is
the flex column; the part classes are padding/separator primitives that
read `--ui-card-pad`, so `ui-sm`/`ui-lg` on the card scales all three.

```html
<section class="ui-card ui-lg">
  <header class="ui-card-header">Invoice</header>
  <div class="ui-card-body">Line items…</div>
  <footer class="ui-card-footer">
    <button class="ui-button ui-primary ui-sm">Pay</button>
  </footer>
</section>
```

- **`ui-card` intents:** all five; tint the border (`--ui-card-border`).
- **`ui-card` styles:** `ui-outline` (accent border, no shadow),
  `ui-ghost` (fully transparent), `ui-soft` (soft tinted fill).
- **`ui-card` sizes:** `ui-sm`, `ui-lg` — scale part padding and font.
- **`ui-card` states:** `ui-disabled`, `ui-loading`, `ui-active`
  (accent ring — useful for selectable cards).
- **Parts:** `ui-card-header`, `ui-card-body`, `ui-card-footer` take no
  modifiers.
- **Native equivalents:** `[aria-disabled="true"]`, `[aria-busy="true"]`,
  `[aria-selected="true"]` — a `<section>` has no `:disabled`.

### `ui-badge`

Inline status label — `<span>`.

```html
<span class="ui-badge ui-success">Paid</span>
<span class="ui-badge ui-danger ui-outline ui-sm">Overdue</span>
```

- **Intents:** all five.
- **Styles:** `ui-outline`, `ui-ghost`, `ui-soft`.
- **Sizes:** `ui-sm`, `ui-lg`.
- **States:** `ui-disabled`, `ui-loading`, `ui-active`.
- **Native equivalents:** `[aria-disabled="true"]`, `[aria-busy="true"]`,
  `[aria-selected="true"]` / `[aria-pressed="true"]` (e.g. a toggleable
  `<button class="ui-badge" aria-pressed="true">`).

### `ui-alert`

Contextual message block — `<div>` or any flow element. Default
(solid) fills with the intent color; use `role="alert"` /
`aria-live` as appropriate.

```html
<div class="ui-alert ui-warning ui-soft" role="alert">
  Trial ends in 3 days.
</div>
```

- **Intents:** all five; drive background, border and text color.
- **Styles:** `ui-outline` (surface background, intent border),
  `ui-ghost` (transparent, intent-colored text), `ui-soft` (soft tint).
- **Sizes:** `ui-sm`, `ui-lg`.
- **States:** `ui-disabled`, `ui-loading`, `ui-active`.
- **Native equivalents:** `[aria-disabled="true"]`, `[aria-busy="true"]`.

### `ui-modal`, `ui-modal-box`

Overlay plus dialog panel. `ui-modal` is the fixed full-screen overlay;
`ui-modal-box` is the centered panel inside it. The overlay supports
three open mechanisms — a native `<dialog open>` (or `showModal()`), a
CSS `:target`, or `ui-active` on any element:

```html
<dialog class="ui-modal" id="confirm">
  <div class="ui-modal-box">
    <p>Delete this file?</p>
    <form method="dialog">
      <button class="ui-button ui-danger ui-sm">Delete</button>
      <button class="ui-button ui-ghost ui-sm">Cancel</button>
    </form>
  </div>
</dialog>
```

```html
<!-- CSS-only: opens while #confirm is the URL fragment target -->
<a href="#confirm">Open</a>
<div class="ui-modal" id="confirm">
  <div class="ui-modal-box">
    <a href="#">Close</a>
  </div>
</div>
```

- **`ui-modal` styles:** `ui-ghost` (transparent overlay),
  `ui-soft` (light overlay + backdrop blur). No `ui-outline` — an
  overlay has no border to outline.
- **`ui-modal` sizes:** `ui-sm`, `ui-lg` — set the box width via
  `--ui-modal-w` (default 32rem).
- **`ui-modal` states:** `ui-active` — shows a non-`<dialog>` overlay.
  (`disabled`/`loading` are not meaningful here.)
- **`ui-modal-box` intents:** all five; paint a colored accent bar on
  the top edge.
- **`ui-modal-box` sizes:** `ui-sm`, `ui-lg` — padding and font size.
- See [Accessibility → `ui-modal`](#ui-modal-1) for the behavior you
  must add when not using `<dialog>`.

#### Drawer: `ui-modal` docked to an edge

A drawer is not a new class: it is a placement of the modal. Set
`data-placement` on the `ui-modal` to `start`, `end`, `top` or `bottom`, and
the box docks to that edge and slides in.

```html
<dialog class="ui-modal" data-placement="end" aria-label="Filters">
  <div class="ui-modal-box">...</div>
</dialog>
```

- **`start` and `end`** follow the writing direction (right-to-left flips
  them). The box is full height and `--ui-modal-w` wide (default `24rem`;
  `ui-sm` and `ui-lg` still set `24rem` and `48rem`). **`top` and `bottom`**
  are full width and as tall as their content, up to `--ui-drawer-h`
  (default `80%`).
- The slide is a 0.25s transform and is off under reduced motion. The
  backdrop, `ui-ghost`, `ui-soft`, `ui-active` and the open mechanisms
  (`open`, `:target`) are the modal's own.
- Everything in [Accessibility → `ui-modal`](#ui-modal-1) applies: use a
  native `<dialog>` with `showModal()` for the focus containment and Escape.
  The drawer's box has square corners.

### `ui-tabs`, `ui-tab`

Tab strip. `ui-tabs` is the `role="tablist"` container (bottom border,
gap); `ui-tab` goes on each `role="tab"` button. Active-tab styling is
driven entirely by the `ui-active` state selectors, so
`aria-selected="true"` needs no extra class.

```html
<div class="ui-tabs ui-soft" role="tablist">
  <button class="ui-tab" role="tab" aria-selected="true">General</button>
  <button class="ui-tab" role="tab" aria-selected="false">Billing</button>
  <button class="ui-tab ui-disabled" role="tab" aria-disabled="true">Admin</button>
</div>
```

- **`ui-tabs` intents:** all five; set the accent color the active tab
  reads via `--ui-c`.
- **`ui-tabs` styles:** default = underline; `ui-outline` = boxed tab,
  `ui-soft` = pill, `ui-ghost` = colored text only. The style is set on
  the container, not per tab.
- **`ui-tabs` sizes:** `ui-sm`, `ui-lg` — set `--ui-tab-*` padding/font
  vars the tabs inherit.
- **`ui-tab` intents / sizes:** all five / `ui-sm`, `ui-lg`, for
  overriding a single tab.
- **`ui-tab` states:** `ui-disabled`, `ui-loading`, `ui-active`.
- **Native equivalents:** `:disabled`, `[aria-disabled="true"]`,
  `[aria-busy="true"]`, `[aria-selected="true"]`.
- See [Accessibility → `ui-tabs`](#ui-tabs-1) — CSS does not give you
  tab semantics or arrow-key navigation.

### `ui-table`, `ui-table-wrap`

Data table — `ui-table` goes on a real `<table>` and styles `th`, `td`,
`tr` and `caption` through nested element selectors, so no row/cell
classes exist. `ui-table-wrap` on the surrounding `<div>` gives a
scroll container; give the table a bounded height to get a sticky
header (`thead th` is `position: sticky`).

```html
<div class="ui-table-wrap" role="region" aria-label="Invoices" tabindex="0">
  <table class="ui-table ui-soft">
    <caption>Invoices</caption>
    <thead>
      <tr><th scope="col" aria-sort="ascending">Date</th><th scope="col">Amount</th></tr>
    </thead>
    <tbody>
      <tr aria-selected="true"><td>2026-11-01</td><td>$12</td></tr>
      <tr><td>2026-11-02</td><td>$18</td></tr>
    </tbody>
  </table>
</div>
```

- **Intents:** all five; tint the header underline and the selected-row
  fill via `--ui-c` / `--ui-c-soft`.
- **Styles:** `ui-soft` (zebra stripes), `ui-outline` (full cell grid),
  `ui-ghost` (no lines). Default = row dividers.
- **Sizes:** `ui-sm`, `ui-lg` — row density via `--ui-table-pad-y/-x`
  and font size.
- **States** on `<tr>`: `ui-active` / `[aria-selected="true"]` =
  selected row; `ui-disabled` / `[aria-disabled="true"]` = dimmed.
  `ui-loading` / `[aria-busy="true"]` on the **table** = pulsing body.
- **Hooks:** `--ui-table-pad-x`, `--ui-table-pad-y`,
  `--ui-table-head-bg`, `--ui-table-head-fg`, `--ui-table-stripe`,
  `--ui-table-row-hover`, `--ui-table-border`.
- **Sorting:** `[aria-sort]` on `<th>` draws a CSS arrow (`::after`) —
  CSS does not sort; consumers do. `role="grid"` and cell-level arrow
  keys are out of scope; use a headless library.
- **Consumer provides:** real `<th scope>`, `<caption>` or
  `aria-label`, selection behaviour, `aria-sort` on the sorted header,
  and `tabindex="0"` + `role="region"` + label on `ui-table-wrap` when
  it scrolls.
- Nested tables inherit `ui-table` styling — put `ui-table` on the
  inner table too, or accept the inherit.

### `ui-accordion`, `ui-accordion-item`, `ui-accordion-trigger`, `ui-accordion-panel`

Disclosure list built on native `<details>` / `<summary>`, with no
JavaScript. The browser provides open/close, Enter and Space on the
summary, and the expanded state exposed to assistive technology.
`ui-accordion` wraps the items and carries the modifiers; the other
classes are parts.

```html
<div class="ui-accordion ui-soft">
  <details class="ui-accordion-item" open>
    <summary class="ui-accordion-trigger">What is Uniskin?</summary>
    <div class="ui-accordion-panel">One class vocabulary, swappable skins.</div>
  </details>
  <details class="ui-accordion-item">
    <summary class="ui-accordion-trigger">Does it need JavaScript?</summary>
    <div class="ui-accordion-panel">No. The output is CSS only.</div>
  </details>
</div>
```

- **Parts:** `ui-accordion-item` on `<details>`, `ui-accordion-trigger`
  on `<summary>`, `ui-accordion-panel` on the content element.
- **Intents:** all five; tint the open trigger (`--ui-c-text`), and the
  soft tint under `ui-soft`.
- **Styles:** default = one bordered list with dividers; `ui-outline` =
  separate bordered items; `ui-ghost` = no lines; `ui-soft` = filled
  list whose open trigger takes the intent's soft tint.
- **Sizes:** `ui-sm`, `ui-lg` — trigger padding and font size via
  `--ui-accordion-pad-y/-x`.
- **State:** the `[open]` attribute on `<details>` rotates the chevron
  and reveals the panel (a short fade; off under reduced motion).
  There are no `ui-disabled`/`ui-loading` states: a native `<details>`
  cannot be disabled, so do not fake it with classes.
- **Hooks:** `--ui-accordion-pad-x`, `--ui-accordion-pad-y`,
  `--ui-accordion-border`, `--ui-accordion-hover`,
  `--ui-accordion-soft-bg`.
- **Consumer provides:** a meaningful summary text (it is the button's
  accessible name). `<details name="group">` makes an exclusive group
  where the browser supports it; browser support is partial, so treat
  it as an enhancement.

### `ui-progress`

A progress bar on the native `<progress>` element. The browser exposes
the value to assistive technology; Uniskin only paints it.

```html
<progress class="ui-progress ui-primary" value="60" max="100" aria-label="Upload"></progress>
<progress class="ui-progress ui-sm" aria-label="Loading"></progress>
```

- **Intents:** all five; tint the bar. With no intent the bar uses the
  surface text colour, so it is always visible.
- **Styles:** `ui-outline` (outlined track), `ui-ghost` (no track fill,
  just the bar).
- **Sizes:** `ui-sm` (0.25rem) and `ui-lg` (0.75rem); the default is
  0.5rem.
- **Indeterminate:** a `<progress>` with no `value` shows a bar sliding
  across the track. Under `prefers-reduced-motion` it becomes a dim,
  full-width bar instead, which signals "working" without implying a
  percentage.
- **Hooks:** `--ui-progress-h` (height), `--ui-progress-track`,
  `--ui-progress-bar`, `--ui-progress-border`.
- **Consumer provides:** an accessible name (`aria-label` or
  `aria-labelledby`) and `value`/`max`. It does not style `<meter>`.

### `ui-tooltip`, `ui-tooltip-anchor`

A small text bubble shown on hover and keyboard focus, in CSS only.
`ui-tooltip-anchor` wraps the trigger and the bubble and reveals the
bubble on `:hover` and `:focus-within`; the bubble is a child of the
anchor, so it stays visible while the pointer moves onto it.

```html
<span class="ui-tooltip-anchor">
  <button class="ui-button" aria-describedby="tip-1">Save</button>
  <span class="ui-tooltip" id="tip-1" role="tooltip" data-placement="top">Ctrl+S</span>
</span>
```

- **Intents:** the bubble fill and its content colour. With no intent it
  is the inverted surface (`--ui-surface-fg` on `--ui-surface`).
- **Styles:** `ui-soft` (tinted) and `ui-outline` (surface fill, accent
  border). Default = solid.
- **Sizes:** `ui-sm`, `ui-lg` (font size and padding).
- **State:** `ui-active` forces the bubble visible, for JavaScript-driven
  or headless use. There is no disabled or loading state.
- **Placement:** `data-placement="top|bottom|start|end"` on the bubble
  (default `top`). `start` and `end` follow the writing direction. This is
  an attribute, not a modifier class, so it adds nothing to the
  vocabulary.
- **Hooks:** `--ui-tooltip-bg`, `--ui-tooltip-fg`, `--ui-tooltip-gap`,
  `--ui-tooltip-arrow` (arrow size; `0` removes it), `--ui-tooltip-max-w`
  (default `16rem`).
- **Consumer provides:** `role="tooltip"` on the bubble and
  `aria-describedby` from the trigger to it. Never put the text only in a
  `data-*` attribute or `content: attr()`: pseudo-element text is
  unreliably announced. **The trigger must be focusable** (a button or a
  link); a bare `<span>` cannot be reached by keyboard. A tooltip must not
  contain interactive content: use a popover or menu for that.
- **Limits you should know about:**
  - **Escape does not dismiss it.** WCAG 1.4.13 requires content shown on
    hover or focus to be dismissible without moving the pointer or focus.
    CSS cannot listen for Escape, so the CSS-only tooltip does not meet
    that requirement on its own. Add a small keydown handler that sets the
    `hidden` attribute on the bubble (it is hidden with `[hidden]`), or
    use the Popover API (`popover="hint"`) where you can.
  - **No collision handling.** The bubble is positioned relative to its
    anchor, so near a viewport edge it can be clipped. Pick another
    `data-placement`, or use a positioning library.

### `ui-toast`, `ui-toast-region`

Transient messages stacked in a corner. CSS does the position, stacking,
elevation and the enter transition; **everything dynamic is yours**: adding
and removing toasts, timers and the live region.

```html
<div class="ui-toast-region" role="region" aria-label="Notifications" data-placement="bottom-end">
  <div class="ui-toast ui-success" role="status">
    Saved.
    <button class="ui-button ui-ghost ui-sm" aria-label="Dismiss">x</button>
  </div>
  <div class="ui-toast ui-danger" role="alert">Upload failed.</div>
</div>
```

- **`ui-toast-region`:** a fixed, stacking container. `data-placement` is
  `top` or `bottom` plus `start`, `center` or `end` (for example
  `top-center`); the default is `bottom-end`. `start` and `end` follow the
  writing direction. The region never blocks the page: it has
  `pointer-events: none`, and only the toasts take the pointer. It pads for
  device safe areas.
- **`ui-toast`:** one message. The neutral toast is a surface card with a 1px
  edge (a shadow alone vanishes on dark surfaces). Intents give a solid fill;
  `ui-soft` is tinted and `ui-outline` keeps the surface with an accent edge.
  There is no `ui-ghost`: a floating toast needs an opaque background.
- **Sizes:** `ui-sm`, `ui-lg`.
- **State:** `ui-loading` pulses the toast (for "uploading"). A toast with
  `[hidden]` is removed. `ui-disabled` is not meaningful.
- **Enter transition:** a toast fades and rises in when it is inserted
  (`@starting-style`), and appears instantly under reduced motion. There is
  no exit transition: remove the node when you are done, or play your own
  exit first.
- **Hooks:** `--ui-toast-w` (default `22rem`), `--ui-toast-gap`,
  `--ui-toast-shadow`, `--ui-toast-offset`.
- **Consumer provides:**
  - A live region that **already exists in the DOM before a toast is
    inserted**: `role="status"` (polite) or `role="alert"` (assertive).
    Inserting an element that is itself the live region is not announced
    reliably. The safe pattern is a persistent region you insert into.
  - Timers. Pause them on hover and focus, and do **not** auto-dismiss
    errors or toasts with actions (WCAG 2.2.1 timing).
  - A visible dismiss control. Toasts must never take focus.
  - A way to reach the region by keyboard, such as a hotkey.

### `ui-dropdown`, `ui-menu`, `ui-menu-item`, `ui-menu-label`, `ui-menu-separator`

A floating action menu in CSS only, and the same list un-floated. **Uniskin
ships no JavaScript**: the keyboard behaviour of a real menu is yours (or a
headless library's), and is spelled out below.

```html
<div class="ui-dropdown" data-placement="bottom-start">
  <button class="ui-button" id="opts" aria-haspopup="menu" aria-expanded="false">Options</button>
  <div class="ui-menu" role="menu" aria-labelledby="opts">
    <div class="ui-menu-label" role="presentation">File</div>
    <button class="ui-menu-item" role="menuitem">Rename</button>
    <button class="ui-menu-item ui-disabled" role="menuitem" aria-disabled="true">Archive</button>
    <hr class="ui-menu-separator" role="separator">
    <button class="ui-menu-item ui-danger" role="menuitem">Delete</button>
  </div>
</div>
```

- **`ui-dropdown`:** a positioned wrapper. It hides its direct `ui-menu`
  child (`visibility: hidden`, so closed items are not tabbable) and shows
  it when **any one** of these holds: `open` on a `<details
  class="ui-dropdown">`; `aria-expanded="true"` on a direct child (the
  trigger); `ui-active` on the dropdown; or the menu is `:popover-open`.
  Closing fades out over 0.12s and then hides; opening shows at once, so a
  script can focus the first item in the same tick.
- **Placement:** `data-placement` on the dropdown, a vertical side then a
  horizontal one: `bottom-start` (default), `bottom-end`, `top-start`,
  `top-end`. `start` and `end` follow the writing direction. There is no
  collision handling: near a viewport edge pick another placement or use a
  positioning library.
- **`ui-menu`:** the panel: a surface with a 1px border (a shadow alone
  vanishes on dark surfaces), a shadow, scrolling past `20rem`. Outside a
  dropdown it is a plain in-flow list (a sidebar, a context list). Styles:
  `ui-ghost` (no border, fill or shadow) and `ui-soft` (muted fill). Sizes:
  `ui-sm`, `ui-lg`. There is no `ui-outline` and no intent on the menu.
- **`ui-menu-item`:** a `<button>` or `<a>`. Hover, `:focus-visible` and
  `[data-highlighted]` (the headless libraries' highlight) tint it, and
  keyboard focus also draws a 2px ring. Intents colour the label and tint
  (`ui-danger` is the destructive item). Sizes `ui-sm`, `ui-lg`. States:
  `ui-disabled` (also `:disabled` and `aria-disabled="true"`) and
  `ui-active` (the current item, bolder and tinted). An item with
  `aria-checked="true"` (`menuitemcheckbox` or `menuitemradio`) shows a
  trailing check mark that is kept out of its accessible name.
- **`ui-menu-label`:** a non-interactive heading. **`ui-menu-separator`:** a
  1px rule; use `<hr role="separator">`.
- **Hooks:** `--ui-menu-w` (minimum width, default `10rem`),
  `--ui-menu-max-h`, `--ui-menu-pad`, `--ui-menu-gap` (distance from the
  trigger), `--ui-menu-shadow`, `--ui-menu-z` (default `50`),
  `--ui-menu-item-hover-bg`, `--ui-menu-item-hover-fg`.
- **Not an ARIA menu by default.** Use `role="menu"` and `role="menuitem"`
  for application menus (actions), never for site navigation: a list of
  links is a `<nav>` with `aria-current="page"` on the current link, which
  `ui-active` styles too. A `<details class="ui-dropdown">` with a
  `<summary>` trigger is a disclosure of links: it gives open and close but
  not `role="menu"` semantics or arrow keys.
- **Keyboard contract (yours to provide):** on the trigger, `aria-haspopup`
  and `aria-expanded`; Enter, Space and ArrowDown open the menu and focus
  the first item (ArrowUp opens and focuses the last); inside the menu,
  ArrowDown and ArrowUp move focus and wrap, skipping disabled items; Home
  and End jump to the first and last; typing a character moves to the next
  item starting with it; Enter and Space activate; **Escape closes the menu
  and returns focus to the trigger**; Tab closes it; a click outside closes
  it. Radix `DropdownMenu` and Ark `Menu` do all of this and set
  `data-highlighted`. The playground's demo has a short working handler.
### `ui-list`, `ui-list-item`

A simple list of static rows or native link/button rows. It is not a menu and
not a listbox: there is no roving tabindex, arrow-key movement, selection
management or popup behaviour.

```html
<ul class="ui-list ui-soft">
  <li class="ui-list-item">Static row</li>
  <li><a class="ui-list-item" href="/settings">Settings</a></li>
  <li><button class="ui-list-item" type="button">Rebuild index</button></li>
  <li><a class="ui-list-item" href="/current" aria-current="page">Current page</a></li>
</ul>
```

- **List styles:** the default is a bordered list with separators;
  `ui-ghost` is borderless and `ui-soft` uses a muted fill. There is no
  `ui-outline`; the default already owns the boundary.
- **List sizes:** `ui-sm`, `ui-lg` control row density. Medium is the default.
- **Item intents:** all five, primarily for destructive or accented action
  rows.
- **Item states:** `ui-disabled` and `ui-active`; there is no `ui-loading`.
  Use a spinner or control-level loading inside the row instead. A link row
  with `[aria-current]` receives the active treatment, which uses font weight
  and an inline-start marker in addition to colour.
- **Markup:** `ui-list` belongs on `<ul>` or `<ol>` so list length and
  position are exposed. Put `ui-list-item` either on a static `<li>` or on
  the single native `<a href>`/`<button type="button">` inside an `<li>`.
  Rows are full-width flex rows; interactive rows are reset to inherit row
  typography. Do not put the class on both the `<li>` and its interactive
  child. Row separators are logical block borders, outer radii follow first
  and last rows, and focus rings are not clipped by the container.
- **Hooks:** `--ui-list-bg`, `--ui-list-border`, `--ui-list-separator`,
  `--ui-list-radius`, `--ui-list-item-py`, `--ui-list-item-px`,
  `--ui-list-item-fs` (sizes set the last three), `--ui-list-item-hover-bg`,
  `--ui-list-item-hover-fg`, `--ui-list-item-active-bg` and
  `--ui-list-item-active-fg`.
- **Consumer provides:** truthful native semantics. Use `<a href>` for
  navigation and `<button type="button">` for actions; never make a plain
  `<li>` or `<div>` clickable. A row is either one interactive element or
  static content with separate interactive children — do not nest a button in
  a link or make a row with secondary controls wholly clickable. Use
  `aria-current` for current navigation, `aria-disabled="true"` for disabled
  links and native `disabled` for buttons. Do not add `role="listbox"` or
  `role="menu"` unless a separate behaviour layer implements the complete
  keyboard and selection contract.

### `ui-stat`, `ui-stat-label`, `ui-stat-value`, `ui-stat-hint`

A compact numeric fact with a label and optional explanatory hint. It is a
typography primitive, not a card and not a chart.

```html
<div class="ui-stat">
  <span class="ui-stat-label">Monthly revenue</span>
  <strong class="ui-stat-value">$48.2k</strong>
  <span class="ui-stat-hint">Up 12% from last month</span>
</div>
```

- **Sizes:** `ui-sm` and `ui-lg` on `ui-stat` control the value scale and
  vertical spacing. Medium is the default. Parts have no size classes.
- **No intents, styles or states:** a statistic is neutral content. Write
  trend meaning in words (“Up 12%”, “Down 4 points”, “Unchanged”); colour or
  an arrow alone must not carry positive/negative meaning. Container chrome
  belongs to `ui-card` or the surrounding layout.
- **Typography:** the label is small and muted, the value is large semibold
  text with lining/tabular figures where available, and the hint is small
  secondary text. Long values wrap rather than truncating.
- **Hooks:** `--ui-stat-gap`, `--ui-stat-label-color`,
  `--ui-stat-value-color`, `--ui-stat-value-size` (sizes set it) and
  `--ui-stat-hint-color`.
- **Consumer provides:** meaningful text and, where appropriate, real
  emphasis elements or a heading level. Decorative arrows/icons use
  `aria-hidden="true"`. If a changing value is important, place it in an
  appropriate live region yourself; the component is not live by default.

### `ui-empty`, `ui-empty-title`, `ui-empty-description`, `ui-empty-actions`

An empty state: centred explanation plus optional actions. It is content
layout, not an alert.

```html
<section class="ui-empty" aria-labelledby="empty-projects">
  <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48"><!-- decorative illustration --></svg>
  <h2 class="ui-empty-title" id="empty-projects">No projects yet</h2>
  <p class="ui-empty-description">Create a project to start tracking work.</p>
  <div class="ui-empty-actions">
    <a class="ui-button ui-primary" href="/projects/new">New project</a>
    <a class="ui-link" href="/docs/projects">Learn more</a>
  </div>
</section>
```

- **Sizes:** `ui-sm` and `ui-lg` on `ui-empty` control padding, type scale
  and vertical spacing. Medium is the default. Parts have no size classes.
- **No intents, styles or states:** an empty state is neutral content. If it
  needs a panel, compose it inside `ui-card`; if it reports an error, use
  `ui-alert` instead.
- **Layout:** the container is a centred flex column with a readable measure.
  Actions form a wrapping centred row. The component does not force action
  width, hide content or truncate long explanations.
- **Hooks:** `--ui-empty-pad` (sizes set it), `--ui-empty-gap`,
  `--ui-empty-max-w`, `--ui-empty-title-size` and
  `--ui-empty-description-color`.
- **Consumer provides:** the correct heading level for `ui-empty-title` and
  `aria-labelledby` on a sectioning element when useful. Do not use
  `role="alert"` for routine empty content. If a dynamically appearing empty
  state must be announced, own the live-region placement and timing. Images
  and icons need the correct alt decision; actions stay native links or
  buttons.

### `ui-steps`, `ui-step`

An ordered progress indicator for a multi-step process. It is not wizard
navigation.

```html
<ol class="ui-steps ui-primary">
  <li class="ui-step" data-state="completed">
    <span class="sr-only">Completed: </span>Account
  </li>
  <li class="ui-step" aria-current="step">Payment</li>
  <li class="ui-step">Confirmation</li>
</ol>
```

- **Intents:** all five on `ui-steps` set the accent used for current and
  completed markers/connectors. Unset is neutral.
- **Sizes:** `ui-sm` and `ui-lg` on `ui-steps` control marker size, label
  size and spacing. `ui-step` has no modifier classes.
- **Orientation:** horizontal by default, following inline direction. Use
  `data-orientation="vertical"` for a stacked marker/label row. Prefer short
  labels or vertical orientation in narrow spaces; labels wrap rather than
  truncate.
- **State hooks:** current is exactly one `aria-current="step"` on an
  `li.ui-step`; completed is `data-state="completed"`; upcoming is the
  absence of both. Do not use `ui-active` or the shared state classes.
- **Rendering:** CSS counters generate circular numeric markers. Completed
  steps replace the number with a check mark using empty generated
  alternative text, so completion does not depend on colour and the check is
  not added to the accessible name. Connectors are drawn between markers and
  follow logical direction in RTL.
- **Hooks:** `--ui-steps-gap`, `--ui-step-marker-size` (sizes set it),
  `--ui-step-marker-bg`, `--ui-step-marker-border`, `--ui-step-current-bg`,
  `--ui-step-current-fg`, `--ui-step-completed-bg`,
  `--ui-step-completed-fg`, `--ui-step-line`, `--ui-step-completed-line` and
  `--ui-step-label-color`.
- **Consumer provides:** one `<ol>` in document order and exactly one
  current step. Because `data-state` is not announced, include accessible
  completion text when it matters, such as visually hidden “Completed:”.
  Links/buttons for moving between steps are outside the design; if added,
  the consumer owns their semantics and behaviour.

### `ui-navbar`, `ui-navbar-inner`, `ui-navbar-brand`, `ui-navbar-nav`, `ui-navbar-link`, `ui-navbar-actions`

A page navigation header: layout and visual treatment only. It does not own
a collapsible menu, dropdown behaviour or JavaScript.

```html
<nav class="ui-navbar ui-primary" aria-label="Main">
  <div class="ui-navbar-inner">
    <a class="ui-navbar-brand" href="/">Uniskin</a>
    <ul class="ui-navbar-nav">
      <li><a class="ui-navbar-link" href="/docs" aria-current="page">Docs</a></li>
      <li><a class="ui-navbar-link" href="/builder">Builder</a></li>
    </ul>
    <div class="ui-navbar-actions">
      <a class="ui-button ui-sm" href="/login">Sign in</a>
    </div>
  </div>
</nav>
```

- **Parts:** `ui-navbar` on the outer `<nav>`; `ui-navbar-inner` on the
  width/horizontal-layout wrapper; `ui-navbar-brand` on the brand link or
  text; `ui-navbar-nav` on the `<ul>`/`<ol>` of primary links;
  `ui-navbar-link` on each native link; `ui-navbar-actions` on the trailing
  control cluster.
- **Intents:** all five on `ui-navbar` accent the brand hover and current
  navigation treatment. Unset is neutral.
- **Styles:** `ui-ghost` is transparent with no border; `ui-soft` uses a
  muted fill. There is no `ui-outline`; the default already owns the bottom
  boundary.
- **Sizes:** `ui-sm` and `ui-lg` on `ui-navbar` control height, padding and
  link density. Parts have no size classes.
- **Link states:** `ui-disabled` and `ui-active` on `ui-navbar-link`.
  `aria-current` (normally `aria-current="page"`) is styled as the current
  navigation item. There is no loading state.
- **Rendering:** the inner part centres content up to a maximum width,
  aligns items and wraps rather than hiding links. Actions use logical
  `margin-inline-start: auto`, so they move to the inline end in LTR and RTL.
  The current link uses weight plus a short inset line, not colour alone.
- **Hooks:** `--ui-navbar-bg`, `--ui-navbar-border`, `--ui-navbar-h` (sizes
  set it), `--ui-navbar-max-w`, `--ui-navbar-pad-x`, `--ui-navbar-gap`,
  `--ui-navbar-brand-fs`, `--ui-navbar-brand-color`, `--ui-navbar-link-py`,
  `--ui-navbar-link-px` (sizes set them), `--ui-navbar-link-radius`,
  `--ui-navbar-link-hover-bg`, `--ui-navbar-link-active-color` and
  `--ui-navbar-link-active-line`.
- **Consumer provides:** one labelled navigation landmark (`nav aria-label`),
  native links with real `href`s, truthful `aria-current`, and inert disabled
  links (`aria-disabled="true"`, no `href`, activation prevented). Do not use
  `role="menu"`/`menuitem` for site navigation. Sticky/fixed positioning,
  z-index and page offset are consumer layout choices.
- **No automatic responsive hiding:** Uniskin never hides the inline nav at
  a breakpoint. If a compact navigation pattern is needed, choose and label
  the disclosure yourself; consumer CSS decides which width shows it.

A navigation disclosure can compose the existing `ui-dropdown` and `ui-menu`
parts. Because these are navigation links rather than menu commands, do not
add menu roles:

```html
<details class="ui-dropdown" data-placement="bottom-end">
  <summary class="ui-button ui-sm">Menu</summary>
  <nav class="ui-menu" aria-label="Collapsed navigation">
    <a class="ui-menu-item" href="/docs" aria-current="page">Docs</a>
    <a class="ui-menu-item" href="/builder">Builder</a>
  </nav>
</details>
```

A drawer can compose the existing modal-as-drawer pattern. The consumer owns
`showModal()`/`close()` or the framework binding; focus containment and
Escape remain the native `<dialog>` behaviour:

```html
<dialog class="ui-modal" data-placement="start" aria-label="Main menu">
  <div class="ui-modal-box">
    <nav class="ui-menu ui-ghost" aria-label="Drawer navigation">
      <a class="ui-menu-item" href="/docs" aria-current="page">Docs</a>
      <a class="ui-menu-item" href="/builder">Builder</a>
    </nav>
  </div>
</dialog>
```

### `ui-avatar`

A circle holding initials, an icon or an `<img>`.

```html
<span class="ui-avatar" role="img" aria-label="Ada Lovelace">AL</span>
<span class="ui-avatar ui-lg"><img src="ada.jpg" alt="Ada Lovelace"></span>
```

- **Intents:** the fill (solid by default) and its content colour. With no
  intent it is the neutral fill.
- **Styles:** `ui-soft` (tinted) and `ui-outline` (transparent, accent edge).
- **Sizes:** `ui-sm` (1.75rem), default (2.5rem), `ui-lg` (3.5rem); the font
  scales with it. `--ui-avatar-size` sets any other size.
- **Hooks:** `--ui-avatar-size`, `--ui-avatar-bg`, `--ui-avatar-fg`.
- **Consumer provides:** the accessible name: `alt` on the image, or
  `role="img"` with `aria-label` on text initials (or hide it with
  `aria-hidden` when the name is printed next to it). There is no status
  dot or group stacking.

### `ui-skeleton`, `ui-skeleton-text`, `ui-skeleton-circle`

A CSS-only placeholder for content that has not arrived yet. `ui-skeleton`
is the rectangular block, `ui-skeleton-text` is a line-height-tall text
line, and `ui-skeleton-circle` is an avatar-shaped circle. Each has a muted
surface, a neutral border and a gradient shimmer.

```html
<p role="status">Loading inbox…</p>
<div aria-busy="true">
  <span class="ui-skeleton-circle" aria-hidden="true"></span>
  <span class="ui-skeleton-text" aria-hidden="true" style="--ui-skeleton-w: 55%"></span>
  <span class="ui-skeleton-text ui-sm" aria-hidden="true" style="--ui-skeleton-w: 80%"></span>
  <span class="ui-skeleton ui-lg" aria-hidden="true"></span>
</div>
```

- **Shapes:** `ui-skeleton` for a block or media area, `ui-skeleton-text`
  for a line of text, `ui-skeleton-circle` for an avatar or icon.
- **Sizes:** `ui-sm` and `ui-lg`; medium is the default and has no class.
  There are no intent, style or state modifiers.
- **Hooks:** `--ui-skeleton-w`, `--ui-skeleton-h`, `--ui-skeleton-bg` and
  `--ui-skeleton-radius`. The defaults are `100%` by `1rem` for a block,
  `100%` by `1em` for a text line, and a `2.5rem` square for a circle.
- **Reduced motion:** the shimmer stops, leaving the static muted block.
- **Consumer provides:** `aria-hidden="true"` on every placeholder — they
  are decorative — and `aria-busy="true"` on the region that is loading.
  Announce the wait once with a persistent `role="status"` element (visible
  or visually hidden); do not put `role="status"` on every skeleton. Remove
  the placeholders and the busy state when the real content arrives.

### `ui-spinner`

A busy indicator: a ring with a coloured arc that rotates. Use it where
`ui-loading` on a control does not fit, such as a page section or a
button label you build yourself.

```html
<span class="ui-spinner ui-primary" role="status" aria-label="Loading"></span>
```

- **Modifiers:** the five intents colour the arc; `ui-sm` and `ui-lg` set
  the size. There are no style or state modifiers.
- **Hooks:** `--ui-spinner-size`, `--ui-spinner-width`,
  `--ui-spinner-color`, `--ui-spinner-track`.
- **Reduced motion:** the rotation stops and the ring stays as a static
  mark, so pair it with text when the wait matters.
- **Consumer provides:** `role="status"` and an accessible name
  (`aria-label` or visible text next to it), or hide a purely decorative
  one with `aria-hidden="true"` inside a region that carries
  `aria-busy="true"`.

### `ui-popover`

A small panel anchored to the button that opens it, built on the native
Popover API. The browser provides the top layer, light dismiss (click
outside), **Escape** and focus return, so there is no script. It is the
Escape-capable upgrade path for the CSS-only `ui-tooltip`, and the place
for interactive content that a tooltip must not hold.

```html
<button class="ui-button" popovertarget="share">Share</button>
<div class="ui-popover" id="share" popover data-placement="bottom-start">
  <p>Anyone with the link can view.</p>
  <button class="ui-button ui-sm">Copy link</button>
</div>
```

- **Placement:** `data-placement` on the popover: `bottom-start` (default),
  `bottom-end`, `top-start`, `top-end`. It uses CSS anchor positioning
  against the `popovertarget` button and flips at the viewport edge. In a
  browser without anchor positioning the panel is centred in the viewport.
- **Modifiers:** sizes `ui-sm` and `ui-lg`. No intents, styles or states.
- **Hooks:** `--ui-popover-w`, `--ui-popover-max-w`, `--ui-popover-pad`,
  `--ui-popover-gap`, `--ui-popover-shadow`.
- **Reduced motion:** the 0.12s fade is removed.
- **Consumer provides:** the `popover` attribute and a `popovertarget`
  button (or `showPopover()`), and an accessible name for the panel
  (`aria-label` or `aria-labelledby`) when it is more than short text.
  Use `popover="manual"` if it must not light-dismiss.

### `ui-kbd`

An inline keyboard-key indicator for the native `<kbd>` element. It uses a
monospace face, a muted raised key cap with a slightly heavier bottom edge,
a small radius, tight padding and no line wrapping.

```html
<p>Press <kbd class="ui-kbd">⌘</kbd> + <kbd class="ui-kbd">K</kbd> to search.</p>
<p>Small: <kbd class="ui-kbd ui-sm">Esc</kbd>; large: <kbd class="ui-kbd ui-lg">Enter</kbd>.</p>
```

- **Sizes:** `ui-sm` and `ui-lg`; medium is the default and has no class.
  There are no intent, style or state modifiers.
- **Hooks:** `--ui-kbd-bg` and `--ui-kbd-radius`.
- **Motion:** none — the component is static.
- **Consumer provides:** a real `<kbd>` element for keyboard input or a key
  hint. The element is text, not a control: it is not focusable and does not
  activate the shortcut. Keep the action or control label in the surrounding
  text, as in the example.

### `ui-separator`

A 1px rule. Horizontal by default; vertical with `aria-orientation="vertical"`
or `data-orientation="vertical"`.

```html
<hr class="ui-separator">
<span class="ui-separator" role="separator" aria-orientation="vertical"></span>
```

- **No modifiers.** `--ui-separator-color` and `--ui-separator-gap` (the
  margin along the axis, default `1rem`) are the hooks. The vertical rule
  stretches in a flex row.
- **Consumer provides:** a native `<hr>` for a horizontal rule (it already
  has the separator role); `role="separator"` for anything else. A purely
  decorative rule can use `role="none"`. Inside a menu use
  `ui-menu-separator` instead.

### `ui-breadcrumb`

The trail to the current page. Put the class on the `<ol>` inside a labelled
`<nav>`.

```html
<nav aria-label="Breadcrumb">
  <ol class="ui-breadcrumb">
    <li><a href="/">Home</a></li>
    <li><a href="/library">Library</a></li>
    <li aria-current="page">Reports</li>
  </ol>
</nav>
```

- **Sizes:** `ui-sm`, `ui-lg` (font size). No intents, styles or states.
- **Separators:** a `/` before every item but the first, as generated
  content with empty alt text, so screen readers do not read it.
  `--ui-breadcrumb-sep` sets its colour.
- **Current page:** `[aria-current="page"]` on the last item, shown bold in
  the text colour; it is not a link.
- **Consumer provides:** the `<nav>` with an `aria-label`, and
  `aria-current="page"`. Truncating a long trail is yours to do.

### `ui-pagination`, `ui-pagination-item`

A row of page links. Put the class on the `<ul>`; items go on the links.

```html
<nav aria-label="Pagination">
  <ul class="ui-pagination ui-primary">
    <li><button class="ui-pagination-item" disabled>Prev</button></li>
    <li><a class="ui-pagination-item" href="?p=1" aria-current="page">1</a></li>
    <li><a class="ui-pagination-item" href="?p=2">2</a></li>
    <li><span class="ui-pagination-item ui-disabled" aria-hidden="true">&hellip;</span></li>
    <li><a class="ui-pagination-item" href="?p=12">Next</a></li>
  </ul>
</nav>
```

- **Intents** (on `ui-pagination`): the fill of the current page; none is
  neutral. They only set variables.
- **Sizes** (on `ui-pagination`): `ui-sm` (1.75rem), default (2.25rem),
  `ui-lg` (2.75rem), which is the item's minimum width and height.
- **Item states:** `aria-current="page"` and `ui-active` (also
  `aria-selected` / `aria-pressed`) fill the item; `ui-disabled` (also
  `:disabled` and `aria-disabled="true"`) dims it and ignores the pointer.
- **Hooks:** `--ui-pagination-size`, `--ui-pagination-fs`.
- **Consumer provides:** the `<nav>` with an `aria-label`, links that go
  somewhere, and `aria-current="page"` on the current one. Give Prev and
  Next visible text (an icon-only label that differs from its visible text
  fails WCAG 2.5.3). Compute the page window and the ellipsis yourself.

### `ui-slider`

A native `<input type="range">`, so the keyboard, the value, `min`, `max`,
`step` and the accessible role come from the browser.

```html
<input class="ui-slider ui-primary" type="range" min="0" max="100" value="40"
       aria-label="Volume" style="--ui-slider-fill: 40%">
```

- **Intents:** the thumb and the filled part of the track. With no intent
  they use the text colour, so the control is always visible.
- **Sizes:** `ui-sm`, `ui-lg` (track and thumb).
- **State:** `ui-disabled` (also `:disabled`) dims it.
- **The filled track needs one line of script.** WebKit and Blink cannot
  style the progress side of a range track, so Uniskin paints it from
  `--ui-slider-fill`, a percentage. Set it from the value:
  `oninput="this.style.setProperty('--ui-slider-fill', (this.value - this.min) / (this.max - this.min) * 100 + '%')"`.
  Without it the track is unfilled and the thumb alone shows the value,
  which is still fully usable.
- **Hooks:** `--ui-slider-fill`, `--ui-slider-color`, `--ui-slider-track-bg`,
  `--ui-slider-track` (track height), `--ui-slider-thumb` (thumb size).
- **Consumer provides:** an accessible name (`aria-label` or a `<label>`),
  and the visible value if the user needs to read it (an `<output>`). It
  does not style `<input type="range" orient="vertical">` or a two-thumb
  range.

## Coverage matrix

Supported modifiers in the built-in default skin (adapters may cover
fewer — anything omitted falls back to the default):

| Component        | Intents | Styles | Sizes | States |
|------------------|:-------:|:------:|:-----:|:------:|
| `ui-button`      | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-button-group` | — | — | — | — |
| `ui-link`        | ✓ | — | ✓ | disabled active |
| `ui-file`        | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-input`       | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-textarea`    | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-select`      | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-input-group` | — | — | ✓ | — |
| `ui-input-addon` | — | — | — | — |
| `ui-checkbox`    | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-radio`       | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-switch`      | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-field`       | — | — | — | — |
| `ui-field-label` | — | — | — | — |
| `ui-field-hint`  | — | — | — | — |
| `ui-field-error` | — | — | — | — |
| `ui-card`        | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-card-header` | — | — | — | — |
| `ui-card-body`   | — | — | — | — |
| `ui-card-footer` | — | — | — | — |
| `ui-badge`       | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-alert`       | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-modal`       | — | ghost soft | ✓ | active |
| `ui-modal-box`   | ✓ | — | ✓ | — |
| `ui-tabs`        | ✓ | outline ghost soft | ✓ | — |
| `ui-tab`         | ✓ | — | ✓ | disabled loading active |
| `ui-table`       | ✓ | outline ghost soft | ✓ | loading |
| `ui-table-wrap`  | — | — | — | — |
| `ui-accordion`   | ✓ | outline ghost soft | ✓ | — |
| `ui-accordion-item` | — | — | — | — |
| `ui-accordion-trigger` | — | — | — | — |
| `ui-accordion-panel` | — | — | — | — |
| `ui-progress`    | ✓ | outline ghost | ✓ | — |
| `ui-tooltip`     | ✓ | outline soft | ✓ | active |
| `ui-tooltip-anchor` | — | — | — | — |
| `ui-toast`       | ✓ | outline soft | ✓ | loading |
| `ui-toast-region` | — | — | — | — |
| `ui-dropdown`    | — | — | — | — |
| `ui-menu`        | — | ghost soft | ✓ | — |
| `ui-menu-item`   | ✓ | — | ✓ | disabled active |
| `ui-menu-label`  | — | — | — | — |
| `ui-menu-separator` | — | — | — | — |
| `ui-list`        | — | ghost soft | ✓ | — |
| `ui-list-item`   | ✓ | — | — | disabled active |
| `ui-stat`        | — | — | ✓ | — |
| `ui-stat-label`  | — | — | — | — |
| `ui-stat-value`  | — | — | — | — |
| `ui-stat-hint`   | — | — | — | — |
| `ui-empty`       | — | — | ✓ | — |
| `ui-empty-title` | — | — | — | — |
| `ui-empty-description` | — | — | — | — |
| `ui-empty-actions` | — | — | — | — |
| `ui-steps`       | ✓ | — | ✓ | — |
| `ui-step`        | — | — | — | — |
| `ui-navbar`      | ✓ | ghost soft | ✓ | — |
| `ui-navbar-inner` | — | — | — | — |
| `ui-navbar-brand` | — | — | — | — |
| `ui-navbar-nav`  | — | — | — | — |
| `ui-navbar-link` | — | — | — | disabled active |
| `ui-navbar-actions` | — | — | — | — |
| `ui-avatar`      | ✓ | outline soft | ✓ | — |
| `ui-skeleton`    | — | — | ✓ | — |
| `ui-skeleton-text` | — | — | ✓ | — |
| `ui-skeleton-circle` | — | — | ✓ | — |
| `ui-spinner`     | ✓ | — | ✓ | — |
| `ui-popover`     | — | — | ✓ | — |
| `ui-kbd`         | — | — | ✓ | — |
| `ui-separator`   | — | — | — | — |
| `ui-breadcrumb`  | — | — | ✓ | — |
| `ui-pagination`  | ✓ | — | ✓ | — |
| `ui-pagination-item` | — | — | — | disabled active |
| `ui-slider`      | ✓ | — | ✓ | disabled |

## Accessibility

Uniskin is CSS only — it styles semantics, it does not create them.
These two components need behavior you must add yourself (or delegate
to a JS library; see the recipes below).

### `ui-modal`

**Preferred: native `<dialog>`.** Put `ui-modal` on a `<dialog>` element
and open it with `showModal()`. You get, for free, what a `<div>` can
never do:

- top-layer rendering (no `z-index` fights), Esc-to-close, and focus
  containment;
- a built-in `open` attribute Uniskin already styles (`&[open]`), and
  `method="dialog"` forms that close it without JS;
- `::backdrop` — Uniskin keeps it transparent since `ui-modal` *is* the
  backdrop.

```html
<dialog class="ui-modal">
  <div class="ui-modal-box ui-sm">
    <h2>Confirm</h2>
    <form method="dialog">
      <button class="ui-button ui-primary">OK</button>
    </form>
  </div>
</dialog>
<script>
  document.querySelector("dialog.ui-modal").showModal();
</script>
```

**If you use `<div class="ui-modal ui-active">`, you must add:**

- `role="dialog"` and `aria-modal="true"` on `ui-modal-box`, plus
  `aria-labelledby`/`aria-label` naming the dialog;
- focus management: move focus into the box on open, trap it while
  open, restore it on close;
- an Escape-key handler and a visible close control;
- `inert` or `aria-hidden` on the page behind the overlay.

The `:target` trick is fine for demos but is not accessible — no focus
management, and the URL fragment leaks into history.

### `ui-tabs`

`ui-tabs` paints a tab strip; it does not implement the
[tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/). You must
add:

- `role="tablist"` on `ui-tabs`; `role="tab"` on each `ui-tab`;
  `role="tabpanel"` on each panel;
- `aria-selected` on every tab — this doubles as the active style hook,
  so keep it truthful (`ui-active` is only for non-`role="tab"` uses);
- `aria-controls` on each tab → panel `id`, and `aria-labelledby` back;
- roving `tabindex`: the selected tab is `tabindex="0"`, the rest `-1`;
- keyboard handling: ←/→ (or ↑/↓ for vertical lists) move between tabs,
  Home/End jump to first/last. Decide between automatic activation
  (focus switches the panel, APG's recommendation for simple cases) and
  manual activation (arrows move focus, Enter/Space activates).

### Recipe: headless libraries (Radix UI, Ark UI)

Headless components render your markup, set all the ARIA above, and
take `className` verbatim — so `ui-*` classes drop straight in, and
because Uniskin styles `[aria-selected="true"]` etc., the states the
library manages are styled with zero glue code:

```jsx
// React + Radix — same idea in Ark UI / Zag.js
<Tabs.Root defaultValue="general">
  <Tabs.List className="ui-tabs ui-soft">
    <Tabs.Trigger className="ui-tab" value="general">General</Tabs.Trigger>
    <Tabs.Trigger className="ui-tab" value="billing">Billing</Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="general">…</Tabs.Content>
</Tabs.Root>

<Dialog.Root>
  <Dialog.Portal>
    <Dialog.Overlay className="ui-modal ui-active" />
    <Dialog.Content className="ui-modal-box">…</Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
```

Radix/Ark set `aria-selected` on the active trigger and handle the
roving tabindex and arrow keys; `Dialog` handles the focus trap, Esc,
and `aria-modal`. (Their `data-state` attributes also work — Uniskin
just doesn't need them.)

### Recipe: Alpine.js

Drive the state attributes directly; Uniskin's state selectors do the
rest — no class toggling needed for the active tab:

```html
<div x-data="{ tab: 'general' }">
  <div class="ui-tabs" role="tablist">
    <button class="ui-tab" role="tab"
            :aria-selected="tab === 'general'"
            @click="tab = 'general'">General</button>
    <button class="ui-tab" role="tab"
            :aria-selected="tab === 'billing'"
            @click="tab = 'billing'">Billing</button>
  </div>
  <div x-show="tab === 'general'" role="tabpanel">…</div>
  <div x-show="tab === 'billing'" role="tabpanel">…</div>
</div>

<div x-data="{ open: false }">
  <button class="ui-button ui-primary" @click="open = true">Open</button>
  <div class="ui-modal" :class="open && 'ui-active'" @keydown.escape.window="open = false">
    <div class="ui-modal-box">
      <button class="ui-button ui-ghost" @click="open = false">Close</button>
    </div>
  </div>
</div>
```

The `<div>` modal above still needs the focus/`aria-modal` work listed
under `ui-modal` — Alpine toggles visibility, not semantics. For
production dialogs prefer `<dialog>` or a headless library.
