// @vitest-environment jsdom
import { act, useCallback } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { usePreview } from "./usePreview";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
let finish: (url: string) => void = () => undefined;

function Probe({ cover }: { cover: string }) {
  const load = useCallback(() => new Promise<string>((resolve) => (finish = resolve)), [cover]);
  return <span>{usePreview(load) || "empty"}</span>;
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("usePreview", () => {
  it("drops the old picture while the next one loads instead of showing the wrong cover", async () => {
    act(() => root.render(<Probe cover="a" />));
    await act(async () => finish("cover-a"));
    expect(host.textContent).toBe("cover-a");
    act(() => root.render(<Probe cover="b" />));
    expect(host.textContent).toBe("empty");
    await act(async () => finish("cover-b"));
    expect(host.textContent).toBe("cover-b");
  });
});
