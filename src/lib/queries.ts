import { sql, withTransaction } from "./db";
import { generateDemo } from "./demo";
import { addDaysISO, asIso, todayISO } from "./format";
import { canUsePersonalKey, type GarminViewer } from "./garmin/bind";
import type {
  Activity,
  BodyComp,
  Daily,
  GarminAccount,
  HrvDay,
  Insight,
  LoadPoint,
  Plan,
  Race,
  Sleep,
} from "./types";

function n(v: unknown): number | null {
  if (v == null || v === "") return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
}

function dayStr(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v);
  return s.slice(0, 10);
}

export async function getAccount(owner: string, identity?: GarminViewer): Promise<GarminAccount | null> {
  const rows = await sql<{
    owner: string;
    mode: string;
    garmin_user_id: string | null;
    connected_at: string;
    last_sync_at: string | null;
    last_error: string | null;
    token_expires_at: string | null;
    personal_key_enc: string | null;
  }>(
    `select owner, mode, garmin_user_id, connected_at, last_sync_at, last_error, token_expires_at, personal_key_enc
     from garmin_accounts where owner = $1`,
    [owner],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    owner: r.owner,
    mode: r.mode,
    garmin_user_id: r.garmin_user_id,
    connected_at: r.connected_at,
    last_sync_at: r.last_sync_at ? asIso(r.last_sync_at) : null,
    last_error: r.last_error,
    token_expires_at: r.token_expires_at ? asIso(r.token_expires_at) : null,
    has_personal_key: await canUsePersonalKey(owner, identity),
  };
}

export async function listActivities(owner: string, limit = 80): Promise<Activity[]> {
  const rows = await sql<Activity>(
    `select id, owner, source, garmin_id, sport, title, start_time, duration_sec, distance_m, calories,
            avg_hr, max_hr, elevation_gain_m, te_aerobic, te_anaerobic, training_load, cadence, power,
            is_race, race_name, notes, samples, polyline
     from activities where owner = $1 order by start_time desc limit $2`,
    [owner, limit],
  );
  return rows.map((a) => ({ ...a, start_time: asIso(a.start_time) }));
}

export async function getActivity(owner: string, id: string): Promise<Activity | null> {
  const rows = await sql<Activity>(
    `select id, owner, source, garmin_id, sport, title, start_time, duration_sec, distance_m, calories,
            avg_hr, max_hr, elevation_gain_m, te_aerobic, te_anaerobic, training_load, cadence, power,
            is_race, race_name, notes, samples, polyline
     from activities where owner = $1 and id = $2`,
    [owner, id],
  );
  const a = rows[0];
  if (!a) return null;
  return {
    ...a,
    start_time: asIso(a.start_time),
    samples: typeof a.samples === "string" ? JSON.parse(a.samples) : a.samples,
    polyline: typeof a.polyline === "string" ? JSON.parse(a.polyline) : a.polyline,
  };
}

export async function listDailies(owner: string, days = 90): Promise<Daily[]> {
  const from = addDaysISO(todayISO(), -(days - 1));
  const rows = await sql<Daily>(
    `select * from dailies where owner = $1 and day >= $2 order by day asc`,
    [owner, from],
  );
  return rows.map((r) => ({
    ...r,
    day: dayStr(r.day),
    metrics:
      r.metrics && typeof r.metrics === "string"
        ? (JSON.parse(r.metrics) as Record<string, unknown>)
        : ((r.metrics as Record<string, unknown> | null) ?? null),
  }));
}

export async function listSleeps(owner: string, days = 90): Promise<Sleep[]> {
  const from = addDaysISO(todayISO(), -(days - 1));
  const rows = await sql<Sleep>(
    `select * from sleeps where owner = $1 and day >= $2 order by day asc`,
    [owner, from],
  );
  return rows.map((r) => ({ ...r, day: dayStr(r.day) }));
}

