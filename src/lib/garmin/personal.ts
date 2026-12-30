import { sql } from "../db";
import { addDaysISO, mapSport, todayISO } from "../format";
import { canUsePersonalKey } from "./bind";
import { garminPersonalKey } from "./config";

const BASE = "https://personal.connectapi.garmin.com";
const TOKEN_URL = `${BASE}/personalapitoken-service/personal-api/personal-api-key/token`;

export type Token = { access: string; exp: number };

function decodeExp(jwt: string): number {
  const part = jwt.split(".")[1];
  if (!part) return Math.floor(Date.now() / 1000) + 23 * 3600;
  const json = JSON.parse(Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")) as {
    exp?: number;
  };
  return json.exp ?? Math.floor(Date.now() / 1000) + 23 * 3600;
}

export async function resolvePersonalKey(owner?: string, identity?: Parameters<typeof canUsePersonalKey>[1]): Promise<string | null> {
  const env = garminPersonalKey();
  if (!env) return null;
  if (!owner) return null;
  if (!(await canUsePersonalKey(owner, identity))) return null;
  return env;
}

export async function obtainToken(apiKey: string): Promise<Token> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { Authorization: `ApiKey ${apiKey}`, Accept: "application/json, text/plain" },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Garmin token hiba (${res.status}): ${text.slice(0, 180)}`);
  }
  let access = text.trim();
  try {
    const json = JSON.parse(text) as { access_token?: string };
    if (json.access_token) access = json.access_token;
  } catch {
    access = text.trim().replace(/^"|"$/g, "");
  }
  if (!access || access.split(".").length < 2) {
    throw new Error("A Garmin token válasz nem JWT.");
  }
  return { access, exp: decodeExp(access) };
}

async function gget(token: string, path: string, params?: Record<string, string>) {
  const url = new URL(path.startsWith("http") ? path : BASE + path);
  if (params) {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  }
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  const text = await res.text();
  if (res.status === 404 || res.status === 400 || res.status === 403) return null;
  if (!res.ok) {
    const err = new Error(`Garmin ${res.status} ${path}: ${text.slice(0, 200)}`) as Error & {
      status: number;
    };
    err.status = res.status;
    throw err;
  }
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function chunks(from: string, to: string, size: number) {
  const out: [string, string][] = [];
  let cur = from;
  while (cur <= to) {
    let end = addDaysISO(cur, size - 1);
    if (end > to) end = to;
    out.push([cur, end]);
    cur = addDaysISO(end, 1);
  }
  return out;
}

function asArr(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v as Record<string, unknown>[];
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of [
      "entries",
      "itemList",
      "summaries",
      "values",
      "calendarDates",
      "DailySummaries",
      "dailySleepDtoMap",
    ]) {
      if (Array.isArray(o[k])) return o[k] as Record<string, unknown>[];
    }
    const firstArr = Object.values(o).find((x) => Array.isArray(x));
    if (Array.isArray(firstArr) && firstArr.every((x) => x && typeof x === "object")) {
      return firstArr as Record<string, unknown>[];
    }
    return [o];
  }
  return [];
}

function num(v: unknown): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function nestedKey(v: unknown): string {
  if (v && typeof v === "object" && "typeKey" in v) {
    return String((v as { typeKey?: string }).typeKey || "");
  }
  return String(v || "");
}

function secMin(v: unknown) {
  const n = num(v);
  return n == null ? null : Math.round(n / 60);
}

function dailyMetrics(row: Record<string, unknown>) {
  return {
    step_goal: num(row.dailyStepGoal),
    sedentary_min: secMin(row.sedentarySeconds),
    active_min: secMin(row.activeSeconds),
    highly_active_min: secMin(row.highlyActiveSeconds),
    calories_total: num(row.wellnessKilocalories ?? row.totalKilocalories),
    min_hr: num(row.minHeartRate),
    hydration_goal_ml: num(row.hydrationGoalInML),
    sweat_ml: num(row.sweatLossInML),
    stress_qualifier: row.stressQualifier ? String(row.stressQualifier) : null,
  };
}

export async function pullPersonal(owner: string, token: string, days = 28) {
  const to = todayISO();
  const from = addDaysISO(to, -(days - 1));
  const notes: string[] = [];
  const safe = async (label: string, fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      notes.push(`${label}: ${e instanceof Error ? e.message : "hiba"}`);
    }
  };

  await safe("profil", async () => {
    const profile = await gget(token, "/userprofile-service/userprofile/settings");
    if (profile && typeof profile === "object") {
      const p = profile as Record<string, unknown>;
      await sql(
        `insert into garmin_accounts (owner, mode, garmin_user_id, connected_at)
         values ($1,'personal',$2, now())
         on conflict (owner) do update set garmin_user_id = coalesce(excluded.garmin_user_id, garmin_accounts.garmin_user_id), mode = 'personal'`,
        [owner, String(p.displayName || p.id || p.userProfilePk || "") || null],
      );
    }
  });

  await safe("napi összesítők", async () => {
    for (const [a, b] of chunks(from, to, 28)) {
      const data = await gget(token, "/usersummary-service/v2/dailysummaries", {
        startDate: a,
        endDate: b,
      });
      for (const row of asArr(data)) {
        const day = String(row.calendarDate || row.date || "").slice(0, 10);
        if (!day) continue;
        await sql(
          `insert into dailies (
            id, owner, day, source, steps, floors, distance_m, calories_active, calories_bmr,
            intensity_moderate, intensity_vigorous, rest_hr, avg_hr, max_hr, avg_stress, max_stress,
            body_battery_high, body_battery_low, body_battery_charged, body_battery_drained,
            hydration_ml, respiration_avg, spo2_avg, raw, metrics
          ) values ($1,$2,$3,'garmin',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
          on conflict (owner, day) do update set
            steps = coalesce(excluded.steps, dailies.steps),
            rest_hr = coalesce(excluded.rest_hr, dailies.rest_hr),
            avg_hr = coalesce(excluded.avg_hr, dailies.avg_hr),
            calories_active = coalesce(excluded.calories_active, dailies.calories_active),
            avg_stress = coalesce(excluded.avg_stress, dailies.avg_stress),
            max_stress = coalesce(excluded.max_stress, dailies.max_stress),
            body_battery_high = coalesce(excluded.body_battery_high, dailies.body_battery_high),
            body_battery_low = coalesce(excluded.body_battery_low, dailies.body_battery_low),
            hydration_ml = coalesce(excluded.hydration_ml, dailies.hydration_ml),
            respiration_avg = coalesce(excluded.respiration_avg, dailies.respiration_avg),
            spo2_avg = coalesce(excluded.spo2_avg, dailies.spo2_avg),
            metrics = coalesce(excluded.metrics, dailies.metrics),
            raw = excluded.raw, source = 'garmin'`,
          [
            `gar-day-${owner}-${day}`,
            owner,
            day,
            num(row.totalSteps ?? row.steps),
            num(row.floorsAscended ?? row.floors),
            num(row.totalDistanceMeters ?? row.distanceInMeters),
            num(row.activeKilocalories ?? row.consumedKilocalories),
            num(row.bmrKilocalories),
            num(row.moderateIntensityMinutes),
            num(row.vigorousIntensityMinutes),
            num(row.restingHeartRate),
            num(row.averageHeartRate),
            num(row.maxHeartRate),
            num(row.averageStressLevel),
            num(row.maxStressLevel),
            num(row.bodyBatteryHighestValue ?? row.bodyBatteryMostRecentValue),
            num(row.bodyBatteryLowestValue),
            num(row.bodyBatteryChargedValue),
            num(row.bodyBatteryDrainedValue),
            num(row.hydrationInML ?? row.hydration),
            num(row.averageRespirationValue ?? row.respiration),
            num(row.averageSpo2 ?? row.spo2 ?? row.averageSpO2),
            JSON.stringify(row),
            JSON.stringify(dailyMetrics(row)),
          ],
        );
      }
    }
  });

  await safe("lépések", async () => {
    for (const [a, b] of chunks(from, to, 28)) {
      const data = await gget(token, `/usersummary-service/stats/steps/daily/${a}/${b}`);
      for (const row of asArr(data)) {
        const day = String(row.calendarDate || row.date || "").slice(0, 10);
        if (!day) continue;
        await sql(
          `update dailies set steps = coalesce($3, steps), distance_m = coalesce($4, distance_m)
           where owner = $1 and day = $2`,
          [owner, day, num(row.totalSteps ?? row.steps), num(row.totalDistance ?? row.distance)],
        );
      }
    }
  });

  await safe("stressz", async () => {
    for (const [a, b] of chunks(from, to, 28)) {
      const data = await gget(token, `/usersummary-service/stats/stress/daily/${a}/${b}`);
      for (const row of asArr(data)) {
        const day = String(row.calendarDate || row.date || "").slice(0, 10);
        if (!day) continue;
        await sql(
          `update dailies set avg_stress = coalesce($3, avg_stress), max_stress = coalesce($4, max_stress)
           where owner = $1 and day = $2`,
          [owner, day, num(row.avgStressLevel ?? row.value), num(row.maxStressLevel)],
        );
      }
    }
  });

  await safe("hidratáció", async () => {
    for (const [a, b] of chunks(from, to, 28)) {
      const data = await gget(token, `/usersummary-service/stats/hydration/daily/${a}/${b}`);
      for (const row of asArr(data)) {
        const day = String(row.calendarDate || row.date || "").slice(0, 10);
        if (!day) continue;
        await sql(`update dailies set hydration_ml = coalesce($3, hydration_ml) where owner = $1 and day = $2`, [
          owner,
          day,
          num(row.valueInML ?? row.goalInML ?? row.value),
        ]);
      }
    }
  });

  await safe("alvás", async () => {
    for (const [a, b] of chunks(from, to, 28)) {
      const data = await gget(token, "/sleep-service/sleep/dailySleepSummariesByDate", {
        startDate: a,
        endDate: b,
      });
      for (const row of asArr(data)) {
        const day = String(row.calendarDate || row.sleepTimeSeconds && row.calendarDate || row.date || "").slice(0, 10);
        const dto = (row.dailySleepDTO || row) as Record<string, unknown>;
        const d = String(dto.calendarDate || day).slice(0, 10);
        if (!d) continue;
        await sql(
          `insert into sleeps (
            id, owner, day, source, start_time, duration_sec, score, deep_sec, light_sec, rem_sec, awake_sec,
            avg_spo2, avg_respiration, avg_hr
          ) values ($1,$2,$3,'garmin',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
          on conflict (owner, day) do update set
            duration_sec = excluded.duration_sec, score = excluded.score, deep_sec = excluded.deep_sec,
            rem_sec = excluded.rem_sec, light_sec = excluded.light_sec, source = 'garmin'`,
          [
            `gar-sleep-${owner}-${d}`,
            owner,
            d,
            dto.sleepStartTimestampGMT
              ? new Date(Number(dto.sleepStartTimestampGMT)).toISOString()
              : null,
            num(dto.sleepTimeSeconds),
            num((dto.sleepScores as { overall?: { value?: number } } | undefined)?.overall?.value) ??
              num(dto.sleepScore),
            num(dto.deepSleepSeconds),
            num(dto.lightSleepSeconds),
            num(dto.remSleepSeconds),
            num(dto.awakeSleepSeconds),
            num(dto.averageSpO2Value ?? dto.avgSleepSpo2),
            num(dto.averageRespirationValue),
            num(dto.sleepHeartRate ?? dto.restingHeartRate),
          ],
        );
      }
    }
  });

  await safe("HRV", async () => {
    const data = await gget(token, `/hrv-service/hrv/daily/${from}/${to}`);
    for (const row of asArr(data)) {
      const day = String(row.calendarDate || row.date || "").slice(0, 10);
      if (!day) continue;
      const sum = (row.hrvSummary || row) as Record<string, unknown>;
      await sql(
        `insert into hrv_days (id, owner, day, source, last_night_avg, weekly_avg, status, balance)
         values ($1,$2,$3,'garmin',$4,$5,$6,$7)
         on conflict (owner, day) do update set last_night_avg = excluded.last_night_avg, status = excluded.status, source = 'garmin'`,
        [
          `gar-hrv-${owner}-${day}`,
          owner,
          day,
          num(sum.lastNightAvg ?? sum.weeklyAvg ?? row.lastNightAvg),
          num(sum.weeklyAvg),
          String(sum.status || row.status || "") || null,
          num(sum.baselineLowUpper ?? sum.balance),
        ],
      );
    }
  });

  await safe("Body Battery", async () => {
    for (const [a, b] of chunks(from, to, 28)) {
      const data = await gget(token, "/wellness-service/wellness/bodyBattery/reports/daily", {
        startDate: a,
        endDate: b,
      });
      for (const row of asArr(data)) {
        const day = String(row.date || row.calendarDate || "").slice(0, 10);
        if (!day) continue;
        await sql(
          `insert into body_battery_days (id, owner, day, source, charged, drained, high, low, samples)
           values ($1,$2,$3,'garmin',$4,$5,$6,$7,$8)
           on conflict (owner, day) do update set high = excluded.high, low = excluded.low, samples = excluded.samples`,
          [
            `gar-bb-${owner}-${day}`,
            owner,
            day,
            num(row.charged),
            num(row.drained),
            num(row.bodyBatteryValuesArray ? null : row.highest),
            num(row.lowest),
            JSON.stringify(row.bodyBatteryValuesArray || row.values || null),
          ],
        );
        await sql(
          `update dailies set body_battery_high = coalesce($3, body_battery_high), body_battery_low = coalesce($4, body_battery_low)
           where owner = $1 and day = $2`,
          [owner, day, num(row.highest), num(row.lowest)],
        );
      }
    }
  });

  await safe("VO2max", async () => {
    const data = await gget(token, `/metrics-service/metrics/maxmet/daily/${from}/${to}`);
    for (const row of asArr(data)) {
      const day = String(row.calendarDate || row.date || "").slice(0, 10);
      if (!day) continue;
      const vo2 = num(
        (row.generic as { vo2MaxPreciseValue?: number } | undefined)?.vo2MaxPreciseValue ??
          row.vo2MaxPreciseValue ??
          row.vo2MaxValue,
      );
      if (vo2)
        await sql(`update dailies set vo2max = $3 where owner = $1 and day = $2`, [owner, day, vo2]);
    }
  });

  await safe("testsúly", async () => {
    const data = await gget(token, `/weight-service/weight/range/${from}/${to}`, { includeAll: "true" });
    const list =
      data && typeof data === "object" && Array.isArray((data as { dateWeightList?: unknown[] }).dateWeightList)
        ? ((data as { dateWeightList: Record<string, unknown>[] }).dateWeightList)
        : asArr(data);
    for (const row of list) {
      const ts = num(row.date ?? row.timestampGMT) ?? Date.parse(String(row.calendarDate || ""));
      if (!ts) continue;
      const at = new Date(ts > 1e12 ? ts : ts * 1000).toISOString();
      await sql(
        `insert into body_comp (id, owner, measured_at, source, weight_kg, bmi, body_fat, muscle_mass_kg, bone_mass_kg, body_water)
         values ($1,$2,$3,'garmin',$4,$5,$6,$7,$8,$9)
         on conflict (owner, measured_at) do update set weight_kg = excluded.weight_kg, body_fat = excluded.body_fat`,
        [
          `gar-wt-${owner}-${at}`,
          owner,
          at,
          num(row.weight) != null ? Number(row.weight) / (Number(row.weight) > 200 ? 1000 : 1) : null,
          num(row.bmi),
          num(row.bodyFat),
          num(row.muscleMass) != null ? Number(row.muscleMass) / 1000 : null,
          num(row.boneMass) != null ? Number(row.boneMass) / 1000 : null,
          num(row.bodyWater),
        ],
      );
    }
  });

  await safe("tevékenységek", async () => {
    for (let start = 0; start < 200; start += 20) {
      const data = await gget(token, "/activitylist-service/activities/search/activities", {
        start: String(start),
        limit: "20",
        startDate: from,
        endDate: to,
      });
      const list = asArr(data);
      if (list.length === 0) break;
      for (const row of list) {
        const gid = String(row.activityId ?? row.activityIdStr ?? "");
        if (!gid) continue;
        const startTs = num(row.startTimeGMT) ?? num(row.beginTimestamp) ?? Date.parse(String(row.startTimeLocal || ""));
        await sql(
          `insert into activities (
            id, owner, source, garmin_id, sport, title, start_time, duration_sec, distance_m, calories,
            avg_hr, max_hr, elevation_gain_m, te_aerobic, te_anaerobic, training_load, cadence, power, is_race, raw
          ) values ($1,$2,'garmin',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
          on conflict (id) do update set title = excluded.title, duration_sec = excluded.duration_sec, avg_hr = excluded.avg_hr, raw = excluded.raw`,
          [
            `gar-act-${owner}-${gid}`,
            owner,
            gid,
            mapSport(nestedKey(row.activityType)),
            String(row.activityName || nestedKey(row.activityType) || "Tevékenység"),
            new Date(startTs || Date.now()).toISOString(),
            Math.round(num(row.duration) ?? num(row.elapsedDuration) ?? 0),
            num(row.distance),
            num(row.calories),
            num(row.averageHR),
            num(row.maxHR),
            num(row.elevationGain),
            num(row.aerobicTrainingEffect),
            num(row.anaerobicTrainingEffect),
            num(row.activityTrainingLoad),
            num(row.averageRunningCadenceInStepsPerMinute ?? row.averageBikingCadenceInRevPerMinute),
            num(row.avgPower),
            Boolean(nestedKey(row.eventType) === "race" || row.pr || row.isRace),
            JSON.stringify(row),
          ],
        );
      }
      if (list.length < 20) break;
    }
  });

  const lastDays = chunks(addDaysISO(to, -6), to, 1);
  for (const [day] of lastDays) {
    await safe(`pulzus ${day}`, async () => {
      const data = await gget(token, "/wellness-service/wellness/dailyHeartRate", { date: day });
      if (!data || typeof data !== "object") return;
      const row = data as Record<string, unknown>;
      await sql(
        `insert into heart_rate_days (id, owner, day, source, resting, max, samples)
         values ($1,$2,$3,'garmin',$4,$5,$6)
         on conflict (owner, day) do update set samples = excluded.samples, resting = excluded.resting`,
        [
          `gar-hr-${owner}-${day}`,
          owner,
          day,
          num(row.restingHeartRate),
          num(row.maxHeartRate),
          JSON.stringify(row.heartRateValues || row.heartRateValueDescriptors || null),
        ],
      );
    });
    await safe(`SpO2 ${day}`, async () => {
      const data = await gget(token, `/wellness-service/wellness/daily/spo2acclimation/${day}`);
      const avg = data && typeof data === "object" ? num((data as { averageSpO2?: number }).averageSpO2) : null;
      if (avg) await sql(`update dailies set spo2_avg = $3 where owner = $1 and day = $2`, [owner, day, avg]);
    });
    await safe(`fitness age ${day}`, async () => {
      const data = await gget(token, `/fitnessage-service/fitnessage/v2/${day}`);
      const age =
        data && typeof data === "object"
          ? num((data as { chronologicalAge?: number; fitnessAge?: number }).fitnessAge)
          : null;
      if (age) await sql(`update dailies set fitness_age = $3 where owner = $1 and day = $2`, [owner, day, age]);
    });
  }

  await safe("kalória", async () => {
    for (const [a, b] of chunks(from, to, 28)) {
      const data = await gget(token, `/usersummary-service/stats/calories/daily/${a}/${b}`);
      for (const row of asArr(data)) {
        const day = String(row.calendarDate || row.date || "").slice(0, 10);
        if (!day) continue;
        await sql(
          `update dailies set calories_active = coalesce($3, calories_active), calories_bmr = coalesce($4, calories_bmr)
           where owner = $1 and day = $2`,
          [owner, day, num(row.activeKilocalories ?? row.value), num(row.bmrKilocalories)],
        );
      }
    }
  });

  await safe("emelet", async () => {
    for (const [a, b] of chunks(from, to, 28)) {
      const data = await gget(token, `/usersummary-service/stats/floors/daily/${a}/${b}`);
      for (const row of asArr(data)) {
        const day = String(row.calendarDate || row.date || "").slice(0, 10);
        if (!day) continue;
        await sql(`update dailies set floors = coalesce($3, floors) where owner = $1 and day = $2`, [
          owner,
          day,
          num(row.floorsAscended ?? row.value),
        ]);
      }
    }
  });

  await safe("intenzitás", async () => {
    for (const [a, b] of chunks(from, to, 28)) {
      const data = await gget(token, `/usersummary-service/stats/intensityMinutes/daily/${a}/${b}`);
      for (const row of asArr(data)) {
        const day = String(row.calendarDate || row.date || "").slice(0, 10);
        if (!day) continue;
        await sql(
          `update dailies set intensity_moderate = coalesce($3, intensity_moderate), intensity_vigorous = coalesce($4, intensity_vigorous)
           where owner = $1 and day = $2`,
          [owner, day, num(row.moderateValue ?? row.weeklyModerate), num(row.vigorousValue ?? row.weeklyVigorous)],
        );
      }
    }
  });

  await safe("edzésstátusz", async () => {
    const data = await gget(token, `/metrics-service/metrics/trainingstatus/aggregated/${to}`);
    const row = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
    const status =
      row &&
      String(
        (row.mostRecentTrainingStatus as { trainingStatus?: number } | undefined)?.trainingStatus ??
          row.trainingStatusPhrase ??
          row.trainingStatus ??
          "",
      );
    if (status) {
      await sql(
        `update dailies set metrics = coalesce(metrics, '{}'::jsonb) || $3::jsonb where owner = $1 and day = $2`,
        [owner, to, JSON.stringify({ training_status: status })],
      );
    }
  });

  for (const [day] of chunks(addDaysISO(to, -6), to, 1)) {
    await safe(`légzés ${day}`, async () => {
      const data = await gget(token, `/wellness-service/wellness/daily/respiration/${day}`);
      const avg =
        data && typeof data === "object"
          ? num((data as { avgSleepRespirationValue?: number; avgWakingRespirationValue?: number }).avgWakingRespirationValue) ??
            num((data as { avgSleepRespirationValue?: number }).avgSleepRespirationValue)
          : null;
      if (avg) await sql(`update dailies set respiration_avg = $3 where owner = $1 and day = $2`, [owner, day, avg]);
    });
    await safe(`vérnyomás ${day}`, async () => {
      const data = await gget(token, `/bloodpressure-service/bloodpressure/day/${day}`);
      const list = asArr(data);
      const last = list.at(-1);
      if (!last) return;
      const sys = num(last.systolic ?? last.systolicValue);
      const dia = num(last.diastolic ?? last.diastolicValue);
      if (sys || dia) {
        await sql(
          `update dailies set metrics = coalesce(metrics, '{}'::jsonb) || $3::jsonb where owner = $1 and day = $2`,
          [owner, day, JSON.stringify({ bp_sys: sys, bp_dia: dia })],
        );
      }
    });
  }

  return { ok: true, notes };
}
