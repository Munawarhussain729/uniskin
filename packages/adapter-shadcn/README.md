# @uniskin/shadcn

The shadcn/ui look for [uniskin](https://www.npmjs.com/package/uniskin): the
`ui-*` class vocabulary styled like shadcn/ui, as pure CSS. No React, no
Radix, no JavaScript.

```css
@import "tailwindcss";
@plugin "uniskin" { adapter: "shadcn"; }
```

```html
<button class="ui-button ui-primary">Save</button>
<button class="ui-button ui-danger ui-outline">Delete</button>
```

## Install

```sh
npx uniskin init --adapter shadcn --yes
```

or by hand:

```sh
npm install uniskin @uniskin/shadcn
```

and add the `@plugin` line shown above to your Tailwind v4 entry CSS.

Requires **tailwindcss 4.3.3 or newer** and the `uniskin` core package.

**1.0:** stable under semver; this adapter depends on a compatible 1.x
version of `uniskin` as a peer.

## What you get

- Every uniskin component restyled with shadcn's neutral palette, radius and
  focus ring: the whole vocabulary,
  from buttons and form controls to tables, accordions, tooltips, toasts, menus,
  pagination and sliders.
- A dark palette, active with `.dark`, `[data-theme="dark"]` or
  `prefers-color-scheme: dark`.
- Form-control boundaries and error text tuned to meet WCAG contrast
  (3:1 for borders, 4.5:1 for text).
- Anything this adapter doesn't override falls back to the uniskin default
  skin, so the whole vocabulary always works.
- `ui-file` follows the shadcn file-input geometry and strengthens the native selector button fill for a clear click target.
- `ui-button-group` follows ButtonGroup geometry with one shared shadow, joined radii and an unclipped focus ring.
- `ui-input-group` follows InputGroup geometry with muted addons, joined controls and unclipped button focus rings.
- `ui-list` follows the shadcn Item/ItemGroup row pattern with accent hover and compact density.
- `ui-stat` follows shadcn dashboard-card typography with a muted label, bold value and small hint.
- `ui-empty` follows `Empty`/`EmptyTitle`/`EmptyDescription` centred typography with actions in a wrapped row.
- `ui-steps` uses compact connected circles with muted upcoming labels and accent current/completed markers.
- `ui-navbar` follows the shadcn site header/NavigationMenu composition with a bordered bar, muted links, accent hover and a clear inset current mark.

## Customise

Override any token in your own CSS, or write your own adapter on top of this
one. See the uniskin
[adapter guide](https://github.com/Munawarhussain729/uniskin/blob/main/docs/writing-adapters.md)
and the [vocabulary reference](https://github.com/Munawarhussain729/uniskin/blob/main/docs/vocabulary.md).

## License

MIT
