// @vitest-environment jsdom
import { act } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useProfilesStore } from "../../ports/profiles";
import { ProfilePicker } from "./ProfilePicker";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("../../ports/i18n", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../../ports/library", () => ({ useLikedTracks: () => ({ data: { tracks: [{ coverUrl: "https://img.test/live.jpg" }] }, isLoading: false }) }));

const setMainSetting = vi.fn();
const profiles = {
  active: "main",
  askAtStart: true,
  list: [
    { id: "main", name: "", tiles: [] },
    { id: "gym", name: "Gym", tiles: ["https://img.test/gym.jpg"] },
  ],
};
let host: HTMLDivElement;
let root: Root;

const cards = () => [...document.querySelectorAll<HTMLElement>("[data-profile-card]")];
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 400)));

beforeEach(async () => {
  setMainSetting.mockReset().mockResolvedValue({ ok: true });
  (window as unknown as { nuvoShell: unknown }).nuvoShell = { setMainSetting };
  useProfilesStore.setState({ profiles, pickerOpen: true, loaded: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(<ProfilePicker />));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("profile picker", () => {
  it("lists every profile and a new-profile card, and marks the active one", () => {
    expect(cards().map((card) => card.getAttribute("aria-label"))).toEqual(["ui.profiles.default_name", "Gym", "ui.profiles.new"]);
    expect(cards()[0].hasAttribute("data-active")).toBe(true);
    expect(cards()[1].hasAttribute("data-active")).toBe(false);
  });

  it("choosing a profile saves it as active, keeps the leaving profile's live covers and closes", async () => {
    await act(async () => cards()[1].click());
    await settle();
    const saved = setMainSetting.mock.calls.at(-1)![1] as typeof profiles;
    expect(saved.active).toBe("gym");
    expect(saved.list[0].tiles).toEqual(["https://img.test/live.jpg"]);
    expect(useProfilesStore.getState().pickerOpen).toBe(false);
  });

  it("number keys choose the nth profile", async () => {
    await act(async () => document.querySelector("[role=dialog]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "2", bubbles: true })));
    await settle();
    expect((setMainSetting.mock.calls.at(-1)![1] as typeof profiles).active).toBe("gym");
  });

  it("arrow keys move between the cards", async () => {
    cards()[0].focus();
    await act(async () => cards()[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
    expect(document.activeElement).toBe(cards()[1]);
  });

  it("Escape closes it", async () => {
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(useProfilesStore.getState().pickerOpen).toBe(false);
  });

  it("managing offers removal on every profile but the main one, and asks twice", async () => {
    await act(async () => (document.querySelector("footer button") as HTMLElement).click());
    const removers = [...document.querySelectorAll<HTMLElement>("button[aria-label='ui.profiles.remove']")];
    expect(removers).toHaveLength(1);
    await act(async () => removers[0].click());
    expect(setMainSetting).not.toHaveBeenCalled();
    await act(async () => (document.querySelector("button[aria-label='ui.profiles.remove_confirm']") as HTMLElement).click());
    expect((setMainSetting.mock.calls.at(-1)![1] as typeof profiles).list.map((p) => p.id)).toEqual(["main"]);
  });
});
