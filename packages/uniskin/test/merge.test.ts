import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { defaultAdapter } from "../src/default-theme.js";
import { buildRules } from "../src/emit.js";
import uniskin from "../src/index.js";
import { checkAdapter } from "../src/conformance.js";
import { deepMerge, mergeAdapter, resolveAdapter } from "../src/merge.js";
import { defineAdapter } from "../src/types.js";

describe("deepMerge", () => {
  it("overrides scalars and merges nested objects", () => {
    expect(
      deepMerge(
        { a: "1", nested: { x: "1", y: "2" } },
        { a: "9", nested: { y: "8", z: "7" } },
      ),
    ).toEqual({ a: "9", nested: { x: "1", y: "8", z: "7" } });
  });

  it("returns the override when types differ", () => {
    expect(deepMerge({ a: { b: "1" } }, { a: "flat" })).toEqual({ a: "flat" });
  });
});

describe("mergeAdapter fallback", () => {
  it("keeps every default token when the adapter defines none", () => {
    const merged = mergeAdapter(defaultAdapter, defineAdapter({ name: "bare" }));
    expect(merged.tokens).toEqual(defaultAdapter.tokens);
    expect(merged.components).toEqual(defaultAdapter.components);
  });

  it("overrides only the tokens the adapter sets", () => {
    const merged = mergeAdapter(
      defaultAdapter,
      defineAdapter({ name: "x", tokens: { "--ui-primary": "red" } }),
    );
    expect(merged.tokens?.["--ui-primary"]).toBe("red");
    expect(merged.tokens?.["--ui-danger"]).toBe(defaultAdapter.tokens?.["--ui-danger"]);
  });

  it("fills missing intents/styles/sizes/states from the default", () => {
    const merged = mergeAdapter(
      defaultAdapter,
      defineAdapter({
        name: "x",
        components: {
          button: { intents: { primary: { "--ui-c": "hotpink" } } },
        },
      }),
    );
    const button = merged.components!.button!;
    // the adapter's value wins…
    expect(button.intents?.primary?.["--ui-c"]).toBe("hotpink");
    // …while the rest of the default slot remains (deep merge)
    expect(button.intents?.primary?.["--ui-on-c"]).toBe("var(--ui-primary-fg)");
    expect(button.intents?.danger).toEqual(defaultAdapter.components?.button?.intents?.danger);
    expect(button.styles?.outline).toEqual(defaultAdapter.components?.button?.styles?.outline);
    expect(button.sizes?.sm).toEqual(defaultAdapter.components?.button?.sizes?.sm);
    expect(button.states?.disabled).toEqual(defaultAdapter.components?.button?.states?.disabled);
    expect(button.base).toEqual(defaultAdapter.components?.button?.base);
  });

  it("deep-merges within a slot instead of replacing it", () => {
    const merged = mergeAdapter(
      defaultAdapter,
      defineAdapter({
        name: "x",
        components: {
          button: { base: { "border-radius": "999px" } },
        },
      }),
    );
    const base = merged.components!.button!.base!;
    expect(base["border-radius"]).toBe("999px");
    expect(base.display).toBe("inline-flex"); // untouched default property
  });

  it("keeps adapter name and honors rootSelector", () => {
    const merged = mergeAdapter(
      defaultAdapter,
      defineAdapter({ name: "mine", rootSelector: "[data-theme=mine]" }),
    );
    expect(merged.name).toBe("mine");
    expect(merged.rootSelector).toBe("[data-theme=mine]");
  });
});

