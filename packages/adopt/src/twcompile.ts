import { createRequire } from "node:module";
import postcss from "postcss";
import type { CssRuleObject } from "uniskin/adapter";
import { appTailwind3 } from "./tw3.js";

/**
 * Compile Tailwind utility candidates with the *target app's own*
 * Tailwind v3-style config loaded through Tailwind 4's `@config`, then
 * turn the emitted rules back into nested CSS-in-JS objects keyed by
 * candidate.
 *
 * The emitted selector `.<candidate><rest>` becomes the nested selector
 * `&<rest>`, so every variant Tailwind 4 knows how to lower (pseudos,
 * attribute variants, `.dark` scope, group/peer, media queries) carries
 * over mechanically.
 */

/** One emitted rule attributed to a candidate. */
export interface CompiledRule {
  /** Enclosing conditional at-rules, outermost first (e.g. `@media (…)`). */
  atRules: string[];
  /** Nested selector key relative to the slot (e.g. `&:hover`, `&:is(.dark *)`). */
  selector: string;
  /** Declarations, possibly with their own nested rules (e.g. `&::-webkit-scrollbar`). */
  decls: CssRuleObject;
}

export interface CompileOutput {
  /** Candidate class → emitted rules; an empty list means it compiled to nothing. */
  rules: Map<string, CompiledRule[]>;
  /** `@keyframes` bodies collected from plugin/theme output. */
  keyframes: Record<string, CssRuleObject>;
  /** `--tw-*` initial values from Tailwind's universal properties reset. */
  twInit: Record<string, string>;
  /** Theme variables Tailwind 4 emits on `:root` (spacing scale, text sizes, …). */
  themeVars: Record<string, string>;
  /** Top-level rules that matched no candidate (theme blocks, resets). */
  skipped: string[];
}

export interface CompileOptions {
  /** Base directory `@config`/imports resolve from — the app root. */
  base: string;
  /** Absolute path to the app's tailwind.config.*. */
  configPath: string;
  candidates: string[];
}

/**
 * Escape a class name the way CSS.escape (and therefore Tailwind's
 * selector emission) does.
 */
export function escapeClassName(name: string): string {
  let out = "";
  for (let i = 0; i < name.length; i++) {
    const ch = name[i]!;
    const code = ch.codePointAt(0)!;
    if (code === 0) {
      out += "\uFFFD";
      continue;
    }

    const isDigit = code >= 0x30 && code <= 0x39;
    const isWord =
      isDigit ||
      (code >= 0x41 && code <= 0x5a) ||
      (code >= 0x61 && code <= 0x7a) ||
      ch === "-" ||
      ch === "_" ||
      code >= 0x80;
    if ((i === 0 && isDigit) || (i === 1 && isDigit && name[0] === "-")) {
      out += `\\3${ch} `;
      continue;
    }
    if (i === 0 && ch === "-" && name.length === 1) {
      out += `\\${ch}`;
      continue;
    }
    if (isWord) {
      out += ch;
      continue;
    }
    if (code < 0x20 || code === 0x7f) {
      out += `\\${code.toString(16)} `;
      continue;
    }
    out += `\\${ch}`;
  }
  return out;
}