export async function listHrv(owner: string, days = 90): Promise<HrvDay[]> {
  const from = addDaysISO(todayISO(), -(days - 1));
  const rows = await sql<HrvDay>(
    `select * from hrv_days where owner = $1 and day >= $2 order by day asc`,
    [owner, from],
  );
  return rows.map((r) => ({ ...r, day: dayStr(r.day) }));
}

export async function listBody(owner: string): Promise<BodyComp[]> {
  return sql<BodyComp>(
    `select * from body_comp where owner = $1 order by measured_at desc limit 80`,
    [owner],
  );
}

export async function listRaces(owner: string): Promise<Race[]> {
  const rows = await sql<Race>(
    `select * from races where owner = $1 order by race_date desc`,
    [owner],
  );
  return rows.map((r) => ({ ...r, race_date: dayStr(r.race_date) }));
}

function parsePlanRow(p: Plan): Plan {
  if (typeof p.weeks === "string") {
    try {
      p.weeks = JSON.parse(p.weeks) as Plan["weeks"];
    } catch {
      p.weeks = [];
    }
  }
  if (typeof p.based_on === "string") {
    try {
      p.based_on = JSON.parse(p.based_on) as Plan["based_on"];
    } catch {
      p.based_on = null;
    }
  }
  return p;
}

export function isManualPlan(plan: Plan | null | undefined) {
  if (!plan?.based_on || typeof plan.based_on !== "object") return false;
  return (plan.based_on as { manual?: boolean }).manual === true;
}

export async function latestPlan(owner: string): Promise<Plan | null> {
  const rows = await sql<Plan>(
    `select * from training_plans where owner = $1 order by created_at desc limit 1`,
    [owner],
  );
  return rows[0] ? parsePlanRow(rows[0]) : null;
}

export async function getPlan(owner: string, id: string): Promise<Plan | null> {
  const rows = await sql<Plan>("select * from training_plans where id = $1 and owner = $2", [id, owner]);
  return rows[0] ? parsePlanRow(rows[0]) : null;
}

export async function listPlanPair(owner: string): Promise<{ generated: Plan | null; manual: Plan | null }> {
  const rows = await sql<Plan>(
    `select * from training_plans where owner = $1 order by created_at desc limit 40`,
    [owner],
  );
  let generated: Plan | null = null;
  let manual: Plan | null = null;
  for (const raw of rows) {
    const p = parsePlanRow(raw);
    if (isManualPlan(p)) {
      if (!manual) manual = p;
    } else if (!generated) {
      generated = p;
    }
    if (generated && manual) break;
  }
  return { generated, manual };
}

export async function savePlanWeeks(owner: string, id: string, weeks: Plan["weeks"]): Promise<Plan | null> {
  await sql("update training_plans set weeks = $3 where id = $1 and owner = $2", [
    id,
    owner,
    JSON.stringify(weeks),
  ]);
  return getPlan(owner, id);
}

