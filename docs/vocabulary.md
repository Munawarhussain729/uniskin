# Vocabulary reference

Every class in Uniskin vocabulary v1.41, grouped by component. The prefix is
`ui-` by default — if you set `prefix: "uk"` in the `@plugin` options,
read every `ui-*` class below as `uk-*`.

Classes are emitted on demand by Tailwind's automatic content detection
and modifiers compile to compound selectors (`.ui-button.ui-primary`),
so the same modifier can mean different things on different components.

## Modifier kinds

| Kind   | Classes | Omitted means |
|--------|---------|---------------|
| Intent | `ui-primary`, `ui-secondary`, `ui-success`, `ui-warning`, `ui-danger`, `ui-info`, `ui-dark` | neutral |
| Style  | `ui-outline`, `ui-ghost`, `ui-soft` | solid |
| Size   | `ui-sm`, `ui-lg` | md |
| State  | `ui-disabled`, `ui-loading`, `ui-active` | — |

Intents and styles combine freely — `ui-danger ui-outline` needs no
special rule. `ui-dark` is the strongest contrast with the page: a dark fill
on light pages, a light one on dark pages. An adapter can also name colours of
its own, such as `ui-save`, through [`variants`](writing-adapters.md#variants-of-your-own).
Intents set the `--ui-c*` accent variables on the element;
styles map those variables to real properties. Not every component
supports every modifier; each section below lists exactly what applies.

## States and their native equivalents

Per [decision 002](decisions/002-vocabulary-modifiers-and-state.md),
each state class is emitted together with its native-attribute
selectors, so either form produces the same styling:

| Class         | Also matches |
|---------------|--------------|
| `ui-disabled` | `:disabled`, `[aria-disabled="true"]`, `[data-disabled]` |
| `ui-loading`  | `[aria-busy="true"]` |
| `ui-active`   | `[aria-selected="true"]`, `[aria-pressed="true"]`, `[data-state="active"]`, `[data-state="on"]` |

The `data-*` forms are the attributes headless libraries (Radix UI, Ark
UI) set on their elements — no extra mapping is needed to drop the
state classes onto them.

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

### `ui-toggle`, `ui-toggle-group`

A button that holds a pressed state, such as a toolbar's bold or a filter that
stays on. `ui-toggle` is a `<button>` whose pressed state is `aria-pressed`;
`ui-toggle-group` joins several of them the way `ui-button-group` joins
buttons. A toggle group is not a single-choice set: for "one of these"
choices, use radio inputs or a radio-group pattern instead of `aria-pressed`
on each button.

```html
<div class="ui-toggle-group" role="group" aria-label="Text style">
  <button type="button" class="ui-toggle" aria-pressed="true">Bold</button>
  <button type="button" class="ui-toggle" aria-pressed="false">Italic</button>
  <button type="button" class="ui-toggle ui-primary" aria-pressed="false">Underline</button>
</div>
```

- **Classes:** `ui-toggle` on each `<button>`; `ui-toggle-group` on the wrapper.
- **Intents:** all five. They set the pressed fill and edge colour. Unset is
  neutral.
- **Styles:** none. A toggle is one look; a pressed toggle is the soft intent
  tint, not a separate style.
- **Sizes:** `ui-sm`, `ui-lg`, on each toggle. The group has no size of its
  own.
- **State:** pressed is `aria-pressed="true"`, which Uniskin maps to
  `ui-active`; a script may also set `ui-active`. A pressed toggle gets the
  soft tint, a heavier label and an inset bottom edge, so the state is not
  colour alone. Hover does not repaint a pressed toggle. `ui-disabled`, or the
  `disabled` attribute, dims it and blocks pointer input.
- **Group:** `data-orientation="vertical"` stacks the toggles. The joins follow
  the inline direction, so the group flips in RTL. A pressed or hovered child
  rises above its neighbours, as in `ui-button-group`.
- **Hooks:** `--ui-toggle-border` and `--ui-toggle-hover` on `ui-toggle`;
  `--ui-toggle-group-radius` on `ui-toggle-group` (the outer corners).
- **Consumer provides:** the `aria-pressed` toggling (Uniskin does not change
  the state), a visible text label, and an accessible name for the group
  (`role="group"` plus `aria-label`). A toggle that submits a form needs
  `type="button"` unless submitting is the intent.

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
- **Children:** `ui-input`, `ui-select`, `ui-input-addon` and
  `ui-button` descendants participate in the join — a React wrapper
  (`<div>` around the control for an icon or label container) does not
  break it; the wrapper is the flex item and gets the seam margin while
  the part inside still takes the edge radii of its boundary wrapper.
  `ui-input-addon` is static text or icon content. `ui-file` is not part
  of the contract because its native selector button and layout are
  browser-specific. Keep the DOM shallow: a part nested deeper than one
  wrapper, or inside another `ui-input-group`, is not supported.
- **Inline icon:** `data-inline` on a `ui-input-addon` floats it over the
  control — the icon-inside-the-field pattern:

  ```html
  <div class="ui-input-group">
    <span class="ui-input-addon" data-inline aria-hidden="true">…icon…</span>
    <input class="ui-input" type="search" aria-label="Search" />
  </div>
  ```

  Place it first or last in the group (DOM order picks the edge); the
  control's padding and outer radii adjust to clear it. The addon is
  decorative — `pointer-events: none`, `aria-hidden="true"`. Padding the
  control needs `:has()`, so where it is unavailable the addon keeps its
  plain joined look instead of overlapping text.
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
- **`ui-tab` intents / sizes:** all seven / `ui-sm`, `ui-lg`, for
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

### `ui-collapsible`, `ui-collapsible-trigger`, `ui-collapsible-panel`

A single show/hide region, for example "Show details" under a row or a
"More filters" panel. Use the native form when you can: a `<details>` gives
open/close, Enter and Space, and the expanded state for free. The button form
is for a region that must be controlled by script, such as one that toggles
with a shared button. Unlike `ui-accordion` there is no list of items and no
exclusive group: one collapsible is one region.

```html
<details class="ui-collapsible">
  <summary class="ui-collapsible-trigger">Show shipping details</summary>
  <div class="ui-collapsible-panel">Ships in 2 to 3 working days.</div>
</details>

<div class="ui-collapsible ui-sm">
  <button class="ui-collapsible-trigger" aria-expanded="false" aria-controls="filters-panel">Filters</button>
  <div class="ui-collapsible-panel" id="filters-panel" hidden>Region, price and stock.</div>
</div>
```

- **Parts:** `ui-collapsible-trigger` on the `<summary>` or on a
  `<button>`; `ui-collapsible-panel` on the content element. The root
  `ui-collapsible` is the bordered box and carries the modifiers. It is the
  `<details>` element itself in the native form (the `[open]` attribute must
  be on the root), or a plain `<div>` around a button trigger.
- **Intents:** all five; they tint the open trigger text (`--ui-c-text`).
  Unset is neutral.
- **Styles:** none. One bordered box is the only look.
- **Sizes:** `ui-sm`, `ui-lg`; they set trigger and panel padding and the
  root font size.
- **State:** the open state is read from the element: `[open]` on a
  `<details>` root, or `aria-expanded="true"` on a button trigger. The
  chevron rotates and the panel fades in (off under reduced motion). The
  panel is hidden with the `hidden` attribute, which Uniskin restates so the
  panel's `display` never overrides it. There are no `ui-disabled` or
  `ui-loading` states; disable a button trigger with the `disabled` attribute.
- **Hooks:** `--ui-collapsible-border`, `--ui-collapsible-hover`,
  `--ui-collapsible-pad-x`, `--ui-collapsible-pad-y` (sizes set the last two).
- **Consumer provides:** the button form's `aria-expanded` and `hidden`
  toggling, and `aria-controls` pointing at the panel's `id`. The
  `<summary>` or button text is the accessible name, so make it describe the
  content. Do not put `ui-collapsible` on a `<div>` that is clicked to open
  it: that is not a control.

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

### `ui-progressbar`, `ui-progressbar-indicator`

The headless shape of `ui-progress` — a `div` track with a separate bar
child, for progress UI that a native `<progress>` cannot express
(stripes, an embedded value label, a determinate animation). It shares
every `--ui-progress-*` hook and the same intents, styles and sizes.

```html
<div class="ui-progressbar ui-primary" role="progressbar" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100">
  <div class="ui-progressbar-indicator" style="--ui-progress-value: 60"></div>
</div>
```

Radix `Progress.Root`/`Progress.Indicator` drop straight in: the root
carries `data-value`/`data-max` and `data-state`, and
`data-state="indeterminate"` gets the same sliding bar as a `<progress>`
with no `value` — with the same `prefers-reduced-motion` static
fallback. `role="progressbar"` alone does not style anything; the
classes carry the skin.

- **Fill:** `--ui-progress-value`, a `0`–`100` number set inline or by
  the consumer's CSS, gives the indicator its width. Set it to the
  computed percentage; `data-value`/`data-max` are attributes, not
  lengths, so the theme cannot read them for sizing.
- **Hooks:** `--ui-progress-value`, plus the shared `--ui-progress-h`,
  `--ui-progress-track`, `--ui-progress-bar`, `--ui-progress-border`.

### `ui-tooltip`, `ui-tooltip-anchor`, `ui-tooltip-surface`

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
  or headless use. `data-state="open"`, `"delayed-open"` and
  `"instant-open"` on the bubble itself do the same — the attributes
  headless libraries set on their content element. There is no disabled
  or loading state.
- **`ui-tooltip-surface`** carries only the skin — fill, border, radius,
  padding and type, with the same intents, styles and sizes — and none
  of the positioning, visibility, arrow or anchor machinery. Use it on a
  content element a library positions itself (Radix `Tooltip.Content`,
  a Floating UI tooltip): it renders as a normal block, so the library's
  inline placement wins without a fight.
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
  trigger); `ui-active` on the dropdown; the menu is `:popover-open`; or the menu
  itself carries `data-state="open"` (the headless attribute).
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
  trailing check mark that is kept out of its accessible name; an item
  that renders its own indicator (Radix `ItemIndicator`) opts out with
  `--ui-menu-item-check: none`.
- **`ui-menu-label`:** a non-interactive heading. **`ui-menu-separator`:** a
  1px rule; use `<hr role="separator">`.
- **Hooks:** `--ui-menu-w` (minimum width, default `10rem`),
  `--ui-menu-max-h`, `--ui-menu-pad`, `--ui-menu-gap` (distance from the
  trigger), `--ui-menu-shadow`, `--ui-menu-z` (default `50`),
  `--ui-menu-item-hover-bg`, `--ui-menu-item-hover-fg`,
  `--ui-menu-item-check` (check mark content; `none` removes it).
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

A navigation flyout is a set of top-level links, one or more of which opens a
panel of links. Compose it from the navbar and dropdown parts: the trigger is
a `button` with `ui-navbar-link` and `aria-expanded`, and the panel is a
`<nav class="ui-menu">` of `ui-menu-item` links. Because these are navigation
links, not menu commands, do not add `role="menu"` or `aria-haspopup`. The
panel opens from `aria-expanded="true"` on the trigger; you own the toggling,
Escape and click-outside handling, as with the disclosure above.

```html
<nav class="ui-navbar ui-primary" aria-label="Main">
  <div class="ui-navbar-inner">
    <a class="ui-navbar-brand" href="/">Uniskin</a>
    <ul class="ui-navbar-nav">
      <li class="ui-dropdown" data-placement="bottom-start">
        <button class="ui-navbar-link" type="button" aria-expanded="true" aria-controls="flyout-products">Products</button>
        <nav class="ui-menu" id="flyout-products" aria-label="Products">
          <a class="ui-menu-item" href="/products/scheduling">Scheduling</a>
          <a class="ui-menu-item" href="/products/reporting">Reporting</a>
        </nav>
      </li>
      <li><a class="ui-navbar-link" href="/pricing" aria-current="page">Pricing</a></li>
    </ul>
  </div>
</nav>
```

Existing parts are enough for a flyout, so no panel part was added. The
button trigger sheds its browser chrome through `ui-navbar-link`.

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

