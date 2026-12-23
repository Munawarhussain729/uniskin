import {
  INTENTS,
  SIZES,
  STYLES,
  VOCABULARY,
  type ComponentName,
} from "uniskin/adapter";
import type { ComponentModel } from "./model.js";

/**
 * Map a scanned cva component onto uniskin adapter slots.
 *
 * Axis ownership:
 * - a `color`/`intent` axis owns the intent names (primary, danger, …),
 * - a `variant`/`style`/`look` axis owns the style names (outline, ghost, soft),
 * - a `size` axis owns the size names (sm, lg),
 * - every other axis — and every non-canonical value of an owned axis —
 *   becomes a variant class namespaced by axis (`ui-radius-md`,
 *   `ui-variant-flat`, `ui-color-save`).
 * A value equal to the axis's `defaultVariants` entry emits no class of its
 * own: its styles are gated on "no other value of the axis is selected"
 * (see `conditionSelector`), so they apply exactly when cva would apply them.
 * Two different axis values claiming the same emitted class name is a
 * hard error, never a silent merge.
 */

export type AxisKind = "intent" | "style" | "size" | "variant";

export function axisKind(axisName: string): AxisKind {
  if (axisName === "color" || axisName === "intent") return "intent";
  if (axisName === "variant" || axisName === "style" || axisName === "look") return "style";
  if (axisName === "size") return "size";
  return "variant";
}

/** App colour names that are really one of the canonical intents. */
const INTENT_ALIASES: Record<string, string> = { destructive: "danger" };

/** A component's emitted class modifier for one axis value. */
export interface SlotTarget {
  /** Slot group in ComponentDef. */
  group: "base" | "intents" | "styles" | "sizes" | "states" | "variants";
  /** Key inside the group ("" for base) — also the `ui-<name>` modifier. */
  name: string;
}

export function normalizeModifier(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Where one `axis: value` pair lands in the adapter. */
export function slotFor(component: ComponentModel, axisName: string, value: string): SlotTarget {
  if (component.defaults[axisName] === value) return { group: "base", name: "" };
  const kind = axisKind(axisName);
  const canonical =
    kind === "intent" ? (INTENT_ALIASES[value] ?? value) : value;
  if (kind === "intent" && (INTENTS as readonly string[]).includes(canonical))
    return { group: "intents", name: canonical };
  if (kind === "style" && (STYLES as readonly string[]).includes(value))
    return { group: "styles", name: value };
  if (kind === "size" && (SIZES as readonly string[]).includes(value))
    return { group: "sizes", name: value };
  return { group: "variants", name: normalizeModifier(`${axisName}-${value}`) };
}

export class ClashError extends Error {}

/**
 * Assert no two distinct axis values emit the same modifier class.
 * `claims` maps a modifier name (without the `ui-` prefix) to the
 * axis/value pairs that produce it.
 */
export function assertNoClashes(
  component: string,
  claims: Map<string, { axis: string; value: string }[]>,
): void {
  for (const [name, pairs] of claims) {
    const distinct = new Set(pairs.map((p) => `${p.axis}=${p.value}`));
    if (distinct.size > 1) {
      const desc = pairs.map((p) => `${p.axis}="${p.value}"`).join(", ");
      throw new ClashError(
        `adopt generate: ${component}: ${desc} all emit ".ui-${name}" — ` +
          `rename one axis or value so the modifiers stay distinct.`,
      );
    }
  }
}

/**
 * The `ui-*` class emitted for an axis value — `.ui-button` itself for
 * the axis default, otherwise the slot's modifier.
 */
export function modifierClass(component: ComponentModel, axisName: string, value: string): string {
  const t = slotFor(component, axisName, value);
  return t.group === "base" ? "" : `ui-${t.name}`;
}

/**
 * Selector fragment expressing `axis = value` inside a compound rule:
 * nothing for the default when it is the *only* way to write it — instead
 * the negation of every other value's class.
 */
export function conditionSelector(
  component: ComponentModel,
  axisName: string,
  value: string,
): string {
  const cls = modifierClass(component, axisName, value);
  if (cls) return `.${cls}`;
  const axis = component.axes.find((a) => a.name === axisName);
  const others = Object.keys(axis?.values ?? {}).filter((v) => v !== value);
  return others
    .map((v) => `:not(.${modifierClass(component, axisName, v)})`)
    .join("");
}

/** Vocabulary name this component maps to (Button → button), or null. */
export function vocabularyName(component: ComponentModel): ComponentName | null {
  const lower = component.name.toLowerCase() as ComponentName;
  return (VOCABULARY as readonly string[]).includes(lower) ? lower : null;
}
