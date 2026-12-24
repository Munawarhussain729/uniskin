import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { RenderCase } from "../cases.js";
import type { ComponentModel } from "../model.js";

/**
 * Bundle the real component files into one browser page per render mode
 * with esbuild. The generated entry imports each scanned component by
 * absolute path, so the component's own imports resolve from the app's
 * node_modules — React is deduped to the app's copy the same way.
 * Imports that cannot resolve at all are stubbed and reported.
 */

export interface BundleResult {
  /** Absolute path of the emitted bundle. */
  entryJs: string;
  /** Extra CSS emitted by esbuild for component-level `import "./x.css"`. */
  extraCss: string[];
  /** Import specifiers that were stubbed (with why). */
  stubs: { specifier: string; importer: string; names: string[] }[];
}

export interface BundleOptions {
  root: string;
  cases: RenderCase[];
  components: ComponentModel[];
  /** Directory the generated entry + bundle go in. */
  buildDir: string;
  /** `theme-*` class applied to every section (app default theme). */
  themeClass: string | null;
}

/** JSONC → JSON: strip comments + trailing commas (tsconfig tolerates both). */
function jsonc(text: string): unknown {
  const clean = text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|\s)\/\/[^\n]*/g, "$1")
    .replace(/,(\s*[}\]])/g, "$1");
  return JSON.parse(clean);
}

interface PathAlias {
  /** e.g. `@/*` → prefix `@/`; exact keys have no `*`. */
  match: string;
  targets: string[];
}

/** `compilerOptions.paths` (baseUrl-relative), following `extends` once per level. */
function tsconfigPaths(root: string): PathAlias[] {
  const aliases: PathAlias[] = [];
  const seen = new Set<string>();
  const read = (file: string) => {
    if (seen.has(file) || !fs.existsSync(file)) return;
    seen.add(file);
    let cfg: { compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> }; extends?: string };
    try {
      cfg = jsonc(fs.readFileSync(file, "utf8")) as typeof cfg;
    } catch {
      return;
    }
    const dir = path.dirname(file);
    const base = cfg.compilerOptions?.baseUrl
      ? path.resolve(dir, cfg.compilerOptions.baseUrl)
      : dir;
    for (const [key, targets] of Object.entries(cfg.compilerOptions?.paths ?? {})) {
      aliases.push({
        match: key,
        targets: targets.map((t) => path.resolve(base, t)),
      });
    }
    const ext = cfg.extends;
    if (typeof ext === "string") {
      const rel = ext.startsWith(".") ? path.resolve(dir, ext) : null;
      if (rel) read(rel.endsWith(".json") ? rel : `${rel}.json`);
    }
  };
  for (const name of ["tsconfig.json", "jsconfig.json"]) read(path.join(root, name));
  return aliases;
}

/** Resolve `react`, `react-dom` etc. app-first so the bundle uses one copy. */
function resolveAppFirst(root: string, specifier: string): string | null {
  const appReq = createRequire(path.join(root, "adopt-resolve.cjs"));
  try {
    return appReq.resolve(specifier);
  } catch {
    /* fall through */
  }
  try {
    return createRequire(import.meta.url).resolve(specifier);
  } catch {
    return null;
  }
}

const RUNTIME_PACKAGES = [
  "react",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "react-dom",
  "react-dom/client",
];

/** Named + default imports of `spec` inside `importerFile` (regex-level). */
function importedNames(spec: string, importerFile: string): { names: string[]; hasDefault: boolean } {
  const names = new Set<string>();
  let hasDefault = false;
  if (!fs.existsSync(importerFile)) return { names: [], hasDefault };
  const src = fs.readFileSync(importerFile, "utf8");
  const esc = spec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `import\\s+([^'";]*?)\\s+from\\s*["']${esc}["']|import\\s*\\(\\s*["']${esc}["']`,
    "g",
  );
  for (const m of src.matchAll(re)) {
    const clause = m[1];
    if (clause === undefined) {
      hasDefault = true; // dynamic import()
      continue;
    }
    const ns = /\*\s+as\s+([\w$]+)/.exec(clause);
    if (ns) continue; // namespace import reads the module object itself
    const brace = /\{([^}]*)\}/.exec(clause);
    if (brace) {
      for (const part of brace[1]!.split(",")) {
        const name = part.trim().split(/\s+as\s+/).pop()?.trim();
        if (name) names.add(name);
      }
    }
    const head = clause.replace(/\{[^}]*\}/, "").replace(/,$/, "").trim();
    if (head && !head.startsWith("*")) hasDefault = true;
  }
  return { names: [...names].sort(), hasDefault };
}

