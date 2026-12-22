import {
  VOCABULARY,
  type Adapter,
  INTENTS,
  SIZES,
  STATES,
  STYLES,
  type ComponentName,
  type Intent,
  type SizeModifier,
  type StateModifier,
  type StyleModifier,
} from "./types.js";

/** Which modifiers a component supports. Mirrors the coverage matrix in `docs/vocabulary.md`. */
export interface Coverage {
  intents: readonly Intent[];
  styles: readonly StyleModifier[];
  sizes: readonly SizeModifier[];
  states: readonly StateModifier[];
}

const NONE: Coverage = { intents: [], styles: [], sizes: [], states: [] };
const ALL: Coverage = { intents: INTENTS, styles: STYLES, sizes: SIZES, states: STATES };

/**
 * The documented coverage matrix, keyed by component. `warnUnsupported`
 * checks adapters against this rather than against every modifier, so a
 * fully conforming adapter is not warned about combinations that are not
 * part of the vocabulary. `test/vocabulary-docs.test.ts` keeps it in sync
 * with the table in `docs/vocabulary.md`.
 */
export const COVERAGE: Record<ComponentName, Coverage> = {
  button: ALL,
  "button-group": NONE,
  link: { ...NONE, intents: INTENTS, sizes: SIZES, states: ["disabled", "active"] },
  file: ALL,
  input: ALL,
  textarea: ALL,
  select: ALL,
  "input-group": { ...NONE, sizes: SIZES },
  "input-addon": NONE,
  checkbox: ALL,
  radio: ALL,
  switch: ALL,
  field: NONE,
  "field-label": NONE,
  "field-hint": NONE,
  "field-error": NONE,
  card: ALL,
  "card-header": NONE,
  "card-body": NONE,
  "card-footer": NONE,
  badge: ALL,
  alert: ALL,
  modal: { ...NONE, styles: ["ghost", "soft"], sizes: SIZES, states: ["active"] },
  "modal-box": { ...NONE, intents: INTENTS, sizes: SIZES },
  tabs: { ...ALL, states: [] },
  tab: { ...NONE, intents: INTENTS, sizes: SIZES, states: STATES },
  /* row states (`ui-disabled`, `ui-active` on a <tr>) are nested selectors in `base`, not slots */
  table: { ...ALL, states: ["loading"] },
  "table-wrap": NONE,
  "table-sort": NONE,
  "drag-handle": NONE,
  "drop-indicator": { ...NONE, intents: INTENTS },
  accordion: { ...ALL, states: [] },
  "accordion-item": NONE,
  "accordion-trigger": NONE,
  "accordion-panel": NONE,
  tooltip: { ...NONE, intents: INTENTS, styles: ["outline", "soft"], sizes: SIZES, states: ["active"] },
  "tooltip-anchor": NONE,
  /* the skin half of ui-tooltip for headless content elements */
  "tooltip-surface": { ...NONE, intents: INTENTS, styles: ["outline", "soft"], sizes: SIZES },
  toast: { ...NONE, intents: INTENTS, styles: ["outline", "soft"], sizes: SIZES, states: ["loading"] },
  "toast-region": NONE,
  dropdown: NONE,
  menu: { ...NONE, styles: ["ghost", "soft"], sizes: SIZES },
  "menu-item": { ...NONE, intents: INTENTS, sizes: SIZES, states: ["disabled", "active"] },
  "menu-label": NONE,
  "menu-separator": NONE,
  list: { ...NONE, styles: ["ghost", "soft"], sizes: SIZES },
  "list-item": { ...NONE, intents: INTENTS, states: ["disabled", "active"] },
  stat: { ...NONE, sizes: SIZES },
  "stat-label": NONE,
  "stat-value": NONE,
  "stat-hint": NONE,
  empty: { ...NONE, sizes: SIZES },
  "empty-title": NONE,
  "empty-description": NONE,
  "empty-actions": NONE,
  steps: { ...NONE, intents: INTENTS, sizes: SIZES },
  step: NONE,
  navbar: { ...NONE, intents: INTENTS, styles: ["ghost", "soft"], sizes: SIZES },
  "navbar-inner": NONE,
  "navbar-brand": NONE,
  "navbar-nav": NONE,
  "navbar-link": { ...NONE, states: ["disabled", "active"] },
  "navbar-actions": NONE,
  "navigation-menu": { ...NONE, sizes: SIZES },
  "navigation-list": NONE,
  "navigation-item": NONE,
  "navigation-trigger": { ...NONE, states: ["disabled", "active"] },
  "navigation-link": { ...NONE, states: ["disabled", "active"] },
  "navigation-content": NONE,
  "navigation-viewport": NONE,
  "navigation-indicator": NONE,
  "scroll-area": NONE,
  "aspect-ratio": NONE,
  carousel: NONE,
  "carousel-track": NONE,
  "carousel-slide": NONE,
  "carousel-prev": { ...NONE, states: ["disabled"] },
  "carousel-next": { ...NONE, states: ["disabled"] },
  "carousel-dots": NONE,
  "carousel-dot": { ...NONE, states: ["active"] },
  menubar: { ...NONE, intents: INTENTS, styles: ["ghost", "soft"], sizes: SIZES },
  "menubar-trigger": { ...NONE, states: ["disabled", "active"] },
  avatar: { ...NONE, intents: INTENTS, styles: ["outline", "soft"], sizes: SIZES },
  skeleton: { ...NONE, sizes: SIZES },
  "skeleton-text": { ...NONE, sizes: SIZES },
  "skeleton-circle": { ...NONE, sizes: SIZES },
  spinner: { ...NONE, intents: INTENTS, sizes: SIZES },
  popover: { ...NONE, sizes: SIZES },
  /* the skin half of ui-popover for headless content elements */
  "popover-surface": { ...NONE, sizes: SIZES },
  kbd: { ...NONE, sizes: SIZES },
  separator: NONE,
  breadcrumb: { ...NONE, sizes: SIZES },
  pagination: { ...NONE, intents: INTENTS, sizes: SIZES },
  "pagination-item": { ...NONE, states: ["disabled", "active"] },
  slider: { ...NONE, intents: INTENTS, sizes: SIZES, states: ["disabled"] },
  progress: { ...NONE, intents: INTENTS, styles: ["outline", "ghost"], sizes: SIZES },
  /* the headless Root > Indicator shape of ui-progress; the same hooks */
  progressbar: { ...NONE, intents: INTENTS, styles: ["outline", "ghost"], sizes: SIZES },
  "progressbar-indicator": NONE,
  /* the trigger and panel are parts; the root carries the intent tint and sizes */
  collapsible: { ...NONE, intents: INTENTS, sizes: SIZES },
  "collapsible-trigger": NONE,
  "collapsible-panel": NONE,
  /* the wrapper is the anchor; the content is a surface with sizes and a forced-open state */
  "hover-card": NONE,
  "hover-card-content": { ...NONE, sizes: SIZES, states: ["active"] },
  /* pressed is the active state: aria-pressed, or ui-active from script */
  toggle: { ...NONE, intents: INTENTS, sizes: SIZES, states: ["disabled", "active"] },
  "toggle-group": NONE,
  /* a command palette is a surface: the consumer supplies filtering and keys */
  command: { ...NONE, sizes: SIZES },
  "command-input": NONE,
  "command-list": NONE,
  "command-group": NONE,
  "command-heading": NONE,
  "command-item": { ...NONE, intents: INTENTS, states: ["disabled", "active"] },
  "command-shortcut": NONE,
  "command-empty": NONE,
  calendar: { ...NONE, intents: INTENTS, sizes: SIZES },
  "calendar-header": NONE,
  "calendar-title": NONE,
  "calendar-nav": NONE,
  "calendar-grid": NONE,
  "calendar-day": NONE,
  rating: { ...NONE, intents: INTENTS, sizes: SIZES, states: ["disabled"] },
  "rating-star": NONE,
  tree: { ...NONE, sizes: SIZES },
  "tree-group": NONE,
  "tree-item": { ...NONE, intents: INTENTS, states: ["disabled", "active"] },
  timeline: { ...NONE, sizes: SIZES },
  "timeline-item": NONE,
  "timeline-marker": { ...NONE, intents: INTENTS },
  "timeline-content": NONE,
  "timeline-time": NONE,
  "timeline-title": NONE,
  "timeline-body": NONE,
  dropzone: { ...NONE, intents: INTENTS, styles: ["ghost", "soft"], sizes: SIZES, states: ["disabled", "active"] },
  "dropzone-icon": NONE,
  "dropzone-title": NONE,
  "dropzone-hint": NONE,
  "dropzone-input": NONE,
  "dropzone-file": NONE,
  /* the group carries sizes and the outline style; panels and handles are parts */
  resizable: { ...NONE, styles: ["outline"], sizes: SIZES },
  "resizable-panel": NONE,
  "resizable-handle": NONE,
  "chart-legend": NONE,
  "chart-swatch": NONE,
  "chart-tooltip": NONE,
  /* the frame takes an intent for its focus ring; invalid and read-only follow aria */
  editor: { ...NONE, intents: INTENTS, states: ["disabled"] },
  "editor-toolbar": NONE,
  /* aria-pressed is the active state; icon-only, so the consumer names each button */
  "editor-button": { ...NONE, intents: INTENTS, sizes: SIZES, states: ["disabled", "active"] },
  "editor-separator": NONE,
  "editor-content": NONE,
  prose: { ...NONE, intents: INTENTS, sizes: SIZES },
  /* the picker is a scrollable spinner: sizes set its height and option rows, and
     an option is selected (aria-selected or ui-active) or disabled */
  "time-picker": { ...NONE, sizes: SIZES },
  "time-picker-column": NONE,
  "time-picker-option": { ...NONE, states: ["disabled", "active"] },
  "calendar-select": NONE,
  "calendar-footer": NONE,
  /* a removable chip; the remove control is a real button the consumer labels */
  tag: { ...NONE, intents: INTENTS, styles: ["outline", "soft"], sizes: SIZES, states: ["disabled", "active"] },
  "tag-remove": NONE,
  /* the field is a surface like ui-select; the popup opens by data-open or ui-active */
  combobox: ALL,
  "combobox-input": NONE,
  "combobox-trigger": NONE,
  "combobox-clear": NONE,
  "combobox-list": NONE,
  /* highlight (data-highlighted, ui-active) and selection (aria-selected) are nested in base */
  "combobox-option": { ...NONE, intents: INTENTS, states: ["disabled"] },
  "combobox-group": NONE,
  "combobox-heading": NONE,
  "combobox-empty": NONE,
  /* joined one-time-code cells: intents and sizes on the root, focus/invalid
     and disabled are nested on the slot */
  "input-otp": { ...NONE, intents: INTENTS, sizes: SIZES, states: ["disabled"] },
  "input-otp-slot": NONE,
  "input-otp-separator": NONE,
  /* the panel carries intents (link accent), ghost/soft and sizes; parts are
     layout slots only */
  sidebar: { ...NONE, intents: INTENTS, styles: ["ghost", "soft"], sizes: SIZES },
  "sidebar-inset": NONE,
  "sidebar-header": NONE,
  "sidebar-footer": NONE,
  "sidebar-group": NONE,
  "sidebar-label": NONE,
};

