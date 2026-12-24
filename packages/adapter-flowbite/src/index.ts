import { defineAdapter } from "uniskin/adapter";

/**
 * Flowbite visual style for Uniskin: pure CSS, no Flowbite package, no
 * Flowbite JavaScript.
 *
 * Flowbite is built from Tailwind utilities, so its design tokens are
 * Tailwind's palette. Every colour here is a `var(--color-*)` reference to
 * Tailwind v4's theme variable with the palette value as the fallback, so a
 * project that overrides `--color-blue-700` in `@theme` re-themes the skin,
 * and one that does not still gets Flowbite's default look. Dark mode is
 * Flowbite's: the `.dark` class (also `[data-theme="dark"]` and
 * `prefers-color-scheme`).
 *
 * Every component and every documented modifier is defined (see
 * `checkAdapter` in `uniskin/conformance`).
 */

const c = (name: string, hex: string) => `var(--color-${name}, ${hex})`;

/* ---- palette --------------------------------------------------------- */

const light = {
  "--ui-primary": c("blue-700", "#1447e6"),
  "--ui-primary-fg": "#fff",
  "--ui-secondary": c("purple-700", "#8200db"),
  "--ui-secondary-fg": "#fff",
  "--ui-success": c("green-700", "#008236"),
  "--ui-success-fg": "#fff",
  "--ui-warning": c("yellow-400", "#fdc700"),
  "--ui-warning-fg": c("gray-900", "#101828"),
  "--ui-danger": c("red-700", "#c10007"),
  "--ui-danger-fg": "#fff",

  /* Flowbite's hover shades (hover:bg-*-800) */
  "--ui-primary-hover": c("blue-800", "#193cb8"),
  "--ui-secondary-hover": c("purple-800", "#6e11b0"),
  "--ui-success-hover": c("green-800", "#016630"),
  "--ui-warning-hover": c("yellow-500", "#f0b100"),
  "--ui-danger-hover": c("red-800", "#9f0712"),

  /* alerts and badges: bg-*-50 / 100 with text-*-800 */
  "--ui-primary-soft": c("blue-100", "#dbeafe"),
  "--ui-primary-soft-fg": c("blue-800", "#193cb8"),
  "--ui-secondary-soft": c("purple-100", "#f3e8ff"),
  "--ui-secondary-soft-fg": c("purple-800", "#6e11b0"),
  "--ui-success-soft": c("green-100", "#dcfce7"),
  "--ui-success-soft-fg": c("green-800", "#016630"),
  "--ui-warning-soft": c("yellow-100", "#fef9c2"),
  "--ui-warning-soft-fg": c("yellow-800", "#894b00"),
  "--ui-danger-soft": c("red-100", "#ffe2e2"),
  "--ui-danger-soft-fg": c("red-800", "#9f0712"),

  /* each intent as text on white; Flowbite's yellow is a fill only */
  "--ui-primary-text": c("blue-700", "#1447e6"),
  "--ui-secondary-text": c("purple-700", "#8200db"),
  "--ui-success-text": c("green-700", "#008236"),
  "--ui-warning-text": c("yellow-800", "#894b00"),
  "--ui-danger-text": c("red-700", "#c10007"),

  "--ui-neutral": c("gray-800", "#1e2939"),
  "--ui-neutral-fg": "#fff",
  "--ui-neutral-soft": c("gray-100", "#f3f4f6"),
  "--ui-neutral-soft-fg": c("gray-900", "#101828"),

  "--ui-surface": "#fff",
  "--ui-surface-fg": c("gray-900", "#101828"),
  "--ui-surface-muted": c("gray-100", "#f3f4f6"),
  "--ui-border": c("gray-200", "#e5e7eb"),
  "--ui-ring": c("blue-600", "#155dfc"),
  "--ui-radius": "0.5rem",
  "--ui-font-sans":
    "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  "--ui-text-sm": "0.875rem",
  "--ui-text-md": "0.875rem",
  "--ui-text-lg": "1rem",
  "--ui-overlay": "rgb(17 24 39 / 0.5)",
  "--ui-overlay-soft": "rgb(255 255 255 / 0.6)",
  "--ui-info": c("cyan-700", "#007595"),
  "--ui-info-fg": "#fff",
  "--ui-info-hover": c("cyan-800", "#005f78"),
  "--ui-info-soft": c("cyan-100", "#cefafe"),
  "--ui-info-soft-fg": c("cyan-800", "#005f78"),
  "--ui-info-text": c("cyan-700", "#007595"),

  /* chart palette: the *-600 steps — *-500 is the Flowbite brand brightness
     but lands under 3:1 on white for several hues */
  "--ui-chart-1": c("blue-600", "#155dfc"),
  "--ui-chart-2": c("emerald-600", "#009966"),
  "--ui-chart-3": c("orange-600", "#f54900"),
  "--ui-chart-4": c("indigo-600", "#4f39f6"),
  "--ui-chart-5": c("pink-600", "#e60076"),
  "--ui-chart-6": c("cyan-600", "#0092b8"),
  "--ui-chart-7": c("violet-600", "#7f22fe"),
  "--ui-chart-8": c("red-600", "#e7000b"),
  "--ui-chart-muted": c("gray-500", "#6a7282"),
  "--ui-chart-grid": c("gray-200", "#e5e7eb"),
  "--ui-dark": c("gray-800", "#1e2939"),
  "--ui-dark-fg": "#fff",
  "--ui-dark-hover": c("gray-900", "#101828"),
  "--ui-dark-soft": c("gray-100", "#f3f4f6"),
  "--ui-dark-soft-fg": c("gray-800", "#1e2939"),
  "--ui-dark-text": c("gray-800", "#1e2939"),
};

/* Flowbite dark: gray-800 cards on a gray-900 page, text gray-400 / white,
   blue-600 fills, *-900 tints with *-300 text */
