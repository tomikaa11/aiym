import Link from "next/link";
import { Empty, PageTitle, SourceTag } from "@/components/ui";
import { formatDuration, formatKm, formatPace, huDate, huNumber, sportLabel } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { listActivities } from "@/lib/queries";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const activities = await listActivities(session.owner, 120);
  return (
    <>
      <PageTitle kicker="Edzések" title="Tevékenységek" />
      {activities.length === 0 ? (
        <Empty />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ink-600">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-ink-800 text-xs uppercase tracking-wider text-mist-500">
              <tr>
                <th className="px-4 py-3">Időpont</th>
                <th className="px-4 py-3">Cím</th>
                <th className="px-4 py-3">Sport</th>
                <th className="px-4 py-3">Táv</th>
                <th className="px-4 py-3">Idő</th>
                <th className="px-4 py-3">Tempó</th>
                <th className="px-4 py-3">Pulzus</th>
                <th className="px-4 py-3">Terhelés</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((a) => (
                <tr key={a.id} className="border-t border-ink-600 hover:bg-ink-800/60">
                  <td className="px-4 py-3 text-mist-500">{huDate(a.start_time)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/tevekenysegek/${a.id}`} className="hover:text-aqua-300">
                      {a.title}
                    </Link>{" "}
                    <SourceTag source={a.source} />
                    {a.is_race && <span className="ml-1 text-[10px] uppercase text-load">verseny</span>}
                  </td>
                  <td className="px-4 py-3">{sportLabel[a.sport] || a.sport}</td>
                  <td className="px-4 py-3 font-mono">{formatKm(a.distance_m)}</td>
                  <td className="px-4 py-3 font-mono">{formatDuration(a.duration_sec)}</td>
                  <td className="px-4 py-3 font-mono">{formatPace(a.distance_m, a.duration_sec)}</td>
                  <td className="px-4 py-3 font-mono">{a.avg_hr ?? "—"}</td>
                  <td className="px-4 py-3 font-mono">{a.training_load ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-2 text-xs text-mist-500">{huNumber(activities.length)} tevékenység</p>
        </div>
      )}
    </>
  );
}