export async function writeManualPlan(
  owner: string,
  input: { title: string; summary: string; weeks: Plan["weeks"] },
): Promise<Plan> {
  const { manual } = await listPlanPair(owner);
  const title = input.title.trim() || "Saját edzésterv";
  const summary = input.summary.trim() || "Kézzel megadott 4 hetes terv.";
  const based = JSON.stringify({ manual: true });
  const weeks = JSON.stringify(input.weeks);
  if (manual) {
    await sql(
      `update training_plans set title = $3, summary = $4, weeks = $5, based_on = $6, model = 'manual'
       where id = $1 and owner = $2`,
      [manual.id, owner, title, summary, weeks, based],
    );
    const saved = await getPlan(owner, manual.id);
    if (!saved) throw new Error("A saját terv mentése nem sikerült.");
    return saved;
  }
  const id = `plan-manual-${owner}-${Date.now()}`;
  await sql(
    `insert into training_plans (id, owner, title, summary, weeks, based_on, model)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [id, owner, title, summary, weeks, based, "manual"],
  );
  const saved = await getPlan(owner, id);
  if (!saved) throw new Error("A saját terv mentése nem sikerült.");
  return saved;
}

export async function listInsights(owner: string): Promise<Insight[]> {
  return sql<Insight>(
    `select * from insights where owner = $1 order by created_at desc limit 20`,
    [owner],
  );
}

export async function trainingLoadSeries(owner: string, days = 42): Promise<LoadPoint[]> {
  const from = addDaysISO(todayISO(), -(days - 1));
  const acts = await sql<{ day: string; load: string }>(
    `select start_time::date as day, coalesce(sum(training_load),0)::text as load
     from activities where owner = $1 and start_time >= $2::date
     group by 1 order by 1`,
    [owner, from],
  );
  const byDay = new Map(acts.map((a) => [dayStr(a.day), Number(a.load)]));
  const out: LoadPoint[] = [];
  let ctl = 45;
  let atl = 45;
  for (let i = 0; i < days; i++) {
    const day = addDaysISO(from, i);
    const load = byDay.get(day) ?? 0;
    ctl = ctl + (load - ctl) / 42;
    atl = atl + (load - atl) / 7;
    out.push({ day, load, ctl, atl, tsb: ctl - atl });
  }
  return out;
}

export async function counts(owner: string) {
  const [a, d, s] = await Promise.all([
    sql<{ n: string }>("select count(*)::text n from activities where owner = $1", [owner]),
    sql<{ n: string }>("select count(*)::text n from dailies where owner = $1", [owner]),
    sql<{ n: string }>("select count(*)::text n from sleeps where owner = $1", [owner]),
  ]);
  return { activities: Number(a[0]?.n ?? 0), days: Number(d[0]?.n ?? 0), sleeps: Number(s[0]?.n ?? 0) };
}

export async function seedDemo(owner: string) {
  const demo = generateDemo(owner);
  const raceIds = demo.races.map((r) => r.id);
  await withTransaction(async (q) => {
  await q("delete from activities where owner = $1 and source = $2", [owner, "demo"]);
  await q("delete from dailies where owner = $1 and source = $2", [owner, "demo"]);
  await q("delete from sleeps where owner = $1 and source = $2", [owner, "demo"]);
  await q("delete from hrv_days where owner = $1 and source = $2", [owner, "demo"]);
  await q("delete from heart_rate_days where owner = $1 and source = $2", [owner, "demo"]);
  await q("delete from body_battery_days where owner = $1 and source = $2", [owner, "demo"]);
  await q("delete from body_comp where owner = $1 and source = $2", [owner, "demo"]);
  if (raceIds.length) {
    await q("delete from races where owner = $1 and id = any($2::text[])", [owner, raceIds]);
  }

  for (const a of demo.activities) {
    await q(
      `insert into activities (
        id, owner, source, garmin_id, sport, title, start_time, duration_sec, distance_m, calories,
        avg_hr, max_hr, elevation_gain_m, te_aerobic, te_anaerobic, training_load, cadence, power,
        is_race, race_name, notes, samples, polyline
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
      on conflict (id) do nothing`,
      [
        a.id, owner, "demo", a.garmin_id, a.sport, a.title, a.start_time, a.duration_sec, a.distance_m,
        a.calories, a.avg_hr, a.max_hr, a.elevation_gain_m, a.te_aerobic, a.te_anaerobic, a.training_load,
        a.cadence, a.power, a.is_race, a.race_name, a.notes, JSON.stringify(a.samples), JSON.stringify(a.polyline),
      ],
    );
  }
  for (const d of demo.dailies) {
    await q(
      `insert into dailies (
        id, owner, day, source, steps, floors, distance_m, calories_active, calories_bmr,
        intensity_moderate, intensity_vigorous, rest_hr, avg_hr, max_hr, avg_stress, max_stress,
        body_battery_high, body_battery_low, body_battery_charged, body_battery_drained,
        spo2_avg, respiration_avg, hydration_ml, vo2max, fitness_age, training_load_balance
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)
      on conflict (owner, day) do update set
        steps = excluded.steps, rest_hr = excluded.rest_hr, avg_stress = excluded.avg_stress,
        body_battery_high = excluded.body_battery_high, body_battery_low = excluded.body_battery_low,
        spo2_avg = excluded.spo2_avg, hydration_ml = excluded.hydration_ml, vo2max = excluded.vo2max,
        source = excluded.source`,
      [
        d.id, owner, d.day, "demo", d.steps, d.floors, d.distance_m, d.calories_active, d.calories_bmr,
        d.intensity_moderate, d.intensity_vigorous, d.rest_hr, d.avg_hr, d.max_hr, d.avg_stress, d.max_stress,
        d.body_battery_high, d.body_battery_low, d.body_battery_charged, d.body_battery_drained,
        d.spo2_avg, d.respiration_avg, d.hydration_ml, d.vo2max, d.fitness_age, d.training_load_balance,
      ],
    );
  }
  for (const s of demo.sleeps) {
    await q(
      `insert into sleeps (
        id, owner, day, source, start_time, duration_sec, score, deep_sec, light_sec, rem_sec, awake_sec,
        avg_spo2, avg_respiration, avg_hr, restlessness, stages
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
      on conflict (owner, day) do update set score = excluded.score, duration_sec = excluded.duration_sec, stages = excluded.stages`,
      [
        s.id, owner, s.day, "demo", s.start_time, s.duration_sec, s.score, s.deep_sec, s.light_sec, s.rem_sec,
        s.awake_sec, s.avg_spo2, s.avg_respiration, s.avg_hr, s.restlessness, JSON.stringify(s.stages),
      ],
    );
  }
  for (const h of demo.hrv) {
    await q(
      `insert into hrv_days (id, owner, day, source, last_night_avg, weekly_avg, status, balance, samples)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (owner, day) do update set last_night_avg = excluded.last_night_avg, status = excluded.status`,
      [h.id, owner, h.day, "demo", h.last_night_avg, h.weekly_avg, h.status, h.balance, JSON.stringify(h.samples)],
    );
  }
  for (const h of demo.hr) {
    await q(
      `insert into heart_rate_days (id, owner, day, source, resting, max, samples)
       values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (owner, day) do update set resting = excluded.resting, samples = excluded.samples`,
      [h.id, owner, h.day, "demo", h.resting, h.max, JSON.stringify(h.samples)],
    );
  }
  for (const b of demo.bb) {
    await q(
      `insert into body_battery_days (id, owner, day, source, charged, drained, high, low, samples)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (owner, day) do update set high = excluded.high, low = excluded.low, samples = excluded.samples`,
      [b.id, owner, b.day, "demo", b.charged, b.drained, b.high, b.low, JSON.stringify(b.samples)],
    );
  }
  for (const b of demo.body) {
    await q(
      `insert into body_comp (id, owner, measured_at, source, weight_kg, bmi, body_fat, muscle_mass_kg, bone_mass_kg, body_water)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       on conflict (owner, measured_at) do nothing`,
      [b.id, owner, b.measured_at, "demo", b.weight_kg, b.bmi, b.body_fat, b.muscle_mass_kg, b.bone_mass_kg, b.body_water],
    );
  }
  for (const r of demo.races) {
    await q(
      `insert into races (id, owner, name, race_date, sport, distance_m, goal_sec, result_sec, status, notes)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       on conflict (id) do nothing`,
      [r.id, owner, r.name, r.race_date, r.sport, r.distance_m, r.goal_sec, r.result_sec, r.status, r.notes],
    );
  }
  });
  return counts(owner);
}

export async function ensureDemo(owner: string) {
  const c = await counts(owner);
  if (c.days === 0 && c.activities === 0) {
    await seedDemo(owner);
    return { seeded: true, ...(await counts(owner)) };
  }
  return { seeded: false, ...c };
}

export { n };
