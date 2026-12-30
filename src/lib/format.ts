const TZ = "Europe/Budapest";

export function asIso(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return String(v ?? "");
}

function asDate(value: string | Date) {
  if (value instanceof Date) return value;
  if (value.includes("T") || /Z$|[+-]\d\d:\d\d$/.test(value)) return new Date(value);
  return new Date(value + "T12:00:00Z");
}

export function huDate(value: string | Date, opts?: Intl.DateTimeFormatOptions) {
  const d = asDate(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: TZ,
    dateStyle: "medium",
    ...opts,
  }).format(d);
}

export function huDay(value: string | Date) {
  const d = asDate(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: TZ,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(d);
}

export function huTime(value: string | Date) {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function huRelative(value: string | Date | null | undefined) {
  if (!value) return "még nem volt";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "még nem volt";
  const sec = Math.round((Date.now() - d.getTime()) / 1000);
  if (sec < 45) return "épp most";
  if (sec < 3600) return `${Math.max(1, Math.round(sec / 60))} perce`;
  if (sec < 86400) return `${Math.max(1, Math.round(sec / 3600))} órája`;
  return `${huDate(d)} ${huTime(d)}`;
}

export function huNumber(n: number, digits = 0) {
  return new Intl.NumberFormat("hu-HU", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(n);
}

export function formatKm(m?: number | null) {
  if (m == null) return "—";
  if (m < 1000) return `${huNumber(m, 0)} m`;
  return `${huNumber(m / 1000, m >= 10000 ? 1 : 2)} km`;
}

export function formatDuration(sec?: number | null) {
  if (sec == null || !Number.isFinite(sec)) return "—";
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function formatSleep(sec?: number | null) {
  if (sec == null || !Number.isFinite(sec)) return "—";
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} ó ${String(m).padStart(2, "0")} p`;
  return `${m} p`;
}

export function formatPace(distanceM?: number | null, durationSec?: number | null) {
  if (!distanceM || !durationSec || distanceM < 50) return "—";
  const secPerKm = durationSec / (distanceM / 1000);
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s).padStart(2, "0")} /km`;
}

export function todayISO(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

export function addDaysISO(day: string, delta: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string) {
  return Math.round(
    (new Date(b + "T12:00:00Z").getTime() - new Date(a + "T12:00:00Z").getTime()) /
      86400000,
  );
}

export const sportLabel: Record<string, string> = {
  run: "Futás",
  trail: "Terepfutás",
  cycle: "Kerékpár",
  indoor_cycle: "Beltéri bringa",
  strength: "Erőnlét",
  walk: "Séta",
  hike: "Túra",
  swim: "Úszás",
  yoga: "Jóga",
  cardio: "Kardió",
  football: "Labdarúgás",
  other: "Egyéb",
};

export function mapSport(raw: string | undefined | null): string {
  const v = (raw || "").toLowerCase();
  if (v.includes("trail")) return "trail";
  if (v.includes("run")) return "run";
  if (v.includes("virtual") && v.includes("rid")) return "indoor_cycle";
  if (v.includes("indoor") && (v.includes("cycl") || v.includes("rid"))) return "indoor_cycle";
  if (v.includes("cycl") || v.includes("bik") || v.includes("rid")) return "cycle";
  if (v.includes("strength") || v.includes("weight") || v.includes("erő")) return "strength";
  if (v.includes("walk") || v.includes("sét")) return "walk";
  if (v.includes("hik") || v.includes("túra")) return "hike";
  if (v.includes("swim") || v.includes("úsz")) return "swim";
  if (v.includes("yoga") || v.includes("jóga")) return "yoga";
  if (v.includes("cardio") || v.includes("elliptical") || v.includes("row")) return "cardio";
  return "other";
}
