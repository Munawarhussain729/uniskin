import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";
import { beforeEach, describe, expect, it } from "vitest";
import { main, promptSelect } from "../src/cli/main.js";
import type { Io } from "../src/cli/init.js";
import { SNIPPETS } from "../src/cli/snippets.generated.js";
import { checkTailwind } from "../src/cli/project.js";

interface Harness {
  io: Io;
  out: string[];
  err: string[];
  runs: Array<{ command: string; args: string[]; cwd: string }>;
}

function harness(opts: { select?: (q: string, c: string[]) => string; exit?: number } = {}): Harness {
  const h: Harness = { out: [], err: [], runs: [], io: undefined as unknown as Io };
  h.io = {
    log: (m) => h.out.push(m),
    error: (m) => h.err.push(m),
    select: opts.select ? async (q, c) => opts.select!(q, c) : undefined,
    run: (command, args, cwd) => {
      h.runs.push({ command, args, cwd });
      return opts.exit ?? 0;
    },
  };
  return h;
}

const BASE_CSS = '@import "tailwindcss";\n\n@theme {\n  --color-brand: red;\n}\n';

let root: string;
beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "uniskin-cli-"));
});

function project(
  dir: string,
  o: { lock?: string; tailwind?: string | null; css?: string; cssPath?: string; deps?: Record<string, string>; installed?: string } = {},
): string {
  mkdirSync(dir, { recursive: true });
  const deps: Record<string, string> = { ...(o.deps ?? {}) };
  if (o.tailwind !== null) deps.tailwindcss = o.tailwind ?? "^4.3.5";
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "fx", dependencies: deps }));
  if (o.lock) writeFileSync(path.join(dir, o.lock), "");
  if (o.installed) {
    const nm = path.join(dir, "node_modules", "tailwindcss");
    mkdirSync(nm, { recursive: true });
    writeFileSync(path.join(nm, "package.json"), JSON.stringify({ version: o.installed }));
  }
  const cssPath = path.join(dir, o.cssPath ?? "src/app.css");
  mkdirSync(path.dirname(cssPath), { recursive: true });
  writeFileSync(cssPath, o.css ?? BASE_CSS);
  return cssPath;
}

const read = (f: string) => readFileSync(f, "utf8");

describe("init: package manager detection", () => {
  it.each([
    ["package-lock.json", "npm", ["install", "uniskin"]],
    ["pnpm-lock.yaml", "pnpm", ["add", "uniskin"]],
    ["yarn.lock", "yarn", ["add", "uniskin"]],
    ["bun.lock", "bun", ["add", "uniskin"]],
  ])("%s -> %s", async (lock, pm, args) => {
    const css = project(root, { lock });
    const h = harness();
    expect(await main(["init", "--yes"], h.io, root)).toBe(0);
    expect(h.runs).toEqual([{ command: pm, args, cwd: root }]);
    expect(read(css)).toContain('@plugin "uniskin";');
  });

  it("defaults to npm without a lockfile", async () => {
    project(root);
    const h = harness();
    await main(["init", "--yes"], h.io, root);
    expect(h.runs[0]!.command).toBe("npm");
  });
});

