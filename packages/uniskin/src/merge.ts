import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { missingCoverage, missingSlotCount } from "./coverage.js";
import { loadAdapterJson } from "./adapter-json.js";
import {
  INTENTS,
  SIZES,
  STATES,
  STYLES,
  VOCABULARY,
  type Adapter,
  type ComponentDef,
  type CssRuleObject,
} from "./types.js";
import { isVariantName } from "./variants.js";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Recursively merge `override` onto `base`. Scalar/array values from
 *  `override` win; plain objects merge key by key. */
export function deepMerge<T>(base: T, override: T): T {
  if (!isPlainObject(base) || !isPlainObject(override)) return override;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    out[key] =
      key in out ? deepMerge(out[key], value) : value;
  }
  return out as T;
}

function mergeComponent(base: ComponentDef | undefined, override: ComponentDef | undefined): ComponentDef {
  if (!base) return override ?? {};
  if (!override) return base;
  return {
    base: mergeSlot(base.base, override.base),
    intents: mergeNamedSlot(base.intents, override.intents),
    styles: mergeNamedSlot(base.styles, override.styles),
    sizes: mergeNamedSlot(base.sizes, override.sizes),
    states: mergeNamedSlot(base.states, override.states),
    variants: mergeNamedSlot(base.variants, override.variants),
  };
}

function mergeSlot(
  base: CssRuleObject | undefined,
  override: CssRuleObject | undefined,
): CssRuleObject | undefined {
  if (!base) return override;
  if (!override) return base;
  return deepMerge(base, override);
}

function mergeNamedSlot<K extends string>(
  base: Partial<Record<K, CssRuleObject>> | undefined,
  override: Partial<Record<K, CssRuleObject>> | undefined,
): Partial<Record<K, CssRuleObject>> | undefined {
  if (!base) return override;
  if (!override) return base;
  const out: Partial<Record<K, CssRuleObject>> = { ...base };
  for (const key of Object.keys(override) as K[]) {
    out[key] = mergeSlot(base[key], override[key]);
  }
  return out;
}

/** Drops `undefined` entries, so they mean "not defined" rather than erasing a value. */
function defined(record: Record<string, string> = {}): Record<string, string> {
  return Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined));
}

/**
 * Merge an adapter over the default theme. The adapter only needs to
 * define what it changes — every missing token/component/slot falls
 * back to `base` (the built-in default style). The exception is
 * `darkTokens`: when set, it replaces the base dark set as a whole.
 */
export function mergeAdapter(base: Adapter, override: Adapter): Adapter {
  const components: NonNullable<Adapter["components"]> = {};
  const names = new Set([
    ...Object.keys(base.components ?? {}),
    ...Object.keys(override.components ?? {}),
  ]);
  for (const name of names) {
    components[name as keyof typeof components] = mergeComponent(
      base.components?.[name as keyof typeof components],
      override.components?.[name as keyof typeof components],
    );
  }
  return {
    name: override.name,
    rootSelector: override.rootSelector ?? base.rootSelector,
    darkTokens: override.darkTokens ? defined(override.darkTokens) : base.darkTokens,
    darkRootSelector: override.darkRootSelector ?? base.darkRootSelector,
    keyframes: { ...base.keyframes, ...override.keyframes },
    tokens: { ...base.tokens, ...defined(override.tokens) },
    components,
  };
}

/** Options for {@link resolveAdapter}. */
export interface ResolveAdapterOptions {
  /**
   * Directory adapter paths and package names resolve from. The plugin
   * passes the directory of the stylesheet containing `@plugin`, so
   * `adapter: "./my-adapter.js"` and `adapter: "my-adapter-pkg"` work no
   * matter where the Tailwind process was started (e.g. a monorepo root).
   * Defaults to `process.cwd()` for direct JS callers.
   */
  base?: string;
}

/**
 * Resolve the `adapter` option to an Adapter object.
 *
 * - `"default"` → the built-in theme (no merge needed)
 * - `"./my-adapter.js"` / absolute path → resolved from `options.base`
 * - `"./my-theme.json"` → a declarative adapter, parsed and validated (see
 *   `adapter-json.ts`); no code is executed
 *   (the declaring stylesheet's directory when invoked through `@plugin`,
 *   `process.cwd()` otherwise)
 * - `"shadcn"` → tries `@uniskin/shadcn`, `uniskin-adapter-shadcn`, `shadcn`
 *
 * Adapters may ship as CJS or ESM, and `.ts` files load where the Node
 * runtime strips types (v22.18+/v23+). Anything Node cannot load —
 * an ESM-only module on an old runtime, a broken file, a missing file —
 * is reported in the thrown error with the module's path and cause.
 */
