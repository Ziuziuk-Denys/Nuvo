import type { CSSProperties, JSX } from "react";
import { useTranslation } from "../../ports/i18n";
import glass from "../../sheets/GlassSheet.module.css";
import styles from "./TargetChoice.module.css";

export type TargetKind = "new" | "liked" | "playlist";

const TARGET_LABEL = {
  new: "ui.imports.target_new",
  liked: "ui.imports.target_liked",
  playlist: "ui.imports.target_playlist",
} as const;

export function TargetSegments({
  kinds,
  chosen,
  onChoose,
}: {
  kinds: readonly TargetKind[];
  chosen: TargetKind;
  onChoose(kind: TargetKind): void;
}): JSX.Element {
  const { t } = useTranslation();
  return (
    <div
      className={`${styles.segments} ${glass.start}`}
      role="group"
      aria-label={t("ui.imports.target")}
      style={{ "--segments": kinds.length, "--index": kinds.indexOf(chosen) } as CSSProperties}
    >
      <span className={styles.thumb} aria-hidden="true" />
      {kinds.map((kind) => (
        <button key={kind} type="button" aria-pressed={chosen === kind} className={styles.segment} onClick={() => onChoose(kind)}>
          {t(TARGET_LABEL[kind])}
        </button>
      ))}
    </div>
  );
}

export function PlaylistSelect({
  playlists,
  value,
  onChange,
}: {
  playlists: ReadonlyArray<{ id: string; title: string }>;
  value: string;
  onChange(id: string): void;
}): JSX.Element {
  const { t } = useTranslation();
  return (
    <select className={styles.picker} aria-label={t("ui.imports.target_pick")} value={value} onChange={(event) => onChange(event.target.value)}>
      {playlists.map((playlist) => (
        <option key={playlist.id} value={playlist.id}>
          {playlist.title}
        </option>
      ))}
    </select>
  );
}
