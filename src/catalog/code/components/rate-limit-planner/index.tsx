/* Adapted from Affect UI (components/rate-limit-planner-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type CSSProperties, type KeyboardEvent } from "react";
import "./index.css";

/*
 * Rate Limit Planner – plan when agents run so they stay under an API's rate limit: a day's modelled load
 * as a line, one row per run to drag, Spread out to lower the peak, and a hatched red overflow.
 */

export type PlannedRun = {
  id: string;
  name: string;
  /** Minutes after midnight */
  at: number;
  peak: number;
  /** Minutes until the run reaches its peak */
  rise?: number;
  /** Minutes until its load has halved */
  halfLife?: number;
  days?: "daily" | "weekdays" | "weekend";
  color?: string;
};
export type RateLimitPlannerProps = {
  runs?: PlannedRun[];
  defaultRuns?: PlannedRun[];
  onRunsChange?: (runs: PlannedRun[]) => void;
  limit?: number;
  buffer?: number;
  startHour?: number;
  checkpoint?: { at: number; label: string };
  now?: number;
  actual?: number[];
  today?: "weekdays" | "weekend";
  selected?: string;
  onSelectedChange?: (id: string) => void;
  title?: string;
  className?: string;
};

const DEFAULT_RUNS: PlannedRun[] = [
  { id: "triage", name: "Inbox triage", at: 8 * 60, peak: 46000, rise: 45, halfLife: 70 },
  { id: "research", name: "Lead research", at: 14 * 60 + 10, peak: 110000, rise: 60, halfLife: 220 },
  { id: "report", name: "Report writer", at: 15 * 60 + 30, peak: 95000, rise: 55, halfLife: 220 },
  { id: "review", name: "Code review", at: 18 * 60 + 30, peak: 36000, rise: 30, halfLife: 60 },
];
const PALETTE = ["#0190fe", "#a651f0", "#5fc88a", "#e8b000", "#ec4899"];
let nextRunId = 1;
const clock = (m: number) => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
const compact = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

/** An S-shaped climb over `rise` minutes, then a tail that halves every `halfLife` minutes. */
function loadAt(run: PlannedRun, minute: number) {
  const t = minute - run.at;
  if (t <= 0) return 0;
  const rise = Math.max(1, run.rise ?? 30);
  const half = Math.max(1, run.halfLife ?? 45);
  const climb = 1 / (1 + Math.exp(-(t - rise / 2) / (rise / 4)));
  const tail = Math.pow(0.5, Math.max(0, t - rise) / half);
  return run.peak * climb * tail;
}

