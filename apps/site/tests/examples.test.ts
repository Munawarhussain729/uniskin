import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { INTENTS, SIZES, STATES, STYLES, VOCABULARY } from "uniskin/adapter";
import { buildExamples, CLASS_RE } from "../src/examples";

const doc = readFileSync(resolve(process.cwd(), "../../docs/vocabulary.md"), "utf8");

/** Same known-class set as packages/uniskin/test/vocabulary-docs.test.ts. */
const KNOWN = new Set(
  [...VOCABULARY, ...INTENTS, ...STYLES, ...SIZES, ...STATES].map((n) => `ui-${n}`),
);

const examples = buildExamples(doc);
const covered = new Set(examples.flatMap((e) => e.classes));

/** Classes a documented ui-* token can legitimately appear beside in a
   fenced block without owning its own section (snippet syntax, not a
   class — e.g. `ui-modal` ids). Doc-level list coverage lives in the
   package test; here we assert every KNOWN class has a site example. */
describe("components section examples", () => {
  it("has an example for every class in the v1 vocabulary", () => {
    const missing = [...KNOWN].filter((cls) => !covered.has(cls));
    expect(missing.sort()).toEqual([]);
  });

  it("fails if a documented class has no example", () => {
    /* every ui-* class the doc's code fences mention must be covered —
       a new public class in the doc can't land without an example. */
    const offenders = new Set<string>();
    for (const block of doc.matchAll(/```[^\n]*\n[\s\S]*?```/g)) {
      for (const match of block[0].matchAll(CLASS_RE)) {
        if (KNOWN.has(match[0]) && !covered.has(match[0])) offenders.add(match[0]);
      }
    }
    expect([...offenders].sort()).toEqual([]);
  });

  it("only renders documented classes in example markup", () => {
    const offenders = new Set<string>();
    for (const example of examples) {
      for (const match of example.markup.matchAll(CLASS_RE)) {
        if (!KNOWN.has(match[0])) offenders.add(match[0]);
      }
    }
    expect([...offenders].sort()).toEqual([]);
  });

  it("renders every example class inside its own markup", () => {
    const bad = examples.filter((e) => e.classes.some((c) => !e.markup.includes(c)));
    expect(bad.map((e) => e.id)).toEqual([]);
  });

  it("parses the same examples when the doc has CRLF line endings", () => {
    /* On a Windows checkout `doc` is already CRLF — normalize first so the
       synthesized input is exactly \r\n, not \r\r\n. */
    const crlf = buildExamples(doc.replaceAll("\r\n", "\n").replaceAll("\n", "\r\n"));
    expect(crlf.map((e) => e.id)).toEqual(examples.map((e) => e.id));
  });

  it("lays button, input, list and stat examples out as composite examples", () => {
    expect(examples.find((e) => e.id === "button-group")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "input-group")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "input-group")?.classes).toEqual(["ui-input-group", "ui-input-addon"]);
    expect(examples.find((e) => e.id === "list")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "list")?.classes).toEqual(["ui-list", "ui-list-item"]);
    expect(examples.find((e) => e.id === "stat")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "stat")?.classes).toEqual(["ui-stat", "ui-stat-label", "ui-stat-value", "ui-stat-hint"]);
    expect(examples.find((e) => e.id === "empty")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "empty")?.classes).toEqual(["ui-empty", "ui-empty-title", "ui-empty-description", "ui-empty-actions"]);
    expect(examples.find((e) => e.id === "steps")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "steps")?.classes).toEqual(["ui-steps", "ui-step"]);
    expect(examples.find((e) => e.id === "navbar")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "navbar")?.classes).toEqual(["ui-navbar", "ui-navbar-inner", "ui-navbar-brand", "ui-navbar-nav", "ui-navbar-link", "ui-navbar-actions"]);
    expect(examples.find((e) => e.id === "scroll-area")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "scroll-area")?.classes).toEqual(["ui-scroll-area"]);
    expect(examples.find((e) => e.id === "aspect-ratio")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "aspect-ratio")?.classes).toEqual(["ui-aspect-ratio"]);
    expect(examples.find((e) => e.id === "carousel")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "carousel")?.classes).toEqual([
      "ui-carousel", "ui-carousel-track", "ui-carousel-slide", "ui-carousel-prev", "ui-carousel-next", "ui-carousel-dots", "ui-carousel-dot",
    ]);
    expect(examples.find((e) => e.id === "menubar")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "menubar")?.classes).toEqual(["ui-menubar", "ui-menubar-trigger"]);
    expect(examples.find((e) => e.id === "calendar")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "calendar")?.classes).toEqual(["ui-calendar", "ui-calendar-header", "ui-calendar-title", "ui-calendar-nav", "ui-calendar-grid", "ui-calendar-day"]);
    expect(examples.find((e) => e.id === "tree")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "timeline")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "dropzone")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "resizable")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "resizable")?.classes).toEqual([
      "ui-resizable", "ui-resizable-panel", "ui-resizable-handle",
    ]);
    expect(examples.find((e) => e.id === "tag")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "tag")?.classes).toEqual(["ui-tag", "ui-tag-remove"]);
    expect(examples.find((e) => e.id === "combobox")?.layout).toBe("block");
    expect(examples.find((e) => e.id === "combobox")?.classes).toEqual([
      "ui-combobox", "ui-combobox-input", "ui-combobox-trigger", "ui-combobox-clear",
      "ui-combobox-list", "ui-combobox-option", "ui-combobox-group", "ui-combobox-heading",
      "ui-combobox-empty",
    ]);
  });
});
