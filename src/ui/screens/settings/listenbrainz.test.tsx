// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CoreError } from "@/imports/core";
import type { ListenBrainzStatus } from "../../ports/listenbrainz";
import { ListenBrainzSection } from "./ListenBrainzSection";
import { SECTION_GROUPS } from "./sections";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const status = (patch: Partial<ListenBrainzStatus> = {}): ListenBrainzStatus => ({
  connected: false,
  user: null,
  enabled: true,
  queued: 0,
  lastError: null,
  ...patch,
});

const listenbrainz = vi.hoisted(() => ({
  readListenBrainz: vi.fn(),
  connectListenBrainz: vi.fn(),
  setListenBrainzEnabled: vi.fn(),
  disconnectListenBrainz: vi.fn(),
}));
vi.mock("../../ports/listenbrainz", async (original) => ({ ...(await original<typeof import("../../ports/listenbrainz")>()), ...listenbrainz }));
const system = vi.hoisted(() => ({ openExternal: vi.fn() }));
vi.mock("../../ports/system", () => system);
vi.mock("../../ports/i18n", () => ({
  useTranslation: () => ({ t: (key: string, vars?: Record<string, unknown>) => (vars ? `${key} ${JSON.stringify(vars)}` : key) }),
  getTranslationsForAllLocales: (key: string) => [key],
}));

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
  vi.clearAllMocks();
});

const byText = (text: string) => [...host.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent === text)!;
const toggle = () => host.querySelector<HTMLButtonElement>('[role="switch"]')!;

function type(input: HTMLInputElement, value: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("ListenBrainzSection", () => {
  it("is a section of its own under Services", () => {
    expect(SECTION_GROUPS.find((group) => group.labelKey === "settings.groups.services")?.ids).toContain("Listenbrainz");
  });

  it("connects with a pasted token and shows the account it belongs to", async () => {
    listenbrainz.readListenBrainz.mockResolvedValue(status());
    listenbrainz.connectListenBrainz.mockResolvedValue(status({ connected: true, user: "ann" }));
    await act(async () => root.render(<ListenBrainzSection />));
    expect(byText("settings.listenbrainz.connect").disabled).toBe(true);
    expect(toggle().disabled).toBe(true);
    act(() => type(host.querySelector("input")!, " abc-123 "));
    await act(async () => byText("settings.listenbrainz.connect").click());
    expect(listenbrainz.connectListenBrainz).toHaveBeenCalledWith("abc-123");
    expect(host.textContent).toContain("ann");
    expect(host.querySelector("input")).toBeNull();
    expect(toggle().disabled).toBe(false);
  });

  it("pauses and resumes with the switch, shows the queue, and disconnects", async () => {
    listenbrainz.readListenBrainz.mockResolvedValue(status({ connected: true, user: "ann", queued: 3 }));
    listenbrainz.setListenBrainzEnabled.mockResolvedValue(status({ connected: true, user: "ann", enabled: false }));
    listenbrainz.disconnectListenBrainz.mockResolvedValue(status());
    await act(async () => root.render(<ListenBrainzSection />));
    expect(host.textContent).toContain('settings.listenbrainz.scrobbling · settings.listenbrainz.queued {"count":3}');
    await act(async () => toggle().click());
    expect(listenbrainz.setListenBrainzEnabled).toHaveBeenCalledWith(false);
    expect(host.textContent).toContain("settings.listenbrainz.paused");
    await act(async () => byText("settings.listenbrainz.disconnect").click());
    expect(listenbrainz.disconnectListenBrainz).toHaveBeenCalled();
    expect(host.textContent).toContain("settings.listenbrainz.signed_out_title");
  });

  it("tells a refused token from ListenBrainz out of reach, and opens the token page", async () => {
    listenbrainz.readListenBrainz.mockRejectedValue(new CoreError(0, "CORE_DOWN"));
    await act(async () => root.render(<ListenBrainzSection />));
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("settings.listenbrainz.unreachable");
    listenbrainz.readListenBrainz.mockResolvedValue(status());
    listenbrainz.connectListenBrainz.mockRejectedValue(new CoreError(400, "INVALID"));
    act(() => root.render(<></>));
    await act(async () => root.render(<ListenBrainzSection />));
    act(() => type(host.querySelector("input")!, "wrong"));
    await act(async () => byText("settings.listenbrainz.connect").click());
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("settings.listenbrainz.refused");
    act(() => byText("settings.listenbrainz.get_token").click());
    expect(system.openExternal).toHaveBeenCalledWith("https://listenbrainz.org/settings/");
  });
});
