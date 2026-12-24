import fs from "node:fs";
import path from "node:path";
import type { ComponentName } from "uniskin/adapter";
import ts from "typescript";
import { assignVocabulary, componentKey } from "./plan.js";
import type {
  ComponentModel,
  CompoundRule,
  Label,
  ScanItem,
  ScanResult,
  Usage,
} from "./model.js";

const SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  "build",
  "out",
  "coverage",
  ".next",
  ".turbo",
]);

/** All source files under root, sorted for deterministic output. */
function listSources(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      if (e.name.startsWith(".") || SKIP_DIRS.has(e.name)) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.[cm]?[jt]sx?$/.test(e.name) && !e.name.endsWith(".d.ts")) out.push(p);
    }
  };
  walk(root);
  return out;
}

interface Alias {
  /** Specifier prefix without the `*` (e.g. `@/`). */
  prefix: string;
  /** Root-relative directory it maps to (e.g. `src/` or ``). */
  target: string;
}

/** Path aliases from tsconfig/jsconfig (`paths` + `baseUrl`), longest first. */
function loadAliases(root: string): Alias[] {
  const aliases: Alias[] = [];
  for (const name of ["tsconfig.json", "jsconfig.json"]) {
    const file = path.join(root, name);
    if (!fs.existsSync(file)) continue;
    const parsed = ts.parseConfigFileTextToJson(file, fs.readFileSync(file, "utf8"));
    const opts = parsed.config?.compilerOptions;
    if (!opts) continue;
    const baseUrl = (opts.baseUrl ?? ".").replace(/[/\\]+$/, "");
    const paths = (opts.paths ?? {}) as Record<string, string[]>;
    for (const [pattern, targets] of Object.entries(paths)) {
      const prefix = pattern.replace(/\*.*$/, "");
      for (const t of targets) {
        const target = `${baseUrl === "." ? "" : `${baseUrl}/`}${t.replace(/\*.*$/, "")}`;
        aliases.push({ prefix, target });
      }
    }
    if (aliases.length) break;
  }
  if (!aliases.length) aliases.push({ prefix: "@/", target: "" });
  aliases.sort((a, b) => b.prefix.length - a.prefix.length);
  return aliases;
}

const RESOLVE_EXTS = ["", ".tsx", ".ts", ".jsx", ".js", ".mjs", ".cjs"];

function resolveFile(base: string): string | null {
  for (const ext of RESOLVE_EXTS) {
    if (ext && fs.existsSync(base + ext) && fs.statSync(base + ext).isFile()) return base + ext;
  }
  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base;
  for (const ext of RESOLVE_EXTS.slice(1)) {
    const idx = path.join(base, `index${ext}`);
    if (fs.existsSync(idx)) return idx;
  }
  return null;
}

/** Resolve an import specifier to a file inside the scanned root, or null. */
function resolveSpecifier(
  spec: string,
  fromAbs: string,
  root: string,
  aliases: Alias[],
): string | null {
  if (spec.startsWith(".")) {
    const hit = resolveFile(path.resolve(path.dirname(fromAbs), spec));
    return hit && hit.startsWith(root) ? hit : null;
  }
  for (const { prefix, target } of aliases) {
    if (!spec.startsWith(prefix)) continue;
    const hit = resolveFile(path.join(root, target, spec.slice(prefix.length)));
    if (hit) return hit;
  }
  return null;
}

export function splitClasses(s: string): string[] {
  return s.split(/\s+/).filter(Boolean);
}

function unwrap(e: ts.Expression): ts.Expression {
  for (;;) {
    if (
      ts.isParenthesizedExpression(e) ||
      ts.isAsExpression(e) ||
      ts.isSatisfiesExpression(e) ||
      ts.isTypeAssertionExpression(e) ||
      ts.isNonNullExpression(e)
    ) {
      e = e.expression;
      continue;
    }
    return e;
  }
}

/** What a literal-resolving expression can read: same-file consts and object members. */
interface Env {
  consts: Map<string, string[]>;
  /** Literal outcomes of `base.key` when `base` is a provably known object, else null. */
  member: (base: ts.Identifier, key: string) => string[] | null;
}

/** Name-level keys of a plain object literal, or null when any entry is not a static `key: value`. */
function objectEntries(
  e: ts.Expression,
  env: Env,
): Map<string, string[] | null> | null {
  const obj = unwrap(e);
  if (!ts.isObjectLiteralExpression(obj)) return null;
  const out = new Map<string, string[] | null>();
  for (const p of obj.properties) {
    if (!ts.isPropertyAssignment(p)) return null;
    if (ts.isComputedPropertyName(p.name)) return null;
    const key = propKey(p.name);
    // A repeated key is ambiguous (the last one wins at runtime): leave it unknown.
    out.set(key, out.has(key) ? null : resolveLiterals(p.initializer, env));
  }
  return out;
}

