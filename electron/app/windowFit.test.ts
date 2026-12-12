import { describe, expect, it } from "vitest";
import { fitZoomLevel, LAYOUT_SIZE, MIN_SIZE } from "./windowRules";

const factor = (level: number) => 1.2 ** level;

describe("fitZoomLevel", () => {
  it("leaves a window the layout fits in at normal size", () => {
    expect(fitZoomLevel(LAYOUT_SIZE)).toBe(0);
    expect(fitZoomLevel({ width: 2560, height: 1440 })).toBe(0);
  });

  it("scales a portrait 1080 px wide screen so the page still sees 1100 px", () => {
    expect(1080 / factor(fitZoomLevel({ width: 1080, height: 1850 }))).toBeCloseTo(LAYOUT_SIZE.width, 0);
  });

  it("scales by the tighter side", () => {
    expect(1366 / factor(fitZoomLevel({ width: 1366, height: 620 }))).toBeGreaterThan(LAYOUT_SIZE.width);
    expect(620 / factor(fitZoomLevel({ width: 1366, height: 620 }))).toBeCloseTo(LAYOUT_SIZE.height, 0);
  });

  it("never scales below the smallest window", () => {
    const level = fitZoomLevel({ width: 200, height: 200 });
    expect(factor(level)).toBeCloseTo(MIN_SIZE.width / LAYOUT_SIZE.width, 5);
  });
});
