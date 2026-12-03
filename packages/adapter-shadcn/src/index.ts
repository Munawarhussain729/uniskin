import { defineAdapter } from "uniskin/adapter";

/* shadcn text fields: h-9, shadow-xs, 3px ring at 50% on focus */
const field = {
  padding: "0.25rem 0.75rem",
  "font-size": "0.875rem",
  "border-color": "var(--ui-field-c, hsl(var(--input)))",
  "border-radius": "calc(var(--radius) - 2px)",
  "background-color": "transparent",
  "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
  "&:hover": { "border-color": "var(--ui-field-c, hsl(var(--input)))" },
  "&:focus-visible": {
    "border-color": "var(--ui-field-c, hsl(var(--ring)))",
    "box-shadow": "0 0 0 3px hsl(var(--ring) / 0.5)",
  },
};
const fieldHeights = {
  base: { height: "2.25rem" },
  sizes: {
    sm: { height: "2rem", "font-size": "0.8125rem" },
    lg: { height: "2.5rem", "font-size": "0.9375rem" },
  },
};

/* shadcn alert: card-like by default; intents keep their own border color
   unless a style sets its own (guarded so emission order never decides) */
const alertIntent = { "&:not(.ui-soft):not(.ui-ghost)": { "border-color": "var(--ui-c)" } };

/* Map Uniskin tokens onto the shadcn variables. These are var() aliases, so they
   are repeated inside the dark scope to re-resolve against the dark palette. */
const uiMap = {
  "--ui-primary": "hsl(var(--primary))",
  "--ui-primary-fg": "hsl(var(--primary-foreground))",
  "--ui-secondary": "hsl(var(--secondary))",
  "--ui-secondary-fg": "hsl(var(--secondary-foreground))",
  "--ui-danger": "hsl(var(--destructive))",
  "--ui-danger-fg": "hsl(var(--destructive-foreground))",
  /* shadcn has no success/warning tokens — those stay on Uniskin's
     defaults (documented fallback behaviour) */
  "--ui-neutral": "hsl(var(--primary))",
  "--ui-neutral-fg": "hsl(var(--primary-foreground))",
  "--ui-neutral-soft": "hsl(var(--accent))",
  "--ui-neutral-soft-fg": "hsl(var(--accent-foreground))",
  "--ui-surface": "hsl(var(--card))",
  "--ui-surface-fg": "hsl(var(--card-foreground))",
  "--ui-surface-muted": "hsl(var(--muted))",
  "--ui-border": "hsl(var(--border))",
  "--ui-ring": "hsl(var(--ring))",
  "--ui-radius": "var(--radius)",
  /* shadcn's secondary is already a soft tint: use it (and its foreground)
     as the soft look so ui-secondary ui-soft stays above WCAG AA */
  "--ui-secondary-soft": "hsl(var(--secondary))",
  "--ui-secondary-soft-fg": "hsl(var(--secondary-foreground))",
  /* shadcn's destructive is ~3.6:1 as text on white: error messages and
     invalid borders use a deeper red (>= 4.5:1; dark mode pins a lighter one) */
  "--ui-danger-text": "hsl(0 72% 42%)",
};

