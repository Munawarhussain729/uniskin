import path from "node:path";
import { defaultAdapter, defaultKeyframes } from "./default-theme.js";
import { DEFAULT_PREFIX, buildRules, type DarkStrategy } from "./emit.js";
import { mergeAdapter, resolveAdapter, warnUnsupported } from "./merge.js";
import { withPrimary } from "./primary.js";

export interface UniskinOptions {
  /**
   * Which adapter to use: `"default"`, a package shorthand (`"shadcn"`,
   * `"daisyui"` → `@uniskin/shadcn`, `@uniskin/daisyui`), any package
   * name, a path to a local adapter file (`"./my-adapter.js"`), or a
   * declarative JSON theme (`"./my-theme.json"`, validated against
   * `uniskin/adapter.schema.json`; nothing in it is executed).
   * Paths and package names resolve relative to the stylesheet that
   * declared `@plugin` — falling back to the process cwd when uniskin is
   * invoked directly from JavaScript.
   */
  adapter?: string;
  /** Class prefix. Defaults to `"ui"` → classes like `ui-button`. */
  prefix?: string;
  /**
   * The primary colour: hex, `rgb()`, `hsl()` or `oklch()`. Unset keeps the
   * adapter's own. Foreground, hover, soft, border and focus ring follow it,
   * in light and dark.
   */
  primary?: string;
  /** Text colour on `primary`. Default: white or black, by contrast. */
  "primary-foreground"?: string;
  /**
   * How dark mode is activated. `"media"` (default): `.dark` /
   * `[data-theme="dark"]` plus `prefers-color-scheme: dark` (opt out with
   * `.light` / `[data-theme="light"]`). `"class"`: only `.dark` /
   * `[data-theme="dark"]`. `false`: no dark tokens.
   */
  dark?: DarkStrategy;
  /**
   * Print the full list of vocabulary slots the adapter leaves to the
   * default style (also enabled by env `UNISKIN_DEBUG=1`). By default
   * built-in adapters are silent and other adapters get a one-line summary.
   */
  debug?: boolean;
}

const BUILTIN_ADAPTERS = new Set(["default", "shadcn", "daisyui", "bootstrap", "flowbite", "radix"]);
const KNOWN_OPTIONS = new Set(["adapter", "prefix", "primary", "primary-foreground", "dark", "debug"]);
const OPTION_SUGGESTIONS: Record<string, string> = {
  darkmode: "dark",
  dark_mode: "dark",
  "dark-mode": "dark",
  prefx: "prefix",
  prefex: "prefix",
  adaptor: "adapter",
  primaryforeground: "primary-foreground",
  primary_foreground: "primary-foreground",
  primaryForeground: "primary-foreground",
};

function isDebug(option: unknown): boolean {
  if (option === true || option === "true") return true;
  if (option === false || option === "false") return false;
  const env = process.env.UNISKIN_DEBUG;
  return env === "1" || env === "true";
}

type CssInJs = Record<string, unknown>;

/** The slice of the Tailwind v4 PluginAPI uniskin uses. */
interface PluginApi {
  addBase(base: CssInJs): void;
  addComponents(components: CssInJs): void;
}

/**
 * Tailwind v4 invokes a `@plugin` options function as
 * `details.plugin(details.options)`, so `this` is Tailwind's plugin-details
 * record. Its `src` is the `@plugin` at-rule's source location —
 * `src[0].file` is the stylesheet that declared the plugin, which makes it
 * the correct base for resolving relative adapter paths and package names
 * (monorepo subfolders included). Direct JS callers and `@plugin` without
 * options invoke this function with `this === undefined`, where resolution
 * falls back to the process cwd.
 */
interface PluginDetails {
  src?: [{ file?: string | null } | undefined, number, number];
}

