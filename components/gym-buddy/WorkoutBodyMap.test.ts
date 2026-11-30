import { describe, expect, it } from "vitest";
import { getBodyRegionsForFocus } from "./WorkoutBodyMap";

describe("workout body map focus regions", () => {
  it.each(["Quads", "Calves", "Shoulders", "Push", "Pull", "Full body"])("renders traced regions for %s", (focus) => {
    const regions = getBodyRegionsForFocus(focus);
    expect(regions.length).toBeGreaterThan(0);
    expect(regions.every((region) => region.d.length > 20)).toBe(true);
  });

  it("highlights both sides of quads and calves", () => {
    const quads = getBodyRegionsForFocus("Quads").map((region) => region.id);
    const calves = getBodyRegionsForFocus("Calves").map((region) => region.id);
    expect(quads).toContain("focus-quad-left");
    expect(quads).toContain("focus-quad-right");
    expect(calves).toContain("focus-calf-back-left");
    expect(calves).toContain("focus-calf-back-right");
    expect(calves).toContain("calf-front-left");
    expect(calves).toContain("calf-front-right");
  });

  it("maps compound focus settings to their full muscle groups", () => {
    expect(new Set(getBodyRegionsForFocus("Push").map((region) => region.muscle))).toEqual(new Set(["chest", "shoulders", "triceps"]));
    expect(new Set(getBodyRegionsForFocus("Pull").map((region) => region.muscle))).toEqual(new Set(["upper-back", "lower-back", "lats", "rear-delts", "biceps", "forearms"]));
    expect(getBodyRegionsForFocus("Body")).toHaveLength(1);
    expect(getBodyRegionsForFocus("Body")[0].id).toBe("focus-full-body");
  });

  it("covers the paired front and back shoulder areas", () => {
    const ids = getBodyRegionsForFocus("Shoulders").map((region) => region.id);
    expect(ids).toContain("focus-shoulder-front-left");
    expect(ids).toContain("focus-shoulder-front-right");
    expect(ids).toContain("focus-shoulder-back-left");
    expect(ids).toContain("focus-shoulder-back-right");
  });
});
