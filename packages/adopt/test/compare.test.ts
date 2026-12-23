import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PNG } from "pngjs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { RenderCase } from "../src/cases.js";
import { assessReference, compareModes, cssDefines, mismatchReasons, PIXEL_LIMIT, sameStyle, sourcesOf } from "../src/compare.js";
import { diffPng } from "../src/pixels.js";
import { type CaptureManifest, type PseudoState, type StateCapture } from "../src/render/capture.js";
import { runReport, evaluate } from "../src/report.js";

/**
 * Synthetic captures: the render path is not ready to drive in CI, so these
 * tests build the manifest + screenshots directly and exercise compare/report.
 */

const SECTIONS = ["light-ltr", "light-rtl", "dark-ltr", "dark-rtl"];
const PIXELS = 1000; // 100 × 10 element screenshot

const STYLED: Record<string, string> = {
  "background-color": "rgb(10, 20, 30)",
  color: "rgb(255, 255, 255)",
  "padding-top": "8px",
  "padding-right": "12px",
  "padding-bottom": "8px",
  "padding-left": "12px",
  "border-top-width": "1px",
  "border-top-style": "solid",
  "border-top-color": "rgb(0, 0, 0)",
};

const UNSTYLED: Record<string, string> = {
  "background-color": "rgba(0, 0, 0, 0)",
  color: "rgb(0, 0, 0)",
  "padding-top": "0px",
  "padding-right": "0px",
  "padding-bottom": "0px",
  "padding-left": "0px",
  "border-top-width": "0px",
  "border-top-style": "none",
};

