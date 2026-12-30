import { sql } from "../db";
import { garminPersonalKey } from "./config";

const HOLDER_KEY = "garmin_personal_owner";
const FOREIGN_ACCOUNT = "Ez a Garmin-fiók egy másik felhasználóhoz tartozik.";

export type GarminViewer = {
  kind: string;
  appVisibility?: string;
  simulated?: boolean;
};

/** One Personal API key is one Garmin account. Only that athlete (a person on a private app) may use it. */
export function mayOperatePersonalGarmin(identity: GarminViewer): boolean {
  if (identity.kind !== "person") return false;
  if (identity.simulated) return true;
  return identity.appVisibility !== "team";
}

export async function personalKeyHolder(): Promise<string | null> {
  const rows = await sql<{ v: string }>("select v from app_kv where k = $1", [HOLDER_KEY]);
  return rows[0]?.v ?? null;
}

export async function canUsePersonalKey(owner: string, identity?: GarminViewer): Promise<boolean> {
  if (!garminPersonalKey()) return false;
  const holder = await personalKeyHolder();
  if (holder) return holder === owner;
  return Boolean(identity && mayOperatePersonalGarmin(identity));
}

export async function claimPersonalKey(owner: string, identity: GarminViewer): Promise<void> {
  if (!garminPersonalKey()) {
    throw new Error(
      "A GARMIN_PERSONAL_API_KEY nincs beállítva. Add meg az Apps > App Secrets oldalon, majd szinkronizálj újra.",
    );
  }
  if (!mayOperatePersonalGarmin(identity)) {
    throw new Error(FOREIGN_ACCOUNT);
  }
  await sql("insert into app_kv (k, v) values ($1, $2) on conflict (k) do nothing", [HOLDER_KEY, owner]);
  const holder = await personalKeyHolder();
  if (holder !== owner) {
    throw new Error(FOREIGN_ACCOUNT);
  }
}

export async function releasePersonalKey(owner: string): Promise<void> {
  const holder = await personalKeyHolder();
  if (holder !== owner) return;
  await sql("delete from app_kv where k = $1", [HOLDER_KEY]);
}

export async function garminStatus(owner: string, identity?: GarminViewer) {
  return {
    personalEnv: await canUsePersonalKey(owner, identity),
  };
}
