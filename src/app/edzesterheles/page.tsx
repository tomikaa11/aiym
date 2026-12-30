import { AreaChart, BarChart } from "@/components/charts";
import { Card, Empty, Metric, PageTitle } from "@/components/ui";
import { huNumber } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { listActivities, trainingLoadSeries } from "@/lib/queries";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const [load, activities] = await Promise.all([
    trainingLoadSeries(session.owner, 56),
    listActivities(session.owner, 40),
  ]);
  const last = load.at(-1);
  if (!last) return <><PageTitle kicker="CTL / ATL / TSB" title="Edzésterhelés és regeneráció" /><Empty /></>;
  const form =
    last.tsb > 5 ? "friss, minőségi edzéshez jó ablak" : last.tsb < -15 ? "fáradt — érdemes visszahúzni" : "egyensúly közelében";
  return (
    <>
      <PageTitle kicker="CTL / ATL / TSB" title="Edzésterhelés és regeneráció" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Metric label="Fitness (CTL)" value={huNumber(last.ctl, 0)} hint="42 napos krónikus terhelés" />
        <Metric label="Fáradtság (ATL)" value={huNumber(last.atl, 0)} hint="7 napos akut terhelés" tone="load" />
        <Metric label="Forma (TSB)" value={huNumber(last.tsb, 1)} hint={form} tone={last.tsb < -15 ? "pulse" : "ready"} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Krónikus terhelés</h2>
          <AreaChart values={load.map((p) => p.ctl)} labels={[load[0].day, last.day]} />
        </Card>
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Napi training load</h2>
          <BarChart values={load.map((p) => p.load)} color="#f0b429" />
        </Card>
      </div>
      <Card className="mt-4">
        <h2 className="mb-3 font-medium">Legnagyobb terhelésű edzések</h2>
        <ul className="space-y-2 text-sm">
          {activities
            .filter((a) => a.training_load)
            .sort((a, b) => (b.training_load || 0) - (a.training_load || 0))
            .slice(0, 8)
            .map((a) => (
              <li key={a.id} className="flex justify-between border-b border-ink-600 py-2">
                <span>{a.title}</span>
                <span className="font-mono text-load">{a.training_load}</span>
              </li>
            ))}
        </ul>
      </Card>
    </>
  );
}
