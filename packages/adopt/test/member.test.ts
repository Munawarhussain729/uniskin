import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { enumerateCases } from "../src/cases.js";
import { scanApp } from "../src/scan.js";

const fixture = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "member-app",
);

const result = scanApp(fixture);
const at = (line: number) => result.usages.find((u) => u.line === line)!;

describe("static member values", () => {
  it("resolves a property of a const object literal, with dot and string-key access", () => {
    expect(at(9)).toMatchObject({ label: "automatic", className: ["bg-blue-500", "text-white"] });
    expect(at(10)).toMatchObject({ label: "automatic", className: ["bg-transparent"] });
  });

  it("resolves through a named import alias", () => {
    expect(at(11)).toMatchObject({ label: "automatic", className: ["text-red-500"] });
  });

  it("keeps a missing key flagged", () => {
    expect(at(12)).toMatchObject({ label: "needs review", className: null });
  });

  it("keeps a value with several literal outcomes flagged", () => {
    expect(at(13)).toMatchObject({ label: "needs review", className: ["p-a", "p-b"] });
  });

  it("keeps a computed key and a spread object flagged", () => {
    expect(at(14).label).toBe("needs review");
    expect(at(15).label).toBe("needs review");
  });

  it("keeps an object flagged when another file writes to it", () => {
    expect(at(16).label).toBe("needs review");
  });

  it("keeps a name shadowed by a parameter flagged", () => {
    expect(at(22).label).toBe("needs review");
  });

  it("builds complete render cases for the resolved values only", () => {
    const { cases } = enumerateCases(result);
    const primary = cases.find((c) => c.file === "app/page.tsx" && c.line === 9);
    expect(primary).toMatchObject({ partial: false, skinClasses: expect.arrayContaining(["bg-blue-500", "text-white"]) });
    const missing = cases.find((c) => c.file === "app/page.tsx" && c.line === 12);
    expect(missing?.partial).toBe(true);
  });
});
