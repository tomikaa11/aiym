"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sportLabel } from "@/lib/format";
import { emptyManualWeeks, PLAN_DAYS, PLAN_LOADS } from "@/lib/plan-manual";
import type { Plan, PlanWeek } from "@/lib/types";
import { Card } from "./ui";

const SPORTS = Object.keys(sportLabel);

export function ManualPlanForm({ plan }: { plan: Plan | null }) {
  const router = useRouter();
  const [title, setTitle] = useState(plan?.title || "Saját edzésterv");
  const [weeks, setWeeks] = useState<PlanWeek[]>(plan?.weeks?.length ? plan.weeks : emptyManualWeeks());
  const [weekIdx, setWeekIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const week = weeks[weekIdx] || weeks[0];

  function patchWeek(next: Partial<PlanWeek>) {
    setWeeks((prev) => prev.map((w, i) => (i === weekIdx ? { ...w, ...next } : w)));
  }

  function patchDay(di: number, next: Partial<PlanWeek["days"][number]>) {
    setWeeks((prev) =>
      prev.map((w, i) =>
        i === weekIdx ? { ...w, days: w.days.map((d, j) => (j === di ? { ...d, ...next } : d)) } : w,
      ),
    );
  }

  return (
    <Card>
      <h2 className="font-medium">Saját 4 hetes terv</h2>
      <p className="mt-1 text-sm text-mist-500">
        A generált terv mellett él. Garmin-pipálás és elmaradt tételek itt is mennek.
      </p>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          setOk("");
          try {
            const res = await fetch("/api/plan", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ manual: true, title, weeks }),
            });
            const json = (await res.json().catch(() => ({}))) as { error?: string };
            if (!res.ok) throw new Error(json.error || `Hiba (${res.status})`);
            setOk("Saját terv mentve.");
            router.refresh();
          } catch (e) {
            setErr(e instanceof Error ? e.message : "Hiba");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block text-sm">
          <span className="text-mist-500">Cím</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-xl border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
            maxLength={80}
          />
        </label>
        <div className="flex flex-wrap gap-1">
          {weeks.map((w, i) => (
            <button
              key={w.week}
              type="button"
              onClick={() => setWeekIdx(i)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                i === weekIdx ? "bg-ink-950 text-mist-100" : "text-mist-500 hover:bg-ink-700"
              }`}
            >
              {w.week}. hét
            </button>
          ))}
        </div>
        <label className="block text-sm">
          <span className="text-mist-500">Heti fókusz</span>
          <input
            value={week?.focus || ""}
            onChange={(e) => patchWeek({ focus: e.target.value })}
            className="mt-1 w-full rounded-xl border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
            maxLength={80}
          />
        </label>
        <div className="space-y-3">
          {(week?.days || []).map((d, di) => (
            <div key={PLAN_DAYS[di] || di} className="rounded-xl border border-ink-600/80 p-3">
              <div className="text-xs font-medium uppercase tracking-wider text-mist-500">{d.day}</div>
              <input
                value={d.title}
                onChange={(e) => patchDay(di, { title: e.target.value })}
                placeholder="Edzés címe (üres = pihenő)"
                className="mt-2 w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
                maxLength={80}
              />
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <select
                  value={d.sport}
                  onChange={(e) => patchDay(di, { sport: e.target.value })}
                  className="rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
                >
                  {SPORTS.map((s) => (
                    <option key={s} value={s}>
                      {sportLabel[s]}
                    </option>
                  ))}
                </select>
                <select
                  value={d.load}
                  onChange={(e) => patchDay(di, { load: e.target.value as PlanWeek["days"][number]["load"] })}
                  className="rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
                >
                  {PLAN_LOADS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                value={d.detail}
                onChange={(e) => patchDay(di, { detail: e.target.value })}
                rows={2}
                placeholder="Részletek (opcionális)"
                className="mt-2 w-full resize-none rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
                maxLength={400}
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-mist-100 px-4 py-2 text-sm font-semibold text-ink-800 disabled:opacity-60"
        >
          {busy ? "Mentés…" : "Saját terv mentése"}
        </button>
        {err && <p className="text-sm text-pulse">{err}</p>}
        {ok && <p className="text-sm text-ready">{ok}</p>}
      </form>
    </Card>
  );
}
