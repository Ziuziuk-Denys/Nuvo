import { useSyncExternalStore } from "react";
import { LUMA_COLS, LUMA_ROWS } from "../ports/visual";

export const FLOOR_BLUR = 4;
const MAX_FLOOR = 70;
const TEXT_CONTRAST = 3;
const WASH_LUMA = { dark: 8, light: 235 };

let current: Uint8Array | null = null;
const listeners = new Set<() => void>();

export function wallpaperCells(): Uint8Array | null {
  return current;
}

export function setWallpaperCells(cells: Uint8Array | null): void {
  current = cells;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useWallpaperCells(): Uint8Array | null {
  return useSyncExternalStore(subscribe, wallpaperCells);
}

export function sampleCells(picture: HTMLImageElement): Uint8Array | null {
  if (!picture.naturalWidth || !picture.naturalHeight) return null;
  const canvas = Object.assign(document.createElement("canvas"), { width: LUMA_COLS, height: LUMA_ROWS });
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  try {
    context.drawImage(picture, 0, 0, LUMA_COLS, LUMA_ROWS);
    const pixels = context.getImageData(0, 0, LUMA_COLS, LUMA_ROWS).data;
    const cells = new Uint8Array(LUMA_COLS * LUMA_ROWS);
    for (let cell = 0; cell < cells.length; cell++) {
      cells[cell] = Math.round(0.2126 * pixels[cell * 4] + 0.7152 * pixels[cell * 4 + 1] + 0.0722 * pixels[cell * 4 + 2]);
    }
    return cells;
  } catch {
    return null;
  }
}

const linear = (byte: number) => (byte / 255) ** 2.2;

const INK_SWITCH = 0.21;

/** A picture that sits on the text's own side needs no wash: floating text flips to the ink that suits it (FloatingInk). */
export function dimFloor(cells: Uint8Array | null, dark: boolean): number {
  if (!cells) return 0;
  const lights = Array.from(cells, linear).sort((a, b) => a - b);
  const wash = linear(WASH_LUMA[dark ? "dark" : "light"]);
  const middle = lights[Math.floor(lights.length / 2)];
  if (dark) {
    if (middle > INK_SWITCH) return 0;
    const edge = lights[Math.floor(lights.length * 0.75)];
    const limit = (0.9 + 0.05) / TEXT_CONTRAST - 0.05;
    return edge <= limit ? 0 : Math.min(MAX_FLOOR, Math.ceil(((edge - limit) / (edge - wash)) * 100));
  }
  if (middle < INK_SWITCH) return 0;
  const edge = lights[Math.floor(lights.length * 0.25)];
  const limit = (0.02 + 0.05) * TEXT_CONTRAST - 0.05;
  return edge >= limit ? 0 : Math.min(MAX_FLOOR, Math.ceil(((limit - edge) / (wash - edge)) * 100));
}

export function washedCells(cells: Uint8Array, dim: number, dark: boolean): Uint8Array {
  const share = dim / 100;
  const wash = WASH_LUMA[dark ? "dark" : "light"];
  return Uint8Array.from(cells, (byte) => Math.round(byte * (1 - share) + wash * share));
}