### `ui-navigation-menu`, `ui-navigation-list`, `ui-navigation-item`, `ui-navigation-trigger`, `ui-navigation-link`, `ui-navigation-content`, `ui-navigation-viewport`, `ui-navigation-indicator`

A horizontal nav whose items open anchored flyout panels — the Radix
`NavigationMenu` / shadcn `navigation-menu` composite. `ui-navbar` stays
the page header that can hold it; `ui-menu` stays the plain dropdown
list. The parts carry no behaviour: open/close, the roving tabindex and
keyboard handling are the library's.

```html
<nav class="ui-navigation-menu" aria-label="Main">
  <ul class="ui-navigation-list">
    <li class="ui-navigation-item">
      <button class="ui-navigation-trigger" aria-expanded="true">Products</button>
      <div class="ui-navigation-content" data-state="open">
        <a class="ui-navigation-link" href="/a">Feature A</a>
      </div>
    </li>
    <li class="ui-navigation-item"><a class="ui-navigation-link" href="/docs" aria-current="page">Docs</a></li>
  </ul>
  <div class="ui-navigation-indicator" data-state="visible"></div>
  <div class="ui-navigation-viewport" data-state="open"></div>
</nav>
```

- **`ui-navigation-menu`:** the root `<nav>` — the positioning context
  for the viewport and the font context for every part. Sizes `ui-sm`,
  `ui-lg` (item padding and font size). No intents, styles or states.
- **`ui-navigation-list`:** the `<ul>` of items. **`ui-navigation-item`:**
  each `<li>`. Neither has modifiers.
- **`ui-navigation-trigger`:** the `<button>` opening a flyout, with a
  CSS chevron that flips while `data-state="open"` or
  `aria-expanded="true"` holds — the attributes Radix sets. Hover and
  `data-highlighted` tint it. States: `ui-disabled`, `ui-active` (the
  item whose flyout is open — `data-state="active"`/`"on"` match too).
- **`ui-navigation-link`:** a direct link item, with the same row
  treatment. `aria-current` marks the current page. States:
  `ui-disabled`, `ui-active`.
- **`ui-navigation-content`:** the flyout surface (border, radius,
  shadow, padding). A headless library mounts, positions and animates
  it, so it renders visible — `data-state="closed"` keeps it hidden for
  the library's exit-animation window.
- **`ui-navigation-viewport`:** the panel container under the bar,
  absolutely positioned `100% + --ui-navigation-gap` below the root by
  default — Radix positions it with inline styles and sizes it from its
  own `--radix-navigation-menu-viewport-*` variables; the defaults are
  the unpositioned fallback. `data-state="closed"` hides it.
- **`ui-navigation-indicator`:** the small rotated-square arrow under
  the open trigger; `data-state="hidden"` hides it.
- **Hooks:** `--ui-navigation-fs`, `--ui-navigation-item-py`,
  `--ui-navigation-item-px`, `--ui-navigation-hover`,
  `--ui-navigation-active-bg`, `--ui-navigation-content-w`,
  `--ui-navigation-content-pad`, `--ui-navigation-shadow`,
  `--ui-navigation-gap`, `--ui-navigation-indicator-size`, and the
  shared `--ui-menu-z`.
- **Consumer provides:** the `nav` landmark's accessible name, the
  trigger's `aria-expanded`/`aria-haspopup`, and a positioning library
  (or Radix) for the viewport. Do not use menu roles for site
  navigation; link items are links.

### `ui-scroll-area`

A bounded scroll container with slim, themed scrollbars. It is a scroll
region: give it a label and make it focusable, because a keyboard user can
only scroll what they can focus.

```html
<div class="ui-scroll-area" role="region" aria-label="Release notes" tabindex="0" data-hints style="max-height: 9rem">
  <p>Version 2.4 adds scheduled exports and a faster search index.</p>
  <p>Version 2.3 fixes the invoice totals for multi-currency accounts.</p>
  <p>Version 2.2 introduces keyboard shortcuts for the editor.</p>
  <p>Version 2.1 improves table sorting on touch devices.</p>
</div>
```

- **Parts:** none. `ui-scroll-area` is the only class; it has no intents,
  styles, sizes or states.
- **Orientation:** vertical by default. `data-orientation="horizontal"` makes
  the children a non-wrapping row that scrolls inline; each child keeps its
  width and the gap is `--ui-scroll-area-gap`.
- **Edge hints:** `data-hints` draws a shadow at each scrolling edge. The
  shadow is fixed to the viewport edge and an opaque cover scrolls with the
  content, so a shadow appears only when there is more content in that
  direction. It needs no script. Horizontal hints are drawn at both ends, so
  they read the same in LTR and RTL.
- **Scrollbars:** `scrollbar-width: thin` and `scrollbar-color` come from
  `--ui-scroll-area-thumb` and `--ui-scroll-area-track`. Engines that ignore
  `scrollbar-color` use the `::-webkit-scrollbar` rules, sized by
  `--ui-scroll-area-size`.
- **Focus:** `:focus-visible` draws a 2px ring. A focused region scrolls with
  the arrow, Page and Home/End keys.
- **Hooks:** `--ui-scroll-area-bg` (the surface the hints fade into; it must
  match the background behind the region), `--ui-scroll-area-thumb`,
  `--ui-scroll-area-track`, `--ui-scroll-area-size`,
  `--ui-scroll-area-edge` (the shadow colour), `--ui-scroll-area-gap`.
- **Motion:** nothing animates, so there is no reduced-motion override to
  disable.
- **Consumer provides:** a bounded height or width (`max-height`, a grid row
  or a parent that constrains it), `role="region"` with an accessible name,
  `tabindex="0"`, and the content. Uniskin never sets the size.

### `ui-aspect-ratio`

A box that holds one ratio and crops, or contains, the media inside it.

```html
<div class="ui-aspect-ratio" style="--ui-aspect-ratio: 4 / 3; max-width: 20rem">
  <svg viewBox="0 0 4 3" role="img" aria-label="Placeholder landscape" preserveAspectRatio="xMidYMid slice">
    <rect width="4" height="3" fill="#6b7280" />
    <circle cx="3" cy="0.9" r="0.45" fill="#fbbf24" />
    <path d="M0 3 L1.4 1.7 L2.5 2.6 L3.2 2.0 L4 3 Z" fill="#374151" />
  </svg>
</div>
```

- **Parts:** none. There are no intents, styles, sizes or states.
- **Ratio:** `--ui-aspect-ratio` takes any `aspect-ratio` value, such as
  `4 / 3`. When it is unset, the pair `--ui-aspect-w` and `--ui-aspect-h`
  is used, so `--ui-aspect-w: 4; --ui-aspect-h: 3` also gives 4:3. The
  default is `16 / 9`. Common helper values: `1 / 1` (square), `4 / 3`,
  `3 / 2`, `16 / 9` (video), `21 / 9` (cinema), `9 / 16` (portrait).
- **Media:** a direct child `img`, `video`, `iframe`, `svg`, `canvas` or
  `picture` fills the box. Images and video crop with `object-fit: cover`.
  `data-fit="contain"` shows the whole image instead, letterboxed on
  `--ui-aspect-bg`.
- **Hooks:** `--ui-aspect-ratio`, `--ui-aspect-w`, `--ui-aspect-h`,
  `--ui-aspect-bg` (the letterbox and placeholder colour),
  `--ui-aspect-radius`.
- **Consumer provides:** the media and its text alternative (`alt` on an
  image, `title` on an iframe, `aria-label` on an SVG), and a ratio that
  matches the media, so cropping is intended.

### `ui-carousel`, `ui-carousel-track`, `ui-carousel-slide`, `ui-carousel-prev`, `ui-carousel-next`, `ui-carousel-dots`, `ui-carousel-dot`

A horizontal scroll-snap carousel. The track is a native scroller, so
trackpads, touch, the scrollbar and the keyboard all work with no script.
Controls and dots are optional and wired by you.

```html
<section class="ui-carousel" role="region" aria-roledescription="carousel" aria-label="Featured">
  <div class="ui-carousel-track" tabindex="0" aria-label="Featured slides">
    <div class="ui-carousel-slide" role="group" aria-roledescription="slide" aria-label="1 of 3">
      <div class="ui-aspect-ratio"><svg viewBox="0 0 4 3" role="img" aria-label="Harbour"><rect width="4" height="3" fill="#0e7490" /></svg></div>
    </div>
    <div class="ui-carousel-slide" role="group" aria-roledescription="slide" aria-label="2 of 3">
      <div class="ui-aspect-ratio"><svg viewBox="0 0 4 3" role="img" aria-label="Market"><rect width="4" height="3" fill="#b45309" /></svg></div>
    </div>
    <div class="ui-carousel-slide" role="group" aria-roledescription="slide" aria-label="3 of 3">
      <div class="ui-aspect-ratio"><svg viewBox="0 0 4 3" role="img" aria-label="Forest"><rect width="4" height="3" fill="#166534" /></svg></div>
    </div>
  </div>
  <button class="ui-carousel-prev" type="button" aria-label="Previous slide">&lsaquo;</button>
  <button class="ui-carousel-next" type="button" aria-label="Next slide">&rsaquo;</button>
  <div class="ui-carousel-dots">
    <button class="ui-carousel-dot" type="button" aria-label="Show slide 1" aria-current="true"></button>
    <button class="ui-carousel-dot" type="button" aria-label="Show slide 2"></button>
    <button class="ui-carousel-dot" type="button" aria-label="Show slide 3"></button>
  </div>
</section>
```

- **Parts:** `ui-carousel` is the root (`position: relative`).
  `ui-carousel-track` is the scroll container and snap port.
  `ui-carousel-slide` is one snap point per slide, taking the full width
  less any peek. `ui-carousel-prev` and `ui-carousel-next` are round
  controls pinned to the track's inline start and end, so in RTL prev sits on
  the right. The arrow glyph is yours: mirror it for RTL, for example
  `:dir(rtl) .ui-carousel-prev svg { transform: scaleX(-1) }`.
  `ui-carousel-dots` is the indicator row and `ui-carousel-dot` one indicator.
  Put a media box (`ui-aspect-ratio`) or any other content directly inside
  each slide.
- **Horizontal only.** The track scrolls on the inline axis; it has no
  vertical mode.
- **Peek:** `--ui-carousel-peek` shows that much of the next slide. Set
  `--ui-carousel-gap` with it, because the visible sliver is the peek. For
  example `style="--ui-carousel-peek: 3rem; --ui-carousel-gap: 0.75rem"` on
  the root or the track.
- **States:** `ui-disabled` (also `:disabled`, `aria-disabled="true"`) on a
  control at the start or end of the run. `ui-active` or
  `aria-current="true"` on the current dot.
- **Motion:** the track has `scroll-behavior: smooth` for programmatic
  scrolling, which is switched to `auto` under `prefers-reduced-motion`.
- **Focus:** the track and the controls have a `:focus-visible` ring.
- **Hooks:** `--ui-carousel-gap`, `--ui-carousel-peek`,
  `--ui-carousel-control-size`, `--ui-carousel-control-bg`,
  `--ui-carousel-dot-color`, `--ui-carousel-dot-active`,
  `--ui-carousel-dot-size`.
- **Consumer provides, in JavaScript:**
  - the track's `tabindex="0"` and label, so the keyboard can reach it;
  - the prev and next wiring, for example
    `track.scrollBy({ left: direction * track.clientWidth })`, where
    `direction` is `-1` for prev and `1` for next, negated when
    `getComputedStyle(track).direction` is `rtl`, or
    `slide.scrollIntoView({ inline: "start", block: "nearest" })`;
  - the dots, the `disabled` state of the controls and `aria-current`,
    updated from the track's scroll position (a scroll listener or an
    `IntersectionObserver`);
  - any autoplay. It must pause on hover and focus, offer a pause control,
    and not run under `prefers-reduced-motion` (WCAG 2.2.2).

Without script the carousel is a plain horizontal scroller. Its controls and
dots do nothing until wired, so render them from script, or hide them until
it runs.

