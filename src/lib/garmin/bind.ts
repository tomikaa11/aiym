import { sql } from "../db";
import { garminPersonalKey } from "./config";

const HOLDER_KEY = "garmin_personal_owner";

export async function personalKeyHolder(): Promise<string | null> {
  const rows = await sql<{ v: string }>("select v from app_kv where k = $1", [HOLDER_KEY]);
  return rows[0]?.v ?? null;
}

export async function canUsePersonalKey(owner: string): Promise<boolean> {
  if (!garminPersonalKey()) return false;
  const holder = await personalKeyHolder();
  return !holder || holder === owner;
}

export async function claimPersonalKey(owner: string): Promise<void> {
  if (!garminPersonalKey()) {
    throw new Error(
      "A GARMIN_PERSONAL_API_KEY nincs beállítva. Add meg az Apps > App Secrets oldalon, majd szinkronizálj újra.",
    );
  }
  await sql("insert into app_kv (k, v) values ($1, $2) on conflict (k) do nothing", [HOLDER_KEY, owner]);
  const holder = await personalKeyHolder();
  if (holder !== owner) {
    throw new Error("Ez a Garmin-fiók egy másik felhasználóhoz tartozik.");
  }
}

export async function releasePersonalKey(owner: string): Promise<void> {
  const holder = await personalKeyHolder();
  if (holder !== owner) return;
  await sql("delete from app_kv where k = $1", [HOLDER_KEY]);
}

export async function garminStatus(owner: string) {
  return {
    personalEnv: await canUsePersonalKey(owner),
  };
}