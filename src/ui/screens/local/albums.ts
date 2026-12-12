import type { LocalTrackView } from "../../ports/localFiles";

export interface LocalAlbum {
  key: string;
  title: string;
  artist: string;
  various: boolean;
  year: number | null;
  coverUrl: string;
  views: LocalTrackView[];
  durationMs: number;
}

const fold = (text: string) => text.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();
const ownerOf = (view: LocalTrackView) => view.tags.albumArtist ?? view.track.artistList?.[0]?.name ?? view.track.artists;
const position = (view: LocalTrackView) => [view.tags.discNo ?? 1, view.tags.trackNo ?? Number.MAX_SAFE_INTEGER] as const;

function byPosition(a: LocalTrackView, b: LocalTrackView): number {
  const [discA, trackA] = position(a);
  const [discB, trackB] = position(b);
  return discA - discB || trackA - trackB || a.track.title.localeCompare(b.track.title);
}

// Files agree on an album by its title; two owners under one title are two albums only when both are tagged
export function groupAlbums(views: readonly LocalTrackView[]): { albums: LocalAlbum[]; singles: LocalTrackView[] } {
  const byTitle = new Map<string, LocalTrackView[]>();
  const singles: LocalTrackView[] = [];
  for (const view of views) {
    const title = view.track.album?.title;
    if (!title) {
      singles.push(view);
      continue;
    }
    const key = fold(title);
    byTitle.set(key, [...(byTitle.get(key) ?? []), view]);
  }
  const albums: LocalAlbum[] = [];
  for (const [titleKey, group] of byTitle) {
    const allTagged = group.every((view) => view.tags.albumArtist);
    const owners = new Set(group.map((view) => fold(ownerOf(view))));
    const parts = allTagged && owners.size > 1 ? [...owners].map((owner) => group.filter((view) => fold(ownerOf(view)) === owner)) : [group];
    for (const part of parts) {
      const sorted = [...part].sort(byPosition);
      const various = !allTagged && owners.size > 1;
      const first = sorted[0];
      albums.push({
        key: `${titleKey}\u0000${various ? "" : fold(ownerOf(first))}`,
        title: first.track.album!.title,
        artist: various ? "" : ownerOf(first),
        various,
        year: sorted.map((view) => view.tags.year).find((year): year is number => year !== null) ?? null,
        coverUrl: sorted.find((view) => view.track.coverUrl)?.track.coverUrl ?? "",
        views: sorted,
        durationMs: sorted.reduce((sum, view) => sum + view.track.durationMs, 0),
      });
    }
  }
  albums.sort((a, b) => a.artist.localeCompare(b.artist) || (a.year ?? 0) - (b.year ?? 0) || a.title.localeCompare(b.title));
  return { albums, singles };
}
