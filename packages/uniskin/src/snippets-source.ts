/**
 * Extract the canonical component snippets from `docs/vocabulary.md`.
 *
 * Shared by `scripts/generate-snippets.mjs` (which emits
 * `src/cli/snippets.generated.ts`) and `test/snippets.test.ts` (which fails
 * on drift). The parsing mirrors `apps/site/src/examples.ts` but keeps the
 * documented markup verbatim — the site's `MARKUP_OVERRIDES` exist only to
 * make examples render inside its tiny iframes, which is not what someone
 * pasting a snippet into their app wants.
 */

export interface Snippet {
  /** First class in the doc heading minus the prefix (`ui-card` → `card`). */
  id: string;
  /** All classes in the heading (`ui-card`, `ui-card-header`, …). */
  classes: string[];
  /** First paragraph under the heading, markdown stripped. */
  blurb: string;
  /** First ```html fence in the section, verbatim. */
  markup: string;
}

/* Headings like `### `ui-card`, `ui-card-header`, …` start a component
   section; the first ```html fence under it is the canonical snippet. */
const HEADING_RE = /^###\s+((?:`ui-[a-z0-9-]+`(?:,\s*)?)+)\s*$/gm;
const FENCE_RE = /```html\n([\s\S]*?)```/;

/** First doc paragraph under a heading, markdown formatting stripped. */
function blurbOf(section: string): string {
  const paragraph: string[] = [];
  for (const raw of section.split("\n")) {
    const line = raw.trim();
    if (!line) {
      if (paragraph.length) break;
      continue;
    }
    if (line.startsWith("```") || line.startsWith("-") || line.startsWith("|")) break;
    paragraph.push(line);
  }
  return paragraph
    .join(" ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "")
    .trim();
}

/** One snippet per `### ui-…` heading inside the "## Components" regions. */
export function extractSnippets(markdown: string): Snippet[] {
  /* Checked out with core.autocrlf=true the doc arrives CRLF. */
  markdown = markdown.replaceAll("\r\n", "\n");

  /* Later `### ui-…` headings under Accessibility reuse the same names with
     different snippets, so only the Components regions are read. */
  const regions: string[] = [];
  for (const match of markdown.matchAll(/^## Components(?: \(continued\))?\s*$/gm)) {
    const rest = markdown.slice(match.index! + match[0].length);
    const end = rest.search(/^## /m);
    regions.push(end === -1 ? rest : rest.slice(0, end));
  }
  const components = regions.join("\n");

  const headings = [...components.matchAll(HEADING_RE)];
  const snippets: Snippet[] = [];
  headings.forEach((heading, i) => {
    const classes = [...heading[1]!.matchAll(/`ui-[a-z0-9-]+`/g)].map((m) => m[0].slice(1, -1));
    const start = heading.index! + heading[0].length;
    const end = i + 1 < headings.length ? headings[i + 1]!.index! : components.length;
    const section = components.slice(start, end);
    const markup = section.match(FENCE_RE)?.[1]?.trim();
    if (!markup) return;
    snippets.push({ id: classes[0]!.replace(/^ui-/, ""), classes, blurb: blurbOf(section), markup });
  });
  return snippets;
}
