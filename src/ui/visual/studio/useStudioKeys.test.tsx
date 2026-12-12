// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const toggle = vi.fn(async () => undefined);
vi.mock("../../ports/player", () => ({ playerEngine: { togglePlayPause: () => toggle(), seek: vi.fn() } }));
vi.mock("../../ports/lyrics", () => ({ lyricsCommands: { clock: () => ({ atMs: 0 }) } }));

import { useStudioKeys } from "./useStudioKeys";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Keys() {
  useStudioKeys({ undo: vi.fn(), redo: vi.fn(), markIn: vi.fn(), markOut: vi.fn() });
  return <button type="button">scene</button>;
}

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  toggle.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(<Keys />));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const press = (target: Element, type: "keydown" | "keyup", repeat = false) => {
  const event = new KeyboardEvent(type, { key: " ", bubbles: true, cancelable: true, repeat });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
};

describe("useStudioKeys", () => {
  it("Space pauses once, and a focused button does not press itself when the key comes up", () => {
    const scene = host.querySelector("button")!;
    scene.focus();
    expect(press(scene, "keydown").defaultPrevented).toBe(true);
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(press(scene, "keyup").defaultPrevented).toBe(true);
  });

  it("holding Space does not flip the song back and forth", () => {
    press(document.body, "keydown");
    press(document.body, "keydown", true);
    press(document.body, "keydown", true);
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it("leaves Space alone on a key press that was not handled here", () => {
    const scene = host.querySelector("button")!;
    expect(press(scene, "keyup").defaultPrevented).toBe(false);
  });
});
