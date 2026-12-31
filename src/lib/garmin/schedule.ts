import { huRelative } from "../format";

export const GARMIN_AUTO_SYNC_MINUTES = 10;
export const GARMIN_AUTO_SYNC_MS = GARMIN_AUTO_SYNC_MINUTES * 60 * 1000;
export const GARMIN_AUTO_SYNC_HU = `${GARMIN_AUTO_SYNC_MINUTES} percenként`;
export const GARMIN_STALL_MS = Math.round(GARMIN_AUTO_SYNC_MS * 2.5);

export type SyncHealth =
  | { kind: "fail"; title: string; body: string }
  | { kind: "stall"; title: string; body: string }
  | { kind: "warn"; title: string; body: string };

export function syncHealth(
  lastSyncAt: string | null,
  lastError: string | null,
  now = Date.now(),
): SyncHealth | null {
  const t = lastSyncAt ? new Date(lastSyncAt).getTime() : NaN;
  const stale = !lastSyncAt || Number.isNaN(t) || now - t > GARMIN_STALL_MS;
  if (stale && lastError) {
    return { kind: "fail", title: "Garmin szinkron hiba", body: lastError };
  }
  if (stale) {
    return {
      kind: "stall",
      title: "A Garmin szinkron elakadt",
      body:
        lastSyncAt && !Number.isNaN(t)
          ? `Utolsó sikeres szinkron: ${huRelative(lastSyncAt)}. A várt 10 perces frissítés nem érkezett meg.`
          : "Még nem volt sikeres Garmin szinkron.",
    };
  }
  if (lastError) {
    return { kind: "warn", title: "Garmin figyelmeztetés", body: lastError };
  }
  return null;
}

const ATTEMPT_KEY = "irondash-autosync-at";

export function autoSyncWaitMs(lastSyncAt: string | null, now = Date.now()) {
  let fromSync = Number.POSITIVE_INFINITY;
  if (lastSyncAt) {
    const t = new Date(lastSyncAt).getTime();
    if (!Number.isNaN(t)) fromSync = now - t;
  }
  let fromAttempt = Number.POSITIVE_INFINITY;
  if (typeof sessionStorage !== "undefined") {
    const at = Number(sessionStorage.getItem(ATTEMPT_KEY) || 0);
    if (at > 0) fromAttempt = now - at;
  }
  const elapsed = Math.min(fromSync, fromAttempt);
  if (!Number.isFinite(elapsed)) return 0;
  return Math.max(0, GARMIN_AUTO_SYNC_MS - elapsed);
}

export function markAutoSyncAttempt(now = Date.now()) {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.setItem(ATTEMPT_KEY, String(now));
}
