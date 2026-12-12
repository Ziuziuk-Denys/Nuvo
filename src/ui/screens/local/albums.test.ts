import { describe, expect, it } from "vitest";
import type { LocalTrackView } from "../../ports/localFiles";
import { groupAlbums } from "./albums";

function view(title: string, album: string | undefined, artist: string, tags: Partial<LocalTrackView["tags"]> = {}): LocalTrackView {
  return {
    track: {
      id: `local:${title}`,
      title,
      artists: artist,
      artistList: [{ name: artist }],
      coverUrl: album ? "cover" : "",
      durationMs: 1000,
      ...(album ? { album: { id: "", title: album } } : {}),
    },
    codec: "mp3",
    bitrateKbps: null,
    sampleRate: null,
    bitDepth: null,
    lossless: false,
    unsupported: null,
    hasLyrics: false,
    tags: { albumArtist: null, trackNo: null, discNo: null, year: null, ...tags },
  };
}

describe("groupAlbums", () => {
  it("orders an album by disc and track number", () => {
    const { albums } = groupAlbums([
      view("Two", "Ram", "Daft Punk", { trackNo: 2 }),
      view("Disc two", "Ram", "Daft Punk", { discNo: 2, trackNo: 1 }),
      view("One", "Ram", "Daft Punk", { trackNo: 1 }),
    ]);
    expect(albums).toHaveLength(1);
    expect(albums[0].views.map((v) => v.track.title)).toEqual(["One", "Two", "Disc two"]);
  });

  it("keeps songs without an album apart", () => {
    const { albums, singles } = groupAlbums([view("Loose", undefined, "Someone"), view("A", "Ram", "Daft Punk")]);
    expect(albums).toHaveLength(1);
    expect(singles.map((v) => v.track.title)).toEqual(["Loose"]);
  });

  it("joins featured artists into one album when the album artist is tagged", () => {
    const { albums } = groupAlbums([view("A", "Ram", "Daft Punk", { albumArtist: "Daft Punk" }), view("B", "Ram", "Pharrell", { albumArtist: "Daft Punk" })]);
    expect(albums).toHaveLength(1);
    expect(albums[0].artist).toBe("Daft Punk");
  });

  it("makes one compilation of an untagged album with many artists", () => {
    const { albums } = groupAlbums([view("A", "Hits", "One"), view("B", "Hits", "Two"), view("C", "Hits", "Three")]);
    expect(albums).toHaveLength(1);
    expect(albums[0].various).toBe(true);
  });

  it("splits two tagged albums that share a title", () => {
    const { albums } = groupAlbums([
      view("A", "Greatest Hits", "Queen", { albumArtist: "Queen" }),
      view("B", "Greatest Hits", "ABBA", { albumArtist: "ABBA" }),
    ]);
    expect(albums.map((a) => a.artist)).toEqual(["ABBA", "Queen"]);
  });
});
