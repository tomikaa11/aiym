import { addDaysISO, todayISO } from "./format";
import type { HrSample, LatLon, SleepStage } from "./types";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

function jitter(rng: () => number, n: number, spread: number) {
  return n + (rng() - 0.5) * 2 * spread;
}

function id(prefix: string, day: string, extra = "") {
  return `${prefix}-${day}${extra ? "-" + extra : ""}`;
}

const MARGIT: LatLon[] = (() => {
  const pts: LatLon[] = [];
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * Math.PI * 2;
    pts.push({
      lat: 47.5275 + Math.sin(a) * 0.012,
      lon: 19.0468 + Math.cos(a) * 0.0048,
    });
  }
  return pts;
})();

export type DemoBundle = {
  activities: Record<string, unknown>[];
  dailies: Record<string, unknown>[];
  sleeps: Record<string, unknown>[];
  hrv: Record<string, unknown>[];
  hr: Record<string, unknown>[];
  bb: Record<string, unknown>[];
  body: Record<string, unknown>[];
  races: Record<string, unknown>[];
};

export function generateDemo(owner: string, asOf = todayISO()): DemoBundle {
  const rng = mulberry32(20261230);
  const days = 90;
  const start = addDaysISO(asOf, -(days - 1));
  const activities: Record<string, unknown>[] = [];
  const dailies: Record<string, unknown>[] = [];
  const sleeps: Record<string, unknown>[] = [];
  const hrv: Record<string, unknown>[] = [];
  const hr: Record<string, unknown>[] = [];
  const bb: Record<string, unknown>[] = [];
  const body: Record<string, unknown>[] = [];

  let ctl = 48;
  let weight = 76.4;
  let vo2 = 51.2;
  let hrvBase = 48;

  for (let i = 0; i < days; i++) {
    const day = addDaysISO(start, i);
    const dow = new Date(day + "T12:00:00Z").getUTCDay();
    const week = Math.floor(i / 7);
    const phase = week < 4 ? "base" : week < 8 ? "build" : week < 11 ? "peak" : "taper";
    const hardBoost = phase === "peak" ? 1.18 : phase === "build" ? 1.08 : phase === "taper" ? 0.82 : 1;
    const yesterdayHard = i > 0 && activities.at(-1)?.sport === "run" && Number(activities.at(-1)?.training_load) > 90;

    const planned = planDay(dow, phase, i);
    let dayLoad = 0;

    for (const sess of planned) {
      const act = makeActivity(owner, day, sess, hardBoost, rng, i);
      activities.push(act);
      dayLoad += Number(act.training_load) || 0;
    }

    ctl = ctl * 0.97 + dayLoad * 0.03;
    const atl = dayLoad * 0.15 + ctl * 0.2;
    const tsb = ctl - atl;
    const sleepPenalty = yesterdayHard ? 8 : 0;
    const score = clamp(jitter(rng, 82 - sleepPenalty + (phase === "taper" ? 6 : 0), 7), 58, 98);
    const totalSleep = clamp(jitter(rng, 7.35 * 3600 - sleepPenalty * 40, 1800), 5.4 * 3600, 8.8 * 3600);
    const deep = totalSleep * jitter(rng, 0.18, 0.03);
    const rem = totalSleep * jitter(rng, 0.22, 0.03);
    const awake = totalSleep * jitter(rng, 0.07, 0.02);
    const light = totalSleep - deep - rem - awake;
    const hrvNight = clamp(jitter(rng, hrvBase - (yesterdayHard ? 7 : 0) + (score - 75) * 0.25, 4), 28, 78);
    hrvBase = hrvBase * 0.92 + hrvNight * 0.08;
    const restHr = clamp(Math.round(jitter(rng, 51 + (yesterdayHard ? 3 : 0) - (score - 80) * 0.08, 2)), 45, 62);
    const bbHigh = clamp(Math.round(jitter(rng, 78 + (score - 75) * 0.4 - dayLoad * 0.08, 8)), 35, 100);
    const bbLow = clamp(Math.round(bbHigh - jitter(rng, 42 + dayLoad * 0.12, 8)), 5, bbHigh - 8);
    const steps = Math.round(
      jitter(rng, 8200 + dayLoad * 28 + (dow === 0 || dow === 6 ? 1800 : 0), 1400),
    );
    const stress = clamp(Math.round(jitter(rng, 28 + dayLoad * 0.12 + (yesterdayHard ? 6 : 0), 7)), 12, 72);

    dailies.push({
      id: id("day", day),
      owner,
      day,
      source: "demo",
      steps,
      floors: Math.round(jitter(rng, 12 + (dow === 6 ? 8 : 0), 4)),
      distance_m: steps * 0.76,
      calories_active: Math.round(380 + dayLoad * 4.2 + steps * 0.03),
      calories_bmr: Math.round(jitter(rng, 1680, 40)),
      intensity_moderate: Math.round(clamp(jitter(rng, 28 + dayLoad * 0.2, 10), 0, 90)),
      intensity_vigorous: Math.round(clamp(dayLoad > 40 ? jitter(rng, 18, 8) : jitter(rng, 4, 4), 0, 60)),
      rest_hr: restHr,
      avg_hr: restHr + 18 + Math.round(dayLoad * 0.12),
      max_hr: dayLoad > 80 ? 178 + Math.round(rng() * 8) : 128 + Math.round(rng() * 20),
      avg_stress: stress,
      max_stress: clamp(stress + Math.round(jitter(rng, 28, 10)), stress + 5, 99),
      body_battery_high: bbHigh,
      body_battery_low: bbLow,
      body_battery_charged: clamp(Math.round(jitter(rng, 38 + (score - 70) * 0.5, 8)), 8, 80),
      body_battery_drained: clamp(Math.round(jitter(rng, 28 + dayLoad * 0.15, 8)), 8, 80),
      spo2_avg: clamp(Math.round(jitter(rng, 96.4, 1.1)), 93, 99),
      respiration_avg: Number(jitter(rng, 14.2 + (stress - 25) * 0.04, 0.8).toFixed(1)),
      hydration_ml: Math.round(jitter(rng, 2100 + dayLoad * 8, 350)),
      vo2max: Number((vo2 + (week - 6) * 0.08).toFixed(1)),
      fitness_age: 34,
      training_load_balance: Number((tsb / 10).toFixed(2)),
    });

    sleeps.push({
      id: id("sleep", day),
      owner,
      day,
      source: "demo",
      start_time: new Date(`${day}T21:48:00+01:00`).toISOString(),
      duration_sec: Math.round(totalSleep),
      score: Math.round(score),
      deep_sec: Math.round(deep),
      light_sec: Math.round(light),
      rem_sec: Math.round(rem),
      awake_sec: Math.round(awake),
      avg_spo2: 95 + Math.round(rng() * 2),
      avg_respiration: Number(jitter(rng, 13.8, 0.6).toFixed(1)),
      avg_hr: restHr - 2,
      restlessness: Number(jitter(rng, 0.9 + (yesterdayHard ? 0.4 : 0), 0.3).toFixed(2)),
      stages: i >= days - 14 ? sleepStages(totalSleep, rng) : null,
    });

    hrv.push({
      id: id("hrv", day),
      owner,
      day,
      source: "demo",
      last_night_avg: Math.round(hrvNight),
      weekly_avg: Math.round(hrvBase),
      status: hrvNight >= hrvBase + 3 ? "balanced" : hrvNight < hrvBase - 6 ? "unbalanced" : "balanced",
      balance: Number(((hrvNight - 28) / 50).toFixed(2)),
      samples: i >= days - 7 ? hrvSamples(rng, hrvNight) : null,
    });

    hr.push({
      id: id("hr", day),
      owner,
      day,
      source: "demo",
      resting: restHr,
      max: dayLoad > 80 ? 182 : 138,
      samples: i >= days - 3 ? dayHrSamples(rng, restHr, dayLoad) : null,
    });

    bb.push({
      id: id("bb", day),
      owner,
      day,
      source: "demo",
      charged: clamp(Math.round(jitter(rng, 38, 8)), 8, 80),
      drained: clamp(Math.round(jitter(rng, 30 + dayLoad * 0.1, 8)), 8, 80),
      high: bbHigh,
      low: bbLow,
      samples: i >= days - 3 ? bbSamples(rng, bbHigh, bbLow) : null,
    });

    if (dow === 1 || i === days - 1) {
      weight = Number(jitter(rng, weight - 0.015, 0.18).toFixed(1));
      body.push({
        id: id("body", day),
        owner,
        measured_at: `${day}T07:12:00+01:00`,
        source: "demo",
        weight_kg: weight,
        bmi: Number((weight / (1.78 * 1.78)).toFixed(1)),
        body_fat: Number(jitter(rng, 16.8, 0.4).toFixed(1)),
        muscle_mass_kg: Number(jitter(rng, 38.4, 0.2).toFixed(1)),
        bone_mass_kg: 3.4,
        body_water: Number(jitter(rng, 58.2, 0.6).toFixed(1)),
      });
    }

    vo2 = Number((51.2 + week * 0.07).toFixed(1));
  }

  const races = [
    {
      id: `race-${owner}-bp-fel-2026`,
      owner,
      name: "Wizz Air Budapest Félmaraton",
      race_date: "2026-09-13",
      sport: "run",
      distance_m: 21097,
      goal_sec: 1 * 3600 + 42 * 60,
      result_sec: 1 * 3600 + 44 * 60 + 18,
      status: "done",
      notes: "Meleg nap, 15. km-től izomláz. Cél: következőn 1:40.",
    },
    {
      id: `race-${owner}-vivicitta-2027`,
      owner,
      name: "Telekom Vivicittá Félmaraton",
      race_date: "2027-04-11",
      sport: "run",
      distance_m: 21097,
      goal_sec: 1 * 3600 + 40 * 60,
      result_sec: null,
      status: "planned",
      notes: "Főverseny. Alapozás után 8 hetes specifikus blokk.",
    },
    {
      id: `race-${owner}-normafa-10`,
      owner,
      name: "Normafa 10 km",
      race_date: addDaysISO(asOf, -22),
      sport: "run",
      distance_m: 10000,
      goal_sec: 46 * 60,
      result_sec: 45 * 60 + 41,
      status: "done",
      notes: "Emelkedős, jó tempóérzet.",
    },
  ];

  const raceAct = activities.find(
    (a) => a.sport === "run" && String(a.start_time).startsWith(addDaysISO(asOf, -22)),
  );
  if (raceAct) {
    raceAct.is_race = true;
    raceAct.race_name = "Normafa 10 km";
    raceAct.title = "Normafa 10 km — verseny";
    raceAct.distance_m = 10020;
    raceAct.duration_sec = 45 * 60 + 41;
  }

  return { activities, dailies, sleeps, hrv, hr, bb, body, races };
}

