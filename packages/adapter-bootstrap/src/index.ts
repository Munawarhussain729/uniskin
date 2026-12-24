import { defineAdapter } from "uniskin/adapter";

/**
 * Bootstrap 5.3 visual style for Uniskin: pure CSS, no Bootstrap package
 * required, no jQuery or Popper.
 *
 * Every colour, radius and font is a `var(--bs-*)` reference with Bootstrap's
 * own value as the fallback, so:
 *
 * - with Bootstrap's stylesheet also loaded, Uniskin classes follow its
 *   variables, including a customised `--bs-primary` and `data-bs-theme`;
 * - without Bootstrap, they still render in Bootstrap's default look.
 *
 * Dark mode follows Bootstrap's own switch, `data-bs-theme="dark"`, as well as
 * Uniskin's `.dark` and `[data-theme="dark"]`.
 *
 * Every component and every documented modifier is defined here (see
 * `checkAdapter` in `uniskin/conformance`); nothing falls back to the default
 * skin's look except where Bootstrap has no equivalent and the token mapping
 * is the faithful result.
 */

/* ---- palette --------------------------------------------------------- */

const light = {
  "--ui-primary": "var(--bs-primary, #0d6efd)",
  "--ui-primary-fg": "#fff",
  "--ui-secondary": "var(--bs-secondary, #6c757d)",
  "--ui-secondary-fg": "#fff",
  "--ui-success": "var(--bs-success, #198754)",
  "--ui-success-fg": "#fff",
  "--ui-warning": "var(--bs-warning, #ffc107)",
  "--ui-warning-fg": "#000",
  "--ui-danger": "var(--bs-danger, #dc3545)",
  "--ui-danger-fg": "#fff",

  /* Bootstrap's own hover shades (btn-*-hover-bg) */
  "--ui-primary-hover": "#0b5ed7",
  "--ui-secondary-hover": "#5c636a",
  "--ui-success-hover": "#157347",
  "--ui-warning-hover": "#ffca2c",
  "--ui-danger-hover": "#bb2d3b",

  /* the -subtle backgrounds and -text-emphasis colours: ui-soft, and the
     text colour of an intent on a light page (a bright warning yellow is
     not legible as text, so it uses the emphasis colour) */
  "--ui-primary-soft": "var(--bs-primary-bg-subtle, #cfe2ff)",
  "--ui-primary-soft-fg": "var(--bs-primary-text-emphasis, #052c65)",
  "--ui-secondary-soft": "var(--bs-secondary-bg-subtle, #e2e3e5)",
  "--ui-secondary-soft-fg": "var(--bs-secondary-text-emphasis, #2b2f32)",
  "--ui-success-soft": "var(--bs-success-bg-subtle, #d1e7dd)",
  "--ui-success-soft-fg": "var(--bs-success-text-emphasis, #0a3622)",
  "--ui-warning-soft": "var(--bs-warning-bg-subtle, #fff3cd)",
  "--ui-warning-soft-fg": "var(--bs-warning-text-emphasis, #664d03)",
  "--ui-danger-soft": "var(--bs-danger-bg-subtle, #f8d7da)",
  "--ui-danger-soft-fg": "var(--bs-danger-text-emphasis, #58151c)",
  "--ui-warning-text": "var(--bs-warning-text-emphasis, #664d03)",

  "--ui-neutral": "var(--bs-dark, #212529)",
  "--ui-neutral-fg": "#fff",
  "--ui-neutral-soft": "var(--bs-tertiary-bg, #f8f9fa)",
  "--ui-neutral-soft-fg": "var(--bs-body-color, #212529)",

  "--ui-surface": "var(--bs-body-bg, #fff)",
  "--ui-surface-fg": "var(--bs-body-color, #212529)",
  "--ui-surface-muted": "var(--bs-secondary-bg, #e9ecef)",
  "--ui-border": "var(--bs-border-color, #dee2e6)",
  "--ui-ring": "var(--bs-primary, #0d6efd)",
  "--ui-radius": "var(--bs-border-radius, 0.375rem)",
  "--ui-font-sans":
    "var(--bs-font-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', 'Noto Sans', 'Liberation Sans', Arial, sans-serif)",
  "--ui-text-sm": "0.875rem",
  "--ui-text-md": "1rem",
  "--ui-text-lg": "1.25rem",
  "--ui-overlay": "rgb(0 0 0 / 0.5)",
  "--ui-overlay-soft": "rgb(255 255 255 / 0.6)",
  "--ui-info": "var(--bs-info, #0dcaf0)",
  "--ui-info-fg": "#000",
  "--ui-info-hover": "#31d2f2",
  "--ui-info-soft": "var(--bs-info-bg-subtle, #cff4fc)",
  "--ui-info-soft-fg": "var(--bs-info-text-emphasis, #055160)",
  "--ui-dark": "var(--bs-dark, #212529)",
  "--ui-dark-fg": "#fff",
  "--ui-dark-hover": "#424649",
  "--ui-dark-soft": "var(--bs-dark-bg-subtle, #ced4da)",
  "--ui-dark-soft-fg": "var(--bs-dark-text-emphasis, #495057)",

  /* chart palette: Bootstrap's own *-600 shades — the base swatches are
     ~2:1 on white, so the palette sits one step deeper and still holds
     >= 3:1 when Bootstrap is not loaded */
  "--ui-chart-1": "var(--bs-blue-600, #0b5ed7)",
  "--ui-chart-2": "var(--bs-green-600, #146c43)",
  "--ui-chart-3": "var(--bs-orange-600, #ca6510)",
  "--ui-chart-4": "var(--bs-indigo-600, #520dc2)",
  "--ui-chart-5": "var(--bs-pink-600, #ab296a)",
  "--ui-chart-6": "var(--bs-cyan-700, #087990)",
  "--ui-chart-7": "var(--bs-purple-600, #59359a)",
  "--ui-chart-8": "var(--bs-red-600, #b02a37)",
  "--ui-chart-muted":
    "var(--bs-secondary-color, color-mix(in oklab, var(--ui-surface-fg) 55%, var(--ui-surface)))",
  "--ui-chart-grid": "var(--bs-border-color, var(--ui-border))",
};

/* Bootstrap's dark theme (data-bs-theme="dark"). Fills keep the same colours;
   text, subtle backgrounds, surfaces and borders switch. These are literal
   values rather than var() aliases of --bs-*, because Bootstrap's own dark
   values are what we want even when its stylesheet is not loaded. */
const dark = {
  ...light,
  "--ui-primary-text": "var(--bs-primary-text-emphasis, #6ea8fe)",
  "--ui-secondary-text": "var(--bs-secondary-text-emphasis, #a7acb1)",
  "--ui-success-text": "var(--bs-success-text-emphasis, #75b798)",
  "--ui-warning-text": "var(--bs-warning-text-emphasis, #ffda6a)",
  "--ui-danger-text": "var(--bs-danger-text-emphasis, #ea868f)",

  "--ui-primary-soft": "var(--bs-primary-bg-subtle, #031633)",
  "--ui-primary-soft-fg": "var(--bs-primary-text-emphasis, #6ea8fe)",
  "--ui-secondary-soft": "var(--bs-secondary-bg-subtle, #161719)",
  "--ui-secondary-soft-fg": "var(--bs-secondary-text-emphasis, #a7acb1)",
  "--ui-success-soft": "var(--bs-success-bg-subtle, #051b11)",
  "--ui-success-soft-fg": "var(--bs-success-text-emphasis, #75b798)",
  "--ui-warning-soft": "var(--bs-warning-bg-subtle, #332701)",
  "--ui-warning-soft-fg": "var(--bs-warning-text-emphasis, #ffda6a)",
  "--ui-danger-soft": "var(--bs-danger-bg-subtle, #2c0b0e)",
  "--ui-danger-soft-fg": "var(--bs-danger-text-emphasis, #ea868f)",

  "--ui-neutral": "var(--bs-light, #dee2e6)",
  "--ui-neutral-fg": "#212529",
  "--ui-neutral-soft": "var(--bs-tertiary-bg, #2b3035)",
  "--ui-neutral-soft-fg": "var(--bs-body-color, #dee2e6)",

  "--ui-surface": "var(--bs-body-bg, #212529)",
  "--ui-surface-fg": "var(--bs-body-color, #dee2e6)",
  "--ui-surface-muted": "var(--bs-secondary-bg, #343a40)",
  "--ui-border": "var(--bs-border-color, #495057)",
  "--ui-overlay": "rgb(0 0 0 / 0.6)",
  "--ui-overlay-soft": "rgb(33 37 41 / 0.6)",
  /* Bootstrap's blue is under 3:1 against its dark muted surfaces; its own
     dark link colour keeps the focus ring visible on them */
  "--ui-ring": "var(--bs-primary-text-emphasis, #6ea8fe)",
  "--ui-info-text": "var(--bs-info-text-emphasis, #6edff6)",
  "--ui-info-soft": "var(--bs-info-bg-subtle, #032830)",
  "--ui-info-soft-fg": "var(--bs-info-text-emphasis, #6edff6)",
  "--ui-dark": "var(--bs-light, #f8f9fa)",
  "--ui-dark-fg": "#000",
  "--ui-dark-hover": "#d3d4d5",
  "--ui-dark-text": "#f8f9fa",
  "--ui-dark-soft": "var(--bs-light-bg-subtle, #343a40)",
  "--ui-dark-soft-fg": "var(--bs-light-text-emphasis, #f8f9fa)",

  /* dark keeps the same hues one step lighter (*-300) */
  "--ui-chart-1": "var(--bs-blue-300, #6ea8fe)",
  "--ui-chart-2": "var(--bs-green-300, #75b798)",
  "--ui-chart-3": "var(--bs-orange-300, #feb272)",
  "--ui-chart-4": "var(--bs-indigo-300, #a370f7)",
  "--ui-chart-5": "var(--bs-pink-300, #e685b5)",
  "--ui-chart-6": "var(--bs-cyan-300, #6edff6)",
  "--ui-chart-7": "var(--bs-purple-300, #a98eda)",
  "--ui-chart-8": "var(--bs-red-300, #ea868f)",
};

