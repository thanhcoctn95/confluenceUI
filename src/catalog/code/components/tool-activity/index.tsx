/* Adapted from Affect UI (components/tool-activity-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import "./index.css";

import { useId, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

/*
 * Tool Activity – which tools an agent used, day by day, as a field of dots: one row per tool, one column per day,
 * each dot in its tool's color and stronger the busier that tool was (measured against its own busiest day).
 * Today's calls and the total sit on the left. The dots are one tab stop, walked with the arrow keys; the dot
 * you're on (hovered or picked) is the chart's description and shows a tooltip.
 */

export type ActivityTool = {
  id: string;
  name: string;
  /** Defaults to blue, pink, purple, cyan, orange, green, teal, amber (--ui-aact-c0 … c7) */
  color?: string;
};

export type ActivityDay = {
  /** Unique, e.g. "14" */
  label: string;
  /** Calls per tool id */
  counts: Record<string, number | undefined>;
};

export type ToolActivityProps = {
  /** One row each, top to bottom */
  tools: ActivityTool[];
  /** Oldest first – the last one is today */
  days: ActivityDay[];
  /** What a count is */
  unit?: string;
  /** Heading on the frame */
  title?: string;
  /** A small mark before the title – defaults to a bolt, in orange */
  icon?: ReactNode;
  actionLabel?: string;
  /** Shows the button on the top right */
  onAction?: () => void;
  className?: string;
};

type Pick = { d: number; t: number };

const COLORS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `var(--ui-aact-c${i})`);
const count = (n: number | undefined) => (n !== undefined && Number.isFinite(n) && n > 0 ? Math.round(n) : 0);
const full = (n: number) => n.toLocaleString("en-US");
// Short total: 99,999 in full, then 128k, then 1.29M / 12.9M. Rounds once and moves up a unit when the rounded
// value reaches the next one (upstream showed "1000k" for 999,500 and "10.00M" for 9,995,000).
const short = (n: number) => {
  if (n < 1e5) return full(n);
  const k = Math.round(n / 1e3);
  if (k < 1e3) return `${k}k`;
  const m = (n / 1e6).toFixed(2);
  return Number(m) < 10 ? `${m}M` : `${(n / 1e6).toFixed(1)}M`;
};

const Bolt = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M9.2 1.6 3.4 9h4.1l-.9 5.4L12.6 7H8.4l.8-5.4Z" fill="currentColor" />
  </svg>
);

