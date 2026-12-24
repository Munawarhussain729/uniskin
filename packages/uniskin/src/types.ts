/**
 * Uniskin adapter interface.
 *
 * An adapter is a plain object describing how the `ui-*` vocabulary looks.
 * Adapters are deep-merged over the built-in default theme: anything an
 * adapter does not define silently falls back to the default style.
 */

/** A flat map of CSS declarations. Keys are CSS property names. */
export type CssDeclarations = Record<string, string>;

/**
 * CSS rules for one compound selector, expressed as CSS-in-JS.
 * Nested selectors (`&:hover`, `&::after`, `@media …`) are supported —
 * they are resolved relative to the compound selector (e.g.
 * `.ui-button.ui-outline:hover`).
 */
export interface CssRuleObject {
  [key: string]: string | CssRuleObject | undefined;
}

/** Intent modifiers: `.ui-primary`, `.ui-secondary`, … */
export const INTENTS = ["primary", "secondary", "success", "warning", "danger", "info", "dark"] as const;
export type Intent = (typeof INTENTS)[number];

/** Style modifiers: `.ui-outline`, `.ui-ghost`, `.ui-soft` (`solid` is the default). */
export const STYLES = ["outline", "ghost", "soft"] as const;
export type StyleModifier = (typeof STYLES)[number];

/** Size modifiers: `.ui-sm`, `.ui-lg` (`md` is the default). */
export const SIZES = ["sm", "lg"] as const;
export type SizeModifier = (typeof SIZES)[number];

/** State modifiers: `.ui-disabled`, `.ui-loading`, `.ui-active`. */
export const STATES = ["disabled", "loading", "active"] as const;
export type StateModifier = (typeof STATES)[number];

/**
 * A component (or component part) definition.
 *
 * Every slot maps to a compound selector on the component class:
 * - `base`             → `.ui-button`
 * - `intents.primary`  → `.ui-button.ui-primary`
 * - `styles.outline`   → `.ui-button.ui-outline`
 * - `sizes.sm`         → `.ui-button.ui-sm`
 * - `states.disabled`  → `.ui-button.ui-disabled`, `.ui-button:disabled`,
 *                        `.ui-button[aria-disabled="true"]`
 * - `variants.save`    → `.ui-button.ui-save` (a name of your own)
 */
export interface ComponentDef {
  /** Rules for `.ui-<name>`. */
  base?: CssRuleObject;
  /** Rules for `.ui-<name>.ui-<intent>` — usually just sets `--ui-*` vars. */
  intents?: Partial<Record<Intent, CssRuleObject>>;
  /** Rules for `.ui-<name>.ui-<style>`. */
  styles?: Partial<Record<StyleModifier, CssRuleObject>>;
  /** Rules for `.ui-<name>.ui-<size>`. */
  sizes?: Partial<Record<SizeModifier, CssRuleObject>>;
  /**
   * Rules for `.ui-<name>.ui-<state>` — emitted together with the native
   * equivalents (`:disabled`, `[aria-disabled]`, `[aria-busy]`,
   * `[aria-selected]`, `[aria-pressed]`).
   */
  states?: Partial<Record<StateModifier, CssRuleObject>>;
  /**
   * Rules for `.ui-<name>.ui-<variant>`, for colours and looks of your own
   * (`save`, `brand`). Names are lowercase letters, digits and dashes, and
   * must not be a built-in modifier. Like intents, a variant usually just
   * sets `--ui-*` vars.
   */
  variants?: Partial<Record<string, CssRuleObject>>;
}

