import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { RenderCase } from "../src/cases.js";
import { runCheck } from "../src/commands/check.js";
import type { Io } from "../src/cli/main.js";
import type { ComponentModel } from "../src/model.js";
import { bundleCases } from "../src/render/bundle.js";
import type { CaptureManifest } from "../src/render/capture.js";

const fixture = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "sample-app",
);

const TIMEOUT = 180_000;

function quietIo(): Io & { lines: string[] } {
  const lines: string[] = [];
  return { lines, log: (m) => lines.push(m), error: (m) => lines.push(m) };
}

describe("check", () => {
  it("renders every case in all three modes and captures each section", async () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-check-"));
    const io = quietIo();
    const code = await runCheck({ dir: fixture, out }, io);
    expect(code).toBe(0);

    const read = (rel: string) => fs.readFileSync(path.join(out, rel), "utf8");

    // The TW4 reference must contain the utilities the app source uses —
    // candidates come from scanning the @source tree, not just build([]).
    const tw4 = read("css/tw4.css");
    expect(tw4).toContain(".inline-flex");
    expect(tw4).toContain(".bg-brand");

    const tw3 = read("css/tw3.css");
    expect(tw3).toContain("inline-flex");

    // The app's own @apply/@layer rules are compiled for the shared base.
    const base = read("css/base.css");
    expect(base).toContain(".lifted");
    expect(base).toContain("box-shadow");
    expect(base).not.toContain("@apply");

    const skin = read("css/skin.css");
    expect(skin).toContain(".ui-button");

    // The reference is what the app ships: its Tailwind 3 build, then the
    // stylesheets imported beside the entry, with no Tailwind 4 build mixed in.
    expect(read("page/tw3.html")).not.toContain('href="/base.css"');
    expect(read("page/tw3.html")).toContain('href="/others.css"');
    for (const mode of ["tw4", "skin"]) {
      expect(read(`page/${mode}.html`)).toContain('href="/base.css"');
    }

    // Captures stay stable: transitions and animations are off.
    expect(read("page/page.css")).toContain("transition: none");

    const manifest = JSON.parse(read("manifest.json")) as CaptureManifest;
    for (const mode of ["tw3", "tw4", "skin"]) {
      expect(manifest.modes).toContain(mode);
      for (const section of manifest.sections) {
        const sectionCaptures = manifest.captures[mode]?.[section] ?? {};
        for (const c of manifest.cases) {
          const cap = sectionCaptures[c.id];
          expect(cap?.rest?.styles["background-color"], `${mode}/${section}/${c.id}`).toBeTruthy();
          expect(
            fs.existsSync(path.join(out, cap!.rest!.shot)),
            `${mode}/${section}/${c.id} shot`,
          ).toBe(true);
        }
      }
    }
    // The fixture covers prop-driven states too.
    expect(manifest.cases.some((c) => c.state !== "rest")).toBe(true);
  }, TIMEOUT);

  it("fails when an app-internal import cannot resolve instead of stubbing it", async () => {
    const app = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-broken-"));
    fs.writeFileSync(
      path.join(app, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { baseUrl: ".", paths: { "@/*": ["./*"] } },
      }),
    );
    fs.writeFileSync(
      path.join(app, "Broken.tsx"),
      `import { helper } from "@/lib/does-not-exist";
export function Broken() {
  return <button>{helper()}</button>;
}
`,
    );
    const components: ComponentModel[] = [
      {
        name: "Broken",
        file: "Broken.tsx",
        line: 2,
        cvaVar: "x",
        base: [],
        axes: [],
        compounds: [],
        defaults: {},
        extras: [],
        label: "automatic",
        notes: [],
      },
    ];
    const cases: RenderCase[] = [
      {
        id: "broken-0",
        component: "Broken",
        slot: "button",
        file: "Broken.tsx",
        line: 2,
        sources: [{ file: "Broken.tsx", line: 2 }],
        usageCount: 1,
        partial: false,
        props: {},
        state: "rest",
        skinClasses: ["ui-button"],
        desc: "",
      },
    ];
    await expect(
      bundleCases({
        root: app,
        cases,
        components,
        buildDir: path.join(app, "page"),
        themeClass: null,
      }),
    ).rejects.toThrow('@/lib/does-not-exist');
  });
});
