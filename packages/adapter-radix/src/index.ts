import { defineAdapter } from "uniskin/adapter";

/**
 * Radix Themes visual style for Uniskin: pure CSS, no React, no Radix
 * primitives, no `<Theme>` wrapper.
 *
 * Radix Themes colours come from 12-step scales (`--blue-1` .. `--blue-12`,
 * `--gray-1` .. `--gray-12`). Every colour here is `var(--<scale>-<step>)`
 * with the Radix value as the fallback, so loading Radix Themes' stylesheet
 * carries a customised scale through, and leaving it out still renders the
 * default Radix look. The steps keep their Radix roles: 3 for a soft
 * background, 9 for a solid fill, 10 for its hover, 11 for text, 12 for
 * high-contrast text, 7 for borders.
 *
 * Dark mode is Radix's own: `.dark`, `.dark-theme` (also
 * `[data-theme="dark"]` and `prefers-color-scheme`).
 *
 * Every component and every documented modifier is defined (see
 * `checkAdapter` in `uniskin/conformance`).
 */

const s = (scale: string, step: number, hex: string) => `var(--${scale}-${step}, ${hex})`;

/* ---- palette --------------------------------------------------------- */

const light = {
  /* solid fills: step 9, hover step 10. Radix's green and red step 9 are
     3.1:1 and 4.0:1 with white text, under 4.5:1, so those two use step 11 */
  "--ui-primary": s("blue", 9, "#3e63dd"),
  "--ui-primary-fg": "#fff",
  "--ui-secondary": s("violet", 9, "#6e56cf"),
  "--ui-secondary-fg": "#fff",
  "--ui-success": s("green", 11, "#218358"),
  "--ui-success-fg": "#fff",
  "--ui-warning": s("amber", 9, "#ffc53d"),
  "--ui-warning-fg": s("amber", 12, "#4f3422"),
  "--ui-danger": s("red", 11, "#ce2c31"),
  "--ui-danger-fg": "#fff",

  "--ui-primary-hover": s("blue", 10, "#3358d4"),
  "--ui-secondary-hover": s("violet", 10, "#654dc4"),
  "--ui-success-hover": s("green", 12, "#193b2d"),
  "--ui-warning-hover": s("amber", 10, "#ffba18"),
  "--ui-danger-hover": s("red", 12, "#641723"),

  /* soft: step 3 background, step 11 text */
  "--ui-primary-soft": s("blue", 3, "#edf2fe"),
  "--ui-primary-soft-fg": s("blue", 11, "#3a5bc7"),
  "--ui-secondary-soft": s("violet", 3, "#f4f0fe"),
  "--ui-secondary-soft-fg": s("violet", 11, "#6550b9"),
  "--ui-success-soft": s("green", 3, "#e6f6eb"),
  "--ui-success-soft-fg": s("green", 12, "#193b2d"),
  "--ui-warning-soft": s("amber", 3, "#fff7c2"),
  "--ui-warning-soft-fg": s("amber", 12, "#4f3422"),
  "--ui-danger-soft": s("red", 3, "#feebec"),
  "--ui-danger-soft-fg": s("red", 11, "#ce2c31"),

  /* each intent as text and as an outline: step 11 (amber's step 11 is the
     brown that stays legible) */
  "--ui-primary-text": s("blue", 11, "#3a5bc7"),
  "--ui-secondary-text": s("violet", 11, "#6550b9"),
  "--ui-success-text": s("green", 11, "#218358"),
  "--ui-warning-text": s("amber", 12, "#4f3422"),
  "--ui-danger-text": s("red", 11, "#ce2c31"),
  "--ui-primary-border": s("blue", 9, "#3e63dd"),

  "--ui-neutral": s("gray", 12, "#202020"),
  "--ui-neutral-fg": s("gray", 1, "#fcfcfc"),
  "--ui-neutral-soft": s("gray", 3, "#f0f0f0"),
  "--ui-neutral-soft-fg": s("gray", 12, "#202020"),

  "--ui-surface": "var(--color-panel-solid, #fff)",
  "--ui-surface-fg": s("gray", 12, "#202020"),
  "--ui-surface-muted": s("gray", 3, "#f0f0f0"),
  "--ui-border": s("gray", 6, "#d9d9d9"),
  "--ui-ring": s("blue", 9, "#3e63dd"),
  "--ui-radius": "var(--radius-3, 6px)",
  "--ui-font-sans":
    "var(--default-font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI (Custom)', Roboto, 'Helvetica Neue', 'Open Sans (Custom)', system-ui, sans-serif)",
  "--ui-text-sm": "var(--font-size-1, 12px)",
  "--ui-text-md": "var(--font-size-2, 14px)",
  "--ui-text-lg": "var(--font-size-3, 16px)",
  "--ui-overlay": "rgb(0 0 0 / 0.4)",
  "--ui-overlay-soft": "rgb(255 255 255 / 0.6)",
  "--ui-info": s("cyan", 11, "#107d98"),
  "--ui-info-fg": "#fff",
  "--ui-info-hover": s("cyan", 12, "#0d3c48"),
  "--ui-info-soft": s("cyan", 3, "#def7f9"),
  "--ui-info-soft-fg": s("cyan", 12, "#0d3c48"),
  "--ui-info-text": s("cyan", 11, "#107d98"),
  "--ui-info-border": s("cyan", 11, "#107d98"),
  "--ui-dark": s("gray", 12, "#202020"),
  "--ui-dark-fg": s("gray", 1, "#fcfcfc"),
  "--ui-dark-hover": s("gray", 11, "#646464"),
  "--ui-dark-soft": s("gray", 3, "#f0f0f0"),
  "--ui-dark-soft-fg": s("gray", 12, "#202020"),
  "--ui-dark-text": s("gray", 12, "#202020"),
  "--ui-dark-border": s("gray", 12, "#202020"),

  /* chart palette: the solid-accent step of eight scales — step 10 where
     step 9 sits under 3:1 on the panel (grass, cyan, teal) */
  "--ui-chart-1": s("indigo", 9, "#3e63dd"),
  "--ui-chart-2": s("grass", 10, "#3d9a50"),
  "--ui-chart-3": s("orange", 10, "#d74d09"),
  "--ui-chart-4": s("cyan", 10, "#0890b3"),
  "--ui-chart-5": s("crimson", 9, "#e93d82"),
  "--ui-chart-6": s("teal", 10, "#0d9b8a"),
  "--ui-chart-7": s("plum", 9, "#ab4aba"),
  "--ui-chart-8": s("brown", 10, "#9e7852"),
  "--ui-chart-muted": s("gray", 10, "#8b8d98"),
  "--ui-chart-grid": s("gray", 6, "#d9d9d9"),
};

