import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import type { ComponentName } from "uniskin/adapter";
import type { Io } from "../cli/main.js";
import { planRewrite, unifiedDiff } from "../rewrite.js";

export interface RewriteCommandOptions {
  dir: string;
  components?: string[];
  vocabulary?: Record<string, ComponentName>;
  dryRun?: boolean;
}

export class RewriteRefused extends Error {}

/**
 * Writes are only allowed inside a git worktree with no uncommitted changes,
 * so the rewrite is one reviewable diff that `git checkout` can undo.
 */
function assertCleanGitWorktree(dir: string): void {
  const inside = spawnSync("git", ["-C", dir, "rev-parse", "--is-inside-work-tree"], {
    encoding: "utf8",
  });
  if (inside.status !== 0 || inside.stdout.trim() !== "true") {
    throw new RewriteRefused(
      `${dir} is not a git worktree; run rewrite on a git worktree or copy of the app ` +
        "(or pass --dry-run to only print the diff)",
    );
  }
  const status = spawnSync("git", ["-C", dir, "status", "--porcelain"], { encoding: "utf8" });
  if (status.status !== 0) throw new RewriteRefused(`git status failed in ${dir}`);
  if (status.stdout.trim()) {
    throw new RewriteRefused(
      `${dir} has uncommitted changes; commit or stash them first (or pass --dry-run)`,
    );
  }
}

/** `adopt rewrite` — make cva components emit the skin's ui-* classes. */
export async function runRewrite(opts: RewriteCommandOptions, io: Io): Promise<number> {
  const dir = path.resolve(opts.dir);
  try {
    if (!opts.dryRun) assertCleanGitWorktree(dir);
  } catch (e) {
    if (e instanceof RewriteRefused) {
      io.error(`error: ${e.message}`);
      return 1;
    }
    throw e;
  }

  const result = planRewrite(dir, { components: opts.components, vocabulary: opts.vocabulary });

  for (const f of result.files) {
    if (opts.dryRun) io.log(unifiedDiff(f.file, f.before, f.after));
  }
  for (const c of result.rewritten) io.log(`  rewrite ${c.component} (${c.file}:${c.line})`);
  for (const c of result.unchanged) io.log(`  already rewritten ${c.component} (${c.file}:${c.line})`);
  for (const s of result.skipped)
    io.log(`  cannot rewrite ${s.component} (${s.file}:${s.line}): ${s.reason}`);

  const summary =
    `\n${result.rewritten.length} rewritten · ${result.unchanged.length} already rewritten · ` +
    `${result.skipped.length} skipped · ${result.files.length} file(s)`;
  if (opts.dryRun) {
    io.log(`${summary} · dry run, nothing written`);
    return 0;
  }
  for (const f of result.files) writeFileSync(path.join(dir, f.file), f.after);
  io.log(`${summary} · wrote ${result.files.length} file(s)`);
  return 0;
}
