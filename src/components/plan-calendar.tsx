"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { sportLabel, todayISO } from "@/lib/format";
import type { LivedDay } from "@/lib/plan-progress";
import { SyncButton } from "./actions";
import { Card } from "./ui";

const HEAD = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];
const SPORTS = Object.keys(sportLabel);
const LOADS = ["könnyű", "közepes", "nehéz", "pihenő"] as const;

const loadTone: Record<string, string> = {
  pihenő: "border-mist-500 text-mist-500",
  könnyű: "border-ready/50 text-ready",
  közepes: "border-load/50 text-load",
  nehéz: "border-pulse/50 text-pulse",
};

type Week = { week: number; focus: string; days: LivedDay[] };

export function PlanCalendar({
  weeks,
  planId,
  heading = "Heti naptár",
  showSync = true,
}: {
  weeks: Week[];
  planId: string;
  heading?: string;
  showSync?: boolean;
}) {
  const router = useRouter();
  const todayIdx = weeks.findIndex((w) => w.days.some((d) => d.isToday));
  const [weekIdx, setWeekIdx] = useState(todayIdx >= 0 ? todayIdx : 0);
  const [picked, setPicked] = useState<LivedDay | null>(null);
  const [mode, setMode] = useState<"idle" | "move" | "rewrite">("idle");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [sport, setSport] = useState("run");
  const [load, setLoad] = useState<(typeof LOADS)[number]>("könnyű");

  const week = weeks[weekIdx] || weeks[0];
  const missed = (week?.days || []).filter((d) => d.missed);
  const targets = useMemo(() => {
    if (!picked) return [];
    const start = todayISO();
    return weeks
      .flatMap((w) => w.days)
      .filter((d) => d.date !== picked.date && d.date >= start)
      .sort((a, b) => {
        const rest = Number(b.plannedLoad === "pihenő") - Number(a.plannedLoad === "pihenő");
        return rest || a.date.localeCompare(b.date);
      });
  }, [picked, weeks]);

  function openMissed(day: LivedDay) {
    setPicked(day);
    setMode("idle");
    setErr("");
    setTitle(day.plannedTitle);
    setDetail(day.plannedDetail);
    setSport(day.plannedSport);
    setLoad(day.plannedLoad);
  }

  async function send(body: Record<string, unknown>) {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/plan", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, planId }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || `Hiba (${res.status})`);
      setPicked(null);
      setMode("idle");
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Hiba");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-medium">{heading}</h3>
          <p className="mt-0.5 text-sm text-mist-400">
            {week?.week}. hét — {week?.focus}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {showSync ? <SyncButton compact /> : null}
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
        </div>
      </div>
      <div className="mb-3 rounded-xl border border-ink-600 bg-ink-900 px-3 py-2.5 text-sm">
        {missed.length === 0 ? (
          <p className="text-mist-400">Ezen a héten nincs elmaradt edzés.</p>
        ) : (
          <div>
            <p className="font-medium text-mist-100">
              Ezen a héten {missed.length} elmaradt edzés
            </p>
            <ul className="mt-2 space-y-1">
              {missed.map((d) => (
                <li key={d.date}>
                  <button
                    type="button"
                    onClick={() => openMissed(d)}
                    className="text-left text-pulse hover:underline"
                  >
                    {d.day} · {d.plannedTitle}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {HEAD.map((h) => (
          <div key={h} className="pb-1 text-center text-[10px] font-medium uppercase tracking-wider text-mist-500 sm:text-xs">
            {h}
          </div>
        ))}
        {(week?.days || []).map((d) => {
          const missed = d.missed;
          const cls = d.isToday
            ? "ring-2 ring-aqua-400 bg-ink-950"
            : missed
              ? "border-pulse/50 bg-pulse/5"
              : d.done
                ? "bg-ready/5"
                : "bg-ink-900";
          const inner = (
            <>
              <div className="flex items-start justify-between gap-1">
                <span className="font-mono text-[11px] text-mist-500 sm:text-xs">{d.date.slice(8)}</span>
                {d.isToday ? <span className="text-[9px] font-semibold uppercase tracking-wider text-aqua-400">Ma</span> : null}
              </div>
              <div className={`mt-1 line-clamp-3 text-[11px] font-medium leading-snug sm:text-xs ${d.done ? "text-mist-400 line-through" : "text-mist-100"}`}>
                {d.title}
              </div>
              <div className="mt-auto flex flex-wrap gap-1 pt-1">
                {d.done ? (
                  <span className="text-[9px] uppercase tracking-wider text-ready">Megvan</span>
                ) : missed ? (
                  <span className="text-[9px] uppercase tracking-wider text-pulse">Elmaradt</span>
                ) : d.eased ? (
                  <span className="text-[9px] uppercase tracking-wider text-load">Könnyített</span>
                ) : (
                  <span className={`text-[9px] uppercase tracking-wider ${loadTone[d.load] || "text-mist-500"}`}>{d.load}</span>
                )}
              </div>
            </>
          );
          const box = `flex min-h-[6.2rem] flex-col rounded-xl border border-ink-600 p-1.5 text-left sm:min-h-[7.5rem] sm:p-2 ${cls}`;
          if (missed) {
            return (
              <button key={d.date} type="button" onClick={() => openMissed(d)} className={`${box} hover:border-pulse`}>
                {inner}
              </button>
            );
          }
          return (
            <div key={d.date} className={box}>
              {inner}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-mist-500">
        A mai nap kerete aqua. Elmaradt edzésre koppintva áthelyezheted vagy átírhatod. A Garmin-megvan és a HRV/alvás
        könnyítés megmarad.
      </p>

      {picked ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-mist-100/40 p-4 sm:items-center">
          <button type="button" className="absolute inset-0" aria-label="Bezár" onClick={() => !busy && setPicked(null)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="missed-title"
            className="relative z-10 w-full max-w-lg rounded-2xl border border-ink-600 bg-ink-800 p-5 shadow-glow"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-pulse">Elmaradt edzés</p>
            <h4 id="missed-title" className="mt-1 text-lg font-medium">{picked.plannedTitle}</h4>
            <p className="mt-1 text-sm text-mist-400">
              {picked.day} · {picked.date} · {sportLabel[picked.sport] || picked.sport}
            </p>
            {mode === "idle" ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded-full bg-mist-100 px-4 py-2 text-sm font-semibold text-ink-800"
                  onClick={() => setMode("move")}
                >
                  Áthelyezés
                </button>
                <button
                  type="button"
                  className="rounded-full border border-ink-600 px-4 py-2 text-sm font-semibold"
                  onClick={() => setMode("rewrite")}
                >
                  Átírás
                </button>
                <button type="button" className="rounded-full px-4 py-2 text-sm text-mist-500" onClick={() => setPicked(null)}>
                  Mégse
                </button>
              </div>
            ) : null}
            {mode === "move" ? (
              <div className="mt-4">
                <p className="mb-2 text-sm text-mist-400">Hova tedd? A cél nappal helyet cserél.</p>
                <ul className="max-h-56 space-y-1 overflow-y-auto">
                  {targets.map((t) => (
                    <li key={t.date}>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => send({ action: "move", fromDate: picked.date, toDate: t.date })}
                        className="flex w-full items-center justify-between rounded-xl border border-ink-600 px-3 py-2 text-left text-sm hover:bg-ink-700 disabled:opacity-60"
                      >
                        <span>
                          {t.day} · {t.date}
                          {t.isToday ? " · ma" : ""}
                        </span>
                        <span className="text-mist-500">{t.plannedLoad === "pihenő" ? "pihenő" : t.plannedTitle}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {!targets.length ? <p className="text-sm text-mist-500">Nincs későbbi nap a tervben.</p> : null}
              </div>
            ) : null}
            {mode === "rewrite" ? (
              <form
                className="mt-4 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  send({ action: "rewrite", fromDate: picked.date, title, detail, sport, load });
                }}
              >
                <label className="block text-sm">
                  Cím
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
                    required
                  />
                </label>
                <label className="block text-sm">
                  Részlet
                  <textarea
                    value={detail}
                    onChange={(e) => setDetail(e.target.value)}
                    rows={3}
                    className="mt-1 w-full resize-none rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm">
                    Sport
                    <select
                      value={sport}
                      onChange={(e) => setSport(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
                    >
                      {SPORTS.map((s) => (
                        <option key={s} value={s}>
                          {sportLabel[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    Terhelés
                    <select
                      value={load}
                      onChange={(e) => setLoad(e.target.value as (typeof LOADS)[number])}
                      className="mt-1 w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm"
                    >
                      {LOADS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-full bg-mist-100 px-4 py-2 text-sm font-semibold text-ink-800 disabled:opacity-60"
                  >
                    Mentés
                  </button>
                  <button type="button" className="rounded-full px-4 py-2 text-sm text-mist-500" onClick={() => setMode("idle")}>
                    Vissza
                  </button>
                </div>
              </form>
            ) : null}
            {err ? <p className="mt-3 text-sm text-pulse">{err}</p> : null}
          </div>
        </div>
      ) : null}
    </Card>
  );
}
