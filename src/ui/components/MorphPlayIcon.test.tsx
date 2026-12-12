import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { PAUSE_PATH, PLAY_PATH, MorphPlayIcon } from "./MorphPlayIcon";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("MorphPlayIcon", () => {
  it("draws both glyphs at the given size, hidden from assistive tech", () => {
    const host = document.createElement("div");
    const root = createRoot(host);
    act(() => root.render(<MorphPlayIcon playing size={28} />));
    const svg = host.querySelector("svg")!;
    expect(svg.getAttribute("width")).toBe("28");
    expect(svg.getAttribute("height")).toBe("28");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect([...host.querySelectorAll("path")].map((path) => path.getAttribute("d"))).toEqual([PLAY_PATH, PAUSE_PATH]);
    act(() => root.unmount());
  });

  it("follows the playing state in both directions, however fast it flips", () => {
    const host = document.createElement("div");
    const root = createRoot(host);
    const state = () => host.querySelector("svg")!.hasAttribute("data-playing");
    act(() => root.render(<MorphPlayIcon playing={false} size={24} />));
    expect(state()).toBe(false);
    for (const playing of [true, false, true, true, false]) {
      act(() => root.render(<MorphPlayIcon playing={playing} size={24} />));
      expect(state()).toBe(playing);
    }
    act(() => root.unmount());
  });
});
