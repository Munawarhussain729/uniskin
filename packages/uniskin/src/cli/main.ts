import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { add } from "./add.js";
import { check } from "./check.js";
import { CliError, init, type Io } from "./init.js";
import { newAdapter } from "./new-adapter.js";
import { snippets } from "./snippets.js";

const HELP = `uniskin - set up the Uniskin Tailwind v4 plugin

Usage:
  uniskin init [--adapter default|shadcn|daisyui|bootstrap|flowbite|radix] [--primary <color>] [--primary-foreground <color>] [--css <path>] [--yes] [--dry-run]
  uniskin new-adapter <name> [--file]
  uniskin add <component> [--jsx]
  uniskin add --list
  uniskin snippets [--stdout]
  uniskin check [paths...] [--prefix ui] [--allow ui-save,...]
  uniskin --version

init         Install packages and add the @plugin line to your Tailwind CSS.
new-adapter  Scaffold uniskin-adapter-<name>/ (or <name>.js with --file).
add          Print a component's documented markup (docs/vocabulary.md).
snippets     Write .vscode/uniskin.code-snippets for editor completions.
check        Report ui-* classes that don't exist or a component can't take.
`;

function ownVersion(): string {
  const pkgPath = new URL("../../package.json", import.meta.url);
  return (JSON.parse(readFileSync(pkgPath, "utf8")) as { version: string }).version;
}

export async function promptSelect(
  question: string,
  choices: string[],
  input: NodeJS.ReadableStream = process.stdin,
  output: NodeJS.WritableStream = process.stdout,
): Promise<string> {
  const rl = createInterface({ input, output });
  const ac = new AbortController();
  rl.once("close", () => ac.abort());
  try {
    for (;;) {
      if (ac.signal.aborted) throw new CliError("Prompt cancelled.");
      const list = choices.map((c, i) => `  ${i + 1}) ${c}`).join("\n");
      let answer: string;
      try {
        answer = (await rl.question(`${question}\n${list}\n> `, { signal: ac.signal })).trim();
      } catch (e) {
        const code = (e as { code?: string }).code;
        if (code === "ERR_USE_AFTER_CLOSE" || code === "ABORT_ERR" || ac.signal.aborted) {
          throw new CliError("Prompt cancelled.");
        }
        throw e;
      }
      const byIndex = choices[Number(answer) - 1];
      if (byIndex) return byIndex;
      if (choices.includes(answer)) return answer;
    }
  } finally {
    rl.close();
  }
}

export function realIo(): Io {
  return {
    log: (m) => console.log(m),
    error: (m) => console.error(m),
    select: process.stdin.isTTY ? (question, choices) => promptSelect(question, choices) : undefined,
    /* Node resolves .cmd/.bat package managers via PATHEXT and runs them
       through cmd.exe with escaped arguments on Windows, so no shell is
       needed and future user-influenced args cannot reach one. */
    run: (command, args, cwd) =>
      spawnSync(command, args, { cwd, stdio: "inherit" }).status ?? 1,
  };
}

/** Runs the CLI and returns the process exit code. */
export async function main(argv: string[], io: Io = realIo(), cwd = process.cwd()): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        adapter: { type: "string" },
        primary: { type: "string" },
        "primary-foreground": { type: "string" },
        css: { type: "string" },
        yes: { type: "boolean", short: "y" },
        "dry-run": { type: "boolean" },
        file: { type: "boolean" },
        list: { type: "boolean" },
        jsx: { type: "boolean" },
        stdout: { type: "boolean" },
        prefix: { type: "string" },
        allow: { type: "string" },
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
      },
    });
    const [command, ...rest] = positionals;
    if (values.version) {
      io.log(ownVersion());
      return 0;
    }
    if (values.help || !command) {
      io.log(HELP);
      return values.help ? 0 : 1;
    }
    if (command === "init") {
      return await init(
        {
          cwd,
          adapter: values.adapter,
          primary: values.primary,
          primaryForeground: values["primary-foreground"],
          css: values.css,
          yes: values.yes,
          dryRun: values["dry-run"],
        },
        io,
      );
    }
    if (command === "new-adapter") {
      if (rest.length !== 1) throw new CliError("Usage: uniskin new-adapter <name> [--file]");
      return newAdapter({ cwd, name: rest[0]!, file: values.file, uniskinVersion: ownVersion() }, io);
    }
    if (command === "add") {
      if (rest.length > 1) throw new CliError("Usage: uniskin add <component> [--jsx]");
      return add(rest[0], { list: values.list, jsx: values.jsx }, io);
    }
    if (command === "snippets") {
      if (rest.length) throw new CliError("Usage: uniskin snippets [--stdout]");
      return snippets({ cwd, stdout: values.stdout }, io);
    }
    if (command === "check") {
      return check(
        { cwd, paths: rest, prefix: values.prefix, allow: values.allow?.split(",").filter(Boolean) },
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
