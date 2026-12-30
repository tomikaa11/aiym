import { sql } from "./db";
import { formatDuration, formatKm, huNumber, sportLabel } from "./format";
import type { Activity, Daily, HrvDay, LoadPoint, Plan, PlanWeek, Sleep } from "./types";

const DISCLAIMER =
  "Ez nem orvosi tanács. Az észrevételek edzésnapló-alapú megfigyelések; panasz, sérülés vagy betegség esetén fordulj orvoshoz.";

export type Snapshot = {
  ctl: number;
  atl: number;
  tsb: number;
  sleepAvg: number;
  sleepScore: number;
  hrv: number;
  hrvTrend: string;
  restHr: number;
  bb: number;
  steps: number;
  weekKm: number;
  sports: string[];
  recent: { title: string; sport: string; load: number | null; day: string }[];
};

export function snapshotFrom(
  dailies: Daily[],
  sleeps: Sleep[],
  hrv: HrvDay[],
  activities: Activity[],
  load: LoadPoint[],
): Snapshot {
  const last = load.at(-1);
  const last7d = dailies.slice(-7);
  const last7s = sleeps.slice(-7);
  const last7h = hrv.slice(-7);
  const last7a = activities.filter((a) => {
    const t = new Date(a.start_time).getTime();
    return t >= Date.now() - 7 * 86400000;
  });
  const sleepSec = last7s.map((s) => s.duration_sec || 0).filter(Boolean);
  const hrvNow = last7h.map((h) => h.last_night_avg || 0).filter(Boolean);
  const hrvPrev = hrv.slice(-14, -7).map((h) => h.last_night_avg || 0).filter(Boolean);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const hrvA = avg(hrvNow);
  const hrvB = avg(hrvPrev) || hrvA;
  return {
    ctl: last?.ctl ?? 0,
    atl: last?.atl ?? 0,
    tsb: last?.tsb ?? 0,
    sleepAvg: avg(sleepSec) / 3600,
    sleepScore: avg(last7s.map((s) => s.score || 0).filter(Boolean)),
    hrv: hrvA,
    hrvTrend: hrvA > hrvB + 2 ? "emelkedő" : hrvA < hrvB - 2 ? "csökkenő" : "stabil",
    restHr: avg(last7d.map((d) => d.rest_hr || 0).filter(Boolean)),
    bb: avg(last7d.map((d) => d.body_battery_high || 0).filter(Boolean)),
    steps: avg(last7d.map((d) => d.steps || 0).filter(Boolean)),
    weekKm: last7a.reduce((a, x) => a + (x.distance_m || 0), 0) / 1000,
    sports: [...new Set(last7a.map((a) => a.sport))],
    recent: last7a.slice(0, 8).map((a) => ({
      title: a.title,
      sport: sportLabel[a.sport] || a.sport,
      load: a.training_load,
      day: (a.start_time instanceof Date ? a.start_time.toISOString() : String(a.start_time)).slice(0, 10),
    })),
  };
}

function rulePlan(snap: Snapshot): { title: string; summary: string; weeks: PlanWeek[] } {
  const recovery = snap.tsb < -18 || snap.hrvTrend === "csökkenő" && snap.sleepAvg < 6.8;
  const build = snap.tsb > -8 && snap.sleepScore >= 75;
  const focus = recovery ? "Regeneráció és aerob alap" : build ? "Fejlesztő blokk a félmaratonhoz" : "Stabilizálás, minőségi kulcsedzések";
  const km = recovery ? snap.weekKm * 0.75 : build ? snap.weekKm * 1.08 : snap.weekKm;
  const weeks: PlanWeek[] = [1, 2, 3, 4].map((week) => {
    const vol = km * (week === 4 ? 0.7 : week === 3 ? 1.05 : 0.95 + week * 0.03);
    const longKm = Math.round(Math.min(22, Math.max(12, vol * 0.35)) * 10) / 10;
    return {
      week,
      focus:
        week === 4
          ? "Levezető hét, frissesség"
          : week === 1 && recovery
            ? "Alacsony terhelés, alvásvédelem"
            : "Futás + bringa + erő mix",
      days: [
        { day: "Hétfő", sport: "strength", title: "Erőnlét 40 perc", detail: "Guggolás, felhúzás, húzódzkodás, core. 3×6-8, kontrollált.", load: "közepes" },
        {
          day: "Kedd",
          sport: "run",
          title: recovery ? "Fartlek 8×1 perc" : "Intervall 6×800 m",
          detail: recovery
            ? "Z2 alap, rövid felgyorsítások. Pulzus a küszöb alatt."
            : "3 km bemelegítés, 6×800 m 5K tempó, 90 mp kocogás, 2 km levezetés.",
          load: recovery ? "könnyű" : "nehéz",
        },
        { day: "Szerda", sport: "cycle", title: "Z2 bringa 60–75 perc", detail: "Kötöttségoldás, kadencia 85–95. Beszélgetős tempó.", load: "könnyű" },
        {
          day: "Csütörtök",
          sport: "run",
          title: week === 4 ? "Sima 8 km" : "Küszöb 3×8 perc",
          detail: week === 4 ? "Laza, technikai fókusz." : "Küszöb környéke, 3 perc kocogás a sorozatok között.",
          load: week === 4 ? "könnyű" : "nehéz",
        },
        { day: "Péntek", sport: "strength", title: "Felsőtest + csípő", detail: "Vállstabilitás, egy lábas munka, 30–40 perc.", load: "könnyű" },
        {
          day: "Szombat",
          sport: "run",
          title: `Hosszú futás ${longKm} km`,
          detail: "Utolsó 20% maraton-tempó közeli, előtte Z2. Táplálkozás gyakorlás.",
          load: week === 4 ? "közepes" : "nehéz",
        },
        { day: "Vasárnap", sport: "walk", title: "Pihenő vagy 40 perc séta", detail: "Alvás 7.5+ óra. Ha Body Battery <40, teljes pihenő.", load: "pihenő" },
      ],
    };
  });
  return {
    title: `4 hetes terv — ${focus}`,
    summary: `Jelenlegi fitness (CTL) ${huNumber(snap.ctl, 0)}, fáradtság (ATL) ${huNumber(snap.atl, 0)}, forma (TSB) ${huNumber(snap.tsb, 1)}. HRV ${huNumber(snap.hrv, 0)} ms (${snap.hrvTrend}), alvás ${huNumber(snap.sleepAvg, 1)} óra. A terv futás/kerékpár/erő mix, metrikus egységekkel. ${DISCLAIMER}`,
    weeks,
  };
}

