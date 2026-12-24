import type { ComponentModel, ScanResult, SourceRef, Usage } from "./model.js";
import { modifierClass, vocabularyName, componentKey } from "./plan.js";

/**
 * Enumerate the render cases `check` exercises: every *distinct*
 * component/props/className combination the app actually uses, expanded
 * across the prop-driven states that component supports.
 *
 * Pseudo states (rest/hover/focus-visible) are not separate cases — the
 * capture step drives them on each rendered element.
 */

/** Prop-driven states a case can carry (in addition to rest). */
export type CaseState = "rest" | "disabled" | "loading" | "readonly" | "invalid";

export interface RenderCase {
  /** Stable id: `button-3`, `button-3--loading`. */
  id: string;
  component: string;
  /** uniskin vocabulary name (`button`), lowercase. */
  slot: string;
  /** First source the case was rendered from (`sources[0]`). */
  file: string;
  line: number;
  /** Every usage file:line that renders to this case, sorted. */
  sources: SourceRef[];
  /** Number of usages that render to this case (`sources.length`). */
  usageCount: number;
  /**
   * True when a usage's className was dynamic, so the rendered classes are
   * only the statically known part. The real usage may carry more classes.
   */
  partial: boolean;
  /** Resolved props passed verbatim to the real component. */
  props: Record<string, string | number | boolean>;
  /** Which prop-state this case renders ("rest" = none). */
  state: CaseState;
  /** `ui-*` classes + utility extras for the skin render's class swap. */
  skinClasses: string[];
  /** Element/text child to render inside the component, if any. */
  children?: string;
  /** Render `children` wrapped in a <span> (needed for asChild/Slot). */
  childIsElement?: boolean;
  /** Human-readable prop summary for reports. */
  desc: string;
}

/** Why a usage produced no cases. */
export type SkipKind = "wrapper" | "unresolved";

export interface CasesResult {
  cases: RenderCase[];
  /**
   * Usages that produced no cases: `wrapper` when the usage only forwards
   * its own props (`<Button {...props} />`), `unresolved` when an axis prop
   * or className did not resolve statically.
   */
  skipped: {
    kind: SkipKind;
    component: string;
    file: string;
    line: number;
    reason: string;
  }[];
  notes: string[];
}

/** How a component's props express each prop-driven state. */
const STATE_PROPS: Record<string, Partial<Record<CaseState, Record<string, unknown>>>> = {
  button: {
    disabled: { disabled: true },
    loading: { loading: true },
  },
  input: {
    disabled: { disabled: true },
    readonly: { readOnly: true },
    invalid: { "aria-invalid": "true" },
  },
};

/** What fills the component visually when a usage's own children are unknown. */
const CONTENT_PROPS: Record<string, Record<string, unknown>> = {
  button: {},
  input: { defaultValue: "Sample text" },
};

const CHILD_TEXT: Record<string, string> = { button: "Button" };

/** Cap on combinations produced by enumerable (multi-literal) props. */
const MAX_COMBOS = 24;

function coerce(value: string): string | number | boolean {
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

function product(props: Record<string, string[]>): Record<string, string>[] {
  const names = Object.keys(props).sort();
  let combos: Record<string, string>[] = [{}];
  for (const name of names) {
    const values = props[name]!;
    const next: Record<string, string>[] = [];
    for (const combo of combos) {
      for (const v of values) next.push({ ...combo, [name]: v });
    }
    combos = next;
  }
  return combos;
}

function describe(component: string, props: Record<string, unknown>): string {
  const parts = Object.entries(props)
    .filter(([k]) => k !== "className" && k !== "children")
    .map(([k, v]) => (v === true ? k : `${k}=${JSON.stringify(v)}`))
    .join(" ");
  return `<${component}${parts ? ` ${parts}` : ""}>`;
}

/** The `ui-*` class list a case's element would carry after rewriting. */
function skinClasses(
  component: ComponentModel,
  slot: string,
  props: Record<string, string | number | boolean>,
  className: string[],
): string[] {
  const out = [`ui-${slot}`];
  for (const axis of component.axes) {
    const value = props[axis.name];
    // cva treats an empty string like an unset prop: the default applies.
    if (typeof value !== "string" || value === "") continue;
    const cls = modifierClass(component, axis.name, value);
    if (cls) out.push(cls);
  }
  // A rewritten component adds no state class: the skin's state rules match
  // the native attributes, so none is added here either.
  for (const cls of className) out.push(cls);
  return out;
}

/**
 * Classes a partial usage renders with. The scan gives a flat union of every
 * class string a dynamic className can hold, with branches never separated.
 * With two or more classes, some may be mutually exclusive, and the union
 * cannot tell which, so none are applied. A single class cannot conflict with
 * another member of the union, so it is applied.
 */
function partialClasses(classes: string[]): string[] {
  return classes.length === 1 ? [...classes] : [];
}

/** Number of literal options the scanner recorded for className (0 when none). */
function classOptionCount(usage: Usage): number {
  for (const n of usage.notes) {
    const m = /"className" has (\d+) literal options/.exec(n);
    if (m) return Number(m[1]);
  }
  return 0;
}

/** Props as the real component receives them for a combo, classes included. */
function renderProps(
  slot: string,
  props: Record<string, string>,
  classes: string[],
): Record<string, string | number | boolean> {
  const base: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(props)) base[k] = coerce(v);
  if (classes.length) base.className = classes.join(" ");
  Object.assign(base, CONTENT_PROPS[slot] ?? {});
  // A file input rejects a programmatic value, and a usage-supplied
  // `value` already makes it controlled — either way, no filler text.
  if (base.type === "file" || base.value !== undefined) delete base.defaultValue;
  return base;
}

