/* Adapted from Affect UI (components/run-window-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import {
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import "./index.css";

/*
 * Run Window – when an agent may run, as a block on a time ruler with the agent's pixel mark and a thin line
 * for now. With onChange the window moves: drag it, drag its grips, or use the arrow keys.
 */

export type RunWindowAgent = { id: string; name: string };

export type RunWindowProps = {
  /** The ruler, in minutes from midnight – e.g. [510, 690] for 08:30 to 11:30 */
  range: [number, number];
  /** The window, in minutes from midnight; kept inside the ruler and at least two steps long */
  start: number;
  end: number;
  /** Now, in minutes – a thin line */
  now?: number;
  /** Makes the window movable – drag it, drag its grips, or use the arrow keys */
  onChange?: (start: number, end: number) => void;
  /** What the window snaps to, in minutes (default 5) */
  step?: number;
  /** The agent that runs in it – its pixel mark and name sit in the window */
  agent?: RunWindowAgent;
  /** What runs – under the ruler, with the window's length (default "Run") */
  label?: string;
  /** Heading on the frame (default "Run Window") */
  title?: string;
  /** A small mark before the title – defaults to a calendar, in red */
  icon?: ReactNode;
  /** The button on the top right (default "Open") – it shows when onAction is given */
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
};

type Kind = "move" | "start" | "end";
type RunWindowState = "ahead" | "running" | "done" | "planned";

const finite = (n: number | undefined): n is number => n !== undefined && Number.isFinite(n);

/** Minutes from midnight as "HH:MM", wrapping around the clock. */
const clock = (m: number) => {
  const t = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/** A length as "45m" or "1h 05m" – rounded once, then split. */
const length = (m: number) => {
  const t = Math.max(0, Math.round(m));
  return t < 60 ? `${t}m` : `${Math.floor(t / 60)}h ${String(t % 60).padStart(2, "0")}m`;
};

const PIXEL_DELAYS = [0, 120, 240, 120, 240, 360, 240, 360, 480];

/** A 3×3 symmetric pixel pattern from the agent id, with at least five pixels on. */
const pixels = (id: string) => {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = 0; i < 64; i++) {
    const bits = (h >> (i % 26)) & 63;
    const grid = [0, 1, 2].flatMap((row) => {
      const side = (bits >> (row * 2)) & 1;
      return [side, (bits >> (row * 2 + 1)) & 1, side];
    });
    if (grid.filter(Boolean).length >= 5) return grid;
    h = (h * 1103515245 + 12345) >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
};

function AgentMark({ id, busy }: { id: string; busy: boolean }) {
  return (
    <span className="ui-rwnc__mark" data-busy={busy ? "" : undefined} aria-hidden="true">
      {pixels(id).map((on, i) => (
        <i key={i} data-on={on ? "" : undefined} style={{ animationDelay: `${PIXEL_DELAYS[i]}ms` }} />
      ))}
    </span>
  );
}

const CalendarIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="2" y="3" width="12" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5.25 1.75v2.5M10.75 1.75v2.5M2 6.75h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <rect x="5" y="9" width="6" height="2.5" rx="1" fill="currentColor" />
  </svg>
);

const ArrowIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M20 12L4 12M20 12L15 17M20 12L15 7"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

type Label = { t: number; text: string; strong?: boolean; edge?: "start" | "end"; hide?: boolean };

