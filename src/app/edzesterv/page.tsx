import { PlanForm } from "@/components/actions";
import { Banner, Card, PageTitle } from "@/components/ui";
import { DISCLAIMER } from "@/lib/ai";
import { huNumber, sportLabel } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { livePlan } from "@/lib/plan-progress";
import { latestPlan, listActivities, listHrv, listSleeps } from "@/lib/queries";
import type { PlanGoal, Snapshot } from "@/lib/types";

function planMeta(based: unknown): { goal: PlanGoal | null; snap: Snapshot | null } {
  if (!based || typeof based !== "object") return { goal: null, snap: null };
  const rec = based as { goal?: PlanGoal; snapshot?: Snapshot };
  const goal = rec.goal && typeof rec.goal.original === "string" ? rec.goal : null;
  const snap = rec.snapshot && typeof rec.snapshot.ctl === "number" ? rec.snapshot : null;
  return { goal, snap };
}

const loadTone: Record<string, string> = {
  pihenő: "border-mist-500 text-mist-500",
  könnyű: "border-ready/50 text-ready",
  közepes: "border-load/50 text-load",
  nehéz: "border-pulse/50 text-pulse",
};

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const [plan, activities, sleeps, hrv] = await Promise.all([
    latestPlan(session.owner),
    listActivities(session.owner, 80),
    listSleeps(session.owner, 14),
    listHrv(session.owner, 14),
  ]);
  const { goal, snap } = planMeta(plan?.based_on);
  const lived = plan ? livePlan(plan, activities, sleeps, hrv) : null;

  return (
    <>
      <PageTitle kicker="AI edző" title="Edzésterv" />
      <Banner tone="info" title="Nem orvosi tanács">
        {DISCLAIMER} Írd be a sportot vagy célt szabadon. A heti terv a Garmin tevékenységekhez igazodik: a meglevő
        edzések pipálva vannak, gyenge alvás vagy HRV esetén a következő napok könnyebbek.
      </Banner>
      <Card className="mt-4">
        <PlanForm />
      </Card>
      {!plan || !lived ? (
        <Card className="mt-4 py-12 text-center text-mist-400">Még nincs terv. Írd be a célt, és készül 4 hét.</Card>
      ) : (
        <div className="mt-4 space-y-4">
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
            {lived.recovery.weak ? (
              <p className="mt-3 text-sm text-load">{lived.recovery.why}</p>
            ) : null}
            <p className="mt-3 text-xs text-mist-500">Napló-alapú edzőmotor (nem orvosi modell)</p>
          </Card>
          {lived.weeks.map((w) => (
            <Card key={w.week}>
              <h3 className="font-medium">
                {w.week}. hét — {w.focus}
              </h3>
              <ul className="mt-3 divide-y divide-ink-600">
                {w.days.map((d) => (
                  <li key={`${w.week}-${d.date}`} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-mist-500">
                          {d.day} · {d.date}
                        </span>
                        <span className="rounded-full border border-ink-600 px-2 py-0.5 text-[10px] uppercase tracking-wider text-mist-400">
                          {sportLabel[d.sport] || d.sport}
                        </span>
                        {d.isToday ? (
                          <span className="rounded-full border border-aqua-500/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-aqua-400">
                            Ma
                          </span>
                        ) : null}
                        {d.done ? (
                          <span className="rounded-full border border-ready/50 px-2 py-0.5 text-[10px] uppercase tracking-wider text-ready">
                            Megvan
                          </span>
                        ) : null}
                        {d.eased ? (
                          <span className="rounded-full border border-load/50 px-2 py-0.5 text-[10px] uppercase tracking-wider text-load">
                            Könnyített
                          </span>
                        ) : null}
                      </div>
                      <div className={`mt-1 font-medium ${d.done ? "text-mist-400 line-through" : ""}`}>{d.title}</div>
                      <p className="text-mist-400">{d.detail}</p>
                      {d.match ? (
                        <p className="mt-1 text-xs text-ready">Garmin: {d.match.title}</p>
                      ) : null}
                    </div>
                    <span
                      className={`h-fit rounded-full border px-2 py-0.5 text-xs uppercase tracking-wider ${loadTone[d.load] || "border-ink-600 text-mist-500"}`}
                    >
                      {d.load}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