describe("init: adapters", () => {
  it("shadcn adds both packages and the adapter option", async () => {
    const css = project(root, { lock: "pnpm-lock.yaml" });
    const h = harness();
    await main(["init", "--adapter", "shadcn"], h.io, root);
    expect(h.runs[0]!.args).toEqual(["add", "uniskin", "@uniskin/shadcn"]);
    expect(read(css)).toBe(
      '@import "tailwindcss";\n@plugin "uniskin" { adapter: "shadcn"; }\n\n@theme {\n  --color-brand: red;\n}\n',
    );
  });

  it("daisyui also installs and loads daisyui", async () => {
    const css = project(root);
    const h = harness();
    await main(["init", "--adapter", "daisyui"], h.io, root);
    expect(h.runs[0]!.args).toEqual(["install", "uniskin", "@uniskin/daisyui", "daisyui"]);
    expect(read(css)).toContain('@plugin "daisyui";\n@plugin "uniskin" { adapter: "daisyui"; }');
  });

  it("bootstrap adds the adapter and no extra library", async () => {
    const css = project(root);
    const h = harness();
    await main(["init", "--adapter", "bootstrap"], h.io, root);
    expect(h.runs[0]!.args).toEqual(["install", "uniskin", "@uniskin/bootstrap"]);
    expect(read(css)).toContain('@plugin "uniskin" { adapter: "bootstrap"; }');
  });

  it("flowbite adds the adapter and no extra library", async () => {
    const css = project(root);
    const h = harness();
    await main(["init", "--adapter", "flowbite"], h.io, root);
    expect(h.runs[0]!.args).toEqual(["install", "uniskin", "@uniskin/flowbite"]);
    expect(read(css)).toContain('@plugin "uniskin" { adapter: "flowbite"; }');
  });

  it("radix adds the adapter and no extra library", async () => {
    const css = project(root);
    const h = harness();
    await main(["init", "--adapter", "radix"], h.io, root);
    expect(h.runs[0]!.args).toEqual(["install", "uniskin", "@uniskin/radix"]);
    expect(read(css)).toContain('@plugin "uniskin" { adapter: "radix"; }');
  });

  it("skips packages already declared", async () => {
    project(root, { deps: { uniskin: "^0.1.0" } });
    const h = harness();
    await main(["init", "--adapter", "shadcn"], h.io, root);
    expect(h.runs[0]!.args).toEqual(["install", "@uniskin/shadcn"]);
  });

  it("prompts when interactive and no flags", async () => {
    const css = project(root);
    const h = harness({ select: (_q, c) => (c.includes("shadcn") ? "shadcn" : c[0]!) });
    await main(["init"], h.io, root);
    expect(read(css)).toContain('adapter: "shadcn"');
  });

  it("errors without adapter in a non-interactive terminal", async () => {
    const css = project(root);
    const h = harness();
    expect(await main(["init"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/--adapter/);
    expect(read(css)).toBe(BASE_CSS);
  });

  it("rejects unknown adapters", async () => {
    project(root);
    const h = harness();
    expect(await main(["init", "--adapter", "bogus"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/Unknown adapter/);
  });

  it("keeps the stylesheet untouched when install fails", async () => {
    const css = project(root);
    const h = harness({ exit: 1 });
    expect(await main(["init", "--yes"], h.io, root)).toBe(1);
    expect(read(css)).toBe(BASE_CSS);
  });
});

describe("init: placement", () => {
  it("goes after the last @import and preserves CRLF and user content", async () => {
    const original = '@import "tailwindcss";\r\n@import "./fonts.css";\r\n\r\n.x { color: red; }\r\n';
    const css = project(root, { css: original });
    await main(["init", "--yes"], harness().io, root);
    expect(read(css)).toBe(
      '@import "tailwindcss";\r\n@import "./fonts.css";\r\n@plugin "uniskin";\r\n\r\n.x { color: red; }\r\n',
    );
  });

  it("ignores a commented-out tailwind import", async () => {
    project(root, { css: '/* @import "tailwindcss"; */\n.x{}' });
    const h = harness();
    expect(await main(["init", "--yes"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/No CSS file/);
  });
});

describe("init: already configured and idempotency", () => {
  it("does nothing when uniskin is already configured", async () => {
    const css0 = '@import "tailwindcss";\n@plugin "uniskin" { adapter: "daisyui"; }\n';
    const css = project(root, { css: css0 });
    const h = harness();
    expect(await main(["init", "--adapter", "shadcn"], h.io, root)).toBe(0);
    expect(h.runs).toEqual([]);
    expect(read(css)).toBe(css0);
    expect(h.out.join("\n")).toMatch(/already configures uniskin/);
  });

  it("running twice changes nothing the second time", async () => {
    const css = project(root);
    await main(["init", "--adapter", "daisyui"], harness().io, root);
    const once = read(css);
    const h = harness();
    expect(await main(["init", "--adapter", "daisyui"], h.io, root)).toBe(0);
    expect(read(css)).toBe(once);
    expect(h.runs).toEqual([]);
    expect(once.match(/@plugin "uniskin"/g)).toHaveLength(1);
  });

  it("does not duplicate an existing daisyui plugin line", async () => {
    const css = project(root, { css: '@import "tailwindcss";\n@plugin "daisyui";\n' });
    await main(["init", "--adapter", "daisyui"], harness().io, root);
    expect(read(css).match(/@plugin "daisyui"/g)).toHaveLength(1);
  });
});

describe("init: Tailwind detection", () => {
  it("fails when tailwindcss is missing", async () => {
    const css = project(root, { tailwind: null });
    const h = harness();
    expect(await main(["init", "--yes"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/Tailwind CSS is not a dependency/);
    expect(h.runs).toEqual([]);
    expect(read(css)).toBe(BASE_CSS);
  });

  it("rejects Tailwind 3 and versions below 4.3.3", async () => {
    project(root, { tailwind: "^3.4.0" });
    expect(await main(["init", "--yes"], harness().io, root)).toBe(1);
    const root2 = mkdtempSync(path.join(tmpdir(), "uniskin-cli-"));
    project(root2, { tailwind: "^4.0.0" });
    const h = harness();
    expect(await main(["init", "--yes"], h.io, root2)).toBe(1);
    expect(h.err[0]).toMatch(/older than/);
  });

  it.each(["^4", "~4", "4", "4.x", "^4.x.x", "^4.3", "~4.3", ">=4", ">= 4.0.0", ">=3", "^4.3.3", "^5"])(
    "accepts the declared range %s when Tailwind is not installed yet",
    (range) => {
      project(root, { tailwind: range });
      expect(checkTailwind(root)).toEqual({ ok: true, version: range });
    },
  );

  it.each(["^4.2.0", "~4.2.0", "~4.2", "4.2.x", "^3", "3.x", "4.3.2", "<4", ">=4 <4.3"])(
    "rejects the declared range %s when Tailwind is not installed yet",
    (range) => {
      project(root, { tailwind: range });
      expect(checkTailwind(root)).toEqual({
        ok: false,
        reason: `package.json declares tailwindcss "${range}", which is older than the supported 4.3.3. Upgrade Tailwind CSS first.`,
      });
    },
  );

  it("prefers the installed version over the declared range", async () => {
    project(root, { tailwind: "^4.0.0", installed: "4.3.5" });
    expect(await main(["init", "--yes"], harness().io, root)).toBe(0);
  });

  it("warns but proceeds for non-numeric ranges", async () => {
    project(root, { tailwind: "latest" });
    const h = harness();
    expect(await main(["init", "--yes"], h.io, root)).toBe(0);
    expect(h.out.join("\n")).toMatch(/warning:/);
  });

  it("errors when no stylesheet imports tailwindcss", async () => {
    project(root, { css: "body{}" });
    const h = harness();
    expect(await main(["init", "--yes"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/No CSS file/);
  });
});

describe("init: monorepo subfolder", () => {
  it("uses the root lockfile and hoisted tailwindcss from a workspace package", async () => {
    project(root, { lock: "pnpm-lock.yaml", cssPath: "unrelated.css", css: "body{}" });
    const app = path.join(root, "apps", "web");
    mkdirSync(app, { recursive: true });
    writeFileSync(path.join(app, "package.json"), JSON.stringify({ name: "web" }));
    mkdirSync(path.join(app, "app"));
    const css = path.join(app, "app", "globals.css");
    writeFileSync(css, BASE_CSS);
    const h = harness();
    expect(await main(["init", "--yes"], h.io, app)).toBe(0);
    expect(h.runs).toEqual([{ command: "pnpm", args: ["add", "uniskin"], cwd: app }]);
    expect(read(css)).toContain('@plugin "uniskin";');
    expect(read(path.join(root, "unrelated.css"))).toBe("body{}");
  });

  it("requires --css when several entry stylesheets exist, and honours it", async () => {
    const a = project(root, { cssPath: "src/a.css" });
    const b = path.join(root, "src", "b.css");
    writeFileSync(b, BASE_CSS);
    const h = harness();
    expect(await main(["init", "--yes"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/--css/);
    expect(await main(["init", "--yes", "--css", "src/b.css"], harness().io, root)).toBe(0);
    expect(read(b)).toContain("@plugin");
    expect(read(a)).toBe(BASE_CSS);
  });

  it("asks which stylesheet when interactive", async () => {
    project(root, { cssPath: "src/a.css" });
    const b = path.join(root, "src", "b.css");
    writeFileSync(b, BASE_CSS);
    const h = harness({ select: (q, c) => (q.includes("stylesheet") ? c[1]! : "default") });
    await main(["init"], h.io, root);
    expect(read(b)).toContain("@plugin");
  });
});

describe("init: --dry-run", () => {
  it("changes nothing, runs nothing and prints a diff", async () => {
    const css = project(root, { lock: "yarn.lock" });
    const h = harness();
    expect(await main(["init", "--adapter", "shadcn", "--dry-run"], h.io, root)).toBe(0);
    expect(read(css)).toBe(BASE_CSS);
    expect(h.runs).toEqual([]);
    const text = h.out.join("\n");
    expect(text).toContain("would run: yarn add uniskin @uniskin/shadcn");
    expect(text).toContain('+@plugin "uniskin" { adapter: "shadcn"; }');
    expect(text).toContain('--- src/app.css');
    expect(text).toContain(' @import "tailwindcss";');
  });
});

describe("new-adapter", () => {
  it("scaffolds a package", async () => {
    const h = harness();
    expect(await main(["new-adapter", "sunset"], h.io, root)).toBe(0);
    const dir = path.join(root, "uniskin-adapter-sunset");
    const pkg = JSON.parse(read(path.join(dir, "package.json")));
    expect(pkg.name).toBe("uniskin-adapter-sunset");
    expect(pkg.peerDependencies.uniskin).toMatch(/^\^\d+\.\d+\.\d+/);
    const src = read(path.join(dir, "index.js"));
    expect(src).toContain('defineAdapter');
    expect(src).toContain('"--ui-primary"');
    expect(h.out.join("\n")).toContain('adapter: "uniskin-adapter-sunset"');
  });

  it("accepts the full package name and refuses to overwrite", async () => {
    await main(["new-adapter", "uniskin-adapter-x"], harness().io, root);
    expect(existsSync(path.join(root, "uniskin-adapter-x", "index.js"))).toBe(true);
    const h = harness();
    expect(await main(["new-adapter", "x"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/already exists/);
  });

  it("--file writes a single file", async () => {
    expect(await main(["new-adapter", "mine", "--file"], harness().io, root)).toBe(0);
    expect(read(path.join(root, "mine.js"))).toContain("defineAdapter");
  });

  it("rejects bad names", async () => {
    const h = harness();
    expect(await main(["new-adapter", "../evil"], h.io, root)).toBe(1);
    expect(await main(["new-adapter"], h.io, root)).toBe(1);
  });
});

describe("cli misc", () => {
  it("prints help and rejects unknown commands/flags", async () => {
    const h = harness();
    expect(await main(["--help"], h.io, root)).toBe(0);
    expect(await main(["bogus"], h.io, root)).toBe(1);
    expect(await main(["init", "--nope"], h.io, root)).toBe(1);
  });

  it("handles EOF in the interactive prompt cleanly", async () => {
    project(root);
    const input = new PassThrough();
    const output = new PassThrough();
    input.end();
    const h = harness();
    h.io.select = (q, c) => promptSelect(q, c, input, output);
    expect(await main(["init"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/cancelled/i);
  });
});

describe("add", () => {
  it("prints a component's documented markup", async () => {
    const h = harness();
    expect(await main(["add", "button"], h.io, root)).toBe(0);
    expect(h.out.join("\n")).toContain('class="ui-button');
  });

  it("accepts the ui- prefixed name and prints composite parts", async () => {
    const h = harness();
    expect(await main(["add", "ui-modal"], h.io, root)).toBe(0);
    expect(h.out.join("\n")).toContain('class="ui-modal-box"');
  });

  it.each([
    ["card-header", "card"],
    ["ui-toggle-group", "toggle"],
  ])("resolves the part class %s to the %s snippet", async (part, component) => {
    const expected = harness();
    await main(["add", component], expected.io, root);
    const h = harness();
    expect(await main(["add", part], h.io, root)).toBe(0);
    expect(h.out).toEqual(expected.out);
  });

  it("--jsx rewrites class and for attributes", async () => {
    const h = harness();
    expect(await main(["add", "field", "--jsx"], h.io, root)).toBe(0);
    const out = h.out.join("\n");
    expect(out).toContain('className="ui-field"');
    expect(out).toContain('htmlFor="email"');
    expect(out).not.toContain(' class="ui-field"');
  });

  it("--jsx leaves no lowercase React-renamed HTML/SVG attributes in any snippet", async () => {
    const list = harness();
    expect(await main(["add", "--list"], list.io, root)).toBe(0);
    const ids = list.out.map((line) => line.trim().split(/\s+/)[0]!);
    const forbidden = /\s(autocomplete|class|colspan|contenteditable|datetime|for|inputmode|maxlength|popovertarget|stroke-width|tabindex)=/;
    for (const id of ids) {
      const h = harness();
      expect(await main(["add", id, "--jsx"], h.io, root)).toBe(0);
      expect(h.out.join("\n"), `snippet "${id}"`).not.toMatch(forbidden);
    }
  });

  it("--jsx never prints string styles and plain HTML stays verbatim", async () => {
    for (const [id, { markup }] of Object.entries(SNIPPETS)) {
      const jsx = harness();
      expect(await main(["add", id, "--jsx"], jsx.io, root)).toBe(0);
      expect(jsx.out.join("\n"), id).not.toMatch(/\sstyle\s*=\s*["']/);

      const html = harness();
      expect(await main(["add", id], html.io, root)).toBe(0);
      expect(html.out, id).toEqual([markup]);
    }
  });

  it.each<[string, string[]]>([
    ["aspect-ratio", ['"--ui-aspect-ratio": "4 / 3", maxWidth: "20rem"']],
    ["chart-legend", [
      '"--ui-chart-c": "var(--ui-chart-muted)"',
      '"--ui-chart-c": "var(--ui-chart-3)"',
      'position: "static"',
    ]],
    ["progressbar", ['"--ui-progress-value": "60"']],
    ["rating", ['"--ui-rating-value": "3.5"']],
    ["resizable", [
      '"--ui-resizable-min": "6rem", "--ui-resizable-max": "24rem"',
      '"--ui-resizable-size": "38%"',
      '"--ui-resizable-size": "62%"',
    ]],
    ["scroll-area", ['maxHeight: "9rem"']],
    ["sidebar", ['display: "flex", minHeight: "100vh"']],
    ["skeleton", ['"--ui-skeleton-w": "55%"', '"--ui-skeleton-w": "80%"']],
    ["slider", ['"--ui-slider-fill": "40%"']],
  ])("--jsx emits style objects for %s", async (id, styles) => {
    const h = harness();
    expect(await main(["add", id, "--jsx"], h.io, root)).toBe(0);
    expect(h.out.join("\n").match(/\bstyle=\{\{.*?\}\}/g)).toEqual(styles.map((s) => `style={{ ${s} }}`));
  });

  it("--list prints every snippet id", async () => {
    const h = harness();
    expect(await main(["add", "--list"], h.io, root)).toBe(0);
    const out = h.out.join("\n");
    expect(out).toContain("combobox");
    expect(out).toContain("ui-card-header");
  });

  it("errors on unknown components and on a missing name", async () => {
    const h = harness();
    expect(await main(["add", "bogus"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/No snippet "bogus"/);
    expect(await main(["add"], harness().io, root)).toBe(1);
  });
});

describe("snippets", () => {
  it("writes .vscode/uniskin.code-snippets", async () => {
    const h = harness();
    expect(await main(["snippets"], h.io, root)).toBe(0);
    const file = path.join(root, ".vscode", "uniskin.code-snippets");
    const json = JSON.parse(read(file));
    expect(json["ui-button"].prefix).toBe("ui-button");
    expect(json["ui-button"].body.join("\n")).toContain('class="ui-button');
    expect(json["ui-modal"].body.join("\n")).toContain("ui-modal-box");
  });

  it("refuses to overwrite and --stdout prints without writing", async () => {
    await main(["snippets"], harness().io, root);
    const h = harness();
    expect(await main(["snippets"], h.io, root)).toBe(1);
    expect(h.err[0]).toMatch(/already exists/);
    const h2 = harness();
    expect(await main(["snippets", "--stdout"], h2.io, root)).toBe(0);
    expect(JSON.parse(h2.out.join("\n"))["ui-button"]).toBeTruthy();
  });
});

describe("check", () => {
  it("passes valid markup and reports unknown, unsupported and stray classes", async () => {
    mkdirSync(path.join(root, "src"), { recursive: true });
    writeFileSync(
      path.join(root, "src", "ok.html"),
      '<button class="ui-button ui-primary ui-outline ui-sm">Save</button>\n' +
        '<input class="ui-input ui-lg" />\n',
    );
    writeFileSync(
      path.join(root, "src", "bad.tsx"),
      'export const a = <div className="ui-field ui-lg" />;\n' +
        'export const b = <div className="ui-bogus" />;\n' +
        'export const c = <div className="ui-sm" />;\n',
    );
    const h = harness();
    expect(await main(["check", "src"], h.io, root)).toBe(1);
    const out = h.out.join("\n");
    expect(out).toContain('src/bad.tsx:1: "ui-lg" is not supported by ui-field');
    expect(out).toContain('src/bad.tsx:2: unknown class "ui-bogus"');
    expect(out).toContain("src/bad.tsx:3: ui-sm used without a ui-* component class");
    expect(out).not.toMatch(/src\/ok\.html/);
  });

  it("is clean on valid markup and honours --allow and --prefix", async () => {
    mkdirSync(path.join(root, "src"), { recursive: true });
    writeFileSync(path.join(root, "src", "a.html"), '<span class="ui-badge ui-save">x</span>\n');
    const h = harness();
    expect(await main(["check", "src", "--allow", "ui-save"], h.io, root)).toBe(0);
    expect(h.out.join("\n")).toContain("clean");

    writeFileSync(path.join(root, "src", "b.html"), '<i class="uk-bogus">x</i>\n');
    const h2 = harness();
    expect(await main(["check", "src/b.html", "--prefix", "uk"], h2.io, root)).toBe(1);
    expect(h2.out.join("\n")).toContain('unknown class "uk-bogus"');
  });
});

describe("init: --primary", () => {
  it("writes the options into the @plugin block", async () => {
    const css = project(root);
    const h = harness();
    expect(await main(["init", "--adapter", "shadcn", "--primary", "#7c3aed"], h.io, root)).toBe(0);
    expect(read(css)).toContain('@plugin "uniskin" { adapter: "shadcn"; primary: #7c3aed; }');
  });

  it("prints the foreground it picked, both ratios and how to change it", async () => {
    project(root);
    const h = harness();
    expect(await main(["init", "--yes", "--primary", "#2275FC"], h.io, root)).toBe(0);
    const out = h.out.join("\n");
    expect(out).toContain("text on #2275FC: black (5.02:1; white is 4.18:1");
    expect(out).toContain("primary-foreground: #fff;");
  });

  it("works with the default adapter and an explicit foreground", async () => {
    const css = project(root);
    const argv = ["init", "--yes", "--primary", "var(--brand)", "--primary-foreground", "#fff"];
    expect(await main(argv, harness().io, root)).toBe(0);
    expect(read(css)).toContain('@plugin "uniskin" { primary: var(--brand); primary-foreground: #fff; }');
  });

  it.each([
    [["--primary", "red; } body { color: red"], "Invalid colour"],
    [["--primary", "var(--brand)"], "--primary-foreground"],
    [["--primary-foreground", "#fff"], "needs --primary"],
  ])("rejects %j", async (args, message) => {
    const css = project(root);
    const h = harness();
    expect(await main(["init", "--yes", ...args], h.io, root)).toBe(1);
    expect(h.err.join()).toContain(message);
    expect(read(css)).toBe(BASE_CSS);
  });

  it("says how to set it when uniskin is already configured", async () => {
    project(root, { css: '@import "tailwindcss";\n@plugin "uniskin";\n' });
    const h = harness();
    await main(["init", "--primary", "#7c3aed"], h.io, root);
    expect(h.out.join("\n")).toContain('add "primary: #7c3aed;"');
  });
});
