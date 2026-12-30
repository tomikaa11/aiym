"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { SyncStatus } from "./sync-status";
import { Pill } from "./ui";

export function Shell({
  children,
  name,
  garminLive,
  simulated,
  lastSyncAt,
  lastError,
  canSync,
}: {
  children: React.ReactNode;
  name: string;
  garminLive: boolean;
  simulated: boolean;
  lastSyncAt: string | null;
  lastError: string | null;
  canSync: boolean;
}) {
  const path = usePathname();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-ink-600 bg-ink-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="shrink-0">
            <div className="text-sm font-semibold tracking-[0.22em] text-aqua-400">IRONDASH</div>
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            <Pill live={garminLive}>{garminLive ? "Garmin élő" : "Nincs fiók"}</Pill>
            <SyncStatus lastSyncAt={lastSyncAt} lastError={lastError} canSync={canSync} />
          </div>
        </div>
        <nav className="hidden justify-center border-t border-ink-600 px-3 py-2 md:flex">
          <div className="flex max-w-5xl flex-wrap items-center justify-center gap-1">
            {NAV.map((item) => {
              const active = path === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3 py-1.5 text-[13px] ${
                    active ? "bg-ink-700 font-medium text-mist-100" : "text-mist-500 hover:bg-ink-700 hover:text-mist-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 md:pb-10">
        <div className="mb-6 flex items-baseline justify-between gap-3 text-xs text-mist-500">
          <span>{name}</span>
          <span>
            {simulated ? "Helyi szimulált néző" : "Grok Build identitás"} · Európa/Budapest · metrikus
          </span>
        </div>
        {children}
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-ink-600 bg-ink-900/95 backdrop-blur md:hidden">
        <div className="flex items-center justify-center gap-0.5 overflow-x-auto px-2 py-2">
          {NAV.map((item) => {
            const active = path === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 rounded-full px-2.5 py-1.5 text-[11px] ${
                  active ? "bg-ink-700 font-medium text-mist-100" : "text-mist-500"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
