"use client";
import { useState } from "react";

// Kategorijske boje za tamnu podlogu (validirano: validate_palette.js --mode dark). Fiksni redoslijed.
export const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b"];
const SURFACE = "#171717", GRID = "#2e2e2e", MUTED = "#9c9c9c";

export interface Series { name: string; values: number[] }

const nice = (max: number) => {
  if (max <= 0) return 4;
  const p = 10 ** Math.floor(Math.log10(max)), f = max / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
};
const fmt = (n: number) => (n >= 10000 ? `${Math.round(n / 1000)}K` : String(Math.round(n)));
const short = (d: string) => `${+d.slice(8)}.${+d.slice(5, 7)}.`;

/** Linijski grafikon: 2 px linije, hairline mreža, krug na kraju, crosshair s očitanjem (dodir/miš), legenda. */
export default function LineChart({ dates, series }: { dates: string[]; series: Series[] }) {
  const W = 360, H = 190, L = 34, R = 12, T = 10, B = 22;
  const n = dates.length, yMax = nice(Math.max(0, ...series.flatMap((s) => s.values)));
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, n - 1);
  const y = (v: number) => T + (1 - v / yMax) * (H - T - B);
  const [hover, setHover] = useState<number | null>(null);
  const at = hover ?? n - 1;

  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))));
  };

  return (
    <div>
      <div className="mb-2 min-h-[56px] text-sm" aria-live="polite">
        <p className="text-neutral-400">{short(dates[at])} {hover === null ? "(zadnji dan, dodirni grafikon)" : ""}</p>
        <ul className="mt-1 grid grid-cols-1 gap-x-4 gap-y-0.5">
          {series.map((s, i) => (
            <li key={s.name} className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: SERIES[i] }} aria-hidden />
              <span className="min-w-0 flex-1 truncate">{s.name}</span>
              <span className="tabular-nums">{s.values[at]}</span>
            </li>
          ))}
        </ul>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y select-none" role="img"
        aria-label="Dnevni pregledi po videu, zadnjih 28 dana" onPointerMove={move} onPointerDown={move} onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(yMax * t)} y2={y(yMax * t)} stroke={GRID} strokeWidth={1} />
            <text x={L - 6} y={y(yMax * t) + 4} textAnchor="end" fontSize="10" fill={MUTED}>{fmt(yMax * t)}</text>
          </g>
        ))}
        {[0, Math.floor((n - 1) / 2), n - 1].map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fontSize="10" fill={MUTED}>{short(dates[i])}</text>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke={MUTED} strokeWidth={1} />}
        {series.map((s, i) => (
          <g key={s.name}>
            <polyline fill="none" stroke={SERIES[i]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
              points={s.values.map((v, j) => `${x(j)},${y(v)}`).join(" ")} />
            <circle cx={x(at)} cy={y(s.values[at])} r={4} fill={SERIES[i]} stroke={SURFACE} strokeWidth={2} />
          </g>
        ))}
      </svg>
    </div>
  );
}
