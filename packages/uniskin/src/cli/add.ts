import { CliError, type Io } from "./init.js";
import { SNIPPETS } from "./snippets.generated.js";

export interface AddOptions {
  /** Print every snippet id with its classes instead of one markup block. */
  list?: boolean;
  /** Rewrite the markup for JSX (`class` → `className`, `for` → `htmlFor`). */
  jsx?: boolean;
}

function toJsx(markup: string): string {
  return markup.replace(/(?<=\s)class=/g, "className=").replace(/(?<=\s)for=/g, "htmlFor=");
}

/** Prints the documented markup for a component. */
export function add(name: string | undefined, opts: AddOptions, io: Io): number {
  const ids = Object.keys(SNIPPETS).sort();
  if (opts.list) {
    for (const id of ids) io.log(`${id.padEnd(16)} ${SNIPPETS[id]!.classes.join(", ")}`);
    return 0;
  }
  if (name === undefined) {
    throw new CliError(`Usage: uniskin add <component> [--jsx] — ${ids.length} components, see \`uniskin add --list\`.`);
  }
  const id = name.replace(/^ui-/, "");
  // Snippet ids come from the first class of a docs heading; parts such as
  // `card-header` resolve to the snippet that lists them.
  const snippet = Object.hasOwn(SNIPPETS, id)
    ? SNIPPETS[id]
    : Object.values(SNIPPETS).find((s) => s.classes.includes(`ui-${id}`));
  if (!snippet) {
    throw new CliError(`No snippet "${name}". Available: ${ids.join(", ")}`);
  }
  io.log(opts.jsx ? toJsx(snippet.markup) : snippet.markup);
  return 0;
}
