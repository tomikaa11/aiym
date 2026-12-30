import { AreaChart, BarChart } from "@/components/charts";
import { Card, Empty, Metric, PageTitle } from "@/components/ui";
import { formatKm, huNumber } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { listDailies } from "@/lib/queries";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const dailies = await listDailies(session.owner, 42);
  if (!dailies.length) return <><PageTitle kicker="Aktivitás" title="Lépések és energia" /><Empty /></>;
  const last = dailies.at(-1)!;
  const week = dailies.slice(-7);
  const stepsWeek = week.reduce((a, d) => a + (d.steps || 0), 0);
  return (
    <>
      <PageTitle kicker="Aktivitás" title="Lépések és energia" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Mai lépés" value={huNumber(last.steps ?? 0)} hint={formatKm(last.distance_m)} />
        <Metric label="Heti lépés" value={huNumber(stepsWeek)} />
        <Metric label="Aktív kcal" value={last.calories_active ? huNumber(last.calories_active) : "—"} />
        <Metric label="BMR kcal" value={last.calories_bmr ? huNumber(last.calories_bmr) : "—"} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Lépések</h2>
          <BarChart values={dailies.map((d) => d.steps || 0)} color="#3ee0c4" />
        </Card>
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Aktív kalória</h2>
          <AreaChart values={dailies.map((d) => d.calories_active || 0)} color="#f0b429" />
        </Card>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Metric label="Emelet" value={last.floors != null ? huNumber(last.floors, 0) : "—"} />
        <Metric label="Mérsékelt intenzitás" value={last.intensity_moderate != null ? `${last.intensity_moderate} perc` : "—"} />
        <Metric label="Erős intenzitás" value={last.intensity_vigorous != null ? `${last.intensity_vigorous} perc` : "—"} />
        <Metric
          label="Ülés"
          value={last.metrics?.sedentary_min != null ? `${String(last.metrics.sedentary_min)} perc` : "—"}
        />
        <Metric label="Aktív idő" value={last.metrics?.active_min != null ? `${String(last.metrics.active_min)} perc` : "—"} />
      </div>
    </>
  );
}
