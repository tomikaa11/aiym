"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { Pill } from "./ui";

export function Shell({
  children,
  name,
  garminLive,
  simulated,
}: {
  children: React.ReactNode;
  name: string;
  garminLive: boolean;
  simulated: boolean;
}) {
  const path = usePathname();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-ink-600 bg-ink-900/90 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <Link href="/" className="block">
            <div className="font-semibold tracking-[0.18em] text-aqua-300">SPORTFORMA</div>
            <div className="mt-1 text-xs text-mist-500">Garmin Health · Wellness</div>
          </Link>
          <div className="lg:mt-4">
            <Pill live={garminLive}>{garminLive ? "Garmin élő" : "Nincs fiók"}</Pill>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:space-y-0.5 lg:overflow-visible lg:px-3 lg:pb-8">
          {NAV.map((item) => {
            const active = path === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block shrink-0 rounded-xl px-3 py-2 text-sm ${
                  active ? "bg-ink-700 text-mist-100" : "text-mist-500 hover:bg-ink-800 hover:text-mist-100"
                }`}
              >
                <span className="block">{item.label}</span>
                <span className="hidden text-[10px] uppercase tracking-wider text-mist-500 lg:block">
                  {item.kicker}
                </span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-between border-b border-ink-600 px-6 py-4">
          <div>
            <div className="text-sm text-mist-100">{name}</div>
            <div className="text-xs text-mist-500">
              {simulated ? "Helyi szimulált néző (nem a Garmin-bejelentkezés)" : "Grok Build identitás"}
              {" · "}Európa/Budapest · metrikus
            </div>
          </div>
          <Link href="/csatlakozas" className="text-sm text-aqua-300 hover:underline">
            Csatlakozás
          </Link>
        </header>
        <main className="px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