### `ui-menubar`, `ui-menubar-trigger`

A horizontal application menu bar. Each trigger opens a panel made of the
dropdown parts, so panels use `ui-dropdown`, `ui-menu` and `ui-menu-item`
exactly as described above. **Uniskin ships no JavaScript:** the menubar's
keyboard behaviour is yours, or a headless library's.

```html
<div class="ui-menubar" role="menubar" aria-label="Application">
  <div class="ui-dropdown" role="none">
    <button class="ui-menubar-trigger" role="menuitem" aria-haspopup="menu" aria-expanded="false">File</button>
    <div class="ui-menu" role="menu" aria-label="File">
      <button class="ui-menu-item" role="menuitem">New</button>
      <button class="ui-menu-item" role="menuitem">Open</button>
      <hr class="ui-menu-separator" role="separator">
      <button class="ui-menu-item" role="menuitem">Save</button>
    </div>
  </div>
  <div class="ui-dropdown" role="none">
    <button class="ui-menubar-trigger" role="menuitem" aria-haspopup="menu" aria-expanded="false">Edit</button>
    <div class="ui-menu" role="menu" aria-label="Edit">
      <button class="ui-menu-item" role="menuitem">Undo</button>
      <button class="ui-menu-item ui-disabled" role="menuitem" aria-disabled="true">Redo</button>
    </div>
  </div>
  <hr class="ui-menu-separator" role="separator" aria-orientation="vertical">
  <button class="ui-menubar-trigger" role="menuitem">Help</button>
</div>
```

- **Parts:** `ui-menubar` is the bar. `ui-menubar-trigger` is a top-level
  button. The separator between triggers is `ui-menu-separator` with
  `aria-orientation="vertical"`, which draws a vertical rule; the horizontal
  rule inside a panel is unchanged.
- **Intents:** all five on `ui-menubar` accent the trigger hover tint, and
  the open and active trigger takes the intent's soft pair (`--ui-c-soft`
  and `--ui-c-soft-fg`), so its text stays legible. Unset is neutral.
- **Styles:** `ui-ghost` drops the bar's border and fill; `ui-soft` uses a
  muted fill. There is no `ui-outline`.
- **Sizes:** `ui-sm` and `ui-lg` on `ui-menubar` set the trigger padding and
  font size.
- **Trigger states:** open is `aria-expanded="true"` on the trigger (or
  `ui-active`). The panel shows through the dropdown's own rule. A caret (on
  triggers with `aria-haspopup`) turns over when open, so open never relies on
  colour alone. `ui-disabled` (also
  `:disabled` and `aria-disabled="true"`) dims a trigger.
- **Focus:** `:focus-visible` draws a 2px ring on triggers and items.
- **Hooks:** `--ui-menubar-bg`, `--ui-menubar-border`, `--ui-menubar-fs`
  (sizes set it), `--ui-menubar-trigger-py`, `--ui-menubar-trigger-px`
  (sizes set them), `--ui-menubar-hover-bg` and `--ui-menubar-open-bg`.
- **Motion:** the caret turn and colour fades stop under
  `prefers-reduced-motion`. The panel's own fade is the dropdown's, which is
  disabled the same way.
- **Consumer provides:** the roles shown above (`menubar`, `menuitem` on each
  trigger with `aria-haspopup` and `aria-expanded`, `role="none"` on the
  dropdown wrapper, `menu`/`menuitem`/`separator` in panels) and this
  keyboard contract, from the WAI-ARIA menubar pattern:
  - one trigger is tabbable (roving tabindex); Left and Right move between
    triggers and wrap;
  - Enter, Space and ArrowDown open the panel and focus its first item;
  - inside a panel, ArrowUp and ArrowDown move and wrap, Home and End jump,
    and Escape closes the panel and returns focus to its trigger;
  - Left and Right from inside a panel move to the adjacent trigger and open
    its panel;
  - a click outside closes the panel; only one panel is open at a time.

  The playground's menubar demo has a short working handler. Radix
  `Menubar` does all of this and sets `data-highlighted`.
- **Not for site navigation.** A menubar is a set of application commands.
  For site navigation with flyout panels, use `ui-navbar` with `ui-dropdown`
  and `ui-menu`, as shown in the navbar section above.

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

- **Modifiers:** the seven intents colour the arc; `ui-sm` and `ui-lg` set
  the size. There are no style or state modifiers.
- **Hooks:** `--ui-spinner-size`, `--ui-spinner-width`,
  `--ui-spinner-color`, `--ui-spinner-track`.
- **Reduced motion:** the rotation stops and the ring stays as a static
  mark, so pair it with text when the wait matters.
- **Consumer provides:** `role="status"` and an accessible name
  (`aria-label` or visible text next to it), or hide a purely decorative
  one with `aria-hidden="true"` inside a region that carries
  `aria-busy="true"`.

### `ui-popover`, `ui-popover-surface`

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
- **Headless use:** `data-state="open"` on the panel is treated like
  `:popover-open`, so a library-rendered popover fades in the same way.
  **`ui-popover-surface`** carries only the skin — fill, border, radius,
  padding, shadow and type — with no opacity, margin or `position-area`
  machinery. Use it on a content element a library positions itself
  (Radix `Popover.Content`, Floating UI).
- **Hooks:** `--ui-popover-w`, `--ui-popover-max-w`, `--ui-popover-pad`,
  `--ui-popover-gap`, `--ui-popover-margin` (wins over `--ui-popover-gap`
  where anchor positioning applies — the `@supports` margin rule sorts
  after consumer styles, so the margin is only reliably overridable
  through the custom property), `--ui-popover-shadow`.
- **Reduced motion:** the 0.12s fade is removed.
- **Consumer provides:** the `popover` attribute and a `popovertarget`
  button (or `showPopover()`), and an accessible name for the panel
  (`aria-label` or `aria-labelledby`) when it is more than short text.
  Use `popover="manual"` if it must not light-dismiss.

### `ui-hover-card`, `ui-hover-card-content`

A preview card that opens while its anchor is hovered or holds focus: a
profile summary, a product preview. Unlike `ui-tooltip` it may hold links and
buttons, so it is not a tooltip and does not use `role="tooltip"`.

```html
<span class="ui-hover-card">
  <a href="/people/ada">Ada Lovelace</a>
  <span class="ui-hover-card-content" data-placement="bottom">
    <strong>Ada Lovelace</strong>
    <span>Analytical engine notes. Mathematician.</span>
    <a href="/people/ada/projects">View projects</a>
  </span>
</span>
```

- **Parts:** `ui-hover-card` on the wrapper that contains the anchor and the
  content; it is the positioning context and the hover and focus source.
  `ui-hover-card-content` on the card panel.
- **Intents and styles:** none. The card is a neutral surface that takes the
  page's text and background colours.
- **Sizes:** `ui-sm`, `ui-lg` on the content; they set the width and padding.
- **State:** `ui-active` on the content forces it open for script-driven use.
  Hover opens the card after a short delay and closing lingers briefly so the
  pointer can cross the gap; focus opens it at once. The fade is off under
  reduced motion.
- **Placement:** `data-placement="top | bottom | start | end"` on the content.
  The default is below the anchor, start-aligned. `start` and `end` follow the
  writing direction, so they flip in RTL. Positioning is relative to the
  anchor and has no collision handling; point to a positioning library if the
  card can leave the viewport.
- **Hooks:** `--ui-hover-card-w`, `--ui-hover-card-pad` (sizes set both),
  `--ui-hover-card-gap` (distance from the anchor), `--ui-hover-card-shadow`.
- **Consumer provides:** a focusable anchor (a link or a button) so keyboard
  users can reach the card at all. Keep the content inside the wrapper, right
  after the anchor, so focus stays inside the card while the user moves into
  its links. Hover does not exist on touch screens, so the anchor must also
  work as a plain link. Escape to dismiss is not CSS: a hover card that must
  close on Escape needs a script that removes `ui-active` and blurs the
  anchor (WCAG 1.4.13). Do not give the card `role="tooltip"`; use
  `aria-describedby` only when the card is a plain description of the anchor.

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

### `ui-command`, `ui-command-input`, `ui-command-list`, `ui-command-group`, `ui-command-heading`, `ui-command-item`, `ui-command-shortcut`, `ui-command-empty`

A command-palette surface: a search row above a scrolling list of grouped
commands, with a highlighted item, shortcut hints and an empty state. Uniskin
styles the surface only. Filtering, moving the highlight, Enter and Escape
belong to your script or a headless library; without them the palette is a
static list.

```html
<div class="ui-command">
  <div class="ui-command-input">
    <input type="text" role="combobox" aria-expanded="true" aria-controls="cmd-list"
           aria-autocomplete="list" aria-label="Search commands" placeholder="Type a command">
  </div>
  <div class="ui-command-list" role="listbox" id="cmd-list" aria-label="Commands">
    <div class="ui-command-group" role="group" aria-labelledby="cmd-suggest">
      <div class="ui-command-heading" id="cmd-suggest">Suggestions</div>
      <button type="button" class="ui-command-item" role="option" aria-selected="true">
        Open project
        <span class="ui-command-shortcut"><kbd class="ui-kbd ui-sm">Ctrl</kbd> <kbd class="ui-kbd ui-sm">O</kbd></span>
      </button>
      <button type="button" class="ui-command-item" role="option" aria-selected="false">Search files</button>
    </div>
    <div class="ui-command-group" role="group" aria-labelledby="cmd-manage">
      <div class="ui-command-heading" id="cmd-manage">Manage</div>
      <button type="button" class="ui-command-item ui-danger" role="option" aria-selected="false">Delete project</button>
    </div>
  </div>
  <p class="ui-command-empty" hidden>No commands match.</p>
</div>
```

- **Parts:** `ui-command-input` on the search row (it wraps the `<input>`);
  `ui-command-list` on the scrolling region; `ui-command-group` on each
  section; `ui-command-heading` on its label; `ui-command-item` on each
  command (a `<button>`, a link, or a `<div>`); `ui-command-shortcut` on a
  key hint inside an item; `ui-command-empty` on the empty-state message.
- **Intents:** on `ui-command-item` only, all five. They tint the item label
  (`--ui-c-text`), for example `ui-danger` on a destructive command.
- **Styles:** none.
- **Sizes:** `ui-sm`, `ui-lg` on `ui-command`; they set the width and the type
  size.
- **States:** on `ui-command-item`, `ui-disabled` (or the `disabled` attribute
  on a button) dims it and blocks pointer input. The highlighted item is
  `aria-selected="true"`, `data-highlighted` or `ui-active`; any of them draws
  the fill and the inline-start bar. The bar keeps the highlight visible
  without colour.
- **Empty state:** `ui-command-empty` is hidden with the `hidden` attribute.
  Show it from script when a filter leaves no items.
- **Hooks:** `--ui-command-w` and `--ui-command-max-h` (the list's maximum
  height, default `20rem`), `--ui-command-border`, `--ui-command-shadow`,
  `--ui-command-hover` (the highlight fill).
- **Consumer provides:** the ARIA wiring shown above (`role="combobox"` on the
  input, `aria-controls` to the listbox, `aria-selected` on the highlighted
  option, and `aria-activedescendant` if focus stays in the input), the
  filtering, the arrow, Enter and Escape handling, and the `hidden` toggle for
  the empty state (announce its appearance with a live region). For a modal
  palette, put `ui-command` inside a `<dialog class="ui-modal">`, so focus
  containment and Escape come from the dialog.
### `ui-calendar`, `ui-calendar-header`, `ui-calendar-title`, `ui-calendar-nav`, `ui-calendar-grid`, `ui-calendar-day`

A month grid for picking dates. Uniskin draws the grid and every day state;
the consumer supplies the month, the dates, the navigation behaviour and the
selection. It works on its own as a surface and inside a `ui-popover`.

