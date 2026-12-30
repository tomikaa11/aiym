import Link from "next/link";
import { Card } from "@/components/ui";
import { sportLabel } from "@/lib/format";
import type { LivedDay, RecoveryCue } from "@/lib/plan-progress";

const loadTone: Record<string, string> = {
  pihenő: "border-mist-500 text-mist-500",
  könnyű: "border-ready/50 text-ready",
  közepes: "border-load/50 text-load",
  nehéz: "border-pulse/50 text-pulse",
};

export function TodayWorkout({
  today,
  recovery,
}: {
  today: LivedDay | null;
  recovery: RecoveryCue | null;
}) {
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-medium">Mai edzés</h2>
        <Link href="/edzesterv" className="text-sm text-aqua-300">
          teljes terv
        </Link>
      </div>
      {!today ? (
        <p className="text-sm text-mist-500">
          Nincs mai tétel a tervben.{" "}
          <Link href="/edzesterv" className="text-aqua-300">
            Készíts vagy nyiss tervet
          </Link>
        </p>
      ) : (
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-ink-600 px-2 py-0.5 uppercase tracking-wider text-mist-400">
              {sportLabel[today.sport] || today.sport}
            </span>
            <span className={`rounded-full border px-2 py-0.5 uppercase tracking-wider ${loadTone[today.load] || ""}`}>
              {today.load}
            </span>
            {today.done ? (
              <span className="rounded-full border border-ready/50 px-2 py-0.5 text-ready">Megvan</span>
            ) : null}
          </div>
          <div className="mt-2 text-lg font-medium">{today.title}</div>
          <p className="mt-1 text-sm text-mist-400">{today.detail}</p>
          {today.done && today.match ? (
            <p className="mt-2 text-sm text-ready">
              Garmin:{" "}
              <Link href={`/tevekenysegek/${today.match.id}`} className="underline">
                {today.match.title}
              </Link>
            </p>
          ) : null}
          {today.eased && today.easeWhy ? (
            <p className="mt-2 text-sm text-load">{today.easeWhy}</p>
          ) : recovery?.weak && !today.eased ? (
            <p className="mt-2 text-sm text-mist-500">{recovery.why}</p>
          ) : null}
        </div>
      )}
    </Card>
  );
}