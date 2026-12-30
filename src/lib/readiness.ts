import type { Daily, HrvDay, Sleep } from "./types";

export function readiness(sleeps: Sleep[], hrv: HrvDay[], dailies: Daily[]) {
  const s = sleeps.at(-1);
  const h = hrv.at(-1);
  const d = dailies.at(-1);
  const sleepPart = s?.score ?? (s?.duration_sec ? Math.min(100, (s.duration_sec / (8 * 3600)) * 100) : 70);
  const hrvPart = h?.last_night_avg ? Math.min(100, (h.last_night_avg / 70) * 100) : 70;
  const bbPart = d?.body_battery_high ?? 70;
  const stressPenalty = d?.avg_stress ? Math.min(20, d.avg_stress / 4) : 0;
  return Math.round(
    Math.max(0, Math.min(100, sleepPart * 0.4 + hrvPart * 0.3 + bbPart * 0.3 - stressPenalty)),
  );
}
