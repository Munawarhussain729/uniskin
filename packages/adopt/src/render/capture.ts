import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import type { Page } from "playwright";
import type { RenderCase } from "../cases.js";

/**
 * Drive the rendered pages in headless Chromium: every case, in every
 * section (theme × direction), in rest + hover + focus-visible. Captures
 * computed styles, outerHTML and an element screenshot per state into a
 * manifest the compare step (PR5) scores.
 *
 * Work is split into jobs of one (mode, section, batch of cases). Each job
 * loads a page that renders only that slice (see `section`/`from`/`to` in
 * the entry), so no page holds the whole matrix. Jobs run on a small pool of
 * pages in parallel. Results are assembled in plan order, so the manifest is
 * identical regardless of completion order.
 */

export const PSEUDO_STATES = ["rest", "hover", "focus-visible"] as const;
export type PseudoState = (typeof PSEUDO_STATES)[number];

export const SECTION_IDS = ["light-ltr", "light-rtl", "dark-ltr", "dark-rtl"] as const;

/** One core stays free for the server; past 8 pages memory is the limit. */
export const DEFAULT_CONCURRENCY = Math.max(1, Math.min(8, os.availableParallelism() - 1));
export const DEFAULT_BATCH_SIZE = 40;

/** Computed-style properties captured per element. */
const STYLE_PROPS = [
  "display",
  "box-sizing",
  "position",
  "width",
  "height",
  "min-width",
  "min-height",
  "max-width",
  "max-height",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "border-top-style",
  "border-right-style",
  "border-bottom-style",
  "border-left-style",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-right-radius",
  "border-bottom-left-radius",
  "background-color",
  "background-image",
  "color",
  "caret-color",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "letter-spacing",
  "text-transform",
  "text-decoration-line",
  "text-decoration-color",
  "text-align",
  "white-space",
  "vertical-align",
  "direction",
  "box-shadow",
  "outline-width",
  "outline-style",
  "outline-color",
  "outline-offset",
  "opacity",
  "cursor",
  "transform",
  "transition-property",
  "align-items",
  "justify-content",
  "gap",
  "appearance",
  "pointer-events",
];

export interface StateCapture {
  styles: Record<string, string>;
  outerHTML: string;
  /** Screenshot path relative to the output dir. */
  shot: string;
  /** For the focus-visible capture: did :focus-visible actually match? */
  focusVisible?: boolean;
}

/**
 * One case in one mode × section. `error` is set when the case could not be
 * captured; such a case carries no states and must never count as a match.
 */
export type CaseCapture = Partial<Record<PseudoState, StateCapture>> & {
  error?: string;
};

export interface CaptureFailure {
  mode: string;
  section: string;
  caseId: string;
  message: string;
}

export interface CaptureManifest {
  app: string;
  modes: string[];
  sections: string[];
  themeClass: string | null;
  cases: RenderCase[];
  stubs: { specifier: string; importer: string; names: string[] }[];
  notes: string[];
  /** captures[mode][section][caseId] */
  captures: Record<string, Record<string, Record<string, CaseCapture>>>;
  /** Every failed case, in plan order. */
  failures: CaptureFailure[];
}

export interface CaptureOptions {
  app: string;
  /** Directory containing entry.js + page.css + <mode>.html. */
  buildDir: string;
  /** Directory containing base.css + <mode>.css. */
  cssDir: string;
  /** Where shots + manifest.json go. */
  outDir: string;
  modes: string[];
  cases: RenderCase[];
  stubs: CaptureManifest["stubs"];
  notes: string[];
  themeClass: string | null;
  extraCssFiles?: string[];
  /** Pages captured in parallel. Default 4. */
  concurrency?: number;
  /** Cases rendered per page load. Default 40. */
  batchSize?: number;
}

export interface CaptureJob {
  /** Position in plan order; results are assembled by this index. */
  index: number;
  mode: string;
  section: string;
  /** Half-open index range into the case list the job covers. */
  from: number;
  to: number;
  cases: RenderCase[];
}

/** Split the matrix into page-sized jobs, in deterministic plan order. */
export function planJobs(
  modes: string[],
  sections: readonly string[],
  cases: RenderCase[],
  batchSize: number,
): CaptureJob[] {
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new Error(`adopt check: batchSize must be a positive integer, got ${batchSize}`);
  }
  const jobs: CaptureJob[] = [];
  for (const mode of modes) {
    for (const section of sections) {
      for (let from = 0; from < cases.length; from += batchSize) {
        const to = Math.min(from + batchSize, cases.length);
        jobs.push({
          index: jobs.length,
          mode,
          section,
          from,
          to,
          cases: cases.slice(from, to),
        });
      }
    }
  }
  return jobs;
}

