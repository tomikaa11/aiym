import { RaceForm } from "@/components/actions";
import { Card, Empty, PageTitle } from "@/components/ui";
import { formatDuration, formatKm } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { listRaces } from "@/lib/queries";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const races = await listRaces(session.owner);
  return (
    <>
      <PageTitle kicker="Célok" title="Versenyek és események" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-medium">Új verseny</h2>
          <RaceForm />
        </Card>
        <Card>
          <h2 className="mb-4 font-medium">Naptár</h2>
          {races.length === 0 ? (
            <Empty />
          ) : (
            <ul className="space-y-3">
              {races.map((r) => (
                <li key={r.id} className="rounded-xl border border-ink-600 p-4">
                  <div className="flex justify-between gap-3">
                    <div className="font-medium">{r.name}</div>
                    <span className="text-xs uppercase text-mist-500">{r.status === "done" ? "lefutva" : "tervezett"}</span>
                  </div>
                  <div className="mt-1 text-sm text-mist-500">
                    {r.race_date} · {formatKm(r.distance_m)}
                  </div>
                  <div className="mt-2 font-mono text-sm">
                    cél {formatDuration(r.goal_sec)}
                    {r.result_sec ? ` · eredmény ${formatDuration(r.result_sec)}` : ""}
                  </div>
                  {r.notes && <p className="mt-2 text-sm text-mist-300">{r.notes}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
