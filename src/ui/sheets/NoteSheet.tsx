import { useId, useState, type CSSProperties, type JSX, type KeyboardEvent } from "react";
import { create } from "zustand";
import { Cover } from "../components/Cover";
import { ModalPanel } from "../components/ModalPanel";
import { useToastStore } from "../feedback/toastStore";
import { Icon } from "../icons/Icon";
import { useCoverLight, useCoverSrc } from "../ports/covers";
import { useTranslation } from "../ports/i18n";
import { clearNote, MAX_NOTE_CHARS, saveNote, useNotes } from "../ports/library";
import type { Track } from "../ports/player";
import styles from "./NoteSheet.module.css";

export const useNoteSheet = create<{ track: Track | null; open(track: Track): void; close(): void }>((set) => ({
  track: null,
  open: (track) => set({ track }),
  close: () => set({ track: null }),
}));

// The cover is the room: blurred behind the note, with the cover itself lying on it, tilted like a record sleeve
// The note keeps itself: Done, Escape, Ctrl+Enter and a click outside all save what is typed
function NoteEditor({ track, onClose }: { track: Track; onClose(): void }): JSX.Element {
  const { t } = useTranslation();
  const saved = useNotes((state) => state.byTrack[track.id]);
  const [text, setText] = useState(saved?.body ?? "");
  const [pending, setPending] = useState(false);
  const titleId = useId();
  const trimmed = text.trim();
  const light = useCoverLight(track.coverUrl ?? undefined);
  const blurred = useCoverSrc(track.coverUrl ?? undefined, 96);

  const run = async (action: () => Promise<void>) => {
    setPending(true);
    try {
      await action();
      onClose();
    } catch {
      useToastStore.getState().show({ message: t("ui.note.failed"), variant: "error" });
    } finally {
      setPending(false);
    }
  };
  const commit = () => {
    if (pending) return;
    if (trimmed === (saved?.body ?? "")) return onClose();
    void run(() => (trimmed ? saveNote(track, trimmed) : clearNote(track.id)));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      commit();
    }
  };

  const filled = `${(text.length / MAX_NOTE_CHARS) * 100}%`;
  return (
    <ModalPanel open onClose={commit} labelledBy={titleId} classes={styles}>
      <div className={styles.card} style={{ "--light": light.color2 } as CSSProperties}>
        {blurred ? <img className={styles.bleed} src={blurred} alt="" aria-hidden /> : null}
        <div className={styles.head}>
          <span className={styles.art}>
            <Cover src={track.coverUrl ?? ""} size={84} radius={12} />
          </span>
          <div className={styles.headText}>
            <h2 id={titleId} className={styles.title}>
              {track.title}
            </h2>
            <span className={styles.artist}>{track.artists}</span>
          </div>
        </div>
        <textarea
          autoFocus
          className={styles.field}
          rows={4}
          value={text}
          maxLength={MAX_NOTE_CHARS}
          placeholder={t("ui.note.placeholder")}
          aria-label={t("ui.note.title")}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className={styles.rail} role="presentation">
          <span style={{ width: filled }} />
        </div>
        <div className={styles.foot}>
          <span className={styles.hint}>{t("ui.note.lead")}</span>
          {saved ? (
            <button
              type="button"
              className={styles.remove}
              aria-label={t("ui.note.remove")}
              disabled={pending}
              onClick={() => void run(() => clearNote(track.id))}
            >
              <Icon name="trash" size={18} />
            </button>
          ) : null}
          <button type="button" className={styles.done} disabled={pending} onClick={commit}>
            {t("ui.note.done")}
          </button>
        </div>
      </div>
    </ModalPanel>
  );
}

export function NoteSheetHost(): JSX.Element | null {
  const track = useNoteSheet((state) => state.track);
  const close = useNoteSheet((state) => state.close);
  return track ? <NoteEditor key={track.id} track={track} onClose={close} /> : null;
}
