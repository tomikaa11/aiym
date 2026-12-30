import { json, withUser } from "@/lib/http";
import { seedDemo } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  const tally = await seedDemo(ctx.owner);
  return json({ ok: true, tally });
}
