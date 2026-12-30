import Link from "next/link";
import { AreaChart, MiniMap } from "@/components/charts";
import { Card, Metric, PageTitle } from "@/components/ui";
import { formatDuration, formatKm, formatPace, huDate, sportLabel } from "@/lib/format";
import { loadSession } from "@/lib/load";
import { getActivity } from "@/lib/queries";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await loadSession();
  if (!session.signedIn) return null;
  const a = await getActivity(session.owner, id);
  if (!a) {
    return (
      <p className="text-mist-500">
        Nincs ilyen tevékenység.{" "}
        <Link href="/tevekenysegek" className="text-aqua-300">
          Vissza
        </Link>
      </p>
    );
  }
  const samples = Array.isArray(a.samples) ? a.samples : [];
  const poly = Array.isArray(a.polyline) ? a.polyline : [];
  return (
    <>
      <PageTitle kicker={sportLabel[a.sport] || a.sport} title={a.title} />
      <p className="mb-6 text-sm text-mist-500">
        {huDate(a.start_time, { dateStyle: "full", timeStyle: "short" })} · {a.source}
        {a.is_race ? ` · ${a.race_name || "verseny"}` : ""}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Táv" value={formatKm(a.distance_m)} />
        <Metric label="Idő" value={formatDuration(a.duration_sec)} />
        <Metric label="Tempó" value={formatPace(a.distance_m, a.duration_sec)} />
        <Metric label="Átlag pulzus" value={a.avg_hr ? `${a.avg_hr}` : "—"} tone="pulse" hint={a.max_hr ? `max ${a.max_hr}` : undefined} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Pulzusgörbe</h2>
          {samples.length ? (
            <AreaChart values={samples.map((s) => s.hr ?? 0)} color="#ff5d7a" />
          ) : (
            <p className="text-sm text-mist-500">Nincs mintavételezett pulzus.</p>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 text-sm text-mist-500">Nyomvonal</h2>
          <MiniMap points={poly} />
        </Card>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Metric label="Kalória" value={a.calories ? String(a.calories) : "—"} />
        <Metric label="Szintemelkedés" value={a.elevation_gain_m != null ? `${Math.round(a.elevation_gain_m)} m` : "—"} />
        <Metric label="Training Effect" value={a.te_aerobic != null ? String(a.te_aerobic) : "—"} hint={a.te_anaerobic != null ? `anaerob ${a.te_anaerobic}` : undefined} tone="load" />
      </div>
    </>
  );
}
