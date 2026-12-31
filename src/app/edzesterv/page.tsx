import { PlanForm } from "@/components/actions";
import { ManualPlanForm } from "@/components/manual-plan";
import { PlanCalendar } from "@/components/plan-calendar";
import { Banner, Card, PageTitle } from "@/components/ui";
import { DISCLAIMER } from "@/lib/ai";
import { huNumber } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { livePlan } from "@/lib/plan-progress";
import { listActivities, listHrv, listPlanPair, listSleeps } from "@/lib/queries";
import type { Plan, PlanGoal, Snapshot } from "@/lib/types";

function planMeta(based: unknown): { goal: PlanGoal | null; snap: Snapshot | null } {
  if (!based || typeof based !== "object") return { goal: null, snap: null };
  const rec = based as { goal?: PlanGoal; snapshot?: Snapshot };
  const goal = rec.goal && typeof rec.goal.original === "string" ? rec.goal : null;
  const snap = rec.snapshot && typeof rec.snapshot.ctl === "number" ? rec.snapshot : null;
  return { goal, snap };
}

function GeneratedBlock({
  plan,
  lived,
}: {
  plan: Plan;
  lived: NonNullable<ReturnType<typeof livePlan>>;
}) {
  const { goal, snap } = planMeta(plan.based_on);
  return (
    <div className="space-y-4">
      <Card>
        {goal ? (
          <div className="mb-4 rounded-xl border border-ink-600 bg-ink-900 px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-aqua-400">Amit írtál</p>
            <p className="mt-1 font-mono text-lg text-mist-100">„{goal.original}”</p>
            <p className="mt-1 text-sm text-mist-400">
              Felismert sport: <span className="text-mist-100">{goal.label}</span>
              <span className="text-mist-500"> · {goal.hint}</span>
            </p>
          </div>
        ) : null}
        <h2 className="text-xl font-medium">{plan.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-mist-300">{plan.summary}</p>
        {snap ? (
          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-mist-500">CTL / TSB</dt>
              <dd className="font-mono text-mist-100">
                {huNumber(snap.ctl, 0)} / {huNumber(snap.tsb, 1)}
              </dd>
            </div>
            <div>
              <dt className="text-mist-500">HRV</dt>
              <dd className="font-mono text-mist-100">
                {huNumber(snap.hrv, 0)} ms · {snap.hrvTrend}
              </dd>
            </div>
            <div>
              <dt className="text-mist-500">Alvás</dt>
              <dd className="font-mono text-mist-100">{huNumber(snap.sleepAvg, 1)} ó</dd>
            </div>
            <div>
              <dt className="text-mist-500">Megvan</dt>
              <dd className="font-mono text-mist-100">
                {lived.doneCount}/{lived.sessionCount} edzés
              </dd>
            </div>
          </dl>
        ) : null}
        {lived.recovery.weak ? <p className="mt-3 text-sm text-load">{lived.recovery.why}</p> : null}
        <p className="mt-3 text-xs text-mist-500">Napló-alapú edzőmotor (nem orvosi modell)</p>
      </Card>
      <PlanCalendar weeks={lived.weeks} planId={plan.id} heading="Generált naptár" showSync />
    </div>
  );
}

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const [{ generated, manual }, activities, sleeps, hrv] = await Promise.all([
    listPlanPair(session.owner),
    listActivities(session.owner, 80),
    listSleeps(session.owner, 14),
    listHrv(session.owner, 14),
  ]);
  const generatedLived = generated ? livePlan(generated, activities, sleeps, hrv) : null;
  const manualLived = manual ? livePlan(manual, activities, sleeps, hrv) : null;

  return (
    <>
      <PageTitle kicker="Edző" title="Edzésterv" />
      <Banner tone="info" title="Nem orvosi tanács">
        {DISCLAIMER} Írd be a sportot vagy célt szabadon, vagy töltsd ki a saját 4 hetet. A hét naptárában a mai nap
        ki van emelve. A Garmin tevékenységek pipálva vannak; elmaradt tételre koppintva áthelyezheted vagy
        átírhatod. Gyenge alvás vagy HRV esetén a következő napok könnyebbek.
      </Banner>
      <Card className="mt-4">
        <PlanForm />
      </Card>
      <div className="mt-4">
        {!generated || !generatedLived ? (
          <Card className="py-12 text-center text-mist-400">Még nincs generált terv. Írd be a célt, és készül 4 hét.</Card>
        ) : (
          <GeneratedBlock plan={generated} lived={generatedLived} />
        )}
      </div>
      <div className="mt-8 space-y-4">
        <ManualPlanForm plan={manual} />
        {manual && manualLived ? (
          <div className="space-y-3">
            <h2 className="text-xl font-medium">{manual.title}</h2>
            {manual.summary ? <p className="text-sm text-mist-500">{manual.summary}</p> : null}
            <PlanCalendar
              weeks={manualLived.weeks}
              planId={manual.id}
              heading="Saját naptár"
              showSync={!generated}
            />
          </div>
        ) : null}
      </div>
    </>
  );
}
