/* Adapted from Affect UI (components/run-window-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Run Window – when an agent may run, as a block on a time ruler with a thin line for now.
 * The block and both grips are sliders: drag them, or move the window with the arrow keys. The part
 * behind now is strong while it runs and the agent's mark twinkles inside the window.
 */

export type RunAgent = { id: string; name: string };

export type RunWindowProps = {
  /** The ruler, in minutes from midnight */
  range?: [number, number];
  /** The window, in minutes from midnight */
  start?: number;
  end?: number;
  /** Now, in minutes – a thin line on the ruler */
  now?: number;
  /** Makes the window movable */
  onChange?: (start: number, end: number) => void;
  /** What the window snaps to, in minutes */
  step?: number;
  /** The agent that runs in it */
  agent?: RunAgent;
  /** What runs – shown under the ruler with the window's length */
  label?: string;
  /** Heading on the frame */
  title?: string;
  /** A small mark before the title – defaults to a calendar */
  icon?: ReactNode;
  /** Button label on the top right */
  actionLabel?: string;
  /** Shows the button when given */
  onAction?: () => void;
  className?: string;
};

const WAVE = [0, 120, 240, 120, 240, 360, 240, 360, 480];
const clock = (minutes: number) => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const length = (minutes: number) => {
  const m = Math.max(0, Math.round(minutes));
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};

function pattern(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let k = 0; k < 64; k++) {
    const bits = (h >> (k % 26)) & 63;
    const cells = [0, 1, 2].flatMap((r) => [(bits >> (r * 2)) & 1, (bits >> (r * 2 + 1)) & 1, (bits >> (r * 2)) & 1]);
    if (cells.filter(Boolean).length >= 5) return cells;
    h = (h * 1103515245 + 12345) >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
}

