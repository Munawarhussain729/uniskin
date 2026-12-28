import {
  INTENTS,
  SIZES,
  STATES,
  STYLES,
  type Adapter,
  type CssRuleObject,
  type StateModifier,
} from "./types.js";
import { isVariantName } from "./variants.js";

/** Native equivalents emitted alongside each `.ui-<state>` class. The
 *  `data-*` hooks are the attributes headless libraries (Radix UI, Ark UI)
 *  set — `data-state="on"` is Toggle/ToggleGroup, `data-state="active"`
 *  Tabs/NavigationMenu, `data-disabled` a disabled marker. */
const STATE_NATIVES: Record<StateModifier, string[]> = {
  disabled: [":disabled", '[aria-disabled="true"]', "[data-disabled]"],
  loading: ['[aria-busy="true"]'],
  active: [
    '[aria-selected="true"]',
    '[aria-pressed="true"]',
    '[data-state="active"]',
    '[data-state="on"]',
  ],
};

/** Where dark tokens go unless the adapter sets `darkRootSelector`. */
export const DEFAULT_DARK_SELECTOR = '.dark, [data-theme="dark"]';

/** Default class/keyframes prefix — themes reference keyframes as `ui-<name>`. */
export const DEFAULT_PREFIX = "ui";

export interface EmittedRules {
  /** Goes to addBase — :root tokens, keyframes. Always emitted. */
  base: Record<string, unknown>;
  /** Goes to addUtilities — emitted on demand per component. */
  utilities: Record<string, CssRuleObject>;
  /**
   * The `!important` declarations of top-level
   * `@media (forced-colors: active)` blocks, lifted out of `utilities`. Emitted through addBase so Tailwind's `important` flag —
   * which marks only component/utility declarations — cannot turn their
   * literal `!important` values into `!important !important` (an invalid
   * value that lightningcss drops).
   */
  forced: Record<string, CssRuleObject>;
}

/** A nested rule, as opposed to a value: number, string or fallback array. */
function isRule(value: unknown): value is CssRuleObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Re-point `ui-<keyframe>` references in declaration values at `replacement`. */
function rePrefixKeyframes(
  rule: CssRuleObject,
  ref: RegExp,
  replacement: string,
): CssRuleObject {
  const out: CssRuleObject = {};
  for (const [key, value] of Object.entries(rule)) {
    const swap = (v: unknown) => (typeof v === "string" ? v.replace(ref, replacement) : v);
    out[key] = isRule(value)
      ? rePrefixKeyframes(value, ref, replacement)
      : ((Array.isArray(value) ? value.map(swap) : swap(value)) as CssRuleObject[string]);
  }
  return out;
}

/** Re-point `.ui-<class>` references in nested selector keys at `replacement`. */
function rePrefixClassSelectors(
  rule: CssRuleObject,
  ref: RegExp,
  replacement: string,
): CssRuleObject {
  const out: CssRuleObject = {};
  for (const [key, value] of Object.entries(rule)) {
    out[key.replace(ref, replacement)] =
      isRule(value) ? rePrefixClassSelectors(value, ref, replacement) : value;
  }
  return out;
}

/**
 * Turn a merged adapter into Tailwind plugin rules for a given prefix.
 *
 * Every modifier is emitted as a compound selector
 * (`.ui-button.ui-primary`) so the same modifier can mean different
 * things on different components.
 *
 * Keyframes (the built-in set plus any the adapter declares) are emitted as
 * `@keyframes <prefix>-<name>`. `animation:` values in the theme
 * reference them as `ui-<name>` and are re-prefixed to match.
 */
export type DarkStrategy = "media" | "class" | false;