const MIME: Record<string, string> = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

function serve(dirs: string[]): Promise<{ url: string; close: () => void }> {
  const server = http.createServer((req, res) => {
    const url = (req.url ?? "/").split("?")[0]!;
    for (const dir of dirs) {
      const file = path.join(dir, decodeURIComponent(url));
      if (file.startsWith(dir) && fs.existsSync(file) && fs.statSync(file).isFile()) {
        res.writeHead(200, { "content-type": MIME[path.extname(file)] ?? "application/octet-stream" });
        res.end(fs.readFileSync(file));
        return;
      }
    }
    res.writeHead(404).end("not found");
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      resolve({ url: `http://127.0.0.1:${port}`, close: () => server.close() });
    });
  });
}

const errorMessage = (e: unknown): string =>
  (e instanceof Error ? e.message : String(e)).split("\n")[0]!.slice(0, 300);

function snapOutward(r: Rect): Rect {
  const x = Math.floor(r.x);
  const y = Math.floor(r.y);
  return { x, y, width: Math.ceil(r.x + r.width) - x, height: Math.ceil(r.y + r.height) - y };
}

const cellSelector = (section: string, caseId: string) =>
  `[data-section="${section}"] [data-case-id="${caseId}"] .adopt-target`;

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Capture one case's states on an already-loaded page. Actionability checks
 * are bypassed on purpose: states are driven with direct DOM focus and raw
 * mouse coordinates, and the screenshot is a clip of the element's rect, so
 * no "element is not stable" wait can stall the run.
 */
async function captureCell(
  page: Page,
  job: CaptureJob,
  c: RenderCase,
  outDir: string,
): Promise<CaseCapture> {
  const sel = cellSelector(job.section, c.id);
  const meta = await page.evaluate((s: string) => {
    const e = document.querySelector<HTMLElement>(s);
    if (!e) return null;
    // Scroll only when out of view, as Playwright's element screenshot does,
    // so sub-pixel placement (and therefore anti-aliasing) matches it.
    let r = e.getBoundingClientRect();
    const inView = r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
    if (!inView) {
      e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      r = e.getBoundingClientRect();
    }
    return {
      rect: { x: r.x, y: r.y, width: r.width, height: r.height },
      pointerEvents: getComputedStyle(e).pointerEvents,
      disabled: e.hasAttribute("disabled") || e.getAttribute("aria-disabled") === "true",
    };
  }, sel);
  if (!meta) return { error: "cell not rendered" };

  const perState: Partial<Record<PseudoState, StateCapture>> = {};
  for (const pseudo of PSEUDO_STATES) {
    // pointer-events:none elements can't be hovered; disabled ones can't be
    // focused — those states are absent by design.
    if (pseudo === "hover" && meta.pointerEvents === "none") continue;
    if (pseudo === "focus-visible") {
      if (meta.disabled) continue;
      const focused = await page.evaluate((s: string) => {
        const e = document.querySelector<HTMLElement>(s);
        if (!e) return false;
        e.focus({ preventScroll: true });
        return document.activeElement === e;
      }, sel);
      if (!focused) continue;
    }
    if (pseudo === "hover") {
      const r = meta.rect;
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    }
    const read = await page.evaluate(
      ([s, props, withFocus]: [string, string[], boolean]) => {
        const e = document.querySelector<HTMLElement>(s);
        if (!e) return null;
        const cs = getComputedStyle(e);
        const styles: Record<string, string> = {};
        for (const p of props) styles[p] = cs.getPropertyValue(p);
        const r = e.getBoundingClientRect();
        return {
          styles,
          outerHTML: e.outerHTML,
          focusVisible: withFocus ? e.matches(":focus-visible") : undefined,
          rect: { x: r.x, y: r.y, width: r.width, height: r.height } as Rect,
        };
      },
      [sel, STYLE_PROPS, pseudo === "focus-visible"] as [string, string[], boolean],
    );
    if (!read) return { error: `${pseudo}: cell vanished` };
    const shot = `shots/${job.mode}__${job.section}__${c.id}__${pseudo}.png`;
    await page.screenshot({
      path: path.join(outDir, shot),
      // Snap outward to whole pixels, as Playwright's element screenshot does.
      clip: snapOutward(read.rect),
      animations: "disabled",
      caret: "hide",
      timeout: 15_000,
    });
    perState[pseudo] = {
      styles: read.styles,
      outerHTML: read.outerHTML,
      shot,
      ...(read.focusVisible !== undefined ? { focusVisible: read.focusVisible } : {}),
    };
    if (pseudo === "hover") await page.mouse.move(0, 0);
    if (pseudo === "focus-visible") {
      await page.evaluate((s: string) => document.querySelector<HTMLElement>(s)?.blur(), sel);
    }
  }
  return perState;
}

