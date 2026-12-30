import { sql } from "@/lib/db";
import { releasePersonalKey } from "@/lib/garmin/bind";
import { fail, json, withUser } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  if (ctx.identity.kind !== "person") {
    return fail("Ez a Garmin-fiók egy másik felhasználóhoz tartozik.", 403);
  }
  await releasePersonalKey(ctx.owner);
  await sql("delete from garmin_accounts where owner = $1", [ctx.owner]);
  return json({ ok: true });
}
