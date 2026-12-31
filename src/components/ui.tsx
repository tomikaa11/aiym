import Link from "next/link";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-ink-600/90 bg-ink-800 p-5 shadow-sm transition duration-300 ease-out hover:border-ink-600 hover:shadow-glow motion-safe:hover:-translate-y-0.5 ${className}`}
    >
      {children}
    </section>
  );
}

export function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-aqua-400">{children}</p>;
}

export function Metric({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "pulse" | "sleep" | "load" | "ready";
}) {
  const color =
    tone === "pulse"
      ? "text-pulse"
      : tone === "sleep"
        ? "text-sleep"
        : tone === "load"
          ? "text-load"
          : tone === "ready"
            ? "text-ready"
            : "text-mist-100";
  return (
    <Card>
      <div className="text-xs text-mist-500">{label}</div>
      <div className={`mt-2 font-mono text-3xl font-semibold tracking-tight ${color}`}>{value}</div>
      {hint && <div className="mt-2 text-xs text-mist-500">{hint}</div>}
    </Card>
  );
}

export function MetricGrid({
  groups,
}: {
  groups: { group: string; items: { label: string; value: string; unit?: string }[] }[];
}) {
  if (!groups.length) return null;
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <Card key={g.group}>
          <h2 className="mb-4 text-sm font-medium text-mist-500">{g.group}</h2>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((it) => (
              <div key={it.label} className="border-b border-ink-600/80 pb-2">
                <dt className="text-xs text-mist-500">{it.label}</dt>
                <dd className="mt-1 font-mono text-lg text-mist-100">
                  {it.value}
                  {it.unit ? <span className="ml-1 text-xs text-mist-500">{it.unit}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      ))}
    </div>
  );
}

export function Banner({
  tone,
  title,
  children,
}: {
  tone: "demo" | "live" | "warn" | "info" | "fail";
  title: string;
  children: React.ReactNode;
}) {
  const border =
    tone === "live"
      ? "border-aqua-500/40"
      : tone === "warn"
        ? "border-load/40"
        : tone === "fail"
          ? "border-pulse/50"
          : tone === "demo"
            ? "border-sleep/40"
            : "border-ink-600";
  return (
    <div className={`rounded-xl border ${border} bg-ink-800 px-4 py-3 text-sm text-mist-300 transition duration-300`}>
      <div className="font-medium text-mist-100">{title}</div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export function Pill({ children, live }: { children: React.ReactNode; live?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${
        live ? "border-aqua-500/40 bg-aqua-500/10 text-aqua-300" : "border-ink-600 text-mist-500"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-aqua-400" : "bg-mist-500"}`} />
      {children}
    </span>
  );
}

export function PageTitle({
  kicker,
  title,
  action,
}: {
  kicker: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <Kicker>{kicker}</Kicker>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{title}</h1>
      </div>
      {action}
    </div>
  );
}

export function Empty({ href = "/csatlakozas" }: { href?: string }) {
  return (
    <Card className="py-16 text-center">
      <p className="text-lg text-mist-100">Még nincs Garmin adat.</p>
      <p className="mt-2 text-sm text-mist-500">
        Csatlakoztasd a Garmin Connect fiókot, vagy tölts be exportot / mintaadatot.
      </p>
      <Link
        href={href}
        className="mt-6 inline-flex rounded-full bg-mist-100 px-5 py-2 text-sm font-semibold text-ink-800 transition duration-200 ease-out hover:bg-aqua-400 hover:text-ink-900"
      >
        Garmin csatlakozás
      </Link>
    </Card>
  );
}

export function SourceTag({ source }: { source: string }) {
  const label = source === "garmin" ? "Garmin" : source === "import" ? "Import" : "Minta";
  return <span className="rounded bg-ink-700 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-mist-500">{label}</span>;
}
