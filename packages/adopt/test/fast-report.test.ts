import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PNG } from "pngjs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { RenderCase } from "../src/cases.js";
import { compareModes } from "../src/compare.js";
import { sampleCases } from "../src/commands/check.js";
import { main } from "../src/cli/main.js";
import { diffPng } from "../src/pixels.js";
import type { CaptureManifest, StateCapture } from "../src/render/capture.js";
import { EXAMPLES_PER_REASON, runReport } from "../src/report.js";

/** Invented fixtures only: synthetic cases, colours and screenshots. */

const STYLE = {
  "background-color": "rgb(10, 20, 30)",
  color: "rgb(255, 255, 255)",
};

function caseOf(component: string, state: RenderCase["state"], n: number): RenderCase {
  const id = `${component.toLowerCase()}-${state}-${n}`;
  return {
    id,
    component,
    slot: component.toLowerCase(),
    file: `src/${component}.tsx`,
    line: n,
    sources: [{ file: `src/${component}.tsx`, line: n }],
    usageCount: 1,
    partial: false,
    props: {},
    state,
    skinClasses: [],
    desc: `state=${state} n=${n}`,
  } as RenderCase;
}

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-fast-"));
  fs.mkdirSync(path.join(dir, "shots"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

function png(rgb: [number, number, number]): Buffer {
  const p = new PNG({ width: 20, height: 5 });
  for (let i = 0; i < 100; i++) {
    p.data[i * 4] = rgb[0];
    p.data[i * 4 + 1] = rgb[1];
    p.data[i * 4 + 2] = rgb[2];
    p.data[i * 4 + 3] = 255;
  }
  return PNG.sync.write(p);
}

function shot(name: string, bytes: Buffer): string {
  const rel = `shots/${name}.png`;
  fs.writeFileSync(path.join(dir, rel), bytes);
  return rel;
}

function capture(name: string, styles: Record<string, string>, bytes: Buffer): StateCapture {
  return { styles, outerHTML: "<button></button>", shot: shot(name, bytes) };
}

describe("diffPng fast paths", () => {
  it("does not decode byte-identical files (garbage bytes would throw if decoded)", () => {
    const junk = Buffer.from("not a png at all");
    expect(diffPng(junk, Buffer.from(junk))).toEqual({ ratio: 0, sizeMismatch: false, diffPng: null });
  });

  it("skips the diff image when asked, but still measures the ratio", () => {
    const r = diffPng(png([0, 0, 0]), png([255, 255, 255]), false);
    expect(r.ratio).toBe(1);
    expect(r.diffPng).toBeNull();
    expect(diffPng(png([0, 0, 0]), png([255, 255, 255])).diffPng).not.toBeNull();
  });
});

describe("compareModes skips pixels for style mismatches", () => {
  it("fails on the style without decoding the screenshots", () => {
    // Both screenshots are junk: decoding would throw, so a clean result shows
    // the pixel stage was skipped for this check.
    const manifest: CaptureManifest = {
      app: "fixture",
      modes: ["tw4", "skin"],
      sections: ["light-ltr"],
      themeClass: null,
      cases: [caseOf("Button", "rest", 1)],
      stubs: [],
      notes: [],
      failures: [],
      captures: {
        tw4: { "light-ltr": { "button-rest-1": { rest: capture("r", STYLE, Buffer.from("junk-a")) } } },
        skin: {
          "light-ltr": {
            "button-rest-1": { rest: capture("s", { ...STYLE, color: "rgb(0, 0, 0)" }, Buffer.from("junk-b")) },
          },
        },
      },
    };
    const cmp = compareModes({ manifest, outDir: dir, reference: "tw4", candidate: "skin" });
    expect(cmp.units[0]!.pass).toBe(false);
    const problems = cmp.units[0]!.checks.flatMap((c) => c.problems);
    expect(problems).toEqual([expect.objectContaining({ kind: "style", prop: "color" })]);
  });
});

describe("sampleCases", () => {
  const list: RenderCase[] = [];
  for (const component of ["Button", "Input", "Badge"]) {
    for (const state of ["rest", "disabled", "loading", "invalid"] as const) {
      for (let n = 0; n < 50; n++) list.push(caseOf(component, state, n));
    }
  }

  it("returns the same cases on every call, in input order", () => {
    const a = sampleCases(list, 24).map((c) => c.id);
    const b = sampleCases(list, 24).map((c) => c.id);
    expect(a).toEqual(b);
    expect(a).toHaveLength(24);
    const position = new Map(list.map((c, i) => [c.id, i]));
    const idx = a.map((id) => position.get(id)!);
    expect([...idx].sort((x, y) => x - y)).toEqual(idx);
  });

  it("spreads the sample evenly across every component and state before repeating one", () => {
    const picked = sampleCases(list, 24);
    const groups = new Map<string, number>();
    for (const c of picked) groups.set(`${c.component}/${c.state}`, (groups.get(`${c.component}/${c.state}`) ?? 0) + 1);
    expect(groups.size).toBe(12);
    expect([...groups.values()].every((n) => n === 2)).toBe(true);
  });

  it("returns everything when the sample is at least the number of cases", () => {
    expect(sampleCases(list, list.length)).toBe(list);
    expect(sampleCases(list, list.length + 10)).toBe(list);
  });
});

describe("--sample CLI option", () => {
  it("rejects zero, negatives and non-integers", async () => {
    for (const bad of ["0", "-3", "2.5", "many"]) {
      const err: string[] = [];
      const code = await main(["check", dir, `--sample=${bad}`], { log: () => undefined, error: (m) => err.push(m) });
      expect(code).toBe(1);
      expect(err.join("\n")).toContain("--sample must be a whole number");
    }
  });
});

describe("runReport output size and summary", () => {
  it("embeds only a few examples per reason and writes summary.json", () => {
    const list = Array.from({ length: 30 }, (_, i) => caseOf("Button", "rest", i));
    const captures: CaptureManifest["captures"] = { tw4: { "light-ltr": {} }, skin: { "light-ltr": {} } };
    for (const c of list) {
      captures.tw4["light-ltr"]![c.id] = { rest: capture(`t-${c.id}`, STYLE, png([10, 20, 30])) };
      captures.skin["light-ltr"]![c.id] = {
        rest: capture(`k-${c.id}`, { ...STYLE, color: "rgb(0, 0, 0)" }, png([10, 20, 30])),
      };
    }
    const manifest: CaptureManifest = {
      app: "fixture",
      modes: ["tw4", "skin"],
      sections: ["light-ltr"],
      themeClass: null,
      cases: list,
      stubs: [],
      notes: [],
      failures: [],
      captures,
    };
    fs.mkdirSync(path.join(dir, "css"));
    fs.writeFileSync(path.join(dir, "css", "tw4.css"), ".ui-button{background-color:#0a141e}");
    const lines: string[] = [];
    const code = runReport(
      {
        app: "fixture",
        manifest,
        outDir: dir,
        skipped: [],
        needsReview: 0,
        sample: { size: 30, of: 400 },
      },
      { log: (m) => lines.push(m), error: () => undefined },
    );
    expect(code).toBe(0);
    expect(lines.join("\n")).toContain("SAMPLE: 30 of 400 cases");

    const html = fs.readFileSync(path.join(dir, "report.html"), "utf8");
    // Two figures (tw4 + skin) per embedded example; the color reason caps the examples.
    expect((html.match(/<img /g) ?? []).length).toBe(EXAMPLES_PER_REASON * 2);
    expect(html).toContain("Sample: 30 of 400 cases");
    expect(html).toContain("more failing cases (no screenshots)");

    const summary = JSON.parse(fs.readFileSync(path.join(dir, "summary.json"), "utf8"));
    expect(summary.sample).toEqual({ size: 30, of: 400 });
    expect(summary.failing).toHaveLength(30);
    expect(summary.reasons).toEqual([{ reason: "color", cases: 30 }]);
    expect(summary.skin.summary.combined).toMatchObject({ matched: 0, total: 30, rate: 0 });
  });
});
