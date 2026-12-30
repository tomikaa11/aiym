import { encryptSecret } from "../crypto";
import { sql } from "../db";
import { claimPersonalKey, mayOperatePersonalGarmin, personalKeyHolder, type GarminViewer } from "./bind";
import { garminPersonalKey } from "./config";
import { obtainToken, pullPersonal } from "./personal";

export async function syncOwner(owner: string, identity: GarminViewer, opts?: { days?: number }) {
  const days = opts?.days ?? 28;
  const key = garminPersonalKey();
  if (!key) {
    throw new Error(
      "A GARMIN_PERSONAL_API_KEY nincs beállítva. Add meg az Apps > App Secrets oldalon, majd szinkronizálj újra.",
    );
  }
  if (!mayOperatePersonalGarmin(identity)) {
    throw new Error("Ez a Garmin-fiók egy másik felhasználóhoz tartozik.");
  }

  await claimPersonalKey(owner, identity);
  const holder = await personalKeyHolder();
  if (holder !== owner) {
    throw new Error("Ez a Garmin-fiók egy másik felhasználóhoz tartozik.");
  }

  await sql(
    `insert into garmin_accounts (owner, mode, connected_at, last_error)
     values ($1, 'personal', now(), null)
     on conflict (owner) do update set mode = 'personal'`,
    [owner],
  );

  try {
    const token = await obtainToken(key);
    const result = await pullPersonal(owner, token.access, days);
    const warning =
      result.notes.filter((n) => /hiba|401|403|404/.test(n)).slice(0, 6).join(" · ") || null;
    const stored = await encryptSecret(token.access);
    await sql(
      `update garmin_accounts
       set access_token = $2, token_expires_at = $3, last_sync_at = now(), last_error = $4, mode = 'personal'
       where owner = $1`,
      [owner, stored, new Date(token.exp * 1000).toISOString(), warning],
    );
    return { used: "personal" as const, notes: result.notes, last_sync_at: new Date().toISOString() };
  } catch (e) {
    const msg = e instanceof Error ? e.message.slice(0, 280) : "Szinkron hiba";
    await sql(`update garmin_accounts set last_error = $2 where owner = $1`, [owner, msg]);
    throw e;
  }
}