export function RunWindow({
  range = [510, 690],
  start = 540,
  end = 600,
  now = 533,
  onChange,
  step = 5,
  agent = { id: "indexer", name: "Indexer" },
  label = "Reindex search",
  title = "Nightly reindex",
  icon,
  actionLabel = "Open",
  onAction,
  className,
}: RunWindowProps) {
  const [own, setOwn] = useState<[number, number]>([start, end]);
  const value: [number, number] = onChange ? [start, end] : own;
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: "move" | "start" | "end"; x: number; from: [number, number] } | null>(null);
  const span = Math.max(1, (range[1] ?? 0) - (range[0] ?? 0));
  const snap = (n: number) => Math.round(n / Math.max(1, step)) * Math.max(1, step);
  const commit = (s: number, e: number) => {
    const lo = Math.max(range[0], Math.min(s, range[1] - 2 * step));
    const hi = Math.min(range[1], Math.max(e, lo + 2 * step));
    if (!onChange) setOwn([lo, hi]);
    onChange?.(lo, hi);
  };

  const pct = (m: number) => ((m - range[0]) / span) * 100;
  const running = now >= value[0] && now < value[1];
  const left = pct(value[0]);
  const width = pct(value[1]) - left;
  const behind = running ? pct(now) - left : 0;

  const begin = (event: PointerEvent<HTMLElement>, mode: "move" | "start" | "end") => {
    // Without onChange the window and its grips are only a readout.
    if (!onChange) return;
    drag.current = { mode, x: event.clientX, from: [value[0], value[1]] };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || !rail.current) return;
    const delta = ((event.clientX - d.x) / rail.current.getBoundingClientRect().width) * span;
    const [a, b] = d.from;
    if (d.mode === "move") commit(snap(a + delta), snap(b + delta));
    else if (d.mode === "start") commit(snap(a + delta), b);
    else commit(a, snap(b + delta));
  };
  const endDrag = () => { drag.current = null; };

  const keys = (event: KeyboardEvent<HTMLElement>, mode: "move" | "start" | "end") => {
    if (!onChange) return;
    const delta = (event.shiftKey ? 30 : step) * (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0);
    if (!delta) return;
    event.preventDefault();
    const [a, b] = value;
    if (mode === "move") commit(a + delta, b + delta);
    else if (mode === "start") commit(a + delta, b);
    else commit(a, b + delta);
  };

  // Ticks follow the ruler: every 15 minutes for short ranges, 30 or 60 for longer ones.
  const tickStep = span <= 240 ? 15 : span <= 720 ? 30 : 60;
  const ticks: number[] = [];
  for (let m = Math.ceil(range[0] / tickStep) * tickStep; m <= range[1]; m += tickStep) ticks.push(m);
  const labelAt = (m: number) => clock(m);

  return (
    <section className={["ui-rwnc", className].filter(Boolean).join(" ")} data-running={running || undefined} data-editable={onChange ? "" : undefined} aria-label={title}>
      <header className="ui-rwnc__head">
        <div className="ui-rwnc__heading">
          <span className="ui-rwnc__icon" aria-hidden="true">
            {icon ?? (
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <rect x="2.5" y="4.5" width="15" height="13" rx="2" /><path d="M2.5 8.5h15M6.5 2.5v4M13.5 2.5v4" />
              </svg>
            )}
          </span>
          <h3 className="ui-rwnc__title">{title}</h3>
        </div>
        {onAction && <button type="button" className="ui-rwnc__btn" onClick={onAction}>{actionLabel}<span aria-hidden="true">→</span></button>}
      </header>

      <div className="ui-rwnc__ruler">
        <div className="ui-rwnc__labels" aria-hidden="true">
          <span data-edge="start" style={{ left: 0 }}>{clock(range[0])}</span>
          <span data-strong="" style={{ left: `${pct(Math.min(range[0] + 30, range[1]))}%` }}>{clock(Math.min(range[0] + 30, range[1]))}</span>
          <span data-strong="" style={{ left: `${pct(Math.min(range[0] + 90, range[1]))}%` }}>{clock(Math.min(range[0] + 90, range[1]))}</span>
          <span data-edge="end" style={{ left: "100%" }}>{clock(range[1])}</span>
        </div>
        <div className="ui-rwnc__rail" ref={rail}>
          {ticks.map((m) => <span key={m} className="ui-rwnc__tick" style={{ left: `${pct(m)}%` }} aria-hidden="true" />)}
          <span className="ui-rwnc__now" style={{ left: `${pct(now)}%` }} aria-hidden="true"><i /></span>
          <div
            className="ui-rwnc__window"
            style={{ left: `${left}%`, width: `${width}%` } as CSSProperties}
            role={onChange ? "slider" : undefined}
            tabIndex={onChange ? 0 : undefined}
            aria-label={`Run window, ${clock(value[0])} to ${clock(value[1])}`}
            aria-valuemin={range[0]}
            aria-valuemax={range[1]}
            aria-valuenow={value[0]}
            aria-valuetext={`${clock(value[0])} to ${clock(value[1])}`}
            onPointerDown={(e) => begin(e, "move")}
            onPointerMove={move}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={(e) => keys(e, "move")}
          >
            {running && <span className="ui-rwnc__behind" style={{ width: `${(behind / Math.max(width, 0.01)) * 100}%` }} aria-hidden="true" />}
            <span className="ui-rwnc__agent">
              <span className="ui-rwnc__mark" aria-hidden="true">
                {pattern(agent?.id ?? "agent").map((on, i) => <i key={i} data-on={on ? "" : undefined} style={{ "--ui-rwnc-delay": `${WAVE[i]}ms` } as CSSProperties} />)}
              </span>
              {agent?.name}
            </span>
            <span
              className="ui-rwnc__grip ui-rwnc__grip--start"
              role={onChange ? "slider" : undefined}
              tabIndex={onChange ? 0 : undefined}
              aria-label="Window start"
              aria-valuemin={range[0]}
              aria-valuemax={value[1]}
              aria-valuenow={value[0]}
              aria-valuetext={clock(value[0])}
              onPointerDown={(e) => { e.stopPropagation(); begin(e, "start"); }}
              onPointerMove={move}
              onPointerUp={endDrag}
              onKeyDown={(e) => { e.stopPropagation(); keys(e, "start"); }}
            />
            <span
              className="ui-rwnc__grip ui-rwnc__grip--end"
              role={onChange ? "slider" : undefined}
              tabIndex={onChange ? 0 : undefined}
              aria-label="Window end"
              aria-valuemin={value[0]}
              aria-valuemax={range[1]}
              aria-valuenow={value[1]}
              aria-valuetext={clock(value[1])}
              onPointerDown={(e) => { e.stopPropagation(); begin(e, "end"); }}
              onPointerMove={move}
              onPointerUp={endDrag}
              onKeyDown={(e) => { e.stopPropagation(); keys(e, "end"); }}
            />
          </div>
        </div>
        <div className="ui-rwnc__axis" aria-hidden="true">
          {ticks.filter((_, i) => i % (tickStep >= 60 ? 2 : 4) === 0).map((m) => (
            <span key={m} style={{ left: `${pct(m)}%` }}>{labelAt(m)}</span>
          ))}
        </div>
      </div>

      <div className="ui-rwnc__foot">
        <span>{label} · {length(value[1] - value[0])}</span>
        {running ? <span className="ui-rwnc__running">Running · {length(value[1] - now)} left</span> : now < value[0] ? <span className="ui-rwnc__status">Starts in {length(value[0] - now)}</span> : <span>{clock(value[0])} – {clock(value[1])}</span>}
      </div>
    </section>
  );
}
