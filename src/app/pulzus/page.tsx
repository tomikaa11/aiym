import { AreaChart, BarChart } from "@/components/charts";
import { Card, Empty, Metric, PageTitle } from "@/components/ui";
import { huNumber } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { listDailies, listHrv } from "@/lib/queries";
import { sql } from "@/lib/db";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const [dailies, hrv, hrRows] = await Promise.all([
    listDailies(session.owner, 42),
    listHrv(session.owner, 42),
    sql<{ samples: { t: number; hr?: number }[] | null }>(
      `select samples from heart_rate_days where owner = $1 order by day desc limit 1`,
      [session.owner],
    ),
  ]);
  if (!dailies.length && !hrv.length) {
    return <><PageTitle kicker="Szív" title="Pulzus és HRV" /><Empty /></>;
  }
  const rest = dailies.map((d) => d.rest_hr || 0);
  const hrvV = hrv.map((h) => h.last_night_avg || 0);
  const lastH = hrv.at(-1);
  const lastD = dailies.at(-1);
  const samples = hrRows[0]?.samples || [];
  return (
    <>
      <PageTitle kicker="Szív" title="Pulzus és HRV" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Metric label="Nyugalmi pulzus" value={lastD?.rest_hr ? `${lastD.rest_hr}` : "—"} hint="bpm" tone="pulse" />
        <Metric label="Éjszakai HRV" value={lastH?.last_night_avg ? `${lastH.last_night_avg} ms` : "—"} hint={lastH?.status || "RMSSD"} />
        <Metric label="Heti HRV átlag" value={lastH?.weekly_avg ? `${lastH.weekly_avg} ms` : "—"} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Nyugalmi pulzus (42 nap)</h2>
          <AreaChart values={rest} color="#ff5d7a" />
        </Card>
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">HRV (ms)</h2>
          <BarChart values={hrvV} color="#8b7cff" />
        </Card>
      </div>
      <Card className="mt-4">
        <h2 className="mb-3 text-sm text-mist-500">Mai pulzusminták</h2>
        {samples.length ? (
          <AreaChart values={samples.map((s) => s.hr ?? 0)} color="#ff5d7a" height={160} />
        ) : (
          <p className="text-sm text-mist-500">Nincs napon belüli mintavétel. A Garmin szinkron után jelenik meg.</p>
        )}
        <p className="mt-3 text-xs text-mist-500">
          A Garmin Health / Personal API HRV értéke RMSSD. Heti átlag {huNumber(lastH?.weekly_avg ?? 0, 0)} ms.
        </p>
      </Card>
    </>
  );
}
