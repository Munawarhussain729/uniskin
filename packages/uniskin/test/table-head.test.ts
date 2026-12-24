import { describe, expect, it } from "vitest";
import { defaultAdapter, defaultKeyframes } from "../src/default-theme.js";
import { buildRules } from "../src/emit.js";

const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);

describe("table head", () => {
  it("sticks a multi-row head as one block", () => {
    const table = utilities[".ui-table"]!;
    expect(table["& thead:has(> tr + tr)"]).toEqual({ position: "sticky", top: "0" });
    expect(table["& thead:has(> tr + tr) th"]).toEqual({ position: "static" });
  });
});
