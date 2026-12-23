import fs from "node:fs";
import path from "node:path";

/**
 * Extract the app's CSS custom properties from its stylesheet entry
 * (`:root` → light tokens, `.dark` → dark tokens). Works on plain CSS
 * and on SCSS like `globals.scss`, where the blocks hold literal
 * `--name: value` declarations — everything else in the file is ignored.
 */

export interface CssVars {
  file: string;
  light: Record<string, string>;
  dark: Record<string, string>;
}

const CANDIDATE_NAMES = /(^|\/)(globals?|theme|variables|tokens|styles?)\.[s]?css$/;

/** Strip `//` and `/* * /` comments so block scanning sees clean braces. */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[\s;{}])\/\/[^\n]*/g, "$1");
}

/** Declarations inside one `{…}` block: only `--name: value` pairs are kept. */
function scrapeVars(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    out[m[1]!] = m[2]!.trim();
  }
  return out;
}

/**
 * Find `<selector> { … }` blocks whose selector is exactly `:root` or
 * `.dark` (whitespace-tolerant) and scrape their `--*` declarations.
 */
function varsIn(source: string): { light: Record<string, string>; dark: Record<string, string> } {
  const text = stripComments(source);
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const m of text.matchAll(/(:root|\.dark)\s*\{/g)) {
    const target = m[1] === ":root" ? light : dark;
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    for (; i < text.length && depth > 0; i++) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}") depth--;
    }
    Object.assign(target, scrapeVars(text.slice(start, i - 1)));
  }
  return { light, dark };
}

/** Explicit `--css` file, or the first stylesheet under root holding `:root` vars. */
export function extractCssVars(root: string, cssFile?: string): CssVars | null {
  const files: string[] = [];
  if (cssFile) {
    files.push(path.resolve(root, cssFile));
  } else {
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.name.startsWith(".") || e.name === "node_modules") continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (CANDIDATE_NAMES.test(p.slice(root.length))) files.push(p);
      }
    };
    walk(root);
    files.sort();
  }
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const { light, dark } = varsIn(fs.readFileSync(file, "utf8"));
    if (Object.keys(light).length + Object.keys(dark).length === 0) continue;
    return { file: path.relative(root, file), light, dark };
  }
  return null;
}
