import Link from "next/link";
import { AutoSync } from "@/components/actions";
import { AreaChart, Gauge } from "@/components/charts";
import { Banner, Card, Empty, Metric, PageTitle, SourceTag } from "@/components/ui";
import { formatDuration, formatKm, huDay, huNumber, sportLabel } from "@/lib/format";
import { loadDashboard } from "@/lib/load";
import { readiness } from "@/lib/readiness";

export default async function Page() {
  const data = await loadDashboard();
  if (!data.session.signedIn || !data.ready) return null;
  const {
    dailies = [],
    sleeps = [],
    hrv = [],
    activities = [],
    load = [],
    insights = [],
    races = [],
    account,
    tally,
    status,
  } = data;
  const hasData = (tally?.days || 0) + (tally?.activities || 0) > 0;
  const live = Boolean(status?.personalEnv || account?.mode === "personal");
  const last = dailies.at(-1);
  const lastSleep = sleeps.at(-1);
  const lastHrv = hrv.at(-1);
  const ready = readiness(sleeps, hrv, dailies);
  const stale =
    live &&
    (!account?.last_sync_at || Date.now() - new Date(account.last_sync_at).getTime() > 6 * 3600_000);

  if (!hasData) {
    return (
      <>
        <PageTitle kicker="Áttekintés" title="Napi forma" />
        {live && <AutoSync stale={stale} />}
        <Empty />
      </>
    );
  }

  const source = last?.source || activities[0]?.source || "demo";
  const nextRace = races.filter((r) => r.status === "planned").at(-1);

  return (
    <>
      {live && <AutoSync stale={stale} />}
      <PageTitle kicker="Áttekintés" title="Napi forma" />
      {source === "demo" && (
        <div className="mb-6">
          <Banner tone="demo" title="Mintaadatok">
            A grafikonok mintasorozatot mutatnak, amíg a Garmin Connect OAuth le nem fut.{" "}
            <Link href="/csatlakozas" className="text-aqua-300 underline">
              Csatlakozás
            </Link>
          </Banner>
        </div>
      )}
      {live && (
        <div className="mb-6">
          <Banner tone="live" title="Garmin kapcsolat aktív">
            Utolsó szinkron: {account?.last_sync_at ? new Date(account.last_sync_at).toLocaleString("hu-HU") : "még nem volt"}.
            {account?.last_error ? ` Figyelem: ${account.last_error}` : ""}
          </Banner>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Card className="shadow-glow">
          <Gauge value={ready} label="Készültség" color={ready >= 70 ? "#b6e35b" : ready >= 50 ? "#f0b429" : "#ff5d7a"} />
        </Card>
        <Card>
          <div className="text-xs text-mist-500">Edzésterhelés (42 nap)</div>
          <div className="mt-3">
            <AreaChart values={load.map((p) => p.ctl)} color="#3ee0c4" labels={[load[0]?.day, load.at(-1)?.day]} />
          </div>
          <div className="mt-3 flex gap-4 font-mono text-xs text-mist-500">
            <span>CTL {huNumber(load.at(-1)?.ctl ?? 0, 0)}</span>
            <span>ATL {huNumber(load.at(-1)?.atl ?? 0, 0)}</span>
            <span>TSB {huNumber(load.at(-1)?.tsb ?? 0, 1)}</span>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Lépés ma" value={huNumber(last?.steps ?? 0)} hint={formatKm(last?.distance_m)} />
        <Metric
          label="Alvás"
          value={formatDuration(lastSleep?.duration_sec)}
          hint={lastSleep?.score ? `Score ${lastSleep.score}` : undefined}
          tone="sleep"
        />
        <Metric label="HRV" value={lastHrv?.last_night_avg ? `${lastHrv.last_night_avg} ms` : "—"} hint={lastHrv?.status || "éjszakai átlag"} tone="pulse" />
        <Metric
          label="Body Battery"
          value={last?.body_battery_high != null ? String(last.body_battery_high) : "—"}
          hint={last?.avg_stress != null ? `stressz ${last.avg_stress}` : undefined}
          tone="ready"
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-medium">Utolsó edzések</h2>
            <Link href="/tevekenysegek" className="text-sm text-aqua-300">
              mind
            </Link>
          </div>
          <ul className="divide-y divide-ink-600">
            {activities.slice(0, 6).map((a) => (
              <li key={a.id} className="flex items-center justify-between py-3">
                <div>
                  <Link href={`/tevekenysegek/${a.id}`} className="font-medium hover:text-aqua-300">
                    {a.title}
                  </Link>
                  <div className="text-xs text-mist-500">
                    {sportLabel[a.sport] || a.sport} · {huDay(a.start_time)} · <SourceTag source={a.source} />
                  </div>
                </div>
                <div className="text-right font-mono text-sm">
                  <div>{formatKm(a.distance_m)}</div>
                  <div className="text-mist-500">{formatDuration(a.duration_sec)}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Legutóbbi megfigyelés</h2>
          {insights[0] ? (
            <div>
              <div className="text-aqua-300">{insights[0].title}</div>
              <p className="mt-2 text-sm leading-relaxed text-mist-300">{insights[0].body}</p>
              <Link href="/betekintesek" className="mt-3 inline-block text-sm text-aqua-300">
                Összes betekintés
              </Link>
            </div>
          ) : (
            <p className="text-sm text-mist-500">
              Még nincs AI megfigyelés.{" "}
              <Link href="/betekintesek" className="text-aqua-300">
                Készíts egyet
              </Link>
            </p>
          )}
          {nextRace && (
            <div className="mt-6 border-t border-ink-600 pt-4 text-sm">
              <div className="text-mist-500">Következő verseny</div>
              <div className="mt-1">
                {nextRace.name} · {nextRace.race_date}
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
