import { useEffect, useId, useMemo, useState, type JSX } from "react";
import { Button } from "../../components/Button";
import { TextField } from "../../components/TextField";
import { useTranslation } from "../../ports/i18n";
import {
  PREVIEW_ROWS,
  displayText,
  importShare,
  lookupNames,
  previewRows,
  type CatalogTrack,
  type ImportPorts,
  type ImportSummary,
  type ImportTarget,
  type Share,
} from "../../ports/links";
import { GlassSheet } from "../../sheets/GlassSheet";
import glass from "../../sheets/GlassSheet.module.css";
import { ImportPreview, type SongSearch } from "../imports/ImportPreview";
import { PlaylistSelect, TargetSegments, type TargetKind } from "../imports/TargetChoice";
import styles from "./SharePreview.module.css";

export interface SharePreviewProps {
  share: Share;
  ports: ImportPorts;
  playlists: { id: string; title: string }[];
  searchSongs?: SongSearch;
  onClose(): void;
  onImported(summary: ImportSummary, unreadable: number): void;
}

export function SharePreview({ share, ports, playlists, searchSongs, onClose, onImported }: SharePreviewProps): JSX.Element {
  const { t } = useTranslation();
  const [looked, setLooked] = useState<Map<number, CatalogTrack>>(new Map());
  const untitled = t("ui.links.preview.untitled");
  const title = displayText(share.title) || untitled;
  const [chosen, setChosen] = useState<TargetKind>("new");
  const [name, setName] = useState(title);
  const [pickedPlaylist, setPickedPlaylist] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const headingId = useId();

  useEffect(() => {
    const controller = new AbortController();
    const first = share.tracks.slice(0, PREVIEW_ROWS).map((_, index) => index);
    lookupNames(share, first, ports, controller.signal).then(setLooked, () => undefined);
    return () => controller.abort();
  }, [share, ports]);

  const rows = useMemo(
    () =>
      previewRows(share, looked).map((row) => ({
        title: row.missing ? t("ui.links.preview.missing") : displayText(row.title),
        artists: row.artist ? [displayText(row.artist)] : [],
        durationMs: row.durationMs,
        ...(looked.get(row.index) ? { track: looked.get(row.index) } : {}),
      })),
    [share, looked, t],
  );

  const kinds: readonly TargetKind[] = playlists.length ? ["new", "liked", "playlist"] : ["new", "liked"];
  const playlistId = playlists.some((playlist) => playlist.id === pickedPlaylist) ? pickedPlaylist : (playlists[0]?.id ?? "");
  const target: ImportTarget = chosen === "liked" ? { kind: "liked" } : chosen === "playlist" ? { kind: "playlist", id: playlistId } : { kind: "new" };

  const start = () => {
    setBusy(true);
    setFailed(false);
    importShare({ ...share, title: chosen === "new" ? name.trim() || title : share.title }, target, untitled, ports, new AbortController().signal)
      .then(({ summary, unreadable }) => {
        if (summary) onImported(summary, unreadable);
        else setFailed(true);
      })
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  };

  return (
    <GlassSheet open onClose={onClose} labelledBy={headingId} width={440}>
      <ImportPreview rows={rows} total={share.tracks.length} sourceText={t("ui.links.service.nuvo")} label={title} headingId={headingId} search={searchSongs} />
      <TargetSegments kinds={kinds} chosen={chosen} onChoose={setChosen} />
      {chosen === "new" ? (
        <TextField label={t("ui.links.preview.name_label")} value={name} onChange={setName} maxLength={80} size="m" onSubmit={start} />
      ) : null}
      {chosen === "playlist" ? <PlaylistSelect playlists={playlists} value={playlistId} onChange={setPickedPlaylist} /> : null}
      <p className={glass.caption}>{t("ui.links.preview.background")}</p>
      {failed ? (
        <p className={styles.line} role="alert">
          {t("ui.links.preview.failed")}
        </p>
      ) : null}
      <div className={glass.footer}>
        <Button variant="secondary" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button variant="primary" disabled={busy || (chosen === "playlist" && !playlistId)} onClick={start}>
          {t("ui.links.preview.import")}
        </Button>
      </div>
    </GlassSheet>
  );
}