/**
 * shadcn/ui visual style for Uniskin — pure CSS, no React, no Radix.
 *
 * Emits shadcn's own CSS variables (`--primary`, `--radius`, `--ring`…)
 * on :root in their classic HSL-channel form, then maps Uniskin's tokens
 * onto them. Users can re-theme by overriding the shadcn variables they
 * already know.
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
  name: "shadcn",
  darkTokens: {
    /* shadcn/ui canonical dark theme (HSL channels) */
    "--background": "222.2 84% 4.9%",
    "--foreground": "210 40% 98%",
    "--card": "222.2 84% 4.9%",
    "--card-foreground": "210 40% 98%",
    "--primary": "210 40% 98%",
    "--primary-foreground": "222.2 47.4% 11.2%",
    "--secondary": "217.2 32.6% 17.5%",
    "--secondary-foreground": "210 40% 98%",
    "--muted": "217.2 32.6% 17.5%",
    "--muted-foreground": "215 20.2% 65.1%",
    "--accent": "217.2 32.6% 17.5%",
    "--accent-foreground": "210 40% 98%",
    "--destructive": "0 62.8% 30.6%",
    "--destructive-foreground": "210 40% 98%",
    "--border": "217.2 32.6% 17.5%",
    "--input": "217.2 32.6% 17.5%",
    "--ring": "212.7 26.8% 83.9%",
    /* success/warning aren't shadcn tokens — dark values of Uniskin's defaults */
    "--ui-success": "oklch(0.72 0.15 163)",
    "--ui-success-fg": "oklch(0.15 0.03 163)",
    "--ui-warning": "oklch(0.82 0.15 85)",
    "--ui-warning-fg": "oklch(0.2 0.04 90)",
    /* shadcn's dark destructive is deliberately deep (30% lightness) — too dark
       to read as soft text, so pin a lighter red pair for ui-danger ui-soft */
    "--ui-danger-soft": "color-mix(in oklab, hsl(0 72% 51%) 22%, hsl(var(--card)))",
    "--ui-danger-soft-fg": "hsl(0 90% 78%)",
    ...uiMap,
    /* shadcn dark destructive (30.6% lightness) is only ~1.8:1 against the page as a
       border or indicator: lift ui-danger to >= 3.4:1 on any surface (the light label stays >= 6:1) */
    "--ui-danger": "hsl(0 62.8% 48%)",
    "--ui-danger-text": "hsl(0 90% 72%)",
  },
  tokens: {
    /* shadcn/ui canonical variables (light theme, HSL channels) */
    "--background": "0 0% 100%",
    "--foreground": "222.2 84% 4.9%",
    "--card": "0 0% 100%",
    "--card-foreground": "222.2 84% 4.9%",
    "--primary": "222.2 47.4% 11.2%",
    "--primary-foreground": "210 40% 98%",
    "--secondary": "210 40% 96.1%",
    "--secondary-foreground": "222.2 47.4% 11.2%",
    "--muted": "210 40% 96.1%",
    "--muted-foreground": "215.4 16.3% 46.9%",
    "--accent": "210 40% 96.1%",
    "--accent-foreground": "222.2 47.4% 11.2%",
    "--destructive": "0 84.2% 60.2%",
    "--destructive-foreground": "210 40% 98%",
    "--border": "214.3 31.8% 91.4%",
    "--input": "214.3 31.8% 91.4%",
    "--ring": "222.2 84% 4.9%",
    "--radius": "0.5rem",

    ...uiMap,
  },
  components: {
    /* shadcn prose/link-button convention: underline offset 4px, small radius,
       the same ring treatment as a button. */
    link: {
      base: {
        "--ui-link-underline-offset": "4px",
        "border-radius": "calc(var(--radius) - 4px)",
        "&:focus-visible": {
          outline: "none",
          "box-shadow": "0 0 0 1px hsl(var(--background)), 0 0 0 4px hsl(var(--ring) / 0.5)",
        },
      },
      intents: {
        /* shadcn secondary is a pale fill, not a readable text colour */
        secondary: { "--ui-c-text": "hsl(var(--secondary-foreground))" },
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
        ...field,
        ...fieldHeights.base,
        "--ui-file-button-radius": "calc(var(--radius) - 4px)",
        "--ui-file-button-pad-x": "0.625rem",
        "--ui-file-button-pad-y": "0.25rem",
        "&::file-selector-button": {
          "font-weight": "500",
          "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        },
      },
      intents: {
        /* shadcn's light destructive fill is about 3.6:1 with white; the file
           selector uses the adapter's deeper danger-text red in both modes. */
        danger: { "--ui-file-button-bg": "hsl(0 72% 42%)" },
      },
      sizes: {
        sm: { ...fieldHeights.sizes.sm, padding: "0.25rem 0.625rem", "--ui-file-button-pad-x": "0.5rem" },
        lg: { ...fieldHeights.sizes.lg, padding: "0.25rem 0.875rem", "--ui-file-button-pad-x": "0.75rem" },
      },
    },
    input: {
      base: { ...field, ...fieldHeights.base },
      sizes: fieldHeights.sizes,
    },
    textarea: { base: { ...field, "min-height": "4rem" } },
    select: {
      base: { ...field, ...fieldHeights.base },
      sizes: fieldHeights.sizes,
    },
    checkbox: {
      base: {
        "--ui-check-size": "1rem",
        "border-radius": "4px",
        "border-color": "hsl(var(--primary))",
        "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "&:focus-visible": {
          outline: "none",
          "box-shadow": "0 0 0 3px hsl(var(--ring) / 0.5)",
        },
      },
    },
    radio: {
      base: {
        "--ui-radio-size": "1rem",
        "--ui-radio-dot-size": "0.5em",
        "--ui-radio-dot": "var(--ui-c-text)",
        "border-color": "hsl(var(--primary))",
        /* shadcn: ring stays transparent, a primary dot marks the choice */
        '&:checked, &[aria-checked="true"]': { "background-color": "transparent" },
        "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "&:focus-visible": {
          outline: "none",
          "box-shadow": "0 0 0 3px hsl(var(--ring) / 0.5)",
        },
      },
    },
    switch: {
      base: {
        "--ui-switch-size": "1.25rem",
        "--ui-switch-pad": "2px",
        /* shadcn Switch: primary when on. The off track is deliberately
           stronger than upstream's very light --input so it keeps 3:1. */
        "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "&::after": { "box-shadow": "0 1px 3px 0 rgb(0 0 0 / 0.25)" },
        "&:focus-visible": {
          outline: "none",
          "box-shadow": "0 0 0 3px hsl(var(--ring) / 0.5)",
        },
      },
      states: {
        /* the default active halo would otherwise out-rank the focus ring */
        active: {
          "&:focus-visible": { "box-shadow": "0 0 0 3px hsl(var(--ring) / 0.5)" },
        },
      },
    },
    field: { base: { "--ui-field-gap": "0.5rem" } },
    "field-hint": { base: { "--ui-field-hint": "hsl(var(--muted-foreground))" } },
    card: {
      base: {
        "border-radius": "calc(var(--radius) + 4px)",
        "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      },
    },
    "card-header": { base: { padding: "1.5rem", "border-bottom": "0" } },
    "card-body": { base: { padding: "0 1.5rem 1.5rem" } },
    "card-footer": {
      base: {
        padding: "0 1.5rem 1.5rem",
        "border-top": "0",
        "background-color": "transparent",
      },
    },
    badge: {
      base: {
        "border-radius": "calc(var(--radius) - 2px)",
        padding: "0.125rem 0.5rem",
        "font-size": "0.75rem",
      },
      styles: {
        outline: {
          color: "hsl(var(--foreground))",
          "border-color": "hsl(var(--border))",
        },
        /* shadcn's secondary is near-white — keep ghost text readable */
        ghost: { color: "hsl(var(--foreground))" },
      },
    },
    table: {
      base: {
        /* shadcn Table: h-10 th, p-2 td, muted-foreground header,
           hover:bg-muted/50, selected row = --muted */
        "--ui-table-head-fg": "hsl(var(--muted-foreground))",
        "--ui-table-head-bg": "transparent",
        "--ui-table-row-hover": "hsl(var(--muted) / 0.5)",
        "--ui-table-pad-x": "0.5rem",
        "--ui-table-border": "hsl(var(--border))",
        "& thead th": { "font-weight": "500" },
        "& tbody tr.ui-active, & tbody tr[aria-selected='true']": {
          "background-color": "hsl(var(--muted))",
          color: "var(--ui-surface-fg)",
        },
      },
    },
    "table-wrap": { base: { border: "0", "border-radius": "0" } },
    toast: {
      base: {
        /* shadcn Toast: bordered card, shadow-lg, destructive variant */
        "--ui-c": "hsl(var(--background))",
        "--ui-on-c": "hsl(var(--foreground))",
        "--ui-toast-edge": "hsl(var(--border))",
        "--ui-toast-shadow": "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
        "border-radius": "calc(var(--ui-radius) - 2px)",
        "font-size": "0.875rem",
      },
    },
    /* shadcn DropdownMenuContent: min-w-[8rem] rounded-md border bg-background p-1
       shadow-md; DropdownMenuItem: rounded-sm px-2 py-1.5 text-sm, accent hover */
    menu: {
      base: {
        "--ui-menu-fs": "0.875rem",
        "--ui-menu-w": "8rem",
        "--ui-menu-shadow": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
        "background-color": "hsl(var(--background))",
        color: "hsl(var(--foreground))",
        "border-color": "hsl(var(--border))",
        "border-radius": "calc(var(--ui-radius) - 2px)",
      },
    },
    "menu-item": {
      base: {
        "--ui-menu-item-py": "0.375rem",
        "--ui-menu-item-px": "0.5rem",
        "--ui-menu-item-hover-bg": "hsl(var(--accent))",
        "--ui-menu-item-hover-fg": "hsl(var(--accent-foreground))",
        "border-radius": "calc(var(--ui-radius) - 4px)",
      },
    },
    /* shadcn Item/ItemGroup rows: rounded row treatment, accent hover and
       compact density inside a bordered card-like group. */
    list: {
      base: {
        "--ui-list-bg": "hsl(var(--card))",
        "--ui-list-border": "hsl(var(--border))",
        "--ui-list-separator": "hsl(var(--border))",
        "--ui-list-radius": "calc(var(--radius) + 2px)",
        "--ui-list-item-py": "0.5rem",
        "--ui-list-item-px": "0.75rem",
        "--ui-list-item-fs": "0.875rem",
      },
      styles: {
        ghost: { "border-color": "transparent" },
        soft: { "--ui-list-bg": "hsl(var(--muted))" },
      },
      sizes: {
        sm: { "--ui-list-item-fs": "0.8125rem", "--ui-list-item-py": "0.375rem", "--ui-list-item-px": "0.625rem" },
        lg: { "--ui-list-item-fs": "1rem", "--ui-list-item-py": "0.75rem", "--ui-list-item-px": "1rem" },
      },
    },
    "list-item": {
      base: {
        "--ui-list-item-hover-bg": "color-mix(in oklab, hsl(var(--accent)) 90%, hsl(var(--accent-foreground)))",
        "--ui-list-item-hover-fg": "hsl(var(--accent-foreground))",
        "--ui-list-item-active-bg": "hsl(var(--accent))",
        "--ui-list-item-active-fg": "hsl(var(--accent-foreground))",
        "border-radius": "calc(var(--radius) - 4px)",
      },
      intents: {
        secondary: { "--ui-c-text": "hsl(var(--secondary-foreground))" },
      },
      states: {
        disabled: { opacity: "0.5" },
        active: { "font-weight": "500" },
      },
    },

    /* shadcn dashboard typography: muted small label, bold value, xs hint */
    stat: {
      base: {
        "--ui-stat-label-color": "hsl(var(--muted-foreground))",
        "--ui-stat-value-color": "hsl(var(--card-foreground))",
        "--ui-stat-value-size": "1.5rem",
        "--ui-stat-hint-color": "hsl(var(--muted-foreground))",
      },
      sizes: {
        sm: { "--ui-stat-value-size": "1.25rem" },
        lg: { "--ui-stat-value-size": "1.875rem" },
      },
    },
    "stat-label": { base: { "font-size": "0.875rem", "font-weight": "500" } },
    "stat-value": { base: { "font-weight": "700", "letter-spacing": "-0.025em" } },
    "stat-hint": { base: { "font-size": "0.75rem" } },
    /* shadcn Empty: centred text-balance layout, muted description */
    empty: {
      base: {
        "--ui-empty-pad": "3rem 1.5rem",
        "--ui-empty-gap": "0.75rem",
        "--ui-empty-max-w": "28rem",
        "--ui-empty-title-size": "1.125rem",
        "--ui-empty-description-color": "hsl(var(--muted-foreground))",
      },
      sizes: {
        sm: { "--ui-empty-pad": "1.5rem 1rem", "--ui-empty-title-size": "1rem" },
        lg: { "--ui-empty-pad": "4rem 1.5rem", "--ui-empty-title-size": "1.25rem" },
      },
    },
    "empty-title": { base: { "font-weight": "600" } },
    "empty-description": { base: { "font-size": "0.875rem" } },
    "empty-actions": { base: { gap: "0.75rem" } },

    /* shadcn onboarding/checkout steps: compact connected circles, muted upcoming labels */
    steps: {
      base: {
        "--ui-step-label-color": "hsl(var(--muted-foreground))",
        "--ui-step-line": "color-mix(in oklab, hsl(var(--foreground)) 50%, hsl(var(--background)))",
        "--ui-step-marker-border": "hsl(var(--border))",
      },
      intents: {
        /* Light destructive red is only about 3.6:1 with its white foreground;
           deepen filled step markers while retaining the destructive hue. */
        danger: {
          "--ui-step-current-bg": "color-mix(in oklab, var(--ui-c) 72%, black)",
          "--ui-step-completed-bg": "color-mix(in oklab, var(--ui-c) 72%, black)",
        },
      },
      sizes: {
        sm: { "--ui-step-marker-size": "1.5rem", "font-size": "0.875rem" },
        lg: { "--ui-step-marker-size": "2.5rem", "font-size": "1rem" },
      },
    },
    step: { base: { gap: "0.375rem" } },

    /* shadcn site header / NavigationMenu treatment: bordered bar, centred
       container, muted links, accent hover and a non-colour current mark. */
    navbar: {
      base: {
        "--ui-navbar-bg": "hsl(var(--background))",
        "--ui-navbar-border": "hsl(var(--border))",
        "--ui-navbar-max-w": "80rem",
        "--ui-navbar-link-hover-bg": "hsl(var(--accent))",
        "--ui-navbar-link-radius": "calc(var(--ui-radius) - 2px)",
      },
      styles: {
        ghost: { "--ui-navbar-bg": "transparent", "--ui-navbar-border": "transparent" },
        soft: { "--ui-navbar-bg": "hsl(var(--muted))" },
      },
      sizes: {
        sm: { "--ui-navbar-h": "2.75rem", "--ui-navbar-link-py": "0.25rem", "--ui-navbar-link-px": "0.625rem", "font-size": "0.8125rem" },
        lg: { "--ui-navbar-h": "4rem", "--ui-navbar-link-py": "0.625rem", "--ui-navbar-link-px": "0.875rem", "font-size": "0.9375rem" },
      },
    },
    "navbar-inner": { base: { "column-gap": "1rem" } },
    "navbar-brand": { base: { "font-weight": "600", "letter-spacing": "-0.025em" } },
    "navbar-nav": { base: { gap: "0.25rem" } },
    "navbar-link": {
      base: {
        /* muted-foreground is 4.34:1 on shadcn's muted soft fill; mixing it
           slightly toward foreground preserves the muted hierarchy at AA */
        color: "color-mix(in oklab, hsl(var(--muted-foreground)) 88%, hsl(var(--foreground)))",
        "font-size": "0.875rem",
        "&:hover": { color: "hsl(var(--foreground))" },
      },
      states: { disabled: { opacity: "0.5" }, active: { "font-weight": "600" } },
    },
    "navbar-actions": { base: { gap: "0.5rem" } },

    /* shadcn Avatar fallback: muted fill; Skeleton: animate-pulse on accent */
    avatar: {
      base: {
        "--ui-c": "hsl(var(--muted))",
        "--ui-on-c": "hsl(var(--foreground))",
        "font-weight": "500",
      },
    },
    skeleton: {
      base: { "--ui-skeleton-bg": "hsl(var(--accent))", "--ui-skeleton-radius": "calc(var(--ui-radius) - 2px)" },
      sizes: skeletonSizes,
    },
    "skeleton-text": {
      base: { "--ui-skeleton-bg": "hsl(var(--accent))", "--ui-skeleton-radius": "calc(var(--ui-radius) - 4px)" },
      sizes: skeletonTextSizes,
    },
    "skeleton-circle": {
      base: { "--ui-skeleton-bg": "hsl(var(--accent))" },
      sizes: skeletonCircleSizes,
    },
    /* shadcn PopoverContent: w-72 p-4, rounded-md border bg-popover shadow-md */
    popover: {
      base: { "--ui-popover-w": "18rem", "--ui-popover-pad": "1rem", "--ui-popover-shadow": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)" },
      sizes: {
        sm: { "--ui-popover-w": "12rem", "--ui-popover-pad": "0.75rem" },
        lg: { "--ui-popover-w": "24rem", "--ui-popover-pad": "1.25rem" },
      },
    },
    /* shadcn Kbd: muted fill, small radius, foreground text kept at AA */
    kbd: {
      base: {
        "--ui-kbd-bg": "hsl(var(--muted))",
        "--ui-kbd-radius": "calc(var(--radius) - 4px)",
        color: "hsl(var(--foreground))",
      },
      sizes: {
        sm: { padding: "0.0625rem 0.25rem", "font-size": "0.75em" },
        lg: { padding: "0.1875rem 0.5rem", "font-size": "1em" },
      },
    },
    /* shadcn spinner (Loader2): 1rem icon, 2px ring */
    spinner: {
      base: { "--ui-spinner-size": "1rem", "--ui-spinner-width": "2px" },
      intents: {
        primary: spinnerIntent,
        secondary: spinnerIntent,
        success: spinnerIntent,
        warning: spinnerIntent,
        danger: spinnerIntent,
      },
      sizes: {
        sm: { "--ui-spinner-size": "0.75rem", "--ui-spinner-width": "2px" },
        lg: { "--ui-spinner-size": "1.5rem", "--ui-spinner-width": "3px" },
      },
    },
    tooltip: {
      base: {
        /* shadcn TooltipContent: bg-primary text-primary-foreground
           rounded-md px-3 py-1.5 text-xs */
        "--ui-c": "hsl(var(--primary))",
        "--ui-on-c": "hsl(var(--primary-foreground))",
        "--ui-tooltip-fs": "0.75rem",
        "--ui-tooltip-pad-y": "0.375rem",
        "--ui-tooltip-pad-x": "0.75rem",
        "border-radius": "calc(var(--ui-radius) - 2px)",
        "font-weight": "400",
      },
    },
    progress: {
      base: {
        /* shadcn Progress: bg-primary/20 track, bg-primary bar, h-2 */
        "--ui-c-text": "hsl(var(--primary))",
        "--ui-progress-track": "color-mix(in oklab, var(--ui-c-text) 20%, hsl(var(--background)))",
      },
      /* shadcn's secondary is a near-white surface grey with no progress
         variant upstream; its foreground colour keeps the bar visible */
      intents: { secondary: { "--ui-c-text": "hsl(var(--secondary-foreground))" } },
    },
    accordion: {
      base: {
        /* shadcn Accordion: borderless list, border-b per item, py-4 trigger */
        "--ui-accordion-border": "hsl(var(--border))",
        "--ui-accordion-pad-x": "0",
        "--ui-accordion-pad-y": "1rem",
        "--ui-accordion-hover": "transparent",
        border: "0",
        "border-radius": "0",
        overflow: "visible",
        "& .ui-accordion-item + .ui-accordion-item": { "border-top": "0" },
        "& .ui-accordion-item": { "border-bottom": "1px solid hsl(var(--border))" },
        "& .ui-accordion-item:last-child": { "border-bottom": "0" },
      },
      /* boxed looks need horizontal padding back */
      styles: {
        outline: { "--ui-accordion-pad-x": "1rem" },
        soft: { "--ui-accordion-pad-x": "1rem", "--ui-accordion-soft-bg": "hsl(var(--muted))" },
        ghost: { "--ui-accordion-pad-x": "0.5rem" },
      },
    },
    "accordion-trigger": {
      base: {
        "font-size": "0.875rem",
        "&:hover": { "text-decoration": "underline" },
      },
    },
    "accordion-panel": { base: { "font-size": "0.875rem" } },
    alert: {
      base: {
        "--ui-c": "hsl(var(--card))",
        "--ui-on-c": "hsl(var(--card-foreground))",
        "border-radius": "calc(var(--radius) + 2px)",
        "border-color": "hsl(var(--border))",
        "font-size": "0.875rem",
      },
      intents: {
        primary: alertIntent,
        secondary: alertIntent,
        success: alertIntent,
        warning: alertIntent,
        danger: alertIntent,
      },
      styles: { ghost: { color: "hsl(var(--foreground))" } },
    },
    "modal-box": {
      base: {
        "border-radius": "calc(var(--radius) + 2px)",
        border: "1px solid hsl(var(--border))",
        "border-top-width": "1px",
        "box-shadow": "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
      },
    },
    tabs: {
      base: {
        display: "inline-flex",
        gap: "0",
        padding: "3px",
        "border-bottom": "0",
        "border-radius": "calc(var(--radius) + 2px)",
        "background-color": "hsl(var(--muted))",
        "--ui-tab-active-bg": "hsl(var(--background))",
        "--ui-tab-active-fg": "hsl(var(--foreground))",
        "--ui-tab-active-line": "transparent",
        "--ui-tab-active-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "--ui-tab-radius": "calc(var(--radius) - 2px)",
      },
    },
    tab: {
      base: {
        margin: "0",
        padding: "0.25rem 0.75rem",
        "font-size": "0.875rem",
        color: "hsl(var(--muted-foreground))",
        "&:hover": { color: "hsl(var(--foreground))" },
      },
    },
    button: {
      base: {
        /* shadcn button: h-9 px-4, font-medium, shadow-xs */
        height: "2.25rem",
        padding: "0 1rem",
        "font-size": "0.875rem",
        "box-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "&:focus-visible": {
          outline: "none",
          "box-shadow":
            "0 0 0 1px hsl(var(--background)), 0 0 0 4px hsl(var(--ring) / 0.5)",
        },
      },
      intents: {
        /* shadcn hover = bg-<intent>/90 (opacity, not a darker shade) */
        primary: { "--ui-c-hover": "hsl(var(--primary) / 0.9)" },
        danger: { "--ui-c-hover": "hsl(var(--destructive) / 0.9)" },
      },
      styles: {
        /* shadcn outline: neutral border + accent hover — intent colors
           intentionally don't tint it (faithful to shadcn) */
        outline: {
          "background-color": "hsl(var(--background))",
          "border-color": "hsl(var(--border))",
          color: "hsl(var(--foreground))",
          "&:hover": {
            "background-color": "hsl(var(--accent))",
            "border-color": "hsl(var(--border))",
            color: "hsl(var(--accent-foreground))",
          },
        },
        ghost: {
          color: "hsl(var(--foreground))",
          "&:hover": {
            "background-color": "hsl(var(--accent))",
            color: "hsl(var(--accent-foreground))",
          },
        },
      },
      states: {
        /* the default pressed look is an inset shadow, which would replace the
           ring while the button is focused — keep both */
        active: {
          "&:focus-visible": {
            "box-shadow":
              "inset 0 2px 4px rgb(0 0 0 / 0.2), 0 0 0 1px hsl(var(--background)), 0 0 0 4px hsl(var(--ring) / 0.5)",
          },
        },
      },
      sizes: {
        sm: { height: "2rem", padding: "0 0.75rem", "font-size": "0.75rem" },
        lg: { height: "2.5rem", padding: "0 2rem" },
      },
    },

    "button-group": {
      base: {
        "--ui-button-group-radius": "var(--radius)",
        "--ui-button-group-separator": "color-mix(in oklab, currentColor 32%, transparent)",
        "--ui-button-group-shadow": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "& > .ui-button": { "box-shadow": "none" },
        "& > .ui-button:focus-visible": {
          "box-shadow": "0 0 0 1px hsl(var(--background)), 0 0 0 4px hsl(var(--ring) / 0.5)",
        },
        "& > .ui-button.ui-active, & > .ui-button[aria-pressed='true'], & > .ui-button[aria-selected='true']": {
          "box-shadow": "inset 0 2px 4px rgb(0 0 0 / 0.2)",
        },
        "& > .ui-button.ui-active:focus-visible, & > .ui-button[aria-pressed='true']:focus-visible, & > .ui-button[aria-selected='true']:focus-visible": {
          "box-shadow":
            "inset 0 2px 4px rgb(0 0 0 / 0.2), 0 0 0 1px hsl(var(--background)), 0 0 0 4px hsl(var(--ring) / 0.5)",
        },
      },
    },

    /* shadcn InputGroup: muted static addons, control-sized action buttons,
       and no per-button shadow inside the joined control. */
    "input-group": {
      base: {
        "--ui-input-group-radius": "calc(var(--radius) - 2px)",
        "& > .ui-button": { "box-shadow": "none" },
        "& > .ui-button:focus-visible": {
          "box-shadow": "0 0 0 1px hsl(var(--background)), 0 0 0 4px hsl(var(--ring) / 0.5)",
        },
        "& > .ui-button.ui-active:focus-visible, & > .ui-button[aria-pressed='true']:focus-visible, & > .ui-button[aria-selected='true']:focus-visible": {
          "box-shadow":
            "inset 0 2px 4px rgb(0 0 0 / 0.2), 0 0 0 1px hsl(var(--background)), 0 0 0 4px hsl(var(--ring) / 0.5)",
        },
      },
      sizes: {
        sm: {
          "--ui-input-group-fs": "0.8125rem",
          "--ui-input-addon-px": "0.625rem",
          "& > :is(.ui-input, .ui-select)": {
            height: "2rem",
            padding: "0.25rem 0.75rem",
            "font-size": "0.8125rem",
          },
          "& > .ui-select": { "padding-right": "2rem", "padding-inline-end": "2rem" },
          "& > .ui-button": { height: "2rem", padding: "0 0.75rem", "font-size": "0.75rem" },
        },
        lg: {
          "--ui-input-group-fs": "0.9375rem",
          "--ui-input-addon-px": "0.875rem",
          "& > :is(.ui-input, .ui-select)": {
            height: "2.5rem",
            padding: "0.25rem 0.75rem",
            "font-size": "0.9375rem",
          },
          "& > .ui-select": { "padding-right": "2.5rem", "padding-inline-end": "2.5rem" },
          "& > .ui-button": { height: "2.5rem", padding: "0 2rem" },
        },
      },
    },

    "input-addon": {
      base: {
        "--ui-input-addon-bg": "hsl(var(--muted))",
        "--ui-input-addon-fg": "hsl(var(--foreground))",
        "--ui-input-addon-border": "hsl(var(--input))",
      },
    },
  },
});
