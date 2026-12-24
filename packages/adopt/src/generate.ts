import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { defaultAdapter } from "uniskin";
import type { Adapter, ComponentDef, ComponentName, CssRuleObject } from "uniskin/adapter";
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
  type CompiledRule,
  insertRule,
  mergeDecls,
  splitSelectors,
  twVarsUsed,
} from "./twcompile.js";

export interface GenerateOptions {
  dir: string;
  components?: string[];
  vocabulary?: Record<string, ComponentName>;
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

interface SlotList {
  /** ComponentDef slot path, e.g. `base`, `intents.primary`. */
  key: string;
  /** Extra selector wrap (compound rules, read-only extras). */
  ctx?: string;
  /** The axis values this list applies under (none for the base). */
  when?: Record<string, string>;
  /** Selector for `when`, without the wrapping `&:where()`. */
  cond?: string;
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
/**
 * Conditions of the later lists whose classes make the app's tailwind-merge
 * drop `cls` without replacing what it styles (`bg-opacity-10` removing
 * `bg-primary`, say). Where the later class sets the same properties, the
 * cascade already resolves it and no condition is needed.
 */
function droppedBy(
  cls: string,
  list: SlotList,
  later: SlotList[],
  merge: TwMerge,
  rules: Map<string, CompiledRule[]>,
): string[] {
  const properties = (c: string) =>
    (rules.get(c) ?? []).flatMap((r) =>
      Object.keys(r.decls).map((p) => `${r.atRules.join(" ")}|${r.selector}|${p}`),
    );
  const own = properties(cls);
  const out = new Set<string>();
  for (const other of later) {
    const exclusive = Object.entries(other.when ?? {}).some(
      ([axis, value]) => list.when?.[axis] !== undefined && list.when[axis] !== value,
    );
    if (exclusive || !other.cond) continue;
    if (merge(`${cls} ${other.classes.join(" ")}`).split(" ").includes(cls)) continue;
    const replaced = new Set(other.classes.flatMap(properties));
    if (own.some((p) => !replaced.has(p))) out.add(other.cond);
  }
  return [...out];
}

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
        when: { [axis.name]: value },
        cond,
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
      when: Object.fromEntries(conditioned.map((a) => [a, rule.when[a]!])),
      cond,
      label: `compound ${conditioned.map((a) => `${a}=${rule.when[a]}`).join("+")}`,
      classes: [...rule.classes],
    });
  }

  // Conditional classes the component adds itself are its own logic: they
  // stay on the element after a rewrite, so the skin does not take them over.
  for (const extra of component.extras) {
    if (extra.condition !== null && extra.classes.length > 0)
      unmappedExtras.push({ condition: extra.condition, classes: extra.classes });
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

/**
 * Every ported declaration sits under this wrapper. `:not(#_)` matches any
 * element but carries id specificity, so the app's rules beat the default
 * theme's hover, focus and attribute rules while keeping their own relative
 * order. Consumer utilities still win: they are in a later layer.
 */
export const PORTED = "&:not(#_)";

/**
 * A rule tree where every default-theme declaration is reset. `revert-layer`
 * rolls back to the layer below ours (Tailwind's base layer, where preflight
 * lives), not to the browser's user-agent style that plain `revert` reaches
 * past preflight to.
 */
function revertSkeleton(rule: CssRuleObject): CssRuleObject {
  const out: CssRuleObject = {};
  for (const [key, value] of Object.entries(rule)) {
    out[key] = value && typeof value === "object" ? revertSkeleton(value) : "revert-layer";
  }
  return out;
}

/**
 * The default theme fills every slot the adapter does not redefine; for a
 * ported component that fallback would inject foreign styling. Emit
 * `revert` for each default declaration our slot does not itself set.
 */
/**
 * Conditional at-rules after plain ones, narrowest breakpoint first, as
 * Tailwind orders its output: `md:items-center` must beat `items-start`
 * whichever the class string names first.
 */
export function atRulesLast(rule: CssRuleObject): CssRuleObject {
  const width = (key: string) => Number(/(?:min-width:|width >=)\s*([\d.]+)/.exec(key)?.[1] ?? 0);
  const entries = Object.entries(rule);
  return Object.fromEntries([
    ...entries.filter(([k]) => !k.startsWith("@")),
    ...entries.filter(([k]) => k.startsWith("@")).sort(([a], [b]) => width(a) - width(b)),
  ]);
}

function neutralize(def: ComponentDef, vocab: keyof NonNullable<Adapter["components"]>): ComponentDef {
  const dflt = defaultAdapter.components?.[vocab] as ComponentDef | undefined;
  if (!dflt) return def;
  // Every value's style lives in base or the native state slots; the default
  // theme's intent/style/size modifiers never match a skin class.
  const merged = (reset: CssRuleObject | undefined, ours: CssRuleObject | undefined) => ({
    ...(reset ? revertSkeleton(reset) : {}),
    ...(ours ? { [PORTED]: atRulesLast(ours) } : {}),
  });
  const out: ComponentDef = {};
  if (dflt.base || def.base) out.base = merged(dflt.base, def.base);
  const names = new Set([...Object.keys(dflt.states ?? {}), ...Object.keys(def.states ?? {})]);
  for (const n of [...names].sort()) {
    const key = n as keyof NonNullable<ComponentDef["states"]>;
    (out.states ??= {})[key] = merged(dflt.states?.[key], def.states?.[key]);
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
  const scan =
    opts.scan ?? scanApp(root, { components: opts.components, vocabulary: opts.vocabulary });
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
        reason: component.vocabNote ?? "no uniskin vocabulary word",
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
    for (const [index, list] of lists.entries()) {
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
        const nots = merge ? droppedBy(cls, list, lists.slice(index + 1), merge, compiled.rules) : [];
        const ctx =
          list.ctx || nots.length
            ? `${list.ctx ?? "&"}${nots.map((c) => `:not(:where(${c}))`).join("")}`
            : undefined;
        for (const rule of rules) {
          const state =
            list.key === "base" && rule.atRules.length === 0
              ? STATE_CONTEXTS[rule.selector]
              : undefined;
          if (state) {
            // the states slot already implies the state; only the condition is nested
            const stateRule = setPath(def, `states.${state}`);
            if (ctx) mergeDecls((stateRule[ctx] ??= {}) as CssRuleObject, rule.decls);
            else mergeDecls(stateRule, rule.decls);
            continue;
          }
          const selector = ctx
            ? splitSelectors(rule.selector)
                .map((s) => `${ctx}${s.replace(/^&/, "")}`)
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