export function buildRules(
  adapter: Adapter,
  prefix: string,
  builtinKeyframes?: Record<string, CssRuleObject>,
  dark: DarkStrategy = "media",
): EmittedRules {
  const p = `${prefix}-`;
  // Adapter keyframes win over the built-ins of the same name.
  const keyframes = { ...builtinKeyframes, ...adapter.keyframes };
  const utilities: Record<string, CssRuleObject> = {};
  const base: Record<string, unknown> = {};

  if (adapter.tokens && Object.keys(adapter.tokens).length > 0) {
    base[adapter.rootSelector ?? ":root"] = adapter.tokens;
  }
  if (dark && adapter.darkTokens && Object.keys(adapter.darkTokens).length > 0) {
    base[adapter.darkRootSelector ?? DEFAULT_DARK_SELECTOR] = adapter.darkTokens;
    if (dark === "media") {
      // OS preference, unless the page explicitly opts into light.
      base["@media (prefers-color-scheme: dark)"] = {
        ':root:not(.light):not([data-theme="light"])': adapter.darkTokens,
      };
    }
  }
  for (const [key, value] of Object.entries(scopedTokens(adapter, `[data-${prefix}-theme]`, dark))) {
    base[key] = key.startsWith("@media") ? { ...(base[key] as object), ...(value as object) } : value;
  }
  for (const [name, frames] of Object.entries(keyframes ?? {})) {
    base[`@keyframes ${p}${name}`] = frames;
  }

  for (const [name, def] of Object.entries(adapter.components ?? {})) {
    if (!def) continue;
    const cls = `.${p}${name}`;

    if (def.base) utilities[cls] = def.base;

    for (const intent of INTENTS) {
      const rules = def.intents?.[intent];
      if (rules) utilities[`${cls}.${p}${intent}`] = rules;
    }
    for (const [variant, rules] of Object.entries(def.variants ?? {})) {
      if (rules && isVariantName(variant)) utilities[`${cls}.${p}${variant}`] = rules;
    }
    for (const style of STYLES) {
      const rules = def.styles?.[style];
      if (rules) utilities[`${cls}.${p}${style}`] = rules;
    }
    for (const size of SIZES) {
      const rules = def.sizes?.[size];
      if (rules) utilities[`${cls}.${p}${size}`] = rules;
    }
    for (const state of STATES) {
      const rules = def.states?.[state];
      if (!rules) continue;
      const selectors = [`${cls}.${p}${state}`, ...STATE_NATIVES[state].map((n) => `${cls}${n}`)];
      utilities[selectors.join(", ")] = rules;
    }
  }

  const kfNames = Object.keys(keyframes ?? {});
  if (kfNames.length > 0 && prefix !== DEFAULT_PREFIX) {
    // The lookbehind/lookahead keep custom properties (`--ui-*`) and longer
    // identifiers (`foo-ui-spin`, `ui-spin-custom`) untouched.
    const ref = new RegExp(`(?<![-\\w])${DEFAULT_PREFIX}-(${kfNames.map(escapeRegExp).join("|")})(?![-\\w])`, "g");
    for (const sel of Object.keys(utilities)) {
      utilities[sel] = rePrefixKeyframes(utilities[sel], ref, `${p}$1`);
    }
  }

  if (prefix !== DEFAULT_PREFIX) {
    // Nested selectors can reference vocabulary classes too (e.g. the
    // table's `& tbody tr.ui-active`) — re-prefix them like the emitted
    // class selectors.
    const clsRef = new RegExp(`\\.${DEFAULT_PREFIX}-([a-zA-Z][\\w-]*)`, "g");
    for (const sel of Object.keys(utilities)) {
      utilities[sel] = rePrefixClassSelectors(utilities[sel], clsRef, `.${p}$1`);
    }
  }

  for (const sel of Object.keys(utilities)) {
    utilities[sel] = withReducedMotion(utilities[sel]);
  }

  const forced: Record<string, CssRuleObject> = {};
  for (const sel of Object.keys(utilities)) {
    const rules = utilities[sel];
    const block = rules?.[FORCED_COLORS];
    if (!rules || typeof block !== "object") continue;
    const [important, rest] = splitImportant(block);
    if (!important) continue;
    forced[sel] = { [FORCED_COLORS]: important };
    if (rest) rules[FORCED_COLORS] = rest;
    else delete rules[FORCED_COLORS];
  }

  return { base, utilities, forced };
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Tokens that alias other variables (`hsl(var(--primary))`) resolve where they
 * are declared. Declare them again on `scope`, so that an element carrying the
 * attribute re-resolves them against the variables set on or above it.
 */
function scopedTokens(adapter: Adapter, scope: string, dark: DarkStrategy): Record<string, unknown> {
  const light = adapter.tokens ?? {};
  const darkTokens = (dark && adapter.darkTokens) || {};
  const aliases = new Set(
    [light, darkTokens].flatMap((t) => Object.keys(t).filter((k) => t[k]?.includes("var("))),
  );
  const pick = (tokens: Record<string, string>) =>
    Object.fromEntries(Object.entries(tokens).filter(([key]) => aliases.has(key)));
  const out: Record<string, unknown> = {};
  const lightScope = pick(light);
  const darkScope = pick(darkTokens);
  if (Object.keys(lightScope).length > 0) out[scope] = lightScope;
  if (Object.keys(darkScope).length > 0) {
    const selector = adapter.darkRootSelector ?? DEFAULT_DARK_SELECTOR;
    out[`:is(${selector}) ${scope}, ${scope}:is(${selector})`] = darkScope;
    if (dark === "media") {
      out["@media (prefers-color-scheme: dark)"] = {
        [`:root:not(.light):not([data-theme="light"]) ${scope}`]: darkScope,
      };
    }
  }
  return out;
}

const FORCED_COLORS = "@media (forced-colors: active)";

/**
 * Split a rule into its `!important` declarations and the rest. Only the
 * former may move to the base layer: a normal declaration there would lose
 * to the component rules it is meant to override.
 */
function splitImportant(rule: CssRuleObject): [CssRuleObject | undefined, CssRuleObject | undefined] {
  const important: CssRuleObject = {};
  const rest: CssRuleObject = {};
  for (const [key, value] of Object.entries(rule)) {
    if (isRule(value)) {
      const [inner, other] = splitImportant(value);
      if (inner) important[key] = inner;
      if (other) rest[key] = other;
    } else if (typeof value === "string" && value.endsWith("!important")) important[key] = value;
    else rest[key] = value;
  }
  const filled = (r: CssRuleObject) => (Object.keys(r).length > 0 ? r : undefined);
  return [filled(important), filled(rest)];
}

const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";

/**
 * Wherever a rule declares an `animation`, add a reduced-motion override that
 * turns it off (spinners and pulses stay static). Applied recursively so
 * nested rules such as the button's `&::after` spinner are covered.
 */
function withReducedMotion(rule: CssRuleObject): CssRuleObject {
  const out: CssRuleObject = {};
  let animates = false;
  for (const [key, value] of Object.entries(rule)) {
    if (isRule(value)) out[key] = withReducedMotion(value);
    else {
      out[key] = value;
      if (key === "animation" && typeof value === "string" && value !== "none") animates = true;
    }
  }
  if (animates) {
    const existing = out[REDUCED_MOTION];
    out[REDUCED_MOTION] =
      typeof existing === "object" && existing !== null
        ? { ...existing, animation: "none" }
        : { animation: "none" };
  }
  return out;
}