type Sess = { sport: string; title: string; minutes: number; km?: number; load: number; hr: number };

function planDay(dow: number, phase: string, i: number): Sess[] {
  const peak = phase === "peak" ? 1.12 : phase === "taper" ? 0.75 : 1;
  if (dow === 1) return [{ sport: "strength", title: "Erőnlét — guggolás és húzódzkodás", minutes: 48, load: 42, hr: 118 }];
  if (dow === 2)
    return [
      {
        sport: "run",
        title: phase === "peak" ? "Intervall 8×400 m" : "Intervall 6×800 m",
        minutes: Math.round(52 * peak),
        km: 9.4 * peak,
        load: Math.round(95 * peak),
        hr: 162,
      },
    ];
  if (dow === 3) return [{ sport: "strength", title: "Felsőtest + core", minutes: 40, load: 36, hr: 112 }];
  if (dow === 4)
    return [
      {
        sport: "run",
        title: phase === "base" ? "Tempó 6 km" : "Küszöb 3×8 perc",
        minutes: Math.round(58 * peak),
        km: 11.2 * peak,
        load: Math.round(108 * peak),
        hr: 158,
      },
    ];
  if (dow === 5) {
    if (i % 14 === 11) return [{ sport: "walk", title: "Regeneráló séta", minutes: 42, km: 4.6, load: 18, hr: 98 }];
    return [];
  }
  if (dow === 6)
    return [
      {
        sport: "run",
        title: phase === "taper" ? "Hosszú futás 14 km" : "Hosszú futás",
        minutes: Math.round((phase === "peak" ? 110 : 95) * peak),
        km: (phase === "peak" ? 22 : phase === "taper" ? 14 : 18) * (phase === "base" ? 0.9 : 1),
        load: Math.round(125 * peak),
        hr: 148,
      },
    ];
  if (i % 2 === 0)
    return [{ sport: "cycle", title: "Könnyű bringa — Margitsziget", minutes: 75, km: 28, load: 55, hr: 128 }];
  return [{ sport: "run", title: "Laza regeneráló futás", minutes: 38, km: 6.5, load: 32, hr: 132 }];
}