/** A distinct rendered combination and every usage that produced it. */
interface Group {
  component: ComponentModel;
  slot: string;
  /** Raw usage props of the first usage (drives the state expansion). */
  props: Record<string, string>;
  classes: string[];
  partial: boolean;
  baseProps: Record<string, string | number | boolean>;
  sources: SourceRef[];
  usageCount: number;
}

export function enumerateCases(scan: ScanResult): CasesResult {
  const byKey = new Map(scan.components.map((c) => [componentKey(c.file, c.name), c]));
  const groups = new Map<string, Group>();
  const skipped: CasesResult["skipped"] = [];
  const notes: string[] = [];

  for (const usage of scan.usages) {
    const component = byKey.get(componentKey(usage.definedIn, usage.component));
    if (!component || vocabularyName(component) === null) continue;
    const slot = vocabularyName(component)!;

    const skip = (kind: SkipKind, reason: string) =>
      skipped.push({ kind, component: usage.component, file: usage.file, line: usage.line, reason });

    if (usage.wrapper) {
      skip("wrapper", "forwards its own spread props; its call sites are the real usages");
      continue;
    }
    const unresolved = component.axes.find(
      (a) =>
        usage.props[a.name] === undefined &&
        usage.notes.some((n) => n.includes(`"${a.name}"`)),
    );
    if (unresolved) {
      skip("unresolved", `prop "${unresolved.name}" does not resolve statically`);
      continue;
    }
    // The scanner joins several literal className options into one list, so
    // their classes would mix mutually exclusive options. Not renderable.
    // A single option is a conditional class (`cond && "x"`): partial too.
    const classOptions = classOptionCount(usage);
    if (classOptions > 1) {
      skip("unresolved", "className has several literal options");
      continue;
    }

    const partial = usage.classNamePartial !== null || classOptions === 1;
    const classes = partial
      ? partialClasses(usage.classNamePartial?.classes ?? usage.className ?? [])
      : (usage.className ?? []);

    let expanded = product(usage.props);
    if (expanded.length > MAX_COMBOS) {
      notes.push(
        `${usage.component} at ${usage.file}:${usage.line} expands to ` +
          `${expanded.length} combinations — rendering the first ${MAX_COMBOS}`,
      );
      expanded = expanded.slice(0, MAX_COMBOS);
    }

    // Identical rendered props (after coercion) are one case, however many
    // usages or raw spellings produce them. A partial usage never joins a
    // complete one: the partial case means "may carry more classes".
    const seen = new Set<string>();
    for (const props of expanded) {
      const baseProps = renderProps(slot, props, classes);
      const key = JSON.stringify([
        usage.component,
        partial,
        Object.entries(baseProps).sort(([a], [b]) => a.localeCompare(b)),
      ]);
      if (seen.has(key)) continue;
      seen.add(key);
      let group = groups.get(key);
      if (!group) {
        group = { component, slot, props, classes, partial, baseProps, sources: [], usageCount: 0 };
        groups.set(key, group);
      }
      group.sources.push({ file: usage.file, line: usage.line });
      group.usageCount++;
    }
  }

  const ordered = [...groups.values()];
  for (const g of ordered) {
    g.sources.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  }
  ordered.sort(
    (a, b) =>
      a.component.name.localeCompare(b.component.name) ||
      a.sources[0]!.file.localeCompare(b.sources[0]!.file) ||
      a.sources[0]!.line - b.sources[0]!.line,
  );

  const cases: RenderCase[] = [];
  const counters = new Map<string, number>();
  for (const g of ordered) {
    const { component, slot } = g;
    const n = (counters.get(slot) ?? 0) + 1;
    counters.set(slot, n);

    const states: [CaseState, Record<string, unknown>][] = [["rest", {}]];
    for (const [state, extra] of Object.entries(STATE_PROPS[slot] ?? {})) {
      // If the usage already carries the prop this state sets, rest covers it.
      const key = Object.keys(extra)[0]!;
      if (g.props[key] !== undefined) continue;
      states.push([state as CaseState, extra]);
    }

    const first = g.sources[0]!;
    for (const [state, extra] of states) {
      const caseProps = { ...g.baseProps, ...extra } as Record<string, string | number | boolean>;
      cases.push({
        id: `${slot}-${n}${state === "rest" ? "" : `--${state}`}`,
        component: component.name,
        slot,
        file: first.file,
        line: first.line,
        sources: g.sources,
        usageCount: g.usageCount,
        partial: g.partial,
        props: caseProps,
        state,
        skinClasses: skinClasses(component, slot, g.props, g.classes),
        children: CHILD_TEXT[slot],
        childIsElement: caseProps.asChild === true,
        desc: describe(component.name, caseProps),
      });
    }
  }

  return { cases, skipped, notes };
}
