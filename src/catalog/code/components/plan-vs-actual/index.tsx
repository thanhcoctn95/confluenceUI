/* Adapted from Affect UI (components/plan-vs-actual-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import "./index.css";

/*
 * Plan vs Actual – an agent's plan against what really happened. Each step's bar grows over its dashed
 * planned ghost, overruns turn amber, and the expected finish moves away from the planned one.
 */

export type PlanStep = {
  id: string;
  title: string;
  /** Planned length in ms */
  plan: number;
  /** Ids of the steps that have to finish first */
  deps?: string[];
  /** Real start and end in ms from the run's start */
  start?: number;
  end?: number;
  icon?: ReactNode;
};

export type PlanVsActualProps = {
  steps?: PlanStep[];
  /** Where the run is, in ms from its start */
  now?: number;
  task?: string;
  formatTime?: (ms: number) => string;
  title?: string;
  className?: string;
};

const defaultTime = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.round(ms / 1000) % 60).padStart(2, "0")}`;

const DEFAULT_STEPS: PlanStep[] = [
  { id: "brief", title: "Read the brief", plan: 20000, start: 0, end: 16000 },
  { id: "copy", title: "Draft the copy", plan: 25000, deps: ["brief"], start: 16000, end: 37000 },
  { id: "layout", title: "Build the layout", plan: 30000, deps: ["copy"], start: 37000, end: 58000 },
  { id: "tests", title: "Write the tests", plan: 30000, deps: ["layout"], start: 58000, end: 88000 },
  { id: "stripe", title: "Wire up Stripe", plan: 45000, deps: ["tests"], start: 88000 },
  { id: "fix", title: "Run tests and fix", plan: 35000, deps: ["stripe"] },
  { id: "pr", title: "Open the pull request", plan: 15000, deps: ["fix"] },
];

export function PlanVsActual({
  steps = DEFAULT_STEPS,
  now = 38000,
  task = "Ship the pricing page",
  formatTime = defaultTime,
  title = "Plan vs actual",
  className,
}: PlanVsActualProps) {
  const [focus, setFocus] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const list = Array.isArray(steps) ? steps : [];

  // Planned start follows the dependency chain; real starts fall back to the plan when not given.
  const computed = list.map((step) => {
    const deps = step.deps ?? [];
    const plannedStart = deps.reduce((n, id) => {
      const dep = list.find((s) => s.id === id);
      return dep ? Math.max(n, (dep.start ?? 0) + dep.plan) : n;
    }, 0);
    const start = step.start ?? plannedStart;
    const end = step.end ?? (start < now ? Math.min(now, start + step.plan) : undefined);
    return { ...step, plannedStart, start, end, diff: (end ?? Math.max(now, start)) - (plannedStart + step.plan) };
  });
  const maxTime = Math.max(now, ...computed.map((c) => Math.max(c.plannedStart + c.plan, c.end ?? 0))) * 1.08;
  const ticks = Array.from({ length: 8 }, (_, i) => (maxTime / 7) * i);
  const pct = (ms: number) => `${(ms / maxTime) * 100}%`;
  const plannedFinish = Math.max(...computed.map((c) => c.plannedStart + c.plan), 1);
  const eta = computed.reduce((n, c) => Math.max(n, c.end ?? Math.max(now, c.start)), 0);
  const ahead = plannedFinish - eta;
  const elapsed = Math.min(now, eta);

  // Visual dependency links: the pointed-at step connects to what it waits for and what waits for it.
  const activeId = hover ?? focus;
  const indexOf = (id: string) => computed.findIndex((s) => s.id === id);
  const links: { from: number; to: number; x0: number; x1: number }[] = [];
  if (activeId !== null) {
    const activeAt = indexOf(activeId);
    const active = computed[activeAt];
    if (active) {
      const push = (from: number, to: number, x0: number, x1: number) => {
        if (from >= 0 && to >= 0 && from !== to && Number.isFinite(x0) && Number.isFinite(x1) && x1 >= x0) links.push({ from, to, x0, x1 });
      };
      for (const depId of active.deps ?? []) {
        const dep = computed[indexOf(depId)];
        if (dep) push(indexOf(depId), activeAt, dep.end ?? dep.start + dep.plan, active.start);
      }
      for (const dependent of computed) {
        if ((dependent.deps ?? []).includes(activeId)) push(activeAt, indexOf(dependent.id), active.end ?? active.start + active.plan, dependent.start);
      }
    }
  }

  return (
    <section className={["ui-pvac", className].filter(Boolean).join(" ")} aria-label={`${title} – ${task}`}>
      <header className="ui-pvac__head">
        <div className="ui-pvac__heading">
          <span className="ui-pvac__mark" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2 4h12M2 8h8M2 12h10" /></svg></span>
          <h3 className="ui-pvac__title">{title}</h3>
          <span className="ui-pvac__task">{task}</span>
        </div>
        <div className="ui-pvac__stats">
          <span>Time <b>{formatTime(elapsed)} / {formatTime(plannedFinish)}</b></span>
          <span>Cost <b>${(elapsed / 60000 * 0.38).toFixed(2)} / ${(plannedFinish / 60000 * 0.38).toFixed(2)}</b></span>
          <span className="ui-pvac__ahead" data-late={ahead < 0 || undefined}>{ahead >= 0 ? `${Math.round(ahead / 1000)}s ahead` : `${Math.round(-ahead / 1000)}s behind`}</span>
        </div>
      </header>

      <div className="ui-pvac__chart">
        <div className="ui-pvac__axis">
          <span className="ui-pvac__axis-label">STEP</span>
          <div className="ui-pvac__ticks" aria-hidden="true">
            {ticks.map((t, i) => <span key={i} style={{ left: pct(t) }}>{formatTime(t)}</span>)}
          </div>
        </div>
        <div className="ui-pvac__finish" style={{ left: pct(plannedFinish) }} aria-hidden="true"><span>Plan {formatTime(plannedFinish)}</span></div>
        <div className="ui-pvac__eta" style={{ left: pct(eta) }} aria-hidden="true"><span>ETA {formatTime(eta)}</span></div>
        <div className="ui-pvac__now" style={{ left: pct(now) }} aria-hidden="true" />

        <div className="ui-pvac__rows">
          <span className="ui-pvac__links" aria-hidden="true">
            {links.map((link, i) => (
              <span
                key={i}
                className="ui-pvac__link"
                style={{
                  "--from": link.from,
                  "--to": link.to,
                  "--x0": `${(link.x0 / maxTime) * 100}%`,
                  "--x1": `${(link.x1 / maxTime) * 100}%`,
                } as CSSProperties}
              />
            ))}
          </span>
          {computed.map((step) => {
            const over = step.diff > 0;
            const done = step.end !== undefined;
            const running = !done && step.start <= now;
            const plannedWidth = (step.plan / maxTime) * 100;
            const actualStart = (step.start / maxTime) * 100;
            const actualWidth = Math.max(((step.end ?? Math.max(now, step.start)) - step.start) / maxTime * 100, done ? 0.4 : 0);
            const deps = (step.deps ?? []).map((id) => list.find((s) => s.id === id)?.title).filter(Boolean);
            return (
              <div
                key={step.id}
                className="ui-pvac__row"
                data-over={over || undefined}
                data-done={done || undefined}
                data-running={running || undefined}
                tabIndex={0}
                onFocus={() => setFocus(step.id)}
                onBlur={() => setFocus(null)}
                onMouseEnter={() => setHover(step.id)}
                onMouseLeave={() => setHover(null)}
                aria-label={`${step.title}. Planned ${formatTime(step.plan)}, ${done ? `took ${formatTime((step.end ?? 0) - step.start)}` : running ? `running since ${formatTime(step.start)}` : "waiting"}${over ? `, ${Math.round(step.diff / 1000)}s over plan` : ""}${deps.length ? `. Waits for ${deps.join(", ")}` : ""}`}
              >
                <span className="ui-pvac__label">{step.icon && <i>{step.icon}</i>}{done && <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m2.5 6.2 2.3 2.3 4.7-5" /></svg>}{step.title}</span>
                <span className="ui-pvac__plot">
                  <span className="ui-pvac__ghost" style={{ left: pct(step.plannedStart), width: `${plannedWidth}%` }} />
                  <span className="ui-pvac__actual" style={{ left: `${actualStart}%`, width: `${actualWidth}%` }} />
                  {over && <span className="ui-pvac__over" style={{ left: `${actualStart + (step.plan / maxTime) * 100}%`, width: `${(step.diff / maxTime) * 100}%` }} />}
                </span>
                <span className="ui-pvac__time">{formatTime((step.end ?? Math.max(now, step.start)) - step.start)}{over && <em>+{Math.round(step.diff / 1000)}s</em>}{focus === step.id && deps.length > 0 && <small>Waits for {deps.join(", ")}</small>}</span>
              </div>
            );
          })}
        </div>
      </div>
      <footer className="ui-pvac__foot">
        <span><i className="ui-pvac__key ui-pvac__key--plan" />Plan</span>
        <span><i className="ui-pvac__key ui-pvac__key--actual" />Actual</span>
        <span><i className="ui-pvac__key ui-pvac__key--over" />Over plan</span>
        <span className="ui-pvac__scale">{formatTime(0)} – {formatTime(maxTime)}</span>
      </footer>
    </section>
  );
}