export function resolveAdapter(option: string, options?: ResolveAdapterOptions): Adapter {
  if (option === "default") {
    // Lazy import cycle avoided by caller passing defaultAdapter in.
    return { name: "default" };
  }

  const base = options?.base ?? process.cwd();
  const req = createRequire(path.join(base, "uniskin-resolve.js"));
  const isPath =
    option.startsWith(".") || path.isAbsolute(option) || /^[a-zA-Z]:[\\/]/.test(option);
  // For bare names prefer the conventional prefixed packages so that
  // `adapter: "daisyui"` finds @uniskin/daisyui rather than the (unrelated)
  // `daisyui` package itself.
  const candidates = isPath
    ? [path.resolve(base, option)]
    : [`@uniskin/${option}`, `uniskin-adapter-${option}`, option];

  // A `.json` path is declarative data: read and validated, never required.
  if (isPath && path.extname(option).toLowerCase() === ".json") {
    return loadAdapterJson(path.resolve(base, option));
  }

  const failures: string[] = [];
  for (const candidate of candidates) {
    let mod: unknown;
    try {
      mod = req(candidate);
    } catch (err) {
      failures.push(`${candidate}: ${describeLoadError(err)}`);
      continue;
    }
    const adapter = (mod as { default?: unknown }).default ?? mod;
    const shapeError = adapterShapeError(adapter);
    if (shapeError === null) {
      // Loading a module executes it — a path adapter outside the project
      // runs third-party code in the build, which should never be silent.
      if (isPath) warnOutsideBase(base, candidate, option);
      return adapter as Adapter;
    }
    // Module resolved but isn't an adapter — keep looking (e.g. the
    // `daisyui` package when asked for the "daisyui" adapter).
    failures.push(`${candidate}: ${shapeError}`);
  }

  throw new Error(
    `[uniskin] Could not resolve adapter "${option}" (base: ${base}):\n` +
      failures.map((f) => `  - ${f}`).join("\n") +
      `\nPass a built-in name ("default", "shadcn", "daisyui", "bootstrap", "flowbite", "radix"), a package name, or a relative path like "./my-adapter.js". ` +
      `Adapters must be created with defineAdapter({ name, tokens, components }).`,
  );
}

/** One-line description of why `require` rejected a candidate. */
function describeLoadError(err: unknown): string {
  const code = (err as NodeJS.ErrnoException | undefined)?.code;
  const message = (err instanceof Error ? err.message : String(err)).split("\n")[0];
  // `require` of an ESM-only module on a Node without require(esm)
  // (< v20.19 / v22.12), of a module using top-level await, or of a `.ts`
  // file without type stripping (< v22.18) lands here — prefix the code so
  // the runtime limitation is unmistakable.
  if (code && code !== "MODULE_NOT_FOUND") return `${code} — ${message}`;
  return message;
}

/**
 * Why a resolved module is not an Adapter — `null` when it is one. Checked
 * before merge so a malformed export fails with a clear message instead of
 * producing half-merged CSS. Field types are validated shallowly; unknown
 * top-level keys are ignored (adapters may carry extra metadata).
 */
function adapterShapeError(value: unknown): string | null {
  if (!isPlainObject(value) || !("name" in value))
    return "resolved, but does not export a uniskin adapter";
  if (typeof value.name !== "string" || value.name.length === 0)
    return 'resolved, but the adapter "name" is missing or not a string';
  const obj = value as Record<string, unknown>;
  // `undefined` record entries are tolerated — `Partial<Record>` makes
  // `{ button: undefined }` a valid "not defined" marker.
  for (const key of ["tokens", "darkTokens"] as const) {
    const v = obj[key];
    if (
      v !== undefined &&
      (!isPlainObject(v) || !Object.values(v).every((x) => x === undefined || typeof x === "string"))
    )
      return `resolved, but "${key}" is not a record of strings`;
  }
  for (const key of ["keyframes", "components"] as const) {
    const v = obj[key];
    if (
      v !== undefined &&
      (!isPlainObject(v) || !Object.values(v).every((x) => x === undefined || isPlainObject(x)))
    )
      return `resolved, but "${key}" is not a record of objects`;
  }
  for (const key of ["rootSelector", "darkRootSelector"] as const) {
    const v = obj[key];
    if (v !== undefined && typeof v !== "string")
      return `resolved, but "${key}" is not a string`;
  }
  return null;
}

/** Nearest ancestor of `dir` holding a package.json — the stylesheet's package. */
function packageRoot(dir: string): string {
  let d = path.resolve(dir);
  for (;;) {
    if (existsSync(path.join(d, "package.json"))) return d;
    const parent = path.dirname(d);
    if (parent === d) return path.resolve(dir);
    d = parent;
  }
}