const dark = {
  ...light,
  "--ui-primary": c("blue-600", "#155dfc"),
  "--ui-primary-hover": c("blue-700", "#1447e6"),
  "--ui-secondary": c("purple-600", "#9810fa"),
  "--ui-secondary-hover": c("purple-700", "#8200db"),
  "--ui-danger": c("red-600", "#e7000b"),
  "--ui-danger-hover": c("red-700", "#c10007"),

  "--ui-primary-text": c("blue-300", "#8ec5ff"),
  "--ui-secondary-text": c("purple-400", "#c27aff"),
  "--ui-success-text": c("green-400", "#05df72"),
  "--ui-warning-text": c("yellow-300", "#ffdf20"),
  "--ui-danger-text": c("red-400", "#ff6467"),

  "--ui-primary-soft": c("blue-900", "#1c398e"),
  "--ui-primary-soft-fg": c("blue-300", "#8ec5ff"),
  "--ui-secondary-soft": c("purple-900", "#59168b"),
  "--ui-secondary-soft-fg": c("purple-300", "#dab2ff"),
  "--ui-success-soft": c("green-900", "#0d542b"),
  "--ui-success-soft-fg": c("green-300", "#7bf1a8"),
  "--ui-warning-soft": c("yellow-900", "#733e0a"),
  "--ui-warning-soft-fg": c("yellow-300", "#ffdf20"),
  "--ui-danger-soft": c("red-900", "#82181a"),
  "--ui-danger-soft-fg": c("red-300", "#ffa2a2"),

  "--ui-neutral": c("gray-200", "#e5e7eb"),
  "--ui-neutral-fg": c("gray-900", "#101828"),
  "--ui-neutral-soft": c("gray-700", "#364153"),
  "--ui-neutral-soft-fg": "#fff",

  "--ui-surface": c("gray-800", "#1e2939"),
  "--ui-surface-fg": "#fff",
  "--ui-surface-muted": c("gray-700", "#364153"),
  "--ui-border": c("gray-600", "#4a5565"),
  "--ui-ring": c("blue-400", "#51a2ff"),
  "--ui-overlay": "rgb(17 24 39 / 0.7)",
  "--ui-overlay-soft": "rgb(31 41 55 / 0.6)",
  "--ui-info-text": c("cyan-400", "#00d3f2"),
  "--ui-info-soft": c("cyan-900", "#104e64"),
  "--ui-info-soft-fg": c("cyan-300", "#53eafd"),

  /* same hues one step lighter for the dark surface */
  "--ui-chart-1": c("blue-400", "#51a2ff"),
  "--ui-chart-2": c("emerald-400", "#00d492"),
  "--ui-chart-3": c("orange-400", "#ff8904"),
  "--ui-chart-4": c("indigo-400", "#7c86ff"),
  "--ui-chart-5": c("pink-400", "#fb64b6"),
  "--ui-chart-6": c("cyan-400", "#00d3f2"),
  "--ui-chart-7": c("violet-400", "#a684ff"),
  "--ui-chart-8": c("red-400", "#ff6467"),
  "--ui-chart-muted": c("gray-400", "#99a1af"),
  "--ui-chart-grid": c("gray-600", "#4a5565"),
  "--ui-dark": c("gray-100", "#f3f4f6"),
  "--ui-dark-fg": c("gray-900", "#101828"),
  "--ui-dark-hover": c("gray-300", "#d1d5dc"),
  "--ui-dark-soft": c("gray-700", "#364153"),
  "--ui-dark-soft-fg": c("gray-100", "#f3f4f6"),
  "--ui-dark-text": c("gray-100", "#f3f4f6"),
};

/* ---- shared fragments ------------------------------------------------- */

/* Flowbite's focus is ring-4 in a pale blue (about 1.7:1 on white, under
   WCAG 1.4.11's 3:1): the same 4px footprint, solid, after a gap */
const ring = "0 0 0 2px var(--ui-surface), 0 0 0 4px var(--ui-c-text, var(--ui-ring))";
const fieldRing = "var(--ui-field-focus-ring, 0 0 0 2px var(--ui-surface), 0 0 0 4px var(--ui-field-c, var(--ui-ring)))";

/* Flowbite's gray-300 control border is 1.5:1 on white; controls must reach
   3:1, so they use gray-500 (4.8:1) in light and gray-400 in dark */
const controlBorder = "color-mix(in oklab, var(--ui-surface-fg) 55%, var(--ui-surface))";

const control = {
  padding: "0.625rem",
  "font-size": "0.875rem",
  "font-weight": "400",
  "line-height": "1.25rem",
  "border-radius": "0.5rem",
  "border-width": "1px",
  "border-color": `var(--ui-field-c, ${controlBorder})`,
  /* bg-gray-50 / dark:bg-gray-700 */
  "background-color": "var(--ui-surface-muted)",
  "box-shadow": "none",
  transition: "border-color 0.15s ease, box-shadow 0.15s ease",
  "&:hover": { "border-color": `var(--ui-field-c, ${controlBorder})` },
  "&:focus-visible": { outline: "0", "border-color": "var(--ui-field-c, var(--ui-ring))", "box-shadow": fieldRing },
};
const controlStyles = {
  outline: { "background-color": "var(--ui-surface)", "border-color": "var(--ui-field-c, var(--ui-c-text))" },
  ghost: { "background-color": "transparent", "border-color": "transparent" },
  soft: { "background-color": "var(--ui-c-soft, var(--ui-surface-muted))", "border-color": "transparent" },
};
const controlSizes = {
  sm: { padding: "0.5rem", "font-size": "0.75rem", "border-radius": "0.5rem" },
  lg: { padding: "1rem", "font-size": "1rem", "border-radius": "0.5rem" },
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

const checkBase = { "--ui-check-size": "1rem", "border-color": controlBorder, "border-radius": "0.25rem" };
const checkStyles = {
  outline: { "border-color": "var(--ui-c-text)", "border-width": "2px" },
  ghost: { "background-color": "var(--ui-surface-muted)" },
  soft: { "background-color": "var(--ui-c-soft)" },
};
const checkSizes = { sm: { "--ui-check-size": "0.875rem" }, lg: { "--ui-check-size": "1.25rem" } };

/* Flowbite alerts: bg-*-50 with text-*-800 and no border (the tint is the
   edge); the tint applies only when no style class overrides it */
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
  sm: { "--ui-skeleton-h": "0.5rem" },
  lg: { "--ui-skeleton-h": "1rem" },
};
const skeletonTextSizes = {
  sm: { "--ui-skeleton-h": "0.75em" },
  lg: { "--ui-skeleton-h": "1.25em" },
};
const skeletonCircleSizes = {
  sm: { "--ui-skeleton-w": "2rem" },
  lg: { "--ui-skeleton-w": "3.5rem" },
};

