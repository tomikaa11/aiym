"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { huRelative } from "@/lib/format";
import {
  GARMIN_AUTO_SYNC_HU,
  GARMIN_AUTO_SYNC_MS,
  autoSyncWaitMs,
  markAutoSyncAttempt,
  syncHealth,
} from "@/lib/garmin/schedule";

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
  const inflight = useRef(false);

  useEffect(() => {
    if (!canSync) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = (ms: number) => {
      timer = setTimeout(() => {
        void kick();
      }, ms);
    };

    const kick = async () => {
      if (cancelled || inflight.current) return;
      inflight.current = true;
      markAutoSyncAttempt();
      setBusy(true);
      try {
        const res = await fetch("/api/garmin/sync", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
        });
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) setLocalError(json.error || `Hiba (${res.status})`);
        else setLocalError(null);
        router.refresh();
      } catch (e) {
        setLocalError(e instanceof Error ? e.message : "Szinkron hiba");
      } finally {
        inflight.current = false;
        setBusy(false);
        if (!cancelled) schedule(GARMIN_AUTO_SYNC_MS);
      }
    };

    const arm = () => {
      if (cancelled || inflight.current) return;
      if (timer) clearTimeout(timer);
      const wait = autoSyncWaitMs(lastSyncAt);
      if (wait <= 0) void kick();
      else schedule(wait);
    };

    arm();
    const onVis = () => {
      if (document.visibilityState === "visible") arm();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [canSync, lastSyncAt, router]);

  const error = localError || lastError;
  const health = canSync ? syncHealth(lastSyncAt, error) : null;
  const tone = busy ? "text-aqua-300" : health ? "text-pulse" : "text-mist-500";
  const label = busy
    ? "Szinkronizálás…"
    : health?.kind === "fail"
      ? "Szinkron hiba"
      : health?.kind === "stall"
        ? "Szinkron elakadt"
        : lastSyncAt
          ? `Utolsó szinkron: ${huRelative(lastSyncAt)}`
          : canSync
            ? "Még nem volt szinkron"
            : "Helyi előnézet";

  return (
    <div className="max-w-[11.5rem] text-right sm:max-w-[20rem]">
      <div className={`text-xs ${tone}`}>{label}</div>
      <div className="text-[10px] text-mist-500 sm:text-[11px]">Automatikus: {GARMIN_AUTO_SYNC_HU}</div>
      {error && !busy && (
        <div className="truncate text-[10px] text-pulse" title={error}>
          {error}
        </div>
      )}
    </div>
  );
}
