import { createRequire } from "node:module";
import { sql } from "../db";
import { mapSport } from "../format";

const require = createRequire(import.meta.url);

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function haversine(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export async function importFiles(owner: string, files: { name: string; bytes: Buffer }[]) {
  const imported: string[] = [];
  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".gpx") || file.bytes.subarray(0, 20).toString("utf8").includes("<gpx")) {
      imported.push(await importGpx(owner, file.name, file.bytes.toString("utf8")));
    } else if (lower.endsWith(".csv")) {
      imported.push(...(await importCsv(owner, file.bytes.toString("utf8"))));
    } else if (lower.endsWith(".fit")) {
      imported.push(await importFit(owner, file.name, file.bytes));
    } else if (lower.endsWith(".json")) {
      imported.push(...(await importJson(owner, file.bytes.toString("utf8"))));
    } else {
      throw new Error(`Nem támogatott fájl: ${file.name}. GPX, FIT, CSV vagy JSON kell.`);
    }
  }
  return imported;
}

async function importGpx(owner: string, name: string, text: string) {
  const title =
    text.match(/<name>([^<]+)<\/name>/)?.[1]?.trim() || name.replace(/\.gpx$/i, "");
  const pts: { lat: number; lon: number; t?: number; ele?: number }[] = [];
  const re =
    /<trkpt[^>]*lat="([^"]+)"[^>]*lon="([^"]+)"[^>]*>([\s\S]*?)<\/trkpt>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const ele = m[3].match(/<ele>([^<]+)<\/ele>/)?.[1];
    const time = m[3].match(/<time>([^<]+)<\/time>/)?.[1];
    pts.push({
      lat: Number(m[1]),
      lon: Number(m[2]),
      ele: ele ? Number(ele) : undefined,
      t: time ? Date.parse(time) : undefined,
    });
  }
  let dist = 0;
  for (let i = 1; i < pts.length; i++) dist += haversine(pts[i - 1], pts[i]);
  const start = pts.find((p) => p.t)?.t ?? Date.now();
  const end = [...pts].reverse().find((p) => p.t)?.t ?? start + 3600000;
  const elev = pts.reduce((acc, p, i) => {
    if (i === 0 || p.ele == null || pts[i - 1].ele == null) return acc;
    const d = p.ele - pts[i - 1].ele!;
    return acc + (d > 0 ? d : 0);
  }, 0);
  const id = uid("imp-gpx");
  await sql(
    `insert into activities (id, owner, source, sport, title, start_time, duration_sec, distance_m, elevation_gain_m, polyline)
     values ($1,$2,'import',$3,$4,$5,$6,$7,$8,$9)`,
    [
      id,
      owner,
      mapSport(title),
      title,
      new Date(start).toISOString(),
      Math.max(1, Math.round((end - start) / 1000)),
      dist || null,
      elev || null,
      JSON.stringify(pts.map((p) => ({ lat: p.lat, lon: p.lon }))),
    ],
  );
  return title;
}

function parseCsv(text: string) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const delim = lines[0].includes(";") && lines[0].split(";").length >= lines[0].split(",").length ? ";" : ",";
  const split = (line: string) => {
    const out: string[] = [];
    let cur = "";
    let q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === delim && !q) {
        out.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const headers = split(lines[0]).map((h) => h.replace(/^"|"$/g, "").toLowerCase());
  return lines.slice(1).map((line) => {
    const cols = split(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => (row[h] = (cols[i] || "").replace(/^"|"$/g, "")));
    return row;
  });
}

function pick(row: Record<string, string>, names: string[]) {
  for (const n of names) {
    const hit = Object.keys(row).find((k) => k === n || k.includes(n));
    if (hit && row[hit]) return row[hit];
  }
  return "";
}

function parseDuration(v: string) {
  const parts = v.split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(v) || 0;
}

