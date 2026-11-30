/* Adapted from Affect UI (components/latency-range-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import "./index.css";

import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

/*
 * Latency Range – how fast an agent answers, hour by hour, like a blood-pressure chart.
 * Each hour is a bar from p50 to p95, pink above the target, the latest one large and in blue.
 * The hours are one tab stop and the one you're on is described in words, not only in pink.
 */

export type LatencyPoint = {
  /** Unique label, e.g. "14" for 14:00 */
  label: string;
  /** Typical time in ms */
  p50: number;
  /** Slow tail in ms */
  p95: number;
  /** Runs behind the hour, optional */
  runs?: number;
};

export type LatencyRangeProps = {
  /** Oldest first – the last one is now */
  points?: LatencyPoint[];
  /** The p95 to stay under, in ms */
  target?: number;
  /** Heading on the frame */
  title?: string;
  /** A small mark before the title – defaults to a pulse */
  icon?: ReactNode;
  /** Button label */
  actionLabel?: string;
  /** Shows the button when given */
  onAction?: () => void;
  /** Formats every time */
  formatMs?: (ms: number) => string;
  className?: string;
};

const DEFAULT_POINTS: LatencyPoint[] = [
  ["03", 631, 1544], ["04", 781, 2126], ["05", 644, 1826], ["06", 721, 1751],
  ["07", 733, 1932], ["08", 692, 1773], ["09", 760, 2206], ["10", 971, 2419],
  ["11", 1086, 2705], ["12", 1174, 3180], ["13", 1140, 3176], ["14", 1129, 3159],
  ["15", 1059, 3975], ["16", 1011, 2776], ["17", 859, 2146], ["18", 737, 1978],
].map(([label, p50, p95], i) => ({ label: label as string, p50: p50 as number, p95: p95 as number, runs: 40 + ((i * 17) % 120) }));

const defaultFormat = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

