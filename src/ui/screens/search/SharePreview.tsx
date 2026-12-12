import { useEffect, useState, type JSX } from "react";
import { Menu } from "../../components/Menu";
import { Row } from "../../components/Row";
import { TextField } from "../../components/TextField";
import { Icon } from "../../icons/Icon";
import { Sheet } from "../../components/Sheet";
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
import styles from "./SharePreview.module.css";

export interface SharePreviewProps {
  share: Share;
  ports: ImportPorts;
  playlists: { id: string; title: string }[];
  onClose(): void;
  onImported(summary: ImportSummary, unreadable: number): void;
}

export function SharePreview({ share, ports, playlists, onClose, onImported }: SharePreviewProps): JSX.Element {
  const { t } = useTranslation();
  const [looked, setLooked] = useState<Map<number, CatalogTrack>>(new Map());
  const untitled = t("ui.links.preview.untitled");
  const title = displayText(share.title) || untitled;
  const [target, setTarget] = useState<ImportTarget>({ kind: "new" });
  const [name, setName] = useState(title);
  const [pickerAnchor, setPickerAnchor] = useState<HTMLElement | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const first = share.tracks.slice(0, PREVIEW_ROWS).map((_, index) => index);
    lookupNames(share, first, ports, controller.signal).then(setLooked, () => undefined);
    return () => controller.abort();
  }, [share, ports]);

  const chosenPlaylist = target.kind === "playlist" ? playlists.find((playlist) => playlist.id === target.id) : undefined;

  const start = () => {
    setBusy(true);
    setFailed(false);
    importShare({ ...share, title: target.kind === "new" ? name.trim() || title : share.title }, target, untitled, ports, new AbortController().signal)
      .then(({ summary, unreadable }) => {
        if (summary) onImported(summary, unreadable);
        else setFailed(true);
      })
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={title}
      actions={[
        { label: t("common.cancel"), onClick: onClose },
        { label: t("ui.links.preview.import"), onClick: start, primary: true, disabled: busy || (target.kind === "playlist" && !chosenPlaylist) },
      ]}
    >
      <div className={styles.body}>
        <p className={styles.caption}>{t("ui.links.preview.count", { count: share.tracks.length })}</p>
        <div className={`${styles.rows} n-scroll`}>
          {previewRows(share, looked).map((row) => (
            <Row
              key={row.index}
              variant="compact"
              leading={row.index + 1}
              title={row.missing ? t("ui.links.preview.missing") : displayText(row.title)}
              subtitle={displayText(row.artist)}
              data-missing={row.missing ? "" : undefined}
            />
          ))}
        </div>
        {share.tracks.length > PREVIEW_ROWS ? <p className={styles.more}>{t("ui.links.preview.more", { count: share.tracks.length - PREVIEW_ROWS })}</p> : null}
        <p className={styles.label}>{t("ui.links.preview.target")}</p>
        <div className={styles.targets} role="radiogroup" aria-label={t("ui.links.preview.target")}>
          <div className={styles.option} data-checked={target.kind === "new" ? "" : undefined}>
            <button type="button" role="radio" aria-checked={target.kind === "new"} className={styles.choice} onClick={() => setTarget({ kind: "new" })}>
              <Icon name="add" size={20} />
              <span>{t("ui.links.preview.target_new")}</span>
            </button>
            {target.kind === "new" ? (
              <TextField label={t("ui.links.preview.name_label")} value={name} onChange={setName} maxLength={80} size="m" onSubmit={start} />
            ) : null}
          </div>
          <div className={styles.option} data-checked={target.kind === "liked" ? "" : undefined}>
            <button type="button" role="radio" aria-checked={target.kind === "liked"} className={styles.choice} onClick={() => setTarget({ kind: "liked" })}>
              <Icon name="liked" size={20} />
              <span>{t("ui.links.preview.target_liked")}</span>
            </button>
          </div>
          {playlists.length > 0 ? (
            <div className={styles.option} data-checked={target.kind === "playlist" ? "" : undefined}>
              <button
                type="button"
                role="radio"
                aria-checked={target.kind === "playlist"}
                aria-haspopup="menu"
                className={styles.choice}
                onClick={(event) => {
                  setPickerAnchor(event.currentTarget);
                  setPickerOpen(true);
                }}
              >
                <Icon name="playlist" size={20} />
                <span>{chosenPlaylist ? displayText(chosenPlaylist.title) : t("ui.links.preview.existing")}</span>
                <Icon name="chevron-down" size={16} />
              </button>
            </div>
          ) : null}
        </div>
        <p className={styles.note}>{t("ui.links.preview.background")}</p>
        {failed ? (
          <p className={styles.line} role="alert">
            {t("ui.links.preview.failed")}
          </p>
        ) : null}
      </div>
      <Menu
        open={pickerOpen}
        anchor={pickerAnchor}
        onClose={() => setPickerOpen(false)}
        items={playlists.map((playlist) => ({
          label: displayText(playlist.title),
          onSelect: () => setTarget({ kind: "playlist", id: playlist.id }),
        }))}
      />
    </Sheet>
  );
}
