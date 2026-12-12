import { useRef, type JSX } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Cover } from "../../components/Cover";
import type { TFunction } from "../../ports/i18n";
import { useScrollMargin } from "../../components/useScrollMargin";
import { Flip } from "../../flip";
import { useShellScroller } from "../../shell/scroller";
import { LikedTile } from "../home/LikedTile";
import { Icon } from "../../icons/Icon";
import discStyles from "./DiscArt.module.css";
import { LocalTile } from "./LocalTile";
import { MediaRow } from "../MediaRow";
import { entryKey, type LibraryEntry } from "./libraryModel";
import styles from "./Library.module.css";

/** A 64 px row and the 4 px between rows. */
const ROW_STEP = 68;

export interface EntryViewProps {
  entries: LibraryEntry[];
  selected: string | null;
  playing: string | null;
  onActivate: (entry: LibraryEntry) => void;
  onMenu: (entry: LibraryEntry, anchor: HTMLElement | null, at?: { x: number; y: number }) => void;
  t: TFunction;
}

export function entryMeta(entry: LibraryEntry, t: TFunction): string | undefined {
  if (entry.importing !== undefined) return t("ui.library.importing", { percent: entry.importing });
  if (entry.count === undefined) return undefined;
  return t(entry.kind === "liked" || entry.kind === "local" ? "common.songs" : "common.tracks", { count: entry.count });
}

export function EntryArt({ entry, size }: { entry: LibraryEntry; size?: number }): JSX.Element {
  if (entry.kind === "liked") return <LikedTile size={size} />;
  if (entry.kind === "local") return <LocalTile size={size} />;
  const cover = <Cover src={entry.cover ?? ""} size={size ?? 200} radius={8} shape={entry.kind === "artist" ? "circle" : "square"} />;
  if (!entry.localTracks) return cover;
  const small = size !== undefined && size < 64;
  return (
    <span className={`${discStyles.disc} ${small ? discStyles.small : ""}`} style={size ? { width: size, height: size } : undefined}>
      {cover}
      <span className={discStyles.badge} aria-hidden="true">
        <Icon name="album" size={14} />
      </span>
    </span>
  );
}

export function LibraryList({ entries, selected, playing, onActivate, onMenu, t }: EntryViewProps): JSX.Element {
  const scroller = useShellScroller();
  const listRef = useRef<HTMLDivElement>(null);
  const scrollMargin = useScrollMargin(listRef);
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ROW_STEP,
    overscan: 8,
    scrollMargin,
    // tests and the first frame have no measured scroller yet
    initialRect: { width: 1120, height: 800 },
  });

  return (
    <Flip token={entries} target={listRef} scroller={scroller}>
      <div ref={listRef} className={styles.list} style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((item) => {
          const entry = entries[item.index];
          const key = entryKey(entry);
          return (
            <div key={key} className={styles.slot} data-flip={key} style={{ transform: `translateY(${item.start - scrollMargin}px)` }}>
              <MediaRow
                className={styles.entry}
                data-selected={selected === key ? "" : undefined}
                leading={<EntryArt entry={entry} size={48} />}
                title={entry.title}
                subtitle={entry.subtitle}
                meta={entryMeta(entry, t)}
                active={playing === key}
                onActivate={() => onActivate(entry)}
                onContextMenu={(event) => {
                  event.preventDefault();
                  onMenu(entry, event.currentTarget, { x: event.clientX, y: event.clientY });
                }}
                menuLabel={t("ui.library.more")}
                onMenu={(anchor) => onMenu(entry, anchor)}
              />
            </div>
          );
        })}
      </div>
    </Flip>
  );
}
