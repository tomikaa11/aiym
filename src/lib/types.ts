export type Activity = {
  id: string;
  owner: string;
  source: string;
  garmin_id: string | null;
  sport: string;
  title: string;
  start_time: string;
  duration_sec: number;
  distance_m: number | null;
  calories: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  elevation_gain_m: number | null;
  te_aerobic: number | null;
  te_anaerobic: number | null;
  training_load: number | null;
  cadence: number | null;
  power: number | null;
  is_race: boolean;
  race_name: string | null;
  notes: string | null;
  samples: HrSample[] | null;
  polyline: LatLon[] | null;
};

export type HrSample = { t: number; hr?: number; pace?: number; alt?: number };
export type LatLon = { lat: number; lon: number };

export type Daily = {
  id: string;
  owner: string;
  day: string;
  source: string;
  steps: number | null;
  floors: number | null;
  distance_m: number | null;
  calories_active: number | null;
  calories_bmr: number | null;
  intensity_moderate: number | null;
  intensity_vigorous: number | null;
  rest_hr: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  avg_stress: number | null;
  max_stress: number | null;
  body_battery_high: number | null;
  body_battery_low: number | null;
  body_battery_charged: number | null;
  body_battery_drained: number | null;
  spo2_avg: number | null;
  respiration_avg: number | null;
  hydration_ml: number | null;
  vo2max: number | null;
  fitness_age: number | null;
  training_load_balance: number | null;
  metrics?: Record<string, unknown> | null;
};

export type Sleep = {
  id: string;
  owner: string;
  day: string;
  source: string;
  start_time: string | null;
  duration_sec: number | null;
  score: number | null;
  deep_sec: number | null;
  light_sec: number | null;
  rem_sec: number | null;
  awake_sec: number | null;
  avg_spo2: number | null;
  avg_respiration: number | null;
  avg_hr: number | null;
  restlessness: number | null;
  stages: SleepStage[] | null;
};

export type SleepStage = { t: number; stage: "awake" | "rem" | "light" | "deep"; dur: number };

export type HrvDay = {
  id: string;
  owner: string;
  day: string;
  source: string;
  last_night_avg: number | null;
  weekly_avg: number | null;
  status: string | null;
  balance: number | null;
};

export type BodyComp = {
  id: string;
  owner: string;
  measured_at: string;
  source: string;
  weight_kg: number | null;
  bmi: number | null;
  body_fat: number | null;
  muscle_mass_kg: number | null;
  bone_mass_kg: number | null;
  body_water: number | null;
};

export type Race = {
  id: string;
  owner: string;
  name: string;
  race_date: string;
  sport: string;
  distance_m: number | null;
  goal_sec: number | null;
  result_sec: number | null;
  status: string;
  notes: string | null;
};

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

export type PlanGoal = {
  original: string;
  kind: string;
  label: string;
  sports: string[];
  hint: string;
};

export type Plan = {
  id: string;
  owner: string;
  created_at: string;
  title: string;
  summary: string | null;
  weeks: PlanWeek[];
  based_on: { snapshot?: Snapshot; goal?: PlanGoal } | Record<string, unknown> | null;
  model: string | null;
};

export type PlanWeek = {
  week: number;
  focus: string;
  days: { day: string; sport: string; title: string; detail: string; load: "pihenő" | "könnyű" | "közepes" | "nehéz" }[];
};

export type Insight = {
  id: string;
  owner: string;
  created_at: string;
  kind: string;
  title: string;
  body: string;
  severity: string;
  model: string | null;
};

export type GarminAccount = {
  owner: string;
  mode: string;
  garmin_user_id: string | null;
  connected_at: string;
  last_sync_at: string | null;
  last_error: string | null;
  token_expires_at: string | null;
  has_personal_key: boolean;
};

export type LoadPoint = { day: string; load: number; ctl: number; atl: number; tsb: number };
