import { fail, json, withUser } from "@/lib/http";
import { syncOwner } from "@/lib/garmin/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  try {
    const result = await syncOwner(ctx.owner);
    return json(result);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Szinkron hiba", 502);
  }
}
