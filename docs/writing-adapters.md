# Writing a Uniskin adapter

An adapter is a plain object that describes how the `ui-*` vocabulary
looks. It is **deep-merged over the built-in default theme** — you only
define what you change.

```ts
import { defineAdapter } from "uniskin/adapter";

export default defineAdapter({
  name: "my-adapter",
  rootSelector: ":root",          // optional, where tokens are emitted
  tokens: { "--ui-primary": "#5b21b6" },
  components: {
    button: {
      base:    { /* .ui-button */ },
      intents: { primary: { /* .ui-button.ui-primary */ } },
      styles:  { outline: { /* .ui-button.ui-outline */ } },
      sizes:   { sm: { /* .ui-button.ui-sm */ } },
      states:  { disabled: { /* .ui-button.ui-disabled
                                  .ui-button:disabled
                                  .ui-button[aria-disabled="true"] */ } },
    },
  },
});
```

Use it:

```css
@plugin "uniskin" { adapter: "my-adapter"; }      /* package name */
@plugin "uniskin" { adapter: "./my-adapter.ts"; } /* or a local file */
```

Package shorthand: `adapter: "foo"` resolves `@uniskin/foo`, then
`uniskin-adapter-foo`, then `foo`. Relative paths resolve from the folder of
the stylesheet that declares `@plugin`. The name `default` is reserved for
the built-in theme, so do not use it for your own adapter.

> **Adapters are executable build-time code.** Loading one runs it in the
> build process — only reference adapters you control or have audited, and
> treat a changed `adapter:` line or lockfile entry like a changed build
> script. The plugin warns when a path adapter resolves outside the
> project root. See [SECURITY.md](../SECURITY.md#trust-boundary).

## Slots

Every slot value is CSS-in-JS. Nested `&` selectors and at-rules are
resolved relative to the slot's compound selector:

```ts
styles: {
  ghost: {
    color: "var(--ui-c)",
    "&:hover": { "background-color": "var(--ui-c-soft)" },
    "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  },
},
```

| Slot | Selector(s) emitted |
|------|---------------------|
| `base` | `.ui-<component>` |
| `intents.<intent>` | `.ui-<component>.ui-<intent>` for `primary secondary success warning danger info dark` |
| `styles.<style>` | `.ui-<component>.ui-<style>` for `outline ghost soft` |
| `sizes.<size>` | `.ui-<component>.ui-<size>` for `sm lg` |
| `states.disabled` | `.ui-<c>.ui-disabled`, `.ui-<c>:disabled`, `.ui-<c>[aria-disabled="true"]` |
| `states.loading` | `.ui-<c>.ui-loading`, `.ui-<c>[aria-busy="true"]` |
| `states.active` | `.ui-<c>.ui-active`, `.ui-<c>[aria-selected="true"]`, `.ui-<c>[aria-pressed="true"]` |
| `variants.<name>` | `.ui-<component>.ui-<name>`, for a name of your own |

### Variants of your own

The modifier sets above are closed. `variants` is where an adapter adds
colours or looks that belong to one product:

```js
export default defineAdapter({
  name: "my-app",
  components: {
    button: {
      variants: {
        save: {
          "--ui-c": "#fff",
          "--ui-c-text": "#1d5fd6",
          "--ui-on-c": "#1d5fd6",
          "--ui-c-border": "#1d5fd6",
          "--ui-c-hover": "#dbe9ff",
        },
      },
    },
  },
});
```

```html
<button class="ui-button ui-save">Save</button>
```

A variant behaves like an intent: set `--ui-*` variables and the styles
(`ui-outline`, `ui-soft`) keep working. Add `--ui-c-soft` and
`--ui-c-soft-fg` if you use `ui-soft`. A name is lowercase letters, digits and
dashes, and cannot be a built-in modifier; other names are not emitted and are
reported as unknown slots. Variants are yours, so check their contrast in both
modes.

### A colour of your own

`colorVariant(color, foreground)` sets every colour variable a variant needs:

```js
import { colorVariant, defineAdapter } from "uniskin/adapter";

export default defineAdapter({
  name: "brand",
  components: {
    button: { variants: { brand: colorVariant("#0a7d5a", "#fff") } },
  },
});
```

`<button class="ui-button ui-brand">` is now solid, and `ui-outline`, `ui-soft`
and `ui-ghost` follow the same colour. Outline and ghost use `color` as text, so
check its contrast on your surface.

## The `--ui-c` composition model

Intents and styles combine without combinatorial rules because the
default theme separates *which color* from *how it's applied*:

- **Intents set five variables on the element:**
  `--ui-c` (the accent color), `--ui-c-text` (the accent when used as
  *text* or a thin border on the surface), `--ui-on-c` (content color on
  top of the accent), `--ui-c-soft` and `--ui-c-soft-fg` (the soft tint and
  its text). `--ui-c-hover` is not an intent variable: `ui-button` declares
  it in its `base` and nothing else reads it.
- **Styles map those variables to real properties** — e.g. `outline`
  paints `color: var(--ui-c)` and `border-color: var(--ui-c)` on a
  transparent background.

The easiest adapter strategy is therefore: **only override `tokens`.**
Remap `--ui-primary` & friends and every component/style/size inherits
your palette. Hover shades and soft tints are derived with
`color-mix()`, so they follow automatically. That's how
`@uniskin/daisyui` works — it points `--ui-*` at daisyUI's own
`--color-*` variables.

### Pinning derived colours

`--ui-c-text`, `--ui-c-soft` and `--ui-c-soft-fg` are derived with
`color-mix()` from the intent colour. When the derivation does not suit
your palette (a light warning colour, a design system with hand-picked
tints), pin the result by setting a per-intent token in `tokens` (and
`darkTokens`); no component rule needs to change:

| Token | Pins |
|-------|------|
| `--ui-<intent>-text` | `--ui-c-text`, the accent used as text and thin borders |
| `--ui-<intent>-soft` | `--ui-c-soft`, the `ui-soft` background |
| `--ui-<intent>-soft-fg` | `--ui-c-soft-fg`, text on that background |

Three more pins cover systems whose hover, border and soft-hover colours
are hand-picked steps rather than mixes of the accent. Each intent sets the
element variable from its token and falls back to today's derived value, so
leaving them unset changes nothing:

| Token | Sets | Used by | Fallback |
|-------|------|---------|----------|
| `--ui-<intent>-hover` | `--ui-c-hover` | `ui-button` solid hover fill | the accent mixed 15% toward black |
| `--ui-<intent>-border` | `--ui-c-border` | `ui-button` border (solid, outline, soft hover); `ui-badge` and `ui-alert` base border; `ui-card.ui-outline` border | the accent |
| `--ui-<intent>-soft-hover` | `--ui-c-soft-hover` | `ui-button.ui-soft` hover fill | the accent |

`<intent>` is one of `primary secondary success warning danger info dark`.
`@uniskin/shadcn` and `@uniskin/daisyui` use the first three pins.

You can still override a component's `&:`-level states or repaint a
whole slot when tokens aren't enough (see `@uniskin/shadcn`'s outline,
which stays neutral because shadcn/ui has no colored-outline variant).

