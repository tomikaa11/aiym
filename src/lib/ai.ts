import { sql } from "./db";
import { asIso, formatDuration, formatKm, huNumber, sportLabel } from "./format";
import { parseGoal } from "./goal";
import { generatePlan } from "./plans";
import type { Activity, Daily, HrvDay, LoadPoint, Plan, Sleep, Snapshot } from "./types";

const DISCLAIMER =
  "Ez nem orvosi tanács. Az észrevételek edzésnapló-alapú megfigyelések; panasz, sérülés vagy betegség esetén fordulj orvoshoz.";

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
      day: asIso(a.start_time).slice(0, 10),
    })),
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

export async function writePlan(owner: string, snap: Snapshot, goalText: string): Promise<Plan> {
  const goal = parseGoal(goalText);
  const parsed = generatePlan(snap, goal);
  const summary = `${parsed.summary} ${DISCLAIMER}`;
  const id = `plan-${owner}-${Date.now()}`;
  await sql(
    `insert into training_plans (id, owner, title, summary, weeks, based_on, model)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [id, owner, parsed.title, summary, JSON.stringify(parsed.weeks), JSON.stringify({ snapshot: snap, goal }), "rules"],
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
