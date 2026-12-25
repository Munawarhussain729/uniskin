# Uniskin

One class vocabulary, swappable Tailwind CSS v4 skins.

[![npm](https://img.shields.io/npm/v/uniskin?label=npm)](https://www.npmjs.com/package/uniskin) [![license](https://img.shields.io/npm/l/uniskin)](LICENSE)

**1.0 is out.** The class vocabulary, the plugin options, the adapter interface and the CLI are stable under semver; breaking them needs 2.0. See the [stability and support policy](docs/stability.md) and, if you are coming from 0.x, [upgrading to 1.0](docs/migrating.md).

The npm badge shows the latest published release; `main` — and the docs in
this repo — may describe unreleased work. [docs/roadmap.md](docs/roadmap.md)
tracks which version is published and which is still on main.

**[Live demo](https://uniskin-css.vercel.app)** · **[Skin builder](https://uniskin-css.vercel.app/builder/)** · [npm](https://www.npmjs.com/package/uniskin) · [Docs](docs/getting-started.md) · [Changelog](packages/uniskin/CHANGELOG.md)

![The same Project settings markup rendered by the default, shadcn and daisyUI adapters](docs/assets/social-preview.png)

Write `ui-button ui-primary` once — in plain HTML, React, Vue, PHP,
anything. Pick an "adapter" in your CSS to decide how it looks: the
built-in default; a shadcn/ui, daisyUI, Bootstrap, Flowbite or Radix Themes
look; or your own. Switching adapters requires **zero markup changes**.
Output is CSS only — no runtime JavaScript. The repo also contains an
experimental `@uniskin/react` component package — a 0.x line outside the
1.x stability/release contract, preparing for its first npm publish.

```css
@import "tailwindcss";
@plugin "uniskin" { adapter: "shadcn"; }   /* or "daisyui", "bootstrap", "flowbite", "radix", or "./my-adapter.js" */
```

```html
<button class="ui-button ui-primary ui-outline ui-sm">Save</button>
```

## Quick start

```sh
pnpm add uniskin            # core plugin + built-in default skin
pnpm add @uniskin/shadcn    # optional adapter
pnpm add @uniskin/daisyui   # optional adapter
pnpm add @uniskin/bootstrap  # optional adapter
pnpm add @uniskin/flowbite   # optional adapter
pnpm add @uniskin/radix      # optional adapter
```

Then in your Tailwind v4 entry CSS, add the `@plugin` line shown above — or let
the CLI do both steps: `npx uniskin init` (see [docs/cli.md](docs/cli.md)).
See [docs/getting-started.md](docs/getting-started.md) for the full guide —
install, adapters, `prefix`, dark mode and troubleshooting.

Compatibility: **tailwindcss ≥ 4.3.3** — verified in CI against 4.3.3 (the
oldest supported 4.x), the version pinned in this repo, and `latest`.
Older 4.x releases compile but are not supported: they serialize plugin
utilities differently, and 4.0.0 does not forward the `@plugin` source
location uniskin uses to resolve relative adapter paths.

Uniskin classes are emitted on demand from Tailwind's automatic content
detection — the same scanning that finds `p-4` finds `ui-button`, in any
file type it scans (HTML, JSX, Vue, PHP, …). If you keep templates in a
file type Tailwind doesn't scan, add an explicit
[`@source`](https://tailwindcss.com/docs/functions-and-directives#source-directive).

## Vocabulary (v1.41)

Prefix is `ui-` by default; change it with `prefix: "uk"` → `uk-button`.

| Kind       | Classes |
|------------|---------|
| Components | `ui-button`, `ui-button-group`, `ui-toggle`, `ui-toggle-group`, `ui-command`, `ui-link`, `ui-file`, `ui-input`, `ui-textarea`, `ui-select`, `ui-input-group`, `ui-checkbox`, `ui-radio`, `ui-switch`, `ui-field`, `ui-card`, `ui-badge`, `ui-alert`, `ui-modal`, `ui-tabs`, `ui-table`, `ui-accordion`, `ui-collapsible`, `ui-progress`, `ui-tooltip`, `ui-toast`, `ui-dropdown`, `ui-menu`, `ui-list`, `ui-stat`, `ui-empty`, `ui-steps`, `ui-navbar`, `ui-avatar`, `ui-skeleton`, `ui-skeleton-text`, `ui-skeleton-circle`, `ui-spinner`, `ui-popover`, `ui-hover-card`, `ui-kbd`, `ui-separator`, `ui-breadcrumb`, `ui-pagination`, `ui-slider`, `ui-scroll-area`, `ui-aspect-ratio`, `ui-carousel`, `ui-menubar`, `ui-calendar`, `ui-rating`, `ui-tree`, `ui-timeline`, `ui-dropzone`, `ui-resizable`, `ui-chart-legend`, `ui-chart-tooltip`, `ui-editor`, `ui-prose`, `ui-time-picker`, `ui-tag`, `ui-combobox`, `ui-input-otp`, `ui-sidebar`, `ui-progressbar`, `ui-navigation-menu`, `ui-tooltip-surface`, `ui-popover-surface` |
| Parts      | `ui-input-addon`, `ui-field-label`, `ui-field-hint`, `ui-field-error`, `ui-card-header`, `ui-card-body`, `ui-card-footer`, `ui-modal-box`, `ui-tab`, `ui-table-wrap`, `ui-table-sort`, `ui-drag-handle`, `ui-drop-indicator`, `ui-accordion-item`, `ui-accordion-trigger`, `ui-accordion-panel`, `ui-collapsible-trigger`, `ui-collapsible-panel`, `ui-hover-card-content`, `ui-command-input`, `ui-command-list`, `ui-command-group`, `ui-command-heading`, `ui-command-item`, `ui-command-shortcut`, `ui-command-empty`, `ui-tooltip-anchor`, `ui-toast-region`, `ui-menu-item`, `ui-menu-label`, `ui-menu-separator`, `ui-list-item`, `ui-stat-label`, `ui-stat-value`, `ui-stat-hint`, `ui-empty-title`, `ui-empty-description`, `ui-empty-actions`, `ui-step`, `ui-navbar-inner`, `ui-navbar-brand`, `ui-navbar-nav`, `ui-navbar-link`, `ui-navbar-actions`, `ui-pagination-item`, `ui-carousel-track`, `ui-carousel-slide`, `ui-carousel-prev`, `ui-carousel-next`, `ui-carousel-dots`, `ui-carousel-dot`, `ui-menubar-trigger`, `ui-calendar-header`, `ui-calendar-title`, `ui-calendar-nav`, `ui-calendar-grid`, `ui-calendar-day`, `ui-rating-star`, `ui-tree-group`, `ui-tree-item`, `ui-timeline-item`, `ui-timeline-marker`, `ui-timeline-content`, `ui-timeline-time`, `ui-timeline-title`, `ui-timeline-body`, `ui-dropzone-icon`, `ui-dropzone-title`, `ui-dropzone-hint`, `ui-dropzone-input`, `ui-dropzone-file`, `ui-resizable-panel`, `ui-resizable-handle`, `ui-chart-swatch`, `ui-editor-toolbar`, `ui-editor-button`, `ui-editor-separator`, `ui-editor-content`, `ui-time-picker-column`, `ui-time-picker-option`, `ui-calendar-select`, `ui-calendar-footer`, `ui-tag-remove`, `ui-combobox-input`, `ui-combobox-trigger`, `ui-combobox-clear`, `ui-combobox-list`, `ui-combobox-option`, `ui-combobox-group`, `ui-combobox-heading`, `ui-combobox-empty`, `ui-input-otp-slot`, `ui-input-otp-separator`, `ui-sidebar-inset`, `ui-sidebar-header`, `ui-sidebar-footer`, `ui-sidebar-group`, `ui-sidebar-label`, `ui-progressbar-indicator`, `ui-navigation-list`, `ui-navigation-item`, `ui-navigation-trigger`, `ui-navigation-link`, `ui-navigation-content`, `ui-navigation-viewport`, `ui-navigation-indicator` |
| Intent     | `ui-primary`, `ui-secondary`, `ui-success`, `ui-warning`, `ui-danger`, `ui-info`, `ui-dark` |
| Style      | `ui-outline`, `ui-ghost`, `ui-soft` (`solid` is the default) |
| Size       | `ui-sm`, `ui-lg` (`md` is the default) |
| State      | `ui-disabled`, `ui-loading`, `ui-active` |

- Intents and styles combine freely: `ui-danger ui-outline`.
- Modifiers are emitted as compound selectors (`.ui-button.ui-primary`),
  never as global classes — `ui-outline` on a button and a card can look
  completely different.
- States also style the native equivalents: `ui-disabled` ⇔
  `:disabled`/`[aria-disabled="true"]`, `ui-loading` ⇔ `[aria-busy="true"]`,
  `ui-active` ⇔ `[aria-selected="true"]`/`[aria-pressed="true"]`.
- Every interactive component has `:focus-visible` styling.

Status: stable (1.0). The full vocabulary ships in the default skin. All five
built-in adapters restyle it and declare every component and every modifier
(`checkAdapter` reports 788 of 788); where the default look already fits a
skin, the adapter declares the slot and leaves it as it is.
Per-component markup, modifiers, native-attribute equivalents and accessibility notes: [docs/vocabulary.md](docs/vocabulary.md).
Coding assistants can read a compact version in this repo at [llms.txt](llms.txt) (generated — see `pnpm generate:llms`) or at [/llms.txt](https://uniskin-css.vercel.app/llms.txt) on the deployed site.
The same screen in HTML, React, Vue and Svelte: [docs/frameworks](docs/frameworks/README.md).

Notes:
- `ui-modal` works on a `<div>`, a `<dialog>` (`open` / `showModal()`) or a
  `:target`; add `ui-active` to show a plain `<div>`. Put `ui-modal-box` inside it.
- `ui-tabs` wraps `ui-tab` buttons; mark the current one with
  `aria-selected="true"` (or `ui-active`). Tabs styles: default underline,
  `ui-outline` boxed, `ui-soft` pill, `ui-ghost` text only.
- `ui-card` size (`ui-sm`/`ui-lg`) scales the padding of its header, body and footer.

## Fallback rule

Uniskin ships a complete built-in default style driven by `--ui-*` CSS
variables. An adapter overrides only what it supports; everything else
silently falls back to the default. Built-in adapters are silent; a custom
adapter gets a one-line summary of what falls back, and `debug: true` (or
`UNISKIN_DEBUG=1`) lists every slot.

## Porting an existing app (experimental)

[`@uniskin/adopt`](packages/adopt/README.md) reads a React app's `cva`
components and writes a skin that keeps their current look, then checks the
result in a browser. It is published as 0.x, outside the 1.x stability promise.

## Writing your own adapter

```ts
// my-adapter.ts
import { defineAdapter } from "uniskin/adapter";

export default defineAdapter({
  name: "acme",
  tokens: { "--ui-primary": "rebeccapurple" },
  components: {
    button: {
      base: { "border-radius": "999px" },
      styles: { outline: { "border-width": "2px" } },
    },
  },
});
```

```css
/* Loading a .ts adapter needs Node 22.18+; a .js one works on any Node 22 */
@plugin "uniskin" { adapter: "./my-adapter.ts"; }
```

Everything you omit falls back to the default theme. See
[docs/writing-adapters.md](docs/writing-adapters.md) for the full
interface and the `--ui-c` composition model.

## Pairing with JS behaviour

Uniskin is CSS-only. For interactive behaviour pair it with native
`<dialog>` (`ui-modal` styles it, and as a drawer with `data-placement`), native
`<details>` (`ui-accordion`, `ui-dropdown`), Alpine.js (`x-show` + `ui-*` classes),
or a headless library like Radix/Ark UI — their unstyled components take
`ui-*` classes directly.

## Repo layout

- `packages/uniskin` — the plugin, default theme, adapter interface
- `packages/adapter-shadcn`, `packages/adapter-daisyui`, `packages/adapter-bootstrap`, `packages/adapter-flowbite`, `packages/adapter-radix` — adapters
- `apps/site` — the home page and the skin builder
- `apps/playground` — Vite demo + manual test (`pnpm dev` in there)
- `docs/` — decisions, adapter guide, [stability and support policy](docs/stability.md), [upgrading to 1.0](docs/migrating.md)

## Development

```sh
pnpm install
pnpm -r build
pnpm -r test
cd apps/playground && pnpm dev
```

Contributing: see [CONTRIBUTING.md](CONTRIBUTING.md).