async function importCsv(owner: string, text: string) {
  const rows = parseCsv(text);
  const titles: string[] = [];
  for (const row of rows) {
    const title = pick(row, ["title", "cím", "cim", "name", "név"]) || pick(row, ["activity type", "tevékenység"]);
    const date = pick(row, ["date", "dátum", "datum", "start"]);
    const dist = pick(row, ["distance", "táv", "tav"]);
    const time = pick(row, ["time", "elapsed", "idő", "ido", "duration"]);
    const hr = pick(row, ["avg hr", "átlagos pulzus", "average hr"]);
    const cal = pick(row, ["calories", "kalória", "kaloria"]);
    const sport = mapSport(pick(row, ["activity type", "type", "sport", "tevékenység típusa"]));
    if (!date && !title) continue;
    const start = Date.parse(date.replace(" ", "T")) || Date.now();
    const km = Number(String(dist).replace(",", ".")) || 0;
    const distance_m = km > 100 ? km : km * 1000;
    const id = uid("imp-csv");
    await sql(
      `insert into activities (id, owner, source, sport, title, start_time, duration_sec, distance_m, calories, avg_hr)
       values ($1,$2,'import',$3,$4,$5,$6,$7,$8,$9)`,
      [
        id,
        owner,
        sport,
        title || "Importált tevékenység",
        new Date(start).toISOString(),
        parseDuration(time) || 1,
        distance_m || null,
        Number(cal) || null,
        Number(hr) || null,
      ],
    );
    titles.push(title || id);
  }
  return titles;
}

async function importJson(owner: string, text: string) {
  const data = JSON.parse(text) as unknown;
  const list = Array.isArray(data) ? data : [data];
  const titles: string[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const title = String(row.title || row.activityName || "JSON import");
    const start = String(row.start_time || row.startTime || new Date().toISOString());
    const id = uid("imp-json");
    await sql(
      `insert into activities (id, owner, source, sport, title, start_time, duration_sec, distance_m, calories, avg_hr)
       values ($1,$2,'import',$3,$4,$5,$6,$7,$8,$9)`,
      [
        id,
        owner,
        mapSport(String(row.sport || row.activityType || "")),
        title,
        new Date(start).toISOString(),
        Number(row.duration_sec || row.duration || 0) || 1,
        row.distance_m ?? row.distance ?? null,
        row.calories ?? null,
        row.avg_hr ?? row.averageHR ?? null,
      ],
    );
    titles.push(title);
  }
  return titles;
}

async function importFit(owner: string, name: string, bytes: Buffer) {
  const FitParser = require("fit-file-parser").default || require("fit-file-parser");
  const parser = new FitParser({
    force: true,
    speedUnit: "km/h",
    lengthUnit: "km",
    temperatureUnit: "celsius",
  });
  const data = await new Promise<Record<string, unknown>>((resolve, reject) => {
    parser.parse(bytes, (err: Error | null, result: Record<string, unknown>) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
  const sessions = (data.sessions as Record<string, unknown>[] | undefined) || [];
  const s = sessions[0] || {};
  const sport = mapSport(String(s.sport || s.sub_sport || name));
  const title = String(s.sport || name.replace(/\.fit$/i, ""));
  const records = (data.records as Record<string, unknown>[] | undefined) || [];
  const poly = records
    .filter((r) => r.position_lat != null && r.position_long != null)
    .map((r) => ({ lat: Number(r.position_lat), lon: Number(r.position_long) }));
  const samples = records
    .filter((r) => r.heart_rate != null)
    .map((r, i) => ({ t: i * 1, hr: Number(r.heart_rate) }));
  const id = uid("imp-fit");
  await sql(
    `insert into activities (id, owner, source, sport, title, start_time, duration_sec, distance_m, calories, avg_hr, max_hr, elevation_gain_m, samples, polyline)
     values ($1,$2,'import',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      id,
      owner,
      sport,
      title,
      new Date(String(s.start_time || Date.now())).toISOString(),
      Math.round(Number(s.total_elapsed_time || s.total_timer_time || 0)) || samples.length || 1,
      s.total_distance != null ? Number(s.total_distance) * 1000 : null,
      s.total_calories ?? null,
      s.avg_heart_rate ?? null,
      s.max_heart_rate ?? null,
      s.total_ascent ?? null,
      JSON.stringify(samples.slice(0, 4000)),
      JSON.stringify(poly.slice(0, 4000)),
    ],
  );
  return title;
}
