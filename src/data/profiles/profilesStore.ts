import { create } from "zustand";
import type { ProfileEntry, ProfilesSettings } from "@/shell/nuvoShell";

export const MAIN_PROFILE = "main";
export const MAX_PROFILES = 8;
export const MAX_PROFILE_NAME = 32;

const DEFAULT_PROFILES: ProfilesSettings = { active: MAIN_PROFILE, askAtStart: true, list: [{ id: MAIN_PROFILE, name: "", tiles: [] }] };

interface ProfilesState {
  profiles: ProfilesSettings;
  loaded: boolean;
  pickerOpen: boolean;
  load(): Promise<void>;
  openPicker(): void;
  closePicker(): void;
  select(id: string, leavingTiles: string[]): Promise<void>;
  create(name: string): Promise<string | null>;
  rename(id: string, name: string): Promise<void>;
  remove(id: string): Promise<void>;
  setAskAtStart(on: boolean): Promise<void>;
}

const newId = () => `p${Date.now().toString(36)}`;

export const useProfilesStore = create<ProfilesState>()((set, get) => {
  async function write(next: ProfilesSettings): Promise<boolean> {
    const result = await window.nuvoShell?.setMainSetting("profiles", next).catch(() => null);
    if (result?.ok !== true) return false;
    set({ profiles: next });
    return true;
  }

  const edit = (id: string, change: Partial<ProfileEntry>): ProfilesSettings => {
    const { profiles } = get();
    return { ...profiles, list: profiles.list.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)) };
  };

  return {
    profiles: DEFAULT_PROFILES,
    loaded: false,
    pickerOpen: false,

    load: async () => {
      const settings = await window.nuvoShell?.getMainSettings().catch(() => null);
      const profiles = settings?.profiles ?? DEFAULT_PROFILES;
      set({ profiles, loaded: true, pickerOpen: profiles.askAtStart && profiles.list.length > 1 });
    },

    openPicker: () => set({ pickerOpen: true }),
    closePicker: () => set({ pickerOpen: false }),

    select: async (id, leavingTiles) => {
      const { profiles } = get();
      if (!profiles.list.some((entry) => entry.id === id)) return;
      const leaving = profiles.active === id ? profiles : edit(profiles.active, { tiles: leavingTiles });
      await write({ ...leaving, active: id });
    },

    create: async (name) => {
      const { profiles } = get();
      const trimmed = name.trim().slice(0, MAX_PROFILE_NAME);
      if (!trimmed || profiles.list.length >= MAX_PROFILES) return null;
      const id = newId();
      const saved = await write({ ...profiles, list: [...profiles.list, { id, name: trimmed, tiles: [] }] });
      return saved ? id : null;
    },

    rename: async (id, name) => {
      const trimmed = name.trim().slice(0, MAX_PROFILE_NAME);
      // the main profile may go back to its default name, which is empty
      if (!trimmed && id !== MAIN_PROFILE) return;
      await write(edit(id, { name: trimmed }));
    },

    remove: async (id) => {
      const { profiles } = get();
      if (id === MAIN_PROFILE) return;
      await write({ ...profiles, active: profiles.active === id ? MAIN_PROFILE : profiles.active, list: profiles.list.filter((entry) => entry.id !== id) });
    },

    setAskAtStart: async (on) => {
      await write({ ...get().profiles, askAtStart: on });
    },
  };
});
