import type { JSX, KeyboardEvent, ReactNode } from "react";
import { Cover } from "../../components/Cover";
import { Explicit } from "../../components/Explicit";
import { Icon } from "../../icons/Icon";
import { useTranslation, type TFunction } from "../../ports/i18n";
import { useNotes } from "../../ports/library";
import { isSoundCloudId, usePlayerStore } from "../../ports/player";
import type { SearchResult } from "../../ports/search";
import { formatDuration } from "../entity/entityModel";
import { MediaRow } from "../MediaRow";
import { useUnavailable } from "../entity/EntityTracks";
import { DislikeButton } from "../../recs/DislikeButton";
import { useTrackMenu } from "../entity/useTrackMenu";
import { subtitleOf, type GroupKey, type SearchFilter, type SearchGroups as Groups } from "./searchModel";
import { ArtistLinks } from "../../shell/ArtistLinks";
import look from "../look.module.css";
import styles from "./Search.module.css";

const OTHER_GROUPS: GroupKey[] = ["artists", "albums", "playlists"];

export interface SearchGroupsProps {
  groups: Groups;
  filter: SearchFilter;
  hasMore: (key: GroupKey) => boolean;
  onShowAll: (key: GroupKey) => void;
  onActivate: (result: SearchResult) => void;
}

function songBadge(result: SearchResult, t: TFunction): ReactNode {
  const track = result.track;
  if (!track) return undefined;
  const fromSoundCloud = isSoundCloudId(track.id);
  if (!track.explicit && !result.preview && !fromSoundCloud) return undefined;
  return (
    <>
      {track.explicit ? <Explicit label={t("ui.entity.explicit")} /> : null}
      {result.preview ? (
        <span className={styles.preview} title={t("ui.search.preview_hint")}>
          {t("ui.search.preview")}
        </span>
      ) : null}
      {fromSoundCloud ? (
        <span role="img" className={styles.source} aria-label={t("ui.search.from_soundcloud")} title={t("ui.search.from_soundcloud")}>
          <Icon name="soundcloud" size={16} />
        </span>
      ) : null}
    </>
  );
}

function SongRows({ songs, onActivate }: { songs: SearchResult[]; onActivate: (result: SearchResult) => void }) {
  const { t } = useTranslation();
  const currentId = usePlayerStore((state) => state.currentTrack?.id ?? null);
  const tracks = songs.map((song) => song.track!);
  const unavailable = useUnavailable(tracks);
  const menu = useTrackMenu();
  const notes = useNotes((state) => state.byTrack);

  return (
    <>
      <div className={styles.rows}>
        {songs.map((song) => {
          const track = song.track!;
          const selected = menu.isOpenFor(track);
          return (
            <MediaRow
              key={song.id}
              data-selected={selected ? "" : undefined}
              leading={<Cover src={song.cover} size={48} radius={8} fetchPriority="low" />}
              title={song.title}
              badge={songBadge(song, t)}
              subtitle={<ArtistLinks track={track} />}
              note={notes[track.id]?.body}
              meta={formatDuration(track.durationMs)}
              extra={<DislikeButton track={track} />}
              active={track.id === currentId}
              unavailableReason={unavailable(track) ?? undefined}
              onActivate={() => onActivate(song)}
              onContextMenu={menu.onContextMenu(track)}
              menuLabel={t("ui.entity.more")}
              onMenu={(anchor) => menu.open(track, anchor)}
            />
          );
        })}
      </div>
      {menu.element}
    </>
  );
}

function EntityCover({ result }: { result: SearchResult }) {
  return <Cover src={result.cover} size={48} radius={8} shape={result.kind === "artist" ? "circle" : "square"} fetchPriority="low" />;
}

// albums, artists and playlists spread into columns like Home's songs; songs keep one column for their times
function EntityRows({ results, onActivate, single = false }: { results: SearchResult[]; onActivate: (result: SearchResult) => void; single?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={single ? styles.rows : styles.columns}>
      {results.map((result) => (
        <MediaRow
          key={`${result.kind}:${result.id}`}
          leading={<EntityCover result={result} />}
          title={result.title}
          subtitle={single ? subtitleOf(result, t) : result.subtitle || undefined}
          onActivate={() => onActivate(result)}
        />
      ))}
    </div>
  );
}

export function TopCard({
  top,
  onActivate,
  onPlay,
}: {
  top: SearchResult;
  onActivate: (result: SearchResult) => void;
  onPlay: (result: SearchResult) => void;
}): JSX.Element {
  const { t } = useTranslation();
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    if (!event.repeat) onActivate(top);
  };
  return (
    <section className={styles.group} aria-label={t("ui.search.top")}>
      <div className={styles.topHeading}>
        <h2 className={styles.heading}>{t("ui.search.top")}</h2>
      </div>
      <div role="button" tabIndex={0} data-top="" className={styles.top} onClick={() => onActivate(top)} onKeyDown={onKeyDown}>
        <Cover src={top.cover} size={112} radius={10} shape={top.kind === "artist" ? "circle" : "square"} fetchPriority="high" />
        <span className={styles.topText}>
          <span className={styles.topLine}>
            <span className={styles.topTitle}>{top.title}</span>
            {songBadge(top, t)}
          </span>
          <span className={styles.topSubtitle}>{top.track ? <ArtistLinks track={top.track} /> : subtitleOf(top, t)}</span>
        </span>
        <span className={styles.topActions} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          <button type="button" className={`${look.pill} ${look.solid}`} onClick={() => onPlay(top)}>
            <Icon name="play" size={16} />
            {t("ui.entity.play")}
          </button>
          {top.track ? null : (
            <button type="button" className={`${look.pill} ${look.glass}`} onClick={() => onActivate(top)}>
              {t("ui.palette.open")}
            </button>
          )}
        </span>
        {top.track ? (
          <span className={styles.topEnd} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
            <DislikeButton track={top.track} />
          </span>
        ) : null}
      </div>
    </section>
  );
}

export function LeadList({ groups, filter, onActivate }: Pick<SearchGroupsProps, "groups" | "filter" | "onActivate">): JSX.Element {
  const { t } = useTranslation();
  const key = filter === "all" ? "songs" : filter;
  const results = groups[key];
  return (
    <section className={styles.group} aria-label={t(`ui.search.tab_${key}`)}>
      {key === "songs" ? <SongRows songs={results} onActivate={onActivate} /> : <EntityRows results={results} onActivate={onActivate} single />}
    </section>
  );
}

export function OtherGroups({ groups, hasMore, onShowAll, onActivate }: Omit<SearchGroupsProps, "filter">): JSX.Element {
  const { t } = useTranslation();
  return (
    <>
      {OTHER_GROUPS.filter((key) => groups[key].length > 0).map((key) => {
        const title = t(`ui.search.tab_${key}`);
        return (
          <section key={key} className={styles.group} aria-label={title}>
            <div className={styles.headingLine}>
              <h2 className={styles.heading}>{title}</h2>
              {hasMore(key) ? (
                <button type="button" className={styles.more} onClick={() => onShowAll(key)}>
                  {t("ui.search.show_all")}
                </button>
              ) : null}
            </div>
            <EntityRows results={groups[key]} onActivate={onActivate} />
          </section>
        );
      })}
    </>
  );
}