/**
 * Literal outcomes of an expression: a string for `"a"`, both branches of a
 * conditional, literal unions of `||`/`&&`/`??`, template literals whose holes
 * are all literal, and same-file `const` literals. Null when anything is not
 * statically enumerable.
 */
function resolveLiterals(e: ts.Expression, env: Env): string[] | null {
  e = unwrap(e);
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return [e.text];
  if (ts.isConditionalExpression(e)) {
    const a = resolveLiterals(e.whenTrue, env);
    const b = resolveLiterals(e.whenFalse, env);
    return a && b ? [...a, ...b] : null;
  }
  if (ts.isBinaryExpression(e)) {
    const op = e.operatorToken.kind;
    if (
      op === ts.SyntaxKind.BarBarToken ||
      op === ts.SyntaxKind.AmpersandAmpersandToken ||
      op === ts.SyntaxKind.QuestionQuestionToken
    ) {
      const l = resolveLiterals(e.left, env);
      const r = resolveLiterals(e.right, env);
      if (l && r) return [...l, ...r];
      // `cond && "cls"` → "cls" or nothing; `cond || "cls"` → "cls" or cond.
      if (op === ts.SyntaxKind.AmpersandAmpersandToken && r) return [...r, ""];
      if (op === ts.SyntaxKind.BarBarToken && l) return [...l, ""];
      return null;
    }
    return null;
  }
  if (ts.isTemplateExpression(e)) {
    let acc = [e.head.text];
    for (const span of e.templateSpans) {
      const lits = resolveLiterals(span.expression, env);
      if (!lits) return null;
      acc = acc.flatMap((pre) => lits.map((l) => `${pre}${l}${span.literal.text}`));
    }
    return acc;
  }
  if (ts.isArrayLiteralExpression(e)) {
    const parts = e.elements.map((el) => resolveLiterals(el, env));
    return parts.every((p) => p !== null) ? (parts as string[][]).flat() : null;
  }
  if (ts.isIdentifier(e)) return env.consts.get(e.text) ?? null;
  if (ts.isPropertyAccessExpression(e) && ts.isIdentifier(e.expression))
    return env.member(e.expression, e.name.text);
  if (
    ts.isElementAccessExpression(e) &&
    ts.isIdentifier(e.expression) &&
    ts.isStringLiteralLike(e.argumentExpression)
  )
    return env.member(e.expression, e.argumentExpression.text);
  return null;
}

/** One literal class-string option (already split) from a cva config value. */
function classStringOf(
  e: ts.Expression,
  env: Env,
): { classes: string[]; dynamic: boolean } {
  const obj = unwrap(e);
  // `{ class: "..." }` / `{ className: "..." }` object form.
  if (ts.isObjectLiteralExpression(obj)) {
    for (const m of obj.properties) {
      if (!ts.isPropertyAssignment(m)) continue;
      const key = propKey(m.name);
      if (key === "class" || key === "className") return classStringOf(m.initializer, env);
    }
    return { classes: [], dynamic: true };
  }
  const lits = resolveLiterals(obj, env);
  if (!lits) return { classes: [], dynamic: true };
  return { classes: splitClasses(lits.join(" ")), dynamic: false };
}

function propKey(name: ts.PropertyName): string {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name))
    return name.text;
  return name.getText();
}

/** Helpers whose arguments are class strings (cn/clsx and the common aliases). */
const CLASS_HELPERS = new Set(["cn", "clsx", "classNames", "classnames", "cx", "twMerge", "twJoin"]);

/** Static part of a non-literal class expression (see {@link Usage.classNamePartial}). */
interface StaticClassParts {
  classes: string[];
  unknownParts: number;
}

/**
 * Class strings that can appear in a non-literal class expression: literals
 * inside helper calls, template literals, array/object entries, and both
 * branches of conditions. Options are unioned, never combined, so no class
 * combination is invented. Sub-expressions that cannot be read are counted.
 */
