import { beforeEach, describe, expect, it, vi } from "vitest";
import { useProfilesStore } from "./profilesStore";

const setMainSetting = vi.fn();
const getMainSettings = vi.fn();

beforeEach(() => {
  setMainSetting.mockReset().mockResolvedValue({ ok: true });
  getMainSettings.mockReset().mockResolvedValue({ profiles: { active: "main", askAtStart: true, list: [{ id: "main", name: "", tiles: [] }] } });
  (window as unknown as { nuvoShell: unknown }).nuvoShell = { setMainSetting, getMainSettings };
  useProfilesStore.setState({ loaded: false, pickerOpen: false });
});

const saved = () => setMainSetting.mock.calls.at(-1)![1] as { active: string; list: { id: string; name: string; tiles: string[] }[] };

describe("profiles store", () => {
  it("does not open the picker at start while there is one profile", async () => {
    await useProfilesStore.getState().load();
    expect(useProfilesStore.getState().pickerOpen).toBe(false);
  });

  it("opens the picker at start when there are several profiles and the user asked for it", async () => {
    getMainSettings.mockResolvedValue({
      profiles: {
        active: "main",
        askAtStart: true,
        list: [
          { id: "main", name: "", tiles: [] },
          { id: "gym", name: "Gym", tiles: [] },
        ],
      },
    });
    await useProfilesStore.getState().load();
    expect(useProfilesStore.getState().pickerOpen).toBe(true);
  });

  it("creates a profile with a trimmed name and refuses an empty one", async () => {
    await useProfilesStore.getState().load();
    expect(await useProfilesStore.getState().create("   ")).toBeNull();
    const id = await useProfilesStore.getState().create("  Gym  ");
    expect(id).toMatch(/^p[a-z0-9]+$/);
    expect(saved().list.map((p) => p.name)).toEqual(["", "Gym"]);
  });

  it("keeps the old registry when the main process refuses the write", async () => {
    await useProfilesStore.getState().load();
    setMainSetting.mockResolvedValue({ ok: false, error: "profiles is invalid" });
    expect(await useProfilesStore.getState().create("Gym")).toBeNull();
    expect(useProfilesStore.getState().profiles.list).toHaveLength(1);
  });

  it("stores the leaving profile's tiles when switching", async () => {
    await useProfilesStore.getState().load();
    const id = (await useProfilesStore.getState().create("Gym"))!;
    await useProfilesStore.getState().select(id, ["https://img.test/a.jpg"]);
    expect(saved().active).toBe(id);
    expect(saved().list.find((p) => p.id === "main")!.tiles).toEqual(["https://img.test/a.jpg"]);
  });

  it("never removes the main profile, and falls back to it when the active one goes", async () => {
    await useProfilesStore.getState().load();
    const id = (await useProfilesStore.getState().create("Gym"))!;
    await useProfilesStore.getState().select(id, []);
    await useProfilesStore.getState().remove("main");
    expect(useProfilesStore.getState().profiles.list).toHaveLength(2);
    await useProfilesStore.getState().remove(id);
    expect(useProfilesStore.getState().profiles.active).toBe("main");
    expect(useProfilesStore.getState().profiles.list).toHaveLength(1);
  });

  it("keeps a name on every profile except the main one", async () => {
    await useProfilesStore.getState().load();
    const id = (await useProfilesStore.getState().create("Gym"))!;
    await useProfilesStore.getState().rename(id, " ");
    expect(useProfilesStore.getState().profiles.list.find((p) => p.id === id)!.name).toBe("Gym");
    await useProfilesStore.getState().rename("main", "Me");
    await useProfilesStore.getState().rename("main", "");
    expect(useProfilesStore.getState().profiles.list[0].name).toBe("");
  });
});
