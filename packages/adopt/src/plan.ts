import { VOCABULARY, type ComponentName } from "uniskin/adapter";
import type { ComponentModel } from "./model.js";

/**
 * Naming for a cva component's axis values. Every non-default value is a
 * `ui-<axis>-<value>` class and every default value is none: the skin
 * reproduces cva's output, where each applied value's classes sit in the
 * base rule's cascade in cva order (see `conditionSelector`). Two different
 * axis values claiming the same class name is a hard error, never a silent
 * merge.
 */

export function normalizeModifier(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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
 * The `ui-*` class emitted for an axis value, or "" for the axis default
 * (which carries no class of its own: its styles are gated on the other
 * values being absent, see `conditionSelector`). Every name is namespaced
 * by its axis (`ui-color-primary`, `ui-variant-outline`), so none collides
 * with the default theme's own vocabulary modifiers.
 */
export function modifierClass(component: ComponentModel, axisName: string, value: string): string {
  if (component.defaults[axisName] === value) return "";
  return `ui-${normalizeModifier(`${axisName}-${value}`)}`;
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