## Dark mode and animation

- **Overlay tokens.** `--ui-overlay` colours the `ui-modal` scrim (default
  `rgb(0 0 0 / 0.5)`) and `--ui-overlay-soft` the `ui-modal.ui-soft` veil
  (default `rgb(255 255 255 / 0.6)`). Both exist in the light and dark
  sets, so remap them in `tokens` and `darkTokens` to match your system's
  backdrop.
- **`darkTokens` replace the default dark set as a whole** (`tokens` merge key
  by key). If you set it, list every dark token you need: anything left out
  keeps its light value in dark mode, which can leave text unreadable.
- **`darkTokens`** are emitted under `.dark, [data-theme="dark"]`. If the
  system you are porting has its own dark scope, set
  `darkRootSelector` (for example `'.radix-themes[data-appearance="dark"]'`).
  When the consumer uses the default `dark: "media"` strategy, the
  `prefers-color-scheme` fallback still targets `:root`, so keep the
  adapter's `rootSelector` at `:root` (or use `dark: "class"`) when you
  also set `darkRootSelector`.
- **`keyframes`** declares extra `@keyframes`, merged over the built-in
  `spin`, `pulse` and the component-specific built-ins. They are emitted
  as `@keyframes <prefix>-<name>`; write the reference as `ui-<name>` in a
  slot (`animation: "ui-shimmer 1s linear infinite"`) and it is re-prefixed to
  match the consumer's `prefix`. Every `animation` is turned off under
  `prefers-reduced-motion` for you.

## Placement convention

Components that sit beside another element (tooltips now; toasts and menus
later) take a `data-placement` attribute instead of a modifier class:

- Values name a side, `top | bottom | start | end` (`start` and `end` follow
  the writing direction, so they flip in RTL). Components that also align
  along the side use a two-part value, for example `bottom-end`.
