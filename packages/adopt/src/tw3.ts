import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import postcss, { type AcceptedPlugin } from "postcss";

/**
 * The target app's own Tailwind 3, when it has one. Its output is what the
 * app looks like today, so the skin is generated from it: a class it does not
 * know stays absent, and utilities Tailwind 4 dropped keep working.
 */
export interface AppTailwind3 {
  /** Utility rules for exactly these class names. */
  utilities(candidates: string[]): Promise<string>;
  /** Tailwind 3's default palette as CSS variables Tailwind 4 reads. */
  palette(): string;
}

export function appTailwind3(root: string, configPath: string): AppTailwind3 | null {
  const req = createRequire(path.join(root, "adopt-resolve.cjs"));
  let tailwind: (config: object) => AcceptedPlugin;
  let loadConfig: (file: string) => Record<string, unknown>;
  try {
    const pkg = JSON.parse(fs.readFileSync(req.resolve("tailwindcss/package.json"), "utf8")) as {
      version?: string;
    };
    if (!pkg.version?.startsWith("3.")) return null;
    tailwind = req("tailwindcss") as typeof tailwind;
    loadConfig = req("tailwindcss/loadConfig") as typeof loadConfig;
  } catch {
    return null;
  }

  const run = async (css: string, classes: string[]) => {
    const cwd = process.cwd();
    process.chdir(root);
    try {
      const config = {
        ...loadConfig(configPath),
        content: [{ raw: classes.join(" ") || "-", extension: "html" }],
      };
      return (await postcss([tailwind(config)]).process(css, { from: undefined })).css;
    } finally {
      process.chdir(cwd);
    }
  };

  return {
    utilities: (candidates) => run("@tailwind components;\n@tailwind utilities;", candidates),
    palette: () => {
      const colors = req("tailwindcss/colors") as Record<string, unknown>;
      const lines: string[] = [];
      // Deprecated palette names are getters that warn, so skip accessors.
      for (const [name, d] of Object.entries(Object.getOwnPropertyDescriptors(colors))) {
        const shades = d.value as Record<string, string> | string | undefined;
        if (typeof shades !== "object") continue;
        for (const [shade, value] of Object.entries(shades))
          lines.push(`  --color-${name}-${shade}: ${value};`);
      }
      return `:root {\n${lines.join("\n")}\n}`;
    },
  };
}
