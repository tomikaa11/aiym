import { sql } from "@/lib/db";
import { json, withUser } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  await sql("delete from garmin_accounts where owner = $1", [ctx.owner]);
  return json({ ok: true });
}