/* the text colour of each intent on a light page: the fill itself is already
   >= 4.5:1 against white for primary, secondary, success and danger */
const lightOnly = {
  "--ui-primary-text": "#0a58ca",
  "--ui-secondary-text": "#5c636a",
  "--ui-success-text": "#146c43",
  "--ui-danger-text": "#b02a37",
  "--ui-info-text": "#055160",
};

/* ---- shared fragments ------------------------------------------------- */

/* Bootstrap's focus ring is a 0.25rem translucent glow. That glow is about
   1.4:1 against the page, below WCAG 1.4.11's 3:1, so the ring here keeps the
   same 0.25rem footprint but is solid: a gap in the surface colour, then the
   ring colour. */
const ring = "0 0 0 0.125rem var(--ui-surface), 0 0 0 0.25rem var(--ui-c-text, var(--ui-ring))";
const fieldRing = "var(--ui-field-focus-ring, 0 0 0 0.125rem var(--ui-surface), 0 0 0 0.25rem var(--ui-field-c, var(--ui-ring)))";

/* Bootstrap's #dee2e6 control border is 1.3:1 on white. Form-control
   boundaries must reach 3:1 (WCAG 1.4.11), so controls use a stronger border
   than Bootstrap's decorative one; cards, tables and rules keep the original. */
const controlBorder = "color-mix(in oklab, var(--ui-surface-fg) 55%, var(--ui-surface))";

/* .form-control / .form-select */
const control = {
  padding: "0.375rem 0.75rem",
  "font-size": "1rem",
  "font-weight": "400",
  "line-height": "1.5",
  "border-radius": "var(--bs-border-radius, 0.375rem)",
  "border-width": "var(--bs-border-width, 1px)",
  "border-color": `var(--ui-field-c, ${controlBorder})`,
  "background-color": "var(--ui-surface)",
  "box-shadow": "none",
  transition: "border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out",
  "&:hover": { "border-color": `var(--ui-field-c, ${controlBorder})` },
  "&:focus-visible": {
    outline: "0",
    "border-color": "var(--ui-field-c, var(--ui-ring))",
    "box-shadow": fieldRing,
  },
};

const controlStyles = {
  outline: { "border-color": "var(--ui-field-c, var(--ui-c-text))" },
  ghost: { "background-color": "transparent", "border-color": "transparent" },
  soft: { "background-color": "var(--ui-c-soft, var(--ui-surface-muted))", "border-color": "transparent" },
};
const controlSizes = {
  sm: { padding: "0.25rem 0.5rem", "font-size": "0.875rem", "border-radius": "var(--bs-border-radius-sm, 0.25rem)" },
  lg: { padding: "0.5rem 1rem", "font-size": "1.25rem", "border-radius": "var(--bs-border-radius-lg, 0.5rem)" },
};
const controlStates = {
  disabled: { opacity: "0.5", "background-color": "var(--ui-surface-muted)", cursor: "not-allowed" },
  loading: { cursor: "progress" },
  active: { "border-color": "var(--ui-field-c, var(--ui-ring))", "box-shadow": fieldRing },
};
const opacityStates = {
  disabled: { opacity: "0.65", cursor: "not-allowed", "pointer-events": "none" },
  loading: { cursor: "progress" },
  active: { "box-shadow": ring },
};

/* check / radio / switch: Bootstrap's .form-check-input is 1em with a 1px
   border-color --bs-border-color; checked fills with the primary */
const checkStates = {
  disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
  loading: { cursor: "progress" },
  active: { "box-shadow": ring },
};
const checkBase = {
  "--ui-check-size": "1em",
  "border-color": controlBorder,
  "border-radius": "0.25em",
};
const checkStyles = {
  outline: { "border-color": "var(--ui-c-text)", "border-width": "2px" },
  ghost: { "background-color": "var(--ui-surface-muted)" },
  soft: { "background-color": "var(--ui-c-soft)" },
};
const checkSizes = {
  sm: { "--ui-check-size": "0.875em" },
  lg: { "--ui-check-size": "1.25em" },
};

/* cards, alerts, badges: the intent decides the colours, never the shape */
const alertIntent = {
  "&:not(.ui-soft):not(.ui-ghost):not(.ui-outline)": {
    "background-color": "var(--ui-c-soft)",
    color: "var(--ui-c-soft-fg)",
  },
  "&:not(.ui-soft):not(.ui-ghost)": {
    "border-color": "color-mix(in oklab, var(--ui-c-soft-fg) 30%, var(--ui-c-soft))",
  },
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
  sm: { "--ui-skeleton-w": "2rem" },
  lg: { "--ui-skeleton-w": "3.5rem" },
};

