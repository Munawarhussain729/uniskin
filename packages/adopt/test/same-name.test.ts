import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { enumerateCases } from "../src/cases.js";
import { scanApp } from "../src/scan.js";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-same-name-"));
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const button = (base: string) => `import { cva } from "class-variance-authority";
const variants = cva("${base}");
export function Button(p: { className?: string }) {
  return <button className={variants(p)} />;
}
`;
const files: Record<string, string> = {
  // Sorts first and is used once; the shared one is used twice.
  "a/Button.tsx": button("local"),
  "ui/Button.tsx": button("shared"),
  "pages/one.tsx": `import { Button } from "../a/Button";\nexport default () => <Button className="one" />;\n`,
  "pages/two.tsx": `import { Button } from "../ui/Button";\nexport default () => <><Button className="two" /><Button className="three" /></>;\n`,
};
for (const [rel, body] of Object.entries(files)) {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
}

describe("two components with the same name", () => {
  const scan = scanApp(root);

  it("gives the word to the one used most", () => {
    const byFile = new Map(scan.components.map((c) => [c.file, c]));
    expect(byFile.get("ui/Button.tsx")!.vocab).toBe("button");
    expect(byFile.get("a/Button.tsx")!.vocab).toBeNull();
    expect(byFile.get("a/Button.tsx")!.vocabNote).toContain("already used by Button (ui/Button.tsx");
    expect(byFile.get("a/Button.tsx")!.vocabNote).not.toContain("--map");
  });

  it("follows each usage's import", () => {
    const rest = enumerateCases(scan).cases.filter((c) => c.state === "rest");
    expect(rest.map((c) => c.file)).toEqual(["pages/two.tsx", "pages/two.tsx"]);
    const item = (file: string) => scan.items.find((i) => i.file === file)!;
    expect(item("pages/one.tsx").label).toBe("unsupported");
    expect(item("pages/two.tsx").label).toBe("automatic");
  });
});
