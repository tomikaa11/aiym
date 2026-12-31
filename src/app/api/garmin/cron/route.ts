import { optionalViewer } from "@/lib/auth";
import { mayOperatePersonalGarmin } from "@/lib/garmin/bind";
import { syncBoundAthlete } from "@/lib/garmin/sync";
import { fail, json } from "@/lib/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function cronAuthorized(request: Request, identity: Awaited<ReturnType<typeof optionalViewer>>) {
  const secret = process.env.CRON_SECRET;
  const bearer = request.headers.get("authorization");
  if (secret && bearer === `Bearer ${secret}`) return true;
  if (!identity.verified) return false;
  if (identity.kind === "person" && mayOperatePersonalGarmin(identity)) return true;
  if (identity.kind === "key" && identity.ownerUserId) return true;
  return false;
}

/** Host cron (and signed-in callers) sync the bound athlete even when no page is open. */
export async function GET(request: Request) {
  const identity = await optionalViewer(request);
  if (!cronAuthorized(request, identity)) {
    return fail("Nincs jogosultság a háttérszinkronhoz.", 401);
  }
  try {
    const result = await syncBoundAthlete();
    return json(result);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Szinkron hiba", 502);
  }
}