function staticClassParts(e: ts.Expression, env: Env): StaticClassParts {
  const classes = new Set<string>();
  let unknownParts = 0;
  const add = (s: string) => splitClasses(s).forEach((c) => classes.add(c));
  const visit = (node: ts.Expression): void => {
    node = unwrap(node);
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return add(node.text);
    if (ts.isTemplateExpression(node)) {
      add(node.head.text);
      for (const span of node.templateSpans) {
        visit(span.expression);
        add(span.literal.text);
      }
      return;
    }
    if (ts.isConditionalExpression(node)) {
      visit(node.whenTrue);
      visit(node.whenFalse);
      return;
    }
    if (ts.isBinaryExpression(node)) {
      const op = node.operatorToken.kind;
      // `cond && "x"`: only the right side is a class; the left is a condition.
      if (op === ts.SyntaxKind.AmpersandAmpersandToken) return visit(node.right);
      if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) {
        visit(node.left);
        visit(node.right);
        return;
      }
      unknownParts++;
      return;
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      if (CLASS_HELPERS.has(node.expression.text)) node.arguments.forEach(visit);
      else unknownParts++;
      return;
    }
    if (ts.isArrayLiteralExpression(node)) {
      for (const el of node.elements) {
        if (ts.isSpreadElement(el)) unknownParts++;
        else visit(el);
      }
      return;
    }
    if (ts.isObjectLiteralExpression(node)) {
      // clsx-style `{ "cls a": condition }`: keys are classes, values are conditions.
      for (const p of node.properties) {
        if (ts.isPropertyAssignment(p) && !ts.isComputedPropertyName(p.name)) add(propKey(p.name));
        else unknownParts++;
      }
      return;
    }
    if (ts.isIdentifier(node)) {
      const lits = env.consts.get(node.text);
      if (lits) lits.forEach(add);
      else unknownParts++;
      return;
    }
    unknownParts++;
  };
  visit(e);
  return { classes: [...classes], unknownParts };
}

/** True when `p` binds the whole props object under `name` (plain param or `...rest`). */
function isPropsBinding(p: ts.ParameterDeclaration, name: string): boolean {
  if (ts.isIdentifier(p.name)) return p.name.text === name;
  if (ts.isObjectBindingPattern(p.name))
    return p.name.elements.some(
      (el) => el.dotDotDotToken !== undefined && ts.isIdentifier(el.name) && el.name.text === name,
    );
  return false;
}

/** True when a spread expression forwards a function parameter (a wrapper's props). */
function forwardsParamProps(expr: ts.Expression): boolean {
  const e = unwrap(expr);
  if (!ts.isIdentifier(e)) return false;
  let cur: ts.Node | undefined = e.parent;
  while (cur && !ts.isFunctionLike(cur)) cur = cur.parent;
  return !!cur && ts.isFunctionLike(cur) && cur.parameters.some((p) => isPropsBinding(p, e.text));
}

interface RawCva {
  varName: string;
  node: ts.CallExpression;
  line: number;
}

interface RawUsage {
  tag: string;
  qualifier: string | null;
  line: number;
  props: Record<string, string[]>;
  className: string[] | null;
  /** props that did not resolve statically */
  dynamic: string[];
  /** props resolved to several literal options */
  multiLiteral: string[];
  spread: boolean;
  /** every spread forwards a function parameter (wrapper component) */
  forwardsProps: boolean;
  /** static part of a non-literal className */
  classNamePartial: StaticClassParts | null;
}

interface FileInfo {
  abs: string;
  rel: string;
  sf: ts.SourceFile;
  /** local name → { module, imported } for JSX tags and cva names */
  bindings: Map<string, { module: string; imported: string }>;
  /** local name → module for `import * as X` */
  namespaceImports: Map<string, string>;
  /** top-level `const x = <literal>` values for prop resolution */
  consts: Map<string, string[]>;
  /** top-level `const x = { key: <literal> }` objects; null values are unknown */
  objects: Map<string, Map<string, string[] | null>>;
  env: Env;
  cvaNames: Set<string>;
  cvas: RawCva[];
  /** exported name → declaration node */
  exports: Map<string, ts.Node>;
  defaultDecl: ts.Node | null;
  usages: RawUsage[];
  unsupported: { reason: string; line: number }[];
}

const UNSUPPORTED: { test: (s: string) => boolean; reason: string }[] = [
  { test: (s) => /^@(mui|material-ui)(\/|$)/.test(s), reason: "MUI" },
  {
    test: (s) => s === "styled-components" || s.startsWith("@emotion/"),
    reason: "styled-components/emotion",
  },
  { test: (s) => /\.module\.css$/.test(s), reason: "CSS module" },
];

function scriptKind(file: string): ts.ScriptKind {
  if (/\.[cm]?ts$/.test(file)) return ts.ScriptKind.TS;
  if (/\.tsx$/.test(file)) return ts.ScriptKind.TSX;
  if (/\.jsx$/.test(file)) return ts.ScriptKind.JSX;
  return ts.ScriptKind.JS;
}

function hasModifier(node: ts.Node, kind: ts.SyntaxKind): boolean {
  return (ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined)?.some(
    (m) => m.kind === kind,
  ) ?? false;
}