- The default placement is the component's own base rule; each other
  placement is a nested attribute selector in the same slot
  (`'&[data-placement="bottom"]'`).
- Use logical properties (`inset-inline-start`, `inset-inline-end`) for
  `start` and `end`.
- Why an attribute: a placement modifier kind would need a new adapter slot
  and would enlarge the vocabulary for something that only positions.
- Positioning is relative to the anchor and has no collision handling;
  document that, and point to a positioning library.
- A fixed container (the toast region) takes the two-part form, a vertical
  side then a horizontal one (`top-start`, `bottom-center`, ...), and
  `pointer-events: none` so it never blocks the page.

A dropdown places its menu with the same two-part `data-placement` as the
toast region, set on the **wrapper** (`ui-dropdown`) because the menu is
positioned against it. Show a floating panel with `visibility` and
`opacity`, and give the *open* rule `transition: ... visibility 0s` while
the closed rule delays it (`visibility 0s linear <duration>`): a plain
`visibility` transition keeps the panel hidden for the first frame, and a
script that opens it and focuses the first item in the same tick would
focus nothing.

## Entering elements

Components inserted into the page at runtime (toasts now) enter with a
transition instead of an animation, using `@starting-style` so the browser
has a "from" state without any script:

```ts
base: {
  opacity: "1",
  transform: "none",
  transition: "opacity 0.2s ease, transform 0.2s ease",
  "@starting-style": { opacity: "0", transform: "translateY(0.5rem)" },
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
}
```

- Always add the reduced-motion override: with `transition: none` the
  element simply appears.
- Exit is the consumer's job (CSS cannot remove a node). Do not rely on
  `transition-behavior: allow-discrete` for a component that must work in
  browsers without it.
- Intents must only set variables, never paint, on a component that also has
  style modifiers: an intent and a style are same-specificity single-class
  rules, so which one wins would depend on emission order. Paint once in
  `base` from the variables (see `ui-toast`).

## Runtime notes

Measured on the CI Node matrix (22 and 24):

- **CJS adapters** load on every supported Node.
- **ESM adapters** (`.mjs`, or `.js` in a `type: "module"` package) load
  via `require(esm)` — unflagged since **Node 20.19 / 22.12**. On Node
  20.0–20.18 an ESM-only adapter fails to load; the resolution error
  reports `ERR_REQUIRE_ESM` with the module path.
- **`.ts` adapters** load only where Node strips types — **Node 22.18+**
  (and 23+). On Node 20 a `.ts` adapter cannot load; ship compiled `.js`
  for broad compatibility.
- Whatever Node cannot load is named — path and underlying cause — in
  the `Could not resolve adapter` error.

## Declarative JSON adapters

If you only need tokens and component rules, write the adapter as JSON
instead of code. The file describes the same object `defineAdapter` takes:

```json
{
  "$schema": "./node_modules/uniskin/adapter.schema.json",
  "name": "my-theme",
  "tokens": { "--ui-primary": "#5b21b6" },
  "components": {
    "button": {
      "base": { "border-radius": "9999px" },
      "intents": { "primary": { "--ui-bg": "var(--ui-primary)" } }
    }
  }
}
```

```css
@plugin "uniskin" { adapter: "./my-theme.json"; }
```

- The file is read as text and parsed with `JSON.parse`. Nothing in it is
  executed, so a JSON adapter does not carry the build-time risk of a `.js`
  adapter.
- It is validated before it is merged. Unknown keys, components outside the
  vocabulary, intents, styles, sizes or states that do not exist, bad token
  names and the keys `__proto__`, `constructor` and `prototype` (at any depth)
  are rejected with every problem listed.
- `adapter.schema.json` is published with the package
  (`uniskin/adapter.schema.json`). Point the `$schema` field at it for editor
  completion and inline errors.
- Anything a JSON adapter can express, a `.js` adapter can express too. Use
  `.js` when you need to compute values in code.

## Checking an adapter

Nothing in an adapter is required: whatever it leaves out falls back to the
default style, so a partial adapter is valid. To see how far a port has got,
`uniskin/conformance` compares an adapter with the documented coverage matrix:

```ts
import { checkAdapter } from "uniskin/conformance";
import adapter from "./my-adapter.js";

const report = checkAdapter(adapter);
console.log(`${report.covered}/${report.total} combinations defined`);
for (const m of report.missing) console.log(m.whole ? `${m.component} (all)` : `${m.component}: ${m.slots.join(", ")}`);
if (report.unknownSlots.length) console.error("unknown:", report.unknownSlots);
```

