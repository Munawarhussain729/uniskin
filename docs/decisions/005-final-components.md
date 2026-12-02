# 005 — Final components: completing the CSS-only vocabulary for 2.0.0

Status: proposed for owner approval
Date: 2026-12-02

This document is the design contract for the last component-expansion
program. It adds no implementation by itself. Each implementation PR lands
one component group, in the order below, and follows the conventions and
verification checklist in
[ADR-003](003-vocabulary-expansion.md#per-component-pr-verification-checklist).

2.0.0 is a milestone version, not a permission to break the 1.x surface.
Nothing in [docs/stability.md](../stability.md) is renamed, removed or
re-meaned. The program also stays inside these limits:

- no JavaScript runtime in Uniskin;
- no new global design tokens;
- no new modifier kinds and no new adapter slots;
- no adapter-contract changes;
- no combobox/listbox, date picker, carousel or other JS-centred widget.

The five `ComponentDef` slots and decision 002's `STATE_NATIVES` remain
unchanged. Component-specific attribute selectors are nested in `base`, as
`ui-modal`, `ui-menu-item` and `ui-pagination` already do.

## Release and class inventory

The vocabulary label advances once per component PR. Parts are separate
component names, following the existing flat `ui-<component>-<part>` rule.

| Phase | Vocabulary | New names |
|------:|------------|-----------|
| 1 | v1.20 | `ui-link` |
| 2 | v1.21 | `ui-file` |
| 3 | v1.22 | `ui-button-group` |
| 4 | v1.23 | `ui-input-group`, `ui-input-addon` |
| 5 | v1.24 | `ui-list`, `ui-list-item` |
| 6 | v1.25 | `ui-stat`, `ui-stat-label`, `ui-stat-value`, `ui-stat-hint` |
| 7 | v1.26 | `ui-empty`, `ui-empty-title`, `ui-empty-description`, `ui-empty-actions` |
| 8 | v1.27 | `ui-steps`, `ui-step` |
| 9 | v1.28 | `ui-navbar`, `ui-navbar-inner`, `ui-navbar-brand`, `ui-navbar-nav`, `ui-navbar-link`, `ui-navbar-actions` |

If the coverage proposed below is accepted unchanged, these additions raise
the conformance total from 319 to 399 combinations. The exact number is
recalculated in every implementation PR rather than treated as a goal.

## Shared design rules

1. **Native first.** Links are `<a href>`, actions are `<button>`, file
   selection is `<input type="file">`, steps are an `<ol>`. CSS never turns a
   `<div>` into a control.
2. **Underline and state are not colour-only.** `ui-link` is underlined in
   its resting state. Current navigation and steps use shape, weight,
   underline or a symbol in addition to colour.
3. **Logical properties.** All joining, spacing, placement and directionally
   aligned edges use inline/block logical properties so RTL flips without a
   second implementation.
4. **Focus remains visible.** Every focusable row, link, control or grouped
   button keeps the standard 2px `--ui-ring` focus outline or a stronger
   component equivalent, with the ring itself at least 3:1 against what it
   sits on.
5. **Attributes stay truthful.** CSS may key off `aria-current`,
   `aria-disabled`, `aria-invalid` and the one new step hook below only when
   the consumer is instructed to set them accurately.
6. **No automatic responsive hiding.** In particular `ui-navbar` must not
   hide navigation at a viewport width by itself; hiding content without a
   consumer-chosen disclosure pattern is an accessibility regression.
7. **Generated content is decorative.** Any check mark or connector drawn in
   CSS uses empty alternative text (`content: "…" / ""`) so it does not
   become part of the accessible name.

## The one new state hook

`ui-step` needs a completed state that has no native HTML or ARIA
equivalent. The proposed hook is:

```html
<li class="ui-step" data-state="completed">…</li>
```

- It is valid only on `ui-step`, and the only defined value is `completed`.
- It is implemented as a nested selector in `ui-step`'s `base`; it is not a
  state modifier, does not alter `STATE_NATIVES`, and does not add an adapter
  slot.
- It becomes part of the documented stable surface when the steps PR lands.
- It does not replace accessible text. Because `data-state` is not announced,
  the consumer includes visually hidden text such as “Completed:” when the
  completion is important. The visual marker is a check mark, so completion
  does not rely on colour alone.

`data-orientation="vertical"` is reused for `ui-button-group` and `ui-steps`;
it is already documented for `ui-separator` and is not a new hook.

## 1. `ui-link` — vocabulary v1.20

A text link for inline navigation. It is intentionally separate from
`ui-button`: a link navigates, a button performs an action.

```html
<p>
  Read the <a class="ui-link ui-primary" href="/docs">documentation</a>
  or <a class="ui-link ui-danger ui-sm" href="/refund">request a refund</a>.
</p>
```

### Classes and modifiers

- **Class:** `ui-link` on `<a>`.
- **Intents:** all five. Unset is neutral body text with an underline, not
  an unlabelled colour-only link.
- **Styles:** none. `ui-outline`, `ui-ghost` and `ui-soft` do not have an
  honest inline-link meaning here.
- **Sizes:** `ui-sm`, `ui-lg`; medium inherits the surrounding text size.
- **States:** `ui-disabled` and `ui-active`. `ui-loading` is not meaningful
  for navigation.
- **Additional state selectors:** `[aria-current]` is styled as a current
  link, matching the existing breadcrumb/pagination convention. `ui-active`
  remains available for non-navigation uses already covered by decision 002.

### Rendering and hooks

The resting state always has `text-decoration-line: underline`. Hover may
change colour or underline thickness, but never removes the affordance.
Focus uses the shared visible `:focus-visible` ring and a small radius where
the engine supports it.

Hooks:

- `--ui-link-color` (default the neutral or intent text colour);
- `--ui-link-hover-color`;
- `--ui-link-underline-color` (default `currentColor`);
- `--ui-link-underline-offset`;
- `--ui-link-underline-thickness`.

### ARIA and what the consumer provides

- Use a real `<a href>` when navigation is possible. Do not put `ui-link` on
  a button merely to make it look like a link.
- For a disabled link, remove `href` or otherwise prevent activation, set
  `aria-disabled="true"`, and remove it from keyboard order. The class alone
  is not accessible.
- Use `aria-current="page"` (or the correct token) for the current location.
- Supply meaningful link text; “click here” remains a content problem Uniskin
  cannot solve.
- If the link opens a new context or downloads a file, the content must say so
  where required; CSS does not inject warnings.

### Adapter mapping

| Adapter | Upstream mapping |
|---------|------------------|
| shadcn | The `link` button variant and prose-anchor convention: accent text with `underline-offset-4`; Uniskin keeps the underline visible at rest rather than copying hover-only underline. |
| daisyUI | `link`, `link-primary` and the other colour variants. `link-hover` is not the model because a hover-only underline would weaken the affordance. |
| Bootstrap | Native link styling plus the `.link-*` colour utilities, driven by `--bs-link-color`, `--bs-link-hover-color` and underline settings. |
| Flowbite | Text links such as `text-blue-600 hover:underline dark:text-blue-500`, adjusted where needed so text reaches 4.5:1. |
| Radix Themes | `Link`, especially its `underline="always"` and colour/high-contrast behaviour. |

### Risks

- Warning and secondary intent text can be too light in some skins; the
  implementation must measure resolved text contrast in both modes.
- Active/current styling must not become colour-only; weight or underline
  thickness changes with it.
- Links inside headings or large text should inherit context unless a size
  class is explicitly set.

## 2. `ui-file` — vocabulary v1.21

A native file input with a styled selector button and visible filename text.

```html
<div class="ui-field">
  <label class="ui-field-label" for="avatar">Avatar</label>
  <input class="ui-file ui-primary" id="avatar" type="file" accept="image/*" aria-describedby="avatar-hint">
  <p class="ui-field-hint" id="avatar-hint">PNG or JPEG, at most 2 MB.</p>
</div>
```

### Classes and modifiers

- **Class:** `ui-file` on `<input type="file">`; no wrapper or custom button.
- **Intents:** all five, matching `ui-input`: they tint the boundary, focus
  and selector-button accent.
- **Styles:** `ui-outline`, `ui-ghost`, `ui-soft`, with the same meanings as
  the text-field controls.
- **Sizes:** `ui-sm`, `ui-lg`.
- **States:** `ui-disabled`, `ui-loading`, `ui-active`, matching the existing
  input coverage.
- **Native equivalents:** `:disabled`, `[aria-disabled="true"]`,
  `[aria-busy="true"]`, `[aria-selected="true"]`/`[aria-pressed="true"]` where
  applicable through the shared state emitters. `[aria-invalid="true"]` gets
  the danger boundary inside `base`, as it does on `ui-input`.

### Rendering and hooks

The control keeps the native filename text and the native activation
behaviour. Only the standard `::file-selector-button` pseudo-element is
styled; no shadow DOM or non-standard selector is required. The button is
separated from the filename with logical margin so RTL reverses correctly.

Hooks:

- `--ui-file-min-h` (sizes may set it);
- `--ui-file-gap` (space between selector button and filename);
- `--ui-file-button-bg`;
- `--ui-file-button-fg`;
- `--ui-file-button-hover-bg`;
- `--ui-file-button-border`;
- `--ui-file-button-radius`;
- `--ui-file-button-pad-x` and `--ui-file-button-pad-y` (sizes set these).

### ARIA and what the consumer provides

- A persistent visible label through `ui-field`/`ui-field-label` or an
  equivalent `label for`; `accept` and `multiple` as needed.
- Constraints in text (`accept`, size limits) through hint text, connected
  with `aria-describedby`.
- Validation state through `aria-invalid` and error text; the browser does
  not validate file type or size beyond `accept`.
- Upload progress, removal, previews and drag-and-drop are outside this
  component. A dropzone is not implied.
- The browser owns keyboard operation and file picking; no JavaScript is
  required for the base control.

### Adapter mapping

| Adapter | Upstream mapping |
|---------|------------------|
| shadcn | `Input type="file"`, including its `file:` pseudo-element treatment; the adapter may strengthen the button fill so the control still reads as clickable. |
| daisyUI | `file-input` with its colour, ghost and size variants. |
| Bootstrap | `.form-control` on `type="file"` and Bootstrap 5.3's `::file-selector-button` treatment, including the inline-end separator. |
| Flowbite | The file input form control: bordered rounded field, cursor affordance, small/default/large sizing and dark-mode surface. |
| Radix Themes | No dedicated file input exists; approximate a `TextField` surface with a button-like selector using the same radius and scale. This is documented as an approximation, not a one-to-one port. |

### Risks

- Browser filename layout differs, especially in Safari; fixed widths must
  not clip the selector button or filename.
- The pseudo-element is not separately focusable in every browser, so the
  input-level focus ring must remain obvious.
- Button and filename contrast must both be measured; the button boundary is
  a non-text control boundary and must reach 3:1.

## 3. `ui-button-group` — vocabulary v1.22

A set of related `ui-button`s joined into one visual control cluster.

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

### Classes and modifiers

- **Class:** `ui-button-group` on the wrapper.
- **Modifiers:** none on the group. Intents, styles and sizes stay on the
  child `ui-button`s. This matches shadcn's ButtonGroup guidance and avoids
  two competing sources of button sizing.
- **Orientation:** horizontal by default; `data-orientation="vertical"`
  stacks the children. No responsive orientation is built in.
- **Children:** direct `.ui-button` elements (`button`, `a` or
  `<input type="submit">`) are joined. Other content is out of scope.

### Rendering and hooks

The group is `inline-flex`. Internal radii are removed with logical
border-radius properties; only the first/last inline edge (or top/bottom in
vertical orientation) keep the radius. Adjacent borders collapse with
logical negative margins. Hover, focus, active and disabled children rise
above their neighbours so their border and focus ring are not clipped.

Hooks:

- `--ui-button-group-radius` (outer radius, default the button radius);
- `--ui-button-group-separator` (internal separator/border colour);
- `--ui-button-group-shadow` (default none, for skins whose grouped controls
  use a small shadow).

### ARIA and what the consumer provides

- Use `role="group"` plus `aria-label` or `aria-labelledby` when the visible
  labels do not already make the relationship clear. Use `role="toolbar"`
  only for an actual toolbar; if the toolbar keyboard pattern is expected,
  the consumer supplies it.
- Tab navigation is native because every child remains a real button/link.
  A single-select or multi-select toggle group needs correct pressed/selected
  state and behaviour from the consumer; the visual group does not create it.
- Disabled children use `:disabled` or `aria-disabled` truthfully.
- Keep labels short or provide wrapping/overflow outside the component. A
  joined group does not wrap internally because wrapped rows make the joined
  radius ambiguous.

### Adapter mapping

| Adapter | Upstream mapping |
|---------|------------------|
| shadcn | `ButtonGroup`, including horizontal/vertical orientation, outer radius, z-index on focus and the distinction from `ToggleGroup`. |
| daisyUI | `join` with button `join-item` children; horizontal by default and vertical with the vertical direction. |
| Bootstrap | `.btn-group` and `.btn-group-vertical`, including the `role="group"`/label guidance. |
| Flowbite | Button group examples: inline-flex buttons with square internal corners and rounded outer ends. |
| Radix Themes | No generic action-button group exists. `SegmentedControl` is the closest visual reference but has toggle semantics, so only its joined geometry and scale are used, never its behaviour. |

### Risks

- Adapter button variants have different borders and fills; the separator
  must remain visible without double-thick lines.
- Focus rings can be clipped or hidden behind a sibling unless z-index and
  overflow are handled carefully.
- RTL joins must flip without physical `left`/`right` properties.
- Consumers may mistake it for a radio group; the docs must point them to
  truthful pressed/selected state.

## 4. `ui-input-group` + `ui-input-addon` — vocabulary v1.23

A prefix or suffix joined to a native input or select. DOM order determines
the side: the first child is the prefix side, the last child the suffix side.

```html
<div class="ui-field">
  <label class="ui-field-label" for="site">Website</label>
  <div class="ui-input-group">
    <span class="ui-input-addon" id="site-prefix">https://</span>
    <input class="ui-input" id="site" type="url" aria-describedby="site-prefix">
  </div>
</div>

<div class="ui-input-group ui-sm">
  <input class="ui-input" type="search" aria-label="Search">
  <button class="ui-button ui-primary">Search</button>
</div>
```

### Classes and modifiers

- **Classes:** `ui-input-group` on the wrapper; `ui-input-addon` on static
  text/icon prefix or suffix content.
- **Group sizes:** `ui-sm`, `ui-lg`, applied to the control, addon and any
  joined button together. Medium is the default.
- **Other modifiers:** none on the group or addon. Intents and styles remain
  on the `ui-input` or `ui-select` control; states remain on the control
  itself.
- **Children:** one control plus zero or more addons. A direct `ui-button`
  may be joined as an action addon; `ui-input-addon` itself is static.
  `ui-file` is not part of this contract: its native selector button already
  occupies the inline-start segment and its layout is browser-specific.
- **Orientation:** horizontal only. Prefix/suffix is an inline concept, and
  RTL follows logical order.

### Rendering and hooks

The group is flex, nowrap, and full width. The control is allowed to shrink
(`min-width: 0`) while addons keep their content width. Internal radii are
removed and adjacent borders collapse logically. Focus on the control raises
it above neighbours so the ring and border win. The addon is a bordered,
muted segment aligned with the control. A control with `aria-invalid` may
also tint addon borders through a `:has()` nested selector; without `:has()`
the control itself remains correctly styled.

Hooks:

- `--ui-input-group-radius`;
- `--ui-input-group-fs` (sizes set it);
- `--ui-input-addon-bg`;
- `--ui-input-addon-fg`;
- `--ui-input-addon-border`;
- `--ui-input-addon-px` (sizes set it).

### ARIA and what the consumer provides

- The control still needs its own accessible name. Addon text is visual and
  is **not** automatically part of that name.
- If addon text is needed to understand the value (`https://`, units, currency),
  give the addon an `id` and reference it from the control with
  `aria-describedby`. Decorative icons in addons use `aria-hidden="true"`.
- Keep the label/hint/error structure in `ui-field` outside the group.
- `aria-invalid`, `aria-disabled` and `:disabled` belong on the control, not
  the wrapper. Buttons in the group remain real buttons with their own labels.
- Do not put more than one primary control in a group; two inputs in one
  visual control are confusing and are not supported.

### Adapter mapping

| Adapter | Upstream mapping |
|---------|------------------|
| shadcn | `InputGroup`, `InputGroupAddon`, `InputGroupInput`, `InputGroupText` and `InputGroupButton`. shadcn positions addons with an align prop; Uniskin uses visual DOM order instead. |
| daisyUI | `join`/`join-item` around inputs, selects and buttons. daisyUI has no separate static addon, so the adapter gives `ui-input-addon` the matching input surface. |
| Bootstrap | `.input-group` and `.input-group-text`, including input/select/button addons. |
| Flowbite | Input group examples with inline prefix/suffix text, icons and buttons. |
| Radix Themes | `TextField.Root` with `TextField.Slot`. The containment structure differs (Radix slots sit inside the field), so this is a visual mapping of slot spacing, colour and radius. |

### Risks

- Border collapse across control styles (`outline`, `ghost`, `soft`) is the
  hardest part; the implementation must avoid double borders without losing
  the invalid or focus boundary.
- Select chevrons need enough inline-end padding even when a suffix addon is
  present.
- Long addons can crowd the control at 360px; docs must recommend concise
  addons and the tests must catch overflow.
- `:has()` improves addon error styling but must not be required for the
  control itself to remain accessible.

## 5. `ui-list` + `ui-list-item` — vocabulary v1.24

A simple list of static rows or native link/button rows. It is not a menu
and not a listbox.

```html
<ul class="ui-list ui-soft">
  <li class="ui-list-item">Static row</li>
  <li><a class="ui-list-item" href="/settings">Settings</a></li>
  <li><button class="ui-list-item" type="button">Rebuild index</button></li>
  <li><a class="ui-list-item" href="/current" aria-current="page">Current page</a></li>
</ul>
```

### Classes and modifiers

- **Classes:** `ui-list` on `<ul>` or `<ol>`; `ui-list-item` on a static
  `<li>` or on the native `<a>`/`<button>` inside an `<li>`.
- **`ui-list` styles:** default bordered list with separators, `ui-ghost`
  (borderless, minimal chrome), `ui-soft` (muted fill). There is no
  `ui-outline`; the default already owns the boundary.
- **`ui-list` sizes:** `ui-sm`, `ui-lg`, controlling row density.
- **`ui-list-item` intents:** all five, primarily for destructive or accented
  action rows.
- **`ui-list-item` states:** `ui-disabled` and `ui-active`. There is no
  `ui-loading`; use a spinner or control-level loading inside the row.
- **Additional state selector:** `[aria-current]` on a link row matches the
  active-row treatment.

### Rendering and hooks

Rows are full-width flex rows with comfortable hit targets. Interactive rows
are native links/buttons reset to inherit the row typography. Hover and
keyboard focus are tinted; keyboard focus also has the visible ring. Row
separators are logical block borders and the outer radius is preserved
without clipping focus rings.

Hooks:

- `--ui-list-bg`;
- `--ui-list-border` / `--ui-list-separator`;
- `--ui-list-radius`;
- `--ui-list-item-py`, `--ui-list-item-px` and `--ui-list-item-fs` (sizes set
  these);
- `--ui-list-item-hover-bg`, `--ui-list-item-hover-fg`;
- `--ui-list-item-active-bg`, `--ui-list-item-active-fg`.

### ARIA and what the consumer provides

- Use `<ul>`/`<ol>` and `<li>` so the list length and position are exposed.
- Use `<a href>` for navigation and `<button type="button">` for actions.
  Never make a plain `<li>` or `<div>` clickable.
- A row is either one interactive element or static content with separate
  interactive children; do not nest a button inside a link or make the whole
  row clickable when it contains secondary controls.
- Use `aria-current` for current navigation, `aria-disabled` truthfully for
  links, and native `disabled` for buttons.
- This component does not implement `role="listbox"`, roving tabindex,
  arrow-key movement or selection management. Those remain out of scope.

### Adapter mapping

| Adapter | Upstream mapping |
|---------|------------------|
| shadcn | The new `Item`/`ItemGroup` row pattern: rounded rows, muted hover, compact content hierarchy. Uniskin keeps the simpler one-row primitive. |
| daisyUI | `list` and `list-row`, including row hover and bordered container treatment. |
| Bootstrap | `.list-group`, `.list-group-item` and `.list-group-item-action`, including active and disabled rows. |
| Flowbite | List group, including link rows, button rows, active and disabled examples. |
| Radix Themes | No generic list-row component exists; use the themes' menu-like row hover, accent scale and radius. `DataList` is not the model because it is key/value semantics. |

### Risks

- Markup flexibility (`ui-list-item` on either `li` or its interactive child)
  can accidentally create double padding or missing separators; the base
  selectors must be written and tested for both forms.
- Focus rings must not be clipped by rounded container overflow.
- Active rows need more than colour: font weight and/or an inset marker is
  required.
- Consumers may use it as a menu/listbox substitute; documentation must be
  explicit about the missing keyboard contracts.

## 6. `ui-stat` + parts — vocabulary v1.25

A compact numeric fact with a label and optional explanatory hint. It is a
typography primitive, not a card and not a chart.

```html
<div class="ui-stat">
  <span class="ui-stat-label">Monthly revenue</span>
  <strong class="ui-stat-value">$48.2k</strong>
  <span class="ui-stat-hint">Up 12% from last month</span>
</div>
```

### Classes and modifiers

- **Classes:** `ui-stat` on the wrapper; `ui-stat-label`, `ui-stat-value` and
  `ui-stat-hint` on the three text rows.
- **`ui-stat` sizes:** `ui-sm`, `ui-lg`; medium is the default.
- **No intents, styles or states.** Trends are not coloured through a shared
  modifier because colour cannot carry positive/negative meaning by itself,
  and the component is intentionally neutral. Container chrome belongs to
  `ui-card` or the surrounding layout.
- **Parts:** no modifiers.

### Rendering and hooks

The wrapper is a small vertical stack. The label is muted and small, the
value is large and semibold with lining/tabular figures where available, and
the hint is small secondary text. Spacing and text alignment are logical;
there is no built-in grid or row layout.

Hooks:

- `--ui-stat-gap`;
- `--ui-stat-label-color`;
- `--ui-stat-value-color`;
- `--ui-stat-value-size` (sizes set it);
- `--ui-stat-hint-color`.

### ARIA and what the consumer provides

- Choose meaningful text and, where appropriate, real emphasis elements or a
  heading level. There is no dedicated ARIA role for a statistic.
- Write the meaning in text: “Up 12%”, “Down 4 points”, “Unchanged”. Do not
  rely on green/red or an arrow alone. Decorative arrows/icons use
  `aria-hidden="true"`.
- If a value updates live and the change is important, the consumer chooses
  an appropriate live region. The component is not live by default.
- Use `ui-card` when the stat needs a bordered container. `ui-stat` remains
  usable inside tables, dashboards and empty layouts without double chrome.

### Adapter mapping

| Adapter | Upstream mapping |
|---------|------------------|
| shadcn | No dedicated `Stat`; dashboard-card typography is the reference: muted small label, large semibold value, secondary description. |
| daisyUI | `stat`, `stat-title`, `stat-value` and `stat-desc` are a direct part mapping. The upstream `stats` container layout is not copied because `ui-stat` is one statistic. |
| Bootstrap | No dedicated stat component; card/text utility examples are the reference (`text-muted` label, display-type value). |
| Flowbite | Statistic-list and dashboard blocks are the reference; there is no single core stat primitive. |
| Radix Themes | No dedicated stat component; map Themes typography sizes, weights and secondary grey text. |

### Risks

- Duplication with `ui-card` is a design smell; the docs must position this
  as typography/content structure only.
- Large values can overflow narrow layouts; no automatic truncation is added.
- Colour-coded trends are explicitly not encoded in the modifier contract.

## 7. `ui-empty` + parts — vocabulary v1.26

An empty state: centred explanation plus optional actions. It is content
layout, not an alert.

```html
<section class="ui-empty" aria-labelledby="empty-projects">
  <svg aria-hidden="true" …></svg>
  <h2 class="ui-empty-title" id="empty-projects">No projects yet</h2>
  <p class="ui-empty-description">Create a project to start tracking work.</p>
  <div class="ui-empty-actions">
    <a class="ui-button ui-primary" href="/projects/new">New project</a>
    <a class="ui-link" href="/docs/projects">Learn more</a>
  </div>
</section>
```

### Classes and modifiers

- **Classes:** `ui-empty` on the container; `ui-empty-title`,
  `ui-empty-description` and `ui-empty-actions` on the parts.
- **`ui-empty` sizes:** `ui-sm`, `ui-lg`, controlling padding and type scale.
- **No intents, styles or states.** An empty state is neutral content. If it
  needs a panel, the consumer composes it inside `ui-card`; if it reports an
  error, `ui-alert` is the correct component.
- **Parts:** no modifiers. There is deliberately no media part; consumers
  may place an image, icon, avatar or illustration before the title.

### Rendering and hooks

The container is a centred flex column with a readable measure. Actions are
a wrapped row, centred, with logical gaps. At small widths actions may
become full-width by the consumer's layout, but the component itself does not
force stack width or hide content.

Hooks:

- `--ui-empty-pad` (sizes set it);
- `--ui-empty-gap`;
- `--ui-empty-max-w`;
- `--ui-empty-title-size`;
- `--ui-empty-description-color`.

### ARIA and what the consumer provides

- Choose the correct heading level for `ui-empty-title`; the class does not
  imply one.
- Use `aria-labelledby` on a sectioning element when the empty state benefits
  from a label. Do not use `role="alert"` for routine empty content.
- If the empty state appears as the result of an action and must be
  announced, the consumer owns the live-region placement and timing.
- Images and icons need the correct alt decision: decorative means empty
  `alt`/`aria-hidden`, informative means real alternative text.
- Actions stay native links/buttons and remain keyboard reachable.

### Adapter mapping

| Adapter | Upstream mapping |
|---------|------------------|
| shadcn | `Empty`, `EmptyTitle` and `EmptyDescription` map closely. `EmptyContent` is the upstream home for actions, while Uniskin names the narrower `ui-empty-actions`; there is no media part. |
| daisyUI | No dedicated empty-state component; use the centred hero/card typography scale and muted description colour. |
| Bootstrap | No dedicated empty-state component; centred content, muted body text and spacing utilities are the reference. |
| Flowbite | Empty-state blocks/examples rather than a core component; centred illustration, heading, body and action spacing are the reference. |
| Radix Themes | No dedicated empty-state component; centred flex layout and Themes typography are the reference. |

### Risks

- A bordered box is easy to overuse; the component remains composable rather
  than turning every empty state into a card.
- Actions can crowd at 360px if several buttons have long labels.
- Dynamic empty states can be noisy if consumers incorrectly make them
  assertive alerts.

## 8. `ui-steps` + `ui-step` — vocabulary v1.27

An ordered progress indicator for a multi-step process.

```html
<ol class="ui-steps ui-primary">
  <li class="ui-step" data-state="completed">
    <span class="sr-only">Completed: </span>Account
  </li>
  <li class="ui-step" aria-current="step">Payment</li>
  <li class="ui-step">Confirmation</li>
</ol>
```

### Classes and modifiers

- **Classes:** `ui-steps` on the `<ol>`; `ui-step` on each `<li>`.
- **`ui-steps` intents:** all five. They set the accent used for current and
  completed markers/connectors. Unset is neutral.
- **`ui-steps` sizes:** `ui-sm`, `ui-lg`, controlling marker size, label size
  and spacing.
- **`ui-step`:** no modifiers. State is semantic, not an intent or shared
  state class.
- **Styles and states:** none in the adapter slots.
- **Orientation:** horizontal by default, following inline direction;
  `data-orientation="vertical"` stacks steps vertically.
- **State hooks:** current is `aria-current="step"`; completed is the new
  `data-state="completed"` described above. Upcoming is the absence of both.

### Rendering and hooks

Each step gets a circular numeric marker generated with CSS counters. A
completed step replaces the number with a check mark (empty alternative
text), so completion is visible even without colour. The current step uses a
distinct filled/ringed marker and stronger label weight. Upcoming steps use
a neutral outline marker and secondary label. Connectors are drawn between
markers, including a completed connector when the preceding step is
completed.

Horizontal layout distributes steps without requiring equal label lengths;
vertical layout uses a compact inline marker/label row. Connectors use
logical positioning and flip in RTL. There is no entrance animation.

Hooks:

- `--ui-steps-gap`;
- `--ui-step-marker-size` (sizes set it);
- `--ui-step-marker-bg`;
- `--ui-step-marker-border`;
- `--ui-step-current-bg`;
- `--ui-step-current-fg`;
- `--ui-step-completed-bg`;
- `--ui-step-completed-fg`;
- `--ui-step-line`;
- `--ui-step-completed-line`;
- `--ui-step-label-color`.

### ARIA and what the consumer provides

- Use one `<ol>` in document order. The list semantics expose the sequence.
- Put `aria-current="step"` on exactly the current `<li>`.
- Because `data-state` is not announced, include accessible text for
  completion when it matters, for example visually hidden “Completed:”.
  Tailwind's `sr-only` utility is acceptable because Uniskin is a Tailwind
  plugin.
- The component is a progress indicator, not wizard navigation. Links or
  buttons for moving between steps are outside this design; if a consumer
  adds them, the consumer owns their semantics and behaviour.
- Do not use aria-current on multiple steps. A skipped or optional step is
  content the consumer must write in the label; there is no special visual
  state for it in this program.

### Adapter mapping

| Adapter | Upstream mapping |
|---------|------------------|
| shadcn | No core stepper component; checkout/onboarding examples provide the visual language: accent current marker, muted upcoming steps, connected circles. |
| daisyUI | `steps`, `step`, colour modifiers and vertical direction are the direct reference. Uniskin intentionally adds a check-mark cue because daisyUI's colour-only completed steps are not sufficient. |
| Bootstrap | No dedicated steps component; progress/wizard examples built from circles, borders and progress colour are the reference. |
| Flowbite | Stepper component, including horizontal and vertical numbered/checkmarked steppers. This is the closest complete upstream mapping. |
| Radix Themes | No dedicated steps component; use accent scale, progress-like fills and secondary grey text. |

### Risks

- Connector alignment with wrapped labels, unequal flex children and RTL is
  the main implementation risk; visual inspection at 360px is essential.
- The check mark must not become part of the accessible name, while the
  completed meaning still needs text.
- Adding `data-state="completed"` expands the documented attribute surface;
  it is intentionally narrow and is called out for owner approval here.
- Horizontal steps may not fit dense labels on small screens. The docs should
  recommend short labels or vertical orientation rather than truncation.

## 9. `ui-navbar` + parts — vocabulary v1.28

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

### Classes and modifiers

- **Classes:** `ui-navbar` on the outer `<nav>`; `ui-navbar-inner` on the
  width/horizontal-layout wrapper; `ui-navbar-brand` on the brand link or
  text; `ui-navbar-nav` on the `<ul>`/`<ol>` of primary links;
  `ui-navbar-link` on each native link; `ui-navbar-actions` on the trailing
  control cluster.
- **`ui-navbar` intents:** all five. They accent the brand hover/current
  navigation treatment. Unset is neutral.
- **`ui-navbar` styles:** `ui-ghost` (transparent, no border) and `ui-soft`
  (muted fill). There is no `ui-outline`; the default already owns the bottom
  boundary.
- **`ui-navbar` sizes:** `ui-sm`, `ui-lg`, controlling height/padding and
  link density.
- **`ui-navbar-link` states:** `ui-disabled` and `ui-active`; `aria-current`
  is styled as the current navigation item. No loading state.
- **Other parts:** no modifiers.
- **No toggle part.** A hamburger button is an ordinary `ui-button`; adding a
  navbar toggle class would imply behaviour Uniskin does not provide.

### Rendering and hooks

The outer bar spans the width of its parent with a surface background and a
logical bottom border. The inner part centres content up to a maximum width,
uses logical inline padding, aligns items and wraps rather than hiding links.
The brand is semibold. The nav list is stripped and laid out as a wrapping
row. Actions use `margin-inline-start: auto`, so they move to the inline end
in both LTR and RTL. Links are comfortable hit targets with hover treatment,
visible focus and a current indicator that uses weight plus an underline/inset
mark, not colour alone.

Hooks:

- `--ui-navbar-bg`;
- `--ui-navbar-border`;
- `--ui-navbar-h` (sizes set it);
- `--ui-navbar-max-w`;
- `--ui-navbar-pad-x`;
- `--ui-navbar-gap`;
- `--ui-navbar-brand-fs`;
- `--ui-navbar-brand-color`;
- `--ui-navbar-link-py` and `--ui-navbar-link-px` (sizes set them);
- `--ui-navbar-link-radius`;
- `--ui-navbar-link-hover-bg`;
- `--ui-navbar-link-active-color`;
- `--ui-navbar-link-active-line`.

### ARIA and what the consumer provides

- Prefer one `<nav aria-label="Main">` (or another unique label when several
  nav landmarks exist). If the class is placed on a `<header>` instead, the
  consumer must include a real `<nav>` inside it; CSS does not create a
  landmark.
- Use native links with real `href`s. Put `aria-current="page"` on the
  current link. Do not use `role="menu"`/`menuitem` for site navigation.
- Disabled links need `aria-disabled="true"` and must actually be inert
  (`href` removed and activation prevented).
- Sticky/fixed positioning, z-index and page offset are consumer layout
  choices; the component does not position itself.
- The consumer chooses and labels any mobile disclosure. Uniskin must not
  hide the inline nav automatically at a breakpoint.

### Mobile patterns (examples, not new classes)

The docs and playground show two compositions of existing components:

1. **Navigation disclosure with `ui-dropdown`.** A `<details
   class="ui-dropdown">` in `ui-navbar-actions` has a `<summary
   class="ui-button ui-sm">Menu</summary>` and a `ui-menu` containing
   navigation links as `ui-menu-item`s. It is documented as a disclosure of
   navigation links, not an ARIA menu; `aria-current` stays on the current
   link. Tailwind or consumer CSS decides at which widths this disclosure and
   the inline list are shown.
2. **Drawer with `ui-modal`.** A native `<dialog class="ui-modal"
   data-placement="start" aria-label="Main menu">` contains a
   `ui-modal-box`, which contains a vertical `ui-menu` or list of navigation
   links. The consumer calls `showModal()` / `close()` (or uses a framework
   binding), so focus containment and Escape remain the dialog's native
   behaviour. Again, no navbar JavaScript is added.

### Adapter mapping

| Adapter | Upstream mapping |
|---------|------------------|
| shadcn | No standalone navbar component; the site header/NavigationMenu composition is the reference: bordered header, centred container, brand, muted navigation links and accent current/hover. Behaviour of NavigationMenu is not copied. |
| daisyUI | `navbar`, `navbar-start`, `navbar-center`, `navbar-end` and horizontal `menu` provide the closest visual mapping. Uniskin's brand/nav/actions map onto those regions conceptually. |
| Bootstrap | `.navbar`, `.navbar-brand`, `.navbar-nav` and `.nav-link` are direct visual mappings. Collapse/toggler behaviour is deliberately excluded. |
| Flowbite | Navbar examples: outer nav, max-width flex wrapper, brand, inline links, action button and mobile menu. The Flowbite JS collapse is not copied. |
| Radix Themes | No generic navbar shell; `TabNav` supplies navigation-link current/hover treatment, while Themes layout primitives inform spacing and alignment. |

### Risks

- Responsive navigation is the largest scope risk. The component must not
  pretend CSS alone provides an accessible hamburger menu; the docs must show
  truthful disclosure/drawer compositions instead.
- A `<details>` dropdown does not implement menu keyboard semantics. Using it
  for navigation links is acceptable only because it is documented as a
  disclosure and not given `role="menu"`.
- Multiple navigation landmarks need distinct accessible names.
- Wrapping inline links can take significant vertical space at 360px; this is
  preferable to hidden or overflowing navigation but must be reviewed in the
  visual pass.
- Current-link styling must remain non-colour-only in every skin.

## Coverage matrix additions

These are the proposed coverage entries. “None” means the component/part is
still defined in every adapter because its base appearance is part of full
coverage; it simply accepts no modifiers.

| Component | Intents | Styles | Sizes | States |
|-----------|---------|--------|-------|--------|
| `link` | all five | — | `sm`, `lg` | `disabled`, `active` |
| `file` | all five | `outline`, `ghost`, `soft` | `sm`, `lg` | `disabled`, `loading`, `active` |
| `button-group` | — | — | — | — |
| `input-group` | — | — | `sm`, `lg` | — |
| `input-addon` | — | — | — | — |
| `list` | — | `ghost`, `soft` | `sm`, `lg` | — |
| `list-item` | all five | — | — | `disabled`, `active` |
| `stat` | — | — | `sm`, `lg` | — |
| `stat-label`, `stat-value`, `stat-hint` | — | — | — | — |
| `empty` | — | — | `sm`, `lg` | — |
| `empty-title`, `empty-description`, `empty-actions` | — | — | — | — |
| `steps` | all five | — | `sm`, `lg` | — |
| `step` | — | — | — | — |
| `navbar` | all five | `ghost`, `soft` | `sm`, `lg` | — |
| `navbar-inner`, `navbar-brand`, `navbar-nav`, `navbar-actions` | — | — | — | — |
| `navbar-link` | — | — | — | `disabled`, `active` |

Rationale for the restraint:

- `ui-link` has no styles because removing or restyling the underline too
  easily violates its core affordance.
- `ui-button-group` has no group-level size because the child buttons already
  have sizes and shadcn explicitly sizes the buttons, not the group.
- `ui-input-group` has size because addon, control and button must scale
  together; intent/style/state remain on the actual control.
- `ui-stat` and `ui-empty` are neutral content primitives. Container chrome
  is composition with `ui-card`, not another semantic layer.
- `ui-step` has no `ui-active` because the required truthful hook is
  `aria-current="step"`, and no `ui-disabled` because static upcoming steps
  are not disabled controls.

## Component-specific verification additions

The ADR-003 checklist applies, but its older adapter counts are superseded
by this program's definition of done. Every implementation PR updates
`VOCABULARY` and `COVERAGE`; defines the component in the default theme and
all five adapters; keeps Bootstrap, Flowbite and Radix Themes at full
conformance; updates the vocabulary reference and accessibility notes,
adapter-guide hooks, READMEs and counts, playground, site examples and
roadmap; adds emit and skin tests plus e2e coverage in all six skins in
light and dark; keeps axe free of new allow-list entries; covers keyboard,
contrast, reduced motion, RTL where directional and the `uk` prefix; and
includes screenshots at 360, 768 and 1280 px in light and dark, one visual
refinement pass, a QA note for the PR's actual month and a minor changeset.
`pnpm lint`, `pnpm -r build`, `pnpm -r typecheck` and `pnpm -r test` must
pass. Each implementation PR also covers these points:

- **Link:** measure text contrast in prose in all skins; test
  `[aria-current]`; confirm underline remains visible in forced colours.
- **File:** inspect WebKit/Blink, Firefox and Safari-sensitive file-selector
  layout in the browser matrix available to the project; test `aria-invalid`.
- **Button group:** keyboard-tab through every child in horizontal, vertical,
  LTR and RTL; screenshot focus rings at joins.
- **Input group:** test input, select and button children; prefix and
  suffix in both orders; invalid and disabled control; long addon at 360px;
  RTL joins.
- **List:** test static `<li>` rows and native link/button rows, current and
  disabled rows, and nested-secondary-control guidance in docs.
- **Stat:** test narrow-width overflow and ensure examples write trend meaning
  in text, not colour.
- **Empty:** test actions wrapping at 360px; confirm axe does not report a
  landmark or heading problem in the documented markup.
- **Steps:** test horizontal and vertical in LTR/RTL; exactly one
  `aria-current="step"`; completed check-mark rendering; generated-content
  alternative text; connector contrast.
- **Navbar:** test wrapping at all three screenshot widths; keyboard focus on
  links/actions; current link non-colour cue; mobile dropdown and drawer
  examples in addition to inline layout.

## Decisions requested from the owner

1. Approve the class and part inventory above, especially the six-name
   `ui-navbar` structure.
2. Approve the narrow `data-state="completed"` hook for `ui-step`.
3. Approve the restrained coverage matrix, particularly no styles on
   `ui-link`, no group-level button sizing, and no intents on `ui-stat` or
   `ui-empty`.
4. Approve the two documented mobile-navbar compositions as examples only,
   with no automatic responsive hiding and no new toggle part.

If any component cannot meet this contract without a forbidden contract or
runtime change, implementation stops and the question comes back before a
workaround is added.
