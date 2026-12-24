import { parseArgs } from "node:util";
import { VOCABULARY, type ComponentName } from "uniskin/adapter";
import { runCheck } from "../commands/check.js";
import { runGenerate } from "../commands/generate.js";
import { runRewrite } from "../commands/rewrite.js";
import { runScan } from "../commands/scan.js";

export class CliError extends Error {}

export interface Io {
  log: (m: string) => void;
  error: (m: string) => void;
}

const HELP = `adopt - port an existing app's Tailwind component styles into a uniskin skin

Usage:
  adopt scan <app-dir> [--components Button,Input] [--map Name=word] [--out <file>]
  adopt generate <app-dir> [--components Button,Input] [--map Name=word] [--out <file>]
               [--name <adapter-name>] [--css <stylesheet>]
  adopt check <app-dir> [--skin <file>] [--out <dir>] [--css <stylesheet>]
              [--components Button,Input] [--map Name=word] [--sample <n>]
  adopt rewrite <app-dir> [--components Button,Input] [--map Name=word] [--dry-run]

--map maps a component name to a uniskin vocabulary word, e.g.
--map SheetContent=modal-box. Several pairs separated by commas. A mapping
here wins over the built-in names.

scan      Find cva component definitions and their usages; label each
          automatic, needs review or unsupported, with file and line.
generate  Compile the scanned class lists and write a defineAdapter skin.
check     Render every used case three ways (the app's Tailwind, Tailwind 4
          and the skin) and report how closely the skin matches.
          --sample <n> checks only n cases, spread across components and
          states, and labels the output as a sample.
rewrite   Make cva components emit the skin's ui-* classes in their own
          source. Needs a clean git worktree; --dry-run prints the diff only.
`;

function realIo(): Io {
  return {
    log: (m) => console.log(m),
    error: (m) => console.error(m),
  };
}

/**
 * `--map Name=word,Other=word`: component names mapped to uniskin vocabulary
 * words, checked against the vocabulary here so a typo fails before any work.
 */
export function parseMap(value: string | undefined): Record<string, ComponentName> | undefined {
  if (value === undefined) return undefined;
  const map: Record<string, ComponentName> = {};
  for (const pair of value.split(",").filter(Boolean)) {
    const [name, word, ...extra] = pair.split("=").map((part) => part.trim());
    if (!name || !word || extra.length > 0)
      throw new CliError(`--map expects Name=word pairs, got "${pair}"`);
    if (!(VOCABULARY as readonly string[]).includes(word))
      throw new CliError(`--map: "${word}" is not a uniskin vocabulary word`);
    map[name] = word as ComponentName;
  }
  return map;
}

/** `--sample` must be a whole number of cases, at least 1. */
export function parseSample(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new CliError(`--sample must be a whole number of at least 1, got "${value}"`);
  }
  return n;
}

/** Runs the CLI and returns the process exit code. */
export async function main(argv: string[], io: Io = realIo()): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        help: { type: "boolean", short: "h" },
        components: { type: "string" },
        map: { type: "string" },
        out: { type: "string" },
        name: { type: "string" },
        css: { type: "string" },
        skin: { type: "string" },
        report: { type: "string" },
        sample: { type: "string" },
        "dry-run": { type: "boolean" },
      },
    });
    const [command, ...rest] = positionals;
    if (values.help || !command) {
      io.log(HELP);
      return values.help ? 0 : 1;
    }
    if (command === "scan") {
      if (rest.length !== 1) throw new CliError("Usage: adopt scan <app-dir>");
      return await runScan(
        {
          dir: rest[0]!,
          components: values.components?.split(",").filter(Boolean),
          vocabulary: parseMap(values.map),
          out: values.out,
        },
        io,
      );
    }
    if (command === "generate") {
      if (rest.length !== 1) throw new CliError("Usage: adopt generate <app-dir>");
      return await runGenerate(
        {
          dir: rest[0]!,
          components: values.components?.split(",").filter(Boolean),
          vocabulary: parseMap(values.map),
          name: values.name,
          out: values.out,
          css: values.css,
        },
        io,
      );
    }
    if (command === "check") {
      if (rest.length !== 1) throw new CliError("Usage: adopt check <app-dir>");
      return await runCheck(
        {
          dir: rest[0]!,
          components: values.components?.split(",").filter(Boolean),
          vocabulary: parseMap(values.map),
          out: values.out,
          skin: values.skin,
          css: values.css,
          sample: parseSample(values.sample),
        },
        io,
      );
    }
    if (command === "rewrite") {
      if (rest.length !== 1) throw new CliError("Usage: adopt rewrite <app-dir>");
      return await runRewrite(
        {
          dir: rest[0]!,
          components: values.components?.split(",").filter(Boolean),
          vocabulary: parseMap(values.map),
          dryRun: values["dry-run"],
        },
        io,
      );
    }
    throw new CliError(`Unknown command "${command}".\n\n${HELP}`);
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (e instanceof CliError || code?.startsWith("ERR_PARSE_ARGS")) {
      io.error(`error: ${(e as Error).message}`);
      return 1;
    }
    throw e;
  }
}