/**
 * Path adapters resolving outside the stylesheet's package run third-party
 * code in the build — say so. Paths that leave the stylesheet's directory
 * but stay inside the package (`../shared/adapter.js`) are normal monorepo
 * usage and don't warn.
 */
function warnOutsideBase(base: string, resolved: string, option: string): void {
  const rel = path.relative(packageRoot(base), resolved);
  if (!rel.startsWith("..") && !path.isAbsolute(rel)) return;
  console.warn(
    `[uniskin] adapter "${option}" loads code from outside the project:\n` +
      `          ${resolved}\n` +
      `          Adapters execute as build-time code — only load paths you control or have audited.`,
  );
}

export interface WarnOptions {
  /** Print the full detailed list, even for built-in adapters. */
  debug?: boolean;
  /** The adapter ships with uniskin; its fallbacks are intentional. */
  builtin?: boolean;
}

/**
 * Dev-mode notice about vocabulary slots an adapter does not define itself
 * (they fall back to the default style). Quiet for built-in adapters; one
 * summary line for third-party adapters; the full list with `debug`.
 */
export function warnUnsupported(adapter: Adapter, opts: WarnOptions = {}): void {
  const debug = opts.debug === true;
  warnUnknownSlots(adapter);
  if (!debug) {
    if (opts.builtin) return;
    if (adapter.name === "default") return;
    if (process.env.NODE_ENV === "production") return;
  }

  const report = missingCoverage(adapter);
  const missing = report.map((m) =>
    m.whole ? m.component : `${m.component} (${m.slots.join(", ")})`,
  );

  if (missing.length === 0) return;
  if (debug) {
    console.warn(
      `[uniskin] adapter "${adapter.name}" does not define: ${missing.join(", ")}\n` +
        `          → falling back to the default style for these.`,
    );
    return;
  }
  const count = report.reduce((n, m) => n + missingSlotCount(m), 0);
  console.warn(
    `[uniskin] adapter "${adapter.name}": ${count} modifier combinations fall back to the default style (set debug: true to list them)`,
  );
}

const SLOT_KEYS: Record<string, readonly string[]> = {
  intents: INTENTS,
  styles: STYLES,
  sizes: SIZES,
  states: STATES,
};

function isComponentName(name: string): boolean {
  return (VOCABULARY as readonly string[]).includes(name);
}

/**
 * Slot keys outside the closed modifier sets (`styles: { classic: … }`,
 * `states: { invalid: … }`, a misspelt `intent:`) are never emitted. List
 * them so the silent drop is visible. Skipped in production builds.
 *
 * A component outside the vocabulary (a misspelt `buton:`) is listed by its
 * name alone. Its rules are emitted, but under a class nobody uses.
 */
export function unknownSlots(adapter: Adapter): string[] {
  const out: string[] = [];
  for (const [name, def] of Object.entries(adapter.components ?? {})) {
    if (!def) continue;
    if (!isComponentName(name)) {
      out.push(name);
      continue;
    }
    for (const [group, value] of Object.entries(def)) {
      if (group === "base") continue;
      if (group === "variants") {
        for (const key of Object.keys(value ?? {}))
          if (!isVariantName(key)) out.push(`${name}.variants.${key}`);
        continue;
      }
      const allowed = SLOT_KEYS[group];
      if (!allowed) {
        out.push(`${name}.${group}`);
        continue;
      }
      if (!isPlainObject(value)) continue;
      for (const key of Object.keys(value))
        if (!allowed.includes(key)) out.push(`${name}.${group}.${key}`);
    }
  }
  return out;
}

function warnUnknownSlots(adapter: Adapter): void {
  if (process.env.NODE_ENV === "production") return;
  const report = unknownSlots(adapter);
  const components = Object.keys(adapter.components ?? {}).filter(
    (name) => !isComponentName(name) && report.includes(name),
  );
  if (components.length > 0) {
    console.warn(
      `[uniskin] adapter "${adapter.name}" defines components that are not in the vocabulary: ${components.join(", ")}\n` +
        `          → check the spelling; the component names are in docs/vocabulary.md.`,
    );
  }
  const unknown = report.filter((key) => !components.includes(key));
  if (unknown.length === 0) return;
  console.warn(
    `[uniskin] adapter "${adapter.name}" defines slots that are never emitted: ${unknown.join(", ")}\n` +
      `          → valid modifiers: intents ${INTENTS.join("/")}; styles ${STYLES.join("/")}; ` +
      `sizes ${SIZES.join("/")}; states ${STATES.join("/")}; ` +
      `variants take any other lowercase name.`,
  );
}