const dark = {
  ...light,
  /* on the dark scales red and green step 9 take dark text instead */
  "--ui-primary": s("blue", 9, "#3e63dd"),
  "--ui-success": s("green", 9, "#30a46c"),
  "--ui-success-fg": s("green", 1, "#0e1512"),
  "--ui-danger": s("red", 10, "#ec5d5e"),
  "--ui-danger-fg": s("red", 1, "#191111"),
  "--ui-warning-fg": s("amber", 1, "#16120c"),

  "--ui-primary-hover": s("blue", 10, "#5472e4"),
  "--ui-secondary-hover": s("violet", 10, "#7d66d9"),
  "--ui-success-hover": s("green", 10, "#33b074"),
  "--ui-warning-hover": s("amber", 10, "#ffd60a"),
  "--ui-danger-hover": s("red", 9, "#e5484d"),

  "--ui-primary-soft": s("blue", 3, "#182449"),
  "--ui-primary-soft-fg": s("blue", 11, "#9eb1ff"),
  "--ui-secondary-soft": s("violet", 3, "#291f43"),
  "--ui-secondary-soft-fg": s("violet", 11, "#baa7ff"),
  "--ui-success-soft": s("green", 3, "#132d21"),
  "--ui-success-soft-fg": s("green", 11, "#3dd68c"),
  "--ui-warning-soft": s("amber", 3, "#302008"),
  "--ui-warning-soft-fg": s("amber", 11, "#ffca16"),
  "--ui-danger-soft": s("red", 3, "#3b1219"),
  "--ui-danger-soft-fg": s("red", 11, "#ff9592"),

  "--ui-primary-text": s("blue", 11, "#9eb1ff"),
  "--ui-secondary-text": s("violet", 11, "#baa7ff"),
  "--ui-success-text": s("green", 11, "#3dd68c"),
  "--ui-warning-text": s("amber", 11, "#ffca16"),
  "--ui-danger-text": s("red", 11, "#ff9592"),
  "--ui-primary-border": s("blue", 9, "#3e63dd"),

  "--ui-neutral": s("gray", 12, "#eeeeee"),
  "--ui-neutral-fg": s("gray", 1, "#111111"),
  "--ui-neutral-soft": s("gray", 3, "#222222"),
  "--ui-neutral-soft-fg": s("gray", 12, "#eeeeee"),

  "--ui-surface": "var(--color-panel-solid, #191919)",
  "--ui-surface-fg": s("gray", 12, "#eeeeee"),
  "--ui-surface-muted": s("gray", 3, "#222222"),
  "--ui-border": s("gray", 6, "#3a3a3a"),
  "--ui-ring": s("blue", 11, "#9eb1ff"),
  "--ui-overlay": "rgb(0 0 0 / 0.6)",
  "--ui-overlay-soft": "rgb(25 25 25 / 0.6)",
  "--ui-info": s("cyan", 9, "#00a2c7"),
  "--ui-info-fg": s("cyan", 1, "#0b161a"),
  "--ui-info-hover": s("cyan", 10, "#23afd0"),
  "--ui-info-soft": s("cyan", 3, "#082c36"),
  "--ui-info-soft-fg": s("cyan", 11, "#4ccce6"),
  "--ui-info-text": s("cyan", 11, "#4ccce6"),
  "--ui-info-border": s("cyan", 9, "#00a2c7"),
  "--ui-dark": s("gray", 12, "#eeeeee"),
  "--ui-dark-fg": s("gray", 1, "#111111"),
  "--ui-dark-hover": s("gray", 11, "#b4b4b4"),
  "--ui-dark-soft": s("gray", 3, "#222222"),
  "--ui-dark-soft-fg": s("gray", 12, "#eeeeee"),
  "--ui-dark-text": s("gray", 12, "#eeeeee"),
  "--ui-dark-border": s("gray", 12, "#eeeeee"),

  /* the same scales, dark-step values; radix themes redefine the scale
     variables under .dark, so a loaded theme keeps its own steps */
  "--ui-chart-1": s("indigo", 9, "#5472e9"),
  "--ui-chart-2": s("grass", 9, "#46a758"),
  "--ui-chart-3": s("orange", 9, "#ff801f"),
  "--ui-chart-4": s("cyan", 9, "#00a2c7"),
  "--ui-chart-5": s("crimson", 9, "#f25590"),
  "--ui-chart-6": s("teal", 9, "#0eb39e"),
  "--ui-chart-7": s("plum", 9, "#d864d8"),
  "--ui-chart-8": s("brown", 9, "#d2a27e"),
  "--ui-chart-muted": s("gray", 10, "#71717a"),
  "--ui-chart-grid": s("gray", 6, "#3a3a3a"),
};

/* ---- shared fragments ------------------------------------------------- */

/* Radix focus: a 2px outline in the accent, 2px off the edge. Step 8 is
   about 2.4:1 on white, so the ring uses the solid step 9 / 11 */
const ring = "0 0 0 2px var(--ui-surface), 0 0 0 4px var(--ui-c-text, var(--ui-ring))";
const fieldRing = "var(--ui-field-focus-ring, 0 0 0 2px var(--ui-surface), 0 0 0 4px var(--ui-field-c, var(--ui-ring)))";

/* Radix text fields: inset 1px gray-a7 (about 1.7:1). Controls must reach
   3:1, so the boundary is a 55% mix of the text colour */
/* secondary text: 68% of the text colour, so it follows light and dark */
const muted = "color-mix(in oklab, var(--ui-surface-fg) 68%, var(--ui-surface))";

const controlBorder = "color-mix(in oklab, var(--ui-surface-fg) 55%, var(--ui-surface))";

const control = {
  /* TextField size 2: 32px high, 8px inline padding, radius 4px */
  padding: "0 var(--space-2, 8px)",
  "min-height": "var(--space-6, 32px)",
  "font-size": "var(--font-size-2, 14px)",
  "font-weight": "400",
  "line-height": "var(--line-height-2, 20px)",
  "border-radius": "var(--radius-2, 4px)",
  "border-width": "1px",
  "border-color": `var(--ui-field-c, ${controlBorder})`,
  "background-color": "var(--ui-surface)",
  "box-shadow": "none",
  transition: "border-color 0.1s ease, box-shadow 0.1s ease",
  "&:hover": { "border-color": `var(--ui-field-c, ${controlBorder})` },
  "&:focus-visible": { outline: "0", "border-color": "var(--ui-field-c, var(--ui-ring))", "box-shadow": fieldRing },
};
const controlStyles = {
  /* variant="surface" is the default; classic/soft/ghost map below */
  outline: { "border-color": "var(--ui-field-c, var(--ui-c-text))" },
  ghost: { "background-color": "transparent", "border-color": "transparent" },
  soft: { "background-color": "var(--ui-c-soft, var(--ui-surface-muted))", "border-color": "transparent" },
};
const controlSizes = {
  sm: { "min-height": "var(--space-5, 24px)", "font-size": "var(--font-size-1, 12px)", padding: "0 var(--space-1, 4px)", "border-radius": "var(--radius-1, 3px)" },
  lg: { "min-height": "var(--space-7, 40px)", "font-size": "var(--font-size-3, 16px)", padding: "0 var(--space-3, 12px)", "border-radius": "var(--radius-3, 6px)" },
};
const controlStates = {
  disabled: { opacity: "0.5", cursor: "not-allowed" },
  loading: { cursor: "progress" },
  active: { "border-color": "var(--ui-field-c, var(--ui-ring))", "box-shadow": fieldRing },
};
const opacityStates = {
  disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
  loading: { cursor: "progress" },
  active: { "box-shadow": ring },
};

const checkBase = { "--ui-check-size": "1rem", "border-color": controlBorder, "border-radius": "var(--radius-1, 3px)" };
const checkStyles = {
  outline: { "border-color": "var(--ui-c-text)", "border-width": "2px" },
  ghost: { "background-color": "var(--ui-surface-muted)" },
  soft: { "background-color": "var(--ui-c-soft)" },
};
const checkSizes = { sm: { "--ui-check-size": "0.875rem" }, lg: { "--ui-check-size": "1.25rem" } };

/* Callout (soft): step 3 background, step 11 text; applies only when no
   style class overrides it */
const alertIntent = {
  "&:not(.ui-soft):not(.ui-ghost):not(.ui-outline)": {
    "background-color": "var(--ui-c-soft)",
    color: "var(--ui-c-soft-fg)",
  },
  "&:not(.ui-soft):not(.ui-ghost)": { "border-color": "transparent" },
};

/* the arc already follows the intent colour; stating it makes the slot explicit */
const spinnerIntent = { "--ui-spinner-color": "var(--ui-c-text)" };

/* sizes are variables so consumers can still pin --ui-skeleton-w/-h inline */
const skeletonSizes = {
  sm: { "--ui-skeleton-h": "0.75rem" },
  lg: { "--ui-skeleton-h": "1.5rem" },
};
const skeletonTextSizes = {
  sm: { "--ui-skeleton-h": "0.75em" },
  lg: { "--ui-skeleton-h": "1.25em" },
};
const skeletonCircleSizes = {
  sm: { "--ui-skeleton-w": "32px" },
  lg: { "--ui-skeleton-w": "48px" },
};

