import { parseArgs } from "node:util";
import { runScan } from "../commands/scan.js";

export class CliError extends Error {}

export interface Io {
  log: (m: string) => void;
  error: (m: string) => void;
}

const HELP = `adopt - port an existing app's Tailwind component styles into a uniskin skin

Usage:
  adopt scan <app-dir> [--components Button,Input] [--out <file>]
  adopt generate <app-dir> [--out <file>] [--name <adapter-name>]
  adopt check <app-dir> [--skin <file>] [--report <file>]

scan      Find cva component definitions and their usages; label each
          automatic, needs review or unsupported, with file and line.
generate  Compile the scanned class lists and write a defineAdapter skin.
check     Render every used case three ways (the app's Tailwind, Tailwind 4
          and the skin) and report how closely the skin matches.
`;

function realIo(): Io {
  return {
    log: (m) => console.log(m),
    error: (m) => console.error(m),
  };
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
        out: { type: "string" },
        name: { type: "string" },
        skin: { type: "string" },
        report: { type: "string" },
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
          out: values.out,
        },
        io,
      );
    }
    if (command === "generate" || command === "check") {
      throw new CliError(`"adopt ${command}" is not implemented yet.`);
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
