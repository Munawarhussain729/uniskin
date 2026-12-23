import type { ComponentModel, ScanResult, Usage } from "./model.js";
import { modifierClass, vocabularyName } from "./plan.js";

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
  /** Source of the usage the combo came from. */
  file: string;
  line: number;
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

export interface CasesResult {
  cases: RenderCase[];
  /** Combos skipped because an axis prop did not resolve statically. */
  skipped: { component: string; file: string; line: number; reason: string }[];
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
  className: string[] | null,
  state: CaseState,
): string[] {
  const out = [`ui-${slot}`];
  for (const axis of component.axes) {
    const value = props[axis.name];
    if (typeof value !== "string") continue;
    const cls = modifierClass(component, axis.name, value);
    if (cls) out.push(cls);
  }
  // State slots also emit `.ui-<state>` selectors; carry the class so the
  // skin render matches what a rewritten component would emit.
  if (state === "disabled" || state === "loading") out.push(`ui-${state}`);
  for (const cls of className ?? []) out.push(cls);
  return out;
}

/** Distinct prop combos from one usage (enumerable props expand). */
function usageCombos(usage: Usage): Record<string, string>[] {
  return product(usage.props);
}

export function enumerateCases(scan: ScanResult): CasesResult {
  const byName = new Map(scan.components.map((c) => [c.name, c]));
  const combos = new Map<string, { usage: Usage; props: Record<string, string> }>();
  const skipped: CasesResult["skipped"] = [];
  const notes: string[] = [];

  for (const usage of scan.usages) {
    const component = byName.get(usage.component);
    if (!component || vocabularyName(component) === null) continue;

    // A usage with an unresolved axis prop or className renders nothing
    // faithful — `null` className also just means "no className prop", so
    // distinguish by the scanner's dynamic-prop note.
    const unresolved = component.axes.find(
      (a) =>
        usage.props[a.name] === undefined &&
        usage.notes.some((n) => n.includes(`"${a.name}"`)),
    );
    const dynamicClass = usage.notes.some((n) => n.includes('"className"'));
    if (unresolved || dynamicClass) {
      skipped.push({
        component: usage.component,
        file: usage.file,
        line: usage.line,
        reason: unresolved
          ? `prop "${unresolved.name}" does not resolve statically`
          : "className does not resolve statically",
      });
      continue;
    }

    let expanded = usageCombos(usage);
    if (expanded.length > MAX_COMBOS) {
      notes.push(
        `${usage.component} at ${usage.file}:${usage.line} expands to ` +
          `${expanded.length} combinations — rendering the first ${MAX_COMBOS}`,
      );
      expanded = expanded.slice(0, MAX_COMBOS);
    }
    for (const props of expanded) {
      const key =
        usage.component +
        "|" +
        Object.entries(props)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => `${k}=${v}`)
          .join("|") +
        "|" +
        (usage.className ?? []).join(" ");
      if (!combos.has(key)) combos.set(key, { usage, props });
    }
  }

  const cases: RenderCase[] = [];
  const counters = new Map<string, number>();
  for (const { usage, props } of [...combos.values()].sort(
    (a, b) =>
      a.usage.component.localeCompare(b.usage.component) ||
      a.usage.file.localeCompare(b.usage.file) ||
      a.usage.line - b.usage.line,
  )) {
    const component = byName.get(usage.component)!;
    const slot = vocabularyName(component)!;
    const n = (counters.get(slot) ?? 0) + 1;
    counters.set(slot, n);

    const baseProps: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(props)) baseProps[k] = coerce(v);
    if (usage.className?.length) baseProps.className = usage.className.join(" ");
    Object.assign(baseProps, CONTENT_PROPS[slot] ?? {});
    // A file input rejects a programmatic value, and a usage-supplied
    // `value` already makes it controlled — either way, no filler text.
    if (baseProps.type === "file" || baseProps.value !== undefined) {
      delete baseProps.defaultValue;
    }
    const childIsElement = baseProps.asChild === true;
    const children = CHILD_TEXT[slot];

    const states: [CaseState, Record<string, unknown>][] = [["rest", {}]];
    for (const [state, extra] of Object.entries(STATE_PROPS[slot] ?? {})) {
      // If the usage already carries the prop this state sets, rest covers it.
      const key = Object.keys(extra)[0]!;
      if (props[key] !== undefined) continue;
      states.push([state as CaseState, extra]);
    }

    for (const [state, extra] of states) {
      const caseProps = { ...baseProps, ...extra } as Record<
        string,
        string | number | boolean
      >;
      cases.push({
        id: `${slot}-${n}${state === "rest" ? "" : `--${state}`}`,
        component: component.name,
        slot,
        file: usage.file,
        line: usage.line,
        props: caseProps,
        state,
        skinClasses: skinClasses(component, slot, props, usage.className, state),
        children,
        childIsElement,
        desc: describe(usage.component, caseProps),
      });
    }
  }

  return { cases, skipped, notes };
}
