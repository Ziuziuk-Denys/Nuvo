import { useId, useState, type JSX } from "react";
import { create } from "zustand";
import { Button } from "../components/Button";
import { Cover } from "../components/Cover";
import { useToastStore } from "../feedback/toastStore";
import { Icon } from "../icons/Icon";
import { useTranslation } from "../ports/i18n";
import { clearNote, MAX_NOTE_CHARS, saveNote, useNotes } from "../ports/library";
import type { Track } from "../ports/player";
import { GlassSheet } from "./GlassSheet";
import glass from "./GlassSheet.module.css";
import styles from "./NoteSheet.module.css";

const COUNT_MARGIN = 200;

export const useNoteSheet = create<{ track: Track | null; open(track: Track): void; close(): void }>((set) => ({
  track: null,
  open: (track) => set({ track }),
  close: () => set({ track: null }),
}));

function NoteEditor({ track, onClose }: { track: Track; onClose(): void }): JSX.Element {
  const { t } = useTranslation();
  const saved = useNotes((state) => state.byTrack[track.id]);
  const [text, setText] = useState(saved?.body ?? "");
  const [pending, setPending] = useState(false);
  const titleId = useId();
  const trimmed = text.trim();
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
  const unchanged = trimmed === (saved?.body ?? "");
  return (
    <GlassSheet open onClose={onClose} labelledBy={titleId} width={440}>
      <div className={styles.head}>
        <Cover src={track.coverUrl ?? ""} size={48} radius={11} />
        <div className={styles.headText}>
          <h2 id={titleId} className={styles.eyebrow}>
            {t("ui.note.title")}
          </h2>
          <p className={styles.songTitle}>{track.title}</p>
          <p className={styles.songMeta}>{track.artists}</p>
        </div>
      </div>
      <textarea
        autoFocus
        className={styles.field}
        rows={5}
        value={text}
        maxLength={MAX_NOTE_CHARS}
        placeholder={t("ui.note.placeholder")}
        aria-label={t("ui.note.title")}
        onChange={(event) => setText(event.target.value)}
      />
      {text.length >= MAX_NOTE_CHARS - COUNT_MARGIN ? (
        <p className={styles.count}>
          {text.length}/{MAX_NOTE_CHARS}
        </p>
      ) : null}
      <p className={glass.caption}>{t("ui.note.lead")}</p>
      <div className={glass.footer}>
        {saved ? (
          <button type="button" className={`${glass.quiet} ${glass.start}`} disabled={pending} onClick={() => void run(() => clearNote(track.id))}>
            <Icon name="trash" size={16} />
            {t("ui.note.remove")}
          </button>
        ) : null}
        <Button onClick={onClose}>{t("common.cancel")}</Button>
        <Button variant="primary" disabled={pending || unchanged} onClick={() => void run(() => (trimmed ? saveNote(track, trimmed) : clearNote(track.id)))}>
          {t("ui.note.save")}
        </Button>
      </div>
    </GlassSheet>
  );
}

export function NoteSheetHost(): JSX.Element | null {
  const track = useNoteSheet((state) => state.track);
  const close = useNoteSheet((state) => state.close);
  return track ? <NoteEditor key={track.id} track={track} onClose={close} /> : null;
}
