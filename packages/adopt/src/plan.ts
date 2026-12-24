import { VOCABULARY, type ComponentName } from "uniskin/adapter";
import type { ComponentModel, Usage } from "./model.js";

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

/**
 * Built-in mapping from common shadcn/Radix part names to the uniskin
 * vocabulary word for the element that part renders. Only parts whose element
 * really is that vocabulary component are listed. Several names can share a
 * word; the first one scanned keeps it (see `assignVocabulary`).
 */
export const PART_VOCABULARY: Readonly<Record<string, ComponentName>> = {
  SelectTrigger: "combobox-trigger",
  TooltipContent: "tooltip-surface",
  PopoverContent: "popover-surface",
  DialogContent: "modal-box",
  SheetContent: "modal-box",
  RadioGroupItem: "radio",
  CircularProgress: "progressbar",
  Label: "field-label",
  Stepper: "steps",
  Step: "step",
  Timeline: "timeline",
  TimelineItem: "timeline-item",
  TimelineDot: "timeline-marker",
  TimelineContent: "timeline-content",
  Breadcrumbs: "breadcrumb",
  AccordionItem: "accordion-item",
  AccordionTrigger: "accordion-trigger",
  AccordionContent: "accordion-panel",
  DropdownMenuContent: "dropdown",
  DropdownMenuItem: "menu-item",
  DropdownMenuLabel: "menu-label",
  DropdownMenuSeparator: "menu-separator",
  CardHeader: "card-header",
  CardContent: "card-body",
  CardFooter: "card-footer",
};

/**
 * Vocabulary word a component name maps to, or null. A `userMap` entry wins,
 * then a name equal to a vocabulary word (Button → button), then the built-in
 * part table.
 */
export function resolveVocabulary(
  name: string,
  userMap: Readonly<Record<string, ComponentName>> = {},
): ComponentName | null {
  if (Object.hasOwn(userMap, name)) return userMap[name]!;
  const lower = name.toLowerCase();
  if ((VOCABULARY as readonly string[]).includes(lower)) return lower as ComponentName;
  if (Object.hasOwn(PART_VOCABULARY, name)) return PART_VOCABULARY[name]!;
  return null;
}

/** Names repeat across files, so a component is its file and its name. */
export function componentKey(file: string, name: string): string {
  return `${file}\0${name}`;
}

/**
 * Sets `vocab` on every component. Two components may not take the same
 * vocabulary word: the most used keeps it (file order on a tie) and the rest are marked
 * unsupported with a note saying which component holds it.
 */
export function assignVocabulary(
  components: ComponentModel[],
  userMap: Readonly<Record<string, ComponentName>> = {},
  usages: readonly Usage[] = [],
): void {
  const used = new Map<string, number>();
  for (const u of usages) {
    const key = componentKey(u.definedIn, u.component);
    used.set(key, (used.get(key) ?? 0) + 1);
  }
  const uses = (c: ComponentModel) => used.get(componentKey(c.file, c.name)) ?? 0;
  const ordered = [...components].sort(
    (a, b) => uses(b) - uses(a) || a.file.localeCompare(b.file) || a.line - b.line,
  );
  const counts = new Map<string, number>();
  for (const c of components) {
    const key = componentKey(c.file, c.name);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const holders = new Map<ComponentName, ComponentModel>();
  for (const c of ordered) {
    const vocab = resolveVocabulary(c.name, userMap);
    const styles = counts.get(componentKey(c.file, c.name))!;
    if (styles > 1) {
      // The scan attributes a cva to the first export that uses it, so two
      // styles can end up under one name; which element each styles is unknown.
      c.vocab = null;
      c.vocabNote = `${c.name} names ${styles} cva styles in ${c.file}; they cannot be told apart`;
      c.label = "unsupported";
      continue;
    }
    if (vocab === null) {
      c.vocab = null;
      c.vocabNote =
        `${c.name} is not in the uniskin vocabulary; map it to one with ` +
        `--map ${c.name}=<word>`;
      c.label = "unsupported";
      continue;
    }
    const holder = holders.get(vocab);
    if (holder) {
      c.vocab = null;
      // --map goes by name, so it cannot move one of two same-named components.
      c.vocabNote =
        `${vocab} is already used by ${holder.name} (${holder.file}:${holder.line})` +
        (holder.name === c.name
          ? ""
          : `; map ${c.name} to another word with --map ${c.name}=<word>`);
      c.label = "unsupported";
      continue;
    }
    holders.set(vocab, c);
    c.vocab = vocab;
  }
}

/** Vocabulary name this component maps to (Button → button), or null. */
export function vocabularyName(component: ComponentModel): ComponentName | null {
  return component.vocab;
}
