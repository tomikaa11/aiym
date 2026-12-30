import { mayOperatePersonalGarmin } from "@/lib/garmin/bind";
import { syncOwner } from "@/lib/garmin/sync";
import { fail, json, withUser } from "@/lib/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  if (!mayOperatePersonalGarmin(ctx.identity)) {
    return fail("Ez a Garmin-fiók egy másik felhasználóhoz tartozik.", 403);
  }
  try {
    const result = await syncOwner(ctx.owner, ctx.identity);
    return json(result);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Szinkron hiba", 502);
  }
}
