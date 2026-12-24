import { writeFileSync } from "node:fs";
import path from "node:path";
import type { ComponentName } from "uniskin/adapter";
import type { Io } from "../cli/main.js";
import type { Label } from "../model.js";
import { scanApp } from "../scan.js";

export interface ScanCommandOptions {
  dir: string;
  components?: string[];
  vocabulary?: Record<string, ComponentName>;
  out?: string;
}

const LABEL_W = 13;

/** `adopt scan` — list every cva component, usage and unsupported styling system. */
export async function runScan(opts: ScanCommandOptions, io: Io): Promise<number> {
  const result = scanApp(opts.dir, { components: opts.components, vocabulary: opts.vocabulary });

  const width = (label: Label) => label.padEnd(LABEL_W);
  for (const item of result.items) {
    io.log(`${item.file}:${item.line}  ${width(item.label)} ${item.summary}`);
  }

  const count = (l: Label) => result.items.filter((i) => i.label === l).length;
  io.log(
    `\n${result.components.length} components, ${result.usages.length} usages — ` +
      `${count("automatic")} automatic, ${count("needs review")} needs review, ` +
      `${count("unsupported")} unsupported`,
  );

  if (opts.out) {
    writeFileSync(path.resolve(opts.out), `${JSON.stringify(result, null, 2)}\n`);
    io.log(`wrote ${opts.out}`);
  }
  return 0;
}
