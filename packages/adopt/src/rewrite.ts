import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import type { ComponentName } from "uniskin/adapter";
import type { ComponentModel } from "./model.js";
import { modifierClass, vocabularyName } from "./plan.js";
import { scanApp } from "./scan.js";

/**
 * Rewrites a cva component's own config so it emits the skin's classes:
 * the base becomes `ui-<vocabulary name>`, every non-default axis value
 * becomes its `ui-<axis>-<value>` class, default values and compound rules
 * become empty. Nothing outside the cva call changes: conditional classes
 * added around it, and className values at usage sites, stay as written.
 * Components that cannot be rewritten safely are reported, never guessed.
 */

export interface RewriteSkip {
  component: string;
  file: string;
  line: number;
  reason: string;
}

export interface RewriteFile {
  /** Path relative to the app root. */
  file: string;
  before: string;
  after: string;
}

export interface RewriteResult {
  /** Files whose text changes. */
  files: RewriteFile[];
  /** Components whose cva config changes. */
  rewritten: { component: string; file: string; line: number }[];
  /** Components already in the skin's shape (a second run lands here). */
  unchanged: { component: string; file: string; line: number }[];
  skipped: RewriteSkip[];
}

export interface RewriteOptions {
  components?: string[];
  vocabulary?: Record<string, ComponentName>;
}

interface Edit {
  start: number;
  end: number;
  text: string;
}

interface Plan {
  edits: Edit[];
  changed: boolean;
}

class Skip extends Error {}

function isLiteral(e: ts.Expression): e is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral {
  return ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e);
}

/** Keep the literal's own quote character so the diff stays minimal. */
function literalText(orig: string, value: string): string {
  const q = orig.startsWith("`") ? "`" : orig.startsWith("'") ? "'" : '"';
  return `${q}${value}${q}`;
}

function keyOf(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name))
    return name.text;
  return null;
}

function findCvaCall(sf: ts.SourceFile, varName: string): ts.CallExpression | null {
  let found: ts.CallExpression | null = null;
  const visit = (n: ts.Node): void => {
    if (found) return;
    if (
      ts.isVariableDeclaration(n) &&
      ts.isIdentifier(n.name) &&
      n.name.text === varName &&
      n.initializer &&
      ts.isCallExpression(n.initializer)
    ) {
      found = n.initializer;
      return;
    }
    n.forEachChild(visit);
  };
  visit(sf);
  return found;
}

/** Edits that make one component's cva config emit skin classes. */
function planComponent(component: ComponentModel, sf: ts.SourceFile, text: string): Plan {
  const slot = vocabularyName(component);
  if (!slot) throw new Skip(component.vocabNote ?? "no uniskin vocabulary word");
  if (component.label !== "automatic")
    throw new Skip(component.notes.join("; ") || "needs review before it can be rewritten");
  if (component.extras.some((e) => e.condition === null))
    throw new Skip(
      "classes applied unconditionally outside cva; move them into the skin by hand",
    );

  const call = findCvaCall(sf, component.cvaVar);
  if (!call) throw new Skip(`cva call "${component.cvaVar}" not found`);

  const edits: Edit[] = [];
  const replace = (node: ts.Node, target: string) => {
    const orig = text.slice(node.getStart(sf), node.getEnd());
    if (orig.slice(1, -1) === target) return;
    edits.push({ start: node.getStart(sf), end: node.getEnd(), text: literalText(orig, target) });
  };

  const [base, config] = call.arguments;
  if (!base || !isLiteral(base)) throw new Skip("cva base classes are not a plain string literal");
  replace(base, `ui-${slot}`);

  if (config) {
    if (!ts.isObjectLiteralExpression(config)) throw new Skip("cva config is not an object literal");
    for (const prop of config.properties) {
      if (!ts.isPropertyAssignment(prop)) continue;
      const key = keyOf(prop.name);
      if (key === "variants" && ts.isObjectLiteralExpression(prop.initializer)) {
        for (const axis of prop.initializer.properties) {
          if (!ts.isPropertyAssignment(axis) || !ts.isObjectLiteralExpression(axis.initializer))
            continue;
          const axisName = keyOf(axis.name);
          if (axisName === null) throw new Skip("computed variant axis name");
          for (const value of axis.initializer.properties) {
            if (!ts.isPropertyAssignment(value)) continue;
            const valueName = keyOf(value.name);
            if (valueName === null) throw new Skip("computed variant value name");
            if (!isLiteral(value.initializer))
              throw new Skip(`variant "${axisName}.${valueName}" is not a plain string literal`);
            replace(value.initializer, modifierClass(component, axisName, valueName));
          }
        }
      } else if (key === "compoundVariants" && ts.isArrayLiteralExpression(prop.initializer)) {
        for (const el of prop.initializer.elements) {
          if (!ts.isObjectLiteralExpression(el)) throw new Skip("compoundVariants entry is not an object");
          for (const m of el.properties) {
            if (!ts.isPropertyAssignment(m)) continue;
            const k = keyOf(m.name);
            if (k !== "class" && k !== "className") continue;
            if (!isLiteral(m.initializer)) throw new Skip("compound classes are not a plain string literal");
            replace(m.initializer, "");
          }
        }
      }
    }
  }
  return { edits, changed: edits.length > 0 };
}

