import { replacedClasses } from "../src/render/bundle.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { enumerateCases } from "../src/cases.js";
import { scanApp } from "../src/scan.js";

const fixture = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "cases-app",
);

// page.tsx line 7 and 8: identical `<Badge tone="accent">`
// page.tsx line 9: enumerable tone with size="sm" (two combinations)
// page.tsx line 10: className cn("ring", active && "ring-2") — two classes, partial
// page.tsx line 11: className active && "underline" — one class, partial
// page.tsx line 12: className with two literal options — not renderable
// page.tsx line 13: className={mode} — unknown, partial with no classes
// page.tsx line 14: complete className="underline" — same classes as line 11
// Wrap.tsx line 4: forwards its own props — a wrapper
const scan = scanApp(fixture);
const result = enumerateCases(scan);

const byLine = (line: number) =>
  result.cases.filter((c) => c.sources.some((s) => s.file === "page.tsx" && s.line === line));

describe("enumerateCases", () => {
  it("renders usages with a partial className instead of skipping them", () => {
    const partial = result.cases.filter((c) => c.partial);
    expect(partial.map((c) => c.sources[0]!.line)).toEqual([10, 11, 13]);
    expect(partial.every((c) => c.file === "page.tsx")).toBe(true);
  });

  it("applies a single static class of a partial className", () => {
    const [c] = byLine(11);
    expect(c!.partial).toBe(true);
    expect(c!.props.className).toBe("underline");
    expect(c!.skinClasses).toContain("underline");
  });

  it("never applies several classes of a partial className at once", () => {
    // `cn("ring", active && "ring-2")`: the two classes may be exclusive
    // branches, so the case carries neither.
    const [c] = byLine(10);
    expect(c!.partial).toBe(true);
    expect(c!.props.className).toBeUndefined();
    expect(c!.skinClasses).toEqual(["ui-badge"]);
    // A fully unknown className adds nothing either.
    expect(byLine(13)[0]!.props.className).toBeUndefined();
  });

  it("keeps a complete usage separate from a partial one with the same classes", () => {
    const complete = byLine(14);
    expect(complete).toHaveLength(1);
    expect(complete[0]!.partial).toBe(false);
    expect(complete[0]!.props.className).toBe("underline");
    expect(byLine(11)[0]!.partial).toBe(true);
  });

  it("reports wrappers and unresolvable className usages as skipped, with kinds", () => {
    const wrapper = result.skipped.find((s) => s.file === "Wrap.tsx");
    expect(wrapper).toMatchObject({ kind: "wrapper", component: "Badge", line: 4 });
    const multi = result.skipped.find((s) => s.file === "page.tsx");
    expect(multi).toMatchObject({ kind: "unresolved", line: 12 });
    expect(multi!.reason).toContain("several literal options");
    expect(result.skipped).toHaveLength(2);
  });

  it("deduplicates identical renders and keeps every source and a usage count", () => {
    const [c] = byLine(7);
    expect(c!.sources).toEqual([
      { file: "page.tsx", line: 7 },
      { file: "page.tsx", line: 8 },
    ]);
    expect(c!.usageCount).toBe(2);
    expect(c!.file).toBe("page.tsx");
    expect(c!.line).toBe(7);
    expect(result.cases.filter((x) => !x.partial && x.props.tone === "accent" && !x.props.size)).toHaveLength(1);
  });

  it("keeps enumerated combinations that render differently as separate cases", () => {
    const combos = result.cases.filter((c) => c.sources.some((s) => s.line === 9));
    expect(combos.map((c) => c.props)).toEqual([
      { tone: "neutral", size: "sm" },
      { tone: "accent", size: "sm" },
    ]);
    for (const c of combos) expect(c.usageCount).toBe(1);
  });

  it("gives deterministic ids and order", () => {
    expect(result.cases.map((c) => c.id)).toEqual([
      "badge-1",
      "badge-2",
      "badge-3",
      "badge-4",
      "badge-5",
      "badge-6",
      "badge-7",
    ]);
    const again = enumerateCases(scanApp(fixture));
    expect(JSON.stringify(again)).toBe(JSON.stringify(result));
  });
});

describe("replacedClasses", () => {
  it("covers only what the component's cva definition declares", () => {
    const replaced = replacedClasses({
      name: "Input",
      file: "components/ui/Input.tsx",
      line: 1,
      cvaVar: "v",
      base: ["px-3"],
      axes: [{ name: "size", values: { sm: ["h-8"] } }],
      compounds: [{ when: { size: "sm" }, classes: ["text-xs"] }],
      defaults: {},
      extras: [{ condition: "props.disabled", classes: ["opacity-50"] }],
      label: "automatic",
      notes: [],
    });
    expect(replaced.sort()).toEqual(["h-8", "px-3", "text-xs"]);
    expect(replaced).not.toContain("text-right");
  });
});
