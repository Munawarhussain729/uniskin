import fs from "node:fs";
import postcss from "postcss";
import { createRequire } from "node:module";
import path from "node:path";
import { candidateStylesheets } from "../cssvars.js";
import type { CssRuleObject } from "uniskin/adapter";
import { attributeRules, type CompiledRule, escapeClassName } from "../twcompile.js";
import { appTailwind3, type AppTailwind3 } from "../tw3.js";

/**
 * Build the four stylesheets `check` pages link to:
 *
 * - `base`  — the app's own stylesheets with `@tailwind` directives
 *   removed (CSS variables and custom base rules the components rely on);
 *   linked by the `tw4`/`skin` pages. The `tw3` page gets them from the
 *   app's own pipeline instead.
 * - `tw3`   — the app's real output: its stylesheet run through its own
 *   Tailwind 3 + autoprefixer, resolved from the app's node_modules.
 * - `tw4`   — the migrated output: `@import "tailwindcss"` + the app's
 *   config via `@config`, sources scanned from the app root.
 * - `skin`  — the same TW4 build plus `@plugin uniskin` pointed at the
 *   generated adapter, with every `ui-*` class the cases use inlined.
 *
 * App modules are resolved app-first (`createRequire(appDir)`) so the
 * app's own Tailwind/sass versions drive the compile; adopt's bundled
 * copies are the fallback for apps (and test fixtures) without them.
 */

export interface BuildStylesOptions {
  /** App root. */
  root: string;
  /** Absolute path to the app's tailwind.config.* */
  configPath: string;
  /** Explicit stylesheet path relative to root (--css). */
  css?: string;
  /** Where the generated skin .mjs lives (for `skin` mode). */
  skinPath?: string;
  /** `ui-*` class candidates the skin stylesheet must emit. */
  uiCandidates?: string[];
}

export interface BuiltStyles {
  base: string;
  tw3: string | null;
  tw4: string;
  skin: string | null;
  /** The skin sheet already holds the app's own styles, so `base` is not linked with it. */
  skinHasBase: boolean;
  /** The app's stylesheets other than its Tailwind entry, imported after it. */
  others: string;
  themeClass: string | null;
  notes: string[];
}

interface ResolvedModule {
  path: string;
  source: "app" | "bundled";
}

