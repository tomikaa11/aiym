import { sql } from "@/lib/db";
import { fail, json, withUser } from "@/lib/http";

export const dynamic = "force-dynamic";

function parseTime(v: unknown) {
  const s = String(v || "").trim();
  if (!s) return null;
  const p = s.split(":").map(Number);
  if (p.some((n) => !Number.isFinite(n))) return null;
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  if (p.length === 2) return p[0] * 60 + p[1];
  return null;
}

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  const body = (await request.json()) as Record<string, string>;
  const name = String(body.name || "").trim();
  const race_date = String(body.race_date || "").slice(0, 10);
  if (!name || !race_date) return fail("Név és dátum kell.");
  const km = Number(String(body.distance_km || "").replace(",", "."));
  const id = `race-${ctx.owner}-${Date.now()}`;
  await sql(
    `insert into races (id, owner, name, race_date, sport, distance_m, goal_sec, status)
     values ($1,$2,$3,$4,'run',$5,$6,'planned')`,
    [id, ctx.owner, name.slice(0, 120), race_date, Number.isFinite(km) ? km * 1000 : null, parseTime(body.goal)],
  );
  return json({ id });
}
