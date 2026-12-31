import { snapshotFrom, writePlan } from "@/lib/ai";
import { fail, json, withUser } from "@/lib/http";
import { assertMissed, moveSession, rewriteSession } from "@/lib/plan-edit";
import { manualPlanHasSessions, normalizeManualWeeks } from "@/lib/plan-manual";
import {
  getPlan,
  latestPlan,
  listActivities,
  listDailies,
  listHrv,
  listSleeps,
  savePlanWeeks,
  trainingLoadSeries,
  writeManualPlan,
} from "@/lib/queries";
import type { PlanWeek } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  const body = (await request.json().catch(() => ({}))) as {
    goal?: unknown;
    manual?: unknown;
    title?: unknown;
    summary?: unknown;
    weeks?: unknown;
  };
  if (body.manual === true) {
    try {
      const weeks = normalizeManualWeeks(body.weeks);
      if (!manualPlanHasSessions(weeks)) {
        return fail("Írj be legalább egy edzést a saját tervbe.");
      }
      const title = typeof body.title === "string" ? body.title : "Saját edzésterv";
      const summary = typeof body.summary === "string" ? body.summary : "";
      const plan = await writeManualPlan(ctx.owner, { title, summary, weeks });
      return json({ id: plan.id, title: plan.title, manual: true });
    } catch (e) {
      return fail(e instanceof Error ? e.message : "A saját terv mentése nem sikerült.");
    }
  }
  const goal = typeof body.goal === "string" ? body.goal.trim() : "";
  if (goal.length < 2) {
    return fail("Írd be a célt — például triathlon, labdarúgás vagy futás.");
  }
  const [dailies, sleeps, hrv, activities, load] = await Promise.all([
    listDailies(ctx.owner, 42),
    listSleeps(ctx.owner, 21),
    listHrv(ctx.owner, 21),
    listActivities(ctx.owner, 40),
    trainingLoadSeries(ctx.owner, 42),
  ]);
  if (!dailies.length && !activities.length) {
    return fail("Nincs elég adat a tervhez. Szinkronizálj vagy tölts mintát.");
  }
  const plan = await writePlan(ctx.owner, snapshotFrom(dailies, sleeps, hrv, activities, load), goal);
  return json({ id: plan.id, title: plan.title });
}

export async function PATCH(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  const body = (await request.json().catch(() => ({}))) as {
    action?: unknown;
    fromDate?: unknown;
    toDate?: unknown;
    title?: unknown;
    detail?: unknown;
    sport?: unknown;
    load?: unknown;
    planId?: unknown;
  };
  const action = body.action === "move" || body.action === "rewrite" ? body.action : "";
  const fromDate = typeof body.fromDate === "string" ? body.fromDate : "";
  if (!action || !/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) {
    return fail("Hiányzó tétel.");
  }
  const planId = typeof body.planId === "string" ? body.planId : "";
  const plan = planId ? await getPlan(ctx.owner, planId) : await latestPlan(ctx.owner);
  if (!plan) return fail("Nincs terv.");
  const [activities, sleeps, hrv] = await Promise.all([
    listActivities(ctx.owner, 80),
    listSleeps(ctx.owner, 14),
    listHrv(ctx.owner, 14),
  ]);
  try {
    assertMissed(plan, fromDate, activities, sleeps, hrv);
    const toDate = typeof body.toDate === "string" ? body.toDate : "";
    if (action === "move" && !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
      return fail("Válassz napot.");
    }
    const weeks =
      action === "move"
        ? moveSession(plan, fromDate, toDate)
        : rewriteSession(plan, fromDate, {
            title: typeof body.title === "string" ? body.title : "",
            detail: typeof body.detail === "string" ? body.detail : "",
            sport: typeof body.sport === "string" ? body.sport : "other",
            load: (typeof body.load === "string" ? body.load : "könnyű") as PlanWeek["days"][number]["load"],
          });
    const saved = await savePlanWeeks(ctx.owner, plan.id, weeks);
    return json({ id: saved?.id, ok: true });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Nem sikerült a módosítás.");
  }
}