const Arrow = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M20 12L4 12M20 12L15 17M20 12L15 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function ToolActivity({
  tools,
  days,
  unit = "calls",
  title = "Tool Activity",
  icon,
  actionLabel = "Open",
  onAction,
  className,
}: ToolActivityProps) {
  const tipId = `${useId()}-tip`;
  const [hover, setHover] = useState<Pick | null>(null);
  const [picked, setPicked] = useState<Pick | null>(null);
  const D = days.length;
  const T = tools.length;
  const colorOf = (t: number) => tools[t]?.color ?? COLORS[t % COLORS.length];
  const longest = days.reduce((n, d) => Math.max(n, d.label.length), 0);
  // Every n-th day is labelled, counted back from today, so labels never collide.
  const every = Math.max(2, Math.ceil((D * (longest * 6 + 12)) / 100));
  const peaks = tools.map((tool) => Math.max(1, ...days.map((d) => count(d.counts[tool.id]))));
  const today = D ? tools.reduce((n, tool) => n + count(days[D - 1].counts[tool.id]), 0) : 0;
  const total = days.reduce((n, d) => n + tools.reduce((m, tool) => m + count(d.counts[tool.id]), 0), 0);
  const at = hover ?? picked;
  const shown = at && at.d < D && at.t < T ? { day: days[at.d], tool: tools[at.t], n: count(days[at.d].counts[tools[at.t].id]) } : undefined;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!D || !T) return;
    const from = picked ?? { d: D - 1, t: 0 };
    if (e.key in KEYS) {
      e.preventDefault();
      // The first press only picks today's top dot; later presses move.
      const [dd, dt] = picked ? KEYS[e.key] : [0, 0];
      setPicked({ d: Math.max(0, Math.min(D - 1, from.d + dd)), t: Math.max(0, Math.min(T - 1, from.t + dt)) });
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setPicked({ d: e.key === "Home" ? 0 : D - 1, t: Math.min(from.t, T - 1) });
    } else if (e.key === "Escape") {
      setPicked(null);
    }
  };

  return (
    <div className={["ui-aact", className].filter(Boolean).join(" ")} style={{ "--D": Math.max(1, D), "--T": Math.max(1, T) } as CSSProperties}>
      <header className="ui-aact__head">
        <span className="ui-aact__icon">{icon ?? <Bolt />}</span>
        <span className="ui-aact__title" title={title}>
          {title}
        </span>
        {onAction && (
          <button type="button" className="ui-aact__btn" onClick={onAction}>
            {actionLabel}
            <Arrow />
          </button>
        )}
      </header>
      <div className="ui-aact__panel">
        <div className="ui-aact__now">
          <span className="ui-aact__pill">
            Today<span className="ui-aact__sep">·</span>
            <b>{full(today)}</b>
          </span>
          <span className="ui-aact__value">
            {short(total)} <span className="ui-aact__unit">{unit}</span>
          </span>
          <span className="ui-aact__state">
            {D} {D === 1 ? "day" : "days"} · {T} {T === 1 ? "tool" : "tools"}
          </span>
        </div>
        <div
          className="ui-aact__chart"
          role="group"
          tabIndex={D && T ? 0 : -1}
          aria-label={`${title}: ${full(total)} ${unit} over ${D} days – arrow keys show each day and tool`}
          aria-describedby={shown ? tipId : undefined}
          onKeyDown={onKeyDown}
          onBlur={() => setPicked(null)}
          onMouseLeave={() => setHover(null)}
          data-picking={shown ? "" : undefined}
        >
          <div className="ui-aact__plot">
            <div className="ui-aact__grid">
              {days.map((day, d) =>
                tools.map((tool, t) => {
                  const n = count(day.counts[tool.id]);
                  const on = at?.d === d && at?.t === t;
                  return (
                    <span
                      // Changes once a dot is first used, so it remounts and pops.
                      key={`${day.label}:${tool.id}:${+(n > 0)}`}
                      className="ui-aact__dot"
                      data-used={n > 0 ? "" : undefined}
                      data-on={on ? "" : undefined}
                      data-lit={at && (at.d === d || at.t === t) ? "" : undefined}
                      style={
                        {
                          gridColumn: d + 1,
                          gridRow: t + 1,
                          "--c": colorOf(t),
                          "--a": n > 0 ? 0.35 + 0.65 * (n / peaks[t]) : 1,
                          "--w": `${(d + t) * 14}ms`,
                        } as CSSProperties
                      }
                      onMouseEnter={() => setHover({ d, t })}
                    />
                  );
                }),
              )}
            </div>
            {shown && at && (
              <span
                key={`${at.d}:${at.t}`}
                id={tipId}
                role="tooltip"
                className="ui-aact__tip"
                data-side={at.d > D / 2 ? "left" : "right"}
                style={{ "--x": `${((at.d + 0.5) / D) * 100}%`, "--y": `${((at.t + 0.5) / T) * 100}%`, "--c": colorOf(at.t) } as CSSProperties}
              >
                <span className="ui-aact__tip-head">
                  <i aria-hidden="true" />
                  <span dir="auto">{shown.tool.name}</span>
                </span>
                <span className="ui-aact__tip-row">
                  <span>Day {shown.day.label}</span>
                  <b>
                    {full(shown.n)} {unit}
                  </b>
                </span>
              </span>
            )}
          </div>
          {T > 0 && (
            <div className="ui-aact__labels" aria-hidden="true">
              {days.map((day, d) => (
                <span
                  key={day.label}
                  data-on={at?.d === d ? "" : undefined}
                  data-show={(D - 1 - d) % every === 0 ? "" : undefined}
                  style={{ gridColumn: d + 1 }}
                >
                  {day.label}
                </span>
              ))}
            </div>
          )}
          {!(D && T) && <span className="ui-aact__empty">No activity yet</span>}
        </div>
      </div>
    </div>
  );
}
