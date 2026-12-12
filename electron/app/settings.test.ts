import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MainSettingsStore } from "./settings";

let dir: string;
const safeStorage = {
  isAsyncEncryptionAvailable: async () => false,
  encryptStringAsync: async () => Buffer.alloc(0),
  decryptStringAsync: async () => ({ shouldReEncrypt: false, result: "" }),
};
const open = () => new MainSettingsStore(path.join(dir, "main-settings.json"), safeStorage, () => undefined);

beforeEach(() => void (dir = mkdtempSync(path.join(tmpdir(), "nuvo-settings-"))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe.each(["autoUpdate", "updateCheck"] as const)("%s setting", (key) => {
  it("is on by default", async () => {
    expect((await open().view())[key]).toBe(true);
  });

  it("accepts only a boolean and keeps the choice across restarts", async () => {
    const store = open();
    expect((await store.set(key, "yes")).ok).toBe(false);
    expect((await store.set(key, 1)).ok).toBe(false);
    expect(await store.set(key, false)).toEqual({ ok: true });
    expect(open().value[key]).toBe(false);
  });
});

describe("discord setting", () => {
  it("is on by default", async () => {
    expect((await open().view()).discord).toEqual({ enabled: true });
  });

  it("turns on for a file that stored the old default, and keeps a switch the user flipped", async () => {
    const file = path.join(dir, "main-settings.json");
    writeFileSync(file, JSON.stringify({ keepInTray: true, discord: { enabled: false } }));
    expect(open().value.discord.enabled).toBe(true);
    const store = open();
    await store.set("discord", { enabled: false });
    expect(open().value.discord).toEqual({ enabled: false, chosen: true });
    expect(open().value.keepInTray).toBe(true);
  });

  it("accepts only an object with a boolean and keeps the choice across restarts", async () => {
    const store = open();
    expect((await store.set("discord", true)).ok).toBe(false);
    expect((await store.set("discord", null)).ok).toBe(false);
    expect((await store.set("discord", { enabled: "yes" })).ok).toBe(false);
    expect(store.value.discord.enabled).toBe(true);
    expect(await store.set("discord", { enabled: false })).toEqual({ ok: true });
    expect(open().value.discord.enabled).toBe(false);
  });
});

describe("zoom level", () => {
  it("starts at 0, keeps a set level across restarts and refuses one the renderer sends", async () => {
    const store = open();
    expect(store.value.zoomLevel).toBe(0);
    store.setZoom(1.5);
    expect(open().value.zoomLevel).toBe(1.5);
    expect((await store.set("zoomLevel", 2)).ok).toBe(false);
  });
});

describe("profiles setting", () => {
  const main = { id: "main", name: "", tiles: [] };
  const gym = { id: "gym", name: " Gym ", tiles: ["https://img.test/a.jpg"] };

  it("starts with the one main profile and asking at start", async () => {
    expect((await open().view()).profiles).toEqual({ active: "main", askAtStart: true, list: [main] });
  });

  it("keeps a valid registry across restarts and trims names", async () => {
    const store = open();
    expect(await store.set("profiles", { active: "gym", askAtStart: false, list: [main, gym] })).toEqual({ ok: true });
    expect(open().value.profiles).toEqual({ active: "gym", askAtStart: false, list: [main, { ...gym, name: "Gym" }] });
  });

  it.each([
    ["no main profile", { active: "gym", askAtStart: true, list: [gym] }],
    ["an active id that is not listed", { active: "late", askAtStart: true, list: [main] }],
    ["a duplicate id", { active: "main", askAtStart: true, list: [main, main] }],
    ["an id that is not a plain name", { active: "main", askAtStart: true, list: [main, { ...gym, id: "../x" }] }],
    ["more than four tiles", { active: "main", askAtStart: true, list: [{ ...main, tiles: ["a", "b", "c", "d", "e"] }] }],
    ["a long name", { active: "main", askAtStart: true, list: [{ ...main, name: "x".repeat(33) }] }],
    ["nine profiles", { active: "main", askAtStart: true, list: [main, ...Array.from({ length: 8 }, (_, i) => ({ ...gym, id: `p${i}` }))] }],
    ["a non-boolean askAtStart", { active: "main", askAtStart: "yes", list: [main] }],
  ])("refuses %s and keeps the stored registry", async (_label, value) => {
    const store = open();
    expect((await store.set("profiles", value)).ok).toBe(false);
    expect(store.value.profiles.list).toEqual([main]);
  });

  it("repairs a damaged registry in the file to the default", async () => {
    writeFileSync(path.join(dir, "main-settings.json"), JSON.stringify({ keepInTray: true, profiles: { active: "x", list: [] } }));
    expect(open().value.profiles.list).toEqual([main]);
    expect(open().value.keepInTray).toBe(true);
  });
});