describe("buildRules", () => {
  it("emits tokens on :root", () => {
    const { base } = buildRules(defaultAdapter, "ui");
    expect(base[":root"]).toEqual(defaultAdapter.tokens);
  });

  it("emits modifiers as compound selectors, never standalone", () => {
    const { utilities } = buildRules(defaultAdapter, "ui");
    expect(utilities[".ui-button"]).toBeDefined();
    expect(utilities[".ui-button.ui-primary"]).toBeDefined();
    expect(utilities[".ui-button.ui-outline"]).toBeDefined();
    expect(utilities[".ui-button.ui-sm"]).toBeDefined();
    // no global modifier classes
    expect(utilities[".ui-primary"]).toBeUndefined();
    expect(utilities[".ui-outline"]).toBeUndefined();
    expect(utilities[".ui-sm"]).toBeUndefined();
  });

  it("pairs state classes with their native selectors", () => {
    const { utilities } = buildRules(defaultAdapter, "ui");
    const keys = Object.keys(utilities);
    expect(keys).toContain(
      '.ui-button.ui-disabled, .ui-button:disabled, .ui-button[aria-disabled="true"], .ui-button[data-disabled]',
    );
    expect(keys).toContain('.ui-button.ui-loading, .ui-button[aria-busy="true"]');
    expect(keys).toContain(
      '.ui-button.ui-active, .ui-button[aria-selected="true"], .ui-button[aria-pressed="true"], .ui-button[data-state="active"], .ui-button[data-state="on"]',
    );
  });

  it("honors a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk");
    expect(utilities[".uk-button.uk-primary"]).toBeDefined();
    expect(utilities[".ui-button"]).toBeUndefined();
  });
});

