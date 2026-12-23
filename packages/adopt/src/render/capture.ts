import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import type { RenderCase } from "../cases.js";

/**
 * Drive the rendered pages in headless Chromium: every case, in every
 * section (theme × direction), in rest + hover + focus-visible. Captures
 * computed styles, outerHTML and an element screenshot per state into a
 * manifest the compare step (PR5) scores.
 */

export const PSEUDO_STATES = ["rest", "hover", "focus-visible"] as const;
export type PseudoState = (typeof PSEUDO_STATES)[number];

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

export interface CaptureManifest {
  app: string;
  modes: string[];
  sections: string[];
  themeClass: string | null;
  cases: RenderCase[];
  stubs: { specifier: string; importer: string; names: string[] }[];
  notes: string[];
  /** captures[mode][section][caseId][pseudo] */
  captures: Record<
    string,
    Record<string, Record<string, Partial<Record<PseudoState, StateCapture>>>>
  >;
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

export async function captureRenders(opts: CaptureOptions): Promise<CaptureManifest> {
  const { chromium } = await import("playwright");
  fs.mkdirSync(path.join(opts.outDir, "shots"), { recursive: true });

  const manifest: CaptureManifest = {
    app: opts.app,
    modes: opts.modes,
    sections: ["light-ltr", "light-rtl", "dark-ltr", "dark-rtl"],
    themeClass: opts.themeClass,
    cases: opts.cases,
    stubs: opts.stubs,
    notes: opts.notes,
    captures: {},
  };

  const { url, close } = await serve([opts.cssDir, opts.buildDir]);
  try {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
      for (const mode of opts.modes) {
        await page.goto(`${url}/${mode}.html`);
        await page.waitForSelector("html[data-rendered]", { timeout: 30_000 });
        // Keyboard interaction once so later programmatic focus() matches
        // :focus-visible (Chromium's keyboard-modality heuristic).
        await page.keyboard.press("Tab");
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

        const modeCaptures: CaptureManifest["captures"][string] = {};
        for (const section of manifest.sections) {
          const sectionCaptures: (typeof modeCaptures)[string] = {};
          for (const c of opts.cases) {
            const el = page.locator(
              `[data-section="${section}"] [data-case-id="${c.id}"] .adopt-target`,
            );
            if ((await el.count()) === 0) continue;
            const target = el.first();
            // pointer-events:none elements can't be hovered; disabled ones
            // can't be focused — those states are absent by design.
            const meta = await target.evaluate((e) => ({
              pointerEvents: getComputedStyle(e).pointerEvents,
              disabled:
                e.hasAttribute("disabled") ||
                e.getAttribute("aria-disabled") === "true",
            }));
            const perState: Partial<Record<PseudoState, StateCapture>> = {};
            for (const pseudo of PSEUDO_STATES) {
              if (pseudo === "hover" && meta.pointerEvents === "none") continue;
              if (pseudo === "focus-visible") {
                if (meta.disabled) continue;
                await target.focus();
                const focused = await target.evaluate(
                  (e) => document.activeElement === e,
                );
                if (!focused) continue;
              }
              if (pseudo === "hover") await target.hover();
              const [styles, outerHTML, focusVisible] = await Promise.all([
                target.evaluate(
                  (e, props) => {
                    const s = getComputedStyle(e);
                    const out: Record<string, string> = {};
                    for (const p of props) out[p] = s.getPropertyValue(p);
                    return out;
                  },
                  STYLE_PROPS,
                ),
                target.evaluate((e) => e.outerHTML),
                pseudo === "focus-visible"
                  ? target.evaluate((e) => e.matches(":focus-visible"))
                  : Promise.resolve(undefined),
              ]);
              const shot = `shots/${mode}__${section}__${c.id}__${pseudo}.png`;
              await target.screenshot({ path: path.join(opts.outDir, shot) });
              perState[pseudo] = {
                styles: styles as Record<string, string>,
                outerHTML: outerHTML as string,
                shot,
                ...(focusVisible !== undefined ? { focusVisible: focusVisible as boolean } : {}),
              };
              if (pseudo === "hover") await page.mouse.move(0, 0);
              if (pseudo === "focus-visible") {
                await target.evaluate((e) => (e as HTMLElement).blur());
              }
            }
            sectionCaptures[c.id] = perState;
          }
          modeCaptures[section] = sectionCaptures;
        }
        manifest.captures[mode] = modeCaptures;
      }
    } finally {
      await browser.close();
    }
  } finally {
    close();
  }

  fs.writeFileSync(
    path.join(opts.outDir, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  return manifest;
}
