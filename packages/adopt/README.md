# @uniskin/adopt

Ports an existing React app's `cva` component styles into a uniskin skin, so the
app keeps its look while its components use `ui-*` classes. Experimental: published as 0.x and outside the 1.x stability promise.

```sh
npm install -D @uniskin/adopt
npx playwright install chromium   # used by `check`
npx adopt scan .
```

## Commands

| Command | What it does |
| --- | --- |
| `scan <app>` | Lists `cva` components and their usages, labelled automatic, needs review or unsupported. |
| `generate <app> --out skin.mjs` | Writes the skin. For a Tailwind 3 app it also writes `skin.compat.css`. |
| `check <app> --out <dir>` | Renders every used case and reports how closely the skin matches the app as it is today. `--sample <n>` checks a subset. |
| `rewrite <app>` | Makes the components emit `ui-*` classes. Needs a clean git worktree; `--dry-run` prints the diff. |

`--components Button,Input` limits any command to those components.
`--map SheetContent=modal-box` maps a component name to a uniskin vocabulary
word (several pairs separated by commas). Every command takes it and reads the
same mapping, so `scan` reports exactly what `generate`, `check` and `rewrite`
will port.

## Moving a Tailwind 3 app

The order matters: `generate` and `check` read the app's installed Tailwind 3,
so run them before upgrading.

1. Commit the app, then run `generate` and `check`. Read `report.html`.
2. Run `rewrite --dry-run`, review the diff, then run `rewrite`.
3. Upgrade to Tailwind 4 and add `uniskin`.
4. Replace the content of the Tailwind entry stylesheet (move it to a `.css`
   file first if it is SCSS):

   ```css
   @import "tailwindcss";
   @config "./tailwind.config.ts";
   @plugin "uniskin" {
     adapter: ./skin.mjs;
   }
   @import "./skin.compat.css";
   ```

   Keep importing the app's other stylesheets as before, after this one.

   The `adapter` path is relative to this stylesheet. Any other stylesheet that
   uses `@apply` needs `@reference` pointing at this one as its first line.
   Point PostCSS at `@tailwindcss/postcss`.
   If the config has `darkMode: ["class"]`, change it to `darkMode: "class"`;
   Tailwind 4's types reject the first form.
5. Build the app and look at it.

`skin.compat.css` is the app's stylesheet as Tailwind 3 built it, without
utilities, plus Tailwind 3's default palette. It keeps the font, border colour,
control resets and theme variables that a direct Tailwind 4 build would change.

## Reading the report

A case is one component, props and `className` in one theme and direction. It
matches when computed styles are equal and under 0.5% of its pixels differ, at
rest, on hover and on keyboard focus.

## Limits

- Only `cva` components that map to a uniskin vocabulary word are ported. A
  component maps when its name is a vocabulary word (`Button` → `button`), when
  it is a common shadcn/Radix part in the built-in table, or when `--map` names
  it. The built-in table covers parts whose element is that vocabulary
  component, for example `DialogContent` → `modal-box`, `TooltipContent` →
  `tooltip-surface`, `PopoverContent` → `popover-surface`, `SelectTrigger` →
  `combobox-trigger`, `RadioGroupItem` → `radio`, `CircularProgress` →
  `progressbar`, `Label` → `field-label`, `Breadcrumbs` → `breadcrumb`,
  `Stepper` → `steps`, `Timeline*` → `timeline*`, `Accordion*` →
  `accordion*`, `DropdownMenu*` → `dropdown` / `menu*`, `Card*` → `card*`
  (see `PART_VOCABULARY` in `src/plan.ts`).
- Two components cannot take the same word. The most used one keeps it (file
  order on a tie) and the other is unsupported, with a note to map it with
  `--map`. Components with the same name in different files are told apart by
  import, but `--map` goes by name, so only one of them is ported. So
  `SheetContent` and `DialogContent` cannot both be ported: they share
  `modal-box`. A name that two `cva` styles in one file share, such as
  `Stepper` when the scan attributes two styles to it, is unsupported because the styles cannot be
  told apart.
- MUI, CSS modules and styled-components are reported as unsupported.
- Skin class names follow the component's own axes (`ui-color-danger`,
  `ui-variant-outline`), not uniskin's `ui-danger` and `ui-outline`, so another
  adapter cannot be swapped in without renaming.
- `generate` resolves conflicting classes as `tailwind-merge` does. If your
  `cn()` only joins strings, sizes and colours that override the base classes
  can come out differently; `check` shows which.
- Classes built at runtime are flagged, not guessed. Usages with a dynamic
  `className` are checked without it.
- A value read from a const object literal (`styles.key`, `styles["key"]`)
  resolves only when the object is fully literal, the name is never written to
  or passed on as a bare value anywhere in the scanned app, and it is not
  shadowed. Any other member read stays flagged.
- Classes a component adds outside `cva` stay in the component.
- A component with unconditional classes outside `cva`, or with non-literal
  class strings, is skipped by `rewrite` with a reason.
- Utilities that compile differently under Tailwind 4 keep their Tailwind 3
  rule in `skin.compat.css`, so `rounded-full` stays 9999px at usage sites.
  Utilities that rely on Tailwind's `--tw-*` variables are not pinned; they
  keep Tailwind 4's output. For example `border-700` does nothing in Tailwind 3
  and is a 700px border in Tailwind 4, and `bg-opacity-*` no longer exists.
  Search for these before upgrading.