function applyEdits(text: string, edits: Edit[]): string {
  let out = text;
  for (const e of [...edits].sort((a, b) => b.start - a.start)) {
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
  }
  return out;
}

/** Compute the rewrite for an app without touching the disk. */
export function planRewrite(dirIn: string, opts: RewriteOptions = {}): RewriteResult {
  const root = path.resolve(dirIn);
  const scan = scanApp(root, { components: opts.components, vocabulary: opts.vocabulary });
  const result: RewriteResult = { files: [], rewritten: [], unchanged: [], skipped: [] };
  const editsByFile = new Map<string, Map<string, Edit>>();
  const textByFile = new Map<string, string>();

  for (const component of scan.components) {
    const where = { component: component.name, file: component.file, line: component.line };
    let plan: Plan;
    try {
      const abs = path.join(root, component.file);
      let text = textByFile.get(abs);
      if (text === undefined) {
        text = fs.readFileSync(abs, "utf8");
        textByFile.set(abs, text);
      }
      const kind = /\.[cm]?ts$/.test(abs) ? ts.ScriptKind.TS : ts.ScriptKind.TSX;
      const sf = ts.createSourceFile(abs, text, ts.ScriptTarget.Latest, true, kind);
      plan = planComponent(component, sf, text);
    } catch (e) {
      if (!(e instanceof Skip)) throw e;
      result.skipped.push({ ...where, reason: e.message });
      continue;
    }
    if (!plan.changed) {
      result.unchanged.push(where);
      continue;
    }
    result.rewritten.push(where);
    const bucket = editsByFile.get(component.file) ?? new Map<string, Edit>();
    for (const e of plan.edits) bucket.set(`${e.start}:${e.end}`, e);
    editsByFile.set(component.file, bucket);
  }

  for (const [file, bucket] of editsByFile) {
    const before = textByFile.get(path.join(root, file)) ?? "";
    const after = applyEdits(before, [...bucket.values()]);
    if (after !== before) result.files.push({ file, before, after });
  }
  return result;
}

type Op = { t: " " | "-" | "+"; s: string };

/** Line ops between two texts; common prefix/suffix trimmed before the LCS. */
function lineOps(a: string[], b: string[]): Op[] {
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (
    suf < a.length - pre &&
    suf < b.length - pre &&
    a[a.length - 1 - suf] === b[b.length - 1 - suf]
  )
    suf++;
  const midA = a.slice(pre, a.length - suf);
  const midB = b.slice(pre, b.length - suf);
  const n = midA.length;
  const m = midB.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      lcs[i]![j] =
        midA[i] === midB[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
  const ops: Op[] = a.slice(0, pre).map((s) => ({ t: " ", s }));
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && midA[i] === midB[j]) {
      ops.push({ t: " ", s: midA[i]! });
      i++;
      j++;
    } else if (j < m && (i === n || lcs[i]![j + 1]! >= lcs[i + 1]![j]!)) {
      ops.push({ t: "+", s: midB[j]! });
      j++;
    } else {
      ops.push({ t: "-", s: midA[i]! });
      i++;
    }
  }
  for (const s of a.slice(a.length - suf)) ops.push({ t: " ", s });
  return ops;
}

/** A unified-style diff with two lines of context around each change. */
export function unifiedDiff(file: string, before: string, after: string): string {
  const ops = lineOps(before.split("\n"), after.split("\n"));
  const changed = (k: number) => k >= 0 && k < ops.length && ops[k]!.t !== " ";
  const shown = ops.map((_, k) => {
    for (let d = -2; d <= 2; d++) if (changed(k + d)) return true;
    return false;
  });
  const out = [`--- a/${file}`, `+++ b/${file}`];
  let gap = false;
  ops.forEach((op, k) => {
    if (!shown[k]) {
      gap = true;
      return;
    }
    if (gap) out.push("@@");
    gap = false;
    out.push(`${op.t}${op.s}`);
  });
  return out.join("\n");
}
