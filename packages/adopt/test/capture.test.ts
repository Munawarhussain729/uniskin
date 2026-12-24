import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { enumerateCases, type RenderCase } from "../src/cases.js";
import { vocabularyName } from "../src/plan.js";
import { bundleCases } from "../src/render/bundle.js";
import {
  captureRenders,
  planJobs,
  SECTION_IDS,
  type CaptureManifest,
} from "../src/render/capture.js";
import { scanApp } from "../src/scan.js";

const fixture = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "sample-app",
);

const TIMEOUT = 240_000;

/** Bundle the given cases and capture them; CSS is empty so only the DOM matters. */
async function captureCases(
  cases: RenderCase[],
  opts: {
    modes?: string[];
    /** Modes that get an HTML shell; defaults to all of `modes`. */
    shells?: string[];
    concurrency?: number;
    batchSize?: number;
    out: string;
  },
): Promise<CaptureManifest> {
  const scan = scanApp(fixture, {});
  const components = scan.components.filter((c) => vocabularyName(c) !== null);
  const modes = opts.modes ?? ["tw4"];
  const buildDir = path.join(opts.out, "page");
  const cssDir = path.join(opts.out, "css");
  fs.mkdirSync(cssDir, { recursive: true });
  for (const m of ["base", ...modes]) fs.writeFileSync(path.join(cssDir, `${m}.css`), "");
  const bundle = await bundleCases({ root: fixture, cases, components, buildDir, themeClass: null });
  for (const mode of opts.shells ?? modes) {
    fs.writeFileSync(
      path.join(buildDir, `${mode}.html`),
      `<!doctype html><html lang="en" data-mode="${mode}"><head><meta charset="utf-8">` +
        `<link rel="stylesheet" href="/page.css"><link rel="stylesheet" href="/base.css">` +
        `<link rel="stylesheet" href="/${mode}.css"></head><body><div id="root"></div>` +
        `<script type="module" src="/entry.js"></script></body></html>`,
    );
  }
  return captureRenders({
    app: "sample",
    buildDir,
    cssDir,
    outDir: opts.out,
    modes,
    cases,
    stubs: bundle.stubs,
    notes: [],
    themeClass: null,
    concurrency: opts.concurrency,
    batchSize: opts.batchSize,
  });
}

function sampleCases(): RenderCase[] {
  return enumerateCases(scanApp(fixture, {})).cases;
}

describe("planJobs", () => {
  const cases = Array.from({ length: 7 }, (_, i) => ({ id: `c-${i}` }) as RenderCase);

  it("covers every mode × section × case exactly once, in plan order", () => {
    const jobs = planJobs(["tw3", "tw4"], SECTION_IDS, cases, 3);
    // 2 modes × 4 sections × ceil(7/3)=3 batches
    expect(jobs).toHaveLength(2 * 4 * 3);
    expect(jobs.map((j) => j.index)).toEqual(jobs.map((_, i) => i));
    const seen = new Map<string, number>();
    for (const job of jobs) {
      expect(job.cases.map((c) => c.id)).toEqual(cases.slice(job.from, job.to).map((c) => c.id));
      for (const c of job.cases) {
        const key = `${job.mode}/${job.section}/${c.id}`;
        seen.set(key, (seen.get(key) ?? 0) + 1);
      }
    }
    expect(seen.size).toBe(2 * 4 * 7);
    expect([...seen.values()].every((n) => n === 1)).toBe(true);
    expect(jobs[0]).toMatchObject({ mode: "tw3", section: "light-ltr", from: 0, to: 3 });
    expect(jobs.at(-1)).toMatchObject({ mode: "tw4", section: "dark-rtl", from: 6, to: 7 });
  });

  it("rejects a batch size that is not a positive integer", () => {
    expect(() => planJobs(["tw4"], SECTION_IDS, cases, 0)).toThrow(/batchSize/);
    expect(() => planJobs(["tw4"], SECTION_IDS, cases, 1.5)).toThrow(/batchSize/);
  });
});

describe("captureRenders", () => {
  it(
    "is deterministic: parallel pages and sequential runs write identical manifests and pixels",
    async () => {
      const cases = sampleCases().slice(0, 8);
      const a = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-cap-a-"));
      const b = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-cap-b-"));
      const seq = await captureCases(cases, { modes: ["tw4", "skin"], concurrency: 1, batchSize: 3, out: a });
      const par = await captureCases(cases, { modes: ["tw4", "skin"], concurrency: 4, batchSize: 3, out: b });

      expect(par.captures).toEqual(seq.captures);
      expect(par.failures).toEqual([]);
      for (const mode of ["tw4", "skin"]) {
        for (const section of SECTION_IDS) {
          for (const c of cases) {
            for (const state of ["rest", "hover", "focus-visible"] as const) {
              const s = seq.captures[mode]![section]![c.id]?.[state];
              if (!s) continue;
              expect(fs.readFileSync(path.join(b, s.shot))).toEqual(
                fs.readFileSync(path.join(a, s.shot)),
              );
            }
          }
        }
      }
    },
    TIMEOUT,
  );

  it(
    "records a failing case against itself and keeps capturing the rest",
    async () => {
      const real = sampleCases().slice(0, 4);
      // A case whose component is not in the bundle: its cell renders no
      // target element, so the capture has nothing to read.
      const broken: RenderCase = { ...real[0]!, id: "ghost-0", component: "NoSuchComponent" };
      const cases = [real[0]!, broken, ...real.slice(1)];
      const out = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-cap-fail-"));
      const manifest = await captureCases(cases, { concurrency: 2, batchSize: 2, out });

      expect(manifest.failures.map((f) => [f.mode, f.section, f.caseId])).toEqual(
        SECTION_IDS.map((s) => ["tw4", s, "ghost-0"]),
      );
      expect(manifest.failures[0]!.message).toMatch(/not rendered/);
      for (const section of SECTION_IDS) {
        const ghost = manifest.captures.tw4![section]!["ghost-0"]!;
        expect(ghost.error).toMatch(/not rendered/);
        expect(ghost.rest).toBeUndefined();
        // The cases around it still captured in full.
        for (const c of real) {
          expect(manifest.captures.tw4![section]![c.id]!.error).toBeUndefined();
          expect(manifest.captures.tw4![section]![c.id]!.rest).toBeDefined();
        }
      }
      expect(JSON.parse(fs.readFileSync(path.join(out, "manifest.json"), "utf8")).failures).toHaveLength(4);
    },
    TIMEOUT,
  );

  it(
    "records a page that never renders against every case in its slice",
    async () => {
      const cases = sampleCases().slice(0, 2);
      const out = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-cap-page-"));
      // "gone" has no HTML shell, so every page load fails at the render wait.
      const manifest = await captureCases(cases, {
        modes: ["gone"],
        shells: [],
        concurrency: 4,
        batchSize: 10,
        out,
      });
      expect(manifest.failures).toHaveLength(SECTION_IDS.length * cases.length);
      for (const section of SECTION_IDS) {
        for (const c of cases) {
          const cap = manifest.captures.gone![section]![c.id]!;
          expect(cap.error).toMatch(/waitForSelector|Timeout/);
          expect(cap.rest).toBeUndefined();
        }
      }
    },
    TIMEOUT,
  );
});
