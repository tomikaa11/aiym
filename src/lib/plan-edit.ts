import { daysBetween, todayISO } from "./format";
import { livePlan, planMonday } from "./plan-progress";
import type { Activity, HrvDay, Plan, PlanWeek, Sleep } from "./types";

const LOADS = new Set(["pihenő", "könnyű", "közepes", "nehéz"]);

export function slotFromDate(plan: Plan, date: string) {
  const monday = planMonday(plan.created_at);
  const offset = daysBetween(monday, date);
  const weeks = plan.weeks || [];
  if (offset < 0 || offset >= weeks.length * 7) return null;
  const weekIdx = Math.floor(offset / 7);
  const dayIdx = offset % 7;
  const day = weeks[weekIdx]?.days?.[dayIdx];
  if (!day) return null;
  return { weekIdx, dayIdx, day };
}

function cloneWeeks(weeks: PlanWeek[]): PlanWeek[] {
  return JSON.parse(JSON.stringify(weeks)) as PlanWeek[];
}

export function moveSession(plan: Plan, fromDate: string, toDate: string): PlanWeek[] {
  if (fromDate === toDate) {
    throw new Error("Válassz másik napot.");
  }
  const from = slotFromDate(plan, fromDate);
  const to = slotFromDate(plan, toDate);
  if (!from || !to) {
    throw new Error("Ez a nap nincs a tervben.");
  }
  const today = todayISO();
  if (toDate < today) {
    throw new Error("Csak mára vagy későbbre teheted.");
  }
  const weeks = cloneWeeks(plan.weeks);
  const a = weeks[from.weekIdx].days[from.dayIdx];
  const b = weeks[to.weekIdx].days[to.dayIdx];
  weeks[from.weekIdx].days[from.dayIdx] = {
    day: a.day,
    sport: b.sport,
    title: b.title,
    detail: b.detail,
    load: b.load,
  };
  weeks[to.weekIdx].days[to.dayIdx] = {
    day: b.day,
    sport: a.sport,
    title: a.title,
    detail: a.detail,
    load: a.load,
  };
  return weeks;
}

export function rewriteSession(
  plan: Plan,
  date: string,
  patch: { title: string; detail: string; sport: string; load: PlanWeek["days"][number]["load"] },
): PlanWeek[] {
  const slot = slotFromDate(plan, date);
  if (!slot) throw new Error("Ez a nap nincs a tervben.");
  const title = patch.title.trim();
  const detail = patch.detail.trim();
  if (title.length < 2) throw new Error("Adj címet a tételnek.");
  if (!LOADS.has(patch.load)) throw new Error("Ismeretlen terhelés.");
  const weeks = cloneWeeks(plan.weeks);
  const cur = weeks[slot.weekIdx].days[slot.dayIdx];
  weeks[slot.weekIdx].days[slot.dayIdx] = {
    ...cur,
    title,
    detail: detail || cur.detail,
    sport: patch.sport.trim() || cur.sport,
    load: patch.load,
  };
  return weeks;
}

export function assertMissed(
  plan: Plan,
  date: string,
  activities: Activity[],
  sleeps: Sleep[],
  hrv: HrvDay[],
) {
  const lived = livePlan(plan, activities, sleeps, hrv);
  const day = lived.weeks.flatMap((w) => w.days).find((d) => d.date === date);
  if (!day) throw new Error("Ez a nap nincs a tervben.");
  if (!day.missed) throw new Error("Csak elmaradt edzést lehet áthelyezni vagy átírni.");
  return day;
}
