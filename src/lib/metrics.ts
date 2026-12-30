import { formatDuration, formatKm, huNumber } from "./format";
import type { BodyComp, Daily, HrvDay, Sleep } from "./types";

export type ShownMetric = {
  label: string;
  value: string;
  unit?: string;
  group: string;
};

function add(out: ShownMetric[], group: string, label: string, value: string | null | undefined, unit?: string) {
  if (value == null || value === "" || value === "—") return;
  out.push({ group, label, value, unit });
}

function n(v: number | null | undefined, digits = 0) {
  if (v == null || !Number.isFinite(v)) return null;
  return huNumber(v, digits);
}

export function catalogToday(opts: {
  daily?: Daily | null;
  sleep?: Sleep | null;
  hrv?: HrvDay | null;
  body?: BodyComp | null;
}): ShownMetric[] {
  const out: ShownMetric[] = [];
  const d = opts.daily;
  const s = opts.sleep;
  const h = opts.hrv;
  const b = opts.body;
  const extra = (d?.metrics || {}) as Record<string, unknown>;
  const numEx = (k: string) => {
    const v = extra[k];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  };

  if (d) {
    add(out, "Aktivitás", "Lépés", n(d.steps), "lépés");
    add(out, "Aktivitás", "Távolság", d.distance_m != null ? formatKm(d.distance_m) : null);
    add(out, "Aktivitás", "Emelet", n(d.floors, 0), "emelet");
    add(out, "Aktivitás", "Mérsékelt intenzitás", n(d.intensity_moderate), "perc");
    add(out, "Aktivitás", "Erős intenzitás", n(d.intensity_vigorous), "perc");
    add(out, "Aktivitás", "Lépéscél", n(numEx("step_goal")), "lépés");
    add(out, "Aktivitás", "Ülés", n(numEx("sedentary_min")), "perc");
    add(out, "Aktivitás", "Aktív idő", n(numEx("active_min")), "perc");
    add(out, "Aktivitás", "Nagyon aktív idő", n(numEx("highly_active_min")), "perc");
    add(out, "Energia", "Aktív kalória", n(d.calories_active), "kcal");
    add(out, "Energia", "Alapanyagcsere (BMR)", n(d.calories_bmr), "kcal");
    add(out, "Energia", "Összes kcal", n(numEx("calories_total")), "kcal");
    add(out, "Szív", "Nyugalmi pulzus", n(d.rest_hr), "bpm");
    add(out, "Szív", "Átlagos pulzus", n(d.avg_hr), "bpm");
    add(out, "Szív", "Max pulzus", n(d.max_hr), "bpm");
    add(out, "Szív", "Min pulzus", n(numEx("min_hr")), "bpm");
    add(out, "Regeneráció", "Body Battery csúcs", n(d.body_battery_high), "/100");
    add(out, "Regeneráció", "Body Battery mélypont", n(d.body_battery_low), "/100");
    add(out, "Regeneráció", "Body Battery töltés", n(d.body_battery_charged), "pont");
    add(out, "Regeneráció", "Body Battery merülés", n(d.body_battery_drained), "pont");
    add(out, "Regeneráció", "Átlagos stressz", n(d.avg_stress), "/100");
    add(out, "Regeneráció", "Max stressz", n(d.max_stress), "/100");
    add(out, "Egészség", "SpO₂ átlag", d.spo2_avg != null ? `${d.spo2_avg}` : null, "%");
    add(out, "Egészség", "Légzésszám", d.respiration_avg != null ? huNumber(d.respiration_avg, 1) : null, "/ perc");
    add(out, "Egészség", "Hidratáció", n(d.hydration_ml), "ml");
    add(out, "Egészség", "Hidratáció cél", n(numEx("hydration_goal_ml")), "ml");
    add(out, "Egészség", "Izzadás", n(numEx("sweat_ml")), "ml");
    add(out, "Egészség", "Szisztolés", n(numEx("bp_sys")), "Hgmm");
    add(out, "Egészség", "Diasztolés", n(numEx("bp_dia")), "Hgmm");
    add(out, "Teljesítmény", "VO₂max", d.vo2max != null ? huNumber(d.vo2max, 1) : null, "ml/kg/perc");
    add(out, "Teljesítmény", "Fitness kor", n(d.fitness_age), "év");
    add(out, "Teljesítmény", "Terhelés egyensúly", d.training_load_balance != null ? huNumber(d.training_load_balance, 1) : null);
    add(out, "Teljesítmény", "Edzésstátusz", extra.training_status ? String(extra.training_status) : null);
  }
  if (s) {
    add(out, "Alvás", "Alvásidő", formatDuration(s.duration_sec));
    add(out, "Alvás", "Alvás-score", n(s.score), "/100");
    add(out, "Alvás", "Mélyalvás", formatDuration(s.deep_sec));
    add(out, "Alvás", "Könnyű alvás", formatDuration(s.light_sec));
    add(out, "Alvás", "REM", formatDuration(s.rem_sec));
    add(out, "Alvás", "Ébrenlét", formatDuration(s.awake_sec));
    add(out, "Alvás", "Alvás közbeni SpO₂", s.avg_spo2 != null ? `${s.avg_spo2}` : null, "%");
    add(out, "Alvás", "Alvás közbeni légzés", s.avg_respiration != null ? huNumber(s.avg_respiration, 1) : null, "/ perc");
    add(out, "Alvás", "Alvás közbeni pulzus", n(s.avg_hr), "bpm");
    add(out, "Alvás", "Nyugtalanság", s.restlessness != null ? huNumber(s.restlessness, 2) : null);
  }
  if (h) {
    add(out, "Szív", "Éjszakai HRV", n(h.last_night_avg), "ms");
    add(out, "Szív", "Heti HRV átlag", n(h.weekly_avg), "ms");
    add(out, "Szív", "HRV státusz", h.status);
    add(out, "Szív", "HRV egyensúly", n(h.balance));
  }
  if (b) {
    add(out, "Test", "Testsúly", b.weight_kg != null ? huNumber(b.weight_kg, 1) : null, "kg");
    add(out, "Test", "BMI", b.bmi != null ? huNumber(b.bmi, 1) : null);
    add(out, "Test", "Testzsír", b.body_fat != null ? huNumber(b.body_fat, 1) : null, "%");
    add(out, "Test", "Izomtömeg", b.muscle_mass_kg != null ? huNumber(b.muscle_mass_kg, 1) : null, "kg");
    add(out, "Test", "Csonttömeg", b.bone_mass_kg != null ? huNumber(b.bone_mass_kg, 1) : null, "kg");
    add(out, "Test", "Testvíz", b.body_water != null ? huNumber(b.body_water, 1) : null, "%");
  }
  return out;
}

export function groupMetrics(items: ShownMetric[]) {
  const order = ["Aktivitás", "Energia", "Szív", "Alvás", "Regeneráció", "Egészség", "Teljesítmény", "Test"];
  const map = new Map<string, ShownMetric[]>();
  for (const it of items) {
    const arr = map.get(it.group) || [];
    arr.push(it);
    map.set(it.group, arr);
  }
  return order.filter((g) => map.has(g)).map((g) => ({ group: g, items: map.get(g)! }));
}