- `missing` lists each component the adapter does not define at all
  (`whole: true`) or the modifiers it lacks (`slots`).
- An intent counts as covered when the adapter remaps its token
  (`--ui-primary`), because the default intent rule picks the variable up.
- `unknownSlots` lists keys outside the closed modifier sets (a
  `styles: { classic: ... }`, a misspelt `intent:`), which are never emitted.
  A component that is not in the vocabulary (a misspelt `buton:`) is listed by
  its name.
- `complete` is `true` only when both lists are empty. Use it in a test if you
  want a port to stay complete as the vocabulary grows; leave it out if
  falling back is fine.

The check is a plain function over the adapter object, so it runs in any test
runner and needs no Tailwind.

## Publishing an adapter

- Package it as anything resolvable (`@scope/name`, `uniskin-adapter-x`).
- Ship the compiled JS as the default export (`export default
  defineAdapter({…})`); ESM and CJS both work.
- In dev builds Uniskin prints one summary line with how many modifier
  combinations you haven't defined — that's normal; they fall back to the
  default style. Set `debug: true` (or `UNISKIN_DEBUG=1`) to list them all.
  Built-in adapters are silent unless debug is on.

## Per-component hooks

Components read optional `--ui-<component>-*` variables with a built-in
fallback, so an adapter sets them in `base` or `sizes` and an unset hook
is harmless:

