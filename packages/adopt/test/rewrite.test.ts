import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { main } from "../src/cli/main.js";
import { planRewrite, unifiedDiff } from "../src/rewrite.js";

const fixture = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "rewrite-app",
);

function harness() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: { log: (m: string) => out.push(m), error: (m: string) => err.push(m) },
    out,
    err,
  };
}

function git(cwd: string, ...args: string[]) {
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" });
}

/** A throwaway committed copy of the fixture, so writes never touch the repo. */
function makeRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-rewrite-"));
  fs.cpSync(fixture, dir, { recursive: true });
  git(dir, "init", "-q");
  git(dir, "-c", "user.name=test", "-c", "user.email=test@example.invalid", "add", "-A");
  git(
    dir,
    "-c",
    "user.name=test",
    "-c",
    "user.email=test@example.invalid",
    "commit",
    "-q",
    "-m",
    "chore: fixture",
  );
  return dir;
}

describe("planRewrite", () => {
  it("replaces base, axis values and compound classes with skin classes", () => {
    const r = planRewrite(fixture, { components: ["Button"] });
    const after = r.files.find((f) => f.file === "components/ui/Button.tsx")!.after;
    expect(after).toContain('cva("ui-button", {');
    expect(after).toContain('brand: "ui-tone-brand"');
    expect(after).toContain('neutral: ""');
    expect(after).toContain('strong: "ui-emphasis-strong"');
    expect(after).toContain('className: ""');
    // Usage-site and conditional classes outside cva stay as written.
    expect(after).toContain('props.disabled ? "opacity-40" : ""');
    expect(r.files.map((f) => f.file)).not.toContain("app/page.tsx");
    expect(r.rewritten.map((c) => c.component)).toEqual(["Button"]);
  });

  it("reports components it cannot rewrite safely instead of guessing", () => {
    const r = planRewrite(fixture);
    const reason = (name: string) => r.skipped.find((s) => s.component === name)?.reason;
    expect(reason("Tag")).toContain("unconditionally");
    expect(reason("Badge")).toContain('"tone.warn" is not a plain string literal');
    expect(r.files.map((f) => f.file)).not.toContain("components/ui/Tag.tsx");
    expect(r.files.map((f) => f.file)).not.toContain("components/ui/Badge.tsx");
  });

  it("is a no-op on a second pass", () => {
    const repo = makeRepo();
    try {
      const first = planRewrite(repo);
      for (const f of first.files) fs.writeFileSync(path.join(repo, f.file), f.after);
      const second = planRewrite(repo);
      expect(second.files).toEqual([]);
      expect(second.rewritten).toEqual([]);
      expect(second.unchanged.map((c) => c.component)).toContain("Button");
    } finally {
      fs.rmSync(repo, { recursive: true, force: true });
    }
  });
});

describe("unifiedDiff", () => {
  it("shows only changed lines with context", () => {
    const before = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"].join("\n");
    const after = before.replace("e", "E");
    const diff = unifiedDiff("x.ts", before, after);
    expect(diff).toContain("-e");
    expect(diff).toContain("+E");
    expect(diff).toContain(" c");
    expect(diff.split("\n")).not.toContain(" a");
  });
});

describe("adopt rewrite command", () => {
  let repo: string;
  beforeEach(() => {
    repo = makeRepo();
  });
  afterEach(() => {
    fs.rmSync(repo, { recursive: true, force: true });
  });

  it("--dry-run prints the diff and writes nothing, even outside git", async () => {
    const plain = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-plain-"));
    fs.cpSync(fixture, plain, { recursive: true });
    try {
      const h = harness();
      expect(await main(["rewrite", plain, "--dry-run", "--components", "Button"], h.io)).toBe(0);
      expect(h.out.join("\n")).toContain('+const buttonVariants = cva("ui-button"');
      expect(h.out.join("\n")).toContain("dry run, nothing written");
      expect(fs.readFileSync(path.join(plain, "components/ui/Button.tsx"), "utf8")).toContain(
        'cva("inline-flex',
      );
    } finally {
      fs.rmSync(plain, { recursive: true, force: true });
    }
  });

  it("refuses a non-git target", async () => {
    const plain = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-plain-"));
    fs.cpSync(fixture, plain, { recursive: true });
    try {
      const h = harness();
      expect(await main(["rewrite", plain], h.io)).toBe(1);
      expect(h.err.join("\n")).toContain("not a git worktree");
    } finally {
      fs.rmSync(plain, { recursive: true, force: true });
    }
  });

  it("refuses a dirty worktree and writes nothing", async () => {
    fs.appendFileSync(path.join(repo, "app/page.tsx"), "\n");
    const h = harness();
    expect(await main(["rewrite", repo], h.io)).toBe(1);
    expect(h.err.join("\n")).toContain("uncommitted changes");
    expect(fs.readFileSync(path.join(repo, "components/ui/Button.tsx"), "utf8")).toContain(
      'cva("inline-flex',
    );
  });

  it("rewrites a clean worktree, then a second run changes nothing", async () => {
    const h = harness();
    expect(await main(["rewrite", repo, "--components", "Button"], h.io)).toBe(0);
    expect(fs.readFileSync(path.join(repo, "components/ui/Button.tsx"), "utf8")).toContain(
      'cva("ui-button"',
    );
    expect(git(repo, "status", "--porcelain")).toContain("components/ui/Button.tsx");

    git(repo, "-c", "user.name=test", "-c", "user.email=test@example.invalid", "commit", "-qam", "chore: rewrite");
    const again = harness();
    expect(await main(["rewrite", repo, "--components", "Button"], again.io)).toBe(0);
    expect(git(repo, "status", "--porcelain")).toBe("");
    expect(again.out.join("\n")).toContain("0 rewritten");
  });
});
