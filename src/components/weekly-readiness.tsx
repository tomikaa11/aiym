import type { WeeklyReadiness } from "@/lib/readiness";
import { Card } from "./ui";

export function WeeklyReadinessCard({ week }: { week: WeeklyReadiness }) {
  const color = week.score >= 70 ? "text-ready" : week.score >= 50 ? "text-load" : "text-pulse";
  return (
    <Card>
      <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-aqua-400">Heti készültség</p>
      <div className={`mt-2 font-mono text-5xl font-semibold tracking-tight ${color}`}>{week.score}</div>
      <p className="mt-2 text-sm text-mist-500">Alvás, HRV és edzésterhelés az elmúlt 7 napból.</p>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div>
          <dt className="text-[11px] text-mist-500">Alvás</dt>
          <dd className="mt-0.5 font-mono text-lg text-sleep">{week.sleep}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-mist-500">HRV</dt>
          <dd className="mt-0.5 font-mono text-lg text-pulse">{week.hrv}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-mist-500">Terhelés</dt>
          <dd className="mt-0.5 font-mono text-lg text-load">{week.load}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-mist-500">
        TSB {week.tsb > 0 ? "+" : ""}
        {week.tsb}. Magasabb pont frissebb hetet, alacsonyabb nagyobb terhelést jelez.
      </p>
    </Card>
  );
}
