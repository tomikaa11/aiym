"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, navActive } from "@/lib/nav";
import { SyncNotice } from "./sync-notice";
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
      <header className="sticky top-0 z-20 border-b border-ink-600/80 bg-ink-800/90 backdrop-blur-xl">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 sm:px-4">
          <div className="justify-self-start">
            <Pill live={garminLive}>{garminLive ? "Garmin élő" : "Nincs fiók"}</Pill>
          </div>
          <Link href="/" className="justify-self-center text-center transition-opacity hover:opacity-80">
            <div className="text-[11px] font-semibold tracking-[0.32em] text-aqua-400 sm:text-sm">IRONDASH</div>
          </Link>
          <div className="justify-self-end">
            <SyncStatus lastSyncAt={lastSyncAt} lastError={lastError} canSync={canSync} />
          </div>
        </div>
        <nav className="px-3 pb-2.5 sm:px-4" aria-label="Főmenü">
          <div className="mx-auto max-w-6xl rounded-2xl bg-ink-900/90 p-1 ring-1 ring-ink-600/90">
            <ul className="flex flex-wrap items-center justify-center gap-0.5">
              {NAV.map((item) => {
                const active = navActive(path, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex min-h-10 items-center rounded-xl px-2.5 text-[12px] transition-all duration-200 ease-out sm:min-h-9 sm:px-3 sm:text-[13px] ${
                        active
                          ? "bg-aqua-400 font-semibold text-ink-900 shadow-sm"
                          : "text-mist-500 hover:bg-ink-700 hover:text-mist-100"
                      }`}
                    >
                      <span className="sm:hidden">{item.short}</span>
                      <span className="hidden sm:inline">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
        <SyncNotice lastSyncAt={lastSyncAt} lastError={lastError} canSync={canSync} />
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:pt-8">
        <div className="mb-6 flex items-baseline justify-between gap-3 text-xs text-mist-500">
          <span>{name}</span>
          <span>
            {simulated ? "Helyi szimulált néző" : "Grok Build identitás"} · Európa/Budapest · metrikus
          </span>
        </div>
        <div className="rise-in">{children}</div>
      </div>
    </div>
  );
}
