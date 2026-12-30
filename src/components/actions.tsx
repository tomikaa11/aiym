"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

async function post(url: string, body?: FormData | object) {
  const init: RequestInit =
    body instanceof FormData
      ? { method: "POST", body }
      : {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: body ? JSON.stringify(body) : "{}",
        };
  const res = await fetch(url, init);
  const json = (await res.json().catch(() => ({}))) as { error?: string; url?: string };
  if (!res.ok) throw new Error(json.error || `Hiba (${res.status})`);
  return json;
}

function Btn({
  children,
  onClick,
  busy,
  disabled,
  tone = "primary",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  busy?: boolean;
  disabled?: boolean;
  tone?: "primary" | "ghost" | "danger";
  type?: "button" | "submit";
}) {
  const cls =
    tone === "primary"
      ? "bg-mist-100 text-ink-800 hover:bg-mist-300"
      : tone === "danger"
        ? "border border-pulse/40 text-pulse hover:bg-pulse/10"
        : "border border-ink-600 text-mist-100 hover:bg-ink-700";
  return (
    <button
      type={type}
      disabled={busy || disabled}
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-60 ${cls}`}
    >
      {busy ? "Folyamatban…" : children}
    </button>
  );
}

export function SyncButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <div>
      <Btn
        busy={busy}
        onClick={async () => {
          setBusy(true);
          setMsg("");
          try {
            const json = await post("/api/garmin/sync");
            setMsg(`Szinkron kész (${(json as { used?: string }).used || "garmin"}).`);
            router.refresh();
          } catch (e) {
            setMsg(e instanceof Error ? e.message : "Hiba");
          } finally {
            setBusy(false);
          }
        }}
      >
        Adatok szinkronizálása
      </Btn>
      {msg && <p className="mt-2 text-sm text-mist-500">{msg}</p>}
    </div>
  );
}

export function DisconnectButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Btn
      tone="danger"
      busy={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await post("/api/garmin/disconnect");
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
    >
      Garmin leválasztása
    </Btn>
  );
}

export function DemoButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <div>
      <Btn
        tone="ghost"
        busy={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await post("/api/demo");
            setMsg("Mintaadatok betöltve.");
            router.refresh();
          } catch (e) {
            setMsg(e instanceof Error ? e.message : "Hiba");
          } finally {
            setBusy(false);
          }
        }}
      >
        Mintaadatok betöltése
      </Btn>
      {msg && <p className="mt-2 text-sm text-mist-500">{msg}</p>}
    </div>
  );
}

export function ImportForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const input = form.elements.namedItem("files") as HTMLInputElement;
        if (!input.files?.length) return;
        const fd = new FormData();
        for (const f of Array.from(input.files)) fd.append("files", f);
        setBusy(true);
        setMsg("");
        try {
          const json = await post("/api/import", fd);
          setMsg(`${(json as { imported?: string[] }).imported?.length ?? 0} fájl importálva.`);
          router.refresh();
        } catch (err) {
          setMsg(err instanceof Error ? err.message : "Hiba");
        } finally {
          setBusy(false);
        }
      }}
    >
      <input
        name="files"
        type="file"
        multiple
        accept=".fit,.gpx,.csv,.json"
        className="block w-full text-sm text-mist-300 file:mr-3 file:rounded-full file:border-0 file:bg-ink-700 file:px-4 file:py-2 file:text-mist-100"
      />
      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-mist-100 px-4 py-2 text-sm font-semibold text-ink-800 disabled:opacity-60"
      >
        {busy ? "Import…" : "Fájlok importálása"}
      </button>
      <p className="text-xs text-mist-500">Garmin Connect export CSV, FIT, GPX vagy JSON.</p>
      {msg && <p className="text-sm text-mist-300">{msg}</p>}
    </form>
  );
}

export function PlanForm() {
  const router = useRouter();
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr("");
        try {
          await post("/api/plan", { goal });
          router.refresh();
        } catch (e) {
          setErr(e instanceof Error ? e.message : "Hiba");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="plan-goal" className="block text-sm font-medium text-mist-100">
        Mi a célod?
      </label>
      <textarea
        id="plan-goal"
        name="goal"
        rows={2}
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
        placeholder="pl. triathlon, labdarúgás, futás, félmaraton…"
        className="w-full resize-none rounded-xl border border-ink-600 bg-ink-900 px-3 py-2.5 text-sm text-mist-100 placeholder:text-mist-500"
      />
      <p className="text-xs text-mist-500">
        Szabad szöveg. A motor triathlon / labdarúgás / futás / egyéb célokra szabja a 4 hetet a Garmin terhelés, alvás és HRV alapján.
      </p>
      <Btn busy={busy} type="submit" disabled={goal.trim().length < 2}>
        4 hetes terv készítése
      </Btn>
      {err && <p className="text-sm text-pulse">{err}</p>}
    </form>
  );
}

export function InsightsButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Btn
      busy={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await post("/api/insights");
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
    >
      Megfigyelések frissítése
    </Btn>
  );
}

export function RaceForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setBusy(true);
        try {
          await post("/api/races", Object.fromEntries(fd.entries()));
          (e.target as HTMLFormElement).reset();
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
    >
      <input name="name" required placeholder="Verseny neve" className="rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm" />
      <input name="race_date" type="date" required className="rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm" />
      <input name="distance_km" type="number" step="0.1" placeholder="Táv (km)" className="rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm" />
      <input name="goal" placeholder="Célidő (pl. 1:40:00)" className="rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm" />
      <button disabled={busy} className="rounded-full bg-mist-100 px-4 py-2 text-sm font-semibold text-ink-800 sm:col-span-2">
        Verseny mentése
      </button>
    </form>
  );
}

