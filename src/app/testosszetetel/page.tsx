import { AreaChart } from "@/components/charts";
import { Card, Empty, Metric, PageTitle } from "@/components/ui";
import { huDate, huNumber } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { listBody } from "@/lib/queries";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const rows = await listBody(session.owner);
  const last = rows[0];
  if (!last) return <><PageTitle kicker="Index" title="Testösszetétel" /><Empty /></>;
  const chrono = [...rows].reverse();
  return (
    <>
      <PageTitle kicker="Index" title="Testösszetétel és testsúly" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Metric label="Testsúly" value={last.weight_kg != null ? `${huNumber(last.weight_kg, 1)} kg` : "—"} />
        <Metric label="BMI" value={last.bmi != null ? huNumber(last.bmi, 1) : "—"} />
        <Metric label="Testzsír" value={last.body_fat != null ? `${huNumber(last.body_fat, 1)}%` : "—"} />
        <Metric label="Izomtömeg" value={last.muscle_mass_kg != null ? `${huNumber(last.muscle_mass_kg, 1)} kg` : "—"} />
        <Metric label="Csonttömeg" value={last.bone_mass_kg != null ? `${huNumber(last.bone_mass_kg, 1)} kg` : "—"} />
        <Metric label="Testvíz" value={last.body_water != null ? `${huNumber(last.body_water, 1)}%` : "—"} />
      </div>
      <Card className="mt-4">
        <h2 className="mb-3 text-sm text-mist-500">Testsúly</h2>
        <AreaChart values={chrono.map((r) => r.weight_kg || 0)} color="#3ee0c4" />
      </Card>
      <Card className="mt-4">
        <h2 className="mb-3 font-medium">Mérések</h2>
        <ul className="text-sm">
          {rows.slice(0, 16).map((r) => (
            <li key={r.id} className="flex justify-between border-b border-ink-600 py-2">
              <span>{huDate(r.measured_at)}</span>
              <span className="font-mono">{r.weight_kg != null ? `${huNumber(r.weight_kg, 1)} kg` : "—"}</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