export function LatencyRange({
  points = DEFAULT_POINTS,
  target = 2500,
  title = "Support agent latency",
  icon,
  actionLabel = "Open",
  onAction,
  formatMs = defaultFormat,
  className,
}: LatencyRangeProps) {
  const [active, setActive] = useState<number | null>(null);
  const clean = (Array.isArray(points) ? points : []).filter(
    (p) => p && Number.isFinite(p.p50) && Number.isFinite(p.p95),
  ).map((p) => ({ ...p, p50: Math.min(p.p50, p.p95), p95: Math.max(p.p50, p.p95) }));
  const goal = Number.isFinite(target) && target > 0 ? target : 2500;
  const sorted = clean.map((p) => p.p95).sort((a, b) => a - b);
  const p90 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))] ?? goal;
  const max = Math.max(p90 * 1.25, goal * 1.06, 1);
  const nowPoint = clean[clean.length - 1];
  const shown = active !== null && clean[active] ? clean[active] : nowPoint;
  const above = shown ? shown.p95 > goal : false;
  const picked = active !== null ? clean[active] : undefined;
  const pickedX = active !== null && clean.length ? ((active + 0.5) / clean.length) * 100 : 0;
  const goalLine = (goal / max) * 100;

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!clean.length) return;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = Math.min((active ?? -1) + 1, clean.length - 1);
    else if (event.key === "ArrowLeft") next = Math.max((active ?? 0) - 1, 0);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = clean.length - 1;
    else if (event.key === "Escape") next = null;
    else return;
    event.preventDefault();
    setActive(next);
  };

  const tickEvery = clean.length > 20 ? 6 : clean.length > 12 ? 4 : 2;
  const formatRange = (lo: number, hi: number) => {
    const a = formatMs(lo);
    const b = formatMs(hi);
    return `${a.endsWith("s") && b.endsWith("s") ? a.slice(0, -1) : a} – ${b}`;
  };
  const chartLabel = picked
    ? `${picked.label}:00, p50 ${formatMs(picked.p50)}, p95 ${formatMs(picked.p95)}${picked.runs != null ? `, ${picked.runs} runs` : ""}${picked.p95 > goal ? `, above the ${formatMs(goal)} target` : ""} – arrow keys show each hour`
    : `Latency by hour, ${clean.length} hours – arrow keys show each one`;

  return (
    <div className={["ui-ltrc", className].filter(Boolean).join(" ")}>
      <header className="ui-ltrc__head">
        <span className="ui-ltrc__icon">
          {icon ?? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M1.5 8.5h2.6l1.6-4 2.6 8 1.8-5.5 1 1.5h3.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
        <span className="ui-ltrc__title" title={title}>{title}</span>
        {onAction && (
          <button type="button" className="ui-ltrc__btn" onClick={onAction}>
            {actionLabel}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M20 12L4 12M20 12L15 17M20 12L15 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </header>

      <div className="ui-ltrc__panel">
        <div className="ui-ltrc__now">
          <span className="ui-ltrc__pill">
            Now<span className="ui-ltrc__sep">·</span><b>{shown ? formatMs(shown.p95) : "—"}</b>
          </span>
          <span className="ui-ltrc__value">{shown ? formatRange(shown.p50, shown.p95) : "—"}</span>
          <span className="ui-ltrc__state" data-above={above ? "" : undefined}>
            {shown ? (above ? `Above the ${formatMs(goal)} target` : "Stable range") : "No data yet"}
          </span>
        </div>

        <div
          className="ui-ltrc__chart"
          role="group"
          tabIndex={clean.length ? 0 : undefined}
          aria-label={chartLabel}
          style={{ "--n": clean.length } as CSSProperties}
          data-picking={active !== null ? "" : undefined}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
        >
          <div className="ui-ltrc__plot">
            {clean.length === 0 ? (
              <span className="ui-ltrc__empty">No latency data</span>
            ) : (
              <div className="ui-ltrc__bars">
                <span className="ui-ltrc__goal" aria-hidden="true" style={{ bottom: `${((goal / max) * 100).toFixed(4)}%` }} />
                {clean.map((point, i) => {
                  const p50 = (point.p50 / max) * 100;
                  const p95 = (point.p95 / max) * 100;
                  const height = Math.max(p95 - p50, 0);
                  const cut = height > 0 ? Math.min(Math.max(((goalLine - p50) / height) * 100, 0), 100) : 100;
                  return (
                    <span
                      key={`${point.label}-${i}`}
                      className="ui-ltrc__bar"
                      data-on={active === i ? "" : undefined}
                      data-now={i === clean.length - 1 ? "" : undefined}
                      data-clip={point.p95 >= max ? "" : undefined}
                      style={{
                        "--x": `${((i + 0.5) / clean.length) * 100}%`,
                        "--lo": `${p50}%`,
                        "--h": `${height}%`,
                        "--cut": `${cut}%`,
                        "--d": `${i * 30}ms`,
                      } as CSSProperties}
                      onPointerEnter={() => setActive(i)}
                    />
                  );
                })}
              </div>
            )}
          </div>
          <div className="ui-ltrc__labels" aria-hidden="true">
            {clean.map((point, i) => (
              <span
                key={`${point.label}-${i}`}
                data-show={(clean.length - 1 - i) % tickEvery === 0 ? "" : undefined}
                data-on={active === i ? "" : undefined}
                style={{ "--x": `${((i + 0.5) / clean.length) * 100}%` } as CSSProperties}
              >
                {point.label}
              </span>
            ))}
          </div>
          {picked && (
            <div
              className="ui-ltrc__tip"
              role="status"
              aria-live="polite"
              data-side={pickedX > 62 ? "left" : undefined}
              style={{
                "--x": `${pickedX}%`,
                "--y": `${22 + (picked.p95 / max) * 96}px`,
              } as CSSProperties}
            >
              <span className="ui-ltrc__tip-head">{picked.label}:00</span>
              <span className="ui-ltrc__tip-muted">{picked.p95 > goal ? `Above the ${formatMs(goal)} target` : "Within target"}</span>
              <span className="ui-ltrc__tip-row"><span>p50</span><b>{formatMs(picked.p50)}</b></span>
              <span className="ui-ltrc__tip-row" data-above={picked.p95 > goal ? "" : undefined}><span>p95</span><b>{formatMs(picked.p95)}</b></span>
              {picked.runs != null && <span className="ui-ltrc__tip-row"><span>runs</span><b>{picked.runs}</b></span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
