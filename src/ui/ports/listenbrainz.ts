import { coreRequest } from "@/data/core/request";
import { CoreError } from "@/imports/core";

export interface ListenBrainzStatus {
  connected: boolean;
  user: string | null;
  enabled: boolean;
  queued: number;
  lastError: string | null;
}

export const readListenBrainz = (): Promise<ListenBrainzStatus> => coreRequest("GET", "/v1/listenbrainz/status");

/** The core asks ListenBrainz whether the token is real before it keeps it. A new token drops the old queue. */
export const connectListenBrainz = (token: string): Promise<ListenBrainzStatus> => coreRequest("PATCH", "/v1/listenbrainz/settings", { token });

export const setListenBrainzEnabled = (enabled: boolean): Promise<ListenBrainzStatus> => coreRequest("PATCH", "/v1/listenbrainz/settings", { enabled });

export const disconnectListenBrainz = (): Promise<ListenBrainzStatus> => coreRequest("DELETE", "/v1/listenbrainz/token");

export function listenBrainzErrorKey(error: unknown): string {
  if (error instanceof CoreError && error.status === 400) return "settings.listenbrainz.refused";
  return "settings.listenbrainz.unreachable";
}