function parseSource(abs: string): ts.SourceFile {
  return ts.createSourceFile(
    abs,
    fs.readFileSync(abs, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    scriptKind(abs),
  );
}

/** Declared names of a binding pattern. */
function boundNames(n: ts.BindingName): string[] {
  if (ts.isIdentifier(n)) return [n.text];
  return n.elements.flatMap((el) => (ts.isOmittedExpression(el) ? [] : boundNames(el.name)));
}

function declaresName(st: ts.Statement, name: string): boolean {
  if (ts.isVariableStatement(st))
    return st.declarationList.declarations.some((d) => boundNames(d.name).includes(name));
  return (ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name?.text === name;
}

/** True when a nearer scope than the module declares `name`, so `name` at `ref` is not the module binding. */
function isShadowed(ref: ts.Node, name: string): boolean {
  for (let cur = ref.parent; cur && !ts.isSourceFile(cur); cur = cur.parent) {
    if (ts.isFunctionLike(cur) && cur.parameters.some((p) => boundNames(p.name).includes(name)))
      return true;
    if ((ts.isBlock(cur) || ts.isModuleBlock(cur)) && cur.statements.some((st) => declaresName(st, name)))
      return true;
    if (
      (ts.isForStatement(cur) || ts.isForOfStatement(cur) || ts.isForInStatement(cur)) &&
      cur.initializer &&
      ts.isVariableDeclarationList(cur.initializer) &&
      cur.initializer.declarations.some((d) => boundNames(d.name).includes(name))
    )
      return true;
    if (
      ts.isCatchClause(cur) &&
      cur.variableDeclaration &&
      boundNames(cur.variableDeclaration.name).includes(name)
    )
      return true;
  }
  return false;
}

const NO_ENV: Env = { consts: new Map(), member: () => null };

/** Names that may be written to, or whose object escapes as a bare value, anywhere in the scan. */
function unsafeNamesOf(files: ts.SourceFile[]): Set<string> {
  const unsafe = new Set<string>();
  const visit = (n: ts.Node): void => {
    if (ts.isIdentifier(n)) {
      const p = n.parent;
      const isAccessBase =
        (ts.isPropertyAccessExpression(p) || ts.isElementAccessExpression(p)) && p.expression === n;
      if (isAccessBase) {
        const gp = p.parent;
        const written =
          (ts.isBinaryExpression(gp) &&
            gp.left === p &&
            gp.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
            gp.operatorToken.kind <= ts.SyntaxKind.LastAssignment) ||
          ts.isDeleteExpression(gp) ||
          ((ts.isPrefixUnaryExpression(gp) || ts.isPostfixUnaryExpression(gp)) &&
            (gp.operator === ts.SyntaxKind.PlusPlusToken || gp.operator === ts.SyntaxKind.MinusMinusToken));
        if (written) unsafe.add(n.text);
      } else {
        const declarationName =
          ((ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isBindingElement(p) ||
            ts.isFunctionDeclaration(p) || ts.isClassDeclaration(p) || ts.isPropertyAssignment(p) ||
            ts.isPropertyAccessExpression(p) || ts.isPropertySignature(p) ||
            ts.isPropertyDeclaration(p) || ts.isMethodDeclaration(p) || ts.isMethodSignature(p)) &&
            p.name === n) ||
          (ts.isBindingElement(p) && p.propertyName === n) ||
          ts.isImportSpecifier(p) || ts.isImportClause(p) || ts.isNamespaceImport(p);
        if (!declarationName) unsafe.add(n.text);
      }
    }
    n.forEachChild(visit);
  };
  files.forEach((sf) => visit(sf));
  return unsafe;
}

/** Cross-file facts the member resolver needs; built once per scan. */
interface ObjectIndex {
  root: string;
  aliases: Alias[];
  unsafeNames: Set<string>;
  /** Exported top-level `const` object literals of a file, keyed by export name. */
  exportedObjects: (abs: string) => Map<string, Map<string, string[] | null>>;
}

/** Literal value of `base.key` for an object the scan can see whole, or null. */
function memberValue(
  info: FileInfo,
  base: ts.Identifier,
  key: string,
  index: ObjectIndex,
): string[] | null {
  const name = base.text;
  if (index.unsafeNames.has(name) || isShadowed(base, name)) return null;
  const local = info.objects.get(name);
  if (local) return local.get(key) ?? null;
  const b = info.bindings.get(name);
  if (!b || b.imported === "default") return null;
  const target = resolveSpecifier(b.module, info.abs, index.root, index.aliases);
  if (!target || !/\.[cm]?[jt]sx?$/.test(target)) return null;
  return index.exportedObjects(target).get(b.imported)?.get(key) ?? null;
}

function analyzeFile(abs: string, root: string, sf: ts.SourceFile, index: ObjectIndex): FileInfo {
  const rel = path.relative(root, abs).split(path.sep).join("/");
  const info: FileInfo = {
    abs,
    rel,
    sf,
    bindings: new Map(),
    namespaceImports: new Map(),
    consts: new Map(),
    objects: new Map(),
    env: NO_ENV,
    cvaNames: new Set(),
    cvas: [],
    exports: new Map(),
    defaultDecl: null,
    usages: [],
    unsupported: [],
  };
  info.env = {
    consts: info.consts,
    member: (base, key) => memberValue(info, base, key, index),
  };

  const declared = new Map<string, ts.Node>();
  const exportedLocals = new Map<string, string>();
  const pendingExports: { exported: string; local: string }[] = [];

  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier)) {
      const spec = st.moduleSpecifier.text;
      const line = sf.getLineAndCharacterOfPosition(st.getStart()).line + 1;
      for (const u of UNSUPPORTED) {
        if (u.test(spec)) {
          info.unsupported.push({ reason: `${u.reason} import "${spec}"`, line });
          break;
        }
      }
      const clause = st.importClause;
      if (!clause) continue;
      if (clause.name) info.bindings.set(clause.name.text, { module: spec, imported: "default" });
      if (clause.namedBindings) {
        if (ts.isNamespaceImport(clause.namedBindings)) {
          info.namespaceImports.set(clause.namedBindings.name.text, spec);
        } else {
          for (const el of clause.namedBindings.elements) {
            const imported = el.propertyName?.text ?? el.name.text;
            info.bindings.set(el.name.text, { module: spec, imported });
            if (spec === "class-variance-authority" && imported === "cva")
              info.cvaNames.add(el.name.text);
          }
        }
      }
      if (spec === "class-variance-authority" && clause.name)
        info.cvaNames.add(clause.name.text);
      continue;
    }

    const isExport = hasModifier(st, ts.SyntaxKind.ExportKeyword);
    if (ts.isExportDeclaration(st) && st.exportClause && ts.isNamedExports(st.exportClause)) {
      for (const el of st.exportClause.elements) {
        pendingExports.push({
          exported: el.name.text,
          local: el.propertyName?.text ?? el.name.text,
        });
      }
      continue;
    }
    if (ts.isExportAssignment(st)) {
      info.defaultDecl = unwrap(st.expression);
      continue;
    }
    if (ts.isVariableStatement(st)) {
      const isConst = (st.declarationList.flags & ts.NodeFlags.Const) !== 0;
      for (const d of st.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) continue;
        declared.set(d.name.text, d);
        if (isExport) exportedLocals.set(d.name.text, d.name.text);
        if (isConst && d.initializer) {
          const lits = resolveLiterals(d.initializer, info.env);
          if (lits) info.consts.set(d.name.text, lits);
          const entries = objectEntries(d.initializer, info.env);
          if (entries) info.objects.set(d.name.text, entries);
        }
      }
      continue;
    }
    if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name) {
      declared.set(st.name.text, st);
      if (isExport) exportedLocals.set(st.name.text, st.name.text);
      continue;
    }
  }

  for (const { exported, local } of pendingExports) exportedLocals.set(exported, local);
  for (const [exported, local] of exportedLocals) {
    const decl = declared.get(local);
    if (decl) info.exports.set(exported, decl);
  }
  if (info.defaultDecl && ts.isIdentifier(info.defaultDecl)) {
    const decl = declared.get((info.defaultDecl as ts.Identifier).text);
    if (decl) info.defaultDecl = decl;
  }

  // Second walk: cva calls and JSX usages anywhere in the file.
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
      const callee = n.expression.text;
      if (info.cvaNames.has(callee)) {
        const parent = n.parent;
        if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
          info.cvas.push({
            varName: parent.name.text,
            node: n,
            line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1,
          });
        }
      }
    }
    if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) {
      const tag = n.tagName;
      let tagText = "";
      let qualifier: string | null = null;
      if (ts.isIdentifier(tag)) tagText = tag.text;
      else if (ts.isPropertyAccessExpression(tag)) {
        tagText = tag.name.text;
        if (ts.isIdentifier(tag.expression)) qualifier = tag.expression.text;
      }
      if (tagText && /^[A-Z]/.test(tagText)) {
        const raw: RawUsage = {
          tag: tagText,
          qualifier,
          line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1,
          props: {},
          className: null,
          dynamic: [],
          multiLiteral: [],
          spread: false,
          forwardsProps: false,
          classNamePartial: null,
        };
        let allSpreadsForward = true;
        for (const attr of n.attributes.properties) {
          if (ts.isJsxSpreadAttribute(attr)) {
            raw.spread = true;
            if (!forwardsParamProps(attr.expression)) allSpreadsForward = false;
            continue;
          }
          const name = attr.name.getText(info.sf);
          if (!attr.initializer) {
            raw.props[name] = ["true"];
            continue;
          }
          let lits: string[] | null = null;
          if (ts.isStringLiteral(attr.initializer)) lits = [attr.initializer.text];
          else if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression)
            lits = resolveLiterals(attr.initializer.expression, info.env);
          if (lits) {
            raw.props[name] = lits;
            if (lits.length > 1) raw.multiLiteral.push(name);
          } else {
            raw.dynamic.push(name);
            if (
              name === "className" &&
              ts.isJsxExpression(attr.initializer) &&
              attr.initializer.expression
            )
              raw.classNamePartial = staticClassParts(attr.initializer.expression, info.env);
          }
        }
        raw.forwardsProps = raw.spread && allSpreadsForward;
        if (raw.props.className !== undefined) {
          raw.className = splitClasses(raw.props.className.join(" "));
          delete raw.props.className;
        }
        info.usages.push(raw);
      }
    }
    n.forEachChild(visit);
  };
  sf.forEachChild(visit);
  return info;
}

