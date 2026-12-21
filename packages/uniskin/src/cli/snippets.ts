import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CliError, type Io } from "./init.js";
import { SNIPPETS } from "./snippets.generated.js";

export interface SnippetsOptions {
  cwd: string;
  /** Print the JSON instead of writing `.vscode/uniskin.code-snippets`. */
  stdout?: boolean;
}

const TARGET = path.join(".vscode", "uniskin.code-snippets");

/** One VS Code snippet per documented component — the full markup is the body. */
export function snippetsJson(): string {
  const entries = Object.keys(SNIPPETS)
    .sort()
    .map((id) => {
      const s = SNIPPETS[id]!;
      const body = [
        JSON.stringify(`ui-${id}`) + ": {",
        `    "prefix": ${JSON.stringify(`ui-${id}`)},`,
        `    "body": ${JSON.stringify(s.markup.split("\n"), null, 2).replaceAll("\n", "\n    ")},`,
        `    "description": ${JSON.stringify(s.blurb || s.classes.join(", "))}`,
        "  }",
      ];
      return body.join("\n");
    });
  return `{\n${entries.join(",\n")}\n}\n`;
}

export function snippets(opts: SnippetsOptions, io: Io): number {
  if (opts.stdout) {
    io.log(snippetsJson().trimEnd());
    return 0;
  }
  const rel = TARGET.replaceAll("\\", "/");
  const file = path.resolve(opts.cwd, TARGET);
  if (existsSync(file)) {
    throw new CliError(`${rel} already exists; not overwriting. Remove it first, or pass --stdout.`);
  }
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, snippetsJson());
  io.log(`wrote ${rel} — VS Code now expands ui-<component> prefixes into the documented markup.`);
  return 0;
}
