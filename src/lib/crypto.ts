import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { sql } from "./db";

async function loadKey(): Promise<Buffer> {
  const rows = await sql<{ v: string }>("select v from app_kv where k = $1", ["enc_key"]);
  if (rows[0]) return Buffer.from(rows[0].v, "hex");
  const key = randomBytes(32);
  await sql("insert into app_kv (k, v) values ($1, $2) on conflict (k) do nothing", [
    "enc_key",
    key.toString("hex"),
  ]);
  const stored = await sql<{ v: string }>("select v from app_kv where k = $1", ["enc_key"]);
  return Buffer.from(stored[0]?.v ?? key.toString("hex"), "hex");
}

export async function encryptSecret(plain: string): Promise<string> {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await loadKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64");
}

export async function decryptSecret(payload: string): Promise<string> {
  const buf = Buffer.from(payload, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", await loadKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