/** A component the adapter leaves to the default style, and which slots. */
export interface MissingCoverage {
  component: ComponentName;
  /** `true` when the adapter does not define the component at all. */
  whole: boolean;
  /** Modifier names (`primary`, `outline`, `sm`, `loading`, ...) it does not define. */
  slots: string[];
}

/**
 * What an adapter leaves to the default style, measured against the
 * documented matrix. An intent also counts as covered when the adapter
 * remaps its token (`--ui-primary` ...): the default intent rule picks the
 * variable up.
 */
export function missingCoverage(adapter: Adapter): MissingCoverage[] {
  const out: MissingCoverage[] = [];
  const comps = adapter.components ?? {};
  for (const name of VOCABULARY) {
    const def = comps[name];
    if (!def) {
      out.push({ component: name, whole: true, slots: [] });
      continue;
    }
    const cov = COVERAGE[name];
    const slots: string[] = [];
    for (const intent of cov.intents)
      if (!def.intents?.[intent] && !adapter.tokens?.[`--ui-${intent}`]) slots.push(intent);
    for (const style of cov.styles) if (!def.styles?.[style]) slots.push(style);
    for (const size of cov.sizes) if (!def.sizes?.[size]) slots.push(size);
    for (const state of cov.states) if (!def.states?.[state]) slots.push(state);
    if (slots.length > 0) out.push({ component: name, whole: false, slots });
  }
  return out;
}

/** Combinations in a component's documented matrix: base plus every modifier. */
export function slotCount(name: ComponentName): number {
  const c = COVERAGE[name];
  return 1 + c.intents.length + c.styles.length + c.sizes.length + c.states.length;
}

/**
 * Combinations a missing-coverage entry accounts for — a whole missing
 * component counts its full matrix, not one.
 */
export function missingSlotCount(m: MissingCoverage): number {
  return m.whole ? slotCount(m.component) : m.slots.length;
}
