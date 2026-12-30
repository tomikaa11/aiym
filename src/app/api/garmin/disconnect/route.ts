import { sql } from "@/lib/db";
import { releasePersonalKey } from "@/lib/garmin/bind";
import { json, withUser } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  await releasePersonalKey(ctx.owner);
  await sql("delete from garmin_accounts where owner = $1", [ctx.owner]);
  return json({ ok: true });
}
