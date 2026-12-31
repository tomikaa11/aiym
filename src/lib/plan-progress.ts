import { addDaysISO, todayISO } from "./format";
import type { Activity, HrvDay, Plan, PlanWeek, Sleep } from "./types";

const TZ = "Europe/Budapest";
const DAY_NAMES = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"] as const;

export type Load = PlanWeek["days"][number]["load"];

export type RecoveryCue = {
  weak: boolean;
  sleepWeak: boolean;
  hrvWeak: boolean;
  why: string;
};

export type MatchedActivity = {
  id: string;
  title: string;
  sport: string;
  duration_sec: number;
};

export type LivedDay = {
  week: number;
  focus: string;
  day: string;
  date: string;
  sport: string;
  title: string;
  detail: string;
  load: Load;
  plannedLoad: Load;
  plannedTitle: string;
  plannedDetail: string;
  plannedSport: string;
  done: boolean;
  match: MatchedActivity | null;
  eased: boolean;
  easeWhy: string | null;
  isToday: boolean;
  upcoming: boolean;
  missed: boolean;
};

export type LivedPlan = {
  weeks: { week: number; focus: string; days: LivedDay[] }[];
  today: LivedDay | null;
  doneCount: number;
  sessionCount: number;
  easedCount: number;
  recovery: RecoveryCue;
};

const SPORT_FAMILY: Record<string, string> = {
  run: "run",
  trail: "run",
  cycle: "cycle",
  indoor_cycle: "cycle",
  swim: "swim",
  cardio: "cardio",
  football: "football",
  strength: "strength",
  walk: "walk",
  hike: "walk",
  yoga: "walk",
};

function family(sport: string) {
  return SPORT_FAMILY[sport] || sport;
}

function compatible(planned: string, actual: string) {
  const p = family(planned);
  const a = family(actual);
  if (p === a) return true;
  if (p === "football" && (a === "run" || a === "cardio")) return true;
  return false;
}

function weekdayMon0(day: string) {
  const name = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: TZ }).format(
    new Date(`${day}T12:00:00Z`),
  );
  const i = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(name);
  return i < 0 ? 0 : i;
}

function activityDay(start: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(start));
}

export function planMonday(createdAt: string) {
  const created = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(createdAt));
  return addDaysISO(created, -weekdayMon0(created));
}

export function recoveryCue(sleeps: Sleep[], hrv: HrvDay[]): RecoveryCue {
  const s = sleeps.at(-1);
  const h = hrv.at(-1);
  const sleepHrs = (s?.duration_sec || 0) / 3600;
  const sleepWeak = Boolean(s) && (sleepHrs < 6.5 || (s?.score != null && s.score < 65));
  const hrvNow = h?.last_night_avg;
  const hrvWeek = h?.weekly_avg;
  const status = (h?.status || "").toLowerCase();
  const hrvWeak = Boolean(
    h &&
      ((hrvNow != null && hrvWeek != null && hrvNow < hrvWeek * 0.9) ||
        status.includes("unbalanced") ||
        status.includes("low") ||
        status.includes("csökken")),
  );
  const parts: string[] = [];
  if (sleepWeak) {
    const score = s?.score != null ? `, alvás-score ${s.score}` : "";
    parts.push(`az éjszakai alvás ${sleepHrs.toFixed(1).replace(".", ",")} óra volt${score}`);
  }
  if (hrvWeak) {
    const now = hrvNow != null ? `${Math.round(hrvNow)} ms` : "";
    const week = hrvWeek != null ? ` (heti átlag ${Math.round(hrvWeek)} ms)` : "";
    parts.push(`a HRV ${now}${week} gyenge tartományban van`.replace("  ", " "));
  }
  const why = parts.length
    ? `Mert ${parts.join(" és ")}, a következő edzéseket könnyítettem.`
    : "";
  return { weak: sleepWeak || hrvWeak, sleepWeak, hrvWeak, why };
}

function easeLoad(load: Load, both: boolean): Load {
  if (load === "pihenő") return load;
  if (both) return "pihenő";
  if (load === "könnyű") return "könnyű";
  return "könnyű";
}

function easeTitle(title: string, next: Load) {
  if (next === "pihenő") return "Pihenő — a terv könnyítése";
  if (title.includes("könnyített")) return title;
  return `${title} (könnyített)`;
}

function qualifies(act: Activity, plannedSport: string, plannedLoad: Load) {
  if (!compatible(plannedSport, act.sport)) return false;
  const minSec = plannedLoad === "pihenő" ? 8 * 60 : 12 * 60;
  if ((act.duration_sec || 0) >= minSec) return true;
  if ((act.distance_m || 0) >= 800) return true;
  return false;
}

export function livePlan(plan: Plan, activities: Activity[], sleeps: Sleep[], hrv: HrvDay[], now = new Date()): LivedPlan {
  const today = todayISO(now);
  const monday = planMonday(plan.created_at);
  const recovery = recoveryCue(sleeps, hrv);
  const horizon = recovery.sleepWeak && recovery.hrvWeak ? 7 : 3;
  const lastEase = addDaysISO(today, horizon - 1);
  const used = new Set<string>();
  const byDay = new Map<string, Activity[]>();
  for (const a of activities) {
    const day = activityDay(a.start_time);
    const list = byDay.get(day) || [];
    list.push(a);
    byDay.set(day, list);
  }

  const weeks = (plan.weeks || []).map((w) => {
    const days: LivedDay[] = (w.days || []).map((d, i) => {
      const nameIdx = DAY_NAMES.indexOf(d.day as (typeof DAY_NAMES)[number]);
      const offset = (w.week - 1) * 7 + (nameIdx >= 0 ? nameIdx : i);
      const date = addDaysISO(monday, offset);
      const candidates = (byDay.get(date) || [])
        .filter((a) => !used.has(a.id) && qualifies(a, d.sport, d.load))
        .sort((a, b) => (b.duration_sec || 0) - (a.duration_sec || 0));
      const hit = candidates[0] || null;
      if (hit) used.add(hit.id);
      const done = Boolean(hit);
      const upcoming = !done && date >= today && date <= lastEase;
      const shouldEase = recovery.weak && upcoming && d.load !== "pihenő";
      const load = shouldEase ? easeLoad(d.load, recovery.sleepWeak && recovery.hrvWeak) : d.load;
      const eased = shouldEase;
      return {
        week: w.week,
        focus: w.focus,
        day: d.day,
        date,
        sport: eased && load === "pihenő" ? "walk" : d.sport,
        title: eased ? easeTitle(d.title, load) : d.title,
        detail: eased && recovery.why ? `${recovery.why} Eredeti: ${d.detail}` : d.detail,
        load,
        plannedLoad: d.load,
        plannedTitle: d.title,
        plannedDetail: d.detail,
        plannedSport: d.sport,
        done,
        match: hit
          ? { id: hit.id, title: hit.title, sport: hit.sport, duration_sec: hit.duration_sec }
          : null,
        eased,
        easeWhy: eased ? recovery.why : null,
        isToday: date === today,
        upcoming,
        missed: !done && date < today && d.load !== "pihenő",
      };
    });
    return { week: w.week, focus: w.focus, days };
  });

  const flat = weeks.flatMap((w) => w.days);
  const sessions = flat.filter((d) => d.plannedLoad !== "pihenő");
  return {
    weeks,
    today: flat.find((d) => d.isToday) || null,
    doneCount: sessions.filter((d) => d.done).length,
    sessionCount: sessions.length,
    easedCount: flat.filter((d) => d.eased).length,
    recovery,
  };
}
