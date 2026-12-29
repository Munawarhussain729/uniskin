import { defineAdapter } from "uniskin/adapter";

/* daisyUI input/select: field-height box, 1px base-content border, outline focus */
const field = {
  "border-width": "var(--border, 1px)",
  "border-color":
    "var(--ui-field-c, color-mix(in oklab, var(--ui-border) 55%, var(--ui-surface-fg)))",
  "&:hover": {},
  "&:focus-visible": {
    outline: "var(--ui-field-focus-ring, 2px solid var(--ui-c-text))",
    "outline-offset": "2px",
    "box-shadow": "none",
    "border-color":
      "var(--ui-field-c, color-mix(in oklab, var(--ui-border) 55%, var(--ui-surface-fg)))",
  },
};
const singleLine = {
  ...field,
  height: "calc(var(--size-field, 0.25rem) * 10)",
  padding: "0 0.75rem",
};
const fieldSizes = {
  sm: { height: "calc(var(--size-field, 0.25rem) * 8)", padding: "0 0.625rem", "font-size": "0.75rem" },
  lg: { height: "calc(var(--size-field, 0.25rem) * 12)", padding: "0 1rem", "font-size": "1.125rem" },
};

/* daisyUI alert: tinted surface with a matching border, text in the intent color.
   An intent and a style are both single-class modifiers of the same
   specificity, so their order in the emitted CSS must not decide the look:
   the tint applies only when no style class overrides it. */
const alertIntent = {
  "&:not(.ui-soft):not(.ui-ghost):not(.ui-outline)": {
    "background-color": "color-mix(in oklab, var(--ui-c) 10%, var(--ui-surface))",
    color: "color-mix(in oklab, var(--ui-c) 85%, var(--ui-surface-fg))",
  },
  "&:not(.ui-soft):not(.ui-ghost)": {
    "border-color": "color-mix(in oklab, var(--ui-c) 40%, transparent)",
  },
};

/**
 * daisyUI 5 visual style for Uniskin.
 *
 * Every color/radius is a var() reference to daisyUI's own theme
 * variables (`--color-primary`, `--radius-field`, …) with the daisyUI
 * "light" theme value as fallback. So:
 *
 * - with `@plugin "daisyui"` also loaded, Uniskin classes follow the
 *   user's active daisyUI theme — including dark mode and custom themes;
 * - without daisyUI installed, they still render in daisyUI's light look.
 *
 * See docs/decisions/001-daisyui-adapter.md for why we map variables
 * instead of @apply-ing daisyUI's component classes.
 */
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
  sm: { "--ui-skeleton-w": "1.75rem" },
  lg: { "--ui-skeleton-w": "3.5rem" },
};