function makeActivity(
  owner: string,
  day: string,
  sess: Sess,
  boost: number,
  rng: () => number,
  i: number,
) {
  const duration = Math.round(sess.minutes * 60 * jitter(rng, 1, 0.04));
  const distance = sess.km ? sess.km * 1000 * jitter(rng, 1, 0.03) : null;
  const startHour = sess.sport === "strength" ? 18 : sess.title.includes("Hosszú") ? 8 : 6;
  const start = new Date(`${day}T${String(startHour).padStart(2, "0")}:${String(12 + Math.floor(rng() * 20)).padStart(2, "0")}:00+01:00`);
  const detailed = i >= 90 - 10 && (sess.sport === "run" || sess.sport === "cycle");
  return {
    id: id("act", day, sess.sport + String(startHour)),
    owner,
    source: "demo",
    garmin_id: null,
    sport: sess.sport,
    title: sess.title,
    start_time: start.toISOString(),
    duration_sec: duration,
    distance_m: distance,
    calories: Math.round((sess.minutes * (sess.sport === "strength" ? 7.2 : 11.4)) * jitter(rng, 1, 0.08)),
    avg_hr: Math.round(jitter(rng, sess.hr, 4)),
    max_hr: Math.round(sess.hr + 18 + rng() * 10),
    elevation_gain_m: sess.sport === "run" ? Math.round(jitter(rng, sess.km ? sess.km * 6 : 40, 12)) : sess.sport === "cycle" ? 86 : 12,
    te_aerobic: Number(clamp(sess.load / 40, 1.2, 5).toFixed(1)),
    te_anaerobic: sess.title.includes("Intervall") ? Number(jitter(rng, 2.4, 0.4).toFixed(1)) : Number(jitter(rng, 0.6, 0.3).toFixed(1)),
    training_load: Math.round(sess.load * boost * jitter(rng, 1, 0.06)),
    cadence: sess.sport === "run" ? Math.round(jitter(rng, 174, 4)) : sess.sport === "cycle" ? 88 : null,
    power: sess.sport === "cycle" ? Math.round(jitter(rng, 198, 18)) : null,
    is_race: false,
    race_name: null,
    notes: null,
    samples: detailed ? hrCourse(duration, sess.hr, rng) : null,
    polyline: detailed && sess.sport === "run" ? MARGIT : null,
  };
}

