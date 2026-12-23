import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { defaultAdapter } from "uniskin";
import type { Adapter, ComponentDef, CssRuleObject } from "uniskin/adapter";
import { extractCssVars } from "./cssvars.js";
import { printAdapter } from "./emitAdapter.js";
import type { ComponentModel, ScanResult } from "./model.js";
import {
  assertNoClashes,
  ClashError,
  conditionSelector,
  modifierClass,
  normalizeModifier,
  vocabularyName,
} from "./plan.js";
import { scanApp } from "./scan.js";
import {
  compileUtilityClasses,
  insertRule,
  mergeDecls,
  splitSelectors,
  twVarsUsed,
} from "./twcompile.js";

export interface GenerateOptions {
  dir: string;
  components?: string[];
  name?: string;
  css?: string;
  scan?: ScanResult;
}

export interface GenerateReport {
  adapter: string;
  configPath: string | null;
  twMerge: "app" | "bundled" | "unavailable";
  css: { file: string; light: number; dark: number } | null;
  components: { component: string; slot: string }[];
  skippedComponents: { name: string; reason: string }[];
  uncompiled: { component: string; slot: string; className: string }[];
  unmappedExtras: { component: string; condition: string; classes: string[] }[];
  varGaps: string[];
  keyframes: string[];
  notes: string[];
}

export interface GenerateResult {
  code: string;
  adapter: Adapter;
  report: GenerateReport;
}

const CONFIG_NAMES = [
  "tailwind.config.ts",
  "tailwind.config.js",
  "tailwind.config.mjs",
  "tailwind.config.cjs",
];