```html
<div class="ui-calendar ui-primary" role="group" aria-labelledby="cal-title">
  <div class="ui-calendar-header">
    <button type="button" class="ui-calendar-nav" aria-label="Previous month"></button>
    <div class="ui-calendar-title" id="cal-title" aria-live="polite">December 2026</div>
    <button type="button" class="ui-calendar-nav" data-direction="next" aria-label="Next month"></button>
  </div>
  <table class="ui-calendar-grid">
    <thead>
      <tr><th scope="col"><abbr title="Monday">Mon</abbr></th><th scope="col"><abbr title="Tuesday">Tue</abbr></th></tr>
    </thead>
    <tbody>
      <tr>
        <td><button type="button" class="ui-calendar-day" data-outside>30</button></td>
        <td><button type="button" class="ui-calendar-day" aria-current="date">1</button></td>
      </tr>
      <tr>
        <td><button type="button" class="ui-calendar-day" data-range="start">2</button></td>
        <td><button type="button" class="ui-calendar-day" data-range="end" aria-pressed="true" data-marker>3</button></td>
        <td><button type="button" class="ui-calendar-day" disabled>4</button></td>
      </tr>
    </tbody>
  </table>
</div>
```

- **Parts:** `ui-calendar` is the root (`role="group"` with a labelled title).
  `ui-calendar-header` lays out the title and the two `ui-calendar-nav`
  buttons; `ui-calendar-title` is the month label; `ui-calendar-grid` is the
  `<table>` with weekday `<th>` headers; `ui-calendar-day` is a `<button>` in
  each `<td>`.
- **Intents:** all five on `ui-calendar` set the accent for the selected day,
  the range ends and the event dot. Unset is neutral.
- **Sizes:** `ui-sm` and `ui-lg` on `ui-calendar` change the day-cell size
  and type. Parts have no size classes.
- **Day states:** each is an attribute, so it is announced as well as drawn.
  `aria-pressed="true"` is the selected day; `aria-current="date"` marks
  today; `data-range="start"`, `"middle"` or `"end"` draws a range band;
  `data-outside` mutes days from the adjacent months; `data-marker` draws an
  event dot; `disabled` (or `aria-disabled` on a button) dims a day that cannot
  be picked. Days use `:focus-visible` rings.
- **Week numbers:** add `data-week-numbers` to `ui-calendar-grid` and a leading
  column: an empty corner `<th>` in the header row, then a `<th scope="row">` with
  the ISO week number at the start of each row. The grid widens by
  `--ui-calendar-week-w` (default `2rem`), and the week cells keep the quiet type
  of the weekday headers.
- **Range preview:** `data-range="preview"` marks the days between a range start
  and the pointer. It is drawn lighter than a committed range, so the two never
  read the same. Set it from script on hover and clear it on leave.
- **Header select and footer:** `ui-calendar-select` replaces the title with a
  month or year list, and `ui-calendar-footer` holds the Today and Clear
  actions. Both are documented below.
- **Navigation:** `ui-calendar-nav` draws a chevron that points the way the
  button moves. The previous button is the default; add `data-direction="next"`
  to the other. Both flip in RTL with no extra markup.
- **Rendering:** the root is a surface with a border and padding. Inside a
  `ui-popover` the root drops its own surface, border and padding so the
  popover draws the frame once. Day cells use logical positioning, and the
  range band uses logical radii, so it reads correctly in RTL.
- **Hooks:** `--ui-calendar-cell` and `--ui-calendar-fs` (sizes set them),
  `--ui-calendar-radius`, `--ui-calendar-range-bg`, `--ui-calendar-range-fg`,
  `--ui-calendar-today-ring`, `--ui-calendar-marker`,
  `--ui-calendar-outside-fg`, `--ui-calendar-week-w` (the week-number column),
  `--ui-calendar-preview-bg` (the hover preview band), and `--ui-calendar-nav-rot`
  (the chevron rotation; the default theme sets it for RTL).
- **Consumer provides:** the month and its dates, `aria-labelledby` for the
  group, the previous and next handlers (buttons alone do nothing), roving
  focus and arrow-key movement between days if the grid should behave as a
  single tab stop, and the selection logic that sets `aria-pressed`. A date
  picker is not a CSS-only component: this is the grid it draws. Announce a
  month change through the `aria-live` title. Give each day an accessible
  name (`aria-label` with the full date) and add visually hidden text such as
  "has events" for `data-marker` if it matters.

### `ui-rating`, `ui-rating-star`

A star control, read-only or interactive. CSS draws the stars; the consumer
supplies the value and, for the interactive form, the radios.

```html
<span class="ui-rating ui-primary" role="img" aria-label="3.5 out of 5" style="--ui-rating-value: 3.5"></span>

<fieldset class="ui-rating ui-warning">
  <legend>Rate this course</legend>
  <label class="ui-rating-star"><input type="radio" name="rate" value="1"><span class="sr-only">1 star</span></label>
  <label class="ui-rating-star"><input type="radio" name="rate" value="2"><span class="sr-only">2 stars</span></label>
  <label class="ui-rating-star"><input type="radio" name="rate" value="3" checked><span class="sr-only">3 stars</span></label>
  <label class="ui-rating-star"><input type="radio" name="rate" value="4"><span class="sr-only">4 stars</span></label>
  <label class="ui-rating-star"><input type="radio" name="rate" value="5"><span class="sr-only">5 stars</span></label>
</fieldset>
```

- **Read-only:** a `<span class="ui-rating" role="img">` with an accessible
  `aria-label` (for example "3.5 out of 5") and `--ui-rating-value` set from 0
  to 5. Half steps are allowed: 3.5 fills three and a half stars. The stars are
  generated, so they are not read out; the label is.
- **Interactive:** a `<fieldset class="ui-rating">` holding `ui-rating-star`
  labels, each wrapping one native radio in the same `name` group, with a
  visually hidden star name. The stars fill on hover and up to the checked
  value. Arrow keys, Space and the single tab stop are the radio group's own
  behaviour, so no JavaScript is needed. Do not set `--ui-rating-value` on the
  interactive form.
- **Intents:** all five set the fill colour. Unset is neutral.
- **Sizes:** `ui-sm` and `ui-lg` set the star size.
- **States:** `ui-disabled` (or `:disabled` on the fieldset) dims and blocks
  pointer input. Each radio is disabled through its own `disabled` attribute
  or through the fieldset.
- **Rendering:** the read-only fill is a gradient clipped to the star glyphs,
  so partial stars need no extra element. Forced-colours mode shows the glyph
  in the system text colour with no fill, and the `aria-label` still carries
  the value.
- **Hooks:** `--ui-rating-size` (sizes set it), `--ui-rating-fill` (default
  the accent text colour), `--ui-rating-empty` (unfilled star colour),
  `--ui-rating-value` (set per element by the consumer; 0 to 5).
- **Consumer provides:** a visible or `aria-label` name, the value (or the
  checked radio), and for a read-only rating, the text of the value. A star
  glyph conveys no meaning on its own, so keep the number in text when it
  matters.

### `ui-tree`, `ui-tree-group`, `ui-tree-item`

A nested hierarchy with ARIA tree markup (`role="tree"`, `role="group"` and
`role="treeitem"`). CSS draws the indentation, the expand chevron, the optional
connector lines and the selected item. It uses no JavaScript.

```html
<ul class="ui-tree" role="tree" aria-label="Project files" data-connectors>
  <li role="treeitem" aria-expanded="true">
    <details open>
      <summary class="ui-tree-item">src</summary>
      <ul class="ui-tree-group" role="group">
        <li role="none"><a class="ui-tree-item ui-active" role="treeitem" aria-selected="true" href="#index">index.ts</a></li>
        <li role="none"><a class="ui-tree-item ui-disabled" role="treeitem" aria-disabled="true" href="#legacy">legacy.ts</a></li>
      </ul>
    </details>
  </li>
  <li role="none">
    <button type="button" class="ui-tree-item" role="treeitem" aria-expanded="false">docs</button>
    <ul class="ui-tree-group" role="group">
      <li role="none"><a class="ui-tree-item" role="treeitem" href="#readme">readme.md</a></li>
    </ul>
  </li>
</ul>
```

- **Parts:** `ui-tree` is the root `<ul role="tree">`. `ui-tree-item` is the
  focusable row: a `<summary>` inside `<details>`, a `<button>` with
  `aria-expanded`, or a link or leaf with `role="treeitem"`. A `<summary>` cannot
  itself carry a tree role, so a `<details>` branch puts `role="treeitem"` and
  `aria-expanded` on its `<li>` wrapper, which owns the group. `ui-tree-group`
  is the child `<ul role="group">`, always the item's next sibling (inside the
  same `<li>` or `<details>`).
- **Expanding:** two mechanisms, both native-first. A `<details>` branch opens
  with its `open` attribute, and the chevron follows `details[open]`. A
  `<button>` branch uses `aria-expanded`: `"false"` hides the following
  `ui-tree-group`, `"true"` points the chevron down. Leaves reserve the
  chevron's width so labels line up.
- **Connectors:** `data-connectors` on `ui-tree` draws a vertical line down
  each group's inline-start edge. It is an option, not a style.
- **Intents:** all five on `ui-tree-item` set the accent for the active row.
  Unset is neutral.
- **Sizes:** `ui-sm` and `ui-lg` on `ui-tree` change row padding and type.
- **States:** `ui-active` (or `aria-selected="true"`) marks the selected item
  with a tinted fill, a bolder label and an inline-start bar, so selection is
  not colour alone. `ui-disabled` (or `:disabled` / `aria-disabled="true"`)
  dims the row and blocks pointer input.
- **Rendering:** indentation comes from nesting, so depth needs no class. The
  chevron rotates for RTL. Focus uses a `:focus-visible` ring inside the row.
- **Hooks:** `--ui-tree-indent`, `--ui-tree-item-py` and `--ui-tree-item-px`
  (padding; sizes set the first and the font), `--ui-tree-item-fs` (sizes set
  it), `--ui-tree-line` (connector colour), `--ui-tree-hover-bg`, and
  `--ui-tree-chevron` (rotation of the closed chevron; the default theme sets
  it for RTL).
- **Consumer provides:** `role="tree"` on the root, `role="treeitem"` on each
  row, `aria-level`, `aria-expanded` for button branches, one `aria-selected`
  among the selectable rows, and `role="group"` on each child list. The
  arrow-key model (Up, Down, Right and Left to open and close, Home and End,
  typeahead) and roving `tabindex` are JavaScript the consumer owns. Without
  it, rows are reachable with Tab and activate with Enter. Keep `aria-disabled`
  rows out of the selection logic.

### `ui-timeline`, `ui-timeline-item`, `ui-timeline-marker`, `ui-timeline-content`, `ui-timeline-time`, `ui-timeline-title`, `ui-timeline-body`

An ordered sequence of events, with a marker, a connector, a time, a title
and a body. It is a record of events, not progress: use `ui-steps` for a
process you are moving through.

```html
<ol class="ui-timeline ui-sm" aria-label="Order history">
  <li class="ui-timeline-item">
    <span class="ui-timeline-marker ui-success" aria-hidden="true"></span>
    <div class="ui-timeline-content">
      <time class="ui-timeline-time" datetime="2026-12-01">1 Dec 2026, 09:12</time>
      <p class="ui-timeline-title">Order placed</p>
      <p class="ui-timeline-body">Two items, paid by card.</p>
    </div>
  </li>
  <li class="ui-timeline-item">
    <span class="ui-timeline-marker ui-warning" aria-hidden="true"></span>
    <div class="ui-timeline-content">
      <time class="ui-timeline-time" datetime="2026-12-04">4 Dec 2026</time>
      <p class="ui-timeline-title">Address check needed</p>
    </div>
  </li>
</ol>
```

- **Parts:** `ui-timeline` is the `<ol>`; each `ui-timeline-item` is an `<li>`
  holding one `ui-timeline-marker` (a decorative `<span>`, `aria-hidden`) and
  one `ui-timeline-content` with the time, title and body parts.
- **Layout:** vertical by default. `data-orientation="horizontal"` on the
  `<ol>` lays the items out in a row with a horizontal connector.
  `data-layout="alternate"` puts odd items on the inline-start side and even
  items on the inline-end side, around a centred marker column (vertical only).
  Placement is logical, so RTL mirrors every layout with no second rule.
