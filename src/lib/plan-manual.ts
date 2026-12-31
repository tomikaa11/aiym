import type { PlanWeek } from "./types";

export const PLAN_DAYS = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"] as const;
export const PLAN_LOADS = ["könnyű", "közepes", "nehéz", "pihenő"] as const;

type Load = PlanWeek["days"][number]["load"];

function asLoad(v: unknown): Load {
  return PLAN_LOADS.includes(v as Load) ? (v as Load) : "könnyű";
}

export function emptyManualWeeks(): PlanWeek[] {
  return [1, 2, 3, 4].map((week) => ({
    week,
    focus: week === 4 ? "Levezető hét" : `${week}. hét`,
    days: PLAN_DAYS.map((day) => ({
      day,
      sport: "other",
      title: "",
      detail: "",
      load: day === "Vasárnap" ? "pihenő" : "könnyű",
    })),
  }));
}

export function normalizeManualWeeks(raw: unknown): PlanWeek[] {
  if (!Array.isArray(raw) || raw.length < 1) {
    throw new Error("Adj meg 4 hetet a saját tervhez.");
  }
  const src = raw.slice(0, 4);
  const template = emptyManualWeeks();
  return template.map((tpl, wi) => {
    const w = (src[wi] && typeof src[wi] === "object" ? src[wi] : {}) as Partial<PlanWeek>;
    const daysIn = Array.isArray(w.days) ? w.days : [];
    return {
      week: wi + 1,
      focus: typeof w.focus === "string" && w.focus.trim() ? w.focus.trim().slice(0, 80) : tpl.focus,
      days: tpl.days.map((td, di) => {
        const d = (daysIn[di] && typeof daysIn[di] === "object" ? daysIn[di] : {}) as Partial<PlanWeek["days"][number]>;
        const title = typeof d.title === "string" ? d.title.trim().slice(0, 80) : "";
        return {
          day: td.day,
          sport: typeof d.sport === "string" && d.sport.trim() ? d.sport.trim().slice(0, 40) : "other",
          title,
          detail: typeof d.detail === "string" ? d.detail.trim().slice(0, 400) : "",
          load: title ? asLoad(d.load) : "pihenő",
        };
      }),
    };
  });
}

export function manualPlanHasSessions(weeks: PlanWeek[]) {
  return weeks.some((w) => w.days.some((d) => d.title.length > 0 && d.load !== "pihenő"));
}