describe("resolveAdapter", () => {
  const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");

  const [nodeMajor, nodeMinor] = process.versions.node.split(".").map(Number);
  // require(ESM) is unflagged since v20.19 / v22.12; type stripping since v22.18.
  const supportsRequireEsm =
    nodeMajor >= 23 || (nodeMajor === 22 && nodeMinor >= 12) || (nodeMajor === 20 && nodeMinor >= 19);
  const supportsTs = nodeMajor >= 23 || (nodeMajor === 22 && nodeMinor >= 18);

  /** A directory whose node_modules only exists relative to `base`. */
  function makeNestedProject(): string {
    const root = mkdtempSync(path.join(tmpdir(), "uniskin-resolve-"));
    for (const [pkg, esm] of [
      ["uniskin-adapter-nested", false],
      ["esm-only-adapter", true],
    ] as const) {
      const dir = path.join(root, "node_modules", pkg);
      mkdirSync(dir, { recursive: true });
      writeFileSync(
        path.join(dir, "package.json"),
        JSON.stringify({
          name: pkg,
          version: "0.0.0",
          ...(esm ? { type: "module", exports: { ".": "./index.js" } } : { main: "./index.js" }),
        }),
      );
      writeFileSync(
        path.join(dir, "index.js"),
        esm
          ? `export default { name: "fixture-${pkg}-adapter" };`
          : `module.exports = { name: "fixture-${pkg}-adapter" };`,
      );
    }
    return root;
  }

  it("returns the built-in marker for \"default\"", () => {
    expect(resolveAdapter("default")).toEqual({ name: "default" });
  });

  it("loads a CJS adapter file relative to the base dir", () => {
    expect(resolveAdapter("./adapters/cjs-adapter.cjs", { base: fixtures }).name).toBe(
      "fixture-cjs-adapter",
    );
  });

  it("resolves relative paths from base, not from cwd", () => {
    // The same specifier fails from the test process cwd (the package root)
    // and succeeds relative to the fixture "stylesheet" directory.
    expect(() => resolveAdapter("./fixtures/adapters/cjs-adapter.cjs")).toThrowError(
      /Could not resolve adapter/,
    );
    expect(
      resolveAdapter("./adapters/cjs-adapter.cjs", { base: fixtures }).name,
    ).toBe("fixture-cjs-adapter");
  });

  it.skipIf(!supportsRequireEsm)("loads ESM adapter files (.mjs and type:module .js)", () => {
    expect(resolveAdapter("./adapters/esm-adapter.mjs", { base: fixtures }).name).toBe(
      "fixture-esm-adapter",
    );
    expect(resolveAdapter("./adapters/esm-js-adapter.js", { base: fixtures }).name).toBe(
      "fixture-esm-js-adapter",
    );
  });

  it.skipIf(!supportsTs)("loads .ts adapter files where Node strips types", () => {
    expect(resolveAdapter("./adapters/ts-adapter.ts", { base: fixtures }).name).toBe(
      "fixture-ts-adapter",
    );
  });

  it("finds adapter packages relative to the base dir (monorepo subfolder)", () => {
    const nested = makeNestedProject();
    expect(resolveAdapter("nested", { base: nested }).name).toBe(
      "fixture-uniskin-adapter-nested-adapter",
    );
    // Not reachable from an unrelated base.
    expect(() => resolveAdapter("nested", { base: fixtures })).toThrowError(
      /Could not resolve adapter "nested"/,
    );
  });

  it.skipIf(!supportsRequireEsm)("loads ESM-only adapter packages", () => {
    const nested = makeNestedProject();
    expect(resolveAdapter("esm-only-adapter", { base: nested }).name).toBe(
      "fixture-esm-only-adapter-adapter",
    );
  });

  it("throws an error naming every candidate for a missing package", () => {
    let message = "";
    try {
      resolveAdapter("missing-pkg", { base: fixtures });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('Could not resolve adapter "missing-pkg"');
    for (const candidate of [
      "@uniskin/missing-pkg",
      "uniskin-adapter-missing-pkg",
      "missing-pkg",
    ]) {
      expect(message).toContain(candidate);
    }
    expect(message).toContain("Cannot find module");
  });

  it("names the file for a missing relative adapter", () => {
    expect(() => resolveAdapter("./does-not-exist.js", { base: fixtures })).toThrowError(
      /does-not-exist\.js/,
    );
  });

  it("treats Windows drive-letter paths as paths rather than package names", () => {
    let message = "";
    try {
      resolveAdapter("C:\\adapters\\missing.js", { base: fixtures });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('Could not resolve adapter "C:\\adapters\\missing.js"');
    expect(message).not.toContain("@uniskin/");
    expect(message).not.toContain("uniskin-adapter-");
  });

  it("names the file and the underlying cause when an adapter can't be loaded", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "uniskin-broken-"));
    writeFileSync(path.join(dir, "broken-adapter.cjs"), "module.exports = { name: ;\n");
    let message = "";
    try {
      resolveAdapter("./broken-adapter.cjs", { base: dir });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain("broken-adapter.cjs");
    expect(message).toMatch(/failed to load|Invalid or unexpected|Unexpected token/i);
  });

  it("reports a resolved module that is not an adapter", () => {
    expect(() =>
      resolveAdapter("./adapters/not-an-adapter.cjs", { base: fixtures }),
    ).toThrowError(/not-an-adapter\.cjs.*does not export a uniskin adapter/);
  });

  it("rejects adapters with malformed fields, naming the field", () => {
    expect(() => resolveAdapter("./adapters/bad-name.cjs", { base: fixtures })).toThrowError(
      /bad-name\.cjs.*"name" is missing or not a string/,
    );
    expect(() => resolveAdapter("./adapters/bad-tokens.cjs", { base: fixtures })).toThrowError(
      /bad-tokens\.cjs.*"tokens" is not a record of strings/,
    );
  });

  it("executes adapter modules at load time — the documented trust boundary", () => {
    (globalThis as Record<string, unknown>).__uniskinSideEffectFixtureLoaded = false;
    const adapter = resolveAdapter("./adapters/side-effect.cjs", { base: fixtures });
    expect(adapter.name).toBe("fixture-side-effect-adapter");
    // Loading an adapter IS running it; docs/SECURITY.md cover the boundary.
    expect(globalThis.__uniskinSideEffectFixtureLoaded).toBe(true);
  });

  it("warns when a path adapter resolves outside the package root", () => {
    const outside = mkdtempSync(path.join(tmpdir(), "uniskin-outside-"));
    writeFileSync(path.join(outside, "a.cjs"), 'module.exports = { name: "outside" };\n');
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    /* path.relative returns an absolute path across Windows drives (repo on
       C:, temp on D:) — then the adapter spec is absolute, still a path. */
    const rel = path.relative(fixtures, outside);
    const option = path.isAbsolute(rel)
      ? path.join(outside, "a.cjs")
      : `./${rel.replaceAll("\\", "/")}/a.cjs`;
    expect(resolveAdapter(option, { base: fixtures }).name).toBe("outside");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("outside the project"));
    warn.mockRestore();
  });

  it("does not warn for path adapters inside the base directory", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    resolveAdapter("./adapters/cjs-adapter.cjs", { base: fixtures });
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("outside the project"));
    warn.mockRestore();
  });

  it("does not warn for paths escaping the stylesheet dir but inside the package", () => {
    /* Monorepo shape: stylesheet in test/fixtures/css/, adapter in the
       sibling test/fixtures/adapters/ — inside packages/uniskin either way. */
    const cssDir = path.join(fixtures, "css");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    resolveAdapter("../adapters/cjs-adapter.cjs", { base: cssDir });
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("outside the project"));
    warn.mockRestore();
  });
});