/** Component names shipped in vocabulary v1. */
export const VOCABULARY = [
  "button",
  "button-group",
  "link",
  "file",
  "input",
  "textarea",
  "select",
  "input-group",
  "input-addon",
  "checkbox",
  "radio",
  "switch",
  "field",
  "field-label",
  "field-hint",
  "field-error",
  "card",
  "card-header",
  "card-body",
  "card-footer",
  "badge",
  "alert",
  "table",
  "table-wrap",
  "table-sort",
  "drag-handle",
  "drop-indicator",
  "accordion",
  "accordion-item",
  "accordion-trigger",
  "accordion-panel",
  "progress",
  "progressbar",
  "progressbar-indicator",
  "tooltip",
  "tooltip-anchor",
  "tooltip-surface",
  "toast",
  "toast-region",
  "dropdown",
  "menu",
  "menu-item",
  "menu-label",
  "menu-separator",
  "list",
  "list-item",
  "stat",
  "stat-label",
  "stat-value",
  "stat-hint",
  "empty",
  "empty-title",
  "empty-description",
  "empty-actions",
  "steps",
  "step",
  "navbar",
  "navbar-inner",
  "navbar-brand",
  "navbar-nav",
  "navbar-link",
  "navbar-actions",
  "navigation-menu",
  "navigation-list",
  "navigation-item",
  "navigation-trigger",
  "navigation-link",
  "navigation-content",
  "navigation-viewport",
  "navigation-indicator",
  "scroll-area",
  "aspect-ratio",
  "carousel",
  "carousel-track",
  "carousel-slide",
  "carousel-prev",
  "carousel-next",
  "carousel-dots",
  "carousel-dot",
  "menubar",
  "menubar-trigger",
  "avatar",
  "skeleton",
  "skeleton-text",
  "skeleton-circle",
  "spinner",
  "popover",
  "popover-surface",
  "kbd",
  "separator",
  "breadcrumb",
  "pagination",
  "pagination-item",
  "slider",
  "modal",
  "modal-box",
  "tabs",
  "tab",
  "collapsible",
  "collapsible-trigger",
  "collapsible-panel",
  "hover-card",
  "hover-card-content",
  "toggle",
  "toggle-group",
  "command",
  "command-input",
  "command-list",
  "command-group",
  "command-heading",
  "command-item",
  "command-shortcut",
  "command-empty",
  "calendar",
  "calendar-header",
  "calendar-title",
  "calendar-nav",
  "calendar-grid",
  "calendar-day",
  "rating",
  "rating-star",
  "tree",
  "tree-group",
  "tree-item",
  "timeline",
  "timeline-item",
  "timeline-marker",
  "timeline-content",
  "timeline-time",
  "timeline-title",
  "timeline-body",
  "dropzone",
  "dropzone-icon",
  "dropzone-title",
  "dropzone-hint",
  "dropzone-input",
  "dropzone-file",
  "resizable",
  "resizable-panel",
  "resizable-handle",
  "chart-legend",
  "chart-swatch",
  "chart-tooltip",
  "editor",
  "editor-toolbar",
  "editor-button",
  "editor-separator",
  "editor-content",
  "prose",
  "time-picker",
  "time-picker-column",
  "time-picker-option",
  "calendar-select",
  "calendar-footer",
  "tag",
  "tag-remove",
  "combobox",
  "combobox-input",
  "combobox-trigger",
  "combobox-clear",
  "combobox-list",
  "combobox-option",
  "combobox-group",
  "combobox-heading",
  "combobox-empty",
  "input-otp",
  "input-otp-slot",
  "input-otp-separator",
  "sidebar",
  "sidebar-inset",
  "sidebar-header",
  "sidebar-footer",
  "sidebar-group",
  "sidebar-label",
] as const;
export type ComponentName = (typeof VOCABULARY)[number];

export interface Adapter {
  /** Adapter name, used in build warnings. */
  name: string;
  /**
   * Design tokens — CSS custom properties emitted on `rootSelector`
   * (`:root` by default). Deep-merged over the default tokens: set only
   * what you want to change. Values may reference other variables
   * (`var(--primary)`) including variables you define yourself.
   */
  tokens?: Record<string, string>;
  /**
   * Selector the tokens are emitted under. Defaults to `":root"`.
   * Useful for adapters that target a theme attribute, e.g. `[data-theme=x]`.
   */
  rootSelector?: string;
  /**
   * Token overrides for dark mode, emitted under `.dark, [data-theme="dark"]`
   * and (unless the `dark` plugin option says otherwise) inside
   * `@media (prefers-color-scheme: dark)`. When defined — even as `{}` — it
   * replaces the default theme's dark tokens entirely; leave it undefined to
   * inherit them. Adapters whose tokens already follow an external theme
   * (daisyUI) should set `{}`. Tokens that are `var()` aliases of other
   * variables must be repeated here so they re-resolve inside the dark scope.
   */
  darkTokens?: Record<string, string>;
  /**
   * Selector `darkTokens` are emitted under. Defaults to
   * `'.dark, [data-theme="dark"]'`. Set it when the design system you are
   * porting has its own dark scope, e.g.
   * `'.radix-themes[data-appearance="dark"]'`. How dark mode is *activated*
   * (the `prefers-color-scheme` media query, or class only) stays the
   * consumer's `dark` plugin option.
   */
  darkRootSelector?: string;
  /**
   * Extra `@keyframes`, keyed by name and merged over the built-in
   * keyframes. Emitted as `@keyframes <prefix>-<name>`; reference them
   * from a slot as `animation: "ui-<name> …"` (re-prefixed to match the
   * consumer's `prefix`). Any `animation` is switched off under
   * `prefers-reduced-motion` automatically.
   */
  keyframes?: Record<string, CssRuleObject>;
  /**
   * Per-component overrides, deep-merged over the default theme.
   * Only define what your style changes — everything else falls back.
   */
  components?: Partial<Record<ComponentName, ComponentDef>>;
}

/**
 * A colour of your own for a component's `variants` slot: solid, outline, soft
 * and ghost all follow it. `foreground` is the text on the solid fill; pick one
 * that is readable on `color`.
 *
 * `variants: { brand: colorVariant("#0a7", "#fff") }` emits `.ui-button.ui-brand`.
 */
export function colorVariant(color: string, foreground: string): CssRuleObject {
  return {
    "--ui-c": color,
    "--ui-c-text": color,
    "--ui-on-c": foreground,
    "--ui-c-border": color,
    "--ui-c-hover": `color-mix(in oklab, ${color} 85%, black)`,
    "--ui-c-soft": `color-mix(in oklab, ${color} 12%, var(--ui-surface))`,
    "--ui-c-soft-fg": `color-mix(in oklab, ${color} 75%, var(--ui-surface-fg))`,
  };
}

/** Identity helper that gives adapter authors full typing + inference. */
export function defineAdapter<const A extends Adapter>(adapter: A): A {
  return adapter;
}