function ruleInsights(snap: Snapshot) {
  const items: { kind: string; title: string; body: string; severity: string }[] = [];
  if (snap.tsb < -20) {
    items.push({
      kind: "load",
      title: "Magas akut terhelés",
      body: `A TSB ${huNumber(snap.tsb, 1)} — a rövid távú terhelés (ATL) jóval a fitness (CTL) felett van. 2–3 nap Z2 / pihenő csökkenti a túledzettség kockázatát.`,
      severity: "warn",
    });
  } else if (snap.tsb > 10) {
    items.push({
      kind: "load",
      title: "Friss vagy, jöhet kulcsedzés",
      body: `TSB ${huNumber(snap.tsb, 1)}. A fitnessed ${huNumber(snap.ctl, 0)} körül stabil — ez jó ablak minőségi intervallhoz vagy tempóhoz.`,
      severity: "ok",
    });
  }
  if (snap.sleepAvg < 6.7) {
    items.push({
      kind: "sleep",
      title: "Az alvásidő rövid",
      body: `Az elmúlt hét átlaga ${huNumber(snap.sleepAvg, 1)} óra. Az adaptáció nagy része alvásban történik; 7.5 óra cél ésszerűbb, mint extra kilométer.`,
      severity: "warn",
    });
  } else {
    items.push({
      kind: "sleep",
      title: "Alvás tartja a regenerációt",
      body: `${huNumber(snap.sleepAvg, 1)} óra / éjjel, alvás-score ${huNumber(snap.sleepScore, 0)}. Ez jól támogatja a jelenlegi ${huNumber(snap.weekKm, 0)} km hetet.`,
      severity: "ok",
    });
  }
  if (snap.hrvTrend === "csökkenő") {
    items.push({
      kind: "hrv",
      title: "HRV lefelé kúszik",
      body: `Éjszakai HRV ${huNumber(snap.hrv, 0)} ms, trend csökkenő, nyugalmi pulzus ${huNumber(snap.restHr, 0)}. Ez gyakran terhelés + alváshiány kombináció — nem diagnózis, de a következő nehéz napot érdemes eltolni.`,
      severity: "warn",
    });
  }
  if (snap.bb < 55) {
    items.push({
      kind: "readiness",
      title: "Body Battery alacsonyabb tartomány",
      body: `Heti csúcsátlag ${huNumber(snap.bb, 0)}. A reggeli készültség javul, ha a hosszú edzés nem csúszik késő estére.`,
      severity: "info",
    });
  }
  items.push({
    kind: "disclaimer",
    title: "Nem orvosi tanács",
    body: DISCLAIMER,
    severity: "info",
  });
  return items;
}

export async function writePlan(owner: string, snap: Snapshot): Promise<Plan> {
  const parsed = rulePlan(snap);
  const id = `plan-${owner}-${Date.now()}`;
  await sql(
    `insert into training_plans (id, owner, title, summary, weeks, based_on, model)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [id, owner, parsed.title, parsed.summary, JSON.stringify(parsed.weeks), JSON.stringify(snap), "rules"],
  );
  const rows = await sql<Plan>("select * from training_plans where id = $1", [id]);
  return rows[0];
}

export async function writeInsights(owner: string, snap: Snapshot) {
  const items = ruleInsights(snap);
  await sql("delete from insights where owner = $1", [owner]);
  for (const it of items) {
    await sql(
      `insert into insights (id, owner, kind, title, body, severity, model)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [
        `ins-${owner}-${Math.random().toString(36).slice(2, 9)}`,
        owner,
        it.kind,
        it.title,
        it.body,
        it.severity,
        "rules",
      ],
    );
  }
  return sql("select * from insights where owner = $1 order by created_at desc", [owner]);
}

export function snapText(snap: Snapshot) {
  return `CTL ${huNumber(snap.ctl, 0)} · ATL ${huNumber(snap.atl, 0)} · TSB ${huNumber(snap.tsb, 1)} · alvás ${huNumber(snap.sleepAvg, 1)} h · HRV ${huNumber(snap.hrv, 0)} ms · ${formatKm(snap.weekKm * 1000)} / hét`;
}

export { DISCLAIMER, formatDuration };
