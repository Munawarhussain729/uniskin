import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { buildStyles } from "../src/render/styles.js";

it("stops when the installed Tailwind is not the version the app declares", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-tw-"));
  fs.writeFileSync(path.join(root, "package.json"), '{"dependencies":{"tailwindcss":"3.3.3"}}');
  const installed = path.join(root, "node_modules", "tailwindcss");
  fs.mkdirSync(installed, { recursive: true });
  fs.writeFileSync(path.join(installed, "package.json"), '{"name":"tailwindcss","version":"4.3.5"}');
  fs.writeFileSync(path.join(installed, "index.js"), "");

  await expect(
    buildStyles({ root, configPath: path.join(root, "tailwind.config.js") }),
  ).rejects.toThrow("4.3.5 is installed");
});
