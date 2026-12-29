import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { COVERAGE } from "../coverage.js";
import { INTENTS, SIZES, STATES, STYLES, VOCABULARY, type ComponentName } from "../types.js";
import { CliError, type Io } from "./init.js";

export interface CheckOptions {
  cwd: string;
  /** Files or directories to scan; defaults to the project root. */
  paths: string[];
  /** Class prefix; defaults to "ui". */
  prefix?: string;
  /** Extra full class names to allow (adapter variants like `ui-save`). */
  allow?: string[];
}

const EXTENSIONS = new Set([
  ".html", ".htm", ".js", ".jsx", ".ts", ".tsx",
  ".mjs", ".cjs", ".mts", ".cts",
  ".vue", ".svelte", ".astro", ".mdx",
  ".php", ".twig", ".erb",
]);
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "coverage", "out", ".git", ".next", ".nuxt", ".svelte-kit"]);

/* class="…", className="…", class:list="…" and the {`…`}/{"…"} JS forms. */
const ATTR_RE = /(?<![-\w])(?:class|className|class:list)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*"([^"]*)"\s*\}|\{\s*'([^']*)'\s*\}|\{\s*`([^`]*)`\s*\})/g;

const KIND_OF = new Map<string, "intents" | "styles" | "sizes" | "states">();
for (const n of INTENTS) KIND_OF.set(n, "intents");
for (const n of STYLES) KIND_OF.set(n, "styles");
for (const n of SIZES) KIND_OF.set(n, "sizes");
for (const n of STATES) KIND_OF.set(n, "states");
const COMPONENTS = new Set<string>(VOCABULARY);

interface Issue {
  file: string;
  line: number;
  message: string;
}

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name) && !entry.name.startsWith(".")) yield* walk(full);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      yield full;
    }
  }
}

function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function issuesIn(rel: string, text: string, prefix: string, allow: Set<string>): Issue[] {
  const issues: Issue[] = [];
  const head = `${prefix}-`;
  for (const m of text.matchAll(ATTR_RE)) {
    const value = [m[1], m[2], m[3], m[4], m[5]].find((v) => v !== undefined) ?? "";
    const line = lineOf(text, m.index!);
    const components: ComponentName[] = [];
    const modifiers: string[] = [];
    for (const token of value.split(/\s+/)) {
      if (!token.startsWith(head) || allow.has(token)) continue;
      // `ui-<?= $x ?>`, `ui-${x}`, `ui-{{ x }}`: the name is only known at runtime.
      if (/[<{$%]/.test(token)) continue;
      const name = token.slice(head.length);
      if (KIND_OF.has(name)) modifiers.push(token);
      else if (COMPONENTS.has(name)) components.push(name as ComponentName);
      else issues.push({ file: rel, line, message: `unknown class "${token}"` });
    }
    if (components.length === 0) {
      if (modifiers.length) {
        issues.push({ file: rel, line, message: `${modifiers.join(", ")} used without a ${head}* component class` });
      }
      continue;
    }
    for (const mod of modifiers) {
      const name = mod.slice(head.length);
      const kind = KIND_OF.get(name)!;
      if (!components.some((c) => (COVERAGE[c][kind] as readonly string[]).includes(name))) {
        issues.push({
          file: rel,
          line,
          message: `"${mod}" is not supported by ${components.map((c) => `${head}${c}`).join(", ")}`,
        });
      }
    }
  }
  return issues;
}

/** Lints markup for ui-* classes that don't exist or aren't valid on a component. */
export function check(opts: CheckOptions, io: Io): number {
  const root = path.resolve(opts.cwd);
  // trailing dashes are dropped the same way the plugin drops them
  const prefix = opts.prefix?.replace(/-+$/, "") || "ui";
  const allow = new Set(opts.allow ?? []);
  const files: string[] = [];
  for (const target of opts.paths.length ? opts.paths : ["."]) {
    const abs = path.resolve(root, target);
    let stat;
    try {
      stat = statSync(abs);
    } catch {
      throw new CliError(`Cannot read "${target}".`);
    }
    if (stat.isDirectory()) files.push(...walk(abs));
    else files.push(abs);
  }
  // "clean" would be a false pass when nothing was looked at
  if (files.length === 0) {
    throw new CliError(`No files to check. Supported extensions: ${[...EXTENSIONS].join(" ")}`);
  }
  const issues: Issue[] = [];
  for (const file of files) {
    const rel = (path.relative(root, file) || file).replaceAll("\\", "/");
    issues.push(...issuesIn(rel, readFileSync(file, "utf8"), prefix, allow));
  }
  for (const i of issues) io.log(`${i.file}:${i.line}: ${i.message}`);
  io.log(
    issues.length
      ? `${issues.length} problem(s) found across ${files.length} file(s).`
      : `clean — ${files.length} file(s) scanned.`,
  );
  return issues.length ? 1 : 0;
}
