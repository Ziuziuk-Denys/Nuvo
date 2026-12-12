import { useMemo, type CSSProperties, type JSX } from "react";
import { Cover } from "../../components/Cover";
import { Icon } from "../../icons/Icon";
import { useCoverLight } from "../../ports/covers";
import { useTranslation, type TFunction } from "../../ports/i18n";
import { toPlayerTrack } from "../../ports/localFiles";
import type { Track } from "../../ports/player";
import { EntityButtons } from "../entity/EntityHead";
import { EntityTracks, entityPlayback, type Unavailable } from "../entity/EntityTracks";
import type { LocalAlbum } from "./albums";
import styles from "./LocalAlbums.module.css";

const meta = (album: LocalAlbum, t: TFunction) =>
  [
    album.various ? t("ui.local.various") : album.artist,
    album.year,
    t("ui.local.songs", { count: album.views.length }),
    t("ui.local.minutes", { minutes: Math.max(1, Math.round(album.durationMs / 60_000)) }),
  ]
    .filter(Boolean)
    .join(" · ");

export function AlbumGrid({ albums, onOpen }: { albums: LocalAlbum[]; onOpen(key: string): void }): JSX.Element {
  const { t } = useTranslation();
  return (
    <ul className={styles.grid}>
      {albums.map((album) => (
        <li key={album.key}>
          <button type="button" className={styles.tile} onClick={() => onOpen(album.key)}>
            <span className={styles.sleeve}>
              <span className={styles.record} aria-hidden />
              <span className={styles.art}>{album.coverUrl ? <Cover src={album.coverUrl} size={200} radius={10} /> : <Icon name="album" size={26} />}</span>
            </span>
            <span className={styles.title}>{album.title}</span>
            <span className={styles.sub}>{[album.various ? t("ui.local.various") : album.artist, album.year].filter(Boolean).join(" · ")}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function AlbumPage({ album, unavailable, onBack }: { album: LocalAlbum; unavailable: Unavailable; onBack(): void }): JSX.Element {
  const { t } = useTranslation();
  const light = useCoverLight(album.coverUrl || undefined);
  const tracks = useMemo<Track[]>(() => album.views.map(toPlayerTrack), [album]);
  const shown = useMemo(() => tracks.map((track, index) => ({ track, index })), [tracks]);
  const playback = entityPlayback(tracks, unavailable, "local:library", "");
  return (
    <section className={styles.page} style={{ "--light": light.color2 } as CSSProperties}>
      <span className={styles.lamp} aria-hidden />
      <button type="button" className={styles.back} onClick={onBack}>
        <Icon name="back" size={16} />
        {t("ui.local.back_to_albums")}
      </button>
      <header className={styles.head}>
        <span className={`${styles.sleeve} ${styles.big}`}>
          <span className={styles.record} aria-hidden />
          <span className={styles.art}>{album.coverUrl ? <Cover src={album.coverUrl} size={320} radius={12} /> : <Icon name="album" size={26} />}</span>
        </span>
        <div className={styles.about}>
          <h2 className={styles.name}>{album.title}</h2>
          <p className={styles.line}>{meta(album, t)}</p>
          <EntityButtons playLabel={t("ui.entity.play")} onPlay={playback.playAll} onShuffle={playback.shuffle} />
        </div>
      </header>
      <EntityTracks shown={shown} tracks={tracks} unavailable={unavailable} onPlay={playback.play} numbered />
    </section>
  );
}