export function findTailwindConfig(root: string): string | null {
  for (const name of CONFIG_NAMES) {
    const p = path.join(root, name);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

type TwMerge = (...args: (string | undefined | null | false)[]) => string;

/** The app's own tailwind-merge (same version its cn() uses), else ours. */
function resolveTwMerge(root: string): { merge: TwMerge | null; source: "app" | "bundled" } {
  const req = createRequire(path.join(root, "adopt-resolve.cjs"));
  try {
    const resolved = req.resolve("tailwind-merge");
    const mod = req(resolved) as { twMerge?: TwMerge };
    if (typeof mod.twMerge === "function") return { merge: mod.twMerge, source: "app" };
  } catch {
    /* fall through to bundled */
  }
  try {
    const mod = req("tailwind-merge") as { twMerge?: TwMerge };
    if (typeof mod.twMerge === "function") return { merge: mod.twMerge, source: "bundled" };
  } catch {
    /* fall through */
  }
  try {
    const own = createRequire(import.meta.url);
    const mod = own("tailwind-merge") as { twMerge?: TwMerge };
    if (typeof mod.twMerge === "function") return { merge: mod.twMerge, source: "bundled" };
  } catch {
    /* fall through */
  }
  return { merge: null, source: "bundled" };
}

/** Which state slot a lone attribute/pseudo context maps to. */
const STATE_CONTEXTS: Record<string, string> = {
  "&:disabled": "disabled",
  '&[aria-disabled="true"]': "disabled",
  "&[data-disabled]": "disabled",
  '&[aria-busy="true"]': "loading",
  '&[aria-selected="true"]': "active",
  '&[aria-pressed="true"]': "active",
  '&[data-state="active"]': "active",
  '&[data-state="on"]': "active",
};

/** Route a conditional extra (`cond ? "cls" : ""`) to a slot or context. */
function extraTarget(condition: string): { slot?: string; selector?: string } | null {
  if (/disabled/i.test(condition)) return { slot: "states.disabled" };
  if (/loading|busy/i.test(condition)) return { slot: "states.loading" };
  if (/readonly/i.test(condition)) return { selector: "&:read-only" };
  if (/invalid|error/i.test(condition)) return { selector: '&[aria-invalid="true"]' };
  return null;
}

interface SlotList {
  /** ComponentDef slot path, e.g. `base`, `intents.primary`. */
  key: string;
  /** Extra selector wrap (compound rules, read-only extras). */
  ctx?: string;
  /** Human label for reports. */
  label: string;
  classes: string[];
}

/**
 * Class lists for one component, in cva's application order: the base, then
 * each axis's values in declaration order, then the conditional extras and
 * the compound rules. Every list lands in the base rule (or a native state
 * slot) under a zero-specificity `:where()` condition, so later lists win
 * exactly where tailwind-merge would keep the later class.
 */
function slotClassLists(component: ComponentModel): {
  lists: SlotList[];
  claims: Map<string, { axis: string; value: string }[]>;
  unmappedExtras: { condition: string; classes: string[] }[];
} {
  const lists: SlotList[] = [];
  const claims = new Map<string, { axis: string; value: string }[]>();
  const unmappedExtras: { condition: string; classes: string[] }[] = [];

  const base = [...component.base];
  for (const extra of component.extras) {
    if (extra.condition === null) base.push(...extra.classes);
  }
  lists.push({ key: "base", label: "base", classes: base });

  for (const axis of component.axes) {
    for (const [value, classes] of Object.entries(axis.values)) {
      const name = normalizeModifier(`${axis.name}-${value}`);
      const list = claims.get(name) ?? [];
      list.push({ axis: axis.name, value });
      claims.set(name, list);
      if (classes.length === 0) continue;
      const isDefault = component.defaults[axis.name] === value;
      // A default applies only while no other value of its axis is selected;
      // a non-default applies when its own class is present.
      const cond = isDefault
        ? conditionSelector(component, axis.name, value)
        : `.${modifierClass(component, axis.name, value)}`;
      if (cond === "") {
        lists[0]!.classes.push(...classes);
        continue;
      }
      lists.push({
        key: "base",
        ctx: `&:where(${cond})`,
        label: `${axis.name}=${value}${isDefault ? " (default)" : ""}`,
        classes: [...classes],
      });
    }
  }

  const axisOrder = component.axes.map((a) => a.name);
  for (const rule of component.compounds) {
    const conditioned = axisOrder.filter((a) => rule.when[a] !== undefined);
    if (conditioned.length === 0 || rule.classes.length === 0) continue;
    const cond = conditioned
      .map((a) => conditionSelector(component, a, rule.when[a]!))
      .join("");
    lists.push({
      key: "base",
      ctx: `&:where(${cond})`,
      label: `compound ${conditioned.map((a) => `${a}=${rule.when[a]}`).join("+")}`,
      classes: [...rule.classes],
    });
  }

  for (const extra of component.extras) {
    if (extra.condition === null || extra.classes.length === 0) continue;
    const target = extraTarget(extra.condition);
    if (!target) {
      unmappedExtras.push({ condition: extra.condition, classes: extra.classes });
      continue;
    }
    if (target.slot) {
      lists.push({ key: target.slot, label: target.slot, classes: [...extra.classes] });
    } else {
      lists.push({
        key: "base",
        ctx: target.selector,
        label: `base ${target.selector}`,
        classes: [...extra.classes],
      });
    }
  }

  return { lists, claims, unmappedExtras };
}

function setPath(def: ComponentDef, key: string): CssRuleObject {
  const [group, name] = key.split(".") as [string, string?];
  if (group === "base") return (def.base ??= {});
  const rec = (def as unknown as Record<string, Record<string, CssRuleObject> | undefined>)[
    group
  ] ??= {};
  return (rec[name!] ??= {});
}

/** deepMerge equivalent (override wins per leaf); kept local to avoid public API drift. */
function deepMerge(base: CssRuleObject, override: CssRuleObject): CssRuleObject {
  const out: CssRuleObject = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const prev = out[key];
    out[key] =
      prev && typeof prev === "object" && value && typeof value === "object"
        ? deepMerge(prev, value)
        : value;
  }
  return out;
}

/** Declarations a reset may fall back to, in priority order per state. */
interface ResetLevels {
  rest: CssRuleObject[];
  hover: CssRuleObject[];
}

const NO_LEVELS: ResetLevels = { rest: [], hover: [] };

/**
 * A rule tree where every inherited declaration is reset. `revert-layer`
 * rolls back to the layer below ours (Tailwind's base layer, where preflight
 * lives), not to the browser's user-agent style that plain `revert` reaches
 * past preflight to. A reset takes the first declared value in its levels
 * (slot, then base, then the default colour gate) before falling back to
 * `revert-layer`. Pseudo-elements are separate boxes and inherit none.
 */
function revertSkeleton(rule: CssRuleObject, levels: ResetLevels, inHover = false): CssRuleObject {
  const out: CssRuleObject = {};
  for (const [key, value] of Object.entries(rule)) {
    if (value && typeof value === "object") {
      const child: ResetLevels = key.includes("::") ? NO_LEVELS : levels;
      out[key] = revertSkeleton(value, child, inHover || key.includes(":hover"));
    } else {
      const chain = inHover ? levels.hover : levels.rest;
      const found = chain.find((level) => typeof level[key] === "string");
      out[key] = found ? (found[key] as string) : "revert-layer";
    }
  }
  return out;
}

/**
 * The default colour gate's declarations (`&:where(:not(...))` in base, and
 * its `:hover` form under `@media (hover: hover)`), which a ported slot that
 * sets no colour inherits. Keyed by property, first declaration wins.
 */
function gatedDeclarations(own: CssRuleObject, hover: boolean): CssRuleObject {
  const out: CssRuleObject = {};
  // Hover declarations sit in nested @supports blocks that come after the
  // plain fallback, so the last one wins; rest declarations take the first.
  const take = (rule: CssRuleObject) => {
    for (const [prop, value] of Object.entries(rule)) {
      if (typeof value === "string") {
        if (hover || out[prop] === undefined) out[prop] = value;
      } else if (value && typeof value === "object") take(value as CssRuleObject);
    }
  };
  for (const [key, value] of Object.entries(own)) {
    if (!value || typeof value !== "object") continue;
    if (!hover && key.startsWith("&:where(:not(")) take(value as CssRuleObject);
    if (hover && key === "@media (hover: hover)") {
      for (const [inner, rule] of Object.entries(value as CssRuleObject)) {
        if (inner.startsWith("&:where(:not(") && rule && typeof rule === "object") take(rule as CssRuleObject);
        if (rule && typeof rule === "object" && inner.startsWith("@supports")) {
          for (const [deep, r2] of Object.entries(rule as CssRuleObject)) {
            if (deep.startsWith("&:where(:not(") && r2 && typeof r2 === "object") take(r2 as CssRuleObject);
          }
        }
      }
    }
  }
  return out;
}

function topLevelStrings(rule: CssRuleObject | undefined): CssRuleObject {
  const out: CssRuleObject = {};
  for (const [key, value] of Object.entries(rule ?? {})) if (typeof value === "string") out[key] = value;
  return out;
}

/**
 * The default theme fills every slot the adapter does not redefine; for a
 * ported component that fallback would inject foreign styling. Emit
 * `revert` for each default declaration our slot does not itself set.
 */
function neutralize(def: ComponentDef, vocab: keyof NonNullable<Adapter["components"]>): ComponentDef {
  const dflt = defaultAdapter.components?.[vocab] as ComponentDef | undefined;
  if (!dflt) return def;
  // Every value's style lives in base or the native state slots; the default
  // theme's intent/style/size/variant modifiers never match a skin class.
  const own = def.base ?? {};
  const ownStrings = topLevelStrings(own);
  const gatedRest = gatedDeclarations(own, false);
  const gatedHover = gatedDeclarations(own, true);
  const out: ComponentDef = {};
  for (const group of ["base", "states"] as const) {
    if (group === "base") {
      const b = dflt.base;
      const o = def.base;
      if (!b && !o) continue;
      const levels = { rest: [ownStrings], hover: [ownStrings] };
      out.base = deepMerge(b ? revertSkeleton(b, levels) : {}, o ?? {});
      continue;
    }
    const ours = def[group] as Record<string, CssRuleObject> | undefined;
    const base = dflt[group] as Record<string, CssRuleObject> | undefined;
    const names = new Set([...Object.keys(base ?? {}), ...Object.keys(ours ?? {})]);
    if (names.size === 0) continue;
    const rec: Record<string, CssRuleObject> = {};
    for (const n of [...names].sort()) {
      const b = base?.[n];
      const o = ours?.[n];
      // A slot's rest falls back to its own value, then the base's, then the
      // colour gate's; its hover skips its own rest value, as the app's does.
      const levels = {
        rest: [topLevelStrings(o), ownStrings, gatedRest],
        hover: [ownStrings, gatedHover, gatedRest],
      };
      rec[n] = deepMerge(b ? revertSkeleton(b, levels) : {}, o ?? {});
    }
    (out as Record<string, unknown>)[group] = rec;
  }
  return out;
}

/** Rewrite `animation`/`animation-name` references to the `ui-` keyframe prefix. */
function rewireAnimations(rule: CssRuleObject, names: string[]): void {
  for (const [key, value] of Object.entries(rule)) {
    if (value && typeof value === "object") {
      rewireAnimations(value, names);
    } else if (
      typeof value === "string" &&
      (key === "animation" || key === "animation-name")
    ) {
      let v = value;
      for (const name of names) {
        v = v.replace(new RegExp(`(^|[\\s,])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=[\\s,;]|$)`, "g"), `$1ui-${name}`);
      }
      rule[key] = v;
    }
  }
}

/** Every rule object in a component definition (base + each named slot). */
function* slotRules(def: ComponentDef): Generator<CssRuleObject> {
  if (def.base) yield def.base;
  for (const group of ["intents", "styles", "sizes", "states", "variants"] as const) {
    for (const r of Object.values(def[group] ?? {})) if (r) yield r;
  }
}

/** `var(--x)` names used but defined nowhere — they resolve from the app's own styles. */
function findVarGaps(components: Record<string, ComponentDef>, known: Set<string>): string[] {
  const used = new Set<string>();
  const visit = (rule: CssRuleObject) => {
    for (const [k, v] of Object.entries(rule)) {
      if (k.startsWith("--")) used.add(k);
      if (typeof v === "string") {
        for (const m of v.matchAll(/var\(\s*(--[\w-]+)/g)) used.add(m[1]!);
      } else if (v) visit(v);
    }
  };
  for (const def of Object.values(components)) {
    for (const slot of slotRules(def)) visit(slot);
  }

  return [...used].filter((v) => !known.has(v)).sort();
}

/** Turn a scan + the app's Tailwind config into a defineAdapter skin. */
export async function generate(opts: GenerateOptions): Promise<GenerateResult> {
  const root = path.resolve(opts.dir);
  const scan = opts.scan ?? scanApp(root, { components: opts.components });
  const name =
    opts.name ??
    (JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")) as { name?: string })
      .name ??
    "app";

  const report: GenerateReport = {
    adapter: name,
    configPath: null,
    twMerge: "unavailable",
    css: null,
    components: [],
    skippedComponents: [],
    uncompiled: [],
    unmappedExtras: [],
    varGaps: [],
    keyframes: [],
    notes: [],
  };

  const configPath = findTailwindConfig(root);
  if (!configPath)
    throw new Error(`adopt generate: no tailwind.config.* found under ${root}`);
  report.configPath = path.relative(root, configPath);

  const { merge, source } = resolveTwMerge(root);
  report.twMerge = merge ? source : "unavailable";
  const applyMerge = (classes: string[]): string[] => {
    if (!merge) return classes;
    const out = merge(classes.join(" "));
    return out ? out.split(/\s+/).filter(Boolean) : [];
  };

  const vars = extractCssVars(root, opts.css);
  if (vars) {
    report.css = {
      file: vars.file,
      light: Object.keys(vars.light).length,
      dark: Object.keys(vars.dark).length,
    };
  } else {
    report.notes.push("no stylesheet with :root/.dark variables found (pass --css)");
  }

  // Assemble every slot's class list first so all candidates compile in one pass.
  const planned = scan.components.map((component) => {
    const vocab = vocabularyName(component);
    if (!vocab) {
      report.skippedComponents.push({
        name: component.name,
        reason: `"${component.name.toLowerCase()}" is not in the uniskin vocabulary`,
      });
      return null;
    }
    const { lists, claims, unmappedExtras } = slotClassLists(component);
    for (const e of unmappedExtras)
      report.unmappedExtras.push({ component: component.name, ...e });
    assertNoClashes(component.name, claims);
    for (const list of lists) list.classes = applyMerge(list.classes);
    return { component, vocab, lists };
  });
  const kept = planned.filter((p): p is NonNullable<typeof p> => p !== null);

  const allCandidates = [...new Set(kept.flatMap((p) => p.lists.flatMap((l) => l.classes)))];
  const compiled = await compileUtilityClasses({ base: root, configPath, candidates: allCandidates });

  const components: Record<string, ComponentDef> = {};
  for (const { component, vocab, lists } of kept) {
    const def: ComponentDef = {};
    for (const list of lists) {
      const slot = setPath(def, list.key);
      for (const cls of list.classes) {
        const rules = compiled.rules.get(cls) ?? [];
        if (rules.length === 0) {
          report.uncompiled.push({
            component: component.name,
            slot: list.label,
            className: cls,
          });
          continue;
        }
        for (const rule of rules) {
          const state =
            list.key === "base" && rule.atRules.length === 0
              ? STATE_CONTEXTS[rule.selector]
              : undefined;
          if (state) {
            // the states slot already implies the state; only the condition is nested
            const stateRule = setPath(def, `states.${state}`);
            if (list.ctx) mergeDecls((stateRule[list.ctx] ??= {}) as CssRuleObject, rule.decls);
            else mergeDecls(stateRule, rule.decls);
            continue;
          }
          const selector = list.ctx
            ? splitSelectors(rule.selector)
                .map((s) => `${list.ctx}${s.replace(/^&/, "")}`)
                .join(", ")
            : undefined;
          insertRule(slot, rule, selector);
        }
      }
    }

    // Tailwind's utility output references --tw-* vars its own universal
    // reset initializes; seed the used ones on the component itself.
    const used = new Set<string>();
    for (const slot of slotRules(def)) twVarsUsed(slot, used);
    const init: CssRuleObject = {};
    for (const v of [...used].sort()) if (compiled.twInit[v] !== undefined) init[v] = compiled.twInit[v]!;
    if (Object.keys(init).length > 0) def.base = { ...init, ...(def.base ?? {}) };

    components[vocab] = neutralize(def, vocab);
    report.components.push({ component: component.name, slot: vocab });
  }

  // Keyframes referenced by animation declarations get ported and re-prefixed.
  const usedKf = new Set<string>();
  const scanAnims = (rule: CssRuleObject) => {
    for (const [k, v] of Object.entries(rule)) {
      if (v && typeof v === "object") scanAnims(v);
      else if (typeof v === "string" && (k === "animation" || k === "animation-name")) {
        for (const name of Object.keys(compiled.keyframes)) {
          if (new RegExp(`(^|[\\s,])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=[\\s,;]|$)`).test(v))
            usedKf.add(name);
        }
      }
    }
  };
  for (const def of Object.values(components)) {
    for (const slot of slotRules(def)) scanAnims(slot);
  }
  const keyframes: Record<string, CssRuleObject> = {};
  for (const name of [...usedKf].sort()) {
    keyframes[name] = compiled.keyframes[name]!;
    for (const def of Object.values(components)) {
      for (const slot of slotRules(def)) rewireAnimations(slot, [name]);
    }
  }
  report.keyframes = [...usedKf].sort();

  const adapter: Adapter = { name, components: components as Adapter["components"] };
  if (vars) {
    if (Object.keys(vars.light).length > 0) adapter.tokens = vars.light;
    adapter.darkTokens = vars.dark;
    if (Object.keys(vars.dark).length > 0) adapter.darkRootSelector = ".dark";
  } else {
    adapter.darkTokens = {}; // never inherit the default theme's dark tokens
  }
  if (usedKf.size > 0) adapter.keyframes = keyframes;

  const known = new Set([
    ...Object.keys(vars?.light ?? {}),
    ...Object.keys(vars?.dark ?? {}),
    ...Object.keys(defaultAdapter.tokens ?? {}),
  ]);
  const gaps = findVarGaps(components, known).filter(
    (v) => !v.startsWith("--tw-") && !v.startsWith("--ui-"),
  );
  report.varGaps = gaps.filter((v) => compiled.themeVars[v] === undefined);
  const twProvided = gaps.filter((v) => compiled.themeVars[v] !== undefined);
  if (twProvided.length > 0)
    report.notes.push(
      `Tailwind theme vars used: ${twProvided.join(", ")} (emitted by the consumer's Tailwind 4 build)`,
    );

  return { code: printAdapter(adapter), adapter, report };
}

export { ClashError };
