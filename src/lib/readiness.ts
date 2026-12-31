import { addDaysISO, todayISO } from "./format";
import type { Daily, HrvDay, LoadPoint, Sleep } from "./types";

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function mean(values: number[]) {
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function inLastDays<T extends { day: string }>(rows: T[], days: number) {
  const from = addDaysISO(todayISO(), -(days - 1));
  return rows.filter((r) => r.day >= from);
}

function sleepScore(s: Sleep) {
  if (s.score != null) return s.score;
  if (s.duration_sec) return Math.min(100, (s.duration_sec / (8 * 3600)) * 100);
  return null;
}

export function readiness(sleeps: Sleep[], hrv: HrvDay[], dailies: Daily[]) {
  const s = sleeps.at(-1);
  const h = hrv.at(-1);
  const d = dailies.at(-1);
  const sleepPart = s ? (sleepScore(s) ?? 70) : 70;
  const hrvPart = h?.last_night_avg ? Math.min(100, (h.last_night_avg / 70) * 100) : 70;
  const bbPart = d?.body_battery_high ?? 70;
  const stressPenalty = d?.avg_stress ? Math.min(20, d.avg_stress / 4) : 0;
  return Math.round(
    Math.max(0, Math.min(100, sleepPart * 0.4 + hrvPart * 0.3 + bbPart * 0.3 - stressPenalty)),
  );
}

export type WeeklyReadiness = {
  score: number;
  sleep: number;
  hrv: number;
  load: number;
  tsb: number;
};

/** 7-day readiness from sleep, HRV, and training load (TSB). */
export function weeklyReadiness(sleeps: Sleep[], hrv: HrvDay[], load: LoadPoint[]): WeeklyReadiness {
  const weekSleeps = inLastDays(sleeps, 7);
  const weekHrv = inLastDays(hrv, 7);
  const sleepPart = mean(weekSleeps.map(sleepScore).filter((n): n is number => n != null)) ?? 70;
  const hrvAvg = mean(weekHrv.map((h) => h.last_night_avg).filter((n): n is number => n != null));
  const hrvPart = hrvAvg != null ? Math.min(100, (hrvAvg / 70) * 100) : 70;
  const tsb = load.at(-1)?.tsb ?? 0;
  const loadPart = clamp(70 + tsb * 1.2, 20, 100);
  const score = Math.round(clamp(sleepPart * 0.4 + hrvPart * 0.35 + loadPart * 0.25, 0, 100));
  return {
    score,
    sleep: Math.round(sleepPart),
    hrv: Math.round(hrvPart),
    load: Math.round(loadPart),
    tsb: Math.round(tsb * 10) / 10,
  };
}
