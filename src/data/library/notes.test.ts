import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearNote, loadNotes, saveNote, useNotes } from "./notes";

const sent: Array<{ key: string; body?: unknown }> = [];

beforeEach(() => {
  sent.length = 0;
  useNotes.setState({ byTrack: {} });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const key = `${init?.method ?? "GET"} ${url.replace("nuvo-core://local", "")}`;
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      sent.push({ key, body });
      if (key === "GET /v1/me/notes") return new Response(JSON.stringify({ items: [{ trackId: "a", body: "first" }] }));
      if (key.startsWith("PUT")) return new Response(JSON.stringify({ trackId: "t1", body: body.body.trim() }));
      return new Response(null, { status: 204 });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const song = { id: "t1", title: "Song", artists: "Band", coverUrl: "", durationMs: 200_000 };

describe("notes", () => {
  it("reads, saves with the song's snapshot and clears", async () => {
    await loadNotes();
    expect(useNotes.getState().byTrack.a).toEqual({ trackId: "a", body: "first" });
    await saveNote(song, " on the train ");
    expect(sent.at(-1)).toMatchObject({ key: "PUT /v1/tracks/t1/note", body: { body: " on the train ", track: { id: "t1" } } });
    expect(useNotes.getState().byTrack.t1).toEqual({ trackId: "t1", body: "on the train" });
    await clearNote("t1");
    expect(sent.at(-1)?.key).toBe("DELETE /v1/tracks/t1/note");
    expect(useNotes.getState().byTrack.t1).toBeUndefined();
  });
});
