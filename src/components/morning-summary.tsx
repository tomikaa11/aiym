import Link from "next/link";
import { formatSleep, sportLabel } from "@/lib/format";
import type { LivedDay, RecoveryCue } from "@/lib/plan-progress";
import type { HrvDay, Sleep } from "@/lib/types";
import { Card } from "./ui";

export function MorningSummary({
  sleep,
  hrv,
  today,
  recovery,
}: {
  sleep: Sleep | null;
  hrv: HrvDay | null;
  today: LivedDay | null;
  recovery: RecoveryCue | null;
}) {
  const sleepHint = sleep?.score != null ? `score ${sleep.score}` : "éjszakai";
  const hrvValue = hrv?.last_night_avg != null ? `${Math.round(hrv.last_night_avg)} ms` : "—";
  const hrvHint = hrv?.status || (hrv?.weekly_avg != null ? `heti ${Math.round(hrv.weekly_avg)} ms` : "éjszakai átlag");
  const workout = !today
    ? "Nincs tétel a tervben"
    : today.done
      ? `${today.title} · megvan`
      : today.plannedLoad === "pihenő"
        ? "Pihenő"
        : today.title;

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-medium">Reggeli összefoglaló</h2>
        <Link href="/edzesterv" className="text-sm text-aqua-300">
          heti terv
        </Link>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-xs text-mist-500">Alvás</dt>
          <dd className="mt-1 font-mono text-lg text-sleep">{formatSleep(sleep?.duration_sec)}</dd>
          <dd className="text-xs text-mist-500">{sleepHint}</dd>
        </div>
        <div>
          <dt className="text-xs text-mist-500">HRV</dt>
          <dd className="mt-1 font-mono text-lg text-pulse">{hrvValue}</dd>
          <dd className="text-xs text-mist-500">{hrvHint}</dd>
        </div>
        <div>
          <dt className="text-xs text-mist-500">Mai edzés</dt>
          <dd className="mt-1 text-lg font-medium leading-snug">{workout}</dd>
          {today && today.plannedLoad !== "pihenő" ? (
            <dd className="text-xs text-mist-500">
              {sportLabel[today.sport] || today.sport}
              {today.eased ? " · könnyített" : ""}
              {today.done && today.match ? ` · Garmin: ${today.match.title}` : ""}
            </dd>
          ) : (
            <dd className="text-xs text-mist-500">
              <Link href="/edzesterv" className="text-aqua-300">
                Edzésterv
              </Link>
            </dd>
          )}
        </div>
      </dl>
      {recovery?.weak ? <p className="mt-3 text-sm text-load">{recovery.why}</p> : null}
    </Card>
  );
}
