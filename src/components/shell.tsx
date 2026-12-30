"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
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
  const activeRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [path]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-ink-600/90 bg-ink-800/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 sm:px-4">
          <div className="justify-self-start">
            <Pill live={garminLive}>{garminLive ? "Garmin élő" : "Nincs fiók"}</Pill>
          </div>
          <Link href="/" className="justify-self-center text-center">
            <div className="text-[11px] font-semibold tracking-[0.28em] text-aqua-400 sm:text-sm">IRONDASH</div>
          </Link>
          <div className="justify-self-end">
            <SyncStatus lastSyncAt={lastSyncAt} lastError={lastError} canSync={canSync} />
          </div>
        </div>
        <nav className="border-t border-ink-600/80" aria-label="Főmenü">
          <div className="mx-auto flex max-w-6xl justify-start gap-0.5 overflow-x-auto px-2 py-1.5 [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-4 sm:py-2 [&::-webkit-scrollbar]:hidden">
            {NAV.map((item) => {
              const active = path === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={active ? activeRef : undefined}
                  className={`relative inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-[12px] transition-colors sm:min-h-9 sm:px-3.5 sm:text-[13px] ${
                    active
                      ? "bg-ink-950 font-medium text-mist-100 shadow-sm"
                      : "text-mist-500 hover:bg-ink-700 hover:text-mist-100"
                  }`}
                >
                  <span className="sm:hidden">{item.short}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:pt-8">
        <div className="mb-6 flex items-baseline justify-between gap-3 text-xs text-mist-500">
          <span>{name}</span>
          <span>
            {simulated ? "Helyi szimulált néző" : "Grok Build identitás"} · Európa/Budapest · metrikus
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}