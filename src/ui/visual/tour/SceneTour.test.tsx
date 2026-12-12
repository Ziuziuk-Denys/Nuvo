// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SceneTour } from "./SceneTour";

vi.mock("../../ports/i18n", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const mount = (onDone: () => void) => act(() => root.render(<SceneTour onDone={onDone} />));
const button = (label: string) => [...document.querySelectorAll("button")].find((item) => item.textContent === label);

describe("SceneTour", () => {
  it("can be left from the first step with the Skip button", () => {
    const onDone = vi.fn();
    mount(onDone);
    act(() => button("visual.tour.skip")!.click());
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("can be left with Escape, also while a step waits for a press", () => {
    const onDone = vi.fn();
    mount(onDone);
    act(() => button("visual.tour.next")!.click());
    act(() => button("visual.tour.next")!.click());
    expect(document.body.textContent).toContain("visual.tour.press");
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