function subtreeCallsVar(node: ts.Node, varName: string): boolean {
  let found = false;
  const visit = (n: ts.Node) => {
    if (found) return;
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === varName) {
      found = true;
      return;
    }
    n.forEachChild(visit);
  };
  visit(node);
  return found;
}

/** Call expressions whose argument list (transitively) contains `node`. */
function enclosingCalls(node: ts.Node, boundary: ts.Node): ts.CallExpression[] {
  const out: ts.CallExpression[] = [];
  let cur: ts.Node = node;
  while (cur.parent && cur.parent !== boundary.parent && ts.isCallExpression(cur.parent)) {
    out.push(cur.parent);
    cur = cur.parent;
  }
  return out;
}

function callSitesOf(root: ts.Node, varName: string): ts.CallExpression[] {
  const out: ts.CallExpression[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === varName)
      out.push(n);
    n.forEachChild(visit);
  };
  visit(root);
  return out;
}

/** Turn one `cva(base, config)` call into a ComponentModel. */
function modelFromCva(info: FileInfo, raw: RawCva, name: string, scope: ts.Node): ComponentModel {
  const notes: string[] = [];
  const model: ComponentModel = {
    name,
    file: info.rel,
    line: raw.line,
    cvaVar: raw.varName,
    base: [],
    axes: [],
    compounds: [],
    defaults: {},
    extras: [],
    label: "automatic",
    vocab: null,
    notes,
  };
  const [arg0, arg1] = raw.node.arguments;
  if (!arg0) {
    notes.push("cva call has no base class argument");
  } else {
    const c = classStringOf(arg0, info.env);
    model.base = c.classes;
    if (c.dynamic) notes.push("cva base classes are not fully literal");
  }
  if (arg1 && ts.isObjectLiteralExpression(arg1)) {
    for (const prop of arg1.properties) {
      if (!ts.isPropertyAssignment(prop)) continue;
      const key = propKey(prop.name);
      if (key === "variants" && ts.isObjectLiteralExpression(prop.initializer)) {
        for (const axis of prop.initializer.properties) {
          if (!ts.isPropertyAssignment(axis) || !ts.isObjectLiteralExpression(axis.initializer)) {
            if (ts.isPropertyAssignment(axis))
              notes.push(`variants entry "${propKey(axis.name)}" is not an object`);
            continue;
          }
          const values: Record<string, string[]> = {};
          for (const v of axis.initializer.properties) {
            if (!ts.isPropertyAssignment(v)) continue;
            const c = classStringOf(v.initializer, info.env);
            values[propKey(v.name)] = c.classes;
            if (c.dynamic)
              notes.push(`variant "${propKey(axis.name)}.${propKey(v.name)}" is not literal`);
          }
          model.axes.push({ name: propKey(axis.name), values });
        }
      } else if (key === "compoundVariants" && ts.isArrayLiteralExpression(prop.initializer)) {
        for (const el of prop.initializer.elements) {
          if (!ts.isObjectLiteralExpression(el)) {
            notes.push("compoundVariants entry is not an object");
            continue;
          }
          const whens: Record<string, string[]> = {};
          let classes: string[] = [];
          for (const m of el.properties) {
            if (!ts.isPropertyAssignment(m)) continue;
            const k = propKey(m.name);
            if (k === "class" || k === "className") {
              const c = classStringOf(m.initializer, info.env);
              classes = c.classes;
              if (c.dynamic) notes.push("compoundVariant classes are not literal");
            } else {
              const v = unwrap(m.initializer);
              const lits = ts.isArrayLiteralExpression(v)
                ? v.elements.map((x) => (ts.isStringLiteralLike(x) ? x.text : null))
                : [ts.isStringLiteralLike(v) ? v.text : null];
              if (lits.some((x) => x === null)) notes.push(`compoundVariant "${k}" is dynamic`);
              else whens[k] = lits as string[];
            }
          }
          // Expand array conditions into one rule per combination.
          let rules: CompoundRule[] = [{ when: {}, classes }];
          for (const [axis, opts] of Object.entries(whens)) {
            rules = rules.flatMap((r) =>
              opts.map((o) => ({ when: { ...r.when, [axis]: o }, classes: r.classes })),
            );
          }
          model.compounds.push(...rules);
        }
      } else if (key === "defaultVariants" && ts.isObjectLiteralExpression(prop.initializer)) {
        for (const m of prop.initializer.properties) {
          if (!ts.isPropertyAssignment(m)) continue;
          const v = unwrap(m.initializer);
          if (ts.isStringLiteralLike(v)) model.defaults[propKey(m.name)] = v.text;
          else notes.push(`defaultVariants "${propKey(m.name)}" is not a literal`);
        }
      }
    }
  }

  // Literal classes wrapped around the cva-variable calls inside the
  // component's own render: cn(cvaVar({…}), "extra", cond ? "a" : "b").
  for (const site of callSitesOf(scope, raw.varName)) {
    for (const parent of enclosingCalls(site, scope)) {
      for (const arg of parent.arguments) {
        if (arg === site || subtreeCallsVar(arg, raw.varName)) continue;
        const e = unwrap(arg);
        if (ts.isConditionalExpression(e)) {
          const t = classStringOf(e.whenTrue, info.env);
          const f = classStringOf(e.whenFalse, info.env);
          const classes = [...t.classes, ...f.classes];
          if (classes.length)
            model.extras.push({ condition: e.condition.getText(info.sf), classes });
        } else {
          const c = classStringOf(e, info.env);
          if (c.classes.length) model.extras.push({ condition: null, classes: c.classes });
        }
      }
    }
  }

  if (notes.length) model.label = "needs review";
  return model;
}