/** Split a selector list on top-level commas (paren/bracket aware). */
export function splitSelectors(selector: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of selector) {
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Declarations + nested rules of a rule-like node as a CssRuleObject. */
function declsOf(node: postcss.Container): CssRuleObject {
  const out: CssRuleObject = {};
  for (const child of node.nodes ?? []) {
    if (child.type === "decl") {
      out[child.prop] = child.important ? `${child.value} !important` : child.value;
    } else if (child.type === "rule") {
      out[child.selector] = declsOf(child);
    } else if (child.type === "atrule") {
      const key = `@${child.name} ${child.params}`.trim();
      out[key] = declsOf(child);
    }
  }
  return out;
}

/** Whether this rule is Tailwind's `--tw-*` properties reset (`*, ::before, …`). */
function isUniversalReset(selector: string): boolean {
  return splitSelectors(selector).some((s) => s === "*");
}

interface TwNode {
  compile: (
    css: string,
    opts: { base: string; onDependency: (p: string) => void },
  ) => Promise<{ build: (candidates: string[]) => string }>;
}

async function buildWithTailwind4(opts: CompileOptions, candidates: string[]): Promise<string> {
  const { compile } = (await import("@tailwindcss/node")) as unknown as TwNode;
  // Resolve Tailwind 4's stylesheet from adopt's own dependency, not from the
  // app root: an app on Tailwind 3 has no `tailwindcss/theme.css`.
  const themeCss = createRequire(import.meta.url).resolve("tailwindcss/theme.css");
  const input =
    `@import ${JSON.stringify(themeCss)};\n` +
    `@config ${JSON.stringify(opts.configPath)};\n` +
    `@tailwind utilities;`;
  const { build } = await compile(input, { base: opts.base, onDependency: () => {} });
  return build(candidates);
}

/** Compile candidates once and attribute every emitted rule back to its class. */
export async function compileUtilityClasses(opts: CompileOptions): Promise<CompileOutput> {
  const candidates = [...new Set(opts.candidates)];
  const tw3 = appTailwind3(opts.base, opts.configPath);
  const css = tw3 ? await tw3.utilities(candidates) : await buildWithTailwind4(opts, candidates);
  return attributeRules(css, candidates);
}

/** Attribute the rules of an emitted stylesheet back to the candidates they style. */
export function attributeRules(css: string, candidates: string[]): CompileOutput {
  const root = postcss.parse(css);

  const rules = new Map<string, CompiledRule[]>(candidates.map((c) => [c, []]));
  const keyframes: Record<string, CssRuleObject> = {};
  const twInit: Record<string, string> = {};
  const skipped: string[] = [];

  const escaped = candidates.map((c) => {
    const sel = `.${escapeClassName(c)}`;
    // The class token ends where a non-word, non-escape, non-dash char does —
    // `.bg-brand` must not match inside `.bg-brand\/10`.
    const re = new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![-\\w\\\\])`);
    return { c, sel, re };
  });

  const themeVars: Record<string, string> = {};
  const handleRule = (rule: postcss.Rule, atRules: string[]) => {
    const parts = splitSelectors(rule.selector);
    let attributed = false;
    for (const { c, sel, re } of escaped) {
      const hits = parts.filter((p) => re.test(p));
      if (hits.length === 0) continue;
      attributed = true;
      const selector = hits.map((p) => p.replace(sel, "&")).join(", ");
      rules.get(c)!.push({ atRules, selector, decls: declsOf(rule) });
    }
    if (!attributed) {
      if (isUniversalReset(rule.selector)) {
        for (const child of rule.nodes ?? []) {
          if (child.type === "decl" && child.prop.startsWith("--tw-"))
            twInit[child.prop] = child.value;
        }
      } else if (parts.includes(":root") || parts.includes(":host")) {
        for (const child of rule.nodes ?? []) {
          if (child.type === "decl" && child.prop.startsWith("--"))
            themeVars[child.prop] = child.value;
        }
      } else {
        skipped.push(rule.selector);
      }
    }
  };

  const walk = (container: postcss.Container, atRules: string[]) => {
    for (const child of container.nodes ?? []) {
      if (child.type === "rule") {
        handleRule(child, atRules);
      } else if (child.type === "atrule") {
        if (child.name === "keyframes") {
          keyframes[child.params] = declsOf(child);
          continue;
        }
        const keep = ["media", "supports", "container", "scope"].includes(child.name);
        const key = `@${child.name} ${child.params}`.trim();
        walk(child, keep ? [...atRules, key] : atRules);
      }
    }
  };
  walk(root, []);

  return { rules, keyframes, twInit, themeVars, skipped };
}

/** Merge `extra` declarations into `into` (later keys win). */
export function mergeDecls(into: CssRuleObject, extra: CssRuleObject): void {
  for (const [key, value] of Object.entries(extra)) {
    const prev = into[key];
    if (prev && typeof prev === "object" && typeof value === "object" && value !== null) {
      mergeDecls(prev, value);
    } else {
      into[key] = value;
    }
  }
}

/** Insert a compiled rule's declarations under its at-rule + selector context. */
export function insertRule(slot: CssRuleObject, rule: CompiledRule, selector?: string): void {
  let node = slot;
  for (const at of rule.atRules) {
    const next = node[at];
    if (next && typeof next === "object") node = next;
    else node = (node[at] = {}) as CssRuleObject;
  }
  const sel = selector ?? rule.selector;
  if (sel === "&") {
    mergeDecls(node, rule.decls);
    return;
  }
  const existing = node[sel];
  if (existing && typeof existing === "object") mergeDecls(existing, rule.decls);
  // copy: the same compiled rule is inserted into several slots and merged into later
  else node[sel] = structuredClone(rule.decls);
}

/** `--tw-*` variable names referenced anywhere in a rule tree. */
export function twVarsUsed(rule: CssRuleObject, into = new Set<string>()): Set<string> {
  for (const value of Object.values(rule)) {
    if (typeof value === "string") {
      for (const m of value.matchAll(/var\(\s*(--tw-[\w-]+)/g)) into.add(m[1]!);
    } else if (value && typeof value === "object") twVarsUsed(value, into);
  }
  return into;
}