export default defineAdapter({
  name: "radix",
  darkRootSelector: '.dark, .dark-theme, [data-theme="dark"]',
  tokens: light,
  darkTokens: dark,
  components: {
    /* ---- Button size 2: 32px, 12px inline, 14px, radius 4px --------- */
    button: {
      base: {
        padding: "0 var(--space-3, 12px)",
        "min-height": "var(--space-6, 32px)",
        "font-size": "var(--font-size-2, 14px)",
        "font-weight": "500",
        "line-height": "var(--line-height-2, 20px)",
        "border-radius": "var(--radius-2, 4px)",
        gap: "var(--space-2, 8px)",
        transition: "none",
        "&:focus-visible": { outline: "0", "box-shadow": ring },
      },
      styles: {
        /* variant="outline" */
        outline: { "&:hover": { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)" } },
        /* variant="ghost" */
        ghost: { "&:hover": { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)" } },
        /* variant="soft" */
        soft: { "&:hover": { "background-color": "var(--ui-c-soft-hover, var(--ui-c))", color: "var(--ui-on-c)" } },
      },
      sizes: {
        sm: { "min-height": "var(--space-5, 24px)", padding: "0 var(--space-2, 8px)", "font-size": "var(--font-size-1, 12px)", "border-radius": "var(--radius-1, 3px)" },
        lg: { "min-height": "var(--space-7, 40px)", padding: "0 var(--space-4, 16px)", "font-size": "var(--font-size-3, 16px)", "border-radius": "var(--radius-3, 6px)" },
      },
      states: opacityStates,
    },

    "button-group": {
      base: {
        "--ui-button-group-radius": "var(--radius-2, 4px)",
        "--ui-button-group-separator": "color-mix(in oklab, currentColor 45%, transparent)",
        "& > .ui-button.ui-sm": { "--ui-button-group-radius": "var(--radius-1, 3px)" },
        "& > .ui-button.ui-lg": { "--ui-button-group-radius": "var(--radius-3, 6px)" },
      },
    },

    /* Radix TextField slots use quiet grey text and spacing inside the same
       radius scale. The containment differs, so this is the visual mapping. */
    "input-group": {
      base: {
        "--ui-input-group-radius": "var(--radius-2, 4px)",
      },
      sizes: {
        sm: {
          "--ui-input-group-fs": "var(--font-size-1, 12px)",
          "--ui-input-addon-px": "var(--space-1, 4px)",
          "--ui-input-group-radius": "var(--radius-1, 3px)",
          "& > :is(.ui-input, .ui-select)": {
            "min-height": "var(--space-5, 24px)",
            padding: "0 var(--space-1, 4px)",
            "font-size": "var(--font-size-1, 12px)",
          },
          "& > .ui-select": { "padding-right": "2rem", "padding-inline-end": "2rem" },
          "& > .ui-button": {
            "min-height": "var(--space-5, 24px)",
            padding: "0 var(--space-2, 8px)",
            "font-size": "var(--font-size-1, 12px)",
          },
        },
        lg: {
          "--ui-input-group-fs": "var(--font-size-3, 16px)",
          "--ui-input-addon-px": "var(--space-3, 12px)",
          "--ui-input-group-radius": "var(--radius-3, 6px)",
          "& > :is(.ui-input, .ui-select)": {
            "min-height": "var(--space-7, 40px)",
            padding: "0 var(--space-3, 12px)",
            "font-size": "var(--font-size-3, 16px)",
          },
          "& > .ui-select": { "padding-right": "2.5rem", "padding-inline-end": "2.5rem" },
          "& > .ui-button": {
            "min-height": "var(--space-7, 40px)",
            padding: "0 var(--space-4, 16px)",
            "font-size": "var(--font-size-3, 16px)",
          },
        },
      },
    },

    "input-addon": {
      base: {
        "--ui-input-addon-bg": "var(--ui-surface-muted)",
        "--ui-input-addon-fg": muted,
        "--ui-input-addon-border": controlBorder,
        "--ui-input-addon-px": "var(--space-2, 8px)",
      },
    },

    /* Radix Themes Link underline="always": accent-coloured inline text,
       small radius and the accent focus ring. */
    link: {
      base: {
        "--ui-link-underline-offset": "0.15em",
        "border-radius": "var(--radius-1, 3px)",
        "&:focus-visible": { outline: "0", "box-shadow": ring },
      },
      sizes: {
        sm: { "font-size": "0.875em" },
        lg: { "font-size": "1.125em" },
      },
      states: {
        disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
        active: { "font-weight": "600" },
      },
    },
    /* Radix has no dedicated file input. This approximates a TextField whose
       native selector button follows Radix Button geometry. */
    file: {
      base: {
        ...control,
        "--ui-file-button-radius": "var(--radius-2, 4px)",
        "--ui-file-button-pad-x": "var(--space-3, 12px)",
        "--ui-file-button-pad-y": "0.25rem",
        "&::file-selector-button": { "font-weight": "500" },
      },
      styles: controlStyles,
      sizes: {
        sm: { ...controlSizes.sm, "--ui-file-button-pad-x": "var(--space-2, 8px)", "--ui-file-button-pad-y": "0.125rem" },
        lg: { ...controlSizes.lg, "--ui-file-button-pad-x": "var(--space-4, 16px)", "--ui-file-button-pad-y": "0.375rem" },
      },
      states: controlStates,
    },
    input: { base: control, styles: controlStyles, sizes: controlSizes, states: controlStates },
    textarea: { base: { ...control, padding: "var(--space-1, 4px) var(--space-2, 8px)", "min-height": "4rem" }, styles: controlStyles, sizes: controlSizes, states: controlStates },
    select: { base: control, styles: controlStyles, sizes: controlSizes, states: controlStates },
    checkbox: { base: checkBase, styles: checkStyles, sizes: checkSizes, states: opacityStates },
    radio: {
      base: { "--ui-radio-size": "1rem", "border-color": controlBorder },
      styles: checkStyles,
      sizes: { sm: { "--ui-radio-size": "0.875rem" }, lg: { "--ui-radio-size": "1.25rem" } },
      states: opacityStates,
    },
    /* Switch size 2: 36x20 pill */
    switch: {
      base: { "--ui-switch-size": "1.25rem", "--ui-switch-pad": "2px" },
      styles: checkStyles,
      sizes: { sm: { "--ui-switch-size": "1rem" }, lg: { "--ui-switch-size": "1.5rem" } },
      states: opacityStates,
    },
    field: { base: { "--ui-field-gap": "var(--space-1, 4px)" } },
    "field-label": { base: { "font-size": "var(--font-size-2, 14px)", "font-weight": "500", "margin-bottom": "var(--space-1, 4px)" } },
    "field-hint": { base: { "font-size": "var(--font-size-1, 12px)", color: muted } },
    "field-error": { base: { "font-size": "var(--font-size-1, 12px)", color: "var(--ui-danger-text, var(--ui-danger))" } },

    /* ---- Card (surface): radius-4, inset 1px gray ring, 16px padding */
    card: {
      base: {
        "--ui-card-pad": "var(--space-4, 16px)",
        "border-radius": "var(--radius-4, 8px)",
        "border-color": "var(--ui-border)",
        "box-shadow": "none",
      },
      styles: {
        outline: { "border-color": "var(--ui-c-border, var(--ui-c))", "border-width": "2px" },
        ghost: { "border-color": "transparent", "background-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", "border-color": "transparent" },
      },
      sizes: { sm: { "--ui-card-pad": "var(--space-3, 12px)" }, lg: { "--ui-card-pad": "var(--space-5, 24px)" } },
      states: opacityStates,
    },
    "card-header": { base: { "border-bottom": "0", "padding-bottom": "0", "font-weight": "700", "font-size": "var(--font-size-3, 16px)" } },
    "card-body": { base: { padding: "var(--ui-card-pad, 16px)" } },
    "card-footer": { base: { "border-top": "0", "background-color": "transparent" } },

    /* ---- Badge size 1 (soft): 12px text, 8px inline, radius 4px ----- */
    badge: {
      base: {
        padding: "var(--space-1, 4px) var(--space-2, 8px)",
        "font-size": "var(--font-size-1, 12px)",
        "font-weight": "500",
        "line-height": "var(--line-height-1, 16px)",
        "border-radius": "var(--radius-2, 4px)",
        "background-color": "var(--ui-c-soft)",
        color: "var(--ui-c-soft-fg)",
        "border-color": "transparent",
      },
      styles: {
        outline: { "background-color": "transparent", color: "var(--ui-c-text)", "border-color": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "background-color": "transparent", "border-color": "transparent", color: "var(--ui-c-text)" },
        soft: { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)" },
      },
      sizes: { sm: { padding: "var(--space-1, 4px)", "font-size": "var(--font-size-1, 12px)" }, lg: { padding: "var(--space-1, 4px) var(--space-3, 12px)", "font-size": "var(--font-size-2, 14px)" } },
      states: opacityStates,
    },

    /* ---- Callout (soft): 12px padding, radius-3 --------------------- */
    alert: {
      base: { padding: "var(--space-3, 12px)", "font-size": "var(--font-size-2, 14px)", "border-radius": "var(--radius-3, 6px)", "border-width": "1px", "border-color": "transparent" },
      intents: { primary: alertIntent, secondary: alertIntent, success: alertIntent, warning: alertIntent, danger: alertIntent, info: alertIntent, dark: alertIntent },
      styles: {
        outline: { "background-color": "transparent", color: "var(--ui-c-text)", "border-color": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "background-color": "transparent", "border-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)", "border-color": "transparent" },
      },
      sizes: { sm: { padding: "var(--space-2, 8px)", "font-size": "var(--font-size-1, 12px)" }, lg: { padding: "var(--space-4, 16px)", "font-size": "var(--font-size-3, 16px)" } },
      states: opacityStates,
    },

    /* ---- Table (surface) -------------------------------------------- */
    table: {
      base: {
        "--ui-table-pad-y": "var(--space-2, 8px)",
        "--ui-table-pad-x": "var(--space-3, 12px)",
        "--ui-table-border": "var(--ui-border)",
        "--ui-table-stripe": "var(--ui-surface-muted)",
        "--ui-table-row-hover": "var(--ui-surface-muted)",
        "font-size": "var(--font-size-2, 14px)",
      },
      styles: {
        outline: { "--ui-table-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-table-border": "transparent" },
        soft: { "--ui-table-stripe": "var(--ui-c-soft, var(--ui-surface-muted))" },
      },
      sizes: {
        sm: { "--ui-table-pad-y": "var(--space-1, 4px)", "--ui-table-pad-x": "var(--space-2, 8px)" },
        lg: { "--ui-table-pad-y": "var(--space-3, 12px)", "--ui-table-pad-x": "var(--space-4, 16px)" },
      },
      states: { loading: { cursor: "progress" } },
    },
    "table-wrap": { base: { "border-radius": "var(--radius-3, 6px)" } },
    "chart-legend": {},
    "chart-swatch": { base: { "--ui-chart-swatch-radius": "var(--radius-1, 3px)" } },
    "chart-tooltip": {
      base: {
        "border-radius": "var(--radius-3, 6px)",
        "box-shadow": "var(--shadow-4, 0 8px 24px rgb(0 0 0 / 0.18))",
      },
    },
    "table-sort": { base: { "font-weight": "600" } },
    "drag-handle": { base: { "border-radius": "var(--radius-2, 4px)" } },
    "drop-indicator": { base: {} },

    /* ---- Accordion (a Radix primitive: themed like the other lists) */
    accordion: {
      base: {
        "--ui-accordion-pad-x": "var(--space-3, 12px)",
        "--ui-accordion-pad-y": "var(--space-3, 12px)",
        "--ui-accordion-border": "var(--ui-border)",
        "--ui-accordion-hover": "var(--ui-surface-muted)",
        "border-radius": "var(--radius-3, 6px)",
      },
      styles: {
        outline: { "--ui-accordion-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-accordion-border": "transparent" },
        soft: { "--ui-accordion-soft-bg": "var(--ui-c-soft)" },
      },
      sizes: {
        sm: { "--ui-accordion-pad-x": "var(--space-2, 8px)", "--ui-accordion-pad-y": "var(--space-2, 8px)" },
        lg: { "--ui-accordion-pad-x": "var(--space-4, 16px)", "--ui-accordion-pad-y": "var(--space-4, 16px)" },
      },
    },
    "accordion-item": { base: { "background-color": "var(--ui-surface)" } },
    "accordion-trigger": { base: { "font-weight": "500", "font-size": "var(--font-size-2, 14px)" } },
    "accordion-panel": { base: { "font-size": "var(--font-size-2, 14px)" } },
    /* Radix Themes disclosure: scale-3 radius box, gray border, accent-free
       trigger at size 2 */
    collapsible: {
      base: {
        "--ui-collapsible-pad-x": "var(--space-3, 12px)",
        "--ui-collapsible-pad-y": "var(--space-3, 12px)",
        "--ui-collapsible-border": "var(--ui-border)",
        "--ui-collapsible-hover": "var(--ui-surface-muted)",
        "border-radius": "var(--radius-3, 6px)",
      },
      sizes: {
        sm: { "--ui-collapsible-pad-x": "var(--space-2, 8px)", "--ui-collapsible-pad-y": "var(--space-2, 8px)" },
        lg: { "--ui-collapsible-pad-x": "var(--space-4, 16px)", "--ui-collapsible-pad-y": "var(--space-4, 16px)" },
      },
    },
    "collapsible-trigger": { base: { "font-weight": "500", "font-size": "var(--font-size-2, 14px)" } },
    "collapsible-panel": { base: { "font-size": "var(--font-size-2, 14px)" } },

    /* ---- Progress size 2: 6px, gray track, accent bar --------------- */
    progress: {
      base: { "--ui-progress-h": "6px", "--ui-progress-track": "var(--ui-surface-muted)" },
      styles: {
        outline: { "--ui-progress-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-progress-track": "transparent" },
      },
      sizes: { sm: { "--ui-progress-h": "4px" }, lg: { "--ui-progress-h": "8px" } },
    },

    /* ---- Tooltip: gray-12 on gray-1, radius 4px, 12px text ---------- */
    tooltip: {
      base: {
        "--ui-tooltip-fs": "var(--font-size-1, 12px)",
        "--ui-tooltip-pad-y": "var(--space-1, 4px)",
        "--ui-tooltip-pad-x": "var(--space-2, 8px)",
        "--ui-tooltip-bg": "var(--ui-neutral)",
        "--ui-tooltip-fg": "var(--ui-neutral-fg)",
        "border-radius": "var(--radius-2, 4px)",
        "font-weight": "400",
      },
      styles: {
        outline: { "--ui-tooltip-bg": "var(--ui-surface)", "--ui-tooltip-fg": "var(--ui-surface-fg)" },
        soft: { "--ui-tooltip-bg": "var(--ui-c-soft)", "--ui-tooltip-fg": "var(--ui-c-soft-fg)" },
      },
      sizes: {
        sm: { "--ui-tooltip-fs": "11px" },
        lg: { "--ui-tooltip-fs": "var(--font-size-2, 14px)", "--ui-tooltip-pad-y": "var(--space-2, 8px)", "--ui-tooltip-pad-x": "var(--space-3, 12px)" },
      },
      states: { active: { visibility: "visible", opacity: "1" } },
    },
    "tooltip-anchor": { base: { "vertical-align": "middle" } },

    /* ---- Toast (a Radix primitive): panel, radius-3, shadow --------- */
    toast: {
      base: {
        "--ui-toast-w": "360px",
        "--ui-toast-fs": "var(--font-size-2, 14px)",
        "--ui-toast-pad-x": "var(--space-3, 12px)",
        "--ui-toast-pad-y": "var(--space-3, 12px)",
        "--ui-toast-gap": "var(--space-2, 8px)",
        "--ui-toast-edge": "var(--ui-border)",
        "--ui-toast-shadow": "0 12px 32px -16px rgb(0 0 0 / 0.3), 0 12px 60px rgb(0 0 0 / 0.15)",
        "border-radius": "var(--radius-3, 6px)",
      },
      styles: { outline: {}, soft: {} },
      sizes: {
        sm: { "--ui-toast-fs": "var(--font-size-1, 12px)", "--ui-toast-pad-x": "var(--space-2, 8px)", "--ui-toast-pad-y": "var(--space-2, 8px)" },
        lg: { "--ui-toast-fs": "var(--font-size-3, 16px)", "--ui-toast-pad-x": "var(--space-4, 16px)", "--ui-toast-pad-y": "var(--space-4, 16px)" },
      },
      states: { loading: { cursor: "progress" } },
    },
    "toast-region": { base: { "--ui-toast-offset": "var(--space-4, 16px)" } },

    /* ---- DropdownMenu: panel, radius-4, 4px padding, 32px items ----- */
    dropdown: { base: { "vertical-align": "middle" } },
    menu: {
      base: {
        "--ui-menu-fs": "var(--font-size-2, 14px)",
        "--ui-menu-w": "8rem",
        "--ui-menu-pad": "var(--space-1, 4px)",
        "--ui-menu-gap": "var(--space-1, 4px)",
        "--ui-menu-shadow": "0 12px 32px -16px rgb(0 0 0 / 0.3), 0 12px 60px rgb(0 0 0 / 0.15)",
        "--ui-menu-item-py": "6px",
        "--ui-menu-item-px": "var(--space-2, 8px)",
        "border-color": "var(--ui-border)",
        "border-radius": "var(--radius-4, 8px)",
      },
      styles: {
        ghost: { "border-color": "transparent", "box-shadow": "none" },
        soft: { "background-color": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-menu-fs": "var(--font-size-1, 12px)", "--ui-menu-item-py": "4px", "--ui-menu-item-px": "var(--space-2, 8px)" },
        lg: { "--ui-menu-fs": "var(--font-size-3, 16px)", "--ui-menu-item-py": "8px", "--ui-menu-item-px": "var(--space-3, 12px)" },
      },
    },
    "menu-item": {
      base: {
        /* a highlighted Radix menu item is a solid accent with white text */
        "--ui-menu-item-hover-bg": "var(--ui-primary)",
        "--ui-menu-item-hover-fg": "var(--ui-primary-fg)",
        "border-radius": "var(--radius-2, 4px)",
        "font-weight": "400",
      },
      sizes: {
        sm: { "--ui-menu-fs": "var(--font-size-1, 12px)", "--ui-menu-item-py": "4px", "--ui-menu-item-px": "var(--space-2, 8px)" },
        lg: { "--ui-menu-fs": "var(--font-size-3, 16px)", "--ui-menu-item-py": "8px", "--ui-menu-item-px": "var(--space-3, 12px)" },
      },
      states: {
        disabled: { opacity: "0.5", "pointer-events": "none" },
        active: { "background-color": "var(--ui-c-soft, var(--ui-primary-soft))", color: "var(--ui-c-soft-fg, var(--ui-primary-soft-fg))", "font-weight": "500" },
      },
    },
    "menu-label": { base: { "font-size": "var(--font-size-1, 12px)", "font-weight": "500" } },
    "menu-separator": { base: { margin: "var(--space-1, 4px) 0", "background-color": "var(--ui-border)" } },

    /* ---- List rows: Radix menu-like accent hover, radius-3 container -- */
    list: {
      base: {
        "--ui-list-border": "var(--ui-border)",
        "--ui-list-separator": "var(--ui-border)",
        "--ui-list-radius": "var(--radius-3, 6px)",
        "--ui-list-item-py": "8px",
        "--ui-list-item-px": "var(--space-3, 12px)",
        "--ui-list-item-fs": "var(--font-size-2, 14px)",
      },
      styles: {
        ghost: { "border-color": "transparent" },
        soft: { "--ui-list-bg": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-list-item-fs": "var(--font-size-1, 12px)", "--ui-list-item-py": "5px", "--ui-list-item-px": "var(--space-2, 8px)" },
        lg: { "--ui-list-item-fs": "var(--font-size-3, 16px)", "--ui-list-item-py": "10px", "--ui-list-item-px": "var(--space-4, 16px)" },
      },
    },
    "list-item": {
      base: {
        "--ui-list-item-hover-bg": "var(--ui-primary)",
        "--ui-list-item-hover-fg": "var(--ui-primary-fg)",
        "--ui-list-item-active-bg": "var(--ui-c-soft, var(--ui-primary-soft))",
        "--ui-list-item-active-fg": "var(--ui-c-soft-fg, var(--ui-primary-soft-fg))",
        "border-radius": "var(--radius-2, 4px)",
      },
      intents: {
        success: { "--ui-c-text": "var(--ui-success-soft-fg)" },
      },
      states: {
        disabled: { opacity: "0.5" },
        active: { "font-weight": "500" },
      },
    },

    /* ---- stat: Themes typography, secondary grey and tabular figures - */
    stat: {
      base: {
        "--ui-stat-label-color": "color-mix(in oklab, var(--ui-surface-fg) 72%, var(--ui-surface))",
        "--ui-stat-value-size": "1.75rem",
        "--ui-stat-hint-color": "color-mix(in oklab, var(--ui-surface-fg) 72%, var(--ui-surface))",
      },
      sizes: {
        sm: { "--ui-stat-value-size": "1.375rem" },
        lg: { "--ui-stat-value-size": "2rem" },
      },
    },
    "stat-label": { base: { "font-size": "0.8125rem", "font-weight": "500" } },
    "stat-value": { base: { "font-weight": "600", "letter-spacing": "-0.01em" } },
    "stat-hint": { base: { "font-size": "0.8125rem" } },
    /* ---- centred empty content with Themes spacing and type ----------- */
    empty: {
      base: {
        "--ui-empty-pad": "var(--space-7, 48px) var(--space-4, 16px)",
        "--ui-empty-gap": "var(--space-3, 12px)",
        "--ui-empty-title-size": "var(--font-size-5, 20px)",
        "--ui-empty-description-color": "var(--ui-muted-text, color-mix(in oklab, var(--ui-surface-fg) 72%, var(--ui-surface)))",
      },
      sizes: {
        sm: { "--ui-empty-pad": "var(--space-5, 24px) var(--space-4, 16px)", "--ui-empty-title-size": "var(--font-size-4, 18px)" },
        lg: { "--ui-empty-pad": "var(--space-8, 64px) var(--space-5, 24px)", "--ui-empty-title-size": "var(--font-size-6, 24px)" },
      },
    },
    "empty-title": { base: { "font-weight": "600" } },
    "empty-description": { base: { "font-size": "var(--font-size-2, 14px)" } },
    "empty-actions": { base: { gap: "var(--space-3, 12px)" } },

    /* ---- progress steps with Themes spacing, type and accent scale ----- */
    steps: {
      base: {
        "--ui-steps-gap": "var(--space-4, 16px)",
        "--ui-step-marker-size": "32px",
        "--ui-step-label-color": "var(--ui-muted-text, color-mix(in oklab, var(--ui-surface-fg) 72%, var(--ui-surface)))",
        "--ui-step-line": "color-mix(in oklab, var(--ui-surface-fg) 50%, var(--ui-surface))",
      },
      sizes: {
        sm: { "--ui-steps-gap": "var(--space-3, 12px)", "--ui-step-marker-size": "24px", "font-size": "var(--font-size-2, 14px)" },
        lg: { "--ui-steps-gap": "var(--space-5, 24px)", "--ui-step-marker-size": "40px", "font-size": "var(--font-size-3, 16px)" },
      },
    },
    step: { base: { gap: "var(--space-2, 8px)" } },

    /* ---- Themes header + TabNav-like links: quiet shell, high-contrast
       current underline, radius scale and Themes spacing ------------------- */
    navbar: {
      base: {
        "--ui-navbar-h": "3.5rem",
        "--ui-navbar-max-w": "80rem",
        "--ui-navbar-link-hover-bg": "transparent",
        "--ui-navbar-link-radius": "var(--radius-2, 4px)",
      },
      styles: {
        ghost: { "--ui-navbar-bg": "transparent", "--ui-navbar-border": "transparent" },
        soft: { "--ui-navbar-bg": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-navbar-h": "3rem", "--ui-navbar-link-py": "4px", "--ui-navbar-link-px": "var(--space-2, 8px)", "font-size": "var(--font-size-1, 12px)" },
        lg: { "--ui-navbar-h": "4rem", "--ui-navbar-link-py": "8px", "--ui-navbar-link-px": "var(--space-3, 12px)", "font-size": "var(--font-size-3, 16px)" },
      },
    },
    "navbar-inner": { base: { "column-gap": "var(--space-4, 16px)" } },
    "navbar-brand": { base: { "font-weight": "600", "letter-spacing": "-0.01em" } },
    "navbar-nav": { base: { gap: "var(--space-1, 4px)" } },
    "navbar-link": {
      base: { "font-size": "var(--font-size-2, 14px)" },
      states: {
        disabled: { opacity: "0.5", "pointer-events": "none" },
        active: { "font-weight": "600" },
      },
    },
    "navbar-actions": { base: { gap: "var(--space-2, 8px)" } },

    /* ---- scroll area, aspect ratio, carousel and menubar: Themes surfaces, radius-3 corners */
    "scroll-area": {
      base: {
        "--ui-scroll-area-bg": "var(--ui-surface)",
        "--ui-scroll-area-thumb": "color-mix(in oklab, var(--ui-surface-fg) 30%, transparent)",
        "--ui-scroll-area-edge": "var(--ui-border)",
        "border-radius": "var(--radius-3, 6px)",
      },
    },
    "aspect-ratio": {
      base: { "--ui-aspect-bg": "var(--ui-surface-muted)", "--ui-aspect-radius": "var(--radius-3, 6px)" },
    },
    carousel: {
      base: { "--ui-carousel-dot-active": "var(--ui-surface-fg)", "--ui-carousel-control-size": "var(--space-7, 40px)" },
    },
    "carousel-track": {},
    "carousel-slide": {},
    "carousel-prev": {
      base: { "--ui-carousel-control-bg": "var(--ui-surface)", "border-color": "var(--ui-border)" },
      states: { disabled: { opacity: "0.5" } },
    },
    "carousel-next": {
      base: { "--ui-carousel-control-bg": "var(--ui-surface)", "border-color": "var(--ui-border)" },
      states: { disabled: { opacity: "0.5" } },
    },
    "carousel-dots": {},
    "carousel-dot": {
      base: { "--ui-carousel-dot-size": "var(--space-2, 8px)" },
      states: { active: { color: "var(--ui-surface-fg)" } },
    },
    menubar: {
      base: {
        "--ui-menubar-bg": "var(--ui-surface)",
        "--ui-menubar-border": "var(--ui-border)",
        "--ui-menubar-hover-bg": "color-mix(in oklab, var(--ui-surface-fg) 8%, transparent)",
        "--ui-menubar-open-bg": "color-mix(in oklab, var(--ui-surface-fg) 6%, transparent)",
        "border-radius": "var(--radius-3, 6px)",
      },
      styles: {
        ghost: { "--ui-menubar-bg": "transparent", "--ui-menubar-border": "transparent" },
        soft: { "--ui-menubar-bg": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-menubar-fs": "var(--font-size-1, 12px)", "--ui-menubar-trigger-py": "4px", "--ui-menubar-trigger-px": "var(--space-2, 8px)" },
        lg: { "--ui-menubar-fs": "var(--font-size-3, 16px)", "--ui-menubar-trigger-py": "8px", "--ui-menubar-trigger-px": "var(--space-3, 12px)" },
      },
    },
    "menubar-trigger": {
      base: { "font-weight": "500", "border-radius": "var(--radius-2, 4px)" },
      states: {
        disabled: { opacity: "0.5", "pointer-events": "none" },
        active: { "font-weight": "600" },
      },
    },

    /* ---- Avatar (soft): size 3 = 40px ------------------------------- */
    avatar: {
      base: { "--ui-avatar-size": "40px", "font-weight": "500" },
      styles: { soft: { "font-weight": "500" }, outline: { "border-width": "2px" } },
      sizes: { sm: { "--ui-avatar-size": "32px" }, lg: { "--ui-avatar-size": "48px" } },
    },

    /* ---- Skeleton: gray-3 block, radius-2 --------------------------- */
    skeleton: {
      base: { "--ui-skeleton-bg": "var(--ui-surface-muted)", "--ui-skeleton-radius": "var(--radius-2, 4px)" },
      sizes: skeletonSizes,
    },
    "skeleton-text": {
      base: { "--ui-skeleton-bg": "var(--ui-surface-muted)", "--ui-skeleton-radius": "var(--radius-1, 3px)" },
      sizes: skeletonTextSizes,
    },
    "skeleton-circle": {
      base: { "--ui-skeleton-bg": "var(--ui-surface-muted)" },
      sizes: skeletonCircleSizes,
    },
    /* Radix Themes Popover.Content: 12px padding, panel surface */
    popover: {
      base: { "--ui-popover-w": "14rem", "--ui-popover-pad": "12px" },
      sizes: {
        sm: { "--ui-popover-w": "10rem", "--ui-popover-pad": "8px" },
        lg: { "--ui-popover-w": "18rem", "--ui-popover-pad": "16px" },
      },
    },
    /* Radix Themes kbd: gray-3 fill, radius-1 key */
    /* Radix HoverCard.Content: radius-4, space-3 padding, elevated shadow */
    "hover-card": { base: { "vertical-align": "middle" } },
    "hover-card-content": {
      base: {
        "--ui-hover-card-w": "20rem",
        "--ui-hover-card-pad": "var(--space-3, 12px)",
        "--ui-hover-card-shadow": "0 10px 30px -12px rgb(0 0 0 / 0.3)",
        "border-radius": "var(--radius-4, 8px)",
      },
      sizes: {
        sm: { "--ui-hover-card-w": "16rem", "--ui-hover-card-pad": "var(--space-2, 8px)" },
        lg: { "--ui-hover-card-w": "24rem", "--ui-hover-card-pad": "var(--space-4, 16px)" },
      },
      states: { active: { visibility: "visible", opacity: "1" } },
    },
    /* Radix Themes toggle at size 2: surface border, soft accent when on */
    toggle: {
      base: {
        "--ui-toggle-border": "var(--ui-border)",
        "--ui-toggle-hover": "var(--ui-surface-muted)",
        "border-radius": "var(--radius-2, 4px)",
        "font-weight": "500",
      },
      sizes: {
        sm: { "min-height": "var(--space-5, 24px)", padding: "0 var(--space-2, 8px)", "font-size": "var(--font-size-1, 12px)" },
        lg: { "min-height": "var(--space-7, 40px)", padding: "0 var(--space-3, 12px)", "font-size": "var(--font-size-3, 16px)" },
      },
      states: {
        disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
        active: {
          "font-weight": "600",
          "background-color": "var(--ui-c-soft, var(--ui-surface-muted))",
          color: "var(--ui-c-soft-fg)",
          "border-color": "var(--ui-c-border, var(--ui-c))",
          "box-shadow": "none",
        },
      },
    },
    "toggle-group": { base: { "--ui-toggle-group-radius": "var(--radius-2, 4px)" } },
    /* Radix Themes dropdown: radius-4, gray border, space-2 rows, accent-free highlight */
    command: {
      base: {
        "--ui-command-border": "var(--ui-border)",
        "--ui-command-hover": "var(--ui-surface-muted)",
        "--ui-command-shadow": "0 10px 30px -12px rgb(0 0 0 / 0.3)",
        "border-radius": "var(--radius-4, 8px)",
      },
      sizes: {
        sm: { "--ui-command-w": "22rem" },
        lg: { "--ui-command-w": "36rem" },
      },
    },
    "command-input": { base: { "font-size": "var(--font-size-2, 14px)" } },
    "command-list": { base: { "--ui-command-max-h": "18rem" } },
    "command-group": { base: {  } },
    "command-heading": { base: { "font-size": "var(--font-size-1, 12px)", "font-weight": "500" } },
    "command-item": {
      base: { "font-size": "var(--font-size-2, 14px)" },
      states: {
        disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
        active: { "background-color": "var(--ui-surface-muted)" },
      },
    },
    "command-shortcut": { base: { "font-size": "var(--font-size-1, 12px)" } },
    "command-empty": { base: { "font-size": "var(--font-size-2, 14px)" } },
    /* Radix editor: size-2 radius frame, gray toolbar and accent-soft pressed buttons */
    editor: {
      base: { "border-radius": "var(--radius-3, 6px)" },
      states: { disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" } },
    },
    "editor-toolbar": {
      base: { "background-color": "var(--ui-surface-muted)", "border-block-end-color": "var(--ui-border)" },
    },
    "editor-button": {
      base: { "border-radius": "var(--radius-2, 4px)", "font-weight": "500" },
      sizes: {
        sm: { "inline-size": "var(--space-5, 24px)", "block-size": "var(--space-5, 24px)" },
        lg: { "inline-size": "var(--space-7, 40px)", "block-size": "var(--space-7, 40px)" },
      },
      states: {
        disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
        active: { "background-color": "var(--ui-c-soft, var(--ui-surface-muted))", "color": "var(--ui-c-soft-fg)", "border-color": "var(--ui-c-border, var(--ui-c))", "box-shadow": "inset 0 -2px 0 var(--ui-c-text)" },
      },
    },
    "editor-separator": {
      base: { "background-color": "var(--ui-border)" },
    },
    "editor-content": {
      base: { "--ui-editor-pad-y": "var(--space-3, 12px)", "--ui-editor-pad-x": "var(--space-3, 12px)" },
    },
    prose: {
      base: { "font-family": "var(--default-font-family, var(--ui-font-sans))" },
      sizes: {
        sm: { "font-size": "var(--font-size-2, 14px)" },
        lg: { "font-size": "var(--font-size-3, 16px)" },
      },
    },
    /* chip with a close button; the combobox is the Radix Themes text field */
    tag: {
      base: {
        "--ui-tag-radius": "var(--radius-1, 4px)",
        "font-size": "var(--font-size-1, 12px)",
        "font-weight": "500",
        padding: "0.25rem 0.5rem",
      },
      styles: {
        outline: { "border-width": "1px", "background-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)", "border-color": "transparent" },
      },
      sizes: { sm: { "font-size": "var(--font-size-1, 12px)", padding: "0.125rem 0.375rem" }, lg: { "font-size": "var(--font-size-2, 14px)", padding: "0.375rem 0.625rem" } },
      states: { disabled: opacityStates.disabled, active: opacityStates.active },
    },
    "tag-remove": { base: { opacity: "0.6" } },
    combobox: {
      base: {
        "border-color": `var(--ui-field-c, ${controlBorder})`,
        "border-radius": "var(--radius-2, 6px)",
        "background-color": "var(--ui-surface)",
        "font-size": "var(--font-size-2, 14px)",
        "&:focus-within": { outline: "0", "border-color": "var(--ui-field-c, var(--ui-ring))", "box-shadow": fieldRing },
        "&[data-open], &.ui-active": { "border-color": "var(--ui-field-c, var(--ui-ring))", "box-shadow": fieldRing },
      },
      styles: controlStyles,
      sizes: controlSizes,
      states: controlStates,
    },
    "combobox-input": { base: { "font-size": "inherit" } },
    "combobox-trigger": { base: { opacity: "0.75" } },
    "combobox-clear": { base: { opacity: "0.75" } },
    "combobox-list": {
      base: {
        "--ui-combobox-max-h": "16rem",
        "--ui-combobox-border": "var(--ui-border)",
        "--ui-combobox-shadow": "0 8px 24px -8px rgb(0 0 0 / 0.25)",
        "border-radius": "var(--radius-2, 6px)",
        "font-size": "var(--font-size-2, 14px)",
      },
    },
    "combobox-option": {
      base: { "font-size": "var(--font-size-2, 14px)" },
      states: { disabled: opacityStates.disabled },
    },
    "combobox-group": { base: {} },
    "combobox-heading": { base: { "font-size": "var(--font-size-1, 12px)", "font-weight": "500" } },
    "combobox-empty": { base: { "font-size": "var(--font-size-2, 14px)" } },
    kbd: {
      base: {
        "--ui-kbd-bg": "var(--ui-surface-muted)",
        "--ui-kbd-radius": "var(--radius-1, 3px)",
        "font-weight": "500",
      },
      sizes: {
        sm: { padding: "0.0625rem 0.25rem", "font-size": "0.75em" },
        lg: { padding: "0.1875rem 0.5rem", "font-size": "1em" },
      },
    },
    /* ---- Spinner size 2: 20px, 2px ring ----------------------------- */
    spinner: {
      base: { "--ui-spinner-size": "20px", "--ui-spinner-width": "2px" },
      intents: {
        primary: spinnerIntent,
        secondary: spinnerIntent,
        success: spinnerIntent,
        warning: spinnerIntent,
        danger: spinnerIntent,
        info: spinnerIntent,
        dark: spinnerIntent,
      },
      sizes: {
        sm: { "--ui-spinner-size": "16px", "--ui-spinner-width": "2px" },
        lg: { "--ui-spinner-size": "24px", "--ui-spinner-width": "3px" },
      },
    },

    /* ---- Separator: 1px gray-6 -------------------------------------- */
    separator: {
      base: { "--ui-separator-color": "var(--ui-border)", "--ui-separator-gap": "var(--space-4, 16px)" },
    },

    /* ---- Breadcrumb (no Radix Themes part): gray-11 text, accent links */
    breadcrumb: {
      base: { "--ui-breadcrumb-fs": "var(--font-size-2, 14px)", "--ui-breadcrumb-sep": muted, gap: "var(--space-2, 8px)" },
      sizes: { sm: { "--ui-breadcrumb-fs": "var(--font-size-1, 12px)" }, lg: { "--ui-breadcrumb-fs": "var(--font-size-3, 16px)" } },
    },

    /* ---- Pagination (no Radix Themes part): outline IconButtons ----- */
    pagination: {
      base: { "--ui-pagination-size": "var(--space-6, 32px)", "--ui-pagination-fs": "var(--font-size-2, 14px)", gap: "var(--space-1, 4px)" },
      sizes: {
        sm: { "--ui-pagination-size": "var(--space-5, 24px)", "--ui-pagination-fs": "var(--font-size-1, 12px)" },
        lg: { "--ui-pagination-size": "var(--space-7, 40px)", "--ui-pagination-fs": "var(--font-size-3, 16px)" },
      },
    },
    "pagination-item": {
      base: {
        "border-radius": "var(--radius-2, 4px)",
        "font-weight": "500",
        "background-color": "transparent",
        "&:hover": { "background-color": "var(--ui-surface-muted)" },
        '&[aria-current="page"], &[aria-current="page"]:hover': {
          "background-color": "var(--ui-c-soft, var(--ui-neutral-soft))",
          color: "var(--ui-c-soft-fg, var(--ui-neutral-soft-fg))",
          "border-color": "var(--ui-c)",
        },
      },
      states: {
        disabled: { opacity: "0.5", "pointer-events": "none" },
        active: { "background-color": "var(--ui-c-soft, var(--ui-neutral-soft))", color: "var(--ui-c-soft-fg, var(--ui-neutral-soft-fg))", "border-color": "var(--ui-c)" },
      },
    },

    /* ---- Slider size 2: 6px track, 16px thumb ----------------------- */
    slider: {
      base: { "--ui-slider-track": "6px", "--ui-slider-thumb": "16px", "--ui-slider-track-bg": "var(--ui-surface-muted)" },
      sizes: {
        sm: { "--ui-slider-track": "4px", "--ui-slider-thumb": "12px" },
        lg: { "--ui-slider-track": "8px", "--ui-slider-thumb": "20px" },
      },
      states: { disabled: { opacity: "0.5", cursor: "not-allowed" } },
    },

    /* ---- Dialog size 3: 24px padding, radius-4; drawer docks it ----- */
    modal: {
      base: { "--ui-modal-w": "450px", padding: "var(--space-4, 16px)" },
      styles: { ghost: { "background-color": "transparent" }, soft: { "background-color": "var(--ui-overlay-soft)" } },
      sizes: { sm: { "--ui-modal-w": "300px" }, lg: { "--ui-modal-w": "600px" } },
      states: { active: { display: "flex", opacity: "1", "pointer-events": "auto" } },
    },
    "modal-box": {
      base: {
        padding: "var(--space-5, 24px)",
        "border-radius": "var(--radius-4, 8px)",
        "border-top": "0",
        "box-shadow": "0 12px 32px -16px rgb(0 0 0 / 0.3), 0 12px 60px rgb(0 0 0 / 0.15)",
      },
      sizes: { sm: { padding: "var(--space-4, 16px)" }, lg: { padding: "var(--space-6, 32px)" } },
    },

    /* ---- Tabs: 40px triggers, a 2px accent rule under the active one */
    tabs: {
      base: { "border-color": "var(--ui-border)" },
      styles: {
        outline: { "border-color": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "border-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)" },
      },
      sizes: { sm: { "font-size": "var(--font-size-1, 12px)" }, lg: { "font-size": "var(--font-size-3, 16px)" } },
    },
    tab: {
      base: {
        "--ui-tab-fs": "var(--font-size-2, 14px)",
        "--ui-tab-px": "var(--space-3, 12px)",
        "--ui-tab-py": "var(--space-2, 8px)",
        "--ui-tab-radius": "0",
        "font-weight": "500",
        color: muted,
        "&:hover": { color: "var(--ui-surface-fg)", "background-color": "var(--ui-surface-muted)", "border-color": "transparent" },
      },
      sizes: {
        sm: { "--ui-tab-fs": "var(--font-size-1, 12px)", "--ui-tab-px": "var(--space-2, 8px)", "--ui-tab-py": "var(--space-1, 4px)" },
        lg: { "--ui-tab-fs": "var(--font-size-3, 16px)", "--ui-tab-px": "var(--space-4, 16px)", "--ui-tab-py": "var(--space-3, 12px)" },
      },
      states: {
        disabled: { opacity: "0.5", "pointer-events": "none" },
        loading: { cursor: "progress" },
        active: {
          color: "var(--ui-surface-fg)",
          "background-color": "transparent",
          "border-bottom-color": "var(--ui-primary-text)",
        },
      },
    },
    /* Radix Themes: radius-3 cards on the Themes scale, a Themes-style star
       scale on grey 7, TabNav-like tree selection and Callout-like dropzone */
    calendar: {
      base: {
        "--ui-calendar-radius": "var(--radius-3, 6px)",
        "--ui-calendar-outside-fg": muted,
        "border-radius": "var(--radius-4, 8px)",
        "box-shadow": "none",
      },
      sizes: {
        sm: { "--ui-calendar-cell": "1.75rem", "font-size": "var(--font-size-1, 12px)" },
        lg: { "--ui-calendar-cell": "2.5rem", "font-size": "var(--font-size-3, 16px)" },
      },
    },
    rating: {
      base: { "--ui-rating-empty": s("gray", 7, "#bcbbc5") },
      sizes: {
        sm: { "--ui-rating-size": "var(--font-size-3, 16px)" },
        lg: { "--ui-rating-size": "var(--font-size-6, 28px)" },
      },
      states: { disabled: { opacity: "0.5" } },
    },
    tree: {
      base: {
        "--ui-tree-line": s("gray", 6, "#e0e1e6"),
        "--ui-tree-item-fs": "var(--font-size-2, 14px)",
        "--ui-tree-item-py": "var(--space-1, 4px)",
        "--ui-tree-hover-bg": s("gray", 3, "#f1f0f3"),
      },
      sizes: {
        sm: { "--ui-tree-item-py": "2px", "--ui-tree-item-fs": "var(--font-size-1, 12px)" },
        lg: { "--ui-tree-item-py": "var(--space-2, 8px)", "--ui-tree-item-fs": "var(--font-size-3, 16px)" },
      },
    },
    "tree-item": {
      base: { "border-radius": "var(--radius-2, 4px)" },
      states: {
        disabled: { opacity: "0.5" },
        active: { "font-weight": "600" },
      },
    },
    timeline: {
      base: {
        "--ui-timeline-line": s("gray", 6, "#e0e1e6"),
        "--ui-timeline-muted": muted,
        "--ui-timeline-fs": "var(--font-size-2, 14px)",
      },
      sizes: {
        sm: { "--ui-timeline-marker-size": "0.5rem", "--ui-timeline-fs": "var(--font-size-1, 12px)" },
        lg: { "--ui-timeline-marker-size": "1rem", "--ui-timeline-fs": "var(--font-size-3, 16px)" },
      },
    },
    dropzone: {
      base: {
        "--ui-dropzone-radius": "var(--radius-3, 6px)",
        "--ui-dropzone-border": s("gray", 8, "#8d8d96"),
        "--ui-dropzone-bg": "var(--ui-surface)",
      },
      styles: {
        soft: { "--ui-dropzone-bg": "var(--ui-surface-muted)" },
        ghost: { "border-width": "1px", "--ui-dropzone-bg": "transparent" },
      },
      sizes: {
        sm: { "--ui-dropzone-pad": "var(--space-3, 12px)", "--ui-dropzone-min-h": "6rem", "font-size": "var(--font-size-1, 12px)" },
        lg: { "--ui-dropzone-pad": "var(--space-6, 32px)", "--ui-dropzone-min-h": "13rem", "font-size": "var(--font-size-3, 16px)" },
      },
      states: {
        disabled: { opacity: "0.5" },
        active: { "background-color": "var(--ui-c-soft)", "border-color": "var(--ui-c-text)" },
      },
    },
    /* Radix Themes: two-step radius and the Themes type scale */
    "time-picker": {
      base: { "--ui-time-picker-radius": "var(--radius-2, 4px)", "border-radius": "var(--radius-2, 4px)" },
      sizes: {
        sm: { "font-size": "var(--font-size-1, 12px)" },
        lg: { "font-size": "var(--font-size-3, 16px)" },
      },
    },
    "time-picker-column": {
      base: { "font-variant-numeric": "tabular-nums" },
    },
    "time-picker-option": {
      states: {
        active: { "background-color": "var(--ui-c)", color: "var(--ui-on-c)", "font-weight": "600" },
        disabled: { opacity: "0.4", "text-decoration": "line-through" },
      },
    },
    /* the header select and footer take the calendar's radius and rule */
    "calendar-select": {
      base: { "border-radius": "var(--radius-2, 4px)", "box-shadow": "none" },
    },
    "calendar-footer": {
      base: { "margin-block-start": "0.75rem", "padding-block-start": "0.75rem" },
    },
    "calendar-header": {
      base: {
        gap: "var(--space-2, 8px)",
      },
    },
    "calendar-title": {
      base: {
        "font-size": "var(--font-size-2, 14px)",
        "font-weight": "600",
      },
    },
    "calendar-nav": {
      base: {
        "border-radius": "var(--radius-2, 4px)",
        "border-color": "var(--ui-border)",
      },
    },
    "calendar-grid": {
      base: {
        "& th": {
          "font-weight": "500",
        },
      },
    },
    "calendar-day": {
      base: {
        "border-radius": "var(--radius-2, 4px)",
      },
    },
    "rating-star": {
      base: {
        padding: "0 0.0625em",
      },
    },
    "tree-group": {
      base: {
        "margin-block": "1px",
      },
    },
    "timeline-item": {
      base: {
        "column-gap": "var(--space-3, 12px)",
      },
    },
    "timeline-content": {
      base: {
        gap: "var(--space-1, 4px)",
      },
    },
    "timeline-time": {
      base: {
        "font-size": "var(--font-size-1, 12px)",
      },
    },
    "timeline-title": {
      base: {
        "font-weight": "600",
      },
    },
    "timeline-body": {
      base: {
        "font-size": "var(--font-size-1, 12px)",
      },
    },
    "dropzone-icon": {
      base: {
        color: "var(--ui-c-text)",
      },
    },
    "dropzone-title": {
      base: {
        "font-weight": "600",
      },
    },
    "dropzone-hint": {
      base: {
        "font-size": "var(--font-size-1, 12px)",
      },
    },
    "dropzone-input": {
      base: {
        "border-radius": "inherit",
      },
    },
    "dropzone-file": {
      base: {
        "border-radius": "var(--radius-2, 4px)",
        "background-color": "var(--ui-surface)",
      },
    },
    "timeline-marker": {
      base: { "box-shadow": "0 0 0 4px var(--ui-surface)" },
    },
    resizable: {
      base: {
        gap: "var(--space-2, 0.5rem)",
        "--ui-resizable-radius": "var(--radius-2, var(--ui-radius))",
      },
      styles: {
        outline: {
          "& > .ui-resizable-panel": { "border-color": "var(--gray-7, var(--ui-border))" },
        },
      },
      sizes: {
        sm: { "--ui-resizable-hit": "1.5rem" },
        lg: { "--ui-resizable-hit": "2rem" },
      },
    },
    "resizable-panel": {
      base: {
        "background-color": "var(--ui-resizable-panel-bg, var(--gray-1, var(--ui-surface)))",
        color: "var(--gray-12, var(--ui-surface-fg))",
      },
    },
    "resizable-handle": {
      base: {
        "--ui-resizable-line-color": "var(--ui-surface-fg)",
        "--ui-resizable-grip": "var(--gray-12, var(--ui-surface-fg))",
        "--ui-resizable-active-color": "var(--blue-9, var(--ui-ring))",
        "--ui-resizable-drag-bg": "var(--blue-2, var(--ui-surface-muted))",
      },
    },
    "input-otp": {
      /* set on the root so ui-sm / ui-lg can re-point it for the cells */
      base: { "--ui-otp-slot": "2.75rem" },
      sizes: {
        sm: { "--ui-otp-slot": "2rem", "font-size": "0.875rem" },
        lg: { "--ui-otp-slot": "3rem", "font-size": "1.125rem" },
      },
      states: { disabled: opacityStates.disabled },
    },
    "input-otp-slot": {
      base: {
        "border-radius": "var(--radius-3, var(--ui-radius))",
        "border-color": "var(--ui-field-c, var(--gray-a6, var(--ui-border)))",
        "background-color": "var(--gray-1, var(--ui-surface))",
        color: "var(--gray-12, var(--ui-surface-fg))",
        "&:focus-visible": { outline: "0", "border-color": "var(--ui-field-c, var(--accent-9, var(--ui-ring)))", "box-shadow": fieldRing },
      },
    },
    "input-otp-separator": { base: { color: "var(--gray-a9, color-mix(in oklab, var(--ui-surface-fg) 50%, transparent))" } },
    sidebar: {
      base: {
        "--ui-sidebar-bg": "var(--gray-1, var(--ui-surface))",
        "--ui-sidebar-border": "var(--gray-a4, var(--ui-border))",
        color: "var(--gray-12, var(--ui-surface-fg))",
      },
      styles: {
        ghost: { "--ui-sidebar-bg": "transparent", "--ui-sidebar-border": "transparent" },
        soft: { "--ui-sidebar-bg": "var(--gray-2, var(--ui-surface-muted))" },
      },
      sizes: {
        sm: { "--ui-sidebar-w": "13.5rem", "--ui-sidebar-pad": "0.5rem", "font-size": "var(--ui-text-sm)" },
        lg: { "--ui-sidebar-w": "19rem", "--ui-sidebar-pad": "1rem", "font-size": "var(--ui-text-lg)" },
      },
    },
    "sidebar-inset": { base: { "background-color": "var(--gray-1, var(--ui-surface))", color: "var(--gray-12, var(--ui-surface-fg))" } },
    "sidebar-header": { base: {} },
    "sidebar-footer": { base: { "border-block-start-color": "var(--gray-a4, var(--ui-border))" } },
    "sidebar-group": { base: {} },
    "sidebar-label": { base: { "font-size": "var(--font-size-1, 12px)", "font-weight": "500" } },
    /* Headless consumers: the surface parts carry the same skin vars as
       their anchored siblings; the library owns position and visibility. */
    "tooltip-surface": {
      base: {
        "--ui-tooltip-fs": "var(--font-size-1, 12px)",
        "--ui-tooltip-pad-y": "var(--space-1, 4px)",
        "--ui-tooltip-pad-x": "var(--space-2, 8px)",
        "--ui-tooltip-bg": "var(--ui-neutral)",
        "--ui-tooltip-fg": "var(--ui-neutral-fg)",
        "border-radius": "var(--radius-2, 4px)",
        "font-weight": "400",
      },
      styles: {
        outline: { "--ui-tooltip-bg": "var(--ui-surface)", "--ui-tooltip-fg": "var(--ui-surface-fg)" },
        soft: { "--ui-tooltip-bg": "var(--ui-c-soft)", "--ui-tooltip-fg": "var(--ui-c-soft-fg)" },
      },
      sizes: {
        sm: { "--ui-tooltip-fs": "11px" },
        lg: { "--ui-tooltip-fs": "var(--font-size-2, 14px)", "--ui-tooltip-pad-y": "var(--space-2, 8px)", "--ui-tooltip-pad-x": "var(--space-3, 12px)" },
      },
    },
    "popover-surface": {
      base: { "--ui-popover-w": "14rem", "--ui-popover-pad": "12px" },
      sizes: {
        sm: { "--ui-popover-w": "10rem", "--ui-popover-pad": "8px" },
        lg: { "--ui-popover-w": "18rem", "--ui-popover-pad": "16px" },
      },
    },
    progressbar: {
      base: { "--ui-progress-h": "6px", "--ui-progress-track": "var(--ui-surface-muted)" },
      styles: {
        outline: { "--ui-progress-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-progress-track": "transparent" },
      },
      sizes: { sm: { "--ui-progress-h": "4px" }, lg: { "--ui-progress-h": "8px" } },
    },
    "progressbar-indicator": {},
    "navigation-menu": { sizes: { sm: {}, lg: {} } },
    "navigation-list": {},
    "navigation-item": {},
    "navigation-trigger": {
      base: { "--ui-navigation-hover": "transparent", "border-radius": "var(--radius-2, 4px)" },
      states: { disabled: {}, active: {} },
    },
    "navigation-link": {
      base: { "--ui-navigation-hover": "transparent", "border-radius": "var(--radius-2, 4px)" },
      states: { disabled: {}, active: {} },
    },
    "navigation-content": {
      base: { "border-radius": "var(--radius-4, 8px)", "box-shadow": "0 10px 30px -12px rgb(0 0 0 / 0.3)" },
    },
    "navigation-viewport": {},
    "navigation-indicator": {},
  },
});
