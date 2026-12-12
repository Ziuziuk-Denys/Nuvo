import { create } from "zustand";
import { coreRequest } from "@/data/core/request";
import { toSnapshot } from "@/engine/snapshot";
import type { Track } from "@/engine/types";

export interface TrackNote {
  trackId: string;
  body: string;
}

export const MAX_NOTE_CHARS = 2000;

const enc = encodeURIComponent;

export const useNotes = create<{ byTrack: Record<string, TrackNote> }>(() => ({ byTrack: {} }));

export async function loadNotes(): Promise<void> {
  const body = await coreRequest<{ items: TrackNote[] }>("GET", "/v1/me/notes");
  useNotes.setState({ byTrack: Object.fromEntries(body.items.map((note) => [note.trackId, note])) });
}

// The snapshot lets the daemon keep a note for a song it has not seen
export async function saveNote(track: Track, body: string): Promise<void> {
  const note = await coreRequest<TrackNote>("PUT", `/v1/tracks/${enc(track.id)}/note`, { body, track: toSnapshot(track) });
  useNotes.setState((state) => ({ byTrack: { ...state.byTrack, [note.trackId]: note } }));
}

export async function clearNote(trackId: string): Promise<void> {
  await coreRequest<void>("DELETE", `/v1/tracks/${enc(trackId)}/note`);
  useNotes.setState((state) => {
    const { [trackId]: _gone, ...rest } = state.byTrack;
    return { byTrack: rest };
  });
}