function cases(): RenderCase[] {
  const base = { slot: "button", state: "rest" as const, skinClasses: [], props: {}, partial: false, usageCount: 1 };
  return [
    {
      ...base,
      id: "button-1",
      component: "Button",
      file: "src/Button.tsx",
      line: 12,
      sources: [{ file: "src/Button.tsx", line: 12 }],
      desc: "variant=primary",
    },
    {
      ...base,
      id: "button-2",
      component: "Button",
      file: "src/Pages/Home.tsx",
      line: 40,
      sources: [{ file: "src/Pages/Home.tsx", line: 40 }],
      desc: "variant=ghost",
    },
  ];
}

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-compare-"));
  fs.mkdirSync(path.join(dir, "shots"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

function writePng(name: string, rgb: [number, number, number], changed = 0): string {
  const png = new PNG({ width: 100, height: 10 });
  for (let i = 0; i < PIXELS; i++) {
    const c = i < changed ? [rgb[0] ^ 0xff, rgb[1] ^ 0xff, rgb[2] ^ 0xff] : rgb;
    png.data[i * 4] = c[0]!;
    png.data[i * 4 + 1] = c[1]!;
    png.data[i * 4 + 2] = c[2]!;
    png.data[i * 4 + 3] = 255;
  }
  const shot = `shots/${name}.png`;
  fs.writeFileSync(path.join(dir, shot), PNG.sync.write(png));
  return shot;
}

interface Spec {
  style?: Record<string, string>;
  fill?: [number, number, number];
  /** Pixels that differ from the fill. */
  changed?: number;
  /** Omit this capture entirely. */
  omit?: boolean;
  /** Class tokens on the rendered element. */
  classes?: string[];
}
type Tweak = (mode: string, section: string, caseId: string) => Spec | undefined;

function state(
  mode: string,
  section: string,
  caseId: string,
  pseudo: PseudoState,
  spec: Spec,
): StateCapture {
  const shot = writePng(
    `${mode}__${section}__${caseId}__${pseudo}`,
    spec.fill ?? [10, 20, 30],
    spec.changed ?? 0,
  );
  const cls = spec.classes?.length ? ` class="${spec.classes.join(" ")}"` : "";
  return { styles: { ...(spec.style ?? STYLED) }, outerHTML: `<button${cls}></button>`, shot };
}

/** Build a manifest where every mode renders every case in every section. */
function build(
  modes: string[],
  tweak: Tweak = () => undefined,
  pseudos: PseudoState[] = ["rest", "hover"],
  list: RenderCase[] = cases(),
): CaptureManifest {
  const captures: CaptureManifest["captures"] = {};
  for (const mode of modes) {
    captures[mode] = {};
    for (const section of SECTIONS) {
      captures[mode][section] = {};
      for (const c of list) {
        const spec = tweak(mode, section, c.id) ?? {};
        if (spec.omit) continue;
        const perState: Partial<Record<PseudoState, StateCapture>> = {};
        for (const p of pseudos) perState[p] = state(mode, section, c.id, p, spec);
        captures[mode][section][c.id] = perState;
      }
    }
  }
  return {
    app: "fixture",
    modes,
    sections: SECTIONS,
    themeClass: null,
    cases: list,
    stubs: [],
    notes: [],
    captures,
  };
}

const log = (): { io: { log: (m: string) => void; error: (m: string) => void }; out: string[]; err: string[] } => {
  const out: string[] = [];
  const err: string[] = [];
  return { io: { log: (m) => out.push(m), error: (m) => err.push(m) }, out, err };
};

describe("style comparison", () => {
  it("treats colours within the tiny tolerance as equal", () => {
    expect(sameStyle("background-color", "rgb(10, 20, 30)", "rgb(11, 21, 31)")).toBe(true);
    expect(sameStyle("background-color", "rgb(10, 20, 30)", "rgb(40, 20, 30)")).toBe(false);
    expect(sameStyle("background-color", "rgba(0, 0, 0, 0.5)", "rgba(0, 0, 0, 0.52)")).toBe(false);
  });

  it("does not loosen non-colour properties", () => {
    expect(sameStyle("padding-top", "8px", "8.5px")).toBe(false);
  });
});

// Browser-default button: no app CSS, but it still has border and padding.
const BROWSER_DEFAULT_BUTTON: Record<string, string> = {
  "background-color": "rgb(239, 239, 239)",
  color: "rgb(0, 0, 0)",
  "padding-top": "1px",
  "padding-right": "6px",
  "padding-bottom": "1px",
  "padding-left": "6px",
  "border-top-width": "2px",
  "border-top-style": "outset",
  "border-top-color": "rgb(118, 118, 118)",
};
const USED_CLASSES = ["px-4", "py-2", "bg-blue-600", "hover:bg-blue-700", "w-1/2", "rounded-md"];
const TW3_CSS = [
  ".px-4{padding-left:1rem;padding-right:1rem}",
  ".py-2{padding-top:.5rem;padding-bottom:.5rem}",
  ".bg-blue-600{background-color:#2563eb}",
  ".hover\\:bg-blue-700:hover{background-color:#1d4ed8}",
  ".w-1\\/2{width:50%}",
  ".rounded-md{border-radius:.375rem}",
].join("\n");
// A few KB of rules, none of them component utilities.
const UNRELATED_CSS = [
  "*,::before,::after{box-sizing:border-box;border:0 solid}",
  ...Array.from({ length: 120 }, (_, i) => `.prose-section-${i} h${(i % 6) + 1}{margin-top:${i}px;color:#333}`),
].join("\n");

describe("css-based reference check", () => {
  it("flags a reference whose stylesheet has rules but none for the utilities the cases use", () => {
    const m = build(["tw4", "skin"], (mode) =>
      mode === "tw4"
        ? { style: BROWSER_DEFAULT_BUTTON, fill: [239, 239, 239], classes: USED_CLASSES }
        : undefined,
    );
    // Browser-default styling passes the styled-share check on its own.
    const styledOnly = assessReference(m, "tw4", UNRELATED_CSS);
    expect(styledOnly.styledShare).toBe(1);
    const a = assessReference(m, "tw4", UNRELATED_CSS, TW3_CSS);
    expect(a.unstyled).toBe(true);
    expect(a.reasons.join(" ")).toContain("defines 0 of the 6 utility classes");
  });

  it("flags the same reference when tw3 is not available", () => {
    const m = build(["tw4"], (mode) =>
      mode === "tw4" ? { style: BROWSER_DEFAULT_BUTTON, fill: [239, 239, 239], classes: USED_CLASSES } : undefined,
    );
    const a = assessReference(m, "tw4", UNRELATED_CSS);
    expect(a.unstyled).toBe(true);
    expect(a.reasons.join(" ")).toContain("none of the 6");
  });

  it("accepts a reference whose stylesheet defines the utilities", () => {
    const m = build(["tw4"], (mode) =>
      mode === "tw4" ? { style: BROWSER_DEFAULT_BUTTON, fill: [239, 239, 239], classes: USED_CLASSES } : undefined,
    );
    expect(assessReference(m, "tw4", TW3_CSS, TW3_CSS).unstyled).toBe(false);
  });

  it("matches escaped selectors the way Tailwind writes them", () => {
    expect(cssDefines(TW3_CSS, "hover:bg-blue-700")).toBe(true);
    expect(cssDefines(TW3_CSS, "w-1/2")).toBe(true);
    expect(cssDefines(".\\31 0{width:2.5rem}", "10")).toBe(true);
    expect(cssDefines(".px-40{padding:10rem}", "px-4")).toBe(false);
    expect(cssDefines(".px-4x{}", "px-4")).toBe(false);
  });

  it("exits non-zero for that reference through the report", () => {
    const m = build(["tw4", "skin"], (mode) =>
      mode === "tw4" ? { style: BROWSER_DEFAULT_BUTTON, fill: [239, 239, 239], classes: USED_CLASSES } : undefined,
    );
    fs.mkdirSync(path.join(dir, "css"));
    fs.writeFileSync(path.join(dir, "css", "tw4.css"), UNRELATED_CSS);
    fs.writeFileSync(path.join(dir, "css", "tw3.css"), TW3_CSS);
    const h = log();
    expect(runReport({ app: "fixture", manifest: m, outDir: dir, skipped: [], needsReview: 0 }, h.io)).toBe(1);
    expect(h.err.join("\n")).toContain("looks unstyled");
  });
});

describe("pixel comparison", () => {
  it("reports size mismatches as a full difference", () => {
    const a = new PNG({ width: 2, height: 2 });
    const b = new PNG({ width: 3, height: 2 });
    const r = diffPng(PNG.sync.write(a), PNG.sync.write(b));
    expect(r.sizeMismatch).toBe(true);
    expect(r.ratio).toBe(1);
  });
});

describe("compareModes", () => {
  it("matches a skin that renders the same as tw4", () => {
    const m = build(["tw4", "skin"]);
    const cmp = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    expect(cmp.total).toBe(8);
    expect(cmp.matched).toBe(8);
    expect(cmp.compared).toBe(8);
    expect(cmp.rate).toBe(1);
  });

  it("catches a deliberately broken style and names the property", () => {
    const m = build(["tw4", "skin"], (mode, section, id) =>
      mode === "skin" && section === "light-ltr" && id === "button-1"
        ? { style: { ...STYLED, "background-color": "rgb(255, 0, 0)" }, fill: [255, 0, 0] }
        : undefined,
    );
    const cmp = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    expect(cmp.matched).toBe(7);
    const broken = cmp.units.find((u) => u.caseId === "button-1" && u.section === "light-ltr")!;
    expect(broken.pass).toBe(false);
    const problems = broken.checks.flatMap((c) => c.problems);
    expect(problems).toContainEqual(
      expect.objectContaining({ kind: "style", prop: "background-color", candidate: "rgb(255, 0, 0)" }),
    );
  });

  it("fails a unit at or over the pixel limit and passes one under it (4 of 1000 vs 6 of 1000)", () => {
    const limit = PIXELS * PIXEL_LIMIT; // 5 pixels
    expect(limit).toBe(5);
    const m = build(["tw4", "skin"], (mode, section, id) => {
      if (mode !== "skin" || section !== "dark-rtl") return undefined;
      return id === "button-1" ? { changed: 4 } : { changed: 6 };
    });
    const cmp = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    const under = cmp.units.find((u) => u.caseId === "button-1" && u.section === "dark-rtl")!;
    const over = cmp.units.find((u) => u.caseId === "button-2" && u.section === "dark-rtl")!;
    expect(under.pass).toBe(true);
    expect(over.pass).toBe(false);
    expect(over.checks.flatMap((c) => c.problems)).toContainEqual(expect.objectContaining({ kind: "pixel" }));
  });

  it("treats a capture missing on the candidate side as a failure", () => {
    const m = build(["tw4", "skin"], (mode, section, id) =>
      mode === "skin" && section === "light-ltr" && id === "button-2" ? { omit: true } : undefined,
    );
    const cmp = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    const unit = cmp.units.find((u) => u.caseId === "button-2" && u.section === "light-ltr")!;
    expect(unit.pass).toBe(false);
    expect(unit.checks.flatMap((c) => c.problems)).toContainEqual({ kind: "missing", side: "candidate" });
  });

  it("treats a capture missing on the reference side as a failure", () => {
    const m = build(["tw4", "skin"], (mode, section, id) =>
      mode === "tw4" && section === "light-ltr" && id === "button-2" ? { omit: true } : undefined,
    );
    const cmp = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    const unit = cmp.units.find((u) => u.caseId === "button-2" && u.section === "light-ltr")!;
    expect(unit.pass).toBe(false);
    expect(unit.checks.flatMap((c) => c.problems)).toContainEqual({ kind: "missing", side: "reference" });
  });

  it("fails a case when only one pseudo state is missing", () => {
    const m = build(["tw4", "skin"]);
    delete m.captures.skin!["light-ltr"]!["button-1"]!.hover;
    const cmp = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    const unit = cmp.units.find((u) => u.caseId === "button-1" && u.section === "light-ltr")!;
    expect(unit.pass).toBe(false);
  });

  it("keeps tw3 vs tw4 differences out of the skin score", () => {
    const m = build(["tw4", "skin", "tw3"], (mode, section, id) =>
      mode === "tw3" && id === "button-2" ? { style: { ...STYLED, "padding-top": "10px" } } : undefined,
    );
    const skin = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    const upgrade = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "tw3" });
    expect(skin.rate).toBe(1);
    expect(upgrade.matched).toBe(4);
    expect(upgrade.total).toBe(8);
  });
});

