import { fromSnapshot } from "@/engine/snapshot";
import type { Track } from "@/engine/types";

export interface LocalRootView {
  id: number;
  path: string;
  status: "ok" | "missing";
  files: number;
  lastScanAt: number | null;
}

export interface LocalScanView {
  scanning: boolean;
  rootId: number | null;
  startedAt: number | null;
  found: number;
  unchanged: number;
  total: number;
  read: number;
  added: number;
  updated: number;
  removed: number;
  unreadable: number;
  skipped: Record<string, number>;
  skippedLinks: number;
  unreadableDirs: number;
  truncated: boolean;
  watching: number;
  polling: boolean;
  lastScanAt: number | null;
}

export interface LocalTrackView {
  track: Track;
  codec: string;
  bitrateKbps: number | null;
  sampleRate: number | null;
  bitDepth: number | null;
  lossless: boolean;
  unsupported: string | null;
  hasLyrics: boolean;
  tags: LocalTags;
}

export interface LocalTags {
  albumArtist: string | null;
  trackNo: number | null;
  discNo: number | null;
  year: number | null;
}

export interface DownloadView {
  id: string;
  label: string;
  dir: string;
  format: string;
  status: "running" | "done" | "cancelled" | string;
  total: number;
  done: number;
  failed: number;
  waiting: number;
  createdAt: number;
}

interface RawItem extends Omit<LocalTrackView, "track" | "unsupported" | "tags"> {
  track: unknown;
  unsupported?: string;
}

const PAGE = 500;

function tagsOf(snapshot: unknown): LocalTags {
  const local = (snapshot as { local?: Partial<LocalTags> } | null)?.local ?? {};
  return { albumArtist: local.albumArtist ?? null, trackNo: local.trackNo ?? null, discNo: local.discNo ?? null, year: local.year ?? null };
}

export function createLocalClient(base: string, doFetch: typeof fetch = (input, init) => fetch(input, init)) {
  const get = async <T>(path: string, signal?: AbortSignal): Promise<T> => {
    const response = await doFetch(`${base}${path}`, { signal });
    if (!response.ok) throw new Error(`nuvo-core ${response.status}`);
    return (await response.json()) as T;
  };
  const send = async (method: string, path: string) => {
    await doFetch(`${base}${path}`, { method });
  };
  const tracks = async ({ q, cursor, limit = 100, signal }: { q?: string; cursor?: string; limit?: number; signal?: AbortSignal }) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    params.set("limit", String(limit));
    if (cursor) params.set("cursor", cursor);
    const page = await get<{ items: RawItem[]; nextCursor: string | null; total: number }>(`/v1/local/tracks?${params}`, signal);
    const items = page.items.flatMap((item) => {
      const track = fromSnapshot(item.track);
      return track ? [{ ...item, track, unsupported: item.unsupported ?? null, tags: tagsOf(item.track) }] : [];
    });
    return { items, nextCursor: page.nextCursor, total: page.total };
  };
  return {
    roots: (signal?: AbortSignal) => get<{ items: LocalRootView[] }>("/v1/local/roots", signal).then((r) => r.items),
    removeRoot: (id: number) => send("DELETE", `/v1/local/roots/${id}`),
    rescan: () => send("POST", "/v1/local/rescan"),
    status: () => get<LocalScanView>("/v1/local/status"),
    tracks,
    async allTracks(q?: string, signal?: AbortSignal): Promise<LocalTrackView[]> {
      const all: LocalTrackView[] = [];
      let cursor: string | undefined;
      do {
        const page = await tracks({ q, cursor, limit: PAGE, signal });
        all.push(...page.items);
        cursor = page.nextCursor ?? undefined;
      } while (cursor);
      return all;
    },
    downloads: () => get<{ items: DownloadView[] }>("/v1/downloads").then((r) => r.items),
    cancelDownload: (id: string) => send("DELETE", `/v1/downloads/${encodeURIComponent(id)}`),
  };
}

export type LocalClient = ReturnType<typeof createLocalClient>;

const ETA_AFTER_MS = 5_000;

export function scanLine(
  status: LocalScanView | null,
  roots: readonly LocalRootView[],
  now = Date.now(),
): { key: string; vars?: Record<string, string | number> } | null {
  if (status?.scanning && status.startedAt === null) return { key: "ui.local.scan_finding" };
  if (status?.scanning) {
    const vars = { read: status.read, total: status.total };
    const elapsed = now - (status.startedAt ?? now);
    if (elapsed < ETA_AFTER_MS || status.read === 0) return { key: "ui.local.scan_reading", vars };
    const left = (elapsed / status.read) * (status.total - status.read);
    return { key: "ui.local.scan_reading_eta", vars: { ...vars, minutes: Math.max(1, Math.ceil(left / 60_000)) } };
  }
  const missing = roots.filter((root) => root.status === "missing");
  if (missing.length === 1) return { key: "ui.local.scan_missing", vars: { path: missing[0].path } };
  if (missing.length > 1) return { key: "ui.local.scan_missing_many", vars: { count: missing.length } };
  if (roots.length === 0 || !status) return null;
  if (status.truncated) return { key: "ui.local.scan_truncated" };
  if (status.polling) return { key: "ui.local.scan_polling" };
  return { key: "ui.local.scan_watching", vars: { count: status.watching } };
}

export interface SkippedSummary {
  count: number;
  kinds: { ext: string; count: number }[];
  links: number;
  dirs: number;
}

export function skippedSummary(status: Pick<LocalScanView, "skipped" | "skippedLinks" | "unreadableDirs">, shown = 3): SkippedSummary | null {
  const all = Object.entries(status.skipped).map(([ext, count]) => ({ ext, count }));
  const count = all.reduce((sum, kind) => sum + kind.count, 0);
  if (count === 0 && status.skippedLinks === 0 && status.unreadableDirs === 0) return null;
  const kinds = all.sort((a, b) => b.count - a.count || a.ext.localeCompare(b.ext)).slice(0, shown);
  return { count, kinds, links: status.skippedLinks, dirs: status.unreadableDirs };
}

export function downloadProgress(jobs: readonly DownloadView[]): { done: number; total: number } | null {
  const running = jobs.filter((job) => job.status === "running");
  if (running.length === 0) return null;
  return { done: running.reduce((sum, job) => sum + job.done + job.failed, 0), total: running.reduce((sum, job) => sum + job.total, 0) };
}
