create table if not exists app_kv (
  k text primary key,
  v text not null
);

create table if not exists garmin_accounts (
  owner text primary key,
  mode text not null,
  garmin_user_id text,
  access_token text,
  access_token_secret text,
  refresh_token text,
  token_expires_at timestamptz,
  personal_key_enc text,
  connected_at timestamptz not null default now(),
  last_sync_at timestamptz,
  last_error text,
  permissions jsonb
);

create table if not exists oauth_pending (
  id text primary key,
  owner text not null,
  code_verifier text,
  redirect_uri text,
  created_at timestamptz not null default now()
);

create table if not exists activities (
  id text primary key,
  owner text not null,
  source text not null,
  garmin_id text,
  sport text not null,
  title text not null,
  start_time timestamptz not null,
  duration_sec int not null,
  distance_m double precision,
  calories int,
  avg_hr int,
  max_hr int,
  elevation_gain_m double precision,
  te_aerobic double precision,
  te_anaerobic double precision,
  training_load int,
  cadence int,
  power int,
  is_race boolean not null default false,
  race_name text,
  notes text,
  samples jsonb,
  polyline jsonb,
  raw jsonb
);

create index if not exists activities_owner_start on activities (owner, start_time desc);
create unique index if not exists activities_owner_garmin on activities (owner, garmin_id) where garmin_id is not null;

create table if not exists dailies (
  id text primary key,
  owner text not null,
  day date not null,
  source text not null,
  steps int,
  floors double precision,
  distance_m double precision,
  calories_active int,
  calories_bmr int,
  intensity_moderate int,
  intensity_vigorous int,
  rest_hr int,
  avg_hr int,
  max_hr int,
  avg_stress int,
  max_stress int,
  body_battery_high int,
  body_battery_low int,
  body_battery_charged int,
  body_battery_drained int,
  spo2_avg int,
  respiration_avg double precision,
  hydration_ml int,
  vo2max double precision,
  fitness_age int,
  training_load_balance double precision,
  raw jsonb,
  unique (owner, day)
);

create table if not exists sleeps (
  id text primary key,
  owner text not null,
  day date not null,
  source text not null,
  start_time timestamptz,
  duration_sec int,
  score int,
  deep_sec int,
  light_sec int,
  rem_sec int,
  awake_sec int,
  avg_spo2 int,
  avg_respiration double precision,
  avg_hr int,
  restlessness double precision,
  stages jsonb,
  unique (owner, day)
);

create table if not exists hrv_days (
  id text primary key,
  owner text not null,
  day date not null,
  source text not null,
  last_night_avg int,
  weekly_avg int,
  status text,
  balance double precision,
  samples jsonb,
  unique (owner, day)
);

create table if not exists heart_rate_days (
  id text primary key,
  owner text not null,
  day date not null,
  source text not null,
  resting int,
  max int,
  samples jsonb,
  unique (owner, day)
);

create table if not exists body_battery_days (
  id text primary key,
  owner text not null,
  day date not null,
  source text not null,
  charged int,
  drained int,
  high int,
  low int,
  samples jsonb,
  unique (owner, day)
);

create table if not exists body_comp (
  id text primary key,
  owner text not null,
  measured_at timestamptz not null,
  source text not null,
  weight_kg double precision,
  bmi double precision,
  body_fat double precision,
  muscle_mass_kg double precision,
  bone_mass_kg double precision,
  body_water double precision,
  unique (owner, measured_at)
);

create table if not exists races (
  id text primary key,
  owner text not null,
  name text not null,
  race_date date not null,
  sport text not null default 'run',
  distance_m double precision,
  goal_sec int,
  result_sec int,
  status text not null default 'planned',
  notes text
);

create index if not exists races_owner_date on races (owner, race_date);

create table if not exists training_plans (
  id text primary key,
  owner text not null,
  created_at timestamptz not null default now(),
  title text not null,
  summary text,
  weeks jsonb not null,
  based_on jsonb,
  model text
);

create table if not exists insights (
  id text primary key,
  owner text not null,
  created_at timestamptz not null default now(),
  kind text not null,
  title text not null,
  body text not null,
  severity text not null,
  model text
);
