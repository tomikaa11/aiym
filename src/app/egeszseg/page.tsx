import { AreaChart } from "@/components/charts";
import { Banner, Card, Empty, Metric, PageTitle } from "@/components/ui";
import { huNumber } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { listDailies } from "@/lib/queries";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const dailies = await listDailies(session.owner, 42);
  if (!dailies.length) return <><PageTitle kicker="Wellness" title="Egészségi mutatók" /><Empty /></>;
  const last = dailies.at(-1)!;
  return (
    <>
      <PageTitle kicker="Wellness" title="Egészségi mutatók" />
      <Banner tone="info" title="Nem orvosi tanács">
        A SpO₂, légzés és hidratáció a Garmin Wellness / Health API-ból származik, ha az óra méri őket. Ez nem diagnózis.
      </Banner>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="SpO₂ átlag" value={last.spo2_avg != null ? `${last.spo2_avg}%` : "—"} />
        <Metric label="Légzés" value={last.respiration_avg != null ? `${huNumber(last.respiration_avg, 1)} / perc` : "—"} />
        <Metric label="Hidratáció" value={last.hydration_ml != null ? `${huNumber(last.hydration_ml)} ml` : "—"} />
        <Metric label="VO₂max" value={last.vo2max != null ? huNumber(last.vo2max, 1) : "—"} hint={last.fitness_age ? `fitness kor ${last.fitness_age}` : undefined} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">SpO₂</h2>
          <AreaChart values={dailies.map((d) => d.spo2_avg || 0)} color="#6ea8ff" />
        </Card>
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Légzésszám</h2>
          <AreaChart values={dailies.map((d) => d.respiration_avg || 0)} color="#8b7cff" />
        </Card>
      </div>
    </>
  );
}