- **Intents:** all five on `ui-timeline-marker` set the marker colour. Unset
  is neutral. Put the intent on the marker, not the item.
- **Sizes:** `ui-sm` and `ui-lg` on `ui-timeline` set the marker size, the gap
  between items and the base type.
- **Connectors:** each item's `::before` draws the line from under its marker
  to the next item; the last item draws none. The marker is the only extra
  element needed.
- **Rendering:** the time is tabular and muted; the title is semibold; the body
  is muted. Colours are never the only cue for an event: write the meaning in
  the title or body.
- **Hooks:** `--ui-timeline-marker-size`, `--ui-timeline-gap` and
  `--ui-timeline-fs` (sizes set them), `--ui-timeline-line` (connector colour),
  `--ui-timeline-muted` (time and body colour), and `--ui-timeline-marker-bg`
  (overrides the intent colour on the marker).
- **Consumer provides:** the `<ol>` and its order, real `<time datetime>`
  values, and a title per item. A decorative marker is `aria-hidden`; if the
  marker carries meaning, say it in the text. Loading more items, filtering and
  live updates are the consumer's.

### `ui-dropzone`, `ui-dropzone-icon`, `ui-dropzone-title`, `ui-dropzone-hint`, `ui-dropzone-input`, `ui-dropzone-file`

A file-drop area: a dashed region with an icon, a title and a hint. A native
file input fills the region, so it is focusable and opens the picker on click
or Enter with no JavaScript. It is not the same as `ui-file`, which is a
plain file input with a styled button and no drop region.

```html
<div class="ui-dropzone ui-primary">
  <span class="ui-dropzone-icon" aria-hidden="true"><!-- icon svg --></span>
  <p class="ui-dropzone-title" id="drop-title">Drop files here or choose files</p>
  <p class="ui-dropzone-hint" id="drop-hint">PNG or JPEG, up to 2 MB each</p>
  <input class="ui-dropzone-input" type="file" multiple aria-labelledby="drop-title" aria-describedby="drop-hint">
</div>
<ul>
  <li class="ui-dropzone-file"><span>logo.png</span><button type="button" class="ui-button ui-ghost ui-sm">Remove</button></li>
</ul>
```

- **Parts:** `ui-dropzone` is the region; `ui-dropzone-icon` is an optional
  icon slot (decorative, `aria-hidden`); `ui-dropzone-title` and
  `ui-dropzone-hint` are the text; `ui-dropzone-input` is the
  `<input type="file">` that covers the region; `ui-dropzone-file` is one row
  in the list of chosen files, placed after the region.
- **Intents:** all five set the dashed border and the drag-over tint.
  Unset is neutral.
- **Styles:** `ui-soft` fills the region with a tint of the intent; `ui-ghost`
  draws a thinner boundary and no fill. There is no `ui-outline`: the dashed
  border already is the outline.
- **Sizes:** `ui-sm` and `ui-lg` change the padding, the minimum height and the
  type.
- **States:** `ui-active`, or `data-dragging` on the region, shows the
  drag-over state. The consumer sets it from `dragenter` and `dragleave` (and
  clears it on `drop`). `ui-disabled` (or the input's `disabled`) dims the
  region and blocks input.
- **Invalid:** `aria-invalid="true"` on `ui-dropzone-input` switches the
  boundary to the danger colour. Put the error text in a `ui-field-error`
  connected with `aria-describedby`.
- **Rendering:** the input covers the whole region, so clicks and drops land
  on it and its focus ring is drawn around the region. Its native button and
  filename text are hidden. Title and hint sit underneath.
- **Hooks:** `--ui-dropzone-border`, `--ui-dropzone-bg`, `--ui-dropzone-pad`
  and `--ui-dropzone-min-h` (sizes set the last two), `--ui-dropzone-gap`,
  `--ui-dropzone-radius`, `--ui-dropzone-drag-bg`, `--ui-dropzone-drag-border`
  and `--ui-dropzone-invalid`.
- **Consumer provides:** the drag-and-drop handling that sets `data-dragging`
  (the browser accepts a drop on the input without script, but the highlight
  needs it), the file list and its removal, size and type checks (the `accept`
  attribute is a hint, not validation), upload progress and an accessible name
  through `aria-labelledby` or a label. Announce added files with a live region
  if the list changes.

### `ui-chart-legend`, `ui-chart-swatch`, `ui-chart-tooltip`

The pieces around a chart the consumer draws — the plot itself (SVG,
canvas or a charting library) is not a component; its series colours are
tokens: `--ui-chart-1` … `--ui-chart-8`, plus `--ui-chart-muted` for a
de-emphasised series and `--ui-chart-grid` for hairline rules. Every
adapter carries its own palette and each mark colour is at least 3:1
against the surface in both modes.

`ui-chart-legend` is a wrapping row of series labels. It assigns
`--ui-chart-c` to its children in document order, cycling 1–8, so a
`ui-chart-swatch` inside each item shows the matching series colour
without extra markup; pin `--ui-chart-c` on an item to pick a different
series. `ui-chart-swatch` is the colour key — a small square, a circle
with `data-shape="circle"`. `ui-chart-tooltip` is the floating
data-point surface, styled like a small popover.

```html
<div class="ui-chart-legend">
  <span><i class="ui-chart-swatch"></i> This week</span>
  <span style="--ui-chart-c:var(--ui-chart-muted)"><i class="ui-chart-swatch"></i> Last week</span>
  <span style="--ui-chart-c:var(--ui-chart-3)"><i class="ui-chart-swatch" data-shape="circle"></i> Target</span>
</div>

<div class="ui-chart-tooltip" style="position:static">38 signups — Wed</div>
```

- **Series colours:** read `var(--ui-chart-1)` … `var(--ui-chart-8)` for
  marks, `var(--ui-chart-muted)` for de-emphasised data and
  `var(--ui-chart-grid)` for grid lines. The tokens adapt to light and
  dark; see `docs/recipes/charts.md` for pulling them into a charting
  library.
- **Hooks:** `--ui-chart-c` (the swatch colour, auto-assigned per legend
  item), `--ui-chart-legend-gap`, `--ui-chart-legend-fs`,
  `--ui-chart-swatch-size`, `--ui-chart-swatch-radius`,
  `--ui-chart-tooltip-bg`, `--ui-chart-tooltip-fg`,
  `--ui-chart-tooltip-pad`, `--ui-chart-tooltip-min-w` and
  `--ui-chart-tooltip-max-w`.
- **Consumer provides:** the chart itself, an accessible description of
  it (`role="img"` with a `<title>` on inline SVG, or a text alternative
  nearby — the legend lists series names but is not a data table), and
  the tooltip's position and show/hide (`[hidden]` hides it; it is not
  anchored automatically). A legend item that should not follow the
  1–8 cycle sets `--ui-chart-c` itself.

### `ui-table-sort`, `ui-drag-handle`, `ui-drop-indicator`

State hooks and drag parts for `ui-table`. `ui-table-sort` marks a
sortable header cell: it shows a faint up/down hint, an `aria-sort` value
of `ascending` or `descending` picks one caret, and the cell gets a hover
wash and pointer cursor. `data-sticky="column"` on `ui-table` pins the
first column while `ui-table-wrap` scrolls sideways (the header stays
sticky on top as before). A selected row (`ui-active` or
`aria-selected`) now also takes an inline-start bar so the state is not
colour alone. `data-dragging` on a `<tr>` draws the "lifted" frame above
and below the row, `ui-drag-handle` is the grip-dots control, and
`ui-drop-indicator` is the 2px insertion rule where the row will land —
on a `<tr>` it collapses the cells to the rule.

```html
<div class="ui-table-wrap" role="region" aria-label="Sprint board" tabindex="0">
  <table class="ui-table" data-sticky="column">
    <thead>
      <tr><th scope="col" class="ui-table-sort" aria-sort="ascending">Task</th>
          <th scope="col" class="ui-table-sort" aria-sort="none">Owner</th>
          <th scope="col" class="ui-table-sort" aria-sort="descending">Points</th></tr>
    </thead>
    <tbody>
      <tr><td>Auth tokens</td><td>Rin</td><td>5</td></tr>
      <tr aria-selected="true"><td>Batch import</td><td>Ayo</td><td>8</td></tr>
      <tr class="ui-drop-indicator"><td colspan="3"></td></tr>
      <tr data-dragging>
        <td><button type="button" class="ui-drag-handle" aria-label="Reorder row"></button></td>
        <td>Cache warmup</td><td>Mei</td>
      </tr>
    </tbody>
  </table>
</div>
```

- **Attributes:** `data-sticky="column"` on the table, `data-dragging`
  and `aria-selected`/`ui-active` on rows.
- **States:** a dragged row keeps an intent rule above and below; the
  drop indicator takes the intent text colour.
- **Consumer provides:** the sort click handling and `aria-sort` value,
  the drag-and-drop logic that moves rows and sets `data-dragging` and
  the indicator position, plus the handle's `aria-label`.

### `ui-editor`, `ui-editor-toolbar`, `ui-editor-button`, `ui-editor-separator`, `ui-editor-content`

