# Getting started

This guide takes a fresh Tailwind CSS v4 project to a styled `ui-button` in
one CSS file. Verified end-to-end against tailwindcss **4.3.5** (any 4.x ≥
**4.3.3** works — see [Compatibility](#compatibility)).

## Prerequisites

- A project using **tailwindcss ≥ 4.3.3** (v4 plugin API; this does not work
  on Tailwind v3).
- A CSS entry file compiled by Tailwind — via `@tailwindcss/cli`, Vite
  (`@tailwindcss/vite`), or your framework's Tailwind integration.

## 1. Install

```sh
pnpm add uniskin            # core plugin + built-in default skin
pnpm add @uniskin/shadcn    # optional: shadcn/ui skin
pnpm add @uniskin/daisyui   # optional: daisyUI skin
pnpm add @uniskin/bootstrap  # optional: Bootstrap 5.3 skin
pnpm add @uniskin/flowbite   # optional: Flowbite skin
pnpm add @uniskin/radix      # optional: Radix Themes skin
```

Only `uniskin` is required. `@uniskin/daisyui` works standalone — installing
the `daisyui` package itself is optional and only needed if you want the
adapter to follow your active daisyUI theme (it maps onto daisyUI's
`--color-*` variables; without it, bundled fallbacks render the daisyUI
light look). `@uniskin/bootstrap` also works standalone: it carries
Bootstrap's own values and follows `--bs-*` and `data-bs-theme` when
Bootstrap's stylesheet is loaded too.

## 2. Enable the plugin

In your Tailwind entry CSS:

```css
@import "tailwindcss";
@plugin "uniskin" { adapter: "shadcn"; }
```

`adapter` accepts:

- `"default"` — the built-in skin (also the value when the option is omitted);
- `"shadcn"`, `"daisyui"`, `"bootstrap"`, `"flowbite"` or `"radix"` — the published adapters;
- any package name — shorthand resolves `@uniskin/name`,
  `uniskin-adapter-name`, then `name`;
- a path like `"./my-adapter.js"` — resolved **relative to the stylesheet
  that declares `@plugin`**, not the project root.
- a path to a declarative JSON theme like `"./my-theme.json"` — data only, validated
  against `uniskin/adapter.schema.json`; see [Writing a Uniskin adapter](writing-adapters.md#declarative-json-adapters).

That's it — markup needs nothing else:

```html
<button class="ui-button ui-primary ui-outline ui-sm">Save</button>
```

Classes are emitted on demand from Tailwind's automatic content detection.
If your templates live in a file type Tailwind doesn't scan, add an explicit
[`@source`](https://tailwindcss.com/docs/functions-and-directives#source-directive).

## 3. Options

```css
@plugin "uniskin" {
  adapter: "daisyui";
  prefix: "uk";        /* uk-button, uk-input, … */
  dark: "media";       /* "media" (default) | "class" | false */
  debug: false;        /* true: list every default-style fallback */
}
```

| Option | Values | Effect |
|---|---|---|
| `adapter` | `"default"`, package name, or path | Which skin to use; everything the adapter omits falls back to the default theme. |
| `prefix` | string, default `"ui"` | Namespaces every class: `prefix: "uk"` → `uk-button`. |
| `dark` | `"media"` (default), `"class"`, `false` | How dark-mode tokens are emitted (below). |
| `debug` | `true`, `false` (default) | Print the full list of modifier combinations an adapter leaves to the default style. Also enabled by `UNISKIN_DEBUG=1`. Built-in adapters are otherwise silent; other adapters print one summary line. |

### Dark mode

The skin emits dark design tokens under `.dark` and `[data-theme="dark"]`
selectors, so both class-based and attribute-based theme toggles work:

- `"media"` (default): dark tokens also apply inside
  `@media (prefers-color-scheme: dark)` — opt out per user by adding
  `.light` / `[data-theme="light"]` to `<html>`.
- `"class"`: only `.dark` / `[data-theme="dark"]` — you toggle it yourself.
- `false`: no dark tokens at all.

A minimal class toggle:

```js
document.documentElement.classList.toggle("dark", wantsDark);
document.documentElement.dataset.theme = wantsDark ? "dark" : "light";
```

### Primary colour

```css
@plugin "uniskin" { primary: #7c3aed; }
```

Foreground, hover, soft and focus ring follow it. The text colour on it is
white when white reaches WCAG AA (4.5:1), otherwise white or black, whichever
contrasts more. This can be surprising: `primary: #2275FC` gets **black** text,
because white on that blue is 4.18:1 and black is 5.02:1. To keep white, set it
yourself (knowing normal-size text then misses AA), or darken the blue:

```css
@plugin "uniskin" { primary: #2275FC; primary-foreground: #fff; }
```

`uniskin init --primary` prints the colour it picked and both ratios.

### Overriding with Tailwind utilities

A utility beats the component's own rules, **including hover and active**. So
`ui-button ui-primary bg-blue-600` stays the same blue on hover: CSS cannot
derive a shade from a colour that another class set. Say what hover should be:

```html
<button class="ui-button ui-primary bg-blue-600 hover:bg-blue-700">Save</button>
<button class="ui-button ui-primary bg-blue-600 hover:brightness-90 active:brightness-75">Save</button>
```

### Themes set on a wrapper

If variables such as `--primary` are set on a wrapper instead of `:root`, add
`data-ui-theme` to that element. With a custom `prefix` the attribute is
`data-<prefix>-theme` (`prefix: "uk"` → `data-uk-theme`).

### A custom intent

To colour a button something other than the seven intents, set the composition
variables from an `@utility`:

```css
@utility intent-brand {
  --ui-c: hsl(var(--brand));                /* fill and border */
  --ui-on-c: hsl(var(--brand-foreground));  /* text on the fill */
  --ui-c-text: var(--ui-c);                 /* outline and ghost text */
  --ui-c-soft: color-mix(in oklab, var(--ui-c) 14%, var(--ui-surface));
  --ui-c-soft-fg: color-mix(in oklab, var(--ui-c) 80%, var(--ui-surface-fg));
}
```

```html
<button class="ui-button intent-brand">Details</button>
```

Hover follows `--ui-c`. Use `@utility`, not a class in `@layer components`,
which would lose to the component. Some skins colour a style themselves
(shadcn's outline and ghost stay neutral). The `--ui-c*` variables are
[internal](stability.md#what-is-not-stable) and may change in a minor.

Do not combine `@plugin "uniskin"` with Tailwind's `important` flag
(`@import "tailwindcss" important`). The flag marks every declaration a
plugin emits `!important`; for `!important` rules the cascade reverses the
layer order, so the component's rules then *beat* your utilities — and
inline `style` attributes stop working entirely. `important` is a build
option plugins cannot see or undo; there is no compatible configuration.
(Forced-colors rules are unaffected: they are emitted outside candidate
output and keep working.)

### CSS linters

Linters that do not know Tailwind's `@plugin` flag its options as unknown
properties (Biome 1.9 `noUnknownProperty` flags `adapter`, `dark`, `primary`
and `primary-foreground`). Turn the rule off for your Tailwind entry file in
`biome.json`:

```json
{
  "overrides": [
    {
      "include": ["**/globals.css"],
      "linter": { "rules": { "correctness": { "noUnknownProperty": "off" } } }
    }
  ]
}
```

Biome 2 renamed `include` to `includes`.

## 4. A first page

States double as the native attributes — prefer the attribute so the state
is both styled and announced:

```html
<button class="ui-button ui-primary">Save</button>
<button class="ui-button ui-primary" disabled>Can't click</button>
<button class="ui-button ui-secondary" aria-busy="true">Loading</button>

<input class="ui-input" placeholder="Email" aria-label="Email" />
```

Tabs and modal style the semantics you provide — `role`/`aria-selected` on
tabs, a native `<dialog>` for the modal (free Esc-close and focus
containment):

```html
<div class="ui-tabs" role="tablist">
  <button class="ui-tab" role="tab" aria-selected="true">General</button>
  <button class="ui-tab" role="tab" aria-selected="false">Billing</button>
</div>

<button id="open" class="ui-button ui-primary">Open</button>
<dialog class="ui-modal" aria-label="Confirm">
  <div class="ui-modal-box">
    <form method="dialog"><button class="ui-button ui-danger">OK</button></form>
  </div>
</dialog>
<script>open.onclick = () => document.querySelector(".ui-modal").showModal()</script>
```

The full vocabulary and per-component accessibility requirements (e.g.
roving tabindex / arrow keys for real tablists) are in
[docs/vocabulary.md](vocabulary.md).

## Compatibility

**tailwindcss ≥ 4.3.3.** Older 4.x releases compile but are unsupported:
they serialize plugin utilities differently, and 4.0.0 does not forward the
`@plugin` source location uniskin needs to resolve relative adapter paths.
Tailwind's `important` flag is not supported — see
[Overriding with Tailwind utilities](#overriding-with-tailwind-utilities).

## Troubleshooting

**`Error: [uniskin] Could not resolve adapter "…"`** — a path adapter is
resolved relative to the stylesheet that declares `@plugin`, not the project
root. If your entry CSS lives in `styles/`, `"./my-adapter.js"` must be
`styles/my-adapter.js` (or use `"../my-adapter.js"` for the root). A bare
name resolves `@uniskin/name`, `uniskin-adapter-name`, `name` in that order —
check the package is actually installed.

**`[uniskin] adapter "…" does not define: …`** — a dev-build warning listing
the slots the adapter doesn't cover. It's informational: those components
fall back to the default skin. It is not printed in production builds.

**Classes missing from the output** — `ui-*` classes are emitted only for
markup Tailwind scans. Confirm the file type is covered by automatic content
detection or add `@source`.

**Tailwind v3 / < 4.3.3** — `@plugin` options and the resolution behaviour
above require Tailwind v4.3.3+.

**Utilities and inline styles no longer override `ui-*` chrome** — the
stylesheet was built with Tailwind's `important` flag, which marks plugin
declarations `!important` and reverses the override contract. Remove the
flag; uniskin cannot opt out of it from inside the plugin.

## Next steps

- [docs/vocabulary.md](vocabulary.md) — every class, modifier and a11y note.
- [docs/writing-adapters.md](writing-adapters.md) — write your own skin.
