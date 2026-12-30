import { BarChart, Hypnogram } from "@/components/charts";
import { Card, Empty, Metric, PageTitle } from "@/components/ui";
import { formatDuration, huDay } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { listSleeps } from "@/lib/queries";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const sleeps = await listSleeps(session.owner, 28);
  const last = sleeps.at(-1);
  if (!last) return <><PageTitle kicker="Regeneráció" title="Alvás" /><Empty /></>;
  const withStages = [...sleeps].reverse().find((s) => Array.isArray(s.stages) && s.stages.length);
  return (
    <>
      <PageTitle kicker="Regeneráció" title="Alvás" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Időtartam" value={formatDuration(last.duration_sec)} tone="sleep" />
        <Metric label="Alvás-score" value={last.score != null ? String(last.score) : "—"} />
        <Metric label="Mélyalvás" value={formatDuration(last.deep_sec)} />
        <Metric label="REM" value={formatDuration(last.rem_sec)} />
        <Metric label="Könnyű alvás" value={formatDuration(last.light_sec)} />
        <Metric label="Ébrenlét" value={formatDuration(last.awake_sec)} />
        <Metric label="Alvás SpO₂" value={last.avg_spo2 != null ? `${last.avg_spo2} %` : "—"} />
        <Metric label="Alvás légzés" value={last.avg_respiration != null ? `${last.avg_respiration} / perc` : "—"} />
      </div>
      <Card className="mt-4">
        <h2 className="mb-3 text-sm text-mist-500">Alvásidő (28 nap)</h2>
        <BarChart values={sleeps.map((s) => (s.duration_sec || 0) / 3600)} color="#8b7cff" />
      </Card>
      <Card className="mt-4">
        <h2 className="mb-3 text-sm text-mist-500">Hipnogram {withStages ? huDay(withStages.day) : ""}</h2>
        {withStages?.stages ? (
          <>
            <Hypnogram stages={withStages.stages} />
            <div className="mt-3 flex gap-4 text-xs text-mist-500">
              <span>Ébrenlét</span>
              <span>REM</span>
              <span>Könnyű</span>
              <span>Mély</span>
            </div>
          </>
        ) : (
          <p className="text-sm text-mist-500">A fázisbontás a részletes napi alvás-API után jelenik meg.</p>
        )}
      </Card>
      <Card className="mt-4">
        <h2 className="mb-3 font-medium">Utolsó éjszakák</h2>
        <ul className="text-sm">
          {sleeps.slice(-10).reverse().map((s) => (
            <li key={s.id} className="flex justify-between border-b border-ink-600 py-2">
              <span>{huDay(s.day)}</span>
              <span className="font-mono text-mist-300">
                {formatDuration(s.duration_sec)} · {s.score ?? "—"}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
