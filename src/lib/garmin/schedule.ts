export const GARMIN_AUTO_SYNC_MINUTES = 10;
export const GARMIN_AUTO_SYNC_MS = GARMIN_AUTO_SYNC_MINUTES * 60 * 1000;
export const GARMIN_AUTO_SYNC_HU = `${GARMIN_AUTO_SYNC_MINUTES} percenként`;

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