export function RateLimitPlanner({
  runs,
  defaultRuns = DEFAULT_RUNS,
  onRunsChange,
  limit = 120000,
  buffer = 0.8,
  startHour = 6,
  checkpoint = { at: 23 * 60, label: "Nightly batch" },
  now = 10 * 60 + 30,
  actual,
  today = "weekdays",
  selected,
  onSelectedChange,
  title = "Rate limit",
  className,
}: RateLimitPlannerProps) {
  const [own, setOwn] = useState<PlannedRun[]>(defaultRuns);
  const [ownSelected, setOwnSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const list = (runs ?? own).filter((r) => !r.days || r.days === "daily" || r.days === today);
  const active = selected ?? ownSelected;
  const start = startHour * 60;
  const end = start + 1440;
  const minutes = Array.from({ length: 145 }, (_, i) => start + i * 10);
  const totalAt = (m: number) => list.reduce((n, r) => n + loadAt(r, m), 0);
  const values = minutes.map(totalAt);
  const peakValue = Math.max(...values, 1);
  const peakMinute = minutes[values.indexOf(peakValue)] ?? start;
  const over = values.map((v, i) => (v > limit ? minutes[i] : -1)).filter((m) => m >= 0);
  const overStart = over[0];
  const overEnd = over[over.length - 1];
  const safeLimit = limit * buffer;
  const y = (v: number) => 100 - Math.min(v / Math.max(peakValue, limit) * 100, 100);
  const x = (m: number) => ((m - start) / 1440) * 100;
  const path = values.map((v, i) => `${i ? "L" : "M"} ${x(minutes[i]).toFixed(2)} ${y(v).toFixed(2)}`).join(" ");
  const actualPath = actual?.map((v, i) => `${i ? "L" : "M"} ${x(start + i).toFixed(2)} ${y(v).toFixed(2)}`).join(" ");

  const update = (next: PlannedRun[]) => {
    if (runs === undefined) setOwn(next);
    onRunsChange?.(next);
  };
  const move = (id: string, at: number) => update(list.map((r) => (r.id === id ? { ...r, at: Math.min(Math.max(at, Math.max(now, start)), end - 60) } : r)));
  const spread = () => {
    const sorted = [...list].sort((a, b) => a.at - b.at);
    const step = Math.max(90, Math.floor((end - Math.max(now, start)) / (sorted.length + 1)));
    update(sorted.map((r, i) => ({ ...r, at: Math.max(r.at, Math.max(now, start) + i * step) })));
  };
  const remove = (id: string) => update(list.filter((r) => r.id !== id));
  const add = () => update([...list, { id: `r${nextRunId++}`, name: "New run", at: Math.max(now, start) + 60, peak: 30000 }]);

  const onBarKey = (event: KeyboardEvent<HTMLButtonElement>, run: PlannedRun) => {
    const step = event.shiftKey ? 60 : 15;
    if (event.key === "ArrowLeft") { event.preventDefault(); move(run.id, run.at - step); }
    else if (event.key === "ArrowRight") { event.preventDefault(); move(run.id, run.at + step); }
    else if (event.key === "Home") { event.preventDefault(); move(run.id, Math.max(now, start)); }
    else if (event.key === "End") { event.preventDefault(); move(run.id, end - 60); }
    else if (event.key === "Delete") { event.preventDefault(); remove(run.id); }
    else if (event.key === "Enter") { event.preventDefault(); setEditing(editing === run.id ? null : run.id); }
  };

  return (
    <section className={["ui-rlpc", className].filter(Boolean).join(" ")} aria-label={title}>
      <header className="ui-rlpc__head">
        <div><h3 className="ui-rlpc__title">{title}</h3><p>{list.length} runs · {compact(list.reduce((n, r) => n + r.peak, 0))} tokens · {compact(limit)} / min</p></div>
        <div className="ui-rlpc__actions">
          {over.length > 0 && <span className="ui-rlpc__over-badge">Over limit · {clock(overStart)}–{clock(overEnd)}</span>}
          <button type="button" className="ui-rlpc__spread" onClick={spread}>↗ Spread out</button>
        </div>
      </header>

      <div className="ui-rlpc__chart">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" y1={y(limit)} x2="100" y2={y(limit)} className="ui-rlpc__limit" />
          <line x1="0" y1={y(safeLimit)} x2="100" y2={y(safeLimit)} className="ui-rlpc__buffer" />
          {overStart != null && <rect x={x(overStart)} y={y(limit)} width={Math.max(x(overEnd) - x(overStart), 0.4)} height={100 - y(limit)} className="ui-rlpc__overflow" />}
          <path d={path} className="ui-rlpc__plan" vectorEffect="non-scaling-stroke" />
          {actualPath && <path d={actualPath} className="ui-rlpc__actual" vectorEffect="non-scaling-stroke" />}
          <line x1={x(now)} y1="0" x2={x(now)} y2="100" className="ui-rlpc__now" vectorEffect="non-scaling-stroke" />
          <line x1={x(checkpoint.at)} y1="0" x2={x(checkpoint.at)} y2="100" className="ui-rlpc__checkpoint" vectorEffect="non-scaling-stroke" />
          <circle cx={x(peakMinute)} cy={y(peakValue)} r="1" className="ui-rlpc__peak-dot" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="ui-rlpc__limit-label" style={{ top: `${y(limit)}%` }}>{compact(limit)}</span>
        <span className="ui-rlpc__buffer-label" style={{ top: `${y(safeLimit)}%` }}>{compact(safeLimit)}</span>
        <span className="ui-rlpc__now-label" style={{ left: `${x(now)}%` }}>Now {clock(now)}</span>
        <span className="ui-rlpc__checkpoint-label" style={{ left: `${x(checkpoint.at)}%` }}>{checkpoint.label} {clock(checkpoint.at)}</span>
        {overStart != null && <span className="ui-rlpc__peak-label" style={{ left: `${x(peakMinute)}%`, top: `${y(peakValue)}%` }}>Peak {compact(peakValue)} · {clock(peakMinute)}</span>}
        <div className="ui-rlpc__ticks">{[0, 3, 6, 9, 12, 15, 18, 21].map((h) => <span key={h} style={{ left: `${x((startHour + h) * 60)}%` }}>{String((startHour + h) % 24).padStart(2, "0")}:00</span>)}</div>
      </div>

      <div className="ui-rlpc__runs">
        {list.map((run, i) => (
          <div key={run.id} className="ui-rlpc__run" data-on={active === run.id || undefined} style={{ "--ui-rlpc-color": run.color ?? PALETTE[i % PALETTE.length] } as CSSProperties}>
            <button type="button" className="ui-rlpc__bar" role="slider" aria-label={`${run.name} at ${clock(run.at)}, ${compact(run.peak)} tokens per minute`} aria-valuemin={Math.max(now, start)} aria-valuemax={end - 60} aria-valuenow={run.at} aria-valuetext={`${clock(run.at)}, ${compact(run.peak)} tokens`} tabIndex={0} onKeyDown={(e) => onBarKey(e, run)} onFocus={() => setOwnSelected(run.id)} onClick={() => onSelectedChange?.(run.id)}>
              <span style={{ left: `${x(run.at)}%`, width: `${Math.max(4, (run.peak / Math.max(peakValue, limit)) * 14)}%` }} />
            </button>
            <span className="ui-rlpc__run-name">{run.name}</span>
            <span className="ui-rlpc__run-time">{run.at <= now ? "Running" : clock(run.at)}</span>
            <span className="ui-rlpc__run-peak">{compact(run.peak)}</span>
            {editing === run.id && (
              <div className="ui-rlpc__settings" role="dialog" aria-label={`${run.name} settings`}>
                <label>Name<input value={run.name} onChange={(e) => update(list.map((r) => (r.id === run.id ? { ...r, name: e.target.value } : r)))} /></label>
                <label>Start<input type="time" value={clock(run.at)} onChange={(e) => { const [h, m] = e.target.value.split(":").map(Number); move(run.id, h * 60 + m); }} /></label>
                <label>Peak<input type="number" value={run.peak} onChange={(e) => update(list.map((r) => (r.id === run.id ? { ...r, peak: Number(e.target.value) } : r)))} /></label>
                <button type="button" onClick={() => setEditing(null)}>Done</button>
              </div>
            )}
            <button type="button" className="ui-rlpc__more" aria-label={`Settings for ${run.name}`} onClick={() => setEditing(editing === run.id ? null : run.id)}>⋯</button>
            <button type="button" className="ui-rlpc__remove" aria-label={`Remove ${run.name}`} onClick={() => remove(run.id)}>×</button>
          </div>
        ))}
        <button type="button" className="ui-rlpc__add" onClick={add}>+ Add run</button>
      </div>

      <footer className="ui-rlpc__foot" role="status" aria-live="polite">
        <span>{overStart != null ? `${list.find((r) => loadAt(r, overStart) === Math.max(...list.map((r2) => loadAt(r2, overStart))))?.name ?? "A run"} takes the day over the limit at ${clock(overStart)}. It fits at ${clock(Math.max(now, overStart - 90))}.` : "All runs fit under the limit today."}</span>
        {overStart != null && <button type="button" onClick={() => { const culprit = [...list].sort((a, b) => loadAt(b, overStart) - loadAt(a, overStart))[0]; move(culprit.id, Math.max(now, overStart - 90)); }}>Move to {clock(Math.max(now, overStart - 90))}</button>}
      </footer>
    </section>
  );
}