export default defineAdapter({
  name: "daisyui",
  /* the --ui-* tokens are var() aliases of daisyUI's theme variables; re-declare
     them on every [data-theme] element so nested/switched themes re-resolve */
  rootSelector: ":root, [data-theme]",
  /* dark mode is handled by daisyUI's own themes, not by Uniskin */
  darkTokens: {},
  tokens: {
    "--ui-primary": "var(--color-primary, oklch(45% 0.24 277.023))",
    "--ui-primary-fg": "var(--color-primary-content, oklch(93% 0.034 272.788))",
    "--ui-secondary": "var(--color-secondary, oklch(65% 0.241 354.308))",
    "--ui-secondary-fg": "var(--color-secondary-content, oklch(94% 0.028 342.258))",
    "--ui-success": "var(--color-success, oklch(76% 0.177 163.223))",
    "--ui-success-fg": "var(--color-success-content, oklch(37% 0.077 168.94))",
    "--ui-warning": "var(--color-warning, oklch(82% 0.189 84.429))",
    "--ui-warning-fg": "var(--color-warning-content, oklch(41% 0.112 45.904))",
    "--ui-danger": "var(--color-error, oklch(71% 0.194 13.428))",
    "--ui-danger-fg": "var(--color-error-content, oklch(27% 0.105 12.094))",
    "--ui-info": "var(--color-info, oklch(74% 0.16 232.661))",
    "--ui-info-fg": "var(--color-info-content, oklch(29% 0.066 243.157))",
    "--ui-info-text": "color-mix(in oklab, var(--ui-info) 55%, var(--ui-surface-fg))",
    /* base-content on base-100, so it flips with every daisyUI theme */
    "--ui-dark": "var(--color-base-content, oklch(21% 0.006 285.885))",
    "--ui-dark-fg": "var(--color-base-100, oklch(100% 0 0))",

    /* daisyUI's bright intent colours are too light to read as text or focus
       rings on a light page: use a darkened mix (against base-content) wherever
       the intent colour is the foreground. Fills keep daisyUI's exact colours. */
    "--ui-secondary-text": "color-mix(in oklab, var(--ui-secondary) 80%, var(--ui-surface-fg))",
    "--ui-success-text": "color-mix(in oklab, var(--ui-success) 55%, var(--ui-surface-fg))",
    "--ui-danger-text": "color-mix(in oklab, var(--ui-danger) 70%, var(--ui-surface-fg))",

    "--ui-neutral": "var(--color-neutral, oklch(14% 0.005 285.823))",
    "--ui-neutral-fg": "var(--color-neutral-content, oklch(92% 0.004 286.32))",
    "--ui-neutral-soft": "var(--color-base-200, oklch(98% 0 0))",
    "--ui-neutral-soft-fg": "var(--color-base-content, oklch(21% 0.006 285.885))",

    "--ui-surface": "var(--color-base-100, oklch(100% 0 0))",
    "--ui-surface-fg": "var(--color-base-content, oklch(21% 0.006 285.885))",
    "--ui-surface-muted": "var(--color-base-200, oklch(98% 0 0))",
    "--ui-border": "var(--color-base-300, oklch(95% 0 0))",
    "--ui-ring": "var(--color-primary, oklch(45% 0.24 277.023))",
    "--ui-radius": "var(--radius-field, 0.25rem)",

    /* chart palette: daisyUI's seven semantic colours in theme order, each
       mixed toward base-content — its pastel marks are under 3:1 on
       base-100, and the same mix keeps them legible when a dark theme
       supplies bright values against base-content. A daisyUI theme has no
       eighth categorical colour, so chart-8 is a plain olive. */
    "--ui-chart-1":
      "color-mix(in oklab, var(--color-primary, oklch(45% 0.24 277.023)) 55%, var(--ui-surface-fg))",
    "--ui-chart-2":
      "color-mix(in oklab, var(--color-success, oklch(76% 0.177 163.223)) 55%, var(--ui-surface-fg))",
    "--ui-chart-3":
      "color-mix(in oklab, var(--color-error, oklch(71% 0.194 13.428)) 55%, var(--ui-surface-fg))",
    "--ui-chart-4":
      "color-mix(in oklab, var(--color-info, oklch(74% 0.16 232.661)) 55%, var(--ui-surface-fg))",
    "--ui-chart-5":
      "color-mix(in oklab, var(--color-secondary, oklch(65% 0.241 354.308)) 55%, var(--ui-surface-fg))",
    "--ui-chart-6":
      "color-mix(in oklab, var(--color-accent, oklch(77% 0.152 181.912)) 55%, var(--ui-surface-fg))",
    "--ui-chart-7":
      "color-mix(in oklab, var(--color-warning, oklch(82% 0.189 84.429)) 55%, var(--ui-surface-fg))",
    "--ui-chart-8": "oklch(0.52 0.13 115)",
    "--ui-chart-muted": "color-mix(in oklab, var(--ui-surface-fg) 55%, var(--ui-surface))",
    "--ui-chart-grid": "var(--color-base-300, var(--ui-border))",
  },
  components: {
    /* daisyUI link/link-hover geometry, with the underline kept visible at
       rest as Uniskin's contract requires. */
    link: {
      base: {
        "--ui-link-underline-offset": "0.15em",
        "&:focus-visible": {
          outline: "2px solid var(--ui-c-text)",
          "outline-offset": "2px",
        },
      },
      intents: {
        /* daisyUI's dark primary is a fill; mixing toward the foreground
           keeps it readable as inline text in either mode */
        primary: {
          "--ui-c-text": "color-mix(in oklab, var(--ui-primary) 80%, var(--ui-surface-fg))",
        },
      },
      sizes: {
        sm: { "font-size": "0.875em" },
        lg: { "font-size": "1.125em" },
      },
      states: {
        disabled: { opacity: "0.55", cursor: "not-allowed", "pointer-events": "none" },
        active: { "font-weight": "650" },
      },
    },
    file: {
      base: {
        ...singleLine,
        "--ui-file-button-radius": "calc(var(--radius-field, 0.25rem) - 1px)",
        "--ui-file-button-pad-x": "0.75rem",
        "--ui-file-button-pad-y": "0.25rem",
        "--ui-file-gap": "0.75rem",
        "&::file-selector-button": { "font-weight": "600" },
      },
      intents: {
        /* daisyUI's dark primary content is only about 4.1:1; the file button
           uses white, and secondary uses a dark tone like success/warning do. */
        primary: { "--ui-file-button-fg": "var(--ui-brand-fg, white)" },
        secondary: { "--ui-file-button-fg": "oklch(0.2 0.02 354)" },
      },
      sizes: {
        sm: { ...fieldSizes.sm, "--ui-file-button-pad-x": "0.625rem", "--ui-file-button-pad-y": "0.1875rem" },
        lg: { ...fieldSizes.lg, "--ui-file-button-pad-x": "1rem", "--ui-file-button-pad-y": "0.375rem" },
      },
      /* input-ghost and the default outline/soft looks, re-pointed at
         daisyUI tokens */
      styles: {
        outline: {},
        ghost: { "background-color": "transparent", "border-color": "transparent" },
        soft: {},
      },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    input: {
      base: singleLine,
      sizes: fieldSizes,
      styles: {
        outline: {},
        ghost: { "background-color": "transparent", "border-color": "transparent" },
        soft: {},
      },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    textarea: {
      base: field,
      sizes: {
        sm: { "font-size": "0.75rem", "min-height": "3rem" },
        lg: { "font-size": "1.125rem", "min-height": "5rem" },
      },
      styles: {
        outline: {},
        ghost: { "background-color": "transparent", "border-color": "transparent" },
        soft: {},
      },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    select: {
      base: singleLine,
      sizes: fieldSizes,
      styles: {
        outline: {},
        ghost: { "background-color": "transparent", "border-color": "transparent" },
        soft: {},
      },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    checkbox: {
      base: {
        "--ui-check-size": "calc(var(--size-selector, 0.25rem) * 6)",
        "border-radius": "var(--radius-selector, 0.5rem)",
        "border-color": "color-mix(in oklab, var(--ui-border) 55%, var(--ui-surface-fg))",
      },
      sizes: {
        sm: { "--ui-check-size": "calc(var(--size-selector, 0.25rem) * 5)" },
        lg: { "--ui-check-size": "calc(var(--size-selector, 0.25rem) * 7)" },
      },
      styles: { outline: {}, ghost: {}, soft: {} },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    radio: {
      base: {
        "--ui-radio-size": "calc(var(--size-selector, 0.25rem) * 6)",
      },
      sizes: {
        sm: { "--ui-radio-size": "calc(var(--size-selector, 0.25rem) * 5)" },
        lg: { "--ui-radio-size": "calc(var(--size-selector, 0.25rem) * 7)" },
      },
      styles: { outline: {}, ghost: {}, soft: {} },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    switch: {
      /* daisyUI toggle: sized from --size-selector like checkbox/radio; the off
         track stays the default >= 3:1 grey rather than 20% base-content. */
      base: {
        "--ui-switch-size": "calc(var(--size-selector, 0.25rem) * 6)",
      },
      sizes: {
        sm: { "--ui-switch-size": "calc(var(--size-selector, 0.25rem) * 5)" },
        lg: { "--ui-switch-size": "calc(var(--size-selector, 0.25rem) * 7)" },
      },
      styles: { outline: {}, ghost: {}, soft: {} },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    /* daisyUI fieldset: tighter gap, semibold label, hint in softened base-content */
    field: { base: { "--ui-field-gap": "0.25rem" } },
    "field-label": { base: { "font-weight": "600" } },
    "field-hint": { base: { "--ui-field-hint": "color-mix(in oklab, var(--ui-surface-fg) 60%, var(--ui-surface))" } },
    /* daisyUI validator-hint: error colour as text */
    "field-error": { base: { "--ui-field-error": "var(--ui-danger-text, var(--ui-danger))" } },
    card: {
      base: {
        "border-radius": "var(--radius-box, 1rem)",
        "box-shadow": "0 1px 3px rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
      },
      styles: {
        outline: {},
        ghost: { "border-color": "transparent", "box-shadow": "none" },
        soft: { "background-color": "var(--color-base-200, var(--ui-surface-muted))" },
      },
      sizes: { sm: {}, lg: {} },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    "card-body": { base: { padding: "2rem" } },
    "card-header": { base: { "border-bottom": "0", "padding-bottom": "0" } },
    "card-footer": { base: { "background-color": "transparent", "border-top": "0" } },
    badge: {
      base: {
        height: "calc(var(--size-selector, 0.25rem) * 6)",
        "border-radius": "var(--radius-selector, 0.5rem)",
        "font-size": "0.875rem",
        padding: "0 0.5rem",
      },
      sizes: {
        sm: { height: "calc(var(--size-selector, 0.25rem) * 5)", "font-size": "0.75rem" },
        lg: { height: "calc(var(--size-selector, 0.25rem) * 7)", "font-size": "1rem" },
      },
      /* badge-outline / badge-ghost / badge-soft are real daisyUI variants */
      styles: {
        outline: { "background-color": "transparent", "border-color": "currentColor" },
        ghost: { "background-color": "transparent", "border-color": "transparent" },
        soft: {
          "background-color": "color-mix(in oklab, var(--ui-c) 20%, var(--ui-surface))",
          color: "var(--ui-c-text)",
          "border-color": "transparent",
        },
      },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    table: {
      base: {
        /* daisy table: base-300 rules, base-200 zebra under ui-soft,
           radius-box on the wrap */
        /* base-300 dividers are ~1:1 on the dark theme — mix toward
           base-content so the default row dividers stay visible */
        "--ui-table-border":
          "color-mix(in oklab, var(--color-base-content, oklch(20% 0 0)) 30%, var(--color-base-100, oklch(100% 0 0)))",
        "--ui-table-stripe": "var(--color-base-200, oklch(98% 0 0))",
        "--ui-table-row-hover": "var(--color-base-200, oklch(98% 0 0))",
        "--ui-table-pad-y": "0.625rem",
        "--ui-table-pad-x": "0.75rem",
        /* intent soft-fg on the tinted fill misses 4.5:1 (measured 4.47
           light / 4.17 dark) — keep the tint, text in surface fg */
        "& tbody tr.ui-active, & tbody tr[aria-selected='true']": {
          color: "var(--ui-surface-fg)",
        },
      },
      sizes: {
        sm: { "--ui-table-pad-y": "0.375rem", "--ui-table-pad-x": "0.5rem" },
        lg: { "--ui-table-pad-y": "1rem", "--ui-table-pad-x": "1.25rem" },
      },
      styles: { outline: {}, ghost: {}, soft: {} },
      states: { loading: {} },
    },
    "table-wrap": { base: { "border-radius": "var(--radius-box, 1rem)" } },
    "chart-legend": {},
    "chart-swatch": { base: { "--ui-chart-swatch-radius": "var(--radius-field, 0.25rem)" } },
    "chart-tooltip": { base: { "border-radius": "var(--radius-box, 1rem)" } },
    "table-sort": { base: { "font-weight": "600" } },
    "drag-handle": { base: { "border-radius": "var(--radius-field, 0.25rem)" } },
    "drop-indicator": { base: {} },
    toast: {
      base: {
        /* daisy toast is only the container; the message is an alert, so the
           toast takes the alert look: rounded-box on a base-200 fill */
        "--ui-c": "var(--color-base-200, oklch(98% 0 0))",
        "--ui-on-c": "var(--color-base-content, oklch(21% 0.006 285))",
        "--ui-toast-edge": "var(--color-base-300, oklch(95% 0 0))",
        "border-radius": "var(--radius-box, 1rem)",
        "font-size": "0.875rem",
      },
      styles: { outline: {}, soft: {} },
      sizes: {
        sm: { "--ui-toast-w": "18rem" },
        lg: { "--ui-toast-w": "26rem" },
      },
      states: { loading: {} },
    },
    /* daisyUI menu in a dropdown-content: rounded-box on base-100, items take
       rounded-field and a base-content tint on hover */
    menu: {
      base: {
        "--ui-menu-fs": "0.875rem",
        "--ui-menu-pad": "0.5rem",
        "--ui-menu-shadow": "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
        "border-color": "var(--color-base-300, oklch(95% 0 0))",
        "border-radius": "var(--radius-box, 1rem)",
      },
      styles: {
        ghost: { "border-color": "transparent", "--ui-menu-shadow": "none" },
        soft: { "background-color": "var(--color-base-200, oklch(97% 0 0))" },
      },
      sizes: {
        sm: { "--ui-menu-fs": "0.8125rem" },
        lg: { "--ui-menu-fs": "1rem" },
      },
    },
    "menu-item": {
      base: { "border-radius": "var(--radius-field, 0.25rem)" },
      sizes: {
        sm: { "--ui-menu-item-py": "0.25rem", "font-size": "0.8125rem" },
        lg: { "--ui-menu-item-py": "0.625rem", "font-size": "1rem" },
      },
      states: {
        disabled: { "pointer-events": "none" },
        active: {},
      },
    },
    /* daisyUI menu-title and the li divider between groups */
    "menu-label": { base: { "font-size": "0.75rem", "font-weight": "600", color: "color-mix(in oklab, var(--ui-surface-fg) 60%, var(--ui-surface))" } },
    "menu-separator": { base: { "background-color": "var(--color-base-300, oklch(95% 0 0))" } },
    /* daisyUI list/list-row: base-100 rounded-box container, base-300
       separators and a base-200 row hover. */
    list: {
      base: {
        "--ui-list-bg": "var(--color-base-100, oklch(100% 0 0))",
        "--ui-list-border": "var(--color-base-300, oklch(95% 0 0))",
        "--ui-list-separator": "var(--color-base-300, oklch(95% 0 0))",
        "--ui-list-radius": "var(--radius-box, 1rem)",
        "--ui-list-item-py": "0.75rem",
        "--ui-list-item-px": "1rem",
        "--ui-list-item-fs": "0.875rem",
      },
      styles: {
        ghost: { "border-color": "transparent" },
        soft: { "--ui-list-bg": "var(--color-base-200, oklch(97% 0 0))" },
      },
      sizes: {
        sm: { "--ui-list-item-fs": "0.8125rem", "--ui-list-item-py": "0.5rem", "--ui-list-item-px": "0.75rem" },
        lg: { "--ui-list-item-fs": "1.0625rem", "--ui-list-item-py": "1rem", "--ui-list-item-px": "1.25rem" },
      },
    },
    "list-item": {
      base: {
        "--ui-list-item-hover-bg": "color-mix(in oklab, var(--color-base-200, oklch(97% 0 0)) 70%, var(--color-base-300, oklch(95% 0 0)))",
        "--ui-list-item-hover-fg": "var(--color-base-content, currentColor)",
        "--ui-list-item-active-bg": "color-mix(in oklab, var(--ui-brand, var(--color-primary, oklch(55% 0.2 260))) 14%, var(--color-base-100, white))",
        "--ui-list-item-active-fg": "var(--color-base-content, currentColor)",
      },
      intents: {
        primary: { "--ui-c-text": "color-mix(in oklab, var(--ui-primary) 70%, var(--ui-surface-fg))" },
      },
      states: {
        disabled: { opacity: "0.5" },
        active: { "font-weight": "500" },
      },
    },

    /* daisyUI stat/stat-title/stat-value/stat-desc typography */
    stat: {
      base: {
        "--ui-stat-gap": "0.25rem",
        "--ui-stat-label-color": "color-mix(in oklab, var(--ui-surface-fg) 62%, var(--ui-surface))",
        "--ui-stat-value-size": "2rem",
        "--ui-stat-hint-color": "color-mix(in oklab, var(--ui-surface-fg) 62%, var(--ui-surface))",
      },
      sizes: {
        sm: { "--ui-stat-gap": "0.125rem", "--ui-stat-value-size": "1.5rem" },
        lg: { "--ui-stat-value-size": "2.5rem" },
      },
    },
    "stat-label": { base: { "font-size": "0.75rem", "font-weight": "400" } },
    "stat-value": { base: { "font-weight": "800" } },
    "stat-hint": { base: { "font-size": "0.75rem" } },
    /* daisyUI hero-style centred empty content on base-content */
    empty: {
      base: {
        "--ui-empty-pad": "3rem 1.5rem",
        "--ui-empty-gap": "1rem",
        "--ui-empty-max-w": "30rem",
        "--ui-empty-title-size": "1.875rem",
        "--ui-empty-description-color": "color-mix(in oklab, var(--ui-surface-fg) 62%, var(--ui-surface))",
      },
      sizes: {
        sm: { "--ui-empty-pad": "1.5rem 1rem", "--ui-empty-gap": "0.75rem", "--ui-empty-title-size": "1.5rem" },
        lg: { "--ui-empty-pad": "4.5rem 1.5rem", "--ui-empty-gap": "1.25rem", "--ui-empty-title-size": "2.25rem" },
      },
    },
    "empty-title": { base: { "font-weight": "700" } },
    "empty-description": { base: { "font-size": "1rem" } },
    "empty-actions": { base: { gap: "0.75rem" } },

    /* daisyUI steps: compact connected circles; Uniskin keeps the check cue */
    steps: {
      base: {
        "--ui-steps-gap": "0.5rem",
        "--ui-step-marker-size": "2rem",
        "--ui-step-label-color": "color-mix(in oklab, var(--ui-surface-fg) 62%, var(--ui-surface))",
        "--ui-step-line": "color-mix(in oklab, var(--ui-surface-fg) 50%, var(--ui-surface))",
      },
      intents: {
        /* daisyUI's dark primary-content is a tinted near-white that falls
           just below 4.5:1 on its bright dark primary; use pure white there. */
        primary: {
          "--ui-step-current-fg": "var(--ui-brand-fg, #fff)",
          "--ui-step-completed-fg": "var(--ui-brand-fg, #fff)",
        },
        /* Secondary is bright in both daisyUI themes; its light content colour
           is decorative upstream but too faint for the small numeric marker. */
        secondary: { "--ui-step-current-fg": "#000", "--ui-step-completed-fg": "#000" },
      },
      sizes: {
        sm: { "--ui-steps-gap": "0.375rem", "--ui-step-marker-size": "1.5rem", "font-size": "0.875rem" },
        lg: { "--ui-steps-gap": "0.75rem", "--ui-step-marker-size": "2.5rem", "font-size": "1.0625rem" },
      },
    },
    step: { base: { gap: "0.375rem" } },

    /* daisyUI navbar/menu treatment: base-100 bar, compact horizontal menu,
       rounded hover pills and theme-token accents. */
    navbar: {
      base: {
        "--ui-navbar-bg": "var(--color-base-100, oklch(100% 0 0))",
        "--ui-navbar-border": "var(--color-base-300, oklch(95% 0 0))",
        "--ui-navbar-h": "4rem",
        "--ui-navbar-max-w": "80rem",
        "--ui-navbar-link-hover-bg": "var(--color-base-200, oklch(97% 0 0))",
        "--ui-navbar-link-radius": "var(--radius-field, 0.25rem)",
      },
      styles: {
        ghost: { "--ui-navbar-bg": "transparent", "--ui-navbar-border": "transparent" },
        soft: { "--ui-navbar-bg": "var(--color-base-200, oklch(97% 0 0))" },
      },
      sizes: {
        sm: { "--ui-navbar-h": "3rem", "--ui-navbar-link-py": "0.25rem", "--ui-navbar-link-px": "0.625rem", "font-size": "0.8125rem" },
        lg: { "--ui-navbar-h": "4.5rem", "--ui-navbar-link-py": "0.625rem", "--ui-navbar-link-px": "1rem", "font-size": "1rem" },
      },
    },
    "navbar-inner": { base: { "column-gap": "0.5rem" } },
    "navbar-brand": { base: { "font-weight": "700" } },
    "navbar-nav": { base: { gap: "0.25rem" } },
    "navbar-link": {
      base: {
        color: "color-mix(in oklab, var(--color-base-content, var(--ui-surface-fg)) 76%, var(--color-base-100, var(--ui-surface)))",
        "font-size": "0.875rem",
      },
      states: { disabled: { opacity: "0.5" }, active: { "font-weight": "600" } },
    },
    "navbar-actions": { base: { gap: "0.5rem" } },

    /* daisyUI scroll and carousel: scrollbar on base-content at low opacity; round btn-sized controls */
    "scroll-area": {
      base: {
        "--ui-scroll-area-bg": "var(--color-base-100, oklch(100% 0 0))",
        "--ui-scroll-area-thumb": "color-mix(in oklab, var(--color-base-content, currentcolor) 30%, transparent)",
        "--ui-scroll-area-edge": "var(--color-base-300, oklch(95% 0 0))",
        "border-radius": "var(--radius-field, 0.25rem)",
      },
    },
    /* daisyUI figure/card media: base-200 placeholder in the box radius */
    "aspect-ratio": {
      base: { "--ui-aspect-bg": "var(--color-base-200, oklch(98% 0 0))", "--ui-aspect-radius": "var(--radius-box, 1rem)" },
    },
    carousel: {
      base: {
        "--ui-carousel-control-size": "calc(var(--size-field, 0.25rem) * 10)",
        "--ui-carousel-dot-active": "var(--color-base-content, oklch(21% 0.006 285.885))",
        "--ui-carousel-dot-color": "color-mix(in oklab, var(--color-base-content, currentcolor) 30%, transparent)",
      },
    },
    "carousel-prev": {
      base: { "--ui-carousel-control-bg": "var(--color-base-100, oklch(100% 0 0))", "border-color": "var(--color-base-300, oklch(95% 0 0))", "box-shadow": "none" },
      states: { disabled: { opacity: "0.5" } },
    },
    "carousel-next": {
      base: { "--ui-carousel-control-bg": "var(--color-base-100, oklch(100% 0 0))", "border-color": "var(--color-base-300, oklch(95% 0 0))", "box-shadow": "none" },
      states: { disabled: { opacity: "0.5" } },
    },
    /* daisyUI carousels hide their scrollbar; the track still scrolls and snaps */
    "carousel-track": { base: { "scrollbar-width": "none" } },
    "carousel-slide": {},
    "carousel-dots": { base: { gap: "0.5rem" } },
    "carousel-dot": { base: { "--ui-carousel-dot-size": "0.5rem" }, states: { active: { color: "var(--color-base-content, oklch(21% 0.006 285.885))" } } },
    /* daisyUI horizontal menu: base-200 bar, base-300 hover and open fill, field radius */
    menubar: {
      base: {
        "--ui-menubar-bg": "var(--color-base-200, oklch(97% 0 0))",
        "--ui-menubar-border": "transparent",
        "--ui-menubar-hover-bg": "var(--color-base-300, oklch(95% 0 0))",
        "--ui-menubar-open-bg": "var(--color-base-300, oklch(95% 0 0))",
        "border-radius": "var(--radius-field, 0.25rem)",
      },
      styles: {
        ghost: { "--ui-menubar-bg": "transparent", "--ui-menubar-border": "transparent" },
        soft: { "--ui-menubar-bg": "var(--color-base-300, oklch(95% 0 0))" },
      },
      sizes: {
        sm: { "--ui-menubar-fs": "0.8125rem", "--ui-menubar-trigger-py": "0.25rem", "--ui-menubar-trigger-px": "0.5rem" },
        lg: { "--ui-menubar-fs": "1rem", "--ui-menubar-trigger-py": "0.5rem", "--ui-menubar-trigger-px": "0.875rem" },
      },
    },
    "menubar-trigger": {
      base: { "border-radius": "var(--radius-field, 0.25rem)" },
      states: { disabled: { opacity: "0.5" }, active: { "font-weight": "600" } },
    },

    /* daisyUI avatar placeholder: neutral fill, rounded-full; skeleton on base-300 */
    avatar: {
      base: {
        "--ui-c": "var(--color-neutral, oklch(14% 0.005 285))",
        "--ui-on-c": "var(--color-neutral-content, oklch(98% 0 0))",
      },
      styles: { outline: {}, soft: {} },
      sizes: {
        sm: { "--ui-avatar-size": "2rem" },
        lg: { "--ui-avatar-size": "4rem" },
      },
    },
    skeleton: {
      base: { "--ui-skeleton-bg": "var(--color-base-300, oklch(95% 0 0))", "--ui-skeleton-radius": "var(--radius-box, 1rem)" },
      sizes: skeletonSizes,
    },
    "skeleton-text": {
      base: { "--ui-skeleton-bg": "var(--color-base-300, oklch(95% 0 0))", "--ui-skeleton-radius": "var(--radius-field, 0.25rem)" },
      sizes: skeletonTextSizes,
    },
    "skeleton-circle": {
      base: { "--ui-skeleton-bg": "var(--color-base-300, oklch(95% 0 0))" },
      sizes: skeletonCircleSizes,
    },
    /* daisyUI popover: a base-100 card-like panel, rounded-box, shadow-sm */
    popover: {
      base: { "--ui-popover-w": "14rem", "--ui-popover-pad": "1rem" },
      sizes: {
        sm: { "--ui-popover-w": "10rem", "--ui-popover-pad": "0.75rem" },
        lg: { "--ui-popover-w": "20rem", "--ui-popover-pad": "1.25rem" },
      },
    },
    /* daisyUI kbd: base-200 fill, rounded-field */
    /* daisy card: base-100 surface, base-300 border, rounded-box */
    "hover-card": { base: { "vertical-align": "middle" } },
    "hover-card-content": {
      base: {
        "--ui-hover-card-w": "18rem",
        "--ui-hover-card-pad": "1rem",
        "--ui-hover-card-shadow": "0 8px 20px -8px rgb(0 0 0 / 0.3)",
        "border-radius": "var(--radius-box, 1rem)",
        "border-color": "var(--color-base-300, oklch(90% 0 0))",
      },
      sizes: {
        sm: { "--ui-hover-card-w": "14rem", "--ui-hover-card-pad": "0.75rem" },
        lg: { "--ui-hover-card-w": "26rem", "--ui-hover-card-pad": "1.25rem" },
      },
      states: { active: { visibility: "visible", opacity: "1" } },
    },
    /* daisy btn toggles: base-300 border, rounded-field; a pressed toggle reads as an active btn */
    toggle: {
      base: {
        "--ui-toggle-border": "var(--color-base-300, oklch(90% 0 0))",
        "--ui-toggle-hover": "var(--color-base-200, oklch(98% 0 0))",
        "border-radius": "var(--radius-field, 0.5rem)",
      },
      sizes: {
        sm: { padding: "0.375rem 0.75rem" },
        lg: { padding: "0.75rem 1.25rem" },
      },
      states: {
        disabled: { opacity: "0.4", cursor: "not-allowed", "pointer-events": "none" },
        active: {
          "font-weight": "600",
          "background-color": "var(--color-base-300, oklch(90% 0 0))",
          color: "var(--color-base-content, oklch(20% 0 0))",
          "border-color": "var(--color-base-300, oklch(90% 0 0))",
          "box-shadow": "none",
        },
      },
    },
    "toggle-group": { base: { "--ui-toggle-group-radius": "var(--radius-field, 0.5rem)" } },
    /* daisy menu inside a card: base-100 surface, base-300 border, rounded-box */
    command: {
      base: {
        "--ui-command-border": "var(--color-base-300, oklch(90% 0 0))",
        "--ui-command-hover": "var(--color-base-200, oklch(98% 0 0))",
        "--ui-command-shadow": "0 8px 20px -8px rgb(0 0 0 / 0.3)",
        "border-radius": "var(--radius-box, 1rem)",
        "background-color": "var(--color-base-100, oklch(100% 0 0))",
      },
      sizes: {
        sm: { "--ui-command-w": "22rem" },
        lg: { "--ui-command-w": "36rem" },
      },
    },
    "command-input": { base: { "min-height": "3rem" } },
    "command-list": { base: { "--ui-command-max-h": "18rem" } },
    "command-group": { base: {  } },
    "command-heading": { base: { "font-weight": "600" } },
    "command-item": {
      base: { "border-radius": "var(--radius-field, 0.5rem)" },
      states: {
        disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
        active: { "background-color": "var(--color-base-200, oklch(98% 0 0))" },
      },
    },
    "command-shortcut": { base: { "font-size": "0.75rem", color: "var(--color-base-content, oklch(20% 0 0))" } },
    "command-empty": { base: { "font-size": "0.875rem" } },
    /* daisyUI editor: the base surface with a muted toolbar and soft pressed buttons */
    editor: {
      base: { "border-radius": "var(--radius-field, 0.25rem)" },
      states: { disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" } },
    },
    "editor-toolbar": {
      base: { "background-color": "var(--ui-surface-muted)", "border-block-end-color": "var(--ui-border)" },
    },
    "editor-button": {
      base: { "border-radius": "var(--radius-field, 0.25rem)", "font-weight": "500" },
      sizes: {
        sm: { "inline-size": "1.75rem", "block-size": "1.75rem" },
        lg: { "inline-size": "2.5rem", "block-size": "2.5rem" },
      },
      states: {
        disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" },
        active: { "background-color": "var(--ui-c-soft)", "color": "var(--ui-c-soft-fg)", "border-color": "var(--ui-c-border, var(--ui-c))", "box-shadow": "inset 0 -2px 0 var(--ui-c-text)" },
      },
    },
    "editor-separator": {
      base: { "background-color": "var(--ui-border)" },
    },
    "editor-content": {
      base: { "--ui-editor-pad-y": "0.75rem", "--ui-editor-pad-x": "1rem" },
    },
    prose: {
      base: { "font-family": "var(--ui-font-sans)" },
      sizes: {
        sm: { "font-size": "0.875rem" },
        lg: { "font-size": "1.125rem" },
      },
    },
    /* daisyUI badge for the tag; the combobox follows the input's radius and height */
    tag: {
      base: {
        "--ui-tag-radius": "var(--radius-selector, 0.5rem)",
        "font-size": "0.75rem",
        padding: "0 0.5rem",
      },
      styles: {
        outline: { "background-color": "transparent" },
        soft: {},
      },
      sizes: {
        sm: { "font-size": "0.6875rem", padding: "0 0.375rem" },
        lg: { "font-size": "0.875rem", padding: "0 0.75rem" },
      },
      states: {
        disabled: { "pointer-events": "none" },
        active: {},
      },
    },
    combobox: {
      base: {
        "border-radius": "var(--radius-field, 0.5rem)",
        height: "auto",
        "min-height": "2.5rem",
        padding: "0.25rem 0.5rem",
      },
      sizes: {
        sm: { "font-size": "0.8125rem" },
        lg: { "font-size": "1rem" },
      },
      styles: { outline: {}, ghost: {}, soft: {} },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    "combobox-input": { base: { "font-size": "0.875rem" } },
    "combobox-trigger": {
      base: {
        "border-radius": "var(--radius-field, 0.25rem)",
        "&:hover": { "background-color": "var(--color-base-200, var(--ui-surface-muted))" },
      },
    },
    "combobox-clear": {
      base: {
        "border-radius": "var(--radius-field, 0.25rem)",
        "&:hover": { "background-color": "var(--color-base-200, var(--ui-surface-muted))" },
      },
    },
    "combobox-group": {},
    "combobox-heading": { base: { "font-size": "0.75rem", color: "color-mix(in oklab, var(--ui-surface-fg) 60%, var(--ui-surface))" } },
    "combobox-list": {
      base: {
        "--ui-combobox-border": "var(--color-base-300, oklch(90% 0 0))",
        "border-radius": "var(--radius-field, 0.5rem)",
        "background-color": "var(--color-base-100, oklch(100% 0 0))",
        "font-size": "0.875rem",
      },
    },
    "combobox-option": {
      base: { "border-radius": "var(--radius-field, 0.5rem)", "font-size": "0.875rem" },
      states: { disabled: { opacity: "0.5", cursor: "not-allowed", "pointer-events": "none" } },
    },
    "combobox-empty": { base: { "font-size": "0.875rem" } },
    kbd: {
      base: {
        "--ui-kbd-bg": "var(--color-base-200, oklch(98% 0 0))",
        "--ui-kbd-radius": "var(--radius-field, 0.25rem)",
      },
      sizes: {
        sm: { padding: "0.0625rem 0.25rem", "font-size": "0.75em" },
        lg: { padding: "0.1875rem 0.5rem", "font-size": "1em" },
      },
    },
    /* daisyUI loading-spinner: 1.5rem; xs 1rem; lg 2.5rem */
    spinner: {
      base: { "--ui-spinner-size": "1.5rem", "--ui-spinner-width": "2px" },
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
        sm: { "--ui-spinner-size": "1rem", "--ui-spinner-width": "2px" },
        lg: { "--ui-spinner-size": "2.5rem", "--ui-spinner-width": "3px" },
      },
    },
    tooltip: {
      base: {
        /* daisy tooltip-content: neutral fill, neutral-content text, rounded-field */
        "--ui-c": "var(--ui-neutral)",
        "--ui-on-c": "var(--ui-neutral-fg)",
        "--ui-tooltip-fs": "0.875rem",
        "--ui-tooltip-pad-y": "0.25rem",
        "--ui-tooltip-pad-x": "0.5rem",
        "border-radius": "var(--radius-field, 0.5rem)",
        "font-weight": "400",
      },
      styles: { outline: {}, soft: {} },
      sizes: {
        sm: { "--ui-tooltip-fs": "0.75rem", "--ui-tooltip-pad-y": "0.1875rem", "--ui-tooltip-pad-x": "0.375rem" },
        lg: { "--ui-tooltip-fs": "1rem", "--ui-tooltip-pad-y": "0.375rem", "--ui-tooltip-pad-x": "0.75rem" },
      },
      states: { active: {} },
    },
    progress: {
      base: {
        /* daisy progress: base-content bar on a faint base-content track */
        "--ui-c-text": "var(--color-base-content, oklch(21% 0.006 285))",
        /* upstream's track is 20% base-content; a fainter track plus a small
           share of base-content in the bar keeps the bar >= 3:1 on dark
           themes, where daisyUI's own primary is only ~2:1 against it */
        "--ui-progress-bar":
          "color-mix(in oklab, var(--ui-c-text) 85%, var(--color-base-content, oklch(21% 0.006 285)))",
        "--ui-progress-track":
          "color-mix(in oklab, var(--color-base-content, oklch(21% 0.006 285)) 10%, var(--color-base-100, oklch(100% 0 0)))",
        "border-radius": "var(--radius-box, 1rem)",
      },
      styles: { outline: {}, ghost: {} },
      sizes: {
        sm: { "--ui-progress-h": "0.375rem" },
        lg: { "--ui-progress-h": "0.625rem" },
      },
    },
    accordion: {
      base: {
        /* daisy collapse: base-300 border, rounded-box, semibold title */
        "--ui-accordion-border": "var(--color-base-300, oklch(90% 0 0))",
        "--ui-accordion-hover": "var(--color-base-200, oklch(98% 0 0))",
        "--ui-accordion-soft-bg": "var(--color-base-200, oklch(98% 0 0))",
        "--ui-accordion-pad-y": "1rem",
        "--ui-accordion-pad-x": "1.25rem",
        "border-radius": "var(--radius-box, 1rem)",
      },
      styles: {
        /* separate boxes get the rounded-box corner; the divided list does
           not, so its dividers stay straight */
        outline: { "& .ui-accordion-item": { "border-radius": "var(--radius-box, 1rem)" } },
        ghost: {},
        soft: {},
      },
      sizes: {
        sm: { "--ui-accordion-pad-y": "0.625rem", "--ui-accordion-pad-x": "1rem" },
        lg: { "--ui-accordion-pad-y": "1.25rem", "--ui-accordion-pad-x": "1.5rem" },
      },
    },
    /* daisyUI collapse: the item is the bordered box, panel content is padded */
    "accordion-item": {},
    "accordion-panel": { base: { "font-size": "0.875rem", color: "color-mix(in oklab, var(--ui-surface-fg) 70%, var(--ui-surface))" } },
    "accordion-trigger": { base: { "font-weight": "600" } },
    /* daisy collapse: base-300 border, rounded-box, semibold title, arrow */
    collapsible: {
      base: {
        "--ui-collapsible-border": "var(--color-base-300, oklch(90% 0 0))",
        "--ui-collapsible-hover": "var(--color-base-200, oklch(98% 0 0))",
        "--ui-collapsible-pad-x": "1.25rem",
        "--ui-collapsible-pad-y": "1rem",
        "border-radius": "var(--radius-box, 1rem)",
      },
      sizes: {
        sm: { "--ui-collapsible-pad-x": "1rem", "--ui-collapsible-pad-y": "0.625rem" },
        lg: { "--ui-collapsible-pad-x": "1.5rem", "--ui-collapsible-pad-y": "1.25rem" },
      },
    },
    "collapsible-trigger": { base: { "font-weight": "600" } },
    alert: {
      base: {
        "border-radius": "var(--radius-box, 1rem)",
        "background-color": "var(--ui-surface-muted)",
        color: "var(--ui-surface-fg)",
        "border-color": "var(--ui-border)",
        "font-size": "0.875rem",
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
      styles: { outline: {}, ghost: {}, soft: {} },
      sizes: { sm: {}, lg: {} },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    "modal-box": {
      base: {
        "border-radius": "var(--radius-box, 1rem)",
        "box-shadow": "0 25px 50px -12px rgb(0 0 0 / 0.25)",
      },
      sizes: {
        sm: { "--ui-modal-w": "20rem" },
        lg: { "--ui-modal-w": "40rem" },
      },
    },
    button: {
      base: {
        /* daisyUI btn: semibold, snappy press animation */
        "font-weight": "600",
        height: "calc(var(--size-field, 0.25rem) * 10)",
        padding: "0 1rem",
        transition:
          "background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, transform 0.1s ease",
        "&:hover": {
          "background-color": "color-mix(in oklab, var(--ui-c) 90%, black)",
          "border-color": "color-mix(in oklab, var(--ui-c) 90%, black)",
        },
        "&:active": {
          transform: "scale(0.97)",
        },
        "&:focus-visible": {
          outline: "2px solid var(--ui-c-text)",
          "outline-offset": "2px",
        },
      },
      intents: {
        primary: {
          "--ui-on-c": "white",
          "--ui-c-text": "color-mix(in oklab, var(--ui-primary) 65%, var(--ui-surface-fg))",
        },
        secondary: {
          "--ui-on-c": "oklch(0.2 0.02 354)",
          "--ui-c-text": "color-mix(in oklab, var(--ui-secondary) 65%, var(--ui-surface-fg))",
        },
        danger: {
          "--ui-c-text": "color-mix(in oklab, var(--ui-danger) 55%, var(--ui-surface-fg))",
        },
      },
      styles: {
        /* daisyUI btn-outline: colored border + text, hover fills and
           inverts to the intent's content color */
        outline: {
          "background-color": "transparent",
          color: "var(--ui-c-text)",
          "border-color": "var(--ui-c)",
          "&:hover": {
            "background-color": "var(--ui-c)",
            "border-color": "var(--ui-c)",
            color: "var(--ui-on-c)",
          },
        },
        /* daisyUI btn-ghost */
        ghost: {
          "background-color": "transparent",
          "border-color": "transparent",
          color: "var(--ui-c-text)",
          "&:hover": {
            "background-color": "color-mix(in oklab, var(--ui-c) 20%, transparent)",
            "border-color": "transparent",
          },
        },
        /* btn-soft (daisyUI 5.4+) */
        soft: {
          "background-color": "color-mix(in oklab, var(--ui-c) 12%, var(--ui-surface))",
          "border-color": "transparent",
          color: "var(--ui-c-text)",
          "&:hover": {
            "background-color": "var(--ui-c)",
            "border-color": "var(--ui-c)",
            color: "var(--ui-on-c)",
          },
        },
      },
      sizes: {
        sm: {
          height: "calc(var(--size-field, 0.25rem) * 8)",
          padding: "0 0.75rem",
          "font-size": "0.75rem",
        },
        lg: {
          height: "calc(var(--size-field, 0.25rem) * 12)",
          padding: "0 1.5rem",
          "font-size": "1.125rem",
        },
      },
      states: {
        /* btn-disabled: dims and drops pointer input */
        disabled: { opacity: "0.4", "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        /* btn-active is the same fill pressed — the default inset shadow
           reads as the pressed state */
        active: {},
      },
    },

    "button-group": {
      base: {
        "--ui-button-group-radius": "var(--radius-field, 0.25rem)",
        "--ui-button-group-separator": "color-mix(in oklab, currentColor 50%, transparent)",
      },
    },


    /* daisyUI join: inputs, selects and buttons share the field height and
       radius. A static addon uses the input surface because daisyUI has no
       separate input-group-text part. */
    "input-group": {
      base: {
        "--ui-input-group-radius": "var(--radius-field, 0.25rem)",
      },
      sizes: {
        sm: {
          "--ui-input-group-fs": "0.75rem",
          "--ui-input-addon-px": "0.625rem",
          "& > :is(.ui-input, .ui-select)": {
            height: "calc(var(--size-field, 0.25rem) * 8)",
            padding: "0 0.625rem",
            "font-size": "0.75rem",
          },
          "& > .ui-select": { "padding-right": "2rem", "padding-inline-end": "2rem" },
          "& > .ui-button": {
            height: "calc(var(--size-field, 0.25rem) * 8)",
            padding: "0 0.75rem",
            "font-size": "0.75rem",
          },
        },
        lg: {
          "--ui-input-group-fs": "1.125rem",
          "--ui-input-addon-px": "1rem",
          "& > :is(.ui-input, .ui-select)": {
            height: "calc(var(--size-field, 0.25rem) * 12)",
            padding: "0 1rem",
            "font-size": "1.125rem",
          },
          "& > .ui-select": { "padding-right": "2.5rem", "padding-inline-end": "2.5rem" },
          "& > .ui-button": {
            height: "calc(var(--size-field, 0.25rem) * 12)",
            padding: "0 1.5rem",
            "font-size": "1.125rem",
          },
        },
      },
    },

    "input-addon": {
      base: {
        "--ui-input-addon-bg": "var(--ui-surface)",
        "--ui-input-addon-fg": "var(--ui-surface-fg)",
        "--ui-input-addon-border":
          "color-mix(in oklab, var(--ui-border) 55%, var(--ui-surface-fg))",
        "border-width": "var(--border, 1px)",
      },
    },
    /* daisyUI: rounded box, field-radius controls and the menu's active row */
    /* daisyUI's solid intent contents are near-white on mid-light fills (the
       secondary fill is about 2.6:1 in both modes); a near-black text clears 4.5:1 on them */
    calendar: {
      intents: {
        /* dark primary-content is just under 4.5:1 on the primary fill */
        primary: { "--ui-on-c": "var(--ui-brand-fg, #fff)" },
        secondary: { "--ui-on-c": "#111827" },
        success: { "--ui-on-c": "#111827" },
        danger: { "--ui-on-c": "#111827" },
      },
      base: {
        "--ui-calendar-radius": "var(--radius-field, 0.5rem)",
        "border-radius": "var(--radius-box, 1rem)",
        "--ui-calendar-outside-fg": "color-mix(in oklab, var(--color-base-content, #1f2937) 62%, var(--color-base-100, #ffffff))",
      },
      sizes: {
        sm: { "--ui-calendar-cell": "1.75rem" },
        lg: { "--ui-calendar-cell": "2.5rem" },
      },
    },
    rating: {
      base: { "--ui-rating-empty": "color-mix(in oklab, var(--color-base-content, #1f2937) 25%, transparent)" },
      sizes: {
        sm: { "--ui-rating-size": "1rem" },
        lg: { "--ui-rating-size": "1.75rem" },
      },
      states: { disabled: { opacity: "0.4" } },
    },
    tree: {
      base: { "--ui-tree-line": "var(--color-base-300, #d1d5db)" },
      sizes: {
        sm: { "--ui-tree-item-py": "0.25rem" },
        lg: { "--ui-tree-item-py": "0.5rem" },
      },
    },
    "tree-item": {
      base: { "border-radius": "var(--radius-field, 0.25rem)" },
      states: {
        disabled: { "pointer-events": "none" },
        active: { "background-color": "var(--color-base-200, #e5e7eb)", color: "var(--color-base-content, #1f2937)" },
      },
    },
    timeline: {
      base: {
        "--ui-timeline-line": "var(--color-base-300, #d1d5db)",
        "--ui-timeline-muted": "color-mix(in oklab, var(--color-base-content, #1f2937) 60%, var(--color-base-100, #ffffff))",
      },
      sizes: {
        sm: { "--ui-timeline-marker-size": "0.5rem" },
        lg: { "--ui-timeline-marker-size": "1rem" },
      },
    },
    dropzone: {
      base: {
        "--ui-dropzone-radius": "var(--radius-box, 1rem)",
        "--ui-dropzone-border": "color-mix(in oklab, var(--color-base-content, #1f2937) 45%, transparent)",
        "--ui-dropzone-drag-bg": "var(--color-base-200, #e5e7eb)",
      },
      styles: {
        soft: { "--ui-dropzone-bg": "var(--color-base-200, #e5e7eb)" },
        ghost: { "border-width": "1px" },
      },
      sizes: {
        sm: { "--ui-dropzone-pad": "1rem", "--ui-dropzone-min-h": "6rem" },
        lg: { "--ui-dropzone-pad": "2.5rem", "--ui-dropzone-min-h": "13rem" },
      },
      states: {
        disabled: { opacity: "0.4" },
        active: { "background-color": "var(--color-base-200, #e5e7eb)" },
      },
    },
    "calendar-header": {
      base: {
        gap: "0.5rem",
      },
    },
    "calendar-title": {
      base: {
        "font-size": "0.875rem",
        "font-weight": "700",
      },
    },
    "calendar-nav": {
      base: {
        "border-radius": "var(--radius-field, 0.5rem)",
        "border-color": "transparent",
      },
    },
    "calendar-grid": {
      base: {
        "& th": {
          "font-weight": "700",
        },
      },
    },
    "calendar-day": {
      base: {
        "border-radius": "var(--radius-field, 0.5rem)",
      },
    },
    "rating-star": {
      base: {
        padding: "0 0.0625em",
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
        "font-weight": "600",
      },
    },
    "timeline-title": {
      base: {
        "font-weight": "700",
      },
    },
    "timeline-body": {
      base: {
        "font-size": "0.875em",
      },
    },
    "dropzone-icon": {
      base: {
        color: "var(--color-primary, currentColor)",
      },
    },
    "dropzone-title": {
      base: {
        "font-weight": "700",
      },
    },
    "dropzone-hint": {
      base: {
        "font-size": "0.75rem",
      },
    },
    "dropzone-input": {
      base: {
        "border-radius": "var(--radius-box, 1rem)",
      },
    },
    "dropzone-file": {
      base: {
        "border-radius": "var(--radius-field, 0.5rem)",
        "background-color": "var(--color-base-100, #ffffff)",
      },
    },
    resizable: {
      base: {
        gap: "var(--gap, 0.5rem)",
        "--ui-resizable-radius": "var(--radius-box, 0.5rem)",
      },
      styles: {
        outline: {
          "& > .ui-resizable-panel": { "border-color": "var(--color-base-300, var(--ui-border))" },
        },
      },
      sizes: {
        sm: { "--ui-resizable-hit": "1.5rem" },
        lg: { "--ui-resizable-hit": "2rem" },
      },
    },
    "resizable-panel": {
      base: {
        "background-color": "var(--ui-resizable-panel-bg, var(--color-base-100, var(--ui-surface)))",
        color: "var(--color-base-content, var(--ui-surface-fg))",
      },
    },
    "resizable-handle": {
      base: {
        "--ui-resizable-line-color": "var(--color-base-content, var(--ui-surface-fg))",
        "--ui-resizable-grip": "color-mix(in oklab, var(--color-base-content, var(--ui-surface-fg)) 70%, var(--color-base-100, var(--ui-surface)))",
        "--ui-resizable-active-color": "var(--color-primary, var(--ui-ring))",
        "--ui-resizable-drag-bg": "var(--color-primary, var(--ui-surface-muted))",
      },
    },
    /* daisyUI wrappers and primitives that read right on the shared
       structure once the tokens are mapped */
    "tooltip-anchor": {},
    "toast-region": { base: { "--ui-toast-gap": "0.5rem" } },
    dropdown: {},
    "collapsible-panel": { base: { "font-size": "0.875rem" } },
    "timeline-marker": {},
    /* daisyUI divider: a base-content hairline at low opacity */
    separator: { base: { "background-color": "color-mix(in oklab, var(--color-base-content, var(--ui-surface-fg)) 10%, transparent)" } },
    /* daisyUI breadcrumbs: text-sm, slash separators from the shared base */
    breadcrumb: {
      base: { "--ui-breadcrumb-fs": "0.875rem" },
      sizes: {
        sm: { "--ui-breadcrumb-fs": "0.75rem" },
        lg: { "--ui-breadcrumb-fs": "1rem" },
      },
    },
    /* daisyUI pagination is a join of square btns: flush, shared borders */
    pagination: {
      base: { gap: "0", "--ui-pagination-size": "2.5rem" },
      sizes: {
        sm: { "--ui-pagination-size": "2rem", "--ui-pagination-fs": "0.75rem" },
        lg: { "--ui-pagination-size": "3rem", "--ui-pagination-fs": "1.125rem" },
      },
    },
    "pagination-item": {
      base: {
        "border-radius": "0",
        "border-color": "var(--color-base-300, oklch(95% 0 0))",
        "margin-inline-start": "-1px",
        "&:first-child": { "margin-inline-start": "0", "border-start-start-radius": "var(--radius-field, 0.25rem)", "border-end-start-radius": "var(--radius-field, 0.25rem)" },
        "&:last-child": { "border-start-end-radius": "var(--radius-field, 0.25rem)", "border-end-end-radius": "var(--radius-field, 0.25rem)" },
        "&:hover": { "background-color": "var(--color-base-200, var(--ui-surface-muted))" },
      },
      states: {
        disabled: { "pointer-events": "none" },
        active: {},
      },
    },
    /* daisyUI range: base-content thumb on a 10% base-content track */
    slider: {
      base: {
        "--ui-slider-thumb": "1.5rem",
        "--ui-slider-track": "0.5rem",
        "--ui-slider-track-bg":
          "color-mix(in oklab, var(--color-base-content, var(--ui-surface-fg)) 10%, var(--color-base-100, oklch(100% 0 0)))",
        "&:focus-visible": { outline: "2px solid var(--ui-c-text)", "outline-offset": "2px" },
      },
      sizes: {
        sm: { "--ui-slider-thumb": "1.25rem", "--ui-slider-track": "0.375rem" },
        lg: { "--ui-slider-thumb": "1.875rem", "--ui-slider-track": "0.625rem" },
      },
      states: { disabled: { "pointer-events": "none" } },
    },
    /* daisyUI modal: neutral backdrop; the box takes radius-box */
    modal: {
      base: { "--ui-overlay": "color-mix(in oklab, var(--color-neutral, oklch(14% 0.005 285)) 40%, transparent)" },
      styles: { ghost: {}, soft: {} },
      sizes: { sm: {}, lg: {} },
      states: { active: {} },
    },
    /* daisyUI tabs: a content-coloured underline marks the active tab */
    tabs: {
      base: {
        "--ui-tab-active-line": "var(--ui-c-text)",
        "--ui-tab-active-fg": "var(--ui-c-text)",
        gap: "0.5rem",
      },
      styles: {
        outline: {},
        ghost: { "border-bottom": "0" },
        soft: { "background-color": "var(--color-base-200, var(--ui-surface-muted))" },
      },
      sizes: {
        sm: { "font-size": "0.8125rem" },
        lg: { "font-size": "1.0625rem" },
      },
    },
    tab: {
      base: { "font-weight": "500" },
      sizes: {
        sm: { "font-size": "0.8125rem" },
        lg: { "font-size": "1.0625rem" },
      },
      states: {
        disabled: { "pointer-events": "none" },
        loading: { "pointer-events": "none" },
        active: {},
      },
    },
    /* daisyUI join-item listbox: columns share the field look */
    "time-picker": {
      sizes: {
        sm: { "font-size": "0.8125rem" },
        lg: { "font-size": "1.0625rem" },
      },
    },
    "time-picker-column": {},
    "time-picker-option": {
      states: {
        disabled: { "pointer-events": "none" },
        active: {},
      },
    },
    "calendar-select": {},
    "calendar-footer": { base: { "border-block-start-color": "var(--color-base-300, var(--ui-border))" } },
    "tag-remove": { base: { opacity: "0.7", "border-radius": "2px" } },
    "input-otp": {
      /* set on the root so ui-sm / ui-lg can re-point it for the cells */
      base: { "--ui-otp-slot": "2.75rem" },
      sizes: {
        sm: { "--ui-otp-slot": "2rem", "font-size": "0.875rem" },
        lg: { "--ui-otp-slot": "3rem", "font-size": "1.125rem" },
      },
      states: { disabled: { "pointer-events": "none" } },
    },
    "input-otp-slot": {
      base: {
        "border-radius": "var(--radius-field, 0.5rem)",
        "border-color": "var(--ui-field-c, var(--color-base-content, var(--ui-border)))",
        "background-color": "var(--color-base-100, var(--ui-surface))",
        color: "var(--color-base-content, var(--ui-surface-fg))",
        "&:focus-visible": {
          outline: "2px solid var(--ui-c-text)",
          "outline-offset": "2px",
          "box-shadow": "none",
        },
      },
    },
    "input-otp-separator": { base: { color: "color-mix(in oklab, var(--color-base-content, var(--ui-surface-fg)) 50%, transparent)" } },
    sidebar: {
      base: {
        "--ui-sidebar-bg": "var(--color-base-100, var(--ui-surface))",
        "--ui-sidebar-border": "var(--color-base-300, var(--ui-border))",
        color: "var(--color-base-content, var(--ui-surface-fg))",
      },
      styles: {
        ghost: { "--ui-sidebar-bg": "transparent", "--ui-sidebar-border": "transparent" },
        soft: { "--ui-sidebar-bg": "var(--color-base-200, var(--ui-surface-muted))" },
      },
      sizes: {
        sm: { "--ui-sidebar-w": "13.5rem", "--ui-sidebar-pad": "0.5rem", "font-size": "0.875rem" },
        lg: { "--ui-sidebar-w": "19rem", "--ui-sidebar-pad": "1rem", "font-size": "1.125rem" },
      },
    },
    "sidebar-inset": { base: { "background-color": "var(--color-base-100, var(--ui-surface))", color: "var(--color-base-content, var(--ui-surface-fg))" } },
    "sidebar-header": { base: {} },
    "sidebar-footer": { base: { "border-block-start-color": "var(--color-base-300, var(--ui-border))" } },
    "sidebar-group": { base: {} },
    "sidebar-label": { base: { color: "color-mix(in oklab, var(--color-base-content, var(--ui-surface-fg)) 68%, transparent)" } },
    /* Headless consumers: the surface parts carry the same skin vars as
       their anchored siblings; the library owns position and visibility. */
    "tooltip-surface": {
      base: {
        "--ui-c": "var(--ui-neutral)",
        "--ui-on-c": "var(--ui-neutral-fg)",
        "--ui-tooltip-fs": "0.875rem",
        "--ui-tooltip-pad-y": "0.25rem",
        "--ui-tooltip-pad-x": "0.5rem",
        "border-radius": "var(--radius-field, 0.5rem)",
        "font-weight": "400",
      },
      styles: { outline: {}, soft: {} },
      sizes: {
        sm: { "--ui-tooltip-fs": "0.75rem", "--ui-tooltip-pad-y": "0.1875rem", "--ui-tooltip-pad-x": "0.375rem" },
        lg: { "--ui-tooltip-fs": "1rem", "--ui-tooltip-pad-y": "0.375rem", "--ui-tooltip-pad-x": "0.75rem" },
      },
    },
    "popover-surface": {
      base: { "--ui-popover-w": "14rem", "--ui-popover-pad": "1rem" },
      sizes: {
        sm: { "--ui-popover-w": "10rem", "--ui-popover-pad": "0.75rem" },
        lg: { "--ui-popover-w": "20rem", "--ui-popover-pad": "1.25rem" },
      },
    },
    progressbar: {
      base: {
        "--ui-c-text": "var(--color-base-content, oklch(21% 0.006 285))",
        "--ui-progress-bar":
          "color-mix(in oklab, var(--ui-c-text) 85%, var(--color-base-content, oklch(21% 0.006 285)))",
        "--ui-progress-track":
          "color-mix(in oklab, var(--color-base-content, oklch(21% 0.006 285)) 10%, var(--color-base-100, oklch(100% 0 0)))",
        "border-radius": "var(--radius-box, 1rem)",
      },
      styles: { outline: {}, ghost: {} },
      sizes: {
        sm: { "--ui-progress-h": "0.375rem" },
        lg: { "--ui-progress-h": "0.625rem" },
      },
    },
    "progressbar-indicator": {},
    "navigation-menu": { sizes: { sm: {}, lg: {} } },
    "navigation-list": {},
    "navigation-item": {},
    "navigation-trigger": {
      base: { "--ui-navigation-hover": "var(--color-base-200, oklch(98% 0 0))", "border-radius": "var(--radius-field, 0.25rem)" },
      states: { disabled: {}, active: {} },
    },
    "navigation-link": {
      base: { "--ui-navigation-hover": "var(--color-base-200, oklch(98% 0 0))", "border-radius": "var(--radius-field, 0.25rem)" },
      states: { disabled: {}, active: {} },
    },
    "navigation-content": {
      base: { "border-color": "var(--color-base-300, var(--ui-border))", "border-radius": "var(--radius-box, 1rem)" },
    },
    "navigation-viewport": {},
    "navigation-indicator": { base: { "border-color": "var(--color-base-300, var(--ui-border))" } },
  },
});
