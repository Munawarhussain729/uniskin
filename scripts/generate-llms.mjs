#!/usr/bin/env node
/**
 * Regenerate the committed `llms.txt` at the repo root.
 *
 * The generator (`apps/site/src/llms.ts`) is TypeScript and shared with the
 * site's build plugin, so this drives it through Vite's module runner —
 * one implementation, no duplicated parsing. Output is derived from
 * `docs/vocabulary.md`, which `packages/uniskin/test/vocabulary-docs.test.ts`
 * keeps in sync with `src/types.ts` and `src/coverage.ts`.
 *
 * Usage: `node scripts/generate-llms.mjs` (or `pnpm generate:llms`).
 */

import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const repo = join(root, "..");
const site = join(repo, "apps/site");

const { createServer } = createRequire(join(site, "package.json"))("vite");
const server = await createServer({ root: site, configFile: false, logLevel: "silent" });
try {
  const { buildLlmsTxt } = await server.ssrLoadModule("/src/llms.ts");
  const vocabulary = readFileSync(join(repo, "docs/vocabulary.md"), "utf8");
  writeFileSync(join(repo, "llms.txt"), buildLlmsTxt(vocabulary));
} finally {
  await server.close();
}
console.log("wrote llms.txt");
