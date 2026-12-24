import { describe, expect, it } from "vitest";
import { sameStyle } from "../src/compare.js";

const none = "rgba(0, 0, 0, 0) 0px 0px 0px 0px";
const ring = "rgb(255, 255, 255) 0px 0px 0px 2px, rgba(59, 130, 246, 0.5) 0px 0px 0px 4px";

describe("box-shadow comparison", () => {
  it("ignores layers that paint nothing", () => {
    expect(sameStyle("box-shadow", `${ring}, ${none}`, `${none}, ${none}, ${ring}, ${none}`)).toBe(true);
    expect(sameStyle("box-shadow", "none", `${none}, ${none}`)).toBe(true);
  });

  it("keeps every layer that paints", () => {
    expect(sameStyle("box-shadow", ring, "none")).toBe(false);
    expect(sameStyle("box-shadow", "none", "rgba(0, 0, 0, 0) 0px 0px 0px 2px")).toBe(false);
    expect(sameStyle("box-shadow", ring, ring.split(", rgba")[0]!)).toBe(false);
  });
});
