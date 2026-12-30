import { CliError, type Io } from "./init.js";
import { SNIPPETS } from "./snippets.generated.js";

export interface AddOptions {
  /** Print every snippet id with its classes instead of one markup block. */
  list?: boolean;
  /** Rewrite the markup for JSX (React attribute names such as `className`, `htmlFor`, `tabIndex`). */
  jsx?: boolean;
}

const JSX_ATTRS: Record<string, string> = {
  autocomplete: "autoComplete",
  class: "className",
  colspan: "colSpan",
  contenteditable: "contentEditable",
  datetime: "dateTime",
  for: "htmlFor",
  inputmode: "inputMode",
  maxlength: "maxLength",
  popovertarget: "popoverTarget",
  "stroke-width": "strokeWidth",
  tabindex: "tabIndex",
};

const JSX_ATTR_RE = new RegExp(`(?<=\\s)(${Object.keys(JSX_ATTRS).join("|")})(?==)`, "g");

// The documented snippets use simple declarations with no embedded semicolons.
function jsxStyle(css: string): string {
  const entries: string[] = [];
  for (const declaration of css.split(";")) {
    const colon = declaration.indexOf(":");
    if (colon < 0) continue;
    const name = declaration.slice(0, colon).trim();
    const value = declaration.slice(colon + 1).trim();
    const key = name.startsWith("--")
      ? JSON.stringify(name)
      : name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    entries.push(`${key}: ${JSON.stringify(value)}`);
  }
  return `style={{ ${entries.join(", ")} }}`;
}

function toJsx(markup: string): string {
  return markup
    .replace(JSX_ATTR_RE, (attr) => JSX_ATTRS[attr]!)
    .replace(/(?<=\s)style="([^"]*)"/g, (_, css: string) => jsxStyle(css));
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