describe("assessReference", () => {
  it("flags an unstyled tw4 reference from an empty stylesheet", () => {
    const m = build(["tw4"], () => ({ style: UNSTYLED, fill: [255, 255, 255] }));
    const a = assessReference(m, "tw4", "");
    expect(a.unstyled).toBe(true);
    expect(a.reasons.join(" ")).toContain("empty");
  });

  it("flags a reference whose captures show no styling even with CSS present", () => {
    const m = build(["tw4"], () => ({ style: UNSTYLED, fill: [255, 255, 255] }));
    const a = assessReference(m, "tw4", ".ui-button{color:red}");
    expect(a.unstyled).toBe(true);
    expect(a.styledShare).toBe(0);
  });

  it("accepts a styled reference", () => {
    const m = build(["tw4"]);
    expect(assessReference(m, "tw4", ".a{color:red}").unstyled).toBe(false);
  });
});

describe("runReport", () => {
  it("writes a self-contained report that shows the broken style and its source", () => {
    const m = build(["tw4", "skin"], (mode, section, id) =>
      mode === "skin" && section === "light-ltr" && id === "button-1"
        ? { style: { ...STYLED, "background-color": "rgb(255, 0, 0)" }, fill: [255, 0, 0] }
        : undefined,
    );
    fs.mkdirSync(path.join(dir, "css"));
    fs.writeFileSync(path.join(dir, "css", "tw4.css"), ".ui-button{background:#0a141e}");
    const h = log();
    const code = runReport({ app: "fixture", manifest: m, outDir: dir, skipped: [{ kind: "wrapper", component: "Wrap", file: "src/Wrap.tsx", line: 3, reason: "forwards props" }, { kind: "wrapper", component: "Wrap", file: "src/Wrap.tsx", line: 9, reason: "forwards props" }, { kind: "unresolved", component: "Button", file: "src/Dyn.tsx", line: 5, reason: "dynamic className" }], needsReview: 3 }, h.io);
    expect(code).toBe(0);
    expect(h.out.join("\n")).toContain("87.5%");
    const html = fs.readFileSync(path.join(dir, "report.html"), "utf8");
    expect(html).toContain("src/Button.tsx:12");
    expect(html).toContain("background-color");
    expect(html).toContain("rgb(255, 0, 0)");
    expect(html).toContain("data:image/png;base64,");
    expect(html).not.toMatch(/src="shots\//);
    expect(html).toContain("usages needing review");
  });

  it("exits non-zero when the tw4 reference looks unstyled", () => {
    const m = build(["tw4", "skin"], (mode) => (mode === "tw4" ? { style: UNSTYLED, fill: [255, 255, 255] } : undefined));
    fs.mkdirSync(path.join(dir, "css"));
    fs.writeFileSync(path.join(dir, "css", "tw4.css"), "");
    const h = log();
    expect(runReport({ app: "fixture", manifest: m, outDir: dir, skipped: [], needsReview: 0 }, h.io)).toBe(1);
    expect(h.err.join("\n")).toContain("looks unstyled");
  });

  it("exits non-zero when nothing was compared", () => {
    const m = build(["tw4", "skin"], (mode) => (mode === "skin" ? { omit: true } : undefined));
    const r = evaluate({ app: "fixture", manifest: m, outDir: dir, skipped: [], needsReview: 0 }, ".a{color:red}");
    expect(r.skin.compared).toBe(0);
    const h = log();
    expect(runReport({ app: "fixture", manifest: m, outDir: dir, skipped: [], needsReview: 0 }, h.io)).toBe(1);
    expect(h.err.join("\n")).toContain("nothing was compared");
  });

  it("exits non-zero when the skin mode was not rendered", () => {
    const m = build(["tw4"]);
    const h = log();
    expect(runReport({ app: "fixture", manifest: m, outDir: dir, skipped: [], needsReview: 0 }, h.io)).toBe(1);
    expect(h.err.join("\n")).toContain("skin was not rendered");
  });
});

function caseOf(
  id: string,
  opts: { partial: boolean; usageCount: number; sources?: { file: string; line: number }[] },
): RenderCase {
  const sources = opts.sources ?? [{ file: `src/${id}.tsx`, line: 1 }];
  return {
    slot: "button",
    state: "rest",
    skinClasses: [],
    props: {},
    id,
    component: "Button",
    file: sources[0]!.file,
    line: sources[0]!.line,
    sources,
    usageCount: opts.usageCount,
    partial: opts.partial,
    desc: `case ${id}`,
  };
}

const RED_BG = { ...STYLED, "background-color": "rgb(255, 0, 0)" };

describe("match summaries", () => {
  it("splits complete and partial rates and weights each case by its usages", () => {
    const list = [
      caseOf("button-1", { partial: false, usageCount: 1 }),
      caseOf("button-2", { partial: true, usageCount: 3 }),
      caseOf("button-3", { partial: true, usageCount: 1 }),
    ];
    const m = build(
      ["tw4", "skin"],
      (mode, _section, id) => (mode === "skin" && id === "button-1" ? { style: RED_BG } : undefined),
      undefined,
      list,
    );
    const { summary } = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    expect(summary.complete).toEqual({ matched: 0, total: 4, rate: 0 });
    expect(summary.partial).toEqual({ matched: 8, total: 8, rate: 1 });
    expect(summary.combined.rate).toBeCloseTo(8 / 12);
    // weights 1 + 3 + 1 per section; passing weight 3 + 1 per section
    expect(summary.weighted).toEqual({ matched: 16, total: 20, rate: 0.8 });
  });
});

describe("capture errors", () => {
  it("counts a case with a recorded capture error as a failure", () => {
    const m = build(["tw4", "skin"]);
    for (const section of SECTIONS) m.captures.skin![section]!["button-2"] = { error: "render timed out" };
    const cmp = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    const failed = cmp.units.filter((u) => u.caseId === "button-2");
    expect(failed).toHaveLength(4);
    for (const u of failed) {
      expect(u.pass).toBe(false);
      expect(u.captureError).toBe("candidate: render timed out");
    }
    expect(cmp.matched).toBe(4);
    expect(mismatchReasons(cmp.units)).toContainEqual({ reason: "capture error", cases: 1 });
  });
});

describe("mismatch reasons and sources", () => {
  it("groups failing cases by reason, counting each case once", () => {
    const m = build(["tw4", "skin"], (mode, _section, id) => {
      if (mode !== "skin") return undefined;
      if (id === "button-1") return { style: RED_BG };
      if (id === "button-2") return { style: { ...STYLED, "background-color": "rgb(255, 0, 0)", "padding-top": "4px" } };
      return undefined;
    });
    const cmp = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    expect(mismatchReasons(cmp.units)).toEqual([
      { reason: "background-color", cases: 2 },
      { reason: "padding-top", cases: 1 },
    ]);
  });

  it("lists every usage source of a failing case", () => {
    const list = [
      caseOf("button-1", {
        partial: false,
        usageCount: 2,
        sources: [
          { file: "src/Button.tsx", line: 12 },
          { file: "src/Pages/Home.tsx", line: 40 },
        ],
      }),
    ];
    const m = build(["tw4", "skin"], (mode) => (mode === "skin" ? { style: RED_BG } : undefined), undefined, list);
    const cmp = compareModes({ manifest: m, outDir: dir, reference: "tw4", candidate: "skin" });
    expect(sourcesOf(cmp.units[0]!)).toEqual([
      { file: "src/Button.tsx", line: 12 },
      { file: "src/Pages/Home.tsx", line: 40 },
    ]);
  });
});

describe("report summary", () => {
  it("prints the rates, skip kinds and top reasons, and lists every source in the HTML", () => {
    const list = [
      caseOf("button-1", {
        partial: false,
        usageCount: 2,
        sources: [
          { file: "src/Button.tsx", line: 12 },
          { file: "src/Pages/Home.tsx", line: 40 },
        ],
      }),
      caseOf("button-3", { partial: true, usageCount: 1 }),
    ];
    const m = build(["tw4", "skin"], (mode, _s, id) => (mode === "skin" && id === "button-1" ? { style: RED_BG } : undefined), undefined, list);
    fs.mkdirSync(path.join(dir, "css"));
    fs.writeFileSync(path.join(dir, "css", "tw4.css"), ".ui-button{background:#0a141e}");
    const skipped = [
      { kind: "wrapper" as const, component: "Wrap", file: "src/Wrap.tsx", line: 3, reason: "forwards props" },
      { kind: "wrapper" as const, component: "Wrap", file: "src/Wrap.tsx", line: 9, reason: "forwards props" },
      { kind: "unresolved" as const, component: "Button", file: "src/Dyn.tsx", line: 5, reason: "dynamic className" },
    ];
    const h = log();
    expect(runReport({ app: "fixture", manifest: m, outDir: dir, skipped, needsReview: 3 }, h.io)).toBe(0);
    const out = h.out.join("\n");
    expect(out).toContain("complete cases   0.0% (0/4)");
    expect(out).toContain("partial cases    100.0% (4/4)");
    expect(out).toContain("combined         50.0% (4/8)");
    expect(out).toContain("usage-weighted   ");
    expect(out).toContain("skipped 3 (wrapper 2, unresolved 1) · needs review 3");
    expect(out).toContain("background-color: 1 case(s)");
    const html = fs.readFileSync(path.join(dir, "report.html"), "utf8");
    expect(html.indexOf("Top mismatch reasons")).toBeLessThan(html.indexOf("Skin vs Tailwind 4"));
    expect(html).toContain("src/Button.tsx:12");
    expect(html).toContain("src/Pages/Home.tsx:40");
    expect(html).toContain("wrapper");
  });
});