function hrCourse(duration: number, avg: number, rng: () => number): HrSample[] {
  const step = 15;
  const out: HrSample[] = [];
  for (let t = 0; t <= duration; t += step) {
    const p = t / duration;
    const warmup = p < 0.08 ? p / 0.08 : 1;
    const kick = p > 0.9 ? 1.08 : 1;
    out.push({
      t,
      hr: Math.round(clamp((avg - 22) * (1 - warmup) + avg * warmup * kick + (rng() - 0.5) * 6, 90, 190)),
    });
  }
  return out;
}

function sleepStages(total: number, rng: () => number): SleepStage[] {
  const seq: SleepStage["stage"][] = [
    "light",
    "deep",
    "deep",
    "light",
    "rem",
    "light",
    "deep",
    "light",
    "rem",
    "light",
    "rem",
    "awake",
    "light",
    "rem",
  ];
  let t = 0;
  const out: SleepStage[] = [];
  for (const stage of seq) {
    const dur = Math.round((total / seq.length) * jitter(rng, 1, 0.25));
    out.push({ t, stage, dur });
    t += dur;
  }
  return out;
}

function hrvSamples(rng: () => number, avg: number) {
  return Array.from({ length: 12 }, (_, i) => ({
    t: i * 300,
    rmssd: Math.round(clamp(avg + Math.sin(i / 2) * 4 + (rng() - 0.5) * 6, 20, 90)),
  }));
}

function dayHrSamples(rng: () => number, rest: number, load: number) {
  return Array.from({ length: 24 * 4 }, (_, i) => {
    const hour = i / 4;
    const work = hour >= 7 && hour <= 18 ? 18 + (load > 50 && hour >= 6 && hour <= 8 ? 40 : 0) : 0;
    return { t: i * 15 * 60, hr: Math.round(clamp(rest + work + (rng() - 0.5) * 8, 44, 175)) };
  });
}

function bbSamples(rng: () => number, high: number, low: number) {
  return Array.from({ length: 48 }, (_, i) => {
    const hour = i / 2;
    let v: number;
    if (hour < 6) v = high - 4 + hour;
    else if (hour < 22) v = high - ((hour - 6) / 16) * (high - low);
    else v = low + ((hour - 22) / 2) * 8;
    return { t: i * 30 * 60, v: Math.round(clamp(v + (rng() - 0.5) * 3, 1, 100)) };
  });
}