| Component | Hooks |
|-----------|-------|
| `ui-button-group` | `--ui-button-group-radius`, `--ui-button-group-separator`, `--ui-button-group-shadow`. Size modifiers remain on child buttons; adapters whose button sizes change radius should forward that radius through `--ui-button-group-radius` on the sized child |
| `ui-link` | `--ui-link-color`, `--ui-link-hover-color`, `--ui-link-underline-color`, `--ui-link-underline-offset`, `--ui-link-underline-thickness` |
| `ui-file` | `--ui-file-min-h` (sizes may set it), `--ui-file-gap` (logical gap before the filename), `--ui-file-button-bg`, `--ui-file-button-fg`, `--ui-file-button-hover-bg`, `--ui-file-button-border`, `--ui-file-button-radius`, `--ui-file-button-pad-x`, `--ui-file-button-pad-y` (sizes set these). Style only the standard `::file-selector-button` pseudo-element; the input keeps the native filename and activation behaviour. Radix has no dedicated file input, so its TextField-plus-button treatment is an approximation |
| `ui-input-group`, `ui-input-addon` | `--ui-input-group-radius`, `--ui-input-group-fs` (set by the group sizes), `--ui-input-addon-bg`, `--ui-input-addon-fg`, `--ui-input-addon-border`, `--ui-input-addon-px` (set by the group sizes). Group sizes are single-source sizing: adapters should size the control, static addon and joined button together, and preserve select chevron inline-end padding |
| `ui-checkbox` | `--ui-check-size`, `--ui-check-mark` |
| `ui-radio` | `--ui-radio-size` (default `1.125rem`), `--ui-radio-dot` (dot color, default `--ui-on-c`), `--ui-radio-dot-size` (default `0.5em`) |
| `ui-table` | `--ui-table-pad-x`, `--ui-table-pad-y` (density), `--ui-table-head-bg`, `--ui-table-head-fg`, `--ui-table-stripe` (zebra under `ui-soft`), `--ui-table-row-hover`, `--ui-table-border`. Row states (`aria-selected`, `data-dragging`) and the `data-sticky="column"` first column draw from `--ui-c-text` and `--ui-table-border` — adapters restyle those tokens, not the selectors. A header row with its own colour: set `--ui-table-head-bg` on that `tr` to the same colour, so its cells do not paint over it |
| `ui-table-sort`, `ui-drag-handle`, `ui-drop-indicator` | No hooks: the sort carets and drop rule use `currentColor` / `--ui-c-text`, the handle dots use `currentColor` |
| `ui-accordion` | `--ui-accordion-pad-x`, `--ui-accordion-pad-y` (trigger and panel padding; sizes set them), `--ui-accordion-border`, `--ui-accordion-hover` (trigger hover fill), `--ui-accordion-soft-bg` (list fill under `ui-soft`). For headless libraries: `--ui-accordion-border-w`, `--ui-accordion-radius`, `--ui-accordion-overflow` and `--ui-accordion-chevron` (`none` removes the CSS chevron) |
| `ui-collapsible` | `--ui-collapsible-pad-x`, `--ui-collapsible-pad-y` (trigger and panel padding; sizes set them), `--ui-collapsible-border` (box border, default `--ui-border`), `--ui-collapsible-hover` (trigger hover fill). Nest the open-state colour under `[open] > .ui-collapsible-trigger` and `[aria-expanded="true"]` when you restyle it. For headless libraries: `--ui-collapsible-border-w`, `--ui-collapsible-radius`, `--ui-collapsible-overflow` and `--ui-collapsible-chevron` (`none` removes the CSS chevron) |
| `ui-tag` | `--ui-tag-radius` (corner radius, default three quarters of `--ui-radius`). Intents, styles and sizes set the colours and padding; restyle the remove button through `ui-tag-remove` |
| `ui-combobox` | `--ui-combobox-border` (popup border, default `--ui-border`), `--ui-combobox-shadow`, `--ui-combobox-hover` (highlighted option fill), `--ui-combobox-max-h` (popup height, default `16rem`), `--ui-combobox-gap` (field to popup distance), `--ui-combobox-z` (popup stacking). Restyle the field through the `ui-select` look, which it shares |
| `ui-progress` | `--ui-progress-h` (height; sizes set it), `--ui-progress-track` (track fill), `--ui-progress-bar` (bar colour, default `--ui-c-text` so intents tint it), `--ui-progress-border` (track outline under `ui-outline`) |
| `ui-tooltip` | `--ui-tooltip-bg`, `--ui-tooltip-fg` (override the intent-driven fill and text), `--ui-tooltip-gap` (distance from the anchor), `--ui-tooltip-arrow` (arrow size, `0` removes it), `--ui-tooltip-max-w`, `--ui-tooltip-fs`, `--ui-tooltip-pad-x`, `--ui-tooltip-pad-y` (sizes set the last three) |
| `ui-command` | `--ui-command-w` (width; sizes set it), `--ui-command-max-h` (list maximum height), `--ui-command-border`, `--ui-command-shadow`, `--ui-command-hover` (the highlighted item fill, also used on hover) |
| `ui-toggle` | `--ui-toggle-border` (unpressed border, default `--ui-border`), `--ui-toggle-hover` (unpressed hover fill). A pressed toggle reads the intent variables (`--ui-c-soft`, `--ui-c-soft-fg`, `--ui-c-border`); pin those if the soft tint does not suit your palette |
| `ui-toggle-group` | `--ui-toggle-group-radius` (the outer corners of the joined row) |
| `ui-hover-card` | `--ui-hover-card-gap` (distance from the anchor), `--ui-hover-card-shadow`, `--ui-hover-card-w` and `--ui-hover-card-pad` (sizes set the last two). The card is a surface: restyle it with `background-color`, `border-color` and `color` on `ui-hover-card-content`, not with a hook |
| `ui-toast` | `--ui-toast-w` (toast width, default `22rem`), `--ui-toast-gap` (stack gap), `--ui-toast-shadow`, `--ui-toast-offset` (distance from the viewport edge), `--ui-toast-edge` (border colour; intents set it), `--ui-toast-fs`, `--ui-toast-pad-x`, `--ui-toast-pad-y` (sizes set the last three). Set `data-placement="custom"` on `ui-toast-region` when a library positions the viewport itself |
| `ui-menu` | `--ui-menu-w` (minimum width, default `10rem`), `--ui-menu-max-h`, `--ui-menu-pad`, `--ui-menu-gap` (distance from the trigger, set on the dropdown or above), `--ui-menu-shadow`, `--ui-menu-z` (default `50`), `--ui-menu-fs`, `--ui-menu-item-py`, `--ui-menu-item-px` (sizes set these on the menu and on items) |
| `ui-menu-item` | `--ui-menu-item-hover-bg`, `--ui-menu-item-hover-fg` (hover, focus and `[data-highlighted]` tint and label) |
| `ui-list` | `--ui-list-bg`, `--ui-list-border`, `--ui-list-separator`, `--ui-list-radius`, `--ui-list-item-py`, `--ui-list-item-px`, `--ui-list-item-fs` (list sizes set the last three) |
| `ui-list-item` | `--ui-list-item-hover-bg`, `--ui-list-item-hover-fg`, `--ui-list-item-active-bg`, `--ui-list-item-active-fg`. The row also uses logical `border-inline-start` plus weight for active/current rows; keep that non-colour cue when remapping colours |
| `ui-stat` | `--ui-stat-gap`, `--ui-stat-label-color`, `--ui-stat-value-color`, `--ui-stat-value-size` (sizes set it), `--ui-stat-hint-color`. The component is typography only: do not add card chrome, trend intents or live-region behaviour in an adapter |
| `ui-empty` | `--ui-empty-pad` (sizes set it), `--ui-empty-gap`, `--ui-empty-max-w`, `--ui-empty-title-size`, `--ui-empty-description-color` |
| `ui-steps` | `--ui-steps-gap`, `--ui-step-marker-size` (sizes set it), `--ui-step-marker-bg`, `--ui-step-marker-border`, `--ui-step-current-bg`, `--ui-step-current-fg`, `--ui-step-completed-bg`, `--ui-step-completed-fg`, `--ui-step-line`, `--ui-step-completed-line`, `--ui-step-label-color`. Preserve the numeric/check-mark non-colour cues and logical connector direction |
| `ui-navbar` | `--ui-navbar-bg`, `--ui-navbar-border`, `--ui-navbar-h` (sizes set it), `--ui-navbar-max-w`, `--ui-navbar-pad-x`, `--ui-navbar-gap`, `--ui-navbar-brand-fs`, `--ui-navbar-brand-color`, `--ui-navbar-link-py`, `--ui-navbar-link-px` (sizes set them), `--ui-navbar-link-radius`, `--ui-navbar-link-hover-bg`, `--ui-navbar-link-active-color`, `--ui-navbar-link-active-line`. Preserve wrapping, logical action placement and the weight-plus-line current cue |
| `ui-scroll-area` | `--ui-scroll-area-bg` (the surface the edge hints fade into; keep it equal to the background behind the region), `--ui-scroll-area-thumb`, `--ui-scroll-area-track`, `--ui-scroll-area-size`, `--ui-scroll-area-edge`, `--ui-scroll-area-gap`. Keep the thumb visible on both surfaces |
| `ui-aspect-ratio` | `--ui-aspect-bg` (letterbox and placeholder colour), `--ui-aspect-radius`. The ratio itself (`--ui-aspect-ratio`, `--ui-aspect-w`, `--ui-aspect-h`) belongs to the consumer, so do not set it in an adapter |
| `ui-carousel` | `--ui-carousel-control-size`, `--ui-carousel-control-bg` (set on `ui-carousel-prev` and `ui-carousel-next` as well), `--ui-carousel-dot-color`, `--ui-carousel-dot-active`, `--ui-carousel-dot-size`. Do not set `--ui-carousel-gap` or `--ui-carousel-peek`: layout is the consumer's |
| `ui-menubar` | `--ui-menubar-bg`, `--ui-menubar-border`, `--ui-menubar-fs` (sizes set it), `--ui-menubar-trigger-py`, `--ui-menubar-trigger-px` (sizes set them), `--ui-menubar-hover-bg`, `--ui-menubar-open-bg`. Keep the open caret, so the open state never depends on colour alone |
| `ui-avatar` | `--ui-avatar-size` (diameter; sizes set it), `--ui-avatar-bg`, `--ui-avatar-fg` |
| `ui-skeleton` | `--ui-skeleton-w`, `--ui-skeleton-h` (sizes set height on block/text and width on circle), `--ui-skeleton-bg`, `--ui-skeleton-radius`, `--ui-skeleton-border` (border shorthand, `none` removes it), `--ui-skeleton-shine` (the moving highlight, `none` removes it), `--ui-skeleton-animation` (`none` stops it) |
| `ui-spinner` | `--ui-spinner-size` (diameter; sizes set it), `--ui-spinner-width` (ring thickness), `--ui-spinner-color` (the arc), `--ui-spinner-track` (the rest of the ring) |
| `ui-popover` | `--ui-popover-w` (minimum width; sizes set it), `--ui-popover-max-w`, `--ui-popover-pad` (sizes set it), `--ui-popover-fs` (sizes set it), `--ui-popover-gap` (distance from the button), `--ui-popover-shadow` |
| `ui-kbd` | `--ui-kbd-bg` (key-cap fill), `--ui-kbd-radius`; sizes set padding and font size |
| `ui-separator` | `--ui-separator-color`, `--ui-separator-gap` |
| `ui-breadcrumb` | `--ui-breadcrumb-fs` (sizes set it), `--ui-breadcrumb-sep` (separator colour) |
| `ui-pagination` | `--ui-pagination-size` (item height and minimum width; sizes set it), `--ui-pagination-fs` (sizes set it); the current page reads `--ui-c` and `--ui-on-c` |
| `ui-slider` | `--ui-slider-fill` (filled percentage, set by the consumer), `--ui-slider-color` (thumb and fill; default `--ui-c-text` so intents tint it), `--ui-slider-track-bg`, `--ui-slider-track`, `--ui-slider-thumb` (sizes set the last two). Style the track and thumb for both `-webkit-slider-*` and `-moz-range-*`: the two selector lists cannot be combined in one rule |
| `ui-switch` | `--ui-switch-size` (height, default `1.25rem`; width is `1.75x`), `--ui-switch-track` (off colour, default a grey mixed from `--ui-surface-fg`), `--ui-switch-thumb` (thumb colour), `--ui-switch-pad` (thumb inset, default `2px`) |
| `ui-card` | `--ui-card-pad` (padding shared by header, body and footer, default `1.25rem`), `--ui-card-border` (border colour, default `--ui-border`; intents mix their colour into it) |
| `ui-modal` | `--ui-modal-w` (width of `ui-modal-box`, default `32rem`; `ui-sm` and `ui-lg` set `24rem` and `48rem`) |
| `ui-modal` (drawer) | `--ui-modal-w` (width of a side drawer, default `24rem`), `--ui-drawer-h` (maximum height of a top or bottom drawer, default `80%`) |
| `ui-tab` | `--ui-tab-py`, `--ui-tab-px`, `--ui-tab-fs`, `--ui-tab-radius` (shape); `--ui-tab-hover-bg`, `--ui-tab-active-fg`, `--ui-tab-active-bg`, `--ui-tab-active-line`, `--ui-tab-active-shadow` (the active tab) |
| `ui-input`, `ui-textarea`, `ui-select` | `--ui-field-focus-ring`: set to `none` to show focus by the border colour alone. Only do this if that colour change is at least 3:1 against the resting border. `none` is the only portable value: the default theme reads the token as an `outline` on keyboard focus, so a shadow value there removes the ring |
| `ui-field` | `--ui-field-gap` (stack gap, default `0.375rem`), `--ui-field-label`, `--ui-field-hint`, `--ui-field-error` (text colours; the error falls back to `--ui-danger-text`, then `--ui-danger`) |
| `ui-calendar` | `--ui-calendar-cell`, `--ui-calendar-fs` (sizes set them), `--ui-calendar-radius`, `--ui-calendar-range-bg`, `--ui-calendar-range-fg`, `--ui-calendar-today-ring`, `--ui-calendar-marker`, `--ui-calendar-outside-fg`, `--ui-calendar-nav-rot` (the chevron rotation; the default theme sets it for RTL), `--ui-calendar-week-w` (the week-number column), `--ui-calendar-preview-bg` (the hover preview band). Day states come from `aria-pressed`, `aria-current`, `data-range`, `data-outside` and `data-marker`, so adapters style those selectors rather than adding classes |
| `ui-rating` | `--ui-rating-size` (sizes set it), `--ui-rating-fill` (default the intent text colour), `--ui-rating-empty` (unfilled star colour), `--ui-rating-dir` (fill direction; the default theme sets it for RTL). The read-only fill reads `--ui-rating-value` (0 to 5, set per element) and is a gradient, so adapters must keep `background-clip: text` or replace it in forced colours |
| `ui-tree` | `--ui-tree-item-py`, `--ui-tree-item-fs` (sizes set them), `--ui-tree-item-px`, `--ui-tree-indent`, `--ui-tree-line` (connector colour under `data-connectors`), `--ui-tree-hover-bg` (row hover), `--ui-tree-chevron` (closed chevron rotation; the default theme sets it for RTL). Rows use logical borders for the active bar |
| `ui-timeline` | `--ui-timeline-marker-size`, `--ui-timeline-gap`, `--ui-timeline-fs` (sizes set them), `--ui-timeline-line` (connector colour), `--ui-timeline-muted` (time and body text), `--ui-timeline-marker-bg` (overrides the intent colour on `ui-timeline-marker`). Alternate and horizontal layouts keep the logical placement, so do not replace their grid or flex rules with physical sides |
| `ui-dropzone` | `--ui-dropzone-border`, `--ui-dropzone-bg`, `--ui-dropzone-gap`, `--ui-dropzone-radius`, `--ui-dropzone-drag-bg`, `--ui-dropzone-drag-border`, `--ui-dropzone-invalid` (falls back to `--ui-danger-text`, then `--ui-danger`), `--ui-dropzone-pad` and `--ui-dropzone-min-h` (sizes set them). Keep the boundary at 3:1 or stronger against the surface, because it is the only cue that the area is a target |
| `ui-editor` | `--ui-editor-toolbar-bg` and `--ui-editor-toolbar-border` (on `ui-editor-toolbar`); the frame reads `--ui-c` (focus ring, set by intents) and `--ui-danger-text`, then `--ui-danger`, for the invalid boundary. Keep the focus boundary at 3:1 or stronger against the surface |
| `ui-editor-content` | `--ui-editor-min-h` (default `8rem`), `--ui-editor-max-h` (default none), `--ui-editor-pad-y` and `--ui-editor-pad-x` (padding), `--ui-editor-caret` (caret colour, default the surface text), `--ui-editor-selection` (selection background). The placeholder reads the surface text at 66% and must keep 4.5:1 against the surface |
| `ui-prose` | `--ui-prose-w` (measure, default `75ch`), `--ui-prose-link` (link colour; intents set it, falling back to `--ui-primary-text`, then `--ui-primary`), `--ui-prose-quote-border` (block quote rule). Code reads `--ui-font-mono`, falling back to the system monospace stack. Links need 4.5:1 against the surface in every skin |
| `ui-time-picker` | `--ui-time-picker-opt`, `--ui-time-picker-h`, `--ui-time-picker-col-w`, `--ui-time-picker-fs` (sizes set them), `--ui-time-picker-radius` (row and column corners). Option selection reads `aria-selected` and `ui-active`, disabled rows `aria-disabled` and `ui-disabled` |
| `ui-time-picker-column` | No hooks: the column is a scroll container. Restyle the scrollbar with `scrollbar-color` if needed |
| `ui-time-picker-option` | No hooks: states are `aria-selected`, `aria-disabled` and `ui-active` / `ui-disabled`. Pin the selected colours with `--ui-c` and `--ui-on-c` |
| `ui-calendar-select` | No hooks: a native select sized by `--ui-calendar-fs` and `--ui-calendar-radius` from the calendar |
| `ui-calendar-footer` | No hooks: the top rule uses `--ui-border` |