export default defineAdapter({
  name: "flowbite",
  darkTokens: dark,
  tokens: light,
  components: {
    /* ---- buttons: px-5 py-2.5 text-sm font-medium rounded-lg -------- */
    button: {
      base: {
        padding: "0.625rem 1.25rem",
        "font-size": "0.875rem",
        "font-weight": "500",
        "line-height": "1.25rem",
        "border-radius": "0.5rem",
        gap: "0.5rem",
        transition: "none",
        "&:focus-visible": { outline: "0", "box-shadow": ring },
      },
      styles: {
        outline: { "&:hover": { "background-color": "var(--ui-c)", color: "var(--ui-on-c)", "border-color": "var(--ui-c)" } },
        /* Flowbite "alternative": a plain button that gains a fill on hover */
        ghost: { "&:hover": { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)" } },
        soft: { "&:hover": { "background-color": "var(--ui-c-soft-hover, var(--ui-c))", color: "var(--ui-on-c)" } },
      },
      sizes: {
        sm: { padding: "0.375rem 0.75rem", "font-size": "0.75rem" },
        lg: { padding: "0.75rem 1.5rem", "font-size": "1rem" },
      },
      states: opacityStates,
    },

    "button-group": {
      base: {
        "--ui-button-group-radius": "0.5rem",
        "--ui-button-group-separator": "color-mix(in oklab, currentColor 42%, transparent)",
      },
    },

    /* Flowbite input-group examples: a slightly stronger muted addon beside
       the gray-50/gray-700 control, with control-sized joined buttons. */
    "input-group": {
      base: {
        "--ui-input-group-radius": "0.5rem",
      },
      sizes: {
        sm: {
          "--ui-input-group-fs": "0.75rem",
          "--ui-input-addon-px": "0.5rem",
          "& > :is(.ui-input, .ui-select)": {
            padding: "0.5rem",
            "font-size": "0.75rem",
          },
          "& > .ui-select": { "padding-right": "2rem", "padding-inline-end": "2rem" },
          "& > .ui-button": { padding: "0.375rem 0.75rem", "font-size": "0.75rem" },
        },
        lg: {
          "--ui-input-group-fs": "1rem",
          "--ui-input-addon-px": "1rem",
          "& > :is(.ui-input, .ui-select)": {
            padding: "1rem",
            "font-size": "1rem",
          },
          "& > .ui-select": { "padding-right": "2.5rem", "padding-inline-end": "2.5rem" },
          "& > .ui-button": { padding: "0.75rem 1.5rem", "font-size": "1rem" },
        },
      },
    },

    "input-addon": {
      base: {
        "--ui-input-addon-bg":
          "color-mix(in oklab, var(--ui-surface-muted) 85%, var(--ui-border))",
        "--ui-input-addon-fg": "var(--ui-surface-fg)",
        "--ui-input-addon-border": controlBorder,
      },
    },

    /* Flowbite text links: coloured inline text, always underlined here,
       with the same 4px solid focus footprint as the buttons. */
    link: {
      base: {
        "--ui-link-underline-offset": "0.15em",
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
    file: {
      base: {
        ...control,
        "--ui-file-button-radius": "0.375rem",
        "--ui-file-button-pad-x": "0.875rem",
        "--ui-file-button-pad-y": "0.375rem",
        "&::file-selector-button": { "font-weight": "500" },
      },
      styles: controlStyles,
      sizes: {
        sm: { ...controlSizes.sm, "--ui-file-button-pad-x": "0.625rem", "--ui-file-button-pad-y": "0.25rem" },
        lg: { ...controlSizes.lg, "--ui-file-button-pad-x": "1.125rem", "--ui-file-button-pad-y": "0.5rem" },
      },
      states: controlStates,
    },
    input: { base: control, styles: controlStyles, sizes: controlSizes, states: controlStates },
    textarea: { base: { ...control, "min-height": "5rem" }, styles: controlStyles, sizes: controlSizes, states: controlStates },
    select: { base: control, styles: controlStyles, sizes: controlSizes, states: controlStates },
    checkbox: { base: checkBase, styles: checkStyles, sizes: checkSizes, states: opacityStates },
    radio: {
      base: { "--ui-radio-size": "1rem", "border-color": controlBorder },
      styles: checkStyles,
      sizes: { sm: { "--ui-radio-size": "0.875rem" }, lg: { "--ui-radio-size": "1.25rem" } },
      states: opacityStates,
    },
    /* Flowbite toggle: w-11 h-6 pill, thumb 20px */
    switch: {
      base: { "--ui-switch-size": "1.5rem", "--ui-switch-pad": "2px" },
      styles: checkStyles,
      sizes: { sm: { "--ui-switch-size": "1.25rem" }, lg: { "--ui-switch-size": "1.75rem" } },
      states: opacityStates,
    },
    field: { base: { "--ui-field-gap": "0.5rem" } },
    "field-label": { base: { "font-size": "0.875rem", "font-weight": "500", "margin-bottom": "0.5rem" } },
    "field-hint": { base: { "font-size": "0.875rem", color: "var(--ui-hint, color-mix(in oklab, var(--ui-surface-fg) 70%, var(--ui-surface)))" } },
    "field-error": { base: { "font-size": "0.875rem", color: "var(--ui-danger-text, var(--ui-danger))" } },

    /* ---- card: bg-white border border-gray-200 rounded-lg shadow-sm p-6 */
    card: {
      base: {
        "--ui-card-pad": "1.5rem",
        "border-radius": "0.5rem",
        "border-color": "var(--ui-border)",
        "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      },
      styles: {
        outline: { "border-color": "var(--ui-c-border, var(--ui-c))", "border-width": "2px" },
        ghost: { "border-color": "transparent", "box-shadow": "none", "background-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", "border-color": "transparent" },
      },
      sizes: { sm: { "--ui-card-pad": "1rem" }, lg: { "--ui-card-pad": "2rem" } },
      states: opacityStates,
    },
    "card-header": { base: { "border-bottom": "0", "padding-bottom": "0", "font-weight": "700", "font-size": "1.25rem" } },
    "card-body": { base: { padding: "var(--ui-card-pad, 1.5rem)" } },
    "card-footer": { base: { "border-top": "0", "background-color": "transparent" } },

    /* ---- badge: text-xs font-medium px-2.5 py-0.5 rounded ------------ */
    badge: {
      base: {
        padding: "0.125rem 0.625rem",
        "font-size": "0.75rem",
        "font-weight": "500",
        "line-height": "1rem",
        "border-radius": "0.25rem",
        /* bg-*-100 text-*-800 is Flowbite's default badge */
        "background-color": "var(--ui-c-soft)",
        color: "var(--ui-c-soft-fg)",
        "border-color": "transparent",
      },
      styles: {
        outline: { "background-color": "transparent", color: "var(--ui-c-text)", "border-color": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "background-color": "transparent", "border-color": "transparent", color: "var(--ui-c-text)" },
        soft: { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)" },
      },
      sizes: { sm: { "font-size": "0.75rem", padding: "0.125rem 0.375rem" }, lg: { "font-size": "0.875rem", padding: "0.25rem 0.625rem", "border-radius": "0.25rem" } },
      states: opacityStates,
    },

    /* ---- alert: p-4 text-sm rounded-lg bg-*-50 text-*-800 ----------- */
    alert: {
      base: { padding: "1rem", "font-size": "0.875rem", "border-radius": "0.5rem", "border-width": "1px", "border-color": "transparent" },
      intents: { primary: alertIntent, secondary: alertIntent, success: alertIntent, warning: alertIntent, danger: alertIntent, info: alertIntent, dark: alertIntent },
      styles: {
        outline: { "background-color": "transparent", color: "var(--ui-c-text)", "border-color": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "background-color": "transparent", "border-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)", "border-color": "transparent" },
      },
      sizes: { sm: { padding: "0.5rem 0.75rem", "font-size": "0.75rem" }, lg: { padding: "1.25rem", "font-size": "1rem" } },
      states: opacityStates,
    },

    /* ---- table: text-sm, uppercase text-xs gray-50 header, row rules - */
    table: {
      base: {
        "--ui-table-pad-y": "1rem",
        "--ui-table-pad-x": "1.5rem",
        "--ui-table-border": "var(--ui-border)",
        "--ui-table-stripe": "var(--ui-surface-muted)",
        "--ui-table-row-hover": "var(--ui-surface-muted)",
        "--ui-table-head-bg": "var(--ui-surface-muted)",
        "font-size": "0.875rem",
      },
      styles: {
        outline: { "--ui-table-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-table-border": "transparent" },
        soft: { "--ui-table-stripe": "var(--ui-c-soft, var(--ui-surface-muted))" },
      },
      sizes: {
        sm: { "--ui-table-pad-y": "0.5rem", "--ui-table-pad-x": "0.75rem" },
        lg: { "--ui-table-pad-y": "1.25rem", "--ui-table-pad-x": "1.75rem" },
      },
      states: { loading: { cursor: "progress" } },
    },
    "table-wrap": { base: { "border-radius": "0.5rem", "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)" } },
    "chart-legend": {},
    "chart-swatch": { base: { "--ui-chart-swatch-radius": "0.125rem" } },
    "chart-tooltip": { base: { "box-shadow": "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)" } },
    "table-sort": { base: { "font-weight": "600" } },
    "drag-handle": { base: { "border-radius": "0.375rem" } },
    "drop-indicator": { base: {} },

    /* ---- accordion: bordered, rounded ends, p-5 font-medium trigger - */
    accordion: {
      base: {
        "--ui-accordion-pad-x": "1.25rem",
        "--ui-accordion-pad-y": "1.25rem",
        "--ui-accordion-border": "var(--ui-border)",
        "--ui-accordion-hover": "var(--ui-surface-muted)",
        "border-radius": "0.75rem",
      },
      styles: {
        outline: { "--ui-accordion-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-accordion-border": "transparent" },
        soft: { "--ui-accordion-soft-bg": "var(--ui-c-soft)" },
      },
      sizes: {
        sm: { "--ui-accordion-pad-x": "0.75rem", "--ui-accordion-pad-y": "0.75rem" },
        lg: { "--ui-accordion-pad-x": "1.75rem", "--ui-accordion-pad-y": "1.5rem" },
      },
    },
    "accordion-item": { base: { "background-color": "var(--ui-surface)" } },
    "accordion-trigger": { base: { "font-weight": "500", "font-size": "1rem" } },
    "accordion-panel": { base: { "font-size": "1rem" } },
    /* Flowbite collapse: gray-200 bordered box, rounded-xl, gray hover */
    collapsible: {
      base: {
        "--ui-collapsible-border": "var(--ui-border)",
        "--ui-collapsible-hover": "var(--ui-surface-muted)",
        "--ui-collapsible-pad-x": "1.25rem",
        "--ui-collapsible-pad-y": "1.25rem",
        "border-radius": "0.75rem",
      },
      sizes: {
        sm: { "--ui-collapsible-pad-x": "0.75rem", "--ui-collapsible-pad-y": "0.75rem" },
        lg: { "--ui-collapsible-pad-x": "1.75rem", "--ui-collapsible-pad-y": "1.5rem" },
      },
    },
    "collapsible-trigger": { base: { "font-weight": "500", "font-size": "1rem" } },
    "collapsible-panel": { base: { "font-size": "1rem" } },

    /* ---- progress: h-2.5 gray-200 track, blue-600 bar --------------- */
    progress: {
      base: { "--ui-progress-h": "0.625rem", "--ui-progress-track": "var(--ui-surface-muted)" },
      styles: {
        outline: { "--ui-progress-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-progress-track": "transparent" },
      },
      sizes: { sm: { "--ui-progress-h": "0.375rem" }, lg: { "--ui-progress-h": "1rem" } },
    },

    /* ---- tooltip: px-3 py-2 text-sm font-medium bg-gray-900 -------- */
    tooltip: {
      base: {
        "--ui-tooltip-fs": "0.875rem",
        "--ui-tooltip-pad-y": "0.5rem",
        "--ui-tooltip-pad-x": "0.75rem",
        "--ui-tooltip-bg": c("gray-900", "#101828"),
        "--ui-tooltip-fg": "#fff",
        "border-radius": "0.5rem",
        "font-weight": "500",
        "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      },
      styles: {
        outline: { "--ui-tooltip-bg": "var(--ui-surface)", "--ui-tooltip-fg": "var(--ui-surface-fg)" },
        soft: { "--ui-tooltip-bg": "var(--ui-c-soft)", "--ui-tooltip-fg": "var(--ui-c-soft-fg)" },
      },
      sizes: {
        sm: { "--ui-tooltip-fs": "0.75rem", "--ui-tooltip-pad-y": "0.25rem", "--ui-tooltip-pad-x": "0.5rem" },
        lg: { "--ui-tooltip-fs": "1rem", "--ui-tooltip-pad-y": "0.625rem", "--ui-tooltip-pad-x": "1rem" },
      },
      states: { active: { visibility: "visible", opacity: "1" } },
    },
    "tooltip-anchor": { base: { "vertical-align": "middle" } },

    /* ---- toast: max-w-xs p-4 text-gray-500 bg-white rounded-lg shadow-sm */
    toast: {
      base: {
        "--ui-toast-w": "20rem",
        "--ui-toast-fs": "0.875rem",
        "--ui-toast-pad-x": "1rem",
        "--ui-toast-pad-y": "1rem",
        "--ui-toast-gap": "1rem",
        "--ui-toast-edge": "transparent",
        "--ui-toast-shadow": "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
        "border-radius": "0.5rem",
      },
      styles: { outline: {}, soft: {} },
      sizes: {
        sm: { "--ui-toast-fs": "0.75rem", "--ui-toast-pad-x": "0.75rem", "--ui-toast-pad-y": "0.75rem" },
        lg: { "--ui-toast-fs": "1rem", "--ui-toast-pad-x": "1.25rem", "--ui-toast-pad-y": "1.25rem" },
      },
      states: { loading: { cursor: "progress" } },
    },
    "toast-region": { base: { "--ui-toast-offset": "1.25rem" } },

    /* ---- dropdown: rounded-lg shadow-sm, w-44, px-4 py-2 items ------ */
    dropdown: { base: { "vertical-align": "middle" } },
    menu: {
      base: {
        "--ui-menu-fs": "0.875rem",
        "--ui-menu-w": "11rem",
        "--ui-menu-pad": "0.25rem 0",
        "--ui-menu-gap": "0.5rem",
        "--ui-menu-shadow": "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
        "--ui-menu-item-py": "0.5rem",
        "--ui-menu-item-px": "1rem",
        "border-color": "var(--ui-border)",
        "border-radius": "0.5rem",
        gap: "0",
      },
      styles: {
        ghost: { "border-color": "transparent", "box-shadow": "none" },
        soft: { "background-color": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-menu-fs": "0.75rem", "--ui-menu-item-py": "0.25rem", "--ui-menu-item-px": "0.75rem" },
        lg: { "--ui-menu-fs": "1rem", "--ui-menu-item-py": "0.625rem", "--ui-menu-item-px": "1.25rem" },
      },
    },
    "menu-item": {
      base: {
        "--ui-menu-item-hover-bg": "var(--ui-surface-muted)",
        "--ui-menu-item-hover-fg": "var(--ui-surface-fg)",
        "border-radius": "0",
        "font-weight": "400",
      },
      sizes: {
        sm: { "--ui-menu-fs": "0.75rem", "--ui-menu-item-py": "0.25rem", "--ui-menu-item-px": "0.75rem" },
        lg: { "--ui-menu-fs": "1rem", "--ui-menu-item-py": "0.625rem", "--ui-menu-item-px": "1.25rem" },
      },
      states: {
        disabled: { opacity: "0.5", "pointer-events": "none" },
        active: { "background-color": "var(--ui-surface-muted)", color: "var(--ui-primary-text)", "font-weight": "500" },
      },
    },
    "menu-label": { base: { "font-size": "0.75rem", "font-weight": "500" } },
    "menu-separator": { base: { margin: "0.25rem 0", "background-color": "var(--ui-border)" } },

    /* ---- Flowbite list group: rounded-lg, gray separators, muted hover */
    list: {
      base: {
        "--ui-list-border": "var(--ui-border)",
        "--ui-list-separator": "var(--ui-border)",
        "--ui-list-radius": "0.5rem",
        "--ui-list-item-py": "0.75rem",
        "--ui-list-item-px": "1rem",
        "--ui-list-item-fs": "0.875rem",
      },
      styles: {
        ghost: { "border-color": "transparent" },
        soft: { "--ui-list-bg": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-list-item-fs": "0.75rem", "--ui-list-item-py": "0.5rem", "--ui-list-item-px": "0.75rem" },
        lg: { "--ui-list-item-fs": "1rem", "--ui-list-item-py": "1rem", "--ui-list-item-px": "1.25rem" },
      },
    },
    "list-item": {
      base: {
        "--ui-list-item-hover-bg": "color-mix(in oklab, var(--ui-surface-muted) 88%, var(--ui-surface-fg))",
        "--ui-list-item-hover-fg": "var(--ui-surface-fg)",
        "--ui-list-item-active-bg": "var(--ui-surface-muted)",
        "--ui-list-item-active-fg": "var(--ui-primary-text, var(--ui-c-text))",
      },
      intents: {
        secondary: { "--ui-c-text": "var(--ui-secondary-soft-fg)" },
        success: { "--ui-c-text": "var(--ui-success-soft-fg)" },
        danger: { "--ui-c-text": "var(--ui-danger-soft-fg)" },
      },
      states: {
        disabled: { opacity: "0.5" },
        active: { "font-weight": "500" },
      },
    },

    /* ---- stat: Flowbite dashboard statistic typography --------------- */
    stat: {
      base: {
        "--ui-stat-label-color": "color-mix(in oklab, var(--ui-surface-fg) 70%, var(--ui-surface))",
        "--ui-stat-value-size": "1.875rem",
        "--ui-stat-hint-color": "color-mix(in oklab, var(--ui-surface-fg) 70%, var(--ui-surface))",
      },
      sizes: {
        sm: { "--ui-stat-value-size": "1.5rem" },
        lg: { "--ui-stat-value-size": "2.25rem" },
      },
    },
    "stat-label": { base: { "font-size": "0.875rem", "font-weight": "500" } },
    "stat-value": { base: { "font-weight": "800", "letter-spacing": "-0.025em" } },
    "stat-hint": { base: { "font-size": "0.875rem" } },
    /* ---- empty blocks: centred heading/body/actions, muted body ------- */
    empty: {
      base: {
        "--ui-empty-pad": "3rem 1rem",
        "--ui-empty-gap": "1rem",
        "--ui-empty-max-w": "30rem",
        "--ui-empty-title-size": "1.5rem",
        "--ui-empty-description-color": "var(--ui-muted-text, color-mix(in oklab, var(--ui-surface-fg) 72%, var(--ui-surface)))",
      },
      sizes: {
        sm: { "--ui-empty-pad": "1.5rem 1rem", "--ui-empty-gap": "0.75rem", "--ui-empty-title-size": "1.25rem" },
        lg: { "--ui-empty-pad": "4rem 1.5rem", "--ui-empty-gap": "1.25rem", "--ui-empty-title-size": "1.875rem" },
      },
    },
    "empty-title": { base: { "font-weight": "700" } },
    "empty-description": { base: { "font-size": "1rem" } },
    "empty-actions": { base: { gap: "0.75rem" } },

    /* ---- Flowbite stepper: roomy connected markers and muted upcoming copy */
    steps: {
      base: {
        "--ui-steps-gap": "1rem",
        "--ui-step-marker-size": "2rem",
        "--ui-step-label-color": "var(--ui-muted-text, color-mix(in oklab, var(--ui-surface-fg) 72%, var(--ui-surface)))",
        "--ui-step-line": "color-mix(in oklab, var(--ui-surface-fg) 50%, var(--ui-surface))",
      },
      sizes: {
        sm: { "--ui-steps-gap": "0.75rem", "--ui-step-marker-size": "1.5rem", "font-size": "0.875rem" },
        lg: { "--ui-steps-gap": "1.25rem", "--ui-step-marker-size": "2.5rem", "font-size": "1.125rem" },
      },
    },
    step: { base: { gap: "0.5rem" } },

    /* ---- Flowbite navbar: white/gray bordered bar, max-width flex wrapper,
       muted link hover and strong current-page treatment ------------------ */
    navbar: {
      base: {
        "--ui-navbar-h": "3.75rem",
        "--ui-navbar-max-w": "80rem",
        "--ui-navbar-link-hover-bg": "var(--ui-surface-muted)",
        "--ui-navbar-link-radius": "0.375rem",
      },
      styles: {
        ghost: { "--ui-navbar-bg": "transparent", "--ui-navbar-border": "transparent" },
        soft: { "--ui-navbar-bg": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-navbar-h": "3rem", "--ui-navbar-link-py": "0.25rem", "--ui-navbar-link-px": "0.625rem", "font-size": "0.75rem" },
        lg: { "--ui-navbar-h": "4.25rem", "--ui-navbar-link-py": "0.625rem", "--ui-navbar-link-px": "1rem", "font-size": "1rem" },
      },
    },
    "navbar-inner": { base: { "column-gap": "1rem" } },
    "navbar-brand": { base: { "font-weight": "600", "white-space": "nowrap" } },
    "navbar-nav": { base: { gap: "0.25rem" } },
    "navbar-link": {
      base: { "font-weight": "500" },
      states: {
        disabled: { opacity: "0.5", "pointer-events": "none" },
        active: { "font-weight": "600" },
      },
    },
    "navbar-actions": { base: { gap: "0.5rem" } },

    /* ---- scroll area, aspect ratio, carousel and menubar: Flowbite surfaces and 0.5rem radii */
    "scroll-area": {
      base: {
        "--ui-scroll-area-bg": "var(--ui-surface)",
        "--ui-scroll-area-thumb": "color-mix(in oklab, var(--ui-surface-fg) 30%, transparent)",
        "--ui-scroll-area-edge": "var(--ui-border)",
        "border-radius": "0.5rem",
      },
    },
    "aspect-ratio": {
      base: { "--ui-aspect-bg": "var(--ui-surface-muted)", "--ui-aspect-radius": "0.5rem" },
    },
    carousel: {
      base: { "--ui-carousel-dot-active": "var(--ui-surface-fg)", "--ui-carousel-control-size": "2.25rem" },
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
      base: { "--ui-carousel-dot-size": "0.5rem" },
      states: { active: { color: "var(--ui-surface-fg)" } },
    },
    menubar: {
      base: {
        "--ui-menubar-bg": "var(--ui-surface)",
        "--ui-menubar-border": "var(--ui-border)",
        "--ui-menubar-hover-bg": "var(--ui-surface-muted)",
        "--ui-menubar-open-bg": "color-mix(in oklab, var(--ui-surface-fg) 6%, transparent)",
        "border-radius": "0.5rem",
      },
      styles: {
        ghost: { "--ui-menubar-bg": "transparent", "--ui-menubar-border": "transparent" },
        soft: { "--ui-menubar-bg": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-menubar-fs": "0.75rem", "--ui-menubar-trigger-py": "0.25rem", "--ui-menubar-trigger-px": "0.5rem" },
        lg: { "--ui-menubar-fs": "1rem", "--ui-menubar-trigger-py": "0.5rem", "--ui-menubar-trigger-px": "1rem" },
      },
    },
    "menubar-trigger": {
      base: { "font-weight": "500", "border-radius": "0.375rem" },
      states: {
        disabled: { opacity: "0.5", "pointer-events": "none" },
        active: { "font-weight": "600" },
      },
    },

    /* ---- avatar: rounded-full, gray placeholder --------------------- */
    avatar: {
      base: { "--ui-avatar-size": "2.5rem", "font-weight": "500" },
      styles: { soft: { "font-weight": "500" }, outline: { "border-width": "2px" } },
      sizes: { sm: { "--ui-avatar-size": "2rem" }, lg: { "--ui-avatar-size": "3.5rem" } },
    },

    /* ---- skeleton: gray-200 / dark gray-700, animate-pulse ---------- */
    skeleton: {
      base: {
        "--ui-skeleton-bg": "var(--ui-surface-muted)",
        "--ui-skeleton-radius": "9999px",
        "--ui-skeleton-h": "0.625rem",
      },
      sizes: skeletonSizes,
    },
    "skeleton-text": {
      base: { "--ui-skeleton-bg": "var(--ui-surface-muted)", "--ui-skeleton-radius": "9999px" },
      sizes: skeletonTextSizes,
    },
    "skeleton-circle": {
      base: { "--ui-skeleton-bg": "var(--ui-surface-muted)" },
      sizes: skeletonCircleSizes,
    },
    /* Flowbite popover: w-64 text-sm, p-3, rounded-lg border shadow-sm */
    popover: {
      base: { "--ui-popover-w": "16rem", "--ui-popover-pad": "0.75rem" },
      sizes: {
        sm: { "--ui-popover-w": "12rem", "--ui-popover-pad": "0.5rem" },
        lg: { "--ui-popover-w": "20rem", "--ui-popover-pad": "1rem" },
      },
    },
    /* Flowbite kbd: gray fill, semibold label, rounded-md key */
    /* Flowbite popover: rounded-lg, gray-200 border, shadow-md */
    "hover-card": { base: { "vertical-align": "middle" } },
    "hover-card-content": {
      base: {
        "--ui-hover-card-w": "16rem",
        "--ui-hover-card-pad": "1rem",
        "--ui-hover-card-shadow": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
        "border-radius": "0.5rem",
      },
      sizes: {
        sm: { "--ui-hover-card-w": "12rem", "--ui-hover-card-pad": "0.75rem" },
        lg: { "--ui-hover-card-w": "24rem", "--ui-hover-card-pad": "1.25rem" },
      },
      states: { active: { visibility: "visible", opacity: "1" } },
    },
    /* Flowbite toggle buttons: white bordered rounded-lg, gray hover, blue-100 when pressed */
    toggle: {
      base: {
        "--ui-toggle-border": "var(--ui-border)",
        "--ui-toggle-hover": "var(--ui-surface-muted)",
        "border-radius": "0.5rem",
        "font-weight": "500",
      },
      sizes: {
        sm: { padding: "0.375rem 0.75rem", "font-size": "0.75rem" },
        lg: { padding: "0.75rem 1.25rem", "font-size": "1rem" },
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
    "toggle-group": { base: { "--ui-toggle-group-radius": "0.5rem" } },
    /* Flowbite modal-style command: rounded-lg, gray-200 border, shadow-md, gray-100 highlight */
    command: {
      base: {
        "--ui-command-border": "var(--ui-border)",
        "--ui-command-hover": "color-mix(in oklab, var(--ui-surface-fg) 10%, var(--ui-surface))",
        "--ui-command-shadow": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
        "border-radius": "0.5rem",
      },
      sizes: {
        sm: { "--ui-command-w": "22rem" },
        lg: { "--ui-command-w": "36rem" },
      },
    },
    "command-input": { base: { "font-size": "1rem" } },
    "command-list": { base: { "--ui-command-max-h": "18rem" } },
    "command-group": { base: {  } },
    "command-heading": { base: { "font-size": "0.75rem", "font-weight": "500" } },
    "command-item": {
      base: { "font-size": "0.875rem" },
      states: {
        disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
        active: { "background-color": "color-mix(in oklab, var(--ui-surface-fg) 10%, var(--ui-surface))" },
      },
    },
    "command-shortcut": { base: { "font-size": "0.75rem", color: "color-mix(in oklab, var(--ui-surface-fg) 80%, var(--ui-surface))" } },
    "command-empty": { base: { "font-size": "0.875rem" } },
    /* Flowbite editor: a rounded white frame with a gray toolbar and blue-100 pressed buttons */
    editor: {
      base: { "border-radius": "0.5rem", "box-shadow": "0 1px 2px rgb(0 0 0 / 0.05)" },
      states: { disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" } },
    },
    "editor-toolbar": {
      base: { "background-color": "var(--ui-surface-muted)", "border-block-end-color": "var(--ui-border)" },
    },
    "editor-button": {
      base: { "border-radius": "0.375rem", "font-weight": "500" },
      sizes: {
        sm: { "inline-size": "1.75rem", "block-size": "1.75rem" },
        lg: { "inline-size": "2.5rem", "block-size": "2.5rem" },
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
      base: { "--ui-editor-pad-y": "0.625rem", "--ui-editor-pad-x": "0.875rem" },
    },
    prose: {
      base: { "font-family": "var(--ui-font-sans)", "line-height": "1.65" },
      sizes: {
        sm: { "font-size": "0.875rem" },
        lg: { "font-size": "1.125rem" },
      },
    },
    /* chip with a close button; the combobox is the form control */
    tag: {
      base: {
        "--ui-tag-radius": "0.375rem",
        "font-size": "0.75rem",
        "font-weight": "500",
        padding: "0.25rem 0.5rem",
      },
      styles: {
        outline: { "border-width": "1px", "background-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)", "border-color": "transparent" },
      },
      sizes: { sm: { "font-size": "0.75rem", padding: "0.125rem 0.375rem" }, lg: { "font-size": "0.875rem", padding: "0.375rem 0.625rem" } },
      states: { disabled: opacityStates.disabled, active: opacityStates.active },
    },
    "tag-remove": { base: { opacity: "0.6" } },
    combobox: {
      base: {
        "border-color": `var(--ui-field-c, ${controlBorder})`,
        "border-radius": "0.5rem",
        "background-color": "var(--ui-surface)",
        "font-size": "0.875rem",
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
        "--ui-combobox-border": "color-mix(in oklab, var(--ui-surface-fg) 15%, var(--ui-surface))",
        "--ui-combobox-shadow": "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
        "border-radius": "0.5rem",
        "font-size": "0.875rem",
      },
    },
    "combobox-option": {
      base: { "font-size": "0.875rem" },
      states: { disabled: opacityStates.disabled },
    },
    "combobox-group": { base: {} },
    "combobox-heading": { base: { "font-size": "0.75rem", "font-weight": "500" } },
    "combobox-empty": { base: { "font-size": "0.875rem" } },
    kbd: {
      base: {
        "--ui-kbd-bg": "var(--ui-surface-muted)",
        "--ui-kbd-radius": "0.375rem",
        "font-weight": "600",
      },
      sizes: {
        sm: { padding: "0.0625rem 0.25rem", "font-size": "0.75em" },
        lg: { padding: "0.1875rem 0.5rem", "font-size": "1em" },
      },
    },
    /* ---- spinner: 2rem, 3px ring (Flowbite's w-8 h-8) ---------------- */
    spinner: {
      base: { "--ui-spinner-size": "2rem", "--ui-spinner-width": "3px" },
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
        sm: { "--ui-spinner-size": "1.25rem", "--ui-spinner-width": "2px" },
        lg: { "--ui-spinner-size": "3rem", "--ui-spinner-width": "4px" },
      },
    },

    separator: {
      base: { "--ui-separator-color": "var(--ui-border)", "--ui-separator-gap": "1.5rem" },
    },

    /* ---- breadcrumb: text-sm font-medium gray-700, hover blue-600 --- */
    breadcrumb: {
      base: { "--ui-breadcrumb-fs": "0.875rem", "--ui-breadcrumb-sep": "var(--ui-surface-fg)", gap: "0.5rem" },
      sizes: { sm: { "--ui-breadcrumb-fs": "0.75rem" }, lg: { "--ui-breadcrumb-fs": "1rem" } },
    },

    /* ---- pagination: h-8 px-3 leading-tight border gray-300 --------- */
    pagination: {
      base: { "--ui-pagination-size": "2rem", "--ui-pagination-fs": "0.875rem", gap: "0" },
      sizes: {
        sm: { "--ui-pagination-size": "1.75rem", "--ui-pagination-fs": "0.75rem" },
        lg: { "--ui-pagination-size": "2.5rem", "--ui-pagination-fs": "1rem" },
      },
    },
    "pagination-item": {
      base: {
        "border-radius": "0",
        "margin-left": "-1px",
        "font-weight": "400",
        "background-color": "transparent",
        color: "color-mix(in oklab, var(--ui-surface-fg) 75%, var(--ui-surface))",
        "&:hover": { "background-color": "var(--ui-surface-muted)" },
        /* the current page: text-blue-600 border-blue-300 bg-blue-50 */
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

    slider: {
      base: { "--ui-slider-track": "0.5rem", "--ui-slider-thumb": "1rem", "--ui-slider-track-bg": "var(--ui-surface-muted)" },
      sizes: {
        sm: { "--ui-slider-track": "0.25rem", "--ui-slider-thumb": "0.875rem" },
        lg: { "--ui-slider-track": "0.75rem", "--ui-slider-thumb": "1.5rem" },
      },
      states: { disabled: { opacity: "0.5", cursor: "not-allowed" } },
    },

    /* ---- modal: rounded-lg shadow-sm; drawer: w-80 ------------------ */
    modal: {
      base: { "--ui-modal-w": "32rem", padding: "1rem" },
      styles: { ghost: { "background-color": "transparent" }, soft: { "background-color": "var(--ui-overlay-soft)" } },
      sizes: { sm: { "--ui-modal-w": "28rem" }, lg: { "--ui-modal-w": "56rem" } },
      states: { active: { display: "flex", opacity: "1", "pointer-events": "auto" } },
    },
    "modal-box": {
      base: {
        padding: "1.25rem",
        "border-radius": "0.5rem",
        "border-top": "0",
        "box-shadow": "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
      },
      sizes: { sm: { padding: "1rem" }, lg: { padding: "1.75rem" } },
    },

    /* ---- tabs: text-sm font-medium, border-b, active blue border ---- */
    tabs: {
      base: { "border-color": "var(--ui-border)" },
      styles: {
        outline: { "border-color": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "border-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)" },
      },
      sizes: { sm: { "font-size": "0.75rem" }, lg: { "font-size": "1rem" } },
    },
    tab: {
      base: {
        "--ui-tab-fs": "0.875rem",
        "--ui-tab-px": "1rem",
        "--ui-tab-py": "1rem",
        "--ui-tab-radius": "0.5rem 0.5rem 0 0",
        "font-weight": "500",
        color: "color-mix(in oklab, var(--ui-surface-fg) 75%, var(--ui-surface))",
        "&:hover": {
          color: "var(--ui-surface-fg)",
          "background-color": "transparent",
          "border-color": "var(--ui-border)",
        },
      },
      sizes: {
        sm: { "--ui-tab-fs": "0.75rem", "--ui-tab-px": "0.75rem", "--ui-tab-py": "0.5rem" },
        lg: { "--ui-tab-fs": "1rem", "--ui-tab-px": "1.25rem", "--ui-tab-py": "1.25rem" },
      },
      states: {
        disabled: { opacity: "0.5", "pointer-events": "none" },
        loading: { cursor: "progress" },
        active: {
          color: "var(--ui-primary-text)",
          "background-color": "transparent",
          "border-bottom-color": "var(--ui-primary-text)",
        },
      },
    },
    /* Flowbite: rounded-lg calendar on the surface tokens, sidebar-style tree rows
       with a muted active row, and a dashed dropzone on the muted surface */
    calendar: {
      base: {
        "--ui-calendar-radius": "0.5rem",
        "--ui-calendar-outside-fg": "color-mix(in oklab, var(--ui-surface-fg) 66%, var(--ui-surface))",
        "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      },
      sizes: {
        sm: { "--ui-calendar-cell": "1.75rem", "font-size": "0.75rem" },
        lg: { "--ui-calendar-cell": "2.5rem", "font-size": "1rem" },
      },
    },
    rating: {
      base: { "--ui-rating-empty": "color-mix(in oklab, var(--ui-surface-fg) 28%, var(--ui-surface))" },
      sizes: {
        sm: { "--ui-rating-size": "1rem" },
        lg: { "--ui-rating-size": "1.75rem" },
      },
      states: { disabled: { opacity: "0.5" } },
    },
    tree: {
      base: { "--ui-tree-line": "var(--ui-border)" },
      sizes: {
        sm: { "--ui-tree-item-py": "0.25rem", "--ui-tree-item-fs": "0.875rem" },
        lg: { "--ui-tree-item-py": "0.5rem", "--ui-tree-item-fs": "1rem" },
      },
    },
    "tree-item": {
      base: { "border-radius": "0.5rem" },
      states: {
        disabled: { opacity: "0.5" },
        active: { "background-color": "var(--ui-surface-muted)", color: "var(--ui-surface-fg)" },
      },
    },
    timeline: {
      base: {
        "--ui-timeline-line": "var(--ui-border)",
        "--ui-timeline-muted": "color-mix(in oklab, var(--ui-surface-fg) 70%, var(--ui-surface))",
      },
      sizes: {
        sm: { "--ui-timeline-marker-size": "0.5rem", "--ui-timeline-fs": "0.875rem" },
        lg: { "--ui-timeline-marker-size": "1rem", "--ui-timeline-fs": "1rem" },
      },
    },
    "timeline-marker": {
      base: { "box-shadow": "0 0 0 4px var(--ui-surface)" },
    },
    dropzone: {
      base: {
        "--ui-dropzone-radius": "0.5rem",
        "--ui-dropzone-border": "color-mix(in oklab, var(--ui-surface-fg) 60%, var(--ui-surface))",
        "--ui-dropzone-bg": "var(--ui-surface-muted)",
      },
      styles: {
        soft: { "--ui-dropzone-bg": "color-mix(in oklab, var(--ui-surface-muted) 60%, var(--ui-surface))" },
        ghost: { "border-width": "1px", "--ui-dropzone-bg": "transparent" },
      },
      sizes: {
        sm: { "--ui-dropzone-pad": "1rem", "--ui-dropzone-min-h": "6rem", "font-size": "0.75rem" },
        lg: { "--ui-dropzone-pad": "2.5rem", "--ui-dropzone-min-h": "13rem", "font-size": "1rem" },
      },
      states: {
        disabled: { opacity: "0.5" },
        active: { "background-color": "var(--ui-c-soft)", "border-color": "var(--ui-c-text)" },
      },
    },
    /* Flowbite: rounded spinner rows and a select on the field border */
    "time-picker": {
      base: { "--ui-time-picker-radius": "0.5rem", "border-radius": "0.5rem" },
      sizes: {
        sm: { "font-size": "0.8125rem" },
        lg: { "font-size": "0.9375rem" },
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
      base: { "border-radius": "0.5rem", "box-shadow": "none" },
    },
    "calendar-footer": {
      base: { "margin-block-start": "0.75rem", "padding-block-start": "0.75rem" },
    },
    "calendar-header": {
      base: {
        gap: "0.5rem",
      },
    },
    "calendar-title": {
      base: {
        "font-size": "0.875rem",
        "font-weight": "600",
      },
    },
    "calendar-nav": {
      base: {
        "border-radius": "0.5rem",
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
        "border-radius": "0.5rem",
      },
    },
    "rating-star": {
      base: {
        padding: "0 0.125em",
      },
    },
    "tree-group": {
      base: {
        "margin-block": "0.125rem",
      },
    },
    "timeline-item": {
      base: {
        "column-gap": "var(--ui-timeline-gap)",
      },
    },
    "timeline-content": {
      base: {
        gap: "0.25rem",
      },
    },
    "timeline-time": {
      base: {
        "font-size": "0.75em",
        "font-weight": "500",
      },
    },
    "timeline-title": {
      base: {
        "font-weight": "600",
      },
    },
    "timeline-body": {
      base: {
        "font-size": "0.875em",
      },
    },
    "dropzone-icon": {
      base: {
        color: "color-mix(in oklab, var(--ui-surface-fg) 60%, var(--ui-surface))",
      },
    },
    "dropzone-title": {
      base: {
        "font-weight": "600",
      },
    },
    "dropzone-hint": {
      base: {
        "font-size": "0.875rem",
      },
    },
    "dropzone-input": {
      base: {
        "border-radius": "inherit",
      },
    },
    "dropzone-file": {
      base: {
        "border-radius": "0.5rem",
        "background-color": "var(--ui-surface)",
      },
    },
    resizable: {
      base: {
        gap: "var(--spacing, 0.5rem)",
        "--ui-resizable-radius": "var(--radius-lg, var(--ui-radius))",
      },
      styles: {
        outline: {
          "& > .ui-resizable-panel": { "border-color": "var(--ui-border)" },
        },
      },
      sizes: {
        sm: { "--ui-resizable-hit": "1.5rem" },
        lg: { "--ui-resizable-hit": "2rem" },
      },
    },
    "resizable-panel": {
      base: {
        "background-color": "var(--ui-resizable-panel-bg, var(--ui-surface))",
        color: "var(--ui-surface-fg)",
      },
    },
    "resizable-handle": {
      base: {
        "--ui-resizable-line-color": "color-mix(in oklab, var(--ui-surface-fg) 55%, var(--ui-surface))",
        "--ui-resizable-grip": "color-mix(in oklab, var(--ui-surface-fg) 65%, var(--ui-surface))",
        "--ui-resizable-active-color": "var(--ui-ring)",
        "--ui-resizable-drag-bg": "var(--ui-surface-muted)",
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
        "border-radius": "0.5rem",
        "border-color": "var(--ui-field-c, var(--ui-border))",
        "&:focus-visible": { outline: "0", "border-color": "var(--ui-field-c, var(--ui-ring))", "box-shadow": fieldRing },
      },
    },
    "input-otp-separator": { base: { color: "color-mix(in oklab, var(--ui-surface-fg) 50%, transparent)" } },
    sidebar: {
      base: {
        "--ui-sidebar-bg": "var(--ui-surface)",
        "font-size": "0.875rem",
      },
      styles: {
        ghost: { "--ui-sidebar-bg": "transparent", "--ui-sidebar-border": "transparent" },
        soft: { "--ui-sidebar-bg": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-sidebar-w": "13.5rem", "--ui-sidebar-pad": "0.5rem", "font-size": "0.8125rem" },
        lg: { "--ui-sidebar-w": "19rem", "--ui-sidebar-pad": "1rem", "font-size": "1rem" },
      },
    },
    "sidebar-inset": { base: { "background-color": "var(--ui-surface)", color: "var(--ui-surface-fg)" } },
    "sidebar-header": { base: {} },
    "sidebar-footer": { base: {} },
    "sidebar-group": { base: {} },
    "sidebar-label": { base: { "font-size": "0.75rem" } },
    /* Headless consumers: the surface parts carry the same skin vars as
       their anchored siblings; the library owns position and visibility. */
    "tooltip-surface": {
      base: {
        "--ui-tooltip-fs": "0.875rem",
        "--ui-tooltip-pad-y": "0.5rem",
        "--ui-tooltip-pad-x": "0.75rem",
        "--ui-tooltip-bg": c("gray-900", "#101828"),
        "--ui-tooltip-fg": "#fff",
        "border-radius": "0.5rem",
        "font-weight": "500",
        "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      },
      styles: {
        outline: { "--ui-tooltip-bg": "var(--ui-surface)", "--ui-tooltip-fg": "var(--ui-surface-fg)" },
        soft: { "--ui-tooltip-bg": "var(--ui-c-soft)", "--ui-tooltip-fg": "var(--ui-c-soft-fg)" },
      },
      sizes: {
        sm: { "--ui-tooltip-fs": "0.75rem", "--ui-tooltip-pad-y": "0.25rem", "--ui-tooltip-pad-x": "0.5rem" },
        lg: { "--ui-tooltip-fs": "1rem", "--ui-tooltip-pad-y": "0.625rem", "--ui-tooltip-pad-x": "1rem" },
      },
    },
    "popover-surface": {
      base: { "--ui-popover-w": "16rem", "--ui-popover-pad": "0.75rem" },
      sizes: {
        sm: { "--ui-popover-w": "12rem", "--ui-popover-pad": "0.5rem" },
        lg: { "--ui-popover-w": "20rem", "--ui-popover-pad": "1rem" },
      },
    },
    progressbar: {
      base: { "--ui-progress-h": "0.625rem", "--ui-progress-track": "var(--ui-surface-muted)" },
      styles: {
        outline: { "--ui-progress-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-progress-track": "transparent" },
      },
      sizes: { sm: { "--ui-progress-h": "0.375rem" }, lg: { "--ui-progress-h": "1rem" } },
    },
    "progressbar-indicator": {},
    "navigation-menu": { sizes: { sm: {}, lg: {} } },
    "navigation-list": {},
    "navigation-item": {},
    "navigation-trigger": {
      base: { "--ui-navigation-hover": "var(--ui-surface-muted)", "border-radius": "0.375rem" },
      states: { disabled: {}, active: {} },
    },
    "navigation-link": {
      base: { "--ui-navigation-hover": "var(--ui-surface-muted)", "border-radius": "0.375rem" },
      states: { disabled: {}, active: {} },
    },
    "navigation-content": {
      base: { "border-radius": "0.5rem", "box-shadow": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)" },
    },
    "navigation-viewport": {},
    "navigation-indicator": {},
  },
});
