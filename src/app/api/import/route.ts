import { importFiles } from "@/lib/garmin/import";
import { fail, json, withUser } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await withUser(request);
  if (ctx.error) return ctx.error;
  const form = await request.formData();
  const files: { name: string; bytes: Buffer }[] = [];
  for (const value of form.getAll("files")) {
    if (typeof value === "object" && "arrayBuffer" in value) {
      const f = value as File;
      files.push({ name: f.name, bytes: Buffer.from(await f.arrayBuffer()) });
    }
  }
  if (!files.length) return fail("Nincs fájl.");
  if (files.length > 20) return fail("Legfeljebb 20 fájl.");
  if (files.some((f) => f.bytes.length > 8_000_000)) return fail("Egy fájl max. 8 MB.");
  try {
    const imported = await importFiles(ctx.owner, files);
    return json({ imported });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Import hiba");
  }
}