`ui-radio` and `ui-checkbox` also match `[aria-checked]` (headless
libraries), so nest your checked-state overrides under the same
selector the default theme uses, for example
`'&:checked, &[aria-checked="true"]'`.

`ui-switch` also matches `[aria-checked="true"]` (for `<button role="switch">`);
nest checked overrides under `'&:checked, &[aria-checked="true"]'`. The thumb
travels with `margin-inline-start`, so keep any new positioning logical
(RTL-safe).

`ui-file`, `ui-input`, `ui-textarea` and `ui-select` style `[aria-invalid="true"]` inside
their `base` (it sets `--ui-field-c` and `border-color` to `--ui-danger`); if
your adapter replaces `border-color` there, keep reading `--ui-field-c`. Pin
`--ui-danger-text` when your danger colour is too light or too dark to read as
text (the daisyUI adapter does).

## Overriding means repainting

Adapter rules are deep-merged over the default theme, and the merge can
only add or replace values. It cannot delete them: an empty rule such as
`"&:hover": {}` does **not** clear the default theme's hover rule.

To remove an inherited effect, repaint the property to its neutral value
instead: `"border-bottom": "0"`, `"border-color": "transparent"`,
`"box-shadow": "none"`, `"background-color": "transparent"`. The shadcn
tabs do this.

The same applies to the solid look. "No style class" *is* the solid
variant, so a system whose canonical variant is soft should repaint
`base`; true solid then becomes unreachable for that component.

## `ui-resizable` hooks

| Component | Hooks |
|-----------|-------|
| `ui-resizable` | `--ui-resizable-hit` (handle thickness, set by the size modifiers; keep both sizes at 24px or more), `--ui-resizable-line` (the visible 1px rule), `--ui-resizable-line-color` (idle rule), `--ui-resizable-active-color` (hover, focus and dragging), `--ui-resizable-grip` (optional `data-grip` dots), `--ui-resizable-drag-bg` (handle fill during hover/drag), `--ui-resizable-gap` (space between panels), `--ui-resizable-border` and `--ui-resizable-radius` (the `ui-outline` panel border), `--ui-resizable-panel-bg` and `--ui-resizable-pad` (panel surface). Keep the logical `inset-inline-start` rule for the vertical separator and the logical `inset-block-start` rule for the horizontal one; RTL must not need a second selector. The consumer owns `--ui-resizable-min`, `--ui-resizable-max` and the per-panel `--ui-resizable-size`. |
