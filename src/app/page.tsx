import Link from "next/link";
import { AreaChart, Gauge } from "@/components/charts";
import { MorningSummary } from "@/components/morning-summary";
import { WeeklyReadinessCard } from "@/components/weekly-readiness";
import { Banner, Card, Empty, Metric, MetricGrid, PageTitle, SourceTag } from "@/components/ui";
import { formatDuration, formatKm, formatSleep, huDay, huNumber, huRelative, sportLabel } from "@/lib/format";
import { GARMIN_AUTO_SYNC_HU, syncHealth } from "@/lib/garmin/schedule";
import { loadDashboard } from "@/lib/load";
import { catalogToday, groupMetrics } from "@/lib/metrics";
import { livePlan } from "@/lib/plan-progress";
import { readiness, weeklyReadiness } from "@/lib/readiness";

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
    body = [],
    account,
    tally,
    status,
    plan,
  } = data;
  const lived = plan ? livePlan(plan, activities, sleeps, hrv) : null;
  const hasData = (tally?.days || 0) + (tally?.activities || 0) > 0;
  const live = Boolean(status?.personalEnv || account?.mode === "personal");
  const last = dailies.at(-1);
  const lastSleep = sleeps.at(-1);
  const lastHrv = hrv.at(-1);
  const lastBody = body[0];
  const ready = readiness(sleeps, hrv, dailies);
  const weekReady = weeklyReadiness(sleeps, hrv, load);
  const garminIssue = live ? syncHealth(account?.last_sync_at ?? null, account?.last_error ?? null) : null;
  const source = last?.source || activities[0]?.source || "demo";
  const nextRace = races.filter((r) => r.status === "planned").at(-1);
  const metricGroups = groupMetrics(catalogToday({ daily: last, sleep: lastSleep, hrv: lastHrv, body: lastBody }));

  if (!hasData) {
    return (
      <>
        <PageTitle kicker="Áttekintés" title="Napi forma" />
        <Empty />
      </>
    );
  }

  return (
    <>
      <PageTitle kicker="Áttekintés" title="Napi forma" />
      {source === "demo" && (
        <div className="mb-6">
          <Banner tone="demo" title="Mintaadatok">
            A grafikonok mintasorozatot mutatnak, amíg a Garmin szinkron le nem fut.{" "}
            <Link href="/csatlakozas" className="text-aqua-300 underline">
              Csatlakozás
            </Link>
          </Banner>
        </div>
      )}
      {live && !garminIssue && (
        <div className="mb-6">
          <Banner tone="live" title="Garmin kapcsolat">
            Utolsó sikeres szinkron: {account?.last_sync_at ? huRelative(account.last_sync_at) : "még nem volt"}.
            Automatikus frissítés {GARMIN_AUTO_SYNC_HU}, háttérben is, ha a hoszt engedi. Az adat a Personal API-ból
            jön.
          </Banner>
        </div>
      )}

      <div className="mb-6">
        <MorningSummary
          sleep={lastSleep ?? null}
          hrv={lastHrv ?? null}
          today={lived?.today ?? null}
          recovery={lived?.recovery ?? null}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="shadow-glow">
          <Gauge value={ready} label="Készültség" color={ready >= 70 ? "#3d5c48" : ready >= 50 ? "#8a6a24" : "#9b3a32"} />
        </Card>
        <WeeklyReadinessCard week={weekReady} />
      </div>
      <Card className="mt-4">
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

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Lépés ma" value={huNumber(last?.steps ?? 0)} hint={formatKm(last?.distance_m)} />
        <Metric
          label="Alvás"
          value={formatSleep(lastSleep?.duration_sec)}
          hint={lastSleep?.score ? `Score ${lastSleep.score}` : undefined}
          tone="sleep"
        />
        <Metric
          label="HRV"
          value={lastHrv?.last_night_avg ? `${lastHrv.last_night_avg} ms` : "—"}
          hint={lastHrv?.status || "éjszakai átlag"}
          tone="pulse"
        />
        <Metric
          label="Body Battery"
          value={last?.body_battery_high != null ? String(last.body_battery_high) : "—"}
          hint={last?.avg_stress != null ? `stressz ${last.avg_stress}` : undefined}
          tone="ready"
        />
        <Metric
          label="Nyugalmi pulzus"
          value={last?.rest_hr != null ? `${last.rest_hr} bpm` : "—"}
          hint={last?.avg_hr != null ? `átlag ${last.avg_hr}` : undefined}
          tone="pulse"
        />
        <Metric
          label="Aktív kalória"
          value={last?.calories_active != null ? huNumber(last.calories_active) : "—"}
          hint={last?.floors != null ? `${huNumber(last.floors, 0)} emelet` : undefined}
        />
        <Metric
          label="VO₂max"
          value={last?.vo2max != null ? huNumber(last.vo2max, 1) : "—"}
          hint={last?.fitness_age ? `fitness kor ${last.fitness_age}` : undefined}
        />
        <Metric
          label="Testsúly"
          value={lastBody?.weight_kg != null ? `${huNumber(lastBody.weight_kg, 1)} kg` : "—"}
          hint={lastBody?.bmi != null ? `BMI ${huNumber(lastBody.bmi, 1)}` : undefined}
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

      <div className="mt-8">
        <h2 className="mb-4 text-xl font-semibold">Mai Garmin mutatók</h2>
        <p className="mb-4 text-sm text-mist-500">
          Minden érték, amit a Personal API ebből a napból visszaadott, magyar címkével és mértékegységgel.
        </p>
        <MetricGrid groups={metricGroups} />
      </div>
    </>
  );
}
