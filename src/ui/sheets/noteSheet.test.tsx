// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NoteSheetHost, useNoteSheet } from "./NoteSheet";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => ({ save: vi.fn(async () => undefined), clear: vi.fn(async () => undefined), notes: {} as Record<string, unknown> }));
vi.mock("../ports/i18n", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../ports/escape", () => ({ isEscapeGuarded: () => false }));
vi.mock("../ports/covers", () => ({
  useCoverLight: () => ({ color1: "rgb(0, 0, 0)", color2: "rgb(200, 100, 50)" }),
  useCoverSrc: () => undefined,
  coverSrc: () => "",
}));
vi.mock("../ports/library", () => ({
  MAX_NOTE_CHARS: 2000,
  saveNote: mocks.save,
  clearNote: mocks.clear,
  useNotes: (select: (state: { byTrack: Record<string, unknown> }) => unknown) => select({ byTrack: mocks.notes }),
}));

const song = { id: "t1", title: "Song", artists: "Band", coverUrl: "", durationMs: 200_000 };
let root: Root;

beforeEach(() => {
  root = createRoot(document.body.appendChild(document.createElement("div")));
  act(() => root.render(<NoteSheetHost />));
});
afterEach(() => {
  act(() => useNoteSheet.getState().close());
  act(() => root.unmount());
  document.body.innerHTML = "";
  mocks.notes = {};
  vi.clearAllMocks();
});

const press = (label: string) => act(async () => [...document.querySelectorAll("button")].find((b) => b.textContent === label)!.click());
const field = () => document.querySelector<HTMLTextAreaElement>("textarea")!;
const type = (value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(field(), value);
    field().dispatchEvent(new Event("input", { bubbles: true }));
  });

describe("NoteSheet", () => {
  it("saves the trimmed text on Done", async () => {
    act(() => useNoteSheet.getState().open(song));
    type("  heard it on a train ");
    await press("ui.note.done");
    expect(mocks.save).toHaveBeenCalledWith(song, "heard it on a train");
    expect(useNoteSheet.getState().track).toBeNull();
  });

  it("closes without saving when nothing changed", async () => {
    mocks.notes = { t1: { trackId: "t1", body: "first" } };
    act(() => useNoteSheet.getState().open(song));
    expect(field().value).toBe("first");
    await press("ui.note.done");
    expect(mocks.save).not.toHaveBeenCalled();
    expect(mocks.clear).not.toHaveBeenCalled();
    expect(useNoteSheet.getState().track).toBeNull();
  });

  it("clears the note when the text is emptied", async () => {
    mocks.notes = { t1: { trackId: "t1", body: "first" } };
    act(() => useNoteSheet.getState().open(song));
    type("   ");
    await press("ui.note.done");
    expect(mocks.clear).toHaveBeenCalledWith("t1");
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("deletes a saved note from the bin button", async () => {
    mocks.notes = { t1: { trackId: "t1", body: "first" } };
    act(() => useNoteSheet.getState().open(song));
    await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="ui.note.remove"]')!.click());
    expect(mocks.clear).toHaveBeenCalledWith("t1");
  });
});