describe("uniskin plugin adapter base", () => {
  const cssDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "css");

  it("resolves the adapter relative to the @plugin stylesheet's directory", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // What Tailwind passes as `this` when calling details.plugin(details.options):
    // src is the @plugin at-rule's SourceLocation — src[0].file is the stylesheet.
    const details = { src: [{ file: path.join(cssDir, "skin.css"), code: "" }, 0, 0] };
    const { handler } = uniskin.call(details, { adapter: "./adapters/local-adapter.cjs" });

    const bases: Record<string, unknown>[] = [];
    handler({
      addBase: (b) => bases.push(b),
      addComponents: () => {},
    });
    const root = bases.find((b) => ":root" in b)?.[":root"] as Record<string, string>;
    expect(root["--ui-fixture-loaded"]).toBe("yes");
    warn.mockRestore();
  });

  it("falls back to cwd when invoked without Tailwind's call context", () => {
    // `./adapters/…` does not exist relative to the package cwd…
    expect(() => uniskin({ adapter: "./adapters/local-adapter.cjs" })).toThrowError(
      /Could not resolve adapter/,
    );
    // …but the same file resolves when addressed from the cwd.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() =>
      uniskin({ adapter: "./test/fixtures/css/adapters/local-adapter.cjs" }),
    ).not.toThrow();
    warn.mockRestore();
  });

  it("falls back to cwd for every odd-but-harmless `this` shape", () => {
    // None of these contexts carry a usable stylesheet path — a direct JS
    // call, a caller that binds `{}`, stdin CSS (file: null), or a Tailwind
    // version that doesn't forward `src` (e.g. 4.0.0). Resolution must land
    // on the process cwd rather than throw.
    const oddContexts = [
      {},
      42,
      "string",
      null,
      { src: null },
      { src: [] },
      { src: [null, 0, 0] },
      { src: [{ file: null }, 0, 0] },
      { src: [{}, 0, 0] },
      { options: { adapter: "x" } },
    ];
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const context of oddContexts) {
      const { handler } = uniskin.call(context, {
        adapter: "./test/fixtures/css/adapters/local-adapter.cjs",
      });
      const bases: Record<string, unknown>[] = [];
      handler({
        addBase: (b) => bases.push(b),
        addComponents: () => {},
      });
      // The adapter loaded and the build produced its :root tokens.
      const root = bases.find((b) => ":root" in b)?.[":root"] as Record<string, string>;
      expect(root["--ui-fixture-loaded"], JSON.stringify(context)).toBe("yes");
    }
    warn.mockRestore();
  });

  it("throws a clear error when `this.src` has an unexpected shape", () => {
    const malformedContexts = [
      { src: "styles.css" },
      { src: { file: "styles.css" } },
      { src: [42] },
      { src: [["nested", "array"]] },
      { src: [{ file: 123 }] },
    ];
    for (const context of malformedContexts) {
      expect(() => uniskin.call(context, {}), JSON.stringify(context)).toThrowError(
        /\[uniskin\] Unexpected Tailwind plugin context/,
      );
    }
  });
});

