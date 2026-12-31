"use client";

import { Banner } from "./ui";
import { syncHealth } from "@/lib/garmin/schedule";

export function SyncNotice({
  lastSyncAt,
  lastError,
  canSync,
}: {
  lastSyncAt: string | null;
  lastError: string | null;
  canSync: boolean;
}) {
  if (!canSync) return null;
  const health = syncHealth(lastSyncAt, lastError);
  if (!health) return null;
  const tone = health.kind === "fail" ? "fail" : "warn";
  return (
    <div className="mx-auto max-w-6xl px-3 pb-3 sm:px-4">
      <Banner tone={tone} title={health.title}>
        {health.body}{" "}
        <a href="/csatlakozas" className="text-aqua-300 underline">
          Kézi szinkron
        </a>
      </Banner>
    </div>
  );
}
