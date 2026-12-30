import { snapshotFrom, writePlan } from "@/lib/ai";
import { fail, json, withUser } from "@/lib/http";
import { listActivities, listDailies, listHrv, listSleeps, trainingLoadSeries } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  const body = (await request.json().catch(() => ({}))) as { goal?: unknown };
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