export function RunWindow({
  range,
  start,
  end,
  now,
  onChange,
  step = 5,
  agent,
  label,
  title = "Run Window",
  icon,
  actionLabel = "Open",
  onAction,
  className,
}: RunWindowProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ kind: Kind; pointerId: number; x: number; s: number; e: number } | null>(null);

  const stepMin = Math.max(1, finite(step) ? step : 5);
  const lo = finite(range?.[0]) ? range[0] : 0;
  const hi = finite(range?.[1]) && range[1] > lo ? range[1] : lo + 60;
  const span = hi - lo;
  const minLen = Math.min(stepMin * 2, span);
  const s = Math.max(lo, Math.min(hi - minLen, finite(start) ? start : lo));
  const e = Math.max(s + minLen, Math.min(hi, finite(end) ? end : s + minLen));
  const pct = (m: number) => ((m - lo) / span) * 100;
  const hasNow = finite(now);
  const busy = hasNow && now >= s && now < e;
  const state: RunWindowState = hasNow ? (now < s ? "ahead" : now < e ? "running" : "done") : "planned";
  const editable = !!onChange;

  const change = (kind: Kind, from: number, to: number, delta: number) => {
    const d = Math.round(delta / stepMin) * stepMin;
    let a = from;
    let b = to;
    if (kind === "move") {
      const len = to - from;
      a = Math.max(lo, Math.min(hi - len, from + d));
      b = a + len;
    } else if (kind === "start") {
      a = Math.max(lo, Math.min(to - minLen, from + d));
    } else {
      b = Math.min(hi, Math.max(from + minLen, to + d));
    }
    if (a !== s || b !== e) onChange?.(a, b);
  };

  const startDrag = (kind: Kind, ev: ReactPointerEvent<HTMLElement>) => {
    if (!editable || ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    dragRef.current = { kind, pointerId: ev.pointerId, x: ev.clientX, s, e };
  };

  const onPointerMove = (ev: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const track = trackRef.current;
    // Only the pointer that started the drag moves the window (a second finger doesn't).
    if (!drag || !track || ev.pointerId !== drag.pointerId) return;
    const width = track.getBoundingClientRect().width || 1;
    change(drag.kind, drag.s, drag.e, ((ev.clientX - drag.x) / width) * span);
  };

  const onPointerEnd = (ev: ReactPointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId === ev.pointerId) dragRef.current = null;
  };

  const onKey = (kind: Kind) => (ev: KeyboardEvent<HTMLElement>) => {
    const dir = ({ ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 } as Record<string, number>)[ev.key];
    if (dir === undefined || !editable) return;
    ev.preventDefault();
    change(kind, s, e, dir * (ev.shiftKey ? 30 : stepMin));
  };

  const near = span * 0.12;
  const joined = e - s < span * 0.16;
  const edgeOf = (m: number) => (pct(m) < 6 ? "start" : pct(m) > 94 ? "end" : undefined);
  const mid = (s + e) / 2;
  const labels: Label[] = [
    { t: lo, text: clock(lo), edge: "start", hide: s - lo < near },
    ...(joined
      ? [{ t: mid, text: `${clock(s)}–${clock(e)}`, strong: true, edge: pct(mid) < 14 ? "start" : pct(mid) > 86 ? "end" : undefined } as Label]
      : [
          { t: s, text: clock(s), strong: true, edge: edgeOf(s) } as Label,
          { t: e, text: clock(e), strong: true, edge: edgeOf(e) } as Label,
        ]),
    { t: hi, text: clock(hi), edge: "end", hide: hi - e < near || (joined && hi - mid < span * 0.2) },
  ];

  const every = span <= 360 ? 15 : span <= 1440 ? 60 : 180;
  const ticks: number[] = [];
  for (let m = Math.ceil(lo / every) * every; m <= hi; m += every) ticks.push(m);

  const status =
    state === "ahead"
      ? `Starts in ${length(s - (now as number))}`
      : state === "running"
        ? `Running · ${length(e - (now as number))} left`
        : state === "done"
          ? "Done"
          : `${clock(s)} – ${clock(e)}`;

  const cut = busy ? `${((now - s) / (e - s)) * 100}%` : state === "done" ? "100%" : "0%";

  return (
    <div
      className={["ui-rwnc", className].filter(Boolean).join(" ")}
      data-state={state}
      data-editable={editable ? "" : undefined}>
      <header className="ui-rwnc__head">
        <span className="ui-rwnc__icon">{icon ?? <CalendarIcon />}</span>
        <span className="ui-rwnc__title" title={title}>
          {title}
        </span>
        {onAction && (
          <button type="button" className="ui-rwnc__btn" onClick={onAction}>
            {actionLabel}
            <ArrowIcon />
          </button>
        )}
      </header>
      <div className="ui-rwnc__panel">
        <div className="ui-rwnc__times" aria-hidden="true">
          {labels.map((l, i) =>
            l.hide ? null : (
              <span
                key={i}
                className="ui-rwnc__time"
                data-strong={l.strong ? "" : undefined}
                data-edge={l.edge}
                style={{ "--x": `${pct(l.t)}%` } as CSSProperties}>
                {l.text}
              </span>
            ),
          )}
        </div>
        <div
          ref={trackRef}
          className="ui-rwnc__track"
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}>
          {ticks.map((m) => (
            <span
              key={m}
              className="ui-rwnc__minor"
              data-hour={m % (every === 15 ? 60 : every * 6) === 0 ? "" : undefined}
              style={{ "--x": `${pct(m)}%` } as CSSProperties}
              aria-hidden="true"
            />
          ))}
          {hasNow && now >= lo && now <= hi && (
            <span className="ui-rwnc__now" style={{ "--x": `${pct(now)}%` } as CSSProperties} aria-hidden="true" />
          )}
          <div
            className="ui-rwnc__block"
            style={{ "--a": `${pct(s)}%`, "--b": `${pct(e)}%`, "--cut": cut } as CSSProperties}
            role={editable ? "slider" : undefined}
            tabIndex={editable ? 0 : undefined}
            aria-label={editable ? `Move the window, ${clock(s)} to ${clock(e)}` : undefined}
            aria-valuemin={editable ? lo : undefined}
            aria-valuemax={editable ? hi - (e - s) : undefined}
            aria-valuenow={editable ? s : undefined}
            aria-valuetext={editable ? `${clock(s)} to ${clock(e)}` : undefined}
            onPointerDown={(ev) => startDrag("move", ev)}
            onKeyDown={onKey("move")}>
            <span className="ui-rwnc__fill" aria-hidden="true" />
            <span className="ui-rwnc__who">
              <AgentMark id={agent?.id ?? "agent"} busy={busy} />
              {agent?.name && (
                <span className="ui-rwnc__name" dir="auto">
                  {agent.name}
                </span>
              )}
            </span>
            {editable && (
              <span
                className="ui-rwnc__grip"
                data-side="start"
                role="slider"
                tabIndex={0}
                aria-label="Start"
                aria-valuemin={lo}
                aria-valuemax={e - minLen}
                aria-valuenow={s}
                aria-valuetext={clock(s)}
                onPointerDown={(ev) => startDrag("start", ev)}
                onKeyDown={(ev) => {
                  ev.stopPropagation();
                  onKey("start")(ev);
                }}
              />
            )}
            <span
              className="ui-rwnc__grip"
              data-side="end"
              role={editable ? "slider" : undefined}
              tabIndex={editable ? 0 : undefined}
              aria-label={editable ? "End" : undefined}
              aria-hidden={!editable || undefined}
              aria-valuemin={editable ? s + minLen : undefined}
              aria-valuemax={editable ? hi : undefined}
              aria-valuenow={editable ? e : undefined}
              aria-valuetext={editable ? clock(e) : undefined}
              onPointerDown={(ev) => startDrag("end", ev)}
              onKeyDown={(ev) => {
                ev.stopPropagation();
                onKey("end")(ev);
              }}
            />
          </div>
        </div>
        <div className="ui-rwnc__foot">
          <span className="ui-rwnc__what" dir="auto">
            {label || "Run"}
            <span className="ui-rwnc__sep"> · </span>
            <span className="ui-rwnc__len">{length(e - s)}</span>
          </span>
          <span key={state} className="ui-rwnc__status">
            {status}
          </span>
        </div>
      </div>
    </div>
  );
}

export default RunWindow;