export interface ScanOptions {
  /** Restrict to these component names (e.g. ["Button", "Input"]). */
  components?: string[];
  /** Extra component-name → vocabulary-word mappings (`--map`); these win. */
  vocabulary?: Record<string, ComponentName>;
}

/** Scan an app directory for cva components, their usages and unsupported styling systems. */
export function scanApp(rootIn: string, opts: ScanOptions = {}): ScanResult {
  const root = path.resolve(rootIn);
  const aliases = loadAliases(root);
  const sources = listSources(root);
  const parsed = new Map(sources.map((abs) => [abs, parseSource(abs)] as const));
  const exportedCache = new Map<string, Map<string, Map<string, string[] | null>>>();
  const index: ObjectIndex = {
    root,
    aliases,
    unsafeNames: unsafeNamesOf([...parsed.values()]),
    exportedObjects(abs) {
      let out = exportedCache.get(abs);
      if (out) return out;
      out = new Map();
      exportedCache.set(abs, out);
      const sf = parsed.get(abs) ?? parseSource(abs);
      for (const st of sf.statements) {
        if (!ts.isVariableStatement(st) || !hasModifier(st, ts.SyntaxKind.ExportKeyword)) continue;
        if ((st.declarationList.flags & ts.NodeFlags.Const) === 0) continue;
        for (const d of st.declarationList.declarations) {
          if (!ts.isIdentifier(d.name) || !d.initializer) continue;
          const entries = objectEntries(d.initializer, NO_ENV);
          if (entries) out.set(d.name.text, entries);
        }
      }
      return out;
    },
  };
  const files = sources.map((abs) => analyzeFile(abs, root, parsed.get(abs)!, index));
  const byRel = new Map(files.map((f) => [f.rel, f.abs] as const));

  // Build the component index.
  const components: ComponentModel[] = [];
  for (const info of files) {
    for (const raw of info.cvas) {
      let found: { name: string; scope: ts.Node } | null = null;
      for (const [exported, decl] of info.exports) {
        if (subtreeCallsVar(decl, raw.varName)) {
          found = { name: exported, scope: decl };
          break;
        }
      }
      if (!found && info.defaultDecl && subtreeCallsVar(info.defaultDecl, raw.varName))
        found = { name: "default", scope: info.defaultDecl };
      if (!found)
        found = {
          name: path.basename(info.rel).replace(/\.[cm]?[jt]sx?$/, ""),
          scope: info.sf,
        };
      components.push(modelFromCva(info, raw, found.name, found.scope));
    }
  }
  const wanted = opts.components ? new Set(opts.components) : null;
  const kept = wanted ? components.filter((c) => wanted.has(c.name)) : components;
  const keptFiles = new Map<string, ComponentModel[]>();
  for (const c of kept) {
    const abs = byRel.get(c.file);
    if (!abs) continue;
    const list = keptFiles.get(abs) ?? [];
    list.push(c);
    keptFiles.set(abs, list);
  }

  // Resolve usages against the index.
  const usages: Usage[] = [];
  for (const info of files) {
    for (const raw of info.usages) {
      let targetAbs: string | null = null;
      let imported: string | null = null;
      if (raw.qualifier) {
        const spec = info.namespaceImports.get(raw.qualifier);
        if (spec) {
          targetAbs = resolveSpecifier(spec, info.abs, root, aliases);
          imported = raw.tag;
        }
      } else {
        const b = info.bindings.get(raw.tag);
        if (b) {
          targetAbs = resolveSpecifier(b.module, info.abs, root, aliases);
          imported = b.imported;
        }
      }
      if (!targetAbs || !imported) continue;
      const models = keptFiles.get(targetAbs);
      if (!models) continue;
      const model =
        models.find((m) => m.name === imported) ??
        (imported === "default"
          ? (models.find((m) => m.name === "default") ?? models[0])
          : undefined);
      if (!model) continue;
      // Only style-affecting props (cva axes, className, style, type) and
      // spreads decide the label; other dynamic props are recorded.
      const styleProps = new Set([
        ...model.axes.map((a) => a.name),
        "className",
        "style",
        "type",
      ]);
      const notes: string[] = [];
      if (raw.spread)
        notes.push(raw.forwardsProps ? "wrapper: forwards spread props" : "spread attributes");
      for (const name of raw.dynamic)
        if (styleProps.has(name)) notes.push(`prop "${name}" is dynamic`);
      for (const name of raw.multiLiteral)
        if (styleProps.has(name)) {
          const n = (name === "className" ? raw.className : raw.props[name])?.length ?? 0;
          notes.push(`prop "${name}" has ${n} literal options`);
        }
      const label: Label = notes.length ? "needs review" : "automatic";
      usages.push({
        component: model.name,
        definedIn: model.file,
        file: info.rel,
        line: raw.line,
        props: raw.props,
        className: raw.className,
        classNamePartial: raw.classNamePartial
          ? { classes: raw.classNamePartial.classes, unknownParts: raw.classNamePartial.unknownParts }
          : null,
        wrapper: raw.forwardsProps,
        dynamicProps: raw.dynamic.filter((n) => !styleProps.has(n)),
        label,
        notes,
      });
    }
  }

  assignVocabulary(kept, opts.vocabulary, usages);

  // Flat labelled item list.
  const items: ScanItem[] = [];
  for (const c of kept) {
    const axisBits = c.axes
      .map((a) => `${a.name}(${Object.keys(a.values).length})`)
      .join(" ");
    items.push({
      file: c.file,
      line: c.line,
      label: c.label,
      summary:
        `${c.name} (cva): ${axisBits}` +
        (c.compounds.length ? `; ${c.compounds.length} compound rules` : "") +
        (c.notes.length ? ` — ${c.notes.join("; ")}` : ""),
    });
  }
  const vocabOf = new Map(kept.map((c) => [componentKey(c.file, c.name), c] as const));
  for (const u of usages) {
    const owner = vocabOf.get(componentKey(u.definedIn, u.component));
    const unmapped = owner && owner.vocab === null ? owner.vocabNote : undefined;
    const props = Object.entries(u.props)
      .map(([k, v]) => `${k}=${v.map((x) => JSON.stringify(x)).join("|")}`)
      .join(" ");
    const partial = u.classNamePartial
      ? `static className: ${JSON.stringify(u.classNamePartial.classes.join(" "))}` +
        (u.classNamePartial.unknownParts ? ` (+${u.classNamePartial.unknownParts} unknown)` : "")
      : "";
    const notes = [...u.notes, ...(partial ? [partial] : [])];
    if (unmapped) notes.push(unmapped);
    items.push({
      file: u.file,
      line: u.line,
      label: unmapped ? "unsupported" : u.label,
      summary:
        `<${u.component}${props ? ` ${props}` : ""}>` +
        (notes.length ? ` — ${notes.join("; ")}` : ""),
    });
  }
  for (const info of files) {
    for (const u of info.unsupported) {
      items.push({ file: info.rel, line: u.line, label: "unsupported", summary: u.reason });
    }
  }
  items.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);

  return { root, components: kept, usages, items };
}