The frame, toolbar, command buttons and editable region of a rich-text
editor. Uniskin styles the parts and never ships editor logic: the consumer
supplies the editable element (a `contenteditable` region or any editor
library's root), the commands and the selection handling.

```html
<div class="ui-editor">
  <div class="ui-editor-toolbar" role="toolbar" aria-label="Formatting">
    <button type="button" class="ui-editor-button" aria-pressed="true" aria-label="Bold">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 4h8a4 4 0 0 1 0 8H6zM6 12h9a4 4 0 0 1 0 8H6z"/></svg>
    </button>
    <button type="button" class="ui-editor-button" aria-pressed="false" aria-label="Italic">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 4h-9M14 20H5M15 4 9 20"/></svg>
    </button>
    <div class="ui-editor-separator" role="separator" aria-orientation="vertical"></div>
    <button type="button" class="ui-editor-button" aria-label="Undo" disabled>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>
    </button>
  </div>
  <div class="ui-editor-content" contenteditable="true" role="textbox" aria-multiline="true"
       aria-label="Article body" data-placeholder="Start writing…"></div>
</div>
```

- **Classes:** `ui-editor` on the frame; `ui-editor-toolbar` on the toolbar;
  `ui-editor-button` on each command; `ui-editor-separator` between groups;
  `ui-editor-content` on the editable region.
- **Intents:** on `ui-editor` only. The intent colours the frame's focused
  border and its halo. The editable region's focus ring always uses the skin's
  ring colour, so it clears 3:1 whichever intent the frame takes.
- **Styles:** none. **Sizes:** none on the frame; `ui-editor-button` takes
  `ui-sm` and `ui-lg`.
- **State:** `ui-editor` takes `ui-disabled`, which dims it and blocks pointer
  input. The invalid and read-only markers go on the editable region
  (`ui-editor-content`, with `role="textbox"`): `aria-invalid="true"` gives
  the frame the danger boundary, as `ui-field` does for a text input, and
  `aria-readonly="true"` gives it a muted surface.
- **Toolbar:** `ui-editor-toolbar` wraps onto a second row on narrow
  screens. Its buttons never shrink below their size.
- **Button:** `ui-editor-button` is a toggle-like command. `aria-pressed="true"`
  (or `ui-active` from script) takes the soft intent tint and an inset bottom
  edge, so the pressed state is not colour alone. It is icon-only: give every
  button an `aria-label` and an `aria-hidden` icon, not visible glyph text.
  Commands that are not toggles (undo, redo) simply omit `aria-pressed`.
- **Content:** `ui-editor-content` has a minimum and optional maximum height
  and scrolls past the maximum. The placeholder is `attr(data-placeholder)`,
  shown while the region is `:empty`; editors that keep a line break inside
  an empty region set the `is-empty` class instead.
- **Hooks:** `--ui-editor-min-h` (default `8rem`) and `--ui-editor-max-h` on
  `ui-editor-content`; `--ui-editor-pad-y` and `--ui-editor-pad-x` for its
  padding; `--ui-editor-caret` (caret colour) and `--ui-editor-selection`
  (selection background); `--ui-editor-toolbar-bg` and
  `--ui-editor-toolbar-border` on `ui-editor-toolbar`.
- **Consumer provides:** the editable element and its `role="textbox"`
  with a name, the `aria-pressed` toggling for the marks, the commands, the
  keyboard shortcuts (Uniskin does not handle keys), and the `is-empty`
  class when the editor uses one. Keep the toolbar's accessible name
  (`aria-label`) and the separator's `aria-orientation` in step with the
  layout.

### `ui-prose`

Typography for rich content: the output of an editor, or an article body.
Headings h1 to h6, paragraphs, nested lists, task lists, block quotes,
inline and block code, rules, links, tables, images and figures all take
the skin's tokens, so dark mode follows the skin without a variant.

```html
<article class="ui-prose">
  <h2>Release notes</h2>
  <p>Read the <a href="#changes">full changelog</a> before upgrading.</p>
  <ul>
    <li>Faster rendering</li>
    <li>Nested lists
      <ul><li>Second level</li></ul>
    </li>
  </ul>
  <ul>
    <li><input type="checkbox" checked disabled> Migrate the config</li>
    <li><input type="checkbox" disabled> Update the theme</li>
  </ul>
  <blockquote><p>Measure first, then optimise.</p></blockquote>
  <pre><code>npm install uniskin</code></pre>
</article>
```

- **Classes:** `ui-prose` on the container.
- **Intents:** all seven. They set the colour of links (`--ui-prose-link`).
  Unset is the primary link colour.
- **Sizes:** `ui-sm` and `ui-lg` set the base text size; headings scale from
  it in `em`.
- **Measure:** `--ui-prose-w` caps the line length (default `75ch`).
- **Hooks:** `--ui-prose-w`, `--ui-prose-link` (link colour; intents set it)
  and `--ui-prose-quote-border` (block quote rule, default `--ui-border`).
  Inline and block code read `--ui-font-mono`, falling back to the system
  monospace stack.
- **Task lists:** a list whose items start with a checkbox loses its bullets
  and aligns the box with the first line; the consumer keeps the checkbox
  state.
- **Consumer provides:** the markup. Prose does not style anything outside
  the container, and it has no state modifiers.

### `ui-time-picker`, `ui-time-picker-column`, `ui-time-picker-option`

A scrollable spinner for picking a time of day: one column per field (hour,
minute, and a period for 12-hour time), each a list of rows that snaps to the
middle. Uniskin draws the columns, the rows and the selected and disabled rows;
the consumer supplies the values, the scrolling and the keyboard. It works on
its own and inside a `ui-popover`.

```html
<div class="ui-time-picker" role="group" aria-label="Time, 12-hour">
  <div class="ui-time-picker-column" role="listbox" tabindex="0" aria-label="Hour" aria-activedescendant="tp-h-3">
    <div class="ui-time-picker-option" role="option" id="tp-h-2" aria-selected="false">2</div>
    <div class="ui-time-picker-option" role="option" id="tp-h-3" aria-selected="true">3</div>
    <div class="ui-time-picker-option" role="option" id="tp-h-4" aria-selected="false" aria-disabled="true">4</div>
  </div>
  <div class="ui-time-picker-column" role="listbox" tabindex="0" aria-label="Minute">
    <div class="ui-time-picker-option" role="option" id="tp-m-00" aria-selected="true">00</div>
    <div class="ui-time-picker-option" role="option" id="tp-m-15" aria-selected="false">15</div>
  </div>
  <div class="ui-time-picker-column" role="listbox" tabindex="0" aria-label="AM or PM">
    <div class="ui-time-picker-option" role="option" id="tp-p-am" aria-selected="false">AM</div>
    <div class="ui-time-picker-option" role="option" id="tp-p-pm" aria-selected="true">PM</div>
  </div>
</div>
```

- **Parts:** `ui-time-picker` is the root, a `role="group"` with a label. Each
  `ui-time-picker-column` is a `role="listbox"` that scrolls, and each
  `ui-time-picker-option` is a `role="option"` row.
- **Sizes:** `ui-sm` and `ui-lg` on the root set the row height, the column width
  and the type. Parts have no size classes.
- **Selected and disabled:** `aria-selected="true"` (or `ui-active`) marks the
  chosen row, and `aria-disabled="true"` (or `ui-disabled`) dims and strikes
  through a row that cannot be picked. Both are attributes, so they are announced
  as well as drawn.
- **Snapping:** each column snaps a row to its centre (`scroll-snap-type: y
  mandatory`). Rows have a fixed height, so the first and last rows can reach the
  centre band.
- **Keyboard (consumer):** each column is one tab stop (`tabindex="0"`), and
  `aria-activedescendant` names the highlighted row. Arrow Up and Down move the
  highlight and skip disabled rows, Home and End go to the first and last enabled
  row, Page Up and Page Down move by ten, Enter or Space selects, and Escape closes
  a popover. Update `aria-activedescendant` and scroll the new row into view as the
  highlight moves.
- **Rendering:** inside a `ui-popover` the root drops its own surface and border,
  so the popover draws the frame once.
- **Hooks:** `--ui-time-picker-opt` (row height), `--ui-time-picker-h` (visible
  height), `--ui-time-picker-col-w` (column width), `--ui-time-picker-fs` (type
  size) and `--ui-time-picker-radius` (row and column corners). Sizes set the
  first four.
- **Consumer provides:** the values and their order, the 12-hour to 24-hour
  conversion (the period is just another column), the column labels, the selection
  state, the scroll-to-selection on open, and the keyboard handling above. The
  picker draws the spinner; it does not read or write a time.

### `ui-calendar-select`

A compact `<select>` for jumping to a month or a year from the calendar header.
It is styled to match the calendar and sized by it, so it sits in the header
beside the navigation buttons.

```html
<div class="ui-calendar-header">
  <button type="button" class="ui-calendar-nav" aria-label="Previous month"></button>
  <select class="ui-calendar-select" aria-label="Month">
    <option>November</option>
    <option selected>December</option>
  </select>
  <select class="ui-calendar-select" aria-label="Year">
    <option>2025</option>
    <option selected>2026</option>
  </select>
  <button type="button" class="ui-calendar-nav" data-direction="next" aria-label="Next month"></button>
</div>
```

- **Use:** place one or two selects in `ui-calendar-header` in place of the title.
  Give each a label, because the native list is announced by it.
- **Look:** a bordered, bold control in the calendar's type size and radius. It
  takes the same focus ring and disabled look as the navigation buttons.
- **Consumer provides:** the month and year lists, the change handler, and
  re-rendering the grid when the selection changes.

### `ui-calendar-footer`

A row under the grid for the actions a date picker usually offers: Today, Clear
and Done. A top rule separates it from the days.

```html
<div class="ui-calendar-footer">
  <button type="button" class="ui-button ui-ghost ui-sm">Today</button>
  <button type="button" class="ui-button ui-ghost ui-sm">Clear</button>
  <button type="button" class="ui-button ui-primary ui-sm">Done</button>
</div>
```

- **Parts:** none. The actions are ordinary `ui-button`s; give the one that
  commits `ui-primary`.
- **Rendering:** items are spread across the row, the rule uses `--ui-border`,
  and the text follows the calendar size.
- **Consumer provides:** what each action does.

## Headless / Radix usage

Every component works without JavaScript on native elements, and the
vocabulary doubles as the skin for headless libraries (Radix UI, Ark UI,
Floating UI). Map the library's parts onto uniskin's parts and let the
library own the behaviour; the `data-state`, `data-highlighted`,
`data-disabled` and `aria-*` attributes it emits are already styled.

| Headless part | uniskin class(es) |
|---|---|
| Radix `Dialog.Overlay`, `AlertDialog.Overlay` | `ui-modal ui-active` |
| Radix `Dialog.Content`, `AlertDialog.Content` | `ui-modal-box` |
| Radix `DropdownMenu.Content`, `ContextMenu.Content`, `Menubar.Content`, `Select.Content` | `ui-menu` |
| Radix `DropdownMenu.Item`, `CheckboxItem`, `RadioItem` | `ui-menu-item` (`--ui-menu-item-check: none` when `ItemIndicator` renders the check) |
| Radix `Accordion.Root` | `ui-accordion` |
| Radix `Accordion.Item` | `ui-accordion-item` (`data-state="open"` bridges `[open]`) |
| Radix `Accordion.Trigger`, `Collapsible.Trigger` | `ui-accordion-trigger`, `ui-collapsible-trigger` |
| Radix `Accordion.Content`, `Collapsible.Content` | `ui-accordion-panel`, `ui-collapsible-panel` |
| Radix `Collapsible.Root` | `ui-collapsible` |
| Radix `Progress.Root` | `ui-progressbar` |
| Radix `Progress.Indicator` | `ui-progressbar-indicator` (set `--ui-progress-value`) |
| Radix `Tooltip.Content`, `Popover.Content` | `ui-tooltip-surface`, `ui-popover-surface` |
| Radix `NavigationMenu.Root` | `ui-navigation-menu` |
| Radix `NavigationMenu.List` / `.Item` | `ui-navigation-list` / `ui-navigation-item` |
| Radix `NavigationMenu.Trigger` | `ui-navigation-trigger` |
| Radix `NavigationMenu.Link` | `ui-navigation-link` |
| Radix `NavigationMenu.Content` / `.Viewport` / `.Indicator` | `ui-navigation-content` / `ui-navigation-viewport` / `ui-navigation-indicator` |
| Radix `Tabs.List` / `Tabs.Trigger` | `ui-tabs` / `ui-tab` (`data-state="active"` styles the active tab) |
| Radix `Toggle`, `ToggleGroup.Item` | `ui-toggle` (`data-state="on"` presses it) |

Rules of thumb:

- **Positioned overlays** (dialogs, sheets): `ui-modal` +
  `ui-modal-box`, with `ui-active` on the overlay while open — the same
  recipe a `<dialog>` uses natively. A headless `Sheet` is a
  `ui-modal` with `data-placement` (`start`, `end`, `top`, `bottom`).
- **Menus and list panels** (`ui-menu` parts) style themselves when
  portaled — the `ui-dropdown` wrapper's open mechanism is optional.
- **Disclosure components** bridge `[open]`/`aria-expanded` and
  `data-state="open"` automatically — use the same classes on the
  library's elements as on `<details>`/`<summary>`.
- **Anchored surfaces** (tooltips, popovers) come in two halves: the
  full class positions itself, the `*-surface` part is skin only. Pick
  the surface when the library positions the element.
- **Specificity:** every `ui-*` rule lives in a `uniskin` sublayer
  inside `@layer utilities`, so any Tailwind utility at the call site
  overrides it (`cn("ui-badge ui-soft", "bg-green-300")` wins). Adapter
  `base` overrides keep working the same way.

Already headless-shaped, no bridge needed: `ui-steps`/`ui-step` read
`data-state="completed"` and `aria-current="step"` (with
`data-orientation="vertical"`), `ui-breadcrumb` reads `aria-current="page"`,
`ui-tree` reads `aria-expanded`/`data-state`, and `ui-tabs`/`ui-tab` read
`data-state="active"`. The exception is `ui-slider`, which styles a native
`<input type="range">` only — a composite slider (Radix `Slider` Root /
Track / Range / Thumb parts) is not covered by the vocabulary yet; use the
native input or a custom skin for that component.

## Coverage matrix

Supported modifiers in the built-in default skin (adapters may cover
fewer — anything omitted falls back to the default):

| Component        | Intents | Styles | Sizes | States |
|------------------|:-------:|:------:|:-----:|:------:|
| `ui-button`      | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-button-group` | — | — | — | — |
| `ui-toggle`      | ✓ | — | ✓ | disabled active |
| `ui-toggle-group` | — | — | — | — |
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
| `ui-table-sort`  | — | — | — | — |
| `ui-drag-handle` | — | — | — | — |
| `ui-drop-indicator` | ✓ | — | — | — |
| `ui-accordion`   | ✓ | outline ghost soft | ✓ | — |
| `ui-accordion-item` | — | — | — | — |
| `ui-accordion-trigger` | — | — | — | — |
| `ui-accordion-panel` | — | — | — | — |
| `ui-progress`    | ✓ | outline ghost | ✓ | — |
| `ui-progressbar` | ✓ | outline ghost | ✓ | — |
| `ui-progressbar-indicator` | — | — | — | — |
| `ui-tooltip`     | ✓ | outline soft | ✓ | active |
| `ui-tooltip-anchor` | — | — | — | — |
| `ui-tooltip-surface` | ✓ | outline soft | ✓ | — |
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
| `ui-navigation-menu` | — | — | ✓ | — |
| `ui-navigation-list` | — | — | — | — |
| `ui-navigation-item` | — | — | — | — |
| `ui-navigation-trigger` | — | — | — | disabled active |
| `ui-navigation-link` | — | — | — | disabled active |
| `ui-navigation-content` | — | — | — | — |
| `ui-navigation-viewport` | — | — | — | — |
| `ui-navigation-indicator` | — | — | — | — |
| `ui-scroll-area` | — | — | — | — |
| `ui-aspect-ratio` | — | — | — | — |
| `ui-carousel`    | — | — | — | — |
| `ui-carousel-track` | — | — | — | — |
| `ui-carousel-slide` | — | — | — | — |
| `ui-carousel-prev` | — | — | — | disabled |
| `ui-carousel-next` | — | — | — | disabled |
| `ui-carousel-dots` | — | — | — | — |
| `ui-carousel-dot` | — | — | — | active |
| `ui-menubar`     | ✓ | ghost soft | ✓ | — |
| `ui-menubar-trigger` | — | — | — | disabled active |
| `ui-avatar`      | ✓ | outline soft | ✓ | — |
| `ui-skeleton`    | — | — | ✓ | — |
| `ui-skeleton-text` | — | — | ✓ | — |
| `ui-skeleton-circle` | — | — | ✓ | — |
| `ui-spinner`     | ✓ | — | ✓ | — |
| `ui-popover`     | — | — | ✓ | — |
| `ui-popover-surface` | — | — | ✓ | — |
| `ui-kbd`         | — | — | ✓ | — |
| `ui-separator`   | — | — | — | — |
| `ui-breadcrumb`  | — | — | ✓ | — |
| `ui-pagination`  | ✓ | — | ✓ | — |
| `ui-pagination-item` | — | — | — | disabled active |
| `ui-slider`      | ✓ | — | ✓ | disabled |
| `ui-command`     | — | — | ✓ | — |
| `ui-command-input` | — | — | — | — |
| `ui-command-list` | — | — | — | — |
| `ui-command-group` | — | — | — | — |
| `ui-command-heading` | — | — | — | — |
| `ui-command-item` | ✓ | — | — | disabled active |
| `ui-command-shortcut` | — | — | — | — |
| `ui-command-empty` | — | — | — | — |
| `ui-collapsible` | ✓ | — | ✓ | — |
| `ui-collapsible-trigger` | — | — | — | — |
| `ui-collapsible-panel` | — | — | — | — |
| `ui-hover-card` | — | — | — | — |
| `ui-hover-card-content` | — | — | ✓ | active |
| `ui-calendar`       | ✓ | — | ✓ | — |
| `ui-calendar-header` | — | — | — | — |
| `ui-calendar-title` | — | — | — | — |
| `ui-calendar-nav`   | — | — | — | — |
| `ui-calendar-grid`  | — | — | — | — |
| `ui-calendar-day`   | — | — | — | — |
| `ui-rating`         | ✓ | — | ✓ | disabled |
| `ui-rating-star`    | — | — | — | — |
| `ui-tree`           | — | — | ✓ | — |
| `ui-tree-group`     | — | — | — | — |
| `ui-tree-item`      | ✓ | — | — | disabled active |
| `ui-timeline`       | — | — | ✓ | — |
| `ui-timeline-item`  | — | — | — | — |
| `ui-timeline-marker` | ✓ | — | — | — |
| `ui-timeline-content` | — | — | — | — |
| `ui-timeline-time`  | — | — | — | — |
| `ui-timeline-title` | — | — | — | — |
| `ui-timeline-body`  | — | — | — | — |
| `ui-dropzone`       | ✓ | ghost soft | ✓ | disabled active |
| `ui-dropzone-icon`  | — | — | — | — |
| `ui-dropzone-title` | — | — | — | — |
| `ui-dropzone-hint`  | — | — | — | — |
| `ui-dropzone-input` | — | — | — | — |
| `ui-dropzone-file`  | — | — | — | — |
| `ui-resizable`      | — | outline | ✓ | — |
| `ui-resizable-panel` | — | — | — | — |
| `ui-resizable-handle` | — | — | — | — |
| `ui-chart-legend`   | — | — | — | — |
| `ui-chart-swatch`   | — | — | — | — |
| `ui-chart-tooltip`  | — | — | — | — |
| `ui-editor`      | ✓ | — | — | disabled |
| `ui-editor-toolbar` | — | — | — | — |
| `ui-editor-button` | ✓ | — | ✓ | disabled active |
| `ui-editor-separator` | — | — | — | — |
| `ui-editor-content` | — | — | — | — |
| `ui-prose`       | ✓ | — | ✓ | — |
| `ui-time-picker`    | — | — | ✓ | — |
| `ui-time-picker-column` | — | — | — | — |
| `ui-time-picker-option` | — | — | — | disabled active |
| `ui-calendar-select` | — | — | — | — |
| `ui-calendar-footer` | — | — | — | — |
| `ui-tag`         | ✓ | outline soft | ✓ | disabled active |
| `ui-tag-remove`  | — | — | — | — |
| `ui-combobox`    | ✓ | outline ghost soft | ✓ | disabled loading active |
| `ui-combobox-input` | — | — | — | — |
| `ui-combobox-trigger` | — | — | — | — |
| `ui-combobox-clear` | — | — | — | — |
| `ui-combobox-list` | — | — | — | — |
| `ui-combobox-option` | ✓ | — | — | disabled |
| `ui-combobox-group` | — | — | — | — |
| `ui-combobox-heading` | — | — | — | — |
| `ui-combobox-empty` | — | — | — | — |
| `ui-input-otp`   | ✓ | — | ✓ | disabled |
| `ui-input-otp-slot` | — | — | — | — |
| `ui-input-otp-separator` | — | — | — | — |
| `ui-sidebar`    | ✓ | ghost soft | ✓ | — |
| `ui-sidebar-inset` | — | — | — | — |
| `ui-sidebar-header` | — | — | — | — |
| `ui-sidebar-footer` | — | — | — | — |
| `ui-sidebar-group` | — | — | — | — |
| `ui-sidebar-label` | — | — | — | — |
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

## Components (continued)

### `ui-resizable`, `ui-resizable-panel`, `ui-resizable-handle`

A split view: `ui-resizable` lays panels on the inline axis by default, or
on the block axis with `data-orientation="vertical"`. Each panel takes the
space you give it (`--ui-resizable-size` on the panel, usually a flex basis),
and the handle sits between them. Uniskin paints a 1px line inside a hit area
of at least 24px; it does not resize anything for you.

```html
<div class="ui-resizable ui-outline ui-sm" data-orientation="horizontal"
     style="--ui-resizable-min: 6rem; --ui-resizable-max: 24rem">
  <div class="ui-resizable-panel" id="details" style="--ui-resizable-size: 38%">
    Details
  </div>
  <div class="ui-resizable-handle" role="separator" aria-orientation="vertical"
       aria-label="Resize details" aria-controls="details" aria-valuemin="20"
       aria-valuemax="80" aria-valuenow="38" tabindex="0" data-grip></div>
  <div class="ui-resizable-panel" style="--ui-resizable-size: 62%">
    Preview
  </div>
</div>
```

- **Styles:** none for plain panels; `ui-outline` adds a border and subtle
  shadow to each panel.
- **Sizes:** `ui-sm` and `ui-lg` change the handle's hit thickness; the line
  stays 1px. Both sizes keep the hit area at least 24px.
- **States:** no modifier classes. Hover, `:focus-visible` and `data-dragging`
  are styled on the handle through CSS.
- **Hooks:** `--ui-resizable-min` and `--ui-resizable-max` bound each panel on
  the active axis; `--ui-resizable-size` sets a panel's initial share;
  `--ui-resizable-hit` sets the handle thickness; `--ui-resizable-line` sets
  the line thickness; `--ui-resizable-line-color`,
  `--ui-resizable-active-color`, `--ui-resizable-grip` and
  `--ui-resizable-drag-bg` set the colours; `--ui-resizable-gap`,
  `--ui-resizable-border`, `--ui-resizable-radius`, `--ui-resizable-pad` and
  `--ui-resizable-panel-bg` set the surrounding surface.
- **Consumer provides:** a `role="separator"` handle with `aria-orientation`,
  `aria-label`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and
  `tabindex="0"`; arrow-key, Home/End, pointer and touch resizing that keeps
  those values truthful; `data-grip` when the grip dots are wanted and
  `data-dragging` while a drag is active. On a horizontal split the separator
  is vertical (`col-resize`); on a vertical split it is horizontal
  (`row-resize`). Layout uses logical properties, so `dir="rtl"` mirrors the
  panels without changing the markup order. Nest another `ui-resizable` in a
  panel for a second split axis.

### Recipe: a date field

A date field is a composition, not a new class: a `ui-field` wraps a
`ui-input-group` that joins a `ui-input` to a ghost `ui-button`, and the
button opens a `ui-popover` holding a `ui-calendar` (and, for a date-time
field, a `ui-time-picker` beside it). Inside the popover the calendar and
the picker drop their own frame — padding, border and radius — so the panel
reads as one surface.

```html
<div class="ui-field">
  <label class="ui-field-label" for="due-date">Due date</label>
  <div class="ui-input-group">
    <input class="ui-input" id="due-date" type="text" inputmode="numeric"
           autocomplete="off" placeholder="YYYY-MM-DD" value="2026-12-15">
    <button type="button" class="ui-button ui-ghost" popovertarget="due-date-pop"
            aria-label="Choose a date">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
           stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
      </svg>
    </button>
  </div>
  <div class="ui-popover" id="due-date-pop" popover="auto" aria-label="Choose a date">
    <div class="ui-calendar ui-sm" role="group" aria-labelledby="due-date-title">
      <!-- header + ui-calendar-grid -->
    </div>
  </div>
</div>
```

- **Date:** one `ui-input`, one button, one popover with a `ui-calendar`.
- **Range:** two `ui-input` children in the same group (label them "Start
  date" / "End date"), one button; the calendar marks `data-range` spans.
- **Date and time:** wrap the calendar and a `ui-time-picker` in a flex row
  inside the popover and widen it with `--ui-popover-max-w` (the default
  `20rem` is made for a single panel).
- **Trigger:** a `ui-button ui-ghost` keeps the input-group join; give it an
  inline SVG icon and an `aria-label`, never a bare glyph.
- **Consumer provides:** the open/close handling (native `popover` covers
  it), typing validation, writing picked values back to the inputs, the
  `aria-label`s, and `popovertarget` pointing at the popover.

## Components (continued)

### `ui-tag`, `ui-tag-remove`

A removable chip for a selected value, an active filter or a label. The
chip is a `<span>`; the remove control is a real `<button>` inside it, so it
is reachable by keyboard and announced as a button. Tags are not focusable
themselves.

```html
<span class="ui-tag ui-primary">
  Design
  <button type="button" class="ui-tag-remove" aria-label="Remove Design">
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8"/></svg>
  </button>
</span>
```

- **Parts:** `ui-tag-remove` on a `<button type="button">` inside the chip.
  The cross is an inline SVG you supply (`aria-hidden="true"`); the library
  ships no images.
- **Intents:** all seven. The chip is filled with the intent colour by
  default; the text colour follows the intent.
- **Styles:** `outline` (transparent, intent border and text) and `soft`
  (tinted fill). Unset is the filled chip.
- **Sizes:** `ui-sm`, `ui-lg`.
- **States:** `ui-disabled` or `aria-disabled="true"` fades the chip and
  stops pointer input (the remove button included). `ui-active` draws a
  ring around a tag that is highlighted or selected, set from script. The
  ring is a shape, so colour is not the only cue.
- **Hooks:** `--ui-tag-radius` (corner radius).
- **Consumer provides:** the accessible name of the remove button, which
  must name the value (`aria-label="Remove Design"`), the removal itself
  (take the chip out of the DOM and move focus to a neighbour or the input),
  and the disabled attribute on the remove button when the chip cannot be
  removed.


### `ui-combobox`, `ui-combobox-input`, `ui-combobox-trigger`, `ui-combobox-clear`, `ui-combobox-list`, `ui-combobox-option`, `ui-combobox-group`, `ui-combobox-heading`, `ui-combobox-empty`

A searchable select: a text field that filters a popup of options. It is
the field, so it takes the look and states of `ui-select`, and the popup
takes the look of `ui-command`. Multi-select puts `ui-tag` chips inside the
field, before the input, and they wrap with it.

Uniskin ships no script. The consumer filters the options, moves the
highlight, opens and closes the popup and writes the selected values. Use
the markup below as the shape to fill in.

```html
<div class="ui-field">
  <label class="ui-field-label" id="city-label" for="city">City</label>
  <div class="ui-combobox">
    <input class="ui-combobox-input" id="city" type="text" role="combobox"
           aria-labelledby="city-label" aria-expanded="false" aria-controls="city-list"
           aria-autocomplete="list" autocomplete="off">
    <button type="button" class="ui-combobox-clear" aria-label="Clear city" hidden>
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8"/></svg>
    </button>
    <button type="button" class="ui-combobox-trigger" aria-label="Show cities" aria-expanded="false"
            aria-controls="city-list">
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 6l4 4 4-4"/></svg>
    </button>
    <div class="ui-combobox-list" tabindex="0">
      <div role="listbox" id="city-list" aria-labelledby="city-label">
        <div class="ui-combobox-group" role="group" aria-labelledby="city-eu">
          <div class="ui-combobox-heading" id="city-eu">Europe</div>
          <div class="ui-combobox-option" role="option" id="city-1" aria-selected="false">Lisbon</div>
          <div class="ui-combobox-option" role="option" id="city-2" aria-selected="true">
            Porto
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8.5l3 3 7-7"/></svg>
          </div>
        </div>
      </div>
      <p class="ui-combobox-empty" hidden>No city matches.</p>    </div>
  </div>
</div>
```

- **Date:** one `ui-input`, one button, one popover with a `ui-calendar`.
- **Range:** two `ui-input` children in the same group (label them "Start
  date" / "End date"), one button; the calendar marks `data-range` spans.
- **Date and time:** wrap the calendar and a `ui-time-picker` in a flex row
  inside the popover and widen it with `--ui-popover-max-w` (the default
  `20rem` is made for a single panel).
- **Trigger:** a `ui-button ui-ghost` keeps the input-group join; give it an
  inline SVG icon and an `aria-label`, never a bare glyph.
- **Consumer provides:** the open/close handling (native `popover` covers
  it), typing validation, writing picked values back to the inputs, the
  `aria-label`s, and `popovertarget` pointing at the popover.- **Parts:** `ui-combobox-input` is the text field (`role="combobox"`).
  `ui-combobox-trigger` is the chevron button and `ui-combobox-clear` the
  clear button; both sit at the inline end, after the input. The clear button
  is shown with the `hidden` attribute when there is no value.
  `ui-combobox-list` is the popup, placed under the field and scrolled
  inside `--ui-combobox-max-h`. Inside it sits the listbox (`role="listbox"`),
  which holds the items. `ui-combobox-option` is an item (`role="option"`),
  `ui-combobox-group` a labelled set of items with a `ui-combobox-heading`.
  `ui-combobox-empty` is the message shown when nothing matches; it sits
  beside the listbox, and the script hides the listbox at the same time, so
  an empty listbox is never exposed. The root `ui-combobox` may also hold `ui-tag` chips
  before the input for multi-select.
- **Open:** the popup shows when the input has `aria-expanded="true"`, or
  when the root has `data-open` or `ui-active`. The root then takes the
  active look and the chevron turns. Use `data-placement="top"` on the root
  to open the popup above the field.
- **Highlight:** the option the script has moved to (named by the input's
  `aria-activedescendant`) carries `data-highlighted`. It
  gets a fill and an inline-start bar, so the highlight is not colour alone.
- **Selection:** `aria-selected="true"` marks a chosen option. It gets a
  check mark (an SVG you supply, shown only for this state) and a heavier
  label, so selection is never colour alone. This is the ARIA listbox
  meaning, so multi-select uses it for every chosen value.
- **Intents:** all seven, on the field (the focus and border colour) and on
  options (the label colour).
- **Styles:** `outline`, `ghost` and `soft`, as on `ui-select`.
- **Sizes:** `ui-sm`, `ui-lg`.
- **States:** `ui-disabled` or `aria-disabled="true"` on the root (add the
  `disabled` attribute to the input, trigger and clear button too).
  `ui-loading` or `aria-busy="true"` on the root shows a spinner in place of
  the chevron. `ui-active` is the open look. Set `aria-invalid="true"` on the
  input for the invalid look: the root takes the danger border.
  The option's `disabled` state (`aria-disabled="true"`) fades it and stops
  pointer input.
- **Hooks:** `--ui-combobox-border`, `--ui-combobox-shadow`,
  `--ui-combobox-hover` (highlighted option fill), `--ui-combobox-max-h`
  (popup height limit, default `16rem`), `--ui-combobox-gap` (distance from
  the field to the popup), `--ui-combobox-z` (popup stacking).
- **Consumer provides:** the filtering, the keyboard model (Arrow keys move
  the highlight and update `aria-activedescendant`; Enter selects; Escape
  closes; Backspace in an empty multi-select removes the last tag), the
  `aria-expanded` and `aria-selected` values, the `hidden` attribute on the
  clear button and the empty message, and the accessible names of the trigger,
  the clear button and each tag's remove button. Keep the trigger out of the tab
  order (`tabindex="-1"`) when the input already handles the keyboard, which
  is the usual choice. Give
  the popup `tabindex="0"` when it scrolls: a scrollable region needs keyboard
  access. It is only reachable while the popup is open.
- **ARIA:** `role="combobox"` on the input with `aria-expanded`,
  `aria-controls` (the listbox `id`), `aria-autocomplete="list"` and
  `aria-activedescendant`; `role="listbox"` on the popup; `role="option"` on
  each item with `aria-selected`, and `aria-disabled` when it cannot be chosen;
  `role="group"` with `aria-labelledby` for a group. The empty message is not
  a listbox child, so keep it outside the listbox.

### `ui-input-otp`, `ui-input-otp-slot`, `ui-input-otp-separator`

A one-time-code field: a row of joined single-character cells, like
`ui-input-group` children. Each cell is a real `<input>` (or a headless
OTP input that renders these classes), so typing, paste and the keyboard
are native.

```html
<div role="group" class="ui-input-otp" aria-label="Verification code">
  <input class="ui-input-otp-slot" inputmode="numeric" maxlength="1" value="4" aria-label="Digit 1">
  <input class="ui-input-otp-slot" inputmode="numeric" maxlength="1" value="8" aria-label="Digit 2">
  <input class="ui-input-otp-slot" inputmode="numeric" maxlength="1" aria-label="Digit 3">
  <span class="ui-input-otp-separator" aria-hidden="true"></span>
  <input class="ui-input-otp-slot" inputmode="numeric" maxlength="1" aria-label="Digit 4">
  <input class="ui-input-otp-slot" inputmode="numeric" maxlength="1" aria-label="Digit 5">
  <input class="ui-input-otp-slot" inputmode="numeric" maxlength="1" aria-label="Digit 6">
</div>
```

- **Parts:** `ui-input-otp` is the row; `ui-input-otp-slot` is one cell;
  `ui-input-otp-separator` is the dash between cell groups (an empty span
  draws a dash — put an icon or text in it to override).
- **Joins:** adjacent slots collapse their shared border and lose the inner
  radii, exactly like `ui-input-group`. Wrap a group of slots in a plain
  `<div>` to keep a gap between groups without a separator.
- **Intents:** all seven on the root recolour the focus border, the caret
  and the filled-cell edge. Unset is the ring colour.
- **Sizes:** `ui-sm` (2rem cells), default (2.5rem), `ui-lg` (3rem).
- **States:** `ui-disabled` (or `aria-disabled="true"`) on the root fades
  the row; disable each `<input>` as well so it cannot take focus.
  `data-filled` (or `data-state="filled"`) on a slot keeps a quiet accent
  edge so progress reads at a glance. `aria-invalid="true"` on a slot gives
  it the danger boundary, as on `ui-input`.
- **Hooks:** `--ui-otp-slot` (cell size; sizes set it).
- **Consumer provides:** one accessible name for the group (`aria-label` on
  the root, or a `ui-field` + `ui-field-label`), a name per slot, the value
  slicing (one character per cell), moving focus to the next cell on input
  and back on Backspace, paste splitting across cells, and submit on
  completion. A headless OTP input (Base UI's, Input OTP for React) can own
  all of it while rendering these classes.


### `ui-sidebar`, `ui-sidebar-inset`, `ui-sidebar-header`, `ui-sidebar-footer`, `ui-sidebar-group`, `ui-sidebar-label`

An app-shell side panel: a full-height column with its own surface and a
hairline to the content, docked to the inline start (or the end with
`data-placement="end"`). It owns layout and look only — collapsing,
off-canvas behaviour and routing stay with the consumer.

```html
<div style="display: flex; min-height: 100vh">
  <nav class="ui-sidebar" aria-label="App">
    <div class="ui-sidebar-header">
      <a class="ui-navbar-brand" href="/">Acme</a>
    </div>
    <div class="ui-sidebar-group">
      <div class="ui-sidebar-label">Workspace</div>
      <a class="ui-navbar-link" href="/dash" aria-current="page">Dashboard</a>
      <a class="ui-navbar-link" href="/reports">Reports</a>
      <a class="ui-navbar-link" href="/settings">Settings</a>
    </div>
    <div class="ui-sidebar-footer">
      <a class="ui-navbar-link" href="/help">Help</a>
    </div>
  </nav>
  <main class="ui-sidebar-inset">
    Content
  </main>
</div>
```

- **Parts:** `ui-sidebar` is the column; `ui-sidebar-header` pins content to
  its top and `ui-sidebar-footer` to the bottom (`margin-block-start: auto`,
  so the body scrolls between them); `ui-sidebar-group` is a padded nav
  group; `ui-sidebar-label` is a small caps group heading;
  `ui-sidebar-inset` is the sibling that takes the remaining width.
- **Links:** the panel re-points the `ui-navbar-link` accent hooks, so
  plain `ui-navbar-link` items inside take the panel's hover and
  `aria-current` treatment, tinted by the sidebar's intent. `ui-list` rows
  and `ui-menu` lists also sit naturally inside a `ui-sidebar-group`.
- **Intents:** all seven set the link accent. Unset is neutral.
- **Styles:** `ui-ghost` is transparent with no border; `ui-soft` uses a
  muted fill. There is no `ui-outline`; the panel already owns the boundary.
- **Sizes:** `ui-sm` (13.5rem), default (16rem), `ui-lg` (19rem) — they set
  the width, the part padding and the type.
- **Placement:** `data-placement="end"` moves the hairline to the other
  edge. Placement is logical, so `dir="rtl"` docks it to the right with no
  second rule.
- **Hooks:** `--ui-sidebar-w` (width; sizes set it), `--ui-sidebar-bg`,
  `--ui-sidebar-border`, `--ui-sidebar-pad` (part padding; sizes set it)
  and `--ui-sidebar-inset-bg`.
- **Consumer provides:** the flex wrapper (`display: flex` on the parent),
  collapsible or off-canvas behaviour (a `ui-active`/`hidden` toggle is
  yours), an `aria-label` for the `<nav>`, and `aria-current` on the
  current link.
