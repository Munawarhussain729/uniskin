# @uniskin/daisyui

The daisyUI look for [uniskin](https://www.npmjs.com/package/uniskin): the
`ui-*` class vocabulary styled from your live daisyUI theme variables, as pure
CSS.

```css
@import "tailwindcss";
@plugin "daisyui";
@plugin "uniskin" { adapter: "daisyui"; }
```

```html
<button class="ui-button ui-primary">Save</button>
<button class="ui-button ui-danger ui-outline">Delete</button>
```

## Install

```sh
npx uniskin init --adapter daisyui --yes
```

or by hand:

```sh
npm install uniskin @uniskin/daisyui daisyui
```

and add the two `@plugin` lines shown above to your Tailwind v4 entry CSS.
`daisyui` is an optional peer dependency: the adapter uses the live daisyUI
theme variables when they are present, and sensible fallbacks when they are
not.

Requires **tailwindcss 4.3.3 or newer** and the `uniskin` core package.

**1.0:** stable under semver; this adapter depends on a compatible 1.x
version of `uniskin` as a peer.

## What you get

- Every uniskin component restyled from daisyUI's theme tokens: the whole vocabulary,
  from buttons and form controls to tables, accordions, tooltips, toasts, menus,
  pagination and sliders.
- Your daisyUI themes apply automatically: tokens re-resolve on every
  `[data-theme]` element, so switching themes just works.
- Form-control boundaries, button foregrounds and error text tuned to meet
  WCAG contrast (3:1 for borders, 4.5:1 for text).
- Anything this adapter doesn't override falls back to the uniskin default
  skin, so the whole vocabulary always works.
- `ui-file` follows `file-input` geometry, including ghost and size variants.
- `ui-button-group` follows `join` geometry horizontally and vertically while keeping state on the child buttons.
- `ui-input-group` follows `join` geometry for inputs, selects and buttons; static addons use the matching input surface.
- `ui-list` follows `list`/`list-row` geometry with a stepped base-surface hover and bordered rounded rows.
- `ui-stat` follows `stat`/`stat-title`/`stat-value`/`stat-desc` typography for one statistic.
- `ui-empty` uses centred hero-like typography with a muted description and wrapped actions.
- `ui-steps` follows `steps`/`step` geometry while keeping Uniskin’s numeric and check-mark cues.
- `ui-navbar` follows `navbar` and horizontal `menu` geometry with base-surface treatments and theme-accented current links.

## Customise

Write your own adapter on top of this one. See the uniskin
[adapter guide](https://github.com/Munawarhussain729/uniskin/blob/main/docs/writing-adapters.md)
and the [vocabulary reference](https://github.com/Munawarhussain729/uniskin/blob/main/docs/vocabulary.md).

## License

MIT
