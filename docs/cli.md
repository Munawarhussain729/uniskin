# Uniskin CLI

The `uniskin` package ships a small CLI. It has no runtime dependencies
(Node's built-in `util.parseArgs` and `readline` only) and is separate from
the Tailwind plugin entry: importing `uniskin` in your CSS never loads it.

```sh
npx uniskin init
npx uniskin new-adapter <name>
npx uniskin add <component>
npx uniskin snippets
npx uniskin check [paths...]
```

## `uniskin init`

Run it from the project (or workspace package) that owns the Tailwind
stylesheet.

1. **Checks Tailwind.** `tailwindcss` must be declared in the current
   `package.json` (or an ancestor one, for hoisted monorepos) and be
   `>= 4.3.3`. The installed version in `node_modules` wins over the declared
   range. Non-numeric ranges such as `latest` produce a warning and proceed.
2. **Finds the stylesheet.** Scans up to four directory levels (skipping
   `node_modules`, `dist`, dot-directories, ...) for a `.css` file containing
   `@import "tailwindcss"`. If several match, pass `--css <path>` (or pick one
   interactively).
3. **Picks the package manager** from the nearest lockfile, walking up:
   `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`/`bun.lockb`, `package-lock.json`;
   npm when none is found.
4. **Installs** only the packages not already declared, then
5. **Inserts** the `@plugin` line(s) after the last `@import` statement. Nothing
   else in the file is changed.

| `--adapter` | Packages | Lines added |
|---|---|---|
| `default` | `uniskin` | `@plugin "uniskin";` |
| `shadcn` | `uniskin`, `@uniskin/shadcn` | `@plugin "uniskin" { adapter: "shadcn"; }` |
| `daisyui` | `uniskin`, `@uniskin/daisyui`, `daisyui` | `@plugin "daisyui";` and `@plugin "uniskin" { adapter: "daisyui"; }` |
| `bootstrap` | `uniskin`, `@uniskin/bootstrap` | `@plugin "uniskin" { adapter: "bootstrap"; }` |
| `flowbite` | `uniskin`, `@uniskin/flowbite` | `@plugin "uniskin" { adapter: "flowbite"; }` |
| `radix` | `uniskin`, `@uniskin/radix` | `@plugin "uniskin" { adapter: "radix"; }` |

Flags:

- `--adapter <default|shadcn|daisyui|bootstrap|flowbite|radix>`: skip the prompt.
- `--primary <colour>`: add `primary` to the `@plugin` block. The foreground
  is computed for contrast when `--primary-foreground` is absent, and `init`
  prints both ratios.
- `--primary-foreground <colour>`: override the computed text colour on the
  primary; requires `--primary`.
- `--css <path>`: the stylesheet to edit.
- `--yes`, `-y`: never prompt; uses `default` when `--adapter` is absent and
  fails instead of asking which stylesheet to use.
- `--dry-run`: print the install command that would run and a diff of the
  stylesheet; change nothing.

Without a TTY, `--adapter` or `--yes` is required.

**Idempotent.** If the stylesheet already has `@plugin "uniskin"`, `init`
reports that and exits without installing or editing anything, even when you
request a different adapter: change an existing adapter by editing the line.
If install fails, the stylesheet is not touched.

`uniskin --version` (or `-v`) prints the installed version.

`add`, `snippets` and `check` are experimental: their flags may still change
(see [stability.md](./stability.md)).

## `uniskin add <component>`

Prints the documented markup for a component — the same snippet shown on the
docs site, extracted from [vocabulary.md](./vocabulary.md) — as a starting
point you paste into your markup or pipe into a file:

```sh
uniskin add combobox > src/components/combobox.html
```

- `uniskin add --list` prints every snippet id with its classes.
- The name works with or without the `ui-` prefix (`uniskin add modal` or
  `uniskin add ui-modal`).
- A part name prints the snippet that contains it: `uniskin add card-header`
  prints the `card` snippet.
- `--jsx` rewrites HTML/SVG attributes to their React JSX names (`class`/`for`,
  `tabindex`, `maxlength`, `colspan`, `autocomplete`, `contenteditable`,
  `datetime`, `inputmode`, `popovertarget`, `stroke-width` → `className`,
  `htmlFor`, `tabIndex`, `maxLength`, `colSpan`, `autoComplete`,
  `contentEditable`, `dateTime`, `inputMode`, `popoverTarget`, `strokeWidth`).
  It also converts inline styles to JSX objects, for example
  `style={{ "--ui-aspect-ratio": "4 / 3", maxWidth: "20rem" }}`.

## `uniskin snippets`

Writes `.vscode/uniskin.code-snippets`: one editor snippet per component, so
typing `ui-button` in a workspace file expands to the documented markup. The
file is workspace-level — VS Code picks it up automatically. Existing files
are never overwritten; `--stdout` prints the JSON instead (useful for other
editors or piping).

## `uniskin check [paths...]`

Scans `class`/`className` attributes (and the `{`…`}` forms) in HTML, JS/TS,
JSX, Vue, Svelte, Astro, MDX, PHP, Twig and ERB files for `ui-*` mistakes.
Names built at runtime (`ui-<?= $intent ?>`) are skipped. It looks for:

- classes that don't exist in the vocabulary (typos like `ui-primmary`);
- modifiers a component can't take (`ui-lg` on `ui-field`, `ui-loading` on
  `ui-table-sort`) — checked against the coverage matrix;
- modifier classes with no component class on the same element.

Exits 1 when any problem is found, or when there is no file to check, so it can run in CI. Flags:

- `paths`: files or directories (default: the current directory, recursively;
  `node_modules`, `dist`, build output and dot-directories are skipped).
- `--prefix <p>`: a custom class prefix (default `ui`).
- `--allow <cls,...>`: extra class names to accept, e.g. adapter variant
  classes like `ui-save`.

Note: the scan covers `class`/`className` attributes — classes assembled in
helpers (`cx("ui-button", …)`) are not visible to it.

## `uniskin new-adapter <name>`

Scaffolds `uniskin-adapter-<name>/` (a leading `uniskin-adapter-` in the name
is accepted) containing `package.json` and an ESM `index.js` that calls
`defineAdapter` with a token override and one component override, as described
in [writing-adapters.md](./writing-adapters.md). With `--file` it writes a
single `<name>.js` instead, for use as `adapter: "./<name>.js"`. Existing files
are never overwritten.
