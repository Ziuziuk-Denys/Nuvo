import { describe, expect, it } from "vitest";
import { LUMA_COLS, LUMA_ROWS } from "../ports/visual";
import { dimFloor, washedCells } from "./wallpaperTone";

const flat = (byte: number) => new Uint8Array(LUMA_COLS * LUMA_ROWS).fill(byte);

describe("dimFloor", () => {
  it("is nothing without a measured picture", () => {
    expect(dimFloor(null, true)).toBe(0);
  });

  it("leaves a dark picture alone under light text and a light one alone under dark text", () => {
    expect(dimFloor(flat(20), true)).toBe(0);
    expect(dimFloor(flat(235), false)).toBe(0);
  });

  it("leaves a bright picture alone under a dark theme, where the text flips to dark ink", () => {
    expect(dimFloor(flat(240), true)).toBe(0);
  });

  it("darkens a picture that is mid-bright with a bright quarter, just enough for light text, never past 70", () => {
    const cells = flat(100);
    cells.fill(250, 0, Math.ceil(cells.length * 0.4));
    const some = dimFloor(cells, true);
    expect(some).toBeGreaterThan(0);
    expect(some).toBeLessThanOrEqual(70);
  });

  it("lightens a mid-dark picture with dark patches for dark text under a light theme", () => {
    const cells = flat(140);
    cells.fill(10, 0, Math.ceil(cells.length * 0.4));
    expect(dimFloor(cells, false)).toBeGreaterThan(0);
  });

  it("leaves a dark picture alone under a light theme, where the text flips to light ink", () => {
    expect(dimFloor(flat(20), false)).toBe(0);
  });
});

describe("washedCells", () => {
  it("moves every cell toward the theme's wash by the dim share", () => {
    expect(Array.from(washedCells(Uint8Array.of(200, 0), 50, true))).toEqual([104, 4]);
    expect(Array.from(washedCells(Uint8Array.of(200, 0), 0, true))).toEqual([200, 0]);
  });
});
