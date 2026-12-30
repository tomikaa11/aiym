"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { huRelative } from "@/lib/format";

const STALE_MS = 30 * 60 * 1000;

export function SyncStatus({
  lastSyncAt,
  lastError,
  canSync,
}: {
  lastSyncAt: string | null;
  lastError: string | null;
  canSync: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const started = useRef(false);

  const stale =
    canSync && (!lastSyncAt || Date.now() - new Date(lastSyncAt).getTime() > STALE_MS);

  useEffect(() => {
    if (!stale || started.current) return;
    if (typeof sessionStorage !== "undefined") {
      const until = Number(sessionStorage.getItem("irondash-autosync") || 0);
      if (until > Date.now()) return;
      sessionStorage.setItem("irondash-autosync", String(Date.now() + STALE_MS));
    }
    started.current = true;
    setBusy(true);
    fetch("/api/garmin/sync", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })
      .then(async (res) => {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          setLocalError(json.error || `Hiba (${res.status})`);
          sessionStorage.removeItem("irondash-autosync");
        }
        router.refresh();
      })
      .catch((e) => {
        setLocalError(e instanceof Error ? e.message : "Szinkron hiba");
        sessionStorage.removeItem("irondash-autosync");
      })
      .finally(() => setBusy(false));
  }, [stale, router]);

  const error = localError || lastError;
  const tone = busy ? "text-aqua-300" : error && !lastSyncAt ? "text-pulse" : stale ? "text-load" : "text-mist-500";
  const label = busy
    ? "Szinkronizálás…"
    : error && !lastSyncAt
      ? "Szinkron hiba"
      : lastSyncAt
        ? `Utolsó szinkron: ${huRelative(lastSyncAt)}`
        : canSync
          ? "Még nem volt szinkron"
          : "Helyi előnézet";

  return (
    <div className="max-w-[14rem] text-right sm:max-w-[18rem]">
      <div className={`text-xs ${tone}`}>{label}</div>
      {error && !busy && (
        <div className="max-w-[18rem] truncate text-[10px] text-pulse" title={error}>
          {error}
        </div>
      )}
    </div>
  );
}