describe("unsupported-slot notice", () => {
  const run = (opts: Record<string, unknown>) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      uniskin(opts);
      return warn.mock.calls.map((c) => String(c[0]));
    } finally {
      warn.mockRestore();
    }
  };
  const third = "./test/fixtures/css/adapters/local-adapter.cjs";

  it("is silent for built-in adapters", () => {
    expect(run({ adapter: "shadcn" })).toEqual([]);
    expect(run({ adapter: "daisyui" })).toEqual([]);
    expect(run({})).toEqual([]);
  });

  it("emits exactly one short line for a third-party adapter", () => {
    const lines = run({ adapter: third });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(
      /^\[uniskin\] adapter ".+": \d+ modifier combinations fall back to the default style \(set debug: true to list them\)$/,
    );
  });

  it("lists everything with debug for third-party adapters; built-ins are fully covered", () => {
    expect(run({ adapter: "shadcn", debug: true })).toEqual([]);
    expect(run({ adapter: "daisyui", debug: true })).toEqual([]);
    expect(run({ adapter: third, debug: true })[0]).toMatch(/does not define: /);
  });

  it("honours UNISKIN_DEBUG=1", () => {
    vi.stubEnv("UNISKIN_DEBUG", "1");
    try {
      expect(run({ adapter: third })[0]).toMatch(/does not define: /);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("still throws on resolution failures", () => {
    expect(() => uniskin({ adapter: "./nope.cjs" })).toThrowError(/Could not resolve adapter/);
  });
});

describe("mergeAdapter keyframes and dark selector", () => {
  it("carries both through and layers keyframes by name", () => {
    const base = defineAdapter({ name: "b", keyframes: { a: { to: { opacity: "1" } }, b: { to: { opacity: "0" } } } });
    const over = defineAdapter({
      name: "o",
      darkRootSelector: "[data-mode=dark]",
      keyframes: { b: { to: { opacity: "0.5" } }, c: { to: { opacity: "0.2" } } },
    });
    const merged = mergeAdapter(base, over);
    expect(merged.darkRootSelector).toBe("[data-mode=dark]");
    expect(merged.keyframes).toEqual({
      a: { to: { opacity: "1" } },
      b: { to: { opacity: "0.5" } },
      c: { to: { opacity: "0.2" } },
    });
  });
});

describe("mergeAdapter variants", () => {
  it("keeps an adapter's variants alongside the default button", () => {
    const merged = mergeAdapter(
      defaultAdapter,
      defineAdapter({ name: "app", components: { button: { variants: { save: { color: "blue" } } } } }),
    );
    expect(merged.components?.button?.variants).toEqual({ save: { color: "blue" } });
    expect(merged.components?.button?.intents?.info).toBeDefined();
  });

  it("reports only the variant names that are never emitted", () => {
    const report = checkAdapter(
      defineAdapter({ name: "app", components: { button: { variants: { save: {}, ghost: {} } } } }),
    );
    expect(report.unknownSlots).toEqual(["button.variants.ghost"]);
  });
});


describe("unknown option notice", () => {
  const run = (opts) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      uniskin(opts);
      return warn.mock.calls.map((c) => String(c[0]));
    } finally {
      warn.mockRestore();
    }
  };

  it("warns once per unknown option with a suggestion", () => {
    const lines = run({ darkMode: "class", prefx: "uk" });
    expect(lines.some(l=>l.includes('Unknown option "darkMode"') && l.includes('did you mean "dark"'))).toBe(true);
    expect(lines.some(l=>l.includes('Unknown option "prefx"') && l.includes('did you mean "prefix"'))).toBe(true);
  });

  it("warns for unknown options without a suggestion", () => {
    const lines = run({ banana: true });
    expect(lines).toContain('[uniskin] Unknown option "banana". Ignored.');
  });

  it("does not warn for known options", () => {
    const lines = run({ adapter: "default", prefix: "ui", dark: "media", debug: false, primary: "#09f" });
    expect(lines).toEqual([]);
  });
});