function stylesheetDir(details: unknown): string | undefined {
  if (details === null || typeof details !== "object") return undefined;
  const src = (details as PluginDetails).src;
  if (src === undefined || src === null) return undefined;
  const malformed = () =>
    new Error(
      "[uniskin] Unexpected Tailwind plugin context: `this.src` is present but " +
        "does not have the shape [source, index, length] that Tailwind v4 " +
        "passes to @plugin options functions. If this Tailwind version changed " +
        "its plugin internals, relative adapter paths cannot be resolved from " +
        'the stylesheet — pass an absolute path or use `adapter: "default"`, ' +
        "and please report the Tailwind version so uniskin can adapt.",
    );
  if (!Array.isArray(src)) throw malformed();
  const loc: unknown = src[0];
  if (loc === undefined || loc === null) return undefined;
  if (typeof loc !== "object" || Array.isArray(loc)) throw malformed();
  const file = (loc as { file?: unknown }).file;
  if (file === undefined || file === null) return undefined;
  if (typeof file !== "string") throw malformed();
  return file.length > 0 ? path.dirname(path.resolve(file)) : undefined;
}

function warnUnknownOptions(options: Record<string, unknown>): void {
  if (process.env.NODE_ENV === "production") return;
  for (const key of Object.keys(options)) {
    if (KNOWN_OPTIONS.has(key)) continue;
    const suggestion = OPTION_SUGGESTIONS[key] ?? OPTION_SUGGESTIONS[key.toLowerCase()];
    const hint = suggestion ? ` — did you mean "${suggestion}"?` : "";
    console.warn(`[uniskin] Unknown option "${key}"${hint}. Ignored.`);
  }
}

function uniskin(this: unknown, options: UniskinOptions = {}) {
  warnUnknownOptions(options as Record<string, unknown>);
  const prefix = (options.prefix ?? DEFAULT_PREFIX).replace(/-+$/, "") || DEFAULT_PREFIX;
  const adapter = resolveAdapter(options.adapter ?? "default", {
    base: stylesheetDir(this),
  });
  // keyed on the option: a custom adapter may itself be named "default"
  let merged =
    (options.adapter ?? "default") === "default" ? defaultAdapter : mergeAdapter(defaultAdapter, adapter);
  const { primary } = options;
  if (primary !== undefined) {
    merged = withPrimary(merged, String(primary), options["primary-foreground"]);
  }
  warnUnsupported(adapter, {
    debug: isDebug(options.debug),
    builtin: BUILTIN_ADAPTERS.has(options.adapter ?? "default"),
  });

  return {
    handler({ addBase, addComponents }: PluginApi) {
      const { base, utilities, forced } = buildRules(
        merged,
        prefix,
        defaultKeyframes,
        options.dark ?? "media",
      );
      addBase(base as CssInJs);
      // Some forced-colors declarations carry a literal `!important`, which Tailwind's
      // `important` flag would double into invalid `!important !important`
      // declarations — dropped by lightningcss. They go through addBase,
      // whose output the flag leaves alone, and always emit (few rules).
      addBase(forced as CssInJs);
      // The `components` layer sits before `utilities` in Tailwind's layer
      // order, so a call-site utility (`bg-green-300`, `border-none`) beats
      // every ui-* rule — including compound modifiers like
      // `.ui-badge.ui-soft` — while uniskin rules keep their order and
      // specificity among themselves.
      addComponents(
        Object.fromEntries(
          Object.entries(utilities).map(([selector, rule]) => [selector, { "@layer uniskin": rule }]),
        ) as CssInJs,
      );
    },
    config: {},
  };
}

// Same marker `tailwindcss/plugin`'s `withOptions` sets; the function is
// built by hand so adapter resolution can see the caller's `this` (which
// `withOptions` does not forward).
export default Object.assign(uniskin, { __isOptionsFunction: true as const });
export { defineAdapter } from "./types.js";
export type {
  Adapter,
  ComponentDef,
  CssDeclarations,
  CssRuleObject,
  Intent,
  SizeModifier,
  StateModifier,
  StyleModifier,
} from "./types.js";
export { mergeAdapter, resolveAdapter } from "./merge.js";
export type { ResolveAdapterOptions } from "./merge.js";
export { buildRules } from "./emit.js";
export { defaultAdapter } from "./default-theme.js";