/**
 * Run one job on a page: load the slice, then capture each case. A case
 * that throws is recorded against itself and the job continues.
 */
async function runJob(
  page: Page,
  baseUrl: string,
  job: CaptureJob,
  outDir: string,
  only: RenderCase[] = job.cases,
): Promise<Record<string, CaseCapture>> {
  await page.goto(`${baseUrl}/${job.mode}.html?section=${job.section}&from=${job.from}&to=${job.to}`);
  await page.waitForSelector("html[data-rendered]", { timeout: 30_000 });
  // Keyboard interaction once so later programmatic focus() matches
  // :focus-visible (Chromium's keyboard-modality heuristic).
  await page.keyboard.press("Tab");
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  const out: Record<string, CaseCapture> = {};
  for (const c of only) {
    try {
      out[c.id] = await captureCell(page, job, c, outDir);
    } catch (e) {
      out[c.id] = { error: errorMessage(e) };
    }
  }
  return out;
}

export async function captureRenders(opts: CaptureOptions): Promise<CaptureManifest> {
  const { chromium } = await import("playwright");
  fs.mkdirSync(path.join(opts.outDir, "shots"), { recursive: true });

  const sections = [...SECTION_IDS];
  const jobs = planJobs(opts.modes, sections, opts.cases, opts.batchSize ?? DEFAULT_BATCH_SIZE);
  const concurrency = Math.max(1, Math.min(opts.concurrency ?? DEFAULT_CONCURRENCY, jobs.length));

  const { url, close } = await serve([opts.cssDir, opts.buildDir]);
  const results: (Record<string, CaseCapture> | undefined)[] = new Array(jobs.length);
  try {
    const browser = await chromium.launch();
    try {
      const viewport = { width: 1500, height: 1000 };
      let next = 0;
      const worker = async () => {
        let page = await browser.newPage({ viewport });
        try {
          while (next < jobs.length) {
            const job = jobs[next++]!;
            try {
              // A loaded machine can time a page or a screenshot out: try
              // the whole slice, or just the failed cases, once more.
              let first: Record<string, CaseCapture>;
              try {
                first = await runJob(page, url, job, opts.outDir);
              } catch {
                await page.close().catch(() => undefined);
                page = await browser.newPage({ viewport });
                first = await runJob(page, url, job, opts.outDir);
              }
              const failed = job.cases.filter((c) => first[c.id]?.error !== undefined);
              if (failed.length > 0) {
                Object.assign(first, await runJob(page, url, job, opts.outDir, failed));
              }
              results[job.index] = first;
            } catch (e) {
              // Page-level failure (load, crash): fail the whole slice,
              // replace the page, and keep the run going.
              const message = errorMessage(e);
              results[job.index] = Object.fromEntries(
                job.cases.map((c) => [c.id, { error: message }]),
              );
              await page.close().catch(() => undefined);
              page = await browser.newPage({ viewport });
            }
          }
        } finally {
          await page.close().catch(() => undefined);
        }
      };
      await Promise.all(Array.from({ length: concurrency }, worker));
    } finally {
      await browser.close();
    }
  } finally {
    close();
  }

  // Assemble in plan order so the manifest never depends on scheduling.
  const captures: CaptureManifest["captures"] = {};
  const failures: CaptureFailure[] = [];
  for (const mode of opts.modes) {
    captures[mode] = {};
    for (const section of sections) {
      const bucket: Record<string, CaseCapture> = {};
      for (const c of opts.cases) bucket[c.id] = { error: "not captured" };
      captures[mode]![section] = bucket;
    }
  }
  for (const job of jobs) {
    const perCase = results[job.index] ?? {};
    const bucket = captures[job.mode]![job.section]!;
    for (const c of job.cases) {
      bucket[c.id] = perCase[c.id] ?? { error: "not captured" };
    }
  }
  for (const mode of opts.modes) {
    for (const section of sections) {
      for (const c of opts.cases) {
        const cap = captures[mode]![section]![c.id]!;
        if (cap.error !== undefined) {
          failures.push({ mode, section, caseId: c.id, message: cap.error });
        }
      }
    }
  }

  const manifest: CaptureManifest = {
    app: opts.app,
    modes: opts.modes,
    sections,
    themeClass: opts.themeClass,
    cases: opts.cases,
    stubs: opts.stubs,
    notes: opts.notes,
    captures,
    failures,
  };
  fs.writeFileSync(
    path.join(opts.outDir, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  return manifest;
}