function stubSource(names: string[], hasDefault: boolean): string {
  const lines = [
    `const stub = new Proxy(function () {}, {`,
    `  get: (t, k) => (k === "then" || k === Symbol.toPrimitive ? undefined : stub),`,
    `  has: () => true,`,
    `  apply: () => "",`,
    `  construct: () => stub,`,
    `});`,
    ...(hasDefault || names.length === 0 ? [`export default stub;`] : []),
    ...names.map((n) => `export const ${n} = stub;`),
  ];
  return lines.join("\n");
}

/** Every class the generated skin takes over; conditional extras stay. */
export function replacedClasses(c: ComponentModel): string[] {
  return [
    ...new Set([
      ...c.base,
      ...c.axes.flatMap((a) => Object.values(a.values).flat()),
      ...c.compounds.flatMap((r) => r.classes),
      ...c.extras.filter((e) => e.condition === null).flatMap((e) => e.classes),
    ]),
  ];
}

function entrySource(root: string, components: ComponentModel[], themeClass: string | null): string {
  const imports = components
    .map((c, i) => `import * as C${i} from ${JSON.stringify(path.resolve(root, c.file))};`)
    .join("\n");
  const map = components
    .map((c, i) => `${JSON.stringify(c.name)}: C${i}[${JSON.stringify(c.name)}]`)
    .join(", ");
  return `import * as React from "react";
import { createRoot } from "react-dom/client";
import { CASES } from "./cases.mjs";
${imports}

const COMPONENTS = { ${map} };
const THEME_CLASS = ${JSON.stringify(themeClass ?? "")};
const REPLACED = ${JSON.stringify(Object.fromEntries(components.map((c) => [c.name, replacedClasses(c)])))};
const SECTIONS = [
  ["light", "", "ltr"],
  ["light", "", "rtl"],
  ["dark", "dark", "ltr"],
  ["dark", "dark", "rtl"],
];

// One broken case (e.g. a stubbed import the component calls at render)
// must not take down the whole page — the cell degrades to an error
// marker and its captures are simply absent.
class CellBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return <div className="adopt-cell-error">{String(this.state.error)}</div>;
    }
    return this.props.children;
  }
}

// Element creation happens in the render of the child, so an unknown or
// broken component type is caught by CellBoundary instead of the whole page.
function Target({ Comp, props, kids }) {
  return <Comp {...props}>{kids}</Comp>;
}

function Cell({ c }) {
  const Comp = COMPONENTS[c.component];
  const props = { ...c.props };
  props.className = [props.className, "adopt-target"].filter(Boolean).join(" ");
  const kids =
    c.children === undefined ? undefined
    : c.childIsElement ? <span>{c.children}</span>
    : c.children;
  return (
    <div className="adopt-cell" data-case-id={c.id} data-case-state={c.state}>
      <div className="adopt-cell-label">{c.id} {c.desc}</div>
      <CellBoundary><Target Comp={Comp} props={props} kids={kids} /></CellBoundary>
    </div>
  );
}

// Each capture job loads one section and one slice of cases (query params),
// so a page never holds the whole matrix. No params renders everything.
const QUERY = new URLSearchParams(location.search);
const ONLY_SECTION = QUERY.get("section");
const CASE_FROM = Number(QUERY.get("from") ?? 0);
const CASE_TO = Number(QUERY.get("to") ?? CASES.length);
const PAGE_CASES = CASES.slice(CASE_FROM, CASE_TO);

function App() {
  React.useEffect(() => {
    if (document.documentElement.dataset.mode === "skin") {
      const byId = new Map(CASES.map((c) => [c.id, c]));
      for (const cell of document.querySelectorAll("[data-case-id]")) {
        const cs = byId.get(cell.dataset.caseId);
        const el = cell.querySelector(".adopt-target");
        if (!el || !cs) continue;
        // Swap only what the skin replaces, as a rewrite would: classes the
        // component adds outside its cva definition stay on the element.
        // A class passed in by the usage stays, even when cva declares it too.
        const passed = new Set(cs.skinClasses.filter((k) => !k.startsWith("ui-")));
        const replaced = new Set(REPLACED[cs.component].filter((k) => !passed.has(k)));
        const kept = (el.getAttribute("class") ?? "").split(/\\s+/).filter((k) => k && !replaced.has(k));
        el.setAttribute("class", [...new Set([...cs.skinClasses.filter((k) => k.startsWith("ui-")), ...kept])].join(" "));
      }
    }
    document.documentElement.dataset.rendered = "1";
  }, []);
  return SECTIONS.filter(([theme, , dir]) => !ONLY_SECTION || theme + "-" + dir === ONLY_SECTION).map(([theme, cls, dir]) => (
    <section key={theme + dir} className={["adopt-section", cls, THEME_CLASS].filter(Boolean).join(" ")} dir={dir} data-section={theme + "-" + dir}>
      <h2 className="adopt-section-label">{theme} · {dir}</h2>
      <div className="adopt-grid">
        {PAGE_CASES.map((c) => <Cell key={c.id} c={c} />)}
      </div>
    </section>
  ));
}

createRoot(document.getElementById("root")).render(<App />);
`;
}