export default defineAdapter({
  name: "bootstrap",
  /* Uniskin's own switches (.dark, [data-theme="dark"]) plus Bootstrap's */
  darkRootSelector: '.dark, [data-theme="dark"], [data-bs-theme="dark"]',
  tokens: { ...light, ...lightOnly },
  darkTokens: dark,
  components: {
    /* ---- buttons: .btn, .btn-outline-*, .btn-sm, .btn-lg -------------- */
    button: {
      base: {
        padding: "0.375rem 0.75rem",
        "font-size": "1rem",
        "font-weight": "400",
        "line-height": "1.5",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "border-width": "var(--bs-border-width, 1px)",
        gap: "0.5rem",
        transition:
          "color 0.15s ease-in-out, background-color 0.15s ease-in-out, border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out",
        "&:focus-visible": { outline: "0", "box-shadow": ring },
      },
      styles: {
        outline: {
          "&:hover": { "background-color": "var(--ui-c)", color: "var(--ui-on-c)", "border-color": "var(--ui-c)" },
        },
        ghost: {
          /* .btn-link */
          "&:hover": { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)", "text-decoration": "underline" },
        },
        soft: {
          "&:hover": { "background-color": "var(--ui-c-soft-hover, var(--ui-c))", color: "var(--ui-on-c)" },
        },
      },
      sizes: {
        sm: { padding: "0.25rem 0.5rem", "font-size": "0.875rem", "border-radius": "var(--bs-border-radius-sm, 0.25rem)" },
        lg: { padding: "0.5rem 1rem", "font-size": "1.25rem", "border-radius": "var(--bs-border-radius-lg, 0.5rem)" },
      },
      states: opacityStates,
    },

    "button-group": {
      base: {
        "--ui-button-group-radius": "var(--bs-border-radius, 0.375rem)",
        "--ui-button-group-separator": "color-mix(in oklab, currentColor 42%, transparent)",
        "& > .ui-button.ui-sm": { "--ui-button-group-radius": "var(--bs-border-radius-sm, 0.25rem)" },
        "& > .ui-button.ui-lg": { "--ui-button-group-radius": "var(--bs-border-radius-lg, 0.5rem)" },
      },
    },

    /* Bootstrap .input-group + .input-group-text. Group sizes use the same
       padding, type scale and radii as .form-control/-select and .btn. */
    "input-group": {
      base: {
        "--ui-input-group-radius": "var(--bs-border-radius, 0.375rem)",
      },
      sizes: {
        sm: {
          "--ui-input-group-fs": "0.875rem",
          "--ui-input-addon-px": "0.5rem",
          "--ui-input-group-radius": "var(--bs-border-radius-sm, 0.25rem)",
          "& > :is(.ui-input, .ui-select)": {
            padding: "0.25rem 0.5rem",
            "font-size": "0.875rem",
          },
          "& > .ui-select": { "padding-right": "2rem", "padding-inline-end": "2rem" },
          "& > .ui-button": { padding: "0.25rem 0.5rem", "font-size": "0.875rem" },
        },
        lg: {
          "--ui-input-group-fs": "1.25rem",
          "--ui-input-addon-px": "1rem",
          "--ui-input-group-radius": "var(--bs-border-radius-lg, 0.5rem)",
          "& > :is(.ui-input, .ui-select)": {
            padding: "0.5rem 1rem",
            "font-size": "1.25rem",
          },
          "& > .ui-select": { "padding-right": "2.5rem", "padding-inline-end": "2.5rem" },
          "& > .ui-button": { padding: "0.5rem 1rem", "font-size": "1.25rem" },
        },
      },
    },

    "input-addon": {
      base: {
        "--ui-input-addon-bg": "var(--bs-tertiary-bg, var(--ui-surface-muted))",
        "--ui-input-addon-fg": "var(--bs-body-color, var(--ui-surface-fg))",
        "--ui-input-addon-border": controlBorder,
        "font-weight": "400",
      },
    },

    /* ---- form controls ---------------------------------------------- */
    /* Bootstrap native link/link-* utilities: text emphasis colours drive
       intents; the focus keeps Bootstrap's 0.25rem footprint. */
    link: {
      base: {
        "--ui-link-underline-offset": "0.15em",
        "&:focus-visible": { outline: "0", "box-shadow": ring },
      },
      sizes: {
        sm: { "font-size": "0.875em" },
        lg: { "font-size": "1.25em" },
      },
      states: {
        disabled: { opacity: "0.65", cursor: "not-allowed", "pointer-events": "none" },
        active: { "font-weight": "700" },
      },
    },
    file: {
      base: {
        ...control,
        "--ui-file-button-radius": "calc(var(--bs-border-radius, 0.375rem) - 1px)",
        "--ui-file-button-pad-x": "0.75rem",
        "--ui-file-button-pad-y": "0.25rem",
        "&::file-selector-button": { "font-weight": "400" },
      },
      styles: controlStyles,
      sizes: {
        sm: { ...controlSizes.sm, "--ui-file-button-pad-x": "0.5rem", "--ui-file-button-pad-y": "0.125rem" },
        lg: { ...controlSizes.lg, "--ui-file-button-pad-x": "1rem", "--ui-file-button-pad-y": "0.375rem" },
      },
      states: controlStates,
    },
    input: { base: control, styles: controlStyles, sizes: controlSizes, states: controlStates },
    textarea: { base: { ...control, "min-height": "calc(1.5em + 0.75rem + 2px)" }, styles: controlStyles, sizes: controlSizes, states: controlStates },
    select: { base: control, styles: controlStyles, sizes: controlSizes, states: controlStates },
    checkbox: { base: checkBase, styles: checkStyles, sizes: checkSizes, states: checkStates },
    radio: { base: { "--ui-radio-size": "1em", "border-color": controlBorder }, styles: checkStyles, sizes: { sm: { "--ui-radio-size": "0.875em" }, lg: { "--ui-radio-size": "1.25em" } }, states: checkStates },
    switch: {
      /* .form-switch: 2em x 1em pill, the thumb inset 2px */
      base: { "--ui-switch-size": "1.25rem", "--ui-switch-pad": "2px" },
      styles: checkStyles,
      sizes: { sm: { "--ui-switch-size": "1rem" }, lg: { "--ui-switch-size": "1.5rem" } },
      states: checkStates,
    },
    field: { base: { "--ui-field-gap": "0.5rem" } },
    "field-label": { base: { "font-weight": "400", "margin-bottom": "0.5rem" } },
    "field-hint": { base: { "font-size": "0.875em", color: "var(--bs-secondary-color, color-mix(in oklab, var(--ui-surface-fg) 75%, transparent))" } },
    "field-error": { base: { "font-size": "0.875em", color: "var(--ui-danger-text, var(--ui-danger))" } },

    /* ---- .card ------------------------------------------------------ */
    card: {
      base: {
        "--ui-card-pad": "1rem",
        "border-color": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "box-shadow": "none",
      },
      styles: {
        outline: { "border-color": "var(--ui-c-border, var(--ui-c))", "border-width": "2px" },
        ghost: { "border-color": "transparent", "background-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", "border-color": "transparent" },
      },
      sizes: { sm: { "--ui-card-pad": "0.75rem" }, lg: { "--ui-card-pad": "1.5rem" } },
      states: {
        disabled: { opacity: "0.65", "pointer-events": "none" },
        loading: { cursor: "progress" },
        active: { "box-shadow": ring },
      },
    },
    /* .card-header and .card-footer are tinted bars with a rule */
    "card-header": {
      base: {
        "background-color": "color-mix(in oklab, var(--ui-surface-fg) 3%, transparent)",
        "border-bottom": "var(--bs-border-width, 1px) solid var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "font-weight": "400",
      },
    },
    "card-body": { base: { padding: "var(--ui-card-pad, 1rem)" } },
    "card-footer": {
      base: {
        "background-color": "color-mix(in oklab, var(--ui-surface-fg) 3%, transparent)",
        "border-top": "var(--bs-border-width, 1px) solid var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
      },
    },

    /* ---- .badge ----------------------------------------------------- */
    badge: {
      base: {
        padding: "0.35em 0.65em",
        "font-size": "0.75em",
        "font-weight": "700",
        "line-height": "1",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "white-space": "nowrap",
      },
      styles: {
        outline: { "border-width": "1px" },
        ghost: { "background-color": "transparent", "border-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)", "border-color": "transparent" },
      },
      sizes: { sm: { "font-size": "0.65em", padding: "0.3em 0.5em" }, lg: { "font-size": "0.95em", padding: "0.4em 0.8em" } },
      states: opacityStates,
    },

    /* ---- .alert: subtle background, emphasis text, subtle border ---- */
    alert: {
      base: {
        padding: "1rem",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "border-width": "var(--bs-border-width, 1px)",
      },
      intents: {
        primary: alertIntent,
        secondary: alertIntent,
        success: alertIntent,
        warning: alertIntent,
        danger: alertIntent,
        info: alertIntent,
        dark: alertIntent,
      },
      styles: {
        outline: { "background-color": "transparent", color: "var(--ui-c-text)", "border-color": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "background-color": "transparent", "border-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)", "border-color": "transparent" },
      },
      sizes: { sm: { padding: "0.5rem 0.75rem", "font-size": "0.875rem" }, lg: { padding: "1.5rem", "font-size": "1.125rem" } },
      states: opacityStates,
    },

    /* ---- .table ----------------------------------------------------- */
    table: {
      base: {
        "--ui-table-pad-y": "0.5rem",
        "--ui-table-pad-x": "0.5rem",
        "--ui-table-border": "var(--bs-border-color, var(--ui-border))",
        "--ui-table-stripe": "rgb(0 0 0 / 0.05)",
        "--ui-table-row-hover": "rgb(0 0 0 / 0.075)",
      },
      styles: {
        outline: { "--ui-table-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-table-border": "transparent" },
        soft: { "--ui-table-stripe": "var(--ui-c-soft, rgb(0 0 0 / 0.05))" },
      },
      sizes: {
        sm: { "--ui-table-pad-y": "0.25rem", "--ui-table-pad-x": "0.25rem" },
        lg: { "--ui-table-pad-y": "0.75rem", "--ui-table-pad-x": "0.75rem" },
      },
      states: { loading: { cursor: "progress" } },
    },
    "table-wrap": { base: { "border-radius": "var(--bs-border-radius, 0.375rem)" } },
    "chart-legend": {},
    "chart-swatch": { base: { "--ui-chart-swatch-radius": "var(--bs-border-radius-sm, 0.25rem)" } },
    "chart-tooltip": {
      base: {
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "box-shadow": "var(--bs-box-shadow, 0 0.5rem 1rem rgb(0 0 0 / 0.15))",
      },
    },
    "table-sort": { base: { "font-weight": "600" } },
    "drag-handle": { base: { color: "var(--bs-secondary-color, color-mix(in oklab, var(--ui-surface-fg) 45%, var(--ui-surface)))" } },
    "drop-indicator": { base: { "border-radius": "0" } },

    /* ---- .accordion ------------------------------------------------- */
    accordion: {
      base: {
        "--ui-accordion-pad-x": "1.25rem",
        "--ui-accordion-pad-y": "1rem",
        "--ui-accordion-border": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "--ui-accordion-hover": "transparent",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
      },
      styles: {
        outline: { "--ui-accordion-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-accordion-border": "transparent" },
        soft: { "--ui-accordion-soft-bg": "var(--ui-c-soft)" },
      },
      sizes: {
        sm: { "--ui-accordion-pad-x": "0.75rem", "--ui-accordion-pad-y": "0.5rem" },
        lg: { "--ui-accordion-pad-x": "1.5rem", "--ui-accordion-pad-y": "1.25rem" },
      },
    },
    "accordion-item": { base: { "background-color": "var(--ui-surface)" } },
    "accordion-trigger": { base: { "font-size": "1rem", "font-weight": "400" } },
    "accordion-panel": { base: { "font-size": "1rem" } },
    /* Bootstrap collapse: the accordion's translucent border and surface,
       with a plain (not semibold) trigger */
    collapsible: {
      base: {
        "--ui-collapsible-border": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "--ui-collapsible-hover": "var(--ui-surface-muted)",
        "--ui-collapsible-pad-x": "1.25rem",
        "--ui-collapsible-pad-y": "1rem",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
      },
      sizes: {
        sm: { "--ui-collapsible-pad-x": "0.75rem", "--ui-collapsible-pad-y": "0.5rem" },
        lg: { "--ui-collapsible-pad-x": "1.5rem", "--ui-collapsible-pad-y": "1.25rem" },
      },
    },
    "collapsible-trigger": { base: { "font-size": "1rem", "font-weight": "400" } },
    "collapsible-panel": { base: { "font-size": "1rem" } },

    /* ---- .progress / .progress-bar ---------------------------------- */
    progress: {
      base: {
        "--ui-progress-h": "1rem",
        "--ui-progress-track": "var(--bs-secondary-bg, var(--ui-surface-muted))",
        "font-size": "0.75rem",
      },
      styles: {
        outline: { "--ui-progress-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-progress-track": "transparent" },
      },
      sizes: { sm: { "--ui-progress-h": "0.5rem" }, lg: { "--ui-progress-h": "1.5rem" } },
    },

    /* ---- .tooltip: black, 0.9 opacity, 0.25rem radius --------------- */
    tooltip: {
      base: {
        "--ui-tooltip-fs": "0.875rem",
        "--ui-tooltip-pad-y": "0.25rem",
        "--ui-tooltip-pad-x": "0.5rem",
        "--ui-tooltip-max-w": "200px",
        "--ui-tooltip-bg": "var(--bs-emphasis-color, #000)",
        "--ui-tooltip-fg": "var(--bs-body-bg, #fff)",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "font-weight": "400",
        "text-align": "center",
      },
      styles: {
        outline: { "--ui-tooltip-bg": "var(--ui-surface)", "--ui-tooltip-fg": "var(--ui-surface-fg)" },
        soft: { "--ui-tooltip-bg": "var(--ui-c-soft)", "--ui-tooltip-fg": "var(--ui-c-soft-fg)" },
      },
      sizes: {
        sm: { "--ui-tooltip-fs": "0.75rem" },
        lg: { "--ui-tooltip-fs": "1rem", "--ui-tooltip-pad-y": "0.5rem", "--ui-tooltip-pad-x": "0.75rem" },
      },
      states: { active: { visibility: "visible", opacity: "1" } },
    },
    "tooltip-anchor": { base: { "vertical-align": "middle" } },

    /* ---- .toast: translucent white, 350px, radius, soft shadow ------ */
    toast: {
      base: {
        "--ui-toast-w": "350px",
        "--ui-toast-fs": "0.875rem",
        "--ui-toast-pad-x": "0.75rem",
        "--ui-toast-pad-y": "0.5rem",
        "--ui-toast-gap": "0.75rem",
        "--ui-toast-edge": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "--ui-toast-shadow": "0 0.5rem 1rem rgb(0 0 0 / 0.15)",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
      },
      styles: {
        outline: {},
        soft: {},
      },
      sizes: {
        sm: { "--ui-toast-fs": "0.75rem" },
        lg: { "--ui-toast-fs": "1rem", "--ui-toast-pad-x": "1rem", "--ui-toast-pad-y": "0.75rem" },
      },
      states: { loading: { cursor: "progress" } },
    },
    "toast-region": { base: { "--ui-toast-offset": "1rem" } },

    /* ---- .dropdown / .dropdown-menu / .dropdown-item ---------------- */
    dropdown: { base: { "vertical-align": "middle" } },
    menu: {
      base: {
        "--ui-menu-fs": "1rem",
        "--ui-menu-w": "10rem",
        "--ui-menu-pad": "0.5rem 0",
        "--ui-menu-gap": "0.125rem",
        "--ui-menu-shadow": "none",
        "--ui-menu-item-py": "0.25rem",
        "--ui-menu-item-px": "1rem",
        "border-color": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        gap: "0",
      },
      styles: {
        ghost: { "border-color": "transparent", "box-shadow": "none" },
        soft: { "background-color": "var(--ui-surface-muted)" },
      },
      sizes: {
        sm: { "--ui-menu-fs": "0.875rem", "--ui-menu-item-py": "0.125rem", "--ui-menu-item-px": "0.75rem" },
        lg: { "--ui-menu-fs": "1.25rem", "--ui-menu-item-py": "0.5rem", "--ui-menu-item-px": "1.25rem" },
      },
    },
    "menu-item": {
      base: {
        "--ui-menu-item-hover-bg": "var(--bs-tertiary-bg, var(--ui-neutral-soft))",
        "--ui-menu-item-hover-fg": "var(--bs-body-color, var(--ui-surface-fg))",
        "border-radius": "0",
        "font-weight": "400",
      },
      sizes: {
        sm: { "--ui-menu-fs": "0.875rem", "--ui-menu-item-py": "0.125rem", "--ui-menu-item-px": "0.75rem" },
        lg: { "--ui-menu-fs": "1.25rem", "--ui-menu-item-py": "0.5rem", "--ui-menu-item-px": "1.25rem" },
      },
      states: {
        disabled: { opacity: "0.65", "pointer-events": "none" },
        /* .dropdown-item.active: filled with the primary */
        active: { "background-color": "var(--ui-primary)", color: "var(--ui-primary-fg)", "font-weight": "400" },
      },
    },
    "menu-label": { base: { "font-size": "0.875rem", "font-weight": "400" } },
    "menu-separator": { base: { margin: "0.5rem 0", opacity: "1", "background-color": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))" } },

    /* ---- .list-group / .list-group-item-action ----------------------- */
    list: {
      base: {
        "--ui-list-bg": "var(--bs-body-bg, var(--ui-surface))",
        "--ui-list-border": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "--ui-list-separator": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "--ui-list-radius": "var(--bs-border-radius, 0.375rem)",
        "--ui-list-item-py": "0.75rem",
        "--ui-list-item-px": "1rem",
        "--ui-list-item-fs": "1rem",
      },
      styles: {
        ghost: { "border-color": "transparent" },
        soft: { "--ui-list-bg": "var(--bs-tertiary-bg, var(--ui-surface-muted))" },
      },
      sizes: {
        sm: { "--ui-list-item-fs": "0.875rem", "--ui-list-item-py": "0.5rem", "--ui-list-item-px": "0.75rem" },
        lg: { "--ui-list-item-fs": "1.125rem", "--ui-list-item-py": "1rem", "--ui-list-item-px": "1.25rem" },
      },
    },
    "list-item": {
      base: {
        "--ui-list-item-hover-bg": "color-mix(in oklab, var(--bs-tertiary-bg, var(--ui-neutral-soft)) 88%, var(--bs-body-color, var(--ui-surface-fg)))",
        "--ui-list-item-hover-fg": "var(--bs-body-color, var(--ui-surface-fg))",
        "--ui-list-item-active-bg": "var(--ui-primary)",
        "--ui-list-item-active-fg": "var(--ui-primary-fg)",
      },
      states: { disabled: { opacity: "0.65" }, active: { "font-weight": "500" } },
    },

    /* ---- stat: Bootstrap muted text plus display-type value ---------- */
    stat: {
      base: {
        "--ui-stat-label-color": "color-mix(in oklab, var(--ui-surface-fg) 72%, var(--ui-surface))",
        "--ui-stat-value-size": "2rem",
        "--ui-stat-hint-color": "color-mix(in oklab, var(--ui-surface-fg) 72%, var(--ui-surface))",
      },
      sizes: {
        sm: { "--ui-stat-value-size": "1.5rem" },
        lg: { "--ui-stat-value-size": "2.5rem" },
      },
    },
    "stat-label": { base: { "font-size": "0.875rem", "font-weight": "400" } },
    "stat-value": { base: { "font-weight": "600" } },
    "stat-hint": { base: { "font-size": "0.875rem" } },
    /* ---- centred empty content: body colour, secondary description ----- */
    empty: {
      base: {
        "--ui-empty-pad": "3rem 1rem",
        "--ui-empty-gap": "0.75rem",
        "--ui-empty-title-size": "1.25rem",
        "--ui-empty-description-color": "var(--bs-secondary-color, color-mix(in oklab, var(--ui-surface-fg) 75%, var(--ui-surface)))",
      },
      sizes: {
        sm: { "--ui-empty-pad": "1.5rem 1rem", "--ui-empty-title-size": "1.125rem" },
        lg: { "--ui-empty-pad": "4rem 1.5rem", "--ui-empty-title-size": "1.5rem" },
      },
    },
    "empty-title": { base: { "font-weight": "500" } },
    "empty-description": { base: { "font-size": "1rem" } },
    "empty-actions": { base: { gap: "0.5rem" } },

    /* ---- progress-wizard steps: bordered circles, secondary upcoming text */
    steps: {
      base: {
        "--ui-step-label-color": "var(--bs-secondary-color, color-mix(in oklab, var(--ui-surface-fg) 75%, var(--ui-surface)))",
        "--ui-step-line": "color-mix(in oklab, var(--bs-body-color, var(--ui-surface-fg)) 50%, var(--bs-body-bg, var(--ui-surface)))",
        "--ui-step-marker-border": "var(--bs-border-color, var(--ui-border))",
      },
      sizes: {
        sm: { "--ui-step-marker-size": "1.5rem", "font-size": "0.875rem" },
        lg: { "--ui-step-marker-size": "2.5rem", "font-size": "1.125rem" },
      },
    },
    step: { base: { gap: "0.5rem" } },

    /* ---- .navbar / .navbar-brand / .nav-link: bordered body-surface bar,
       container width, text-only hover and active emphasis ---------------- */
    navbar: {
      base: {
        "--ui-navbar-bg": "var(--bs-body-bg, var(--ui-surface))",
        "--ui-navbar-border": "var(--bs-border-color, var(--ui-border))",
        "--ui-navbar-max-w": "71.25rem",
        "--ui-navbar-brand-fs": "1.25rem",
        "--ui-navbar-link-hover-bg": "transparent",
        "--ui-navbar-link-radius": "0.125rem",
      },
      styles: {
        ghost: { "--ui-navbar-bg": "transparent", "--ui-navbar-border": "transparent" },
        soft: { "--ui-navbar-bg": "var(--bs-tertiary-bg, var(--ui-surface-muted))" },
      },
      sizes: {
        sm: { "--ui-navbar-h": "3rem", "--ui-navbar-link-py": "0.25rem", "--ui-navbar-link-px": "0.5rem", "font-size": "0.875rem" },
        lg: { "--ui-navbar-h": "4.25rem", "--ui-navbar-link-py": "0.75rem", "--ui-navbar-link-px": "1rem", "font-size": "1.125rem" },
      },
    },
    "navbar-inner": { base: { "column-gap": "1rem" } },
    "navbar-brand": { base: { "font-weight": "500" } },
    "navbar-nav": { base: { gap: "0.125rem" } },
    "navbar-link": {
      base: {
        color: "color-mix(in oklab, var(--bs-body-color, var(--ui-surface-fg)) 78%, var(--bs-body-bg, var(--ui-surface)))",
        "font-weight": "400",
      },
      states: {
        disabled: { opacity: "0.65", "pointer-events": "none" },
        active: { "font-weight": "600" },
      },
    },
    "navbar-actions": { base: { gap: "0.5rem" } },

    /* ---- scroll area, aspect ratio, carousel and menubar: Bootstrap body colours and radii */
    "scroll-area": {
      base: {
        "--ui-scroll-area-bg": "var(--bs-body-bg, var(--ui-surface))",
        "--ui-scroll-area-thumb": "color-mix(in oklab, var(--bs-body-color, var(--ui-surface-fg)) 30%, transparent)",
        "--ui-scroll-area-edge": "var(--bs-border-color, var(--ui-border))",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
      },
    },
    "aspect-ratio": {
      base: {
        "--ui-aspect-bg": "var(--bs-secondary-bg, var(--ui-surface-muted))",
        "--ui-aspect-radius": "var(--bs-border-radius, 0.375rem)",
      },
    },
    carousel: {
      base: { "--ui-carousel-dot-active": "var(--bs-body-color, var(--ui-surface-fg))" },
    },
    "carousel-track": {},
    "carousel-slide": {},
    "carousel-prev": {
      base: { "--ui-carousel-control-bg": "var(--bs-body-bg, var(--ui-surface))", "border-color": "var(--bs-border-color, var(--ui-border))" },
      states: { disabled: { opacity: "0.5" } },
    },
    "carousel-next": {
      base: { "--ui-carousel-control-bg": "var(--bs-body-bg, var(--ui-surface))", "border-color": "var(--bs-border-color, var(--ui-border))" },
      states: { disabled: { opacity: "0.5" } },
    },
    "carousel-dots": {},
    "carousel-dot": {
      base: { "--ui-carousel-dot-size": "0.5rem" },
      states: { active: { color: "var(--bs-body-color, var(--ui-surface-fg))" } },
    },
    menubar: {
      base: {
        "--ui-menubar-bg": "var(--bs-body-bg, var(--ui-surface))",
        "--ui-menubar-border": "var(--bs-border-color, var(--ui-border))",
        "--ui-menubar-hover-bg": "var(--bs-tertiary-bg, var(--ui-surface-muted))",
        "--ui-menubar-open-bg": "var(--bs-secondary-bg, var(--ui-surface-muted))",
        "--ui-menubar-fs": "0.875rem",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
      },
      styles: {
        ghost: { "--ui-menubar-bg": "transparent", "--ui-menubar-border": "transparent" },
        soft: { "--ui-menubar-bg": "var(--bs-tertiary-bg, var(--ui-surface-muted))" },
      },
      sizes: {
        sm: { "--ui-menubar-fs": "0.875rem", "--ui-menubar-trigger-py": "0.25rem", "--ui-menubar-trigger-px": "0.5rem" },
        lg: { "--ui-menubar-fs": "1.125rem", "--ui-menubar-trigger-py": "0.5rem", "--ui-menubar-trigger-px": "1rem" },
      },
    },
    "menubar-trigger": {
      base: { "font-weight": "400", "border-radius": "var(--bs-border-radius-sm, 0.25rem)" },
      states: {
        disabled: { opacity: "0.65", "pointer-events": "none" },
        active: { "font-weight": "600" },
      },
    },

    /* ---- avatar (Bootstrap has none: .rounded-circle on a .bg-* box) */
    avatar: {
      base: { "--ui-avatar-size": "2.5rem", "font-weight": "400" },
      styles: {
        soft: { "font-weight": "400" },
        outline: { "border-width": "2px" },
      },
      sizes: { sm: { "--ui-avatar-size": "2rem" }, lg: { "--ui-avatar-size": "3.5rem" } },
    },

    /* ---- .placeholder / .placeholder-glow --------------------------- */
    skeleton: {
      base: {
        "--ui-skeleton-bg": "var(--ui-surface-muted)",
        "--ui-skeleton-radius": "var(--bs-border-radius, 0.375rem)",
      },
      sizes: skeletonSizes,
    },
    "skeleton-text": {
      base: {
        "--ui-skeleton-bg": "var(--ui-surface-muted)",
        "--ui-skeleton-radius": "var(--bs-border-radius-sm, 0.25rem)",
      },
      sizes: skeletonTextSizes,
    },
    "skeleton-circle": {
      base: { "--ui-skeleton-bg": "var(--ui-surface-muted)" },
      sizes: skeletonCircleSizes,
    },
    /* Bootstrap .popover: max-width 276px, 0.5rem 1rem body padding */
    popover: {
      base: { "--ui-popover-w": "12rem", "--ui-popover-max-w": "276px", "--ui-popover-pad": "0.5rem 1rem" },
      sizes: {
        sm: { "--ui-popover-w": "9rem", "--ui-popover-pad": "0.375rem 0.75rem" },
        lg: { "--ui-popover-w": "16rem", "--ui-popover-pad": "0.75rem 1.25rem" },
      },
    },
    /* Bootstrap kbd documentation key: compact, tertiary fill, small radius */
    /* Bootstrap dropdown-menu look: translucent border, lg radius, bootstrap shadow */
    "hover-card": { base: { "vertical-align": "middle" } },
    "hover-card-content": {
      base: {
        "--ui-hover-card-w": "18rem",
        "--ui-hover-card-pad": "1rem",
        "--ui-hover-card-shadow": "var(--bs-box-shadow, 0 0.5rem 1rem rgb(0 0 0 / 0.15))",
        "border-color": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "border-radius": "var(--bs-border-radius-lg, 0.5rem)",
      },
      sizes: {
        sm: { "--ui-hover-card-w": "14rem", "--ui-hover-card-pad": "0.75rem" },
        lg: { "--ui-hover-card-w": "26rem", "--ui-hover-card-pad": "1.25rem" },
      },
      states: { active: { visibility: "visible", opacity: "1" } },
    },
    /* Bootstrap btn-outline toggles: the .active pair of btn-check, pressed in the soft tint */
    toggle: {
      base: {
        "--ui-toggle-border": "var(--bs-border-color, #dee2e6)",
        "--ui-toggle-hover": "var(--ui-surface-muted)",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "font-weight": "400",
      },
      sizes: {
        sm: { padding: "0.25rem 0.5rem", "font-size": "0.875rem", "border-radius": "var(--bs-border-radius-sm, 0.25rem)" },
        lg: { padding: "0.5rem 1rem", "font-size": "1.25rem", "border-radius": "var(--bs-border-radius-lg, 0.5rem)" },
      },
      states: {
        disabled: { opacity: "0.65", cursor: "not-allowed", "pointer-events": "none" },
        active: {
          "background-color": "var(--ui-c-soft, var(--ui-surface-muted))",
          color: "var(--ui-c-soft-fg)",
          "border-color": "var(--ui-c-border, var(--ui-c))",
          "font-weight": "500",
          "box-shadow": "none",
        },
      },
    },
    "toggle-group": { base: { "--ui-toggle-group-radius": "var(--bs-border-radius, 0.375rem)" } },
    /* Bootstrap dropdown-menu surface: translucent border, lg radius, bootstrap shadow */
    command: {
      base: {
        "--ui-command-border": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "--ui-command-hover": "var(--ui-surface-muted)",
        "--ui-command-shadow": "var(--bs-box-shadow, 0 0.5rem 1rem rgb(0 0 0 / 0.15))",
        "border-radius": "var(--bs-border-radius-lg, 0.5rem)",
      },
      sizes: {
        sm: { "--ui-command-w": "22rem" },
        lg: { "--ui-command-w": "36rem" },
      },
    },
    "command-input": { base: { "font-size": "1rem" } },
    "command-list": { base: { "--ui-command-max-h": "18rem" } },
    "command-group": { base: {  } },
    "command-heading": { base: { "font-size": "0.875rem", "font-weight": "400" } },
    "command-item": {
      base: { "font-size": "1rem" },
      states: {
        disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
        active: { "background-color": "var(--ui-surface-muted)" },
      },
    },
    "command-shortcut": { base: { "font-size": "0.875rem", color: "color-mix(in oklab, var(--ui-surface-fg) 80%, var(--ui-surface))" } },
    "command-empty": { base: { "font-size": "1rem" } },
    /* Bootstrap editor: a form-control frame, a tertiary toolbar and outline-style toggle buttons */
    editor: {
      base: { "border-radius": "var(--bs-border-radius, 0.375rem)" },
      states: { disabled: { opacity: "0.65", cursor: "not-allowed", "pointer-events": "none" } },
    },
    "editor-toolbar": {
      base: { "background-color": "var(--bs-tertiary-bg, var(--ui-surface-muted))", "border-block-end-color": "var(--bs-border-color, var(--ui-border))" },
    },
    "editor-button": {
      base: { "border-radius": "var(--bs-border-radius-sm, 0.25rem)", "font-weight": "400" },
      sizes: {
        sm: { "inline-size": "1.875rem", "block-size": "1.875rem" },
        lg: { "inline-size": "2.5rem", "block-size": "2.5rem" },
      },
      states: {
        disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
        active: { "background-color": "var(--ui-c-soft, var(--ui-surface-muted))", "color": "var(--ui-c-soft-fg)", "border-color": "var(--ui-c-border, var(--ui-c))", "box-shadow": "inset 0 -2px 0 var(--ui-c-text)" },
      },
    },
    "editor-separator": {
      base: { "background-color": "var(--bs-border-color, var(--ui-border))" },
    },
    "editor-content": {
      base: { "--ui-editor-pad-y": "0.5rem", "--ui-editor-pad-x": "0.75rem" },
    },
    prose: {
      base: { "font-family": "var(--bs-body-font-family, var(--ui-font-sans))" },
      sizes: {
        sm: { "font-size": "0.875rem" },
        lg: { "font-size": "1.25rem" },
      },
    },
    /* .badge-like chip with a close button; the combobox is a .form-select field */
    tag: {
      base: {
        "--ui-tag-radius": "var(--bs-border-radius, 0.375rem)",
        "font-size": "0.875rem",
        "font-weight": "400",
        padding: "0.25rem 0.5rem",
      },
      styles: {
        outline: { "border-width": "1px", "background-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)", color: "var(--ui-c-soft-fg)", "border-color": "transparent" },
      },
      sizes: { sm: { "font-size": "0.75rem", padding: "0.125rem 0.375rem" }, lg: { "font-size": "1rem", padding: "0.375rem 0.625rem" } },
      states: { disabled: opacityStates.disabled, active: opacityStates.active },
    },
    "tag-remove": { base: { opacity: "0.6" } },
    combobox: {
      base: {
        "border-color": `var(--ui-field-c, ${controlBorder})`,
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "background-color": "var(--ui-surface)",
        "font-size": "1rem",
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
        "--ui-combobox-border": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "--ui-combobox-shadow": "var(--bs-box-shadow, 0 0.5rem 1rem rgb(0 0 0 / 0.15))",
        "font-size": "1rem",
      },
    },
    "combobox-option": {
      base: { "font-size": "1rem" },
      states: { disabled: opacityStates.disabled },
    },
    "combobox-group": { base: {} },
    "combobox-heading": { base: { "font-size": "0.875rem", "font-weight": "400" } },
    "combobox-empty": { base: { "font-size": "1rem" } },
    kbd: {
      base: {
        "--ui-kbd-bg": "var(--bs-tertiary-bg, var(--ui-neutral-soft))",
        "--ui-kbd-radius": "var(--bs-border-radius-sm, 0.25rem)",
        "font-weight": "400",
      },
      sizes: {
        sm: { padding: "0.0625rem 0.25rem", "font-size": "0.75em" },
        lg: { padding: "0.1875rem 0.5rem", "font-size": "1em" },
      },
    },
    /* ---- .spinner-border: 2rem, 0.25em ring; sm 1rem ---------------- */
    spinner: {
      base: { "--ui-spinner-size": "2rem", "--ui-spinner-width": "0.25rem" },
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
        sm: { "--ui-spinner-size": "1rem", "--ui-spinner-width": "0.2rem" },
        lg: { "--ui-spinner-size": "3rem", "--ui-spinner-width": "0.3rem" },
      },
    },

    /* ---- hr: 1px, 25% opacity -------------------------------------- */
    separator: {
      base: {
        "--ui-separator-color": "var(--bs-border-color, currentColor)",
        "--ui-separator-gap": "1rem",
        opacity: "0.25",
        "background-color": "currentColor",
      },
    },

    /* ---- .breadcrumb ------------------------------------------------ */
    breadcrumb: {
      base: { "--ui-breadcrumb-fs": "1rem", "--ui-breadcrumb-sep": "var(--bs-secondary-color, #6c757d)", gap: "0.5rem" },
      sizes: { sm: { "--ui-breadcrumb-fs": "0.875rem" }, lg: { "--ui-breadcrumb-fs": "1.25rem" } },
    },

    /* ---- .pagination / .page-link ----------------------------------- */
    pagination: {
      base: { "--ui-pagination-size": "2.375rem", "--ui-pagination-fs": "1rem", gap: "0" },
      sizes: {
        sm: { "--ui-pagination-size": "1.875rem", "--ui-pagination-fs": "0.875rem" },
        lg: { "--ui-pagination-size": "3rem", "--ui-pagination-fs": "1.25rem" },
      },
    },
    "pagination-item": {
      base: {
        "border-radius": "0",
        "margin-left": "calc(var(--bs-border-width, 1px) * -1)",
        "font-weight": "400",
        color: "var(--ui-primary-text, var(--ui-primary))",
        "&:hover": { "background-color": "var(--ui-surface-muted)" },
      },
      states: {
        disabled: { opacity: "1", color: "color-mix(in oklab, var(--ui-surface-fg) 65%, transparent)", "background-color": "var(--ui-surface)", "pointer-events": "none" },
        active: { "background-color": "var(--ui-c)", color: "var(--ui-on-c)", "border-color": "var(--ui-c)" },
      },
    },

    /* ---- .form-range ------------------------------------------------ */
    slider: {
      base: {
        "--ui-slider-track": "0.5rem",
        "--ui-slider-thumb": "1rem",
        "--ui-slider-track-bg": "var(--bs-secondary-bg, var(--ui-surface-muted))",
      },
      sizes: {
        sm: { "--ui-slider-track": "0.375rem", "--ui-slider-thumb": "0.875rem" },
        lg: { "--ui-slider-track": "0.625rem", "--ui-slider-thumb": "1.25rem" },
      },
      states: { disabled: { opacity: "0.5", cursor: "not-allowed" } },
    },

    /* ---- .modal / .modal-content / .offcanvas ----------------------- */
    modal: {
      base: { "--ui-modal-w": "500px", padding: "1.75rem 0.5rem" },
      styles: {
        ghost: { "background-color": "transparent" },
        soft: { "background-color": "var(--ui-overlay-soft)" },
      },
      sizes: { sm: { "--ui-modal-w": "300px" }, lg: { "--ui-modal-w": "800px" } },
      states: {
        active: { display: "flex", opacity: "1", "pointer-events": "auto" },
      },
    },
    "modal-box": {
      base: {
        padding: "1rem",
        "border-radius": "var(--bs-border-radius-lg, 0.5rem)",
        border: "var(--bs-border-width, 1px) solid var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "border-top": "var(--bs-border-width, 1px) solid var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))",
        "box-shadow": "0 0.5rem 1rem rgb(0 0 0 / 0.15)",
      },
      sizes: { sm: { padding: "0.75rem" }, lg: { padding: "1.5rem" } },
    },

    /* ---- .nav-tabs / .nav-link -------------------------------------- */
    tabs: {
      base: { "border-color": "var(--bs-border-color, var(--ui-border))" },
      styles: {
        outline: { "border-color": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "border-color": "transparent" },
        soft: { "background-color": "var(--ui-c-soft)" },
      },
      sizes: { sm: { "font-size": "0.875rem" }, lg: { "font-size": "1.25rem" } },
    },
    tab: {
      base: {
        "--ui-tab-fs": "1rem",
        "--ui-tab-px": "1rem",
        "--ui-tab-py": "0.5rem",
        "--ui-tab-radius": "var(--bs-border-radius, 0.375rem) var(--bs-border-radius, 0.375rem) 0 0",
        "font-weight": "400",
        color: "var(--ui-primary-text, var(--ui-primary))",
        "&:hover": {
          color: "var(--ui-primary-hover, var(--ui-primary))",
          "background-color": "transparent",
          "border-color": "var(--bs-secondary-bg, var(--ui-surface-muted))",
        },
      },
      sizes: {
        sm: { "--ui-tab-fs": "0.875rem", "--ui-tab-px": "0.75rem", "--ui-tab-py": "0.25rem" },
        lg: { "--ui-tab-fs": "1.25rem", "--ui-tab-px": "1.25rem", "--ui-tab-py": "0.75rem" },
      },
      states: {
        disabled: { opacity: "1", color: "color-mix(in oklab, var(--ui-surface-fg) 65%, transparent)", "pointer-events": "none" },
        loading: { cursor: "progress" },
        active: {
          color: "var(--ui-surface-fg)",
          "background-color": "var(--ui-surface)",
          "border-color": "var(--ui-border) var(--ui-border) var(--ui-surface)",
        },
      },
    },
    /* Bootstrap: .calendar-style grid on the border and radius tokens, list-group
       rows with a solid active row, and the form-control dashed boundary */
    calendar: {
      base: {
        "--ui-calendar-radius": "var(--bs-border-radius, 0.375rem)",
        "--ui-calendar-outside-fg": "color-mix(in oklab, var(--ui-surface-fg) 66%, var(--ui-surface))",
        "border-radius": "var(--bs-border-radius-lg, 0.5rem)",
      },
      sizes: {
        sm: { "--ui-calendar-cell": "1.75rem", "font-size": "0.875rem" },
        lg: { "--ui-calendar-cell": "2.5rem", "font-size": "1rem" },
      },
    },
    rating: {
      base: { "--ui-rating-empty": "color-mix(in oklab, var(--ui-surface-fg) 30%, var(--ui-surface))" },
      sizes: {
        sm: { "--ui-rating-size": "1rem" },
        lg: { "--ui-rating-size": "1.75rem" },
      },
      states: { disabled: { opacity: "0.65" } },
    },
    tree: {
      base: { "--ui-tree-line": "var(--bs-border-color, #dee2e6)", "--ui-tree-item-fs": "1rem" },
      sizes: {
        sm: { "--ui-tree-item-py": "0.25rem", "--ui-tree-item-fs": "0.875rem" },
        lg: { "--ui-tree-item-py": "0.5rem", "--ui-tree-item-fs": "1.25rem" },
      },
    },
    "tree-item": {
      base: { "border-radius": "var(--bs-border-radius, 0.375rem)" },
      states: {
        disabled: { opacity: "0.65" },
        active: { "background-color": "var(--ui-c)", color: "var(--ui-on-c)", "border-inline-start-color": "var(--ui-c)" },
      },
    },
    timeline: {
      base: {
        "--ui-timeline-line": "var(--bs-border-color, #dee2e6)",
        "--ui-timeline-muted": "color-mix(in oklab, var(--ui-surface-fg) 70%, var(--ui-surface))",
      },
      sizes: {
        sm: { "--ui-timeline-marker-size": "0.5rem", "--ui-timeline-fs": "0.875rem" },
        lg: { "--ui-timeline-marker-size": "1rem", "--ui-timeline-fs": "1.25rem" },
      },
    },
    dropzone: {
      base: {
        "--ui-dropzone-radius": "var(--bs-border-radius-lg, 0.5rem)",
        "--ui-dropzone-border": "color-mix(in oklab, var(--ui-surface-fg) 60%, var(--ui-surface))",
        "--ui-dropzone-drag-border": "var(--ui-primary-text, #0a58ca)",
      },
      styles: {
        soft: { "--ui-dropzone-bg": "var(--ui-surface-muted)" },
        ghost: { "border-width": "1px" },
      },
      sizes: {
        sm: { "--ui-dropzone-pad": "1rem", "--ui-dropzone-min-h": "6rem", "font-size": "0.875rem" },
        lg: { "--ui-dropzone-pad": "2.5rem", "--ui-dropzone-min-h": "13rem", "font-size": "1.25rem" },
      },
      states: {
        disabled: { opacity: "0.65" },
        active: { "background-color": "var(--ui-dropzone-drag-bg)" },
      },
    },
    /* Bootstrap: spinner rows on the list-group solid active row */
    "time-picker": {
      base: { "--ui-time-picker-radius": "var(--bs-border-radius, 0.375rem)", "border-radius": "var(--bs-border-radius, 0.375rem)" },
      sizes: {
        sm: { "font-size": "0.875rem" },
        lg: { "font-size": "1rem" },
      },
    },
    "time-picker-column": {
      base: { "font-variant-numeric": "tabular-nums" },
    },
    "time-picker-option": {
      states: {
        active: { "background-color": "var(--ui-c)", color: "var(--ui-on-c)", "font-weight": "500" },
        disabled: { opacity: "0.4", "text-decoration": "line-through" },
      },
    },
    /* the header select and footer take the calendar's radius and rule */
    "calendar-select": {
      base: { "border-radius": "var(--bs-border-radius, 0.375rem)", "box-shadow": "none" },
    },
    "calendar-footer": {
      base: { "margin-block-start": "0.75rem", "padding-block-start": "0.75rem" },
    },
    "calendar-header": {
      base: {
        gap: "0.5rem",
        "margin-block-end": "0.75rem",
      },
    },
    "calendar-title": {
      base: {
        "font-size": "1rem",
        "font-weight": "500",
      },
    },
    "calendar-nav": {
      base: {
        "border-radius": "var(--bs-border-radius, 0.375rem)",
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
        "border-radius": "var(--bs-border-radius, 0.375rem)",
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
        "font-size": "0.8em",
      },
    },
    "timeline-title": {
      base: {
        "font-weight": "500",
      },
    },
    "timeline-body": {
      base: {
        "font-size": "0.9em",
      },
    },
    "dropzone-icon": {
      base: {
        color: "var(--bs-primary, currentColor)",
      },
    },
    "dropzone-title": {
      base: {
        "font-weight": "500",
      },
    },
    "dropzone-hint": {
      base: {
        "font-size": "0.875em",
      },
    },
    "dropzone-input": {
      base: {
        "border-radius": "inherit",
      },
    },
    "dropzone-file": {
      base: {
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "background-color": "var(--ui-surface)",
      },
    },
    "timeline-marker": {
      base: { "box-shadow": "0 0 0 4px var(--ui-surface)" },
    },
    resizable: {
      base: {
        gap: "var(--bs-gutter-x, 0.5rem)",
        "--ui-resizable-radius": "var(--bs-border-radius, 0.375rem)",
      },
      styles: {
        outline: {
          "& > .ui-resizable-panel": { "border-color": "var(--bs-border-color, var(--ui-border))" },
        },
      },
      sizes: {
        sm: { "--ui-resizable-hit": "1.5rem" },
        lg: { "--ui-resizable-hit": "2rem" },
      },
    },
    "resizable-panel": {
      base: {
        "background-color": "var(--ui-resizable-panel-bg, var(--bs-body-bg, var(--ui-surface)))",
        color: "var(--bs-body-color, var(--ui-surface-fg))",
      },
    },
    "resizable-handle": {
      base: {
        "--ui-resizable-line-color": "color-mix(in oklab, var(--bs-body-color, var(--ui-surface-fg)) 55%, var(--bs-body-bg, var(--ui-surface)))",
        "--ui-resizable-grip": "var(--bs-secondary-color, var(--ui-surface-fg))",
        "--ui-resizable-active-color": "var(--bs-primary, var(--ui-ring))",
        "--ui-resizable-drag-bg": "var(--bs-primary-bg-subtle, var(--ui-surface-muted))",
      },
    },
    /* joined .form-control-like cells; an intent tints the focus border */
    "input-otp": {
      /* set on the root so ui-sm / ui-lg can re-point it for the cells */
      base: { "--ui-otp-slot": "2.75rem" },
      sizes: {
        sm: { "--ui-otp-slot": "2rem", "font-size": "0.875rem" },
        lg: { "--ui-otp-slot": "3rem", "font-size": "1.25rem" },
      },
      states: { disabled: opacityStates.disabled },
    },
    "input-otp-slot": {
      base: {
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "border-color": "var(--ui-field-c, var(--bs-border-color, var(--ui-border)))",
        "&:focus-visible": { outline: "0", "border-color": "var(--ui-field-c, var(--bs-primary, var(--ui-ring)))", "box-shadow": fieldRing },
      },
    },
    "input-otp-separator": { base: { color: "var(--bs-secondary-color, color-mix(in oklab, var(--ui-surface-fg) 50%, transparent))" } },
    /* the app-shell panel: --bs body surface and border, --bs tertiary for soft */
    sidebar: {
      base: {
        "--ui-sidebar-bg": "var(--bs-body-bg, var(--ui-surface))",
        "--ui-sidebar-border": "var(--bs-border-color, var(--ui-border))",
        "font-family": "var(--bs-body-font-family, var(--ui-font-sans))",
        "font-size": "1rem",
      },
      styles: {
        ghost: { "--ui-sidebar-bg": "transparent", "--ui-sidebar-border": "transparent" },
        soft: { "--ui-sidebar-bg": "var(--bs-tertiary-bg, var(--ui-surface-muted))" },
      },
      sizes: {
        sm: { "--ui-sidebar-w": "13.5rem", "--ui-sidebar-pad": "0.5rem", "font-size": "0.875rem" },
        lg: { "--ui-sidebar-w": "19rem", "--ui-sidebar-pad": "1rem", "font-size": "1.25rem" },
      },
    },
    "sidebar-inset": { base: { "background-color": "var(--bs-body-bg, var(--ui-surface))", color: "var(--bs-body-color, var(--ui-surface-fg))" } },
    "sidebar-header": { base: {} },
    "sidebar-footer": { base: { "border-block-start-color": "var(--bs-border-color, var(--ui-border))" } },
    "sidebar-group": { base: {} },
    "sidebar-label": { base: { "font-size": "0.75rem" } },
    /* Headless consumers: the surface parts carry the same skin vars as
       their anchored siblings; the library owns position and visibility. */
    "tooltip-surface": {
      base: {
        "--ui-tooltip-fs": "0.875rem",
        "--ui-tooltip-pad-y": "0.25rem",
        "--ui-tooltip-pad-x": "0.5rem",
        "--ui-tooltip-max-w": "200px",
        "--ui-tooltip-bg": "var(--bs-emphasis-color, #000)",
        "--ui-tooltip-fg": "var(--bs-body-bg, #fff)",
        "border-radius": "var(--bs-border-radius, 0.375rem)",
        "font-weight": "400",
        "text-align": "center",
      },
      styles: {
        outline: { "--ui-tooltip-bg": "var(--ui-surface)", "--ui-tooltip-fg": "var(--ui-surface-fg)" },
        soft: { "--ui-tooltip-bg": "var(--ui-c-soft)", "--ui-tooltip-fg": "var(--ui-c-soft-fg)" },
      },
      sizes: {
        sm: { "--ui-tooltip-fs": "0.75rem" },
        lg: { "--ui-tooltip-fs": "1rem", "--ui-tooltip-pad-y": "0.5rem", "--ui-tooltip-pad-x": "0.75rem" },
      },
    },
    "popover-surface": {
      base: { "--ui-popover-w": "12rem", "--ui-popover-max-w": "276px", "--ui-popover-pad": "0.5rem 1rem" },
      sizes: {
        sm: { "--ui-popover-w": "9rem", "--ui-popover-pad": "0.375rem 0.75rem" },
        lg: { "--ui-popover-w": "16rem", "--ui-popover-pad": "0.75rem 1.25rem" },
      },
    },
    progressbar: {
      base: {
        "--ui-progress-h": "1rem",
        "--ui-progress-track": "var(--bs-secondary-bg, var(--ui-surface-muted))",
        "font-size": "0.75rem",
      },
      styles: {
        outline: { "--ui-progress-border": "var(--ui-c-border, var(--ui-c))" },
        ghost: { "--ui-progress-track": "transparent" },
      },
      sizes: { sm: { "--ui-progress-h": "0.5rem" }, lg: { "--ui-progress-h": "1.5rem" } },
    },
    "progressbar-indicator": {},
    "navigation-menu": { sizes: { sm: {}, lg: {} } },
    "navigation-list": {},
    "navigation-item": {},
    "navigation-trigger": {
      base: { "--ui-navigation-hover": "transparent", "border-radius": "0.125rem" },
      states: { disabled: {}, active: {} },
    },
    "navigation-link": {
      base: { "--ui-navigation-hover": "transparent", "border-radius": "0.125rem" },
      states: { disabled: {}, active: {} },
    },
    "navigation-content": {
      base: { "border-color": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))", "border-radius": "var(--bs-border-radius-lg, 0.5rem)", "box-shadow": "var(--bs-box-shadow, 0 0.5rem 1rem rgb(0 0 0 / 0.15))" },
    },
    "navigation-viewport": {},
    "navigation-indicator": { base: { "border-color": "var(--bs-border-color-translucent, rgb(0 0 0 / 0.175))" } },
  },
});
