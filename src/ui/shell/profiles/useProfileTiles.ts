import { useMemo } from "react";
import { useLikedTracks } from "../../ports/library";
import { useProfilesStore, type ProfileEntry } from "../../ports/profiles";

const TILES = 4;

export interface ActiveProfile {
  entry: ProfileEntry;
  tiles: string[];
}

export function useActiveTiles(): string[] {
  const { data } = useLikedTracks();
  return useMemo(
    () =>
      data.tracks
        .map((track) => track.coverUrl)
        .filter((url): url is string => Boolean(url))
        .slice(0, TILES),
    [data.tracks],
  );
}

export function useActiveProfile(): ActiveProfile {
  const profiles = useProfilesStore((state) => state.profiles);
  const live = useActiveTiles();
  const entry = profiles.list.find((item) => item.id === profiles.active) ?? profiles.list[0];
  return { entry, tiles: live.length > 0 ? live : entry.tiles };
}
