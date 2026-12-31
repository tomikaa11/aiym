"use client";

import { useId } from "react";
import { useStrokeDraw } from "@/lib/motion";

function dims(values: number[], w: number, h: number, pad = 8) {
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = pad + (i / Math.max(values.length - 1, 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / span) * (h - pad * 2);
    return { x, y, v };
  });
  return { pts, min, max };
}

export function AreaChart({
  values,
  labels,
  color = "#2c4a44",
  height = 140,
}: {
  values: number[];
  labels?: (string | undefined)[];
  color?: string;
  height?: number;
}) {
  const w = 640;
  const h = height;
  const gid = useId().replace(/:/g, "");
  const lineRef = useStrokeDraw<SVGPathElement>(values.join(","));
  if (values.length === 0) {
    return <div className="text-sm text-mist-500">Nincs megjeleníthető adat.</div>;
  }
  const { pts } = dims(values, w, h);
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts.at(-1)!.x},${h} L${pts[0].x},${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img">
      <defs>
        <linearGradient id={`g-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#g-${gid})`} className="chart-fill" />
      <path ref={lineRef} d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      {labels && labels.length > 1 && (
        <>
          <text x="8" y={h - 2} fill="#6b6b6b" fontSize="10">
            {labels[0]}
          </text>
          <text x={w - 8} y={h - 2} fill="#6b6b6b" fontSize="10" textAnchor="end">
            {labels.at(-1)}
          </text>
        </>
      )}
    </svg>
  );
}

export function BarChart({
  values,
  color = "#4a5878",
  height = 120,
}: {
  values: number[];
  color?: string;
  height?: number;
}) {
  const w = 640;
  const h = height;
  if (!values.length) return <div className="text-sm text-mist-500">Nincs adat.</div>;
  const max = Math.max(...values, 1);
  const gap = 2;
  const barW = (w - gap * values.length) / values.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full">
      {values.map((v, i) => {
        const bh = (v / max) * (h - 8);
        return (
          <rect
            key={i}
            x={i * (barW + gap)}
            y={h - bh}
            width={barW}
            height={bh}
            rx="2"
            fill={color}
            opacity={0.55 + (v / max) * 0.45}
            className="chart-bar"
            style={{ animationDelay: `${Math.min(i, 24) * 28}ms` }}
          />
        );
      })}
    </svg>
  );
}

export function Gauge({
  value,
  label,
  color = "#2c4a44",
}: {
  value: number;
  label: string;
  color?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const r = 54;
  const c = 2 * Math.PI * r;
  const dash = (v / 100) * c * 0.75;
  const gap = c - dash;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 140 140" className="h-28 w-28">
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="#ddd9d0"
          strokeWidth="12"
          strokeDasharray={`${c * 0.75} ${c}`}
          strokeDashoffset={c * 0.125}
          strokeLinecap="round"
          transform="rotate(135 70 70)"
        />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeDasharray={`${dash} ${gap}`}
          strokeDashoffset={c * 0.125}
          strokeLinecap="round"
          transform="rotate(135 70 70)"
          className="chart-gauge"
          style={{ ["--gauge-dash" as string]: String(dash), ["--gauge-gap" as string]: String(gap) }}
        />
        <text x="70" y="76" textAnchor="middle" fill="#171717" fontSize="28" fontFamily="var(--font-ibm)" fontWeight="600">
          {Math.round(v)}
        </text>
      </svg>
      <div>
        <div className="text-xs uppercase tracking-[0.2em] text-mist-500">{label}</div>
        <div className="mt-1 text-sm text-mist-300">0–100 készültségi index alvás, HRV és Body Battery alapján.</div>
      </div>
    </div>
  );
}

export function Hypnogram({
  stages,
}: {
  stages: { t: number; stage: "awake" | "rem" | "light" | "deep"; dur: number }[];
}) {
  const order = { awake: 0, rem: 1, light: 2, deep: 3 };
  const colors = { awake: "#8a6a24", rem: "#4a5878", light: "#7a8494", deep: "#2c4a44" };
  const total = stages.reduce((a, s) => a + s.dur, 0) || 1;
  const w = 640;
  const h = 90;
  let x = 0;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full">
      {stages.map((s, i) => {
        const bw = (s.dur / total) * w;
        const y = order[s.stage] * 18 + 8;
        const el = (
          <rect
            key={i}
            x={x}
            y={y}
            width={Math.max(bw, 1)}
            height="16"
            rx="3"
            fill={colors[s.stage]}
            className="chart-bar"
            style={{ animationDelay: `${i * 40}ms` }}
          />
        );
        x += bw;
        return el;
      })}
    </svg>
  );
}

export function MiniMap({ points }: { points: { lat: number; lon: number }[] }) {
  const lineRef = useStrokeDraw<SVGPathElement>(points.map((p) => `${p.lat},${p.lon}`).join("|"));
  if (points.length < 2) return <div className="text-sm text-mist-500">Nincs GPS nyomvonal.</div>;
  const lats = points.map((p) => p.lat);
  const lons = points.map((p) => p.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const w = 400;
  const h = 280;
  const sx = (lon: number) => ((lon - minLon) / (maxLon - minLon || 1)) * (w - 16) + 8;
  const sy = (lat: number) => (1 - (lat - minLat) / (maxLat - minLat || 1)) * (h - 16) + 8;
  const d = points.map((p, i) => `${i ? "L" : "M"}${sx(p.lon).toFixed(1)},${sy(p.lat).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full rounded-xl bg-ink-900">
      <path ref={lineRef} d={d} fill="none" stroke="#2c4a44" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}
