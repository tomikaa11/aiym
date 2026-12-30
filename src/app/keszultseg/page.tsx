import { AreaChart, BarChart } from "@/components/charts";
import { Card, Empty, Metric, PageTitle } from "@/components/ui";
import { loadSession } from "@/lib/load";
import { readiness } from "@/lib/readiness";
import { listDailies, listHrv, listSleeps } from "@/lib/queries";
import { sql } from "@/lib/db";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const [dailies, sleeps, hrv, bb] = await Promise.all([
    listDailies(session.owner, 28),
    listSleeps(session.owner, 14),
    listHrv(session.owner, 14),
    sql<{ samples: { t: number; v?: number }[] | null }>(
      `select samples from body_battery_days where owner = $1 order by day desc limit 1`,
      [session.owner],
    ),
  ]);
  if (!dailies.length) return <><PageTitle kicker="Stressz" title="Body Battery és készültség" /><Empty /></>;
  const last = dailies.at(-1)!;
  const ready = readiness(sleeps, hrv, dailies);
  const samples = bb[0]?.samples || [];
  return (
    <>
      <PageTitle kicker="Stressz" title="Body Battery és készültség" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Készültség" value={String(ready)} tone="ready" />
        <Metric label="BB csúcs" value={last.body_battery_high != null ? String(last.body_battery_high) : "—"} />
        <Metric label="BB mélypont" value={last.body_battery_low != null ? String(last.body_battery_low) : "—"} />
        <Metric label="Átlagos stressz" value={last.avg_stress != null ? String(last.avg_stress) : "—"} tone="load" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Body Battery csúcs</h2>
          <AreaChart values={dailies.map((d) => d.body_battery_high || 0)} color="#b6e35b" />
        </Card>
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Napi átlagos stressz</h2>
          <BarChart values={dailies.map((d) => d.avg_stress || 0)} color="#f0b429" />
        </Card>
      </div>
      <Card className="mt-4">
        <h2 className="mb-3 text-sm text-mist-500">Napi Body Battery görbe</h2>
        {samples.length ? (
          <AreaChart values={samples.map((s) => s.v ?? 0)} color="#b6e35b" />
        ) : (
          <p className="text-sm text-mist-500">A napon belüli görbe a wellness Body Battery jelentésből jön.</p>
        )}
      </Card>
    </>
  );
}