const PAGE_CSS = `/* Captures must be stable: no mid-transition or mid-animation values. */
*, *::before, *::after { transition: none !important; animation: none !important; }
.adopt-section { padding: 12px; }
.adopt-section.dark { background: hsl(var(--background, 0 0% 12%)); }
.adopt-section-label { font: 600 11px/1.4 ui-monospace, monospace; color: #999; margin: 0 0 4px; }
.adopt-grid { display: flex; flex-wrap: wrap; gap: 6px; }
.adopt-cell { border: 1px dashed #ccc; padding: 14px 16px; }
.adopt-cell-label { font: 10px/1.5 ui-monospace, monospace; color: #888; margin-bottom: 8px; white-space: nowrap; }
.adopt-cell-error { font: 10px/1.5 ui-monospace, monospace; color: #b91c1c; max-width: 340px; white-space: pre-wrap; }
`;

export async function bundleCases(opts: BundleOptions): Promise<BundleResult> {
  const esbuild = await import("esbuild");
  fs.mkdirSync(opts.buildDir, { recursive: true });

  fs.writeFileSync(
    path.join(opts.buildDir, "cases.mjs"),
    `export const CASES = ${JSON.stringify(opts.cases, null, 2)};\n`,
  );
  fs.writeFileSync(
    path.join(opts.buildDir, "entry.tsx"),
    entrySource(opts.root, opts.components, opts.themeClass),
  );
  fs.writeFileSync(path.join(opts.buildDir, "page.css"), PAGE_CSS);

  const aliases = tsconfigPaths(opts.root);
  const stubbed = new Map<string, { names: Set<string>; hasDefault: boolean }>();
  const stubKey = (importer: string, spec: string) => `${importer}::${spec}`;

  // App-owned specifiers (relative paths, tsconfig aliases) must resolve —
  // stubbing the app's own code would silently falsify the render.
  const isAppInternal = (spec: string, importer: string): boolean => {
    if (spec.startsWith(".")) return !importer.includes("node_modules");
    return aliases.some((a) =>
      a.match.endsWith("/*") ? spec.startsWith(a.match.slice(0, -1)) : spec === a.match,
    );
  };

  const plugin: import("esbuild").Plugin = {
    name: "adopt-render",
    setup(b) {
      b.onResolve({ filter: /.*/ }, (args) => {
        const key = stubKey(args.importer, args.path);
        if (stubbed.has(key)) {
          return { path: args.path, namespace: "adopt-stub", pluginData: key };
        }
        // tsconfig paths aliases (`@/…` etc.) — plugin results are used
        // verbatim, so try the usual source extensions ourselves.
        for (const alias of aliases) {
          const tryTarget = (t: string) => {
            for (const cand of [
              t,
              `${t}.ts`,
              `${t}.tsx`,
              `${t}.js`,
              `${t}.jsx`,
              `${t}.mts`,
              `${t}.mjs`,
              path.join(t, "index.ts"),
              path.join(t, "index.tsx"),
            ]) {
              if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
                return { path: cand };
              }
            }
            return null;
          };
          if (alias.match.endsWith("/*")) {
            const prefix = alias.match.slice(0, -1); // keep the trailing "/"
            if (!args.path.startsWith(prefix)) continue;
            const rest = args.path.slice(prefix.length);
            for (const target of alias.targets) {
              const t = target.endsWith("*")
                ? path.join(target.slice(0, -1), rest)
                : path.join(target, rest);
              const hit = tryTarget(t);
              if (hit) return hit;
            }
          } else if (args.path === alias.match) {
            const hit = tryTarget(alias.targets[0]!);
            if (hit) return hit;
          }
        }
        // Bare runtime packages: app copy wins, adopt's is the fallback —
        // one React for the whole bundle.
        if (RUNTIME_PACKAGES.includes(args.path)) {
          const resolved = resolveAppFirst(opts.root, args.path);
          if (resolved) return { path: resolved };
        }
        return null;
      });
      b.onLoad({ filter: /.*/, namespace: "adopt-stub" }, (args) => {
        const stub = stubbed.get(args.pluginData as string)!;
        return { contents: stubSource([...stub.names], stub.hasDefault) };
      });
    },
  };

  const entryJs = path.join(opts.buildDir, "entry.js");
  const stubs: BundleResult["stubs"] = [];
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      const result = await esbuild.build({
        entryPoints: [path.join(opts.buildDir, "entry.tsx")],
        bundle: true,
        format: "esm",
        platform: "browser",
        jsx: "automatic",
        // Browsers have no `process`, and one env read at module level would
        // blank the whole page. The flag skips schema-based env validation.
        banner: { js: 'globalThis.process ??= { env: { SKIP_ENV_VALIDATION: "1" } };' },
        outfile: entryJs,
        outdir: undefined,
        absWorkingDir: opts.buildDir,
        plugins: [plugin],
        logLevel: "silent",
        metafile: true,
      });
      const extraCss = Object.keys(result.metafile?.outputs ?? {}).filter((o) =>
        o.endsWith(".css"),
      );
      return { entryJs, extraCss, stubs };
    } catch (e) {
      const failure = e as { errors?: { text: string; location?: { file?: string } }[] };
      const unresolved = (failure.errors ?? [])
        .filter((err) => /Could not resolve|Could not read from file/.test(err.text))
        .map((err) => ({
          spec: /"([^"]+)"/.exec(err.text)?.[1] ?? err.text,
          importer: err.location?.file ?? "",
        }));
      if (unresolved.length === 0) throw e;
      for (const { spec, importer } of unresolved) {
        const absImporter = importer ? path.resolve(opts.buildDir, importer) : "";
        if (isAppInternal(spec, absImporter)) {
          throw new Error(
            `adopt check: app file "${spec}" imported by ${absImporter} did not ` +
              `resolve — check the file exists and the app's tsconfig paths are covered`,
            { cause: e },
          );
        }
        const key = stubKey(absImporter, spec);
        if (!stubbed.has(key)) {
          const { names, hasDefault } = importedNames(spec, key.split("::")[0]!);
          stubbed.set(key, { names: new Set(names), hasDefault });
          stubs.push({
            specifier: spec,
            importer: path.relative(opts.root, key.split("::")[0]!),
            names,
          });
        }
      }
    }
  }
  throw new Error("adopt check: too many unresolved imports while bundling");
}