/** Version of the package a resolved module file belongs to, if found. */
function packageVersionOf(resolvedFile: string): { name?: string; version?: string } {
  let dir = path.dirname(resolvedFile);
  for (let i = 0; i < 12; i++) {
    const pj = path.join(dir, "package.json");
    if (fs.existsSync(pj)) {
      try {
        const p = JSON.parse(fs.readFileSync(pj, "utf8")) as {
          name?: string;
          version?: string;
        };
        return { name: p.name, version: p.version };
      } catch {
        return {};
      }
    }
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return {};
}

/** Resolve a package from the app first, then from adopt itself. */
function resolveAppModule(
  root: string,
  name: string,
  bundledAlias?: string,
  accept?: (pkg: { name?: string; version?: string }) => boolean,
): ResolvedModule | null {
  const appReq = createRequire(path.join(root, "adopt-resolve.cjs"));
  try {
    const p = appReq.resolve(name);
    if (!accept || accept(packageVersionOf(p))) return { path: p, source: "app" };
  } catch {
    /* fall through */
  }
  const ownReq = createRequire(import.meta.url);
  for (const candidate of [bundledAlias, name].filter(
    (n): n is string => n !== undefined,
  )) {
    try {
      const p = ownReq.resolve(candidate);
      if (!accept || accept(packageVersionOf(p))) return { path: p, source: "bundled" };
    } catch {
      /* try next */
    }
  }
  return null;
}

/** sass-compile a stylesheet, resolving `~pkg` imports from the app. */
function compileScss(
  file: string,
  root: string,
  notes: string[],
): string | null {
  const sass = resolveAppModule(root, "sass");
  if (!sass) {
    notes.push(`sass not resolvable — skipped ${path.relative(root, file)}`);
    return null;
  }
  const mod = (createRequire(import.meta.url)(sass.path) ?? null) as {
    compile?: (
      f: string,
      o: { loadPaths?: string[]; importers?: unknown[]; quietDeps?: boolean },
    ) => { css: string };
  } | null;
  if (!mod?.compile) {
    notes.push(`sass loaded without a compile() API — skipped ${file}`);
    return null;
  }
  const req = createRequire(path.join(root, "adopt-resolve.cjs"));
  const tildeImporter = {
    canonicalize(spec: string) {
      if (!spec.startsWith("~")) return null;
      try {
        return new URL(`file://${req.resolve(spec.slice(1))}`);
      } catch {
        return null;
      }
    },
    load(url: URL) {
      return {
        contents: fs.readFileSync(url, "utf8"),
        syntax: "scss" as const,
      };
    },
  };
  try {
    return mod.compile(file, {
      loadPaths: [path.dirname(file), root],
      importers: [tildeImporter],
      quietDeps: true,
    }).css;
  } catch (e) {
    notes.push(
      `sass failed on ${path.relative(root, file)}: ${(e as Error).message.split("\n")[0]}`,
    );
    return null;
  }
}

/** Read a stylesheet to CSS text (sass-compiled when it is .scss). */
function stylesheetCss(file: string, root: string, notes: string[]): string | null {
  if (file.endsWith(".scss")) return compileScss(file, root, notes);
  try {
    return inlineRelativeImports(file, new Set());
  } catch {
    return null;
  }
}

/**
 * A stylesheet with its relative `@import`s written out, ahead of its own
 * rules as Next's css-loader orders them. The compiled text is served from
 * elsewhere, so a path relative to this file would no longer resolve.
 */
function inlineRelativeImports(file: string, seen: Set<string>): string {
  seen.add(path.resolve(file));
  const imported: string[] = [];
  const own = fs.readFileSync(file, "utf8").replace(
    /@import\s+(["'])(\.{1,2}\/[^"']+)\1\s*;/g,
    (statement, _quote, specifier: string) => {
      const target = path.resolve(path.dirname(file), specifier);
      if (!fs.existsSync(target)) return statement;
      if (!seen.has(target)) imported.push(inlineRelativeImports(target, seen));
      return "";
    },
  );
  return [...imported, own].join("\n");
}

/** Remove `@tailwind base/components/utilities/screens;` directives. */
function stripTailwindDirectives(css: string): string {
  return css.replace(/@tailwind\s+[\w-]+\s*;/g, "");
}

/** Discover the app's default `theme-*` class (e.g. `theme: "violet"` → theme-violet). */
export function defaultThemeClass(root: string): string | null {
  const dirs = ["config", "src/config", "lib/config"];
  for (const dir of dirs) {
    const abs = path.join(root, dir);
    if (!fs.existsSync(abs)) continue;
    for (const name of fs.readdirSync(abs).sort()) {
      if (!/\.(ts|tsx|js|mjs)$/.test(name)) continue;
      const src = fs.readFileSync(path.join(abs, name), "utf8");
      const m = /\btheme\s*:\s*["'`]([\w-]+)["'`]/.exec(src);
      if (m) return `theme-${m[1]}`;
    }
  }
  return null;
}

/**
 * The app's non-Tailwind stylesheet content — CSS variables and custom
 * rules — for the `tw4`/`skin` pages to share.
 */
function appBaseCss(
  root: string,
  css: string | undefined,
  notes: string[],
  except?: string,
): string {
  const parts: string[] = [];
  for (const file of candidateStylesheets(root, css)) {
    if (except !== undefined && path.resolve(file) === path.resolve(except)) continue;
    const text = stylesheetCss(file, root, notes);
    if (text === null) continue;
    parts.push(stripTailwindDirectives(text));
  }
  return parts.join("\n");
}

/**
 * The Tailwind entry stylesheet: `--css` when given, otherwise the first
 * candidate whose source holds `@tailwind utilities` (plain CSS or SCSS).
 * Throws when none does — the tw3 baseline needs the app's real entry, and
 * silently serving an unstyled page is the failure this guards against.
 */
function tailwindEntry(root: string, css?: string): string {
  const hasDirective = (file: string) =>
    /@tailwind\s+utilities\b/.test(fs.readFileSync(file, "utf8"));
  if (css) {
    const file = path.resolve(root, css);
    if (!fs.existsSync(file) || !hasDirective(file)) {
      throw new Error(
        `adopt check: ${css} has no "@tailwind utilities" directive — pass the app's Tailwind entry stylesheet with --css`,
      );
    }
    return file;
  }
  const found = candidateStylesheets(root).find((f) => hasDirective(f));
  if (!found) {
    throw new Error(
      `adopt check: no stylesheet under ${root} contains "@tailwind utilities" — pass the app's Tailwind entry with --css`,
    );
  }
  return found;
}

/**
 * An app that declares Tailwind 3 but has another version installed would be
 * scored without its base stylesheet, so every case would differ.
 */
function assertInstalledTailwind(root: string): void {
  const file = path.join(root, "package.json");
  if (!fs.existsSync(file)) return;
  const pkg = JSON.parse(fs.readFileSync(file, "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const declared = pkg.dependencies?.tailwindcss ?? pkg.devDependencies?.tailwindcss;
  if (!declared || !/^[~^]?3\./.test(declared)) return;
  const installed = resolveAppModule(root, "tailwindcss");
  const version = installed?.source === "app" ? packageVersionOf(installed.path).version : undefined;
  if (version?.startsWith("3.")) return;
  throw new Error(
    `adopt check: the app declares tailwindcss ${declared} but ${version ?? "none"} is installed — reinstall its dependencies from the lockfile`,
  );
}

/**
 * The app's own Tailwind 3 pipeline output, or null when unavailable.
 *
 * Tailwind 3 resolves `content` globs against process.cwd(), so the compile
 * runs with cwd set to the app root and restores the caller's cwd after.
 */
async function tw3Css(
  root: string,
  configPath: string,
  entryCss: string | null,
  notes: string[],
): Promise<string | null> {
  const tw3 = resolveAppModule(root, "tailwindcss", "tailwind3", (p) =>
    p.version?.startsWith("3.") === true,
  );
  if (!tw3) {
    notes.push("tailwindcss@3 not resolvable — tw3 mode skipped");
    return null;
  }
  if (entryCss === null) {
    notes.push("stylesheet entry could not be compiled — tw3 mode skipped");
    return null;
  }
  const req = createRequire(import.meta.url);
  type PostcssPlugin = (opts?: unknown) => unknown;
  const ap = resolveAppModule(root, "autoprefixer");
  const postcssPath = resolveAppModule(root, "postcss")!.path;

  const launchCwd = process.cwd();
  process.chdir(root);
  try {
    const plugins: unknown[] = [(req(tw3.path) as PostcssPlugin)(configPath)];
    if (ap) plugins.push((req(ap.path) as PostcssPlugin)());
    else notes.push("autoprefixer not resolvable — tw3 built without it");

    const postcssMod = req(postcssPath) as (
      plugins: unknown[],
    ) => { process: (css: string, opts: { from: string }) => Promise<{ css: string }> };
    const { css } = await postcssMod(plugins).process(entryCss, { from: configPath });
    return css;
  } finally {
    process.chdir(launchCwd);
  }
}

interface TwSource {
  base: string;
  pattern: string;
  negated: boolean;
}

interface TwNode {
  compile: (
    css: string,
    opts: {
      base: string;
      onDependency: (p: string) => void;
      customCssResolver?: (id: string, base: string) => string | undefined;
    },
  ) => Promise<{ build: (candidates: string[]) => string; sources: TwSource[] }>;
}

interface TwOxide {
  Scanner: new (opts: { sources: TwSource[] }) => { scan(): string[] };
}

/**
 * `@import "tailwindcss"` and `tailwindcss/*.css` must come from adopt's own
 * Tailwind 4, never from an app that still has Tailwind 3 installed (its
 * package has no index.css/theme.css, or worse, a different index.css).
 */
const ownRequire = createRequire(import.meta.url);
function tailwindCssResolver(id: string): string | undefined {
  if (id === "tailwindcss") return ownRequire.resolve("tailwindcss/index.css");
  if (id.startsWith("tailwindcss/")) return ownRequire.resolve(id);
  return undefined;
}

/**
 * Compile a stylesheet entry and emit rules for every candidate the
 * `@source` directives cover — `build()` alone only sees the candidates
 * it is handed; source scanning is a separate oxide pass (this is what
 * the `build([])` call missed).
 */
async function tw4Compile(
  root: string,
  source: string,
  extraCandidates: string[] = [],
): Promise<string> {
  const { compile } = (await import("@tailwindcss/node")) as unknown as TwNode;
  const { Scanner } = (await import("@tailwindcss/oxide")) as unknown as TwOxide;
  const { build, sources } = await compile(source, {
    base: root,
    onDependency: () => {},
    customCssResolver: tailwindCssResolver,
  });
  const scanned = sources.length > 0 ? new Scanner({ sources }).scan() : [];
  return build([...new Set([...scanned, ...extraCandidates])]);
}

/**
 * The app's own stylesheet as its Tailwind 3 builds it, minus utilities, for
 * the migrated app's base layer. Tailwind 3 flattens `@layer` and resolves
 * `@apply` by its own rules; handing the source to Tailwind 4 instead would
 * reorder theme variables. Null without Tailwind 3.
 */
async function compatCss(
  root: string,
  configPath: string,
  entryCss: string | null,
): Promise<string | null> {
  const tailwind = appTailwind3(root, configPath);
  if (!tailwind || entryCss === null) return null;
  const sheet = await tw3Css(
    root,
    configPath,
    entryCss.replace(/@tailwind\s+utilities\s*;/g, ""),
    [],
  );
  if (sheet === null) return null;
  const candidates = await sourceCandidates(root);
  const pins = await divergentPins(root, configPath, tailwind, candidates);
  const focus = await focusBorders(sheet, tailwind, candidates);
  const late = pins + focus;
  return (
    `@layer base {\n${tailwind.palette()}\n${sheet}\n}\n` +
    (late ? `@layer utilities {\n${late}}\n` : "")
  );
}

/** Every class token in the app's sources, as Tailwind 4 scans them. */
async function sourceCandidates(root: string): Promise<string[]> {
  const { compile } = (await import("@tailwindcss/node")) as unknown as TwNode;
  const { Scanner } = (await import("@tailwindcss/oxide")) as unknown as TwOxide;
  const { sources } = await compile(`@import "tailwindcss";\n@source ${JSON.stringify(root + "/")};`, {
    base: root,
    onDependency: () => {},
    customCssResolver: tailwindCssResolver,
  });
  return sources.length > 0 ? new Scanner({ sources }).scan() : [];
}

/** A rule tree as CSS text: nested objects are rules, strings are declarations. */
function cssText(decls: CssRuleObject): string {
  return Object.entries(decls)
    .map(([k, v]) => (typeof v === "string" ? `${k}: ${v};` : `${k} {${cssText(v ?? {})}}`))
    .join("");
}

/** One compiled rule of `cls` as standalone CSS, with its at-rule context. */
function ruleCss(cls: string, rule: CompiledRule): string {
  let text = `${rule.selector.replace(/&/g, `.${escapeClassName(cls)}`)} {${cssText(rule.decls)}}`;
  for (const at of [...rule.atRules].reverse()) text = `${at} {${text}}`;
  return text;
}

/**
 * Utilities whose Tailwind 4 output differs from the app's Tailwind 3 output
 * (`rounded-full` is 9999px in 3 and infinity in 4, say), pinned to the Tailwind
 * 3 rules. A migrated app still has these classes at usage sites that the
 * rewrite leaves alone, so the look they had must travel with the stylesheet.
 * Utilities that depend on Tailwind's `--tw-*` variables are left alone: their
 * output needs Tailwind's reset, which a pinned rule does not carry.
 */
export async function divergentPins(
  root: string,
  configPath: string,
  tailwind: AppTailwind3,
  candidates: string[],
): Promise<string> {
  if (candidates.length === 0) return "";
  const tw3Css = await tailwind.utilities(candidates);
  const { compile } = (await import("@tailwindcss/node")) as unknown as TwNode;
  const { build } = await compile(
    `@import "tailwindcss";\n@config ${JSON.stringify(configPath)};\n`,
    { base: root, onDependency: () => {}, customCssResolver: tailwindCssResolver },
  );
  const tw4Css = build(candidates);
  const v3 = attributeRules(tw3Css, candidates).rules;
  const v4 = attributeRules(tw4Css, candidates).rules;
  const signature = (rules: CompiledRule[]) =>
    JSON.stringify(rules.map((r) => [r.atRules, r.selector, r.decls]));
  const pins: string[] = [];
  for (const cls of candidates) {
    const before = v3.get(cls) ?? [];
    if (before.length === 0 || signature(before) === signature(v4.get(cls) ?? [])) continue;
    const text = before.map((r) => ruleCss(cls, r)).join("\n");
    if (text.includes("var(--tw-")) continue;
    pins.push(text);
  }
  return pins.length > 0 ? `${pins.join("\n")}\n` : "";
}

/**
 * In Tailwind 3 a base focus rule such as the forms plugin's
 * `[type='email']:focus` outranks `.border-gray-300`; under Tailwind 4 any
 * utility beats the base layer. Restate those borders for elements that carry
 * a plain border colour class. `:root :where()` weighs one class, so variant
 * classes (`focus:`, `dark:`) still win as they did.
 */
async function focusBorders(
  sheet: string,
  tailwind: AppTailwind3,
  candidates: string[],
): Promise<string> {
  if (candidates.length === 0) return "";
  const { rules } = attributeRules(await tailwind.utilities(candidates), candidates);
  const colours = candidates.filter((cls) =>
    rules.get(cls)?.some((r) => r.atRules.length === 0 && r.selector === "&" && "border-color" in r.decls),
  );
  if (colours.length === 0) return "";
  const classes = colours.map((cls) => `.${escapeClassName(cls)}`).join(", ");
  const out: string[] = [];
  postcss.parse(sheet).walkRules((rule) => {
    if (rule.parent?.type !== "root") return;
    const selectors = rule.selectors.filter((s) => s.includes(":focus") && !/\.[a-zA-Z_-]/.test(s));
    if (selectors.length === 0) return;
    rule.walkDecls("border-color", (d) => {
      out.push(`:root :where(${selectors.join(", ")}):where(${classes}) { border-color: ${d.value}; }\n`);
    });
  });
  return out.join("");
}

/** `compatCss` for the app's discovered (or given) Tailwind entry. */
export async function appCompatCss(
  root: string,
  configPath: string,
  css?: string,
): Promise<string | null> {
  if (!appTailwind3(root, configPath)) return null;
  return compatCss(root, configPath, stylesheetCss(tailwindEntry(root, css), root, []));
}

/** App stylesheets compiled through Tailwind 4, raw when that fails. */
async function compileBase(
  baseRaw: string,
  root: string,
  configPath: string,
  notes: string[],
): Promise<string> {
  let base = baseRaw;
  if (baseRaw.trim()) {
    let src = baseRaw;
    for (let attempt = 0; ; attempt++) {
      try {
        base = await tw4Compile(
          root,
          `@import "tailwindcss/theme.css" layer(theme);\n@config ${JSON.stringify(configPath)};\n${src}`,
        );
        break;
      } catch (e) {
        const msg = (e as Error).message;
        const m = /Cannot apply unknown utility class `([^`]+)`/.exec(msg);
        let stripped = false;
        if (m && attempt < 8) {
          const util = m[1]!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          src = src.replace(/@apply\s+[^;}]*;?/g, (decl) => {
            const tokens = decl.replace(/^@apply/, "").replace(/;$/, "");
            if (!new RegExp(`(^|\\s)${util}(?=\\s|$)`).test(tokens)) return decl;
            notes.push(`base stylesheet: dropped @apply of unknown utility ${m[1]}`);
            stripped = true;
            const kept = tokens
              .replace(new RegExp(`(^|\\s)${util}(?=\\s|$)`), " ")
              .trim();
            return kept ? `@apply ${kept};` : "";
          });
        }
        if (!stripped) {
          notes.push(
            `base stylesheet compile failed, serving raw: ${msg.split("\n")[0]}`,
          );
          base = baseRaw;
          break;
        }
      }
    }
  }
  return base;
}

export async function buildStyles(opts: BuildStylesOptions): Promise<BuiltStyles> {
  const root = opts.root;
  const notes: string[] = [];

  assertInstalledTailwind(root);
  const entryFile = tailwindEntry(root, opts.css);
  const entryCss = stylesheetCss(entryFile, root, notes);
  const tw3 = await tw3Css(root, opts.configPath, entryCss, notes);

  // The tw4/skin pages share a base: the app's stylesheet minus `@tailwind`
  // directives, compiled through Tailwind 4 so `@apply` and `@layer` rules
  // resolve the way a migrated app's own pipeline would emit them. Tailwind 3
  // utilities with no TW4 equivalent (`placeholder:text-opacity-60` and kin)
  // make `@apply` fail — drop just the unknown utility and retry, so one
  // legacy declaration doesn't take the whole base down with it.
  const base = await compileBase(appBaseCss(root, opts.css, notes), root, opts.configPath, notes);

  const others = await compileBase(
    appBaseCss(root, opts.css, notes, entryFile),
    root,
    opts.configPath,
    notes,
  );

  const sourceScan = `@source ${JSON.stringify(root + "/")};`;
  const tw4 = await tw4Compile(
    root,
    `@import "tailwindcss";\n@config ${JSON.stringify(opts.configPath)};\n${sourceScan}`,
  );

  let skin: string | null = null;
  let skinHasBase = false;
  if (opts.skinPath) {
    const uniskin = createRequire(import.meta.url).resolve("uniskin");
    skin = await tw4Compile(
      root,
      `@import "tailwindcss";\n` +
        `@config ${JSON.stringify(opts.configPath)};\n` +
        `@plugin ${JSON.stringify(uniskin)} { adapter: ${JSON.stringify(opts.skinPath)} };\n` +
        `${sourceScan}`,
      opts.uiCandidates ?? [],
    );
    const compat = await compatCss(root, opts.configPath, entryCss);
    if (compat) {
      // Only the Tailwind entry is replaced: other stylesheets stay imported.
      skin += `\n${compat}\n${others}`;
      skinHasBase = true;
    }
  }

  const themeClass = defaultThemeClass(root);
  return { base, tw3, tw4, skin, skinHasBase, others, themeClass, notes };
}
