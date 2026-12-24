import path from "node:path";
import { VOCABULARY } from "uniskin/adapter";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CliError, main, parseMap } from "../src/cli/main.js";
import type { ComponentModel } from "../src/model.js";
import { generate } from "../src/generate.js";
import { assignVocabulary, PART_VOCABULARY, resolveVocabulary } from "../src/plan.js";
import { planRewrite } from "../src/rewrite.js";
import { scanApp } from "../src/scan.js";

const fixture = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "parts-app",
);

function model(name: string, file = `components/ui/${name}.tsx`, line = 1): ComponentModel {
  return {
    name,
    file,
    line,
    cvaVar: `${name}Variants`,
    base: [],
    axes: [],
    compounds: [],
    defaults: {},
    extras: [],
    label: "automatic",
    notes: [],
    vocab: null,
  };
}

describe("vocabulary mapping", () => {
  it("maps a name equal to a vocabulary word to itself", () => {
    expect(resolveVocabulary("Button")).toBe("button");
    expect(resolveVocabulary("Progress")).toBe("progress");
  });

  it("maps common shadcn part names through the built-in table", () => {
    expect(resolveVocabulary("DialogContent")).toBe("modal-box");
    expect(resolveVocabulary("TooltipContent")).toBe("tooltip-surface");
    expect(resolveVocabulary("RadioGroupItem")).toBe("radio");
    expect(resolveVocabulary("SelectTrigger")).toBe("combobox-trigger");
    expect(resolveVocabulary("CircularProgress")).toBe("progressbar");
  });

  it("only table entries name real vocabulary words", () => {
    for (const word of Object.values(PART_VOCABULARY)) {
      expect(VOCABULARY as readonly string[]).toContain(word);
    }
  });

  it("gives a user mapping priority over the built-in table", () => {
    expect(resolveVocabulary("TooltipContent", { TooltipContent: "popover-surface" })).toBe(
      "popover-surface",
    );
  });

  it("returns null for names with no mapping", () => {
    expect(resolveVocabulary("GetCustomButton")).toBeNull();
  });

  it("lets only the first of two components take a vocabulary word", () => {
    const dialog = model("DialogContent", "components/ui/Dialog.tsx");
    const sheet = model("SheetContent", "components/ui/Sheet.tsx");
    assignVocabulary([sheet, dialog]);
    expect(dialog.vocab).toBe("modal-box");
    expect(dialog.label).toBe("automatic");
    expect(sheet.vocab).toBeNull();
    expect(sheet.label).toBe("unsupported");
    expect(sheet.vocabNote).toContain("modal-box is already used by DialogContent");
  });

  it("marks a name that two cva styles share as unsupported", () => {
    const a = model("Stepper", "components/ui/Steps.tsx", 6);
    const b = model("Stepper", "components/ui/Steps.tsx", 32);
    assignVocabulary([a, b]);
    expect(a.vocab).toBeNull();
    expect(b.vocab).toBeNull();
    expect(a.label).toBe("unsupported");
  });

  it("marks an unmapped component unsupported with a --map hint", () => {
    const pill = model("Pill");
    assignVocabulary([pill]);
    expect(pill.vocab).toBeNull();
    expect(pill.vocabNote).toContain("--map Pill=<word>");
  });
});

describe("--map option", () => {
  it("parses Name=word pairs", () => {
    expect(parseMap("SheetContent=modal-box, Pill=tag")).toEqual({
      SheetContent: "modal-box",
      Pill: "tag",
    });
    expect(parseMap(undefined)).toBeUndefined();
  });

  it("rejects a word outside the vocabulary", () => {
    expect(() => parseMap("Pill=pillz")).toThrow(CliError);
    expect(() => parseMap("Pill=pillz")).toThrow(/not a uniskin vocabulary word/);
  });

  it("rejects a malformed pair", () => {
    expect(() => parseMap("Pill")).toThrow(/Name=word/);
    expect(() => parseMap("A=tag=x")).toThrow(/Name=word/);
  });
});

describe("--map on the command line", () => {
  it("scan accepts --map and lists the mapped usage as automatic", async () => {
    const out: string[] = [];
    const err: string[] = [];
    const io = { log: (m: string) => out.push(m), error: (m: string) => err.push(m) };
    expect(await main(["scan", fixture, "--map", "SheetContent=popover-surface"], io)).toBe(0);
    expect(out.join("\n")).toMatch(/app\/page\.tsx:\d+\s+automatic\s+<SheetContent/);
  });

  it("an unknown vocabulary word fails with exit code 1", async () => {
    const out: string[] = [];
    const err: string[] = [];
    const io = { log: (m: string) => out.push(m), error: (m: string) => err.push(m) };
    expect(await main(["scan", fixture, "--map", "SheetContent=drawer"], io)).toBe(1);
    expect(err.join("\n")).toContain('"drawer" is not a uniskin vocabulary word');
  });
});

describe("scan, generate and rewrite agree on the mapping", () => {
  it("scan labels mapped components automatic and unmapped ones unsupported", () => {
    const result = scanApp(fixture);
    const byName = Object.fromEntries(result.components.map((c) => [c.name, c]));
    expect(byName.DialogContent!.vocab).toBe("modal-box");
    expect(byName.TooltipContent!.vocab).toBe("tooltip-surface");
    expect(byName.SheetContent!.vocab).toBeNull();
    expect(byName.Pill!.vocab).toBeNull();

    const sheetUsage = result.items.find((i) => i.summary.startsWith("<SheetContent"));
    expect(sheetUsage?.label).toBe("unsupported");
    expect(sheetUsage?.summary).toContain("modal-box is already used");
    const dialogUsage = result.items.find((i) => i.summary.startsWith("<DialogContent"));
    expect(dialogUsage?.label).toBe("automatic");
  });

  it("a user mapping lets scan and generate port the component", async () => {
    const vocabulary = { SheetContent: "popover-surface" as const };
    const result = scanApp(fixture, { vocabulary });
    expect(result.components.find((c) => c.name === "SheetContent")!.vocab).toBe(
      "popover-surface",
    );
    const gen = await generate({ dir: fixture, vocabulary });
    expect(gen.report.components.map((c) => c.slot)).toContain("popover-surface");
    expect(gen.report.skippedComponents.map((s) => s.name)).not.toContain("SheetContent");
  });

  it("generate and rewrite skip the same components scan leaves unsupported", async () => {
    const gen = await generate({ dir: fixture });
    const skipped = gen.report.skippedComponents.map((s) => s.name).sort();
    expect(skipped).toEqual(["Pill", "SheetContent"]);
    expect(gen.report.components.map((c) => c.component).sort()).toEqual([
      "DialogContent",
      "TooltipContent",
    ]);

    // Hyphenated words must be quoted keys in the emitted adapter.
    expect(gen.code).toContain('"tooltip-surface": {');
    expect(gen.code).not.toMatch(/^\s+tooltip-surface: \{/m);

    const rw = planRewrite(fixture);
    expect(rw.skipped.map((s) => s.component).sort()).toEqual(["Pill", "SheetContent"]);
    expect(rw.rewritten.map((r) => r.component).sort()).toEqual([
      "DialogContent",
      "TooltipContent",
    ]);
  });
});
