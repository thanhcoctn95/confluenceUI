/* Adapted from Affect UI (components/reasoning-summary-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Reasoning Summary – how an agent spent its time on one answer: one bar segment per step, the time per kind,
 * the models that took part (logo, name, effort, role, time; a click opens its details), the sources it
 * searched and the steps one click away. Pointing at a kind, model or segment fades everything else back.
 */

export type ReasonStep = { id: string; kind: string; label?: string; ms?: number; running?: boolean; model?: string };
export type ReasonEffort = "low" | "medium" | "high" | "max";
export type ReasonModel = {
  id: string;
  name: string;
  logo?: ReactNode;
  effort?: ReasonEffort;
  role?: string;
  provider?: string;
  tokens?: { input?: number; output?: number };
  cost?: number;
  note?: string;
};
export type ReasonSource = { id: string; label: string; detail?: string; logo?: ReactNode; href?: string };
export type ReasonKind = { label: string; color: string; icon?: ReactNode };

export type ReasoningSummaryProps = {
  steps?: ReasonStep[];
  models?: ReasonModel[];
  sources?: ReasonSource[];
  sourceCount?: number;
  running?: boolean;
  /** How long it will likely take, in ms – the grey track at the end of the bar. */
  estimate?: number;
  kinds?: Record<string, ReasonKind>;
  agent?: { id: string; color?: string };
  defaultOpen?: boolean;
  className?: string;
};

const icon = (d: string) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export const DEFAULT_KINDS: Record<string, ReasonKind> = {
  search: { label: "Search", color: "var(--aui-red, #f04438)", icon: icon("M17 17l4 4M19 11a8 8 0 1 0-16 0 8 8 0 0 0 16 0Z") },
  analyze: { label: "Analyze", color: "var(--aui-amber, #e8b000)", icon: icon("M3 3v15a3 3 0 0 0 3 3h15M8 16v-4M12.5 16V8M17 16v-6") },
  code: { label: "Code", color: "var(--aui-green, #5fc88a)", icon: icon("M7.5 7.5 3 12l4.5 4.5M16.5 7.5 21 12l-4.5 4.5M14 4l-4 16") },
  test: { label: "Test", color: "var(--aui-blue, #0190fe)", icon: icon("M9 3h6M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.4-2.6L14 9.5V3M7 15h10") },
};
const UNKNOWN_COLOR = "var(--aui-gray, #8e8e93)";
const EFFORT: Record<ReasonEffort, number> = { low: 1, medium: 2, high: 3, max: 4 };

/** Boolean data attribute rendered as `data-x=""`, absent when off. */
const flag = (on: unknown) => (on ? "" : undefined);

/** A time that isn't a number counts as 0. */
const num = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.max(0, n) : 0);

/** 3.3s · 11s · 1m 05s · 2h 00m */
export function formatTime(ms: number) {
  const s = num(ms) / 1000;
  if (s < 9.95) return `${s.toFixed(1)}s`;
  if (s < 59.5) return `${Math.round(s)}s`;
  const total = Math.round(s);
  if (total < 3600) return `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, "0")}s`;
  const minutes = Math.round(total / 60);
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

/** 950 · 20.5k · 1.9M */
const formatCount = (n: number) => (n < 1000 ? `${Math.round(n)}` : n < 1e6 ? `${(n / 1000).toFixed(1)}k` : `${(n / 1e6).toFixed(1)}M`);

/** The agent's 3×3 pixel mark: nine bits from a hash of its id. */
const markBits = (id: string) => {
  const h = [...id].reduce((acc, c) => (acc * 33 + c.charCodeAt(0)) >>> 0, 5381);
  return Array.from({ length: 9 }, (_, i) => Boolean((h >> i) & 1));
};

const initial = (text: string) => <b>{text.trim().slice(0, 1).toUpperCase() || "?"}</b>;

type Focus = { type: "kind"; key: string } | { type: "model"; id: string } | { type: "step"; index: number };

export function ReasoningSummary({
  steps = [],
  models = [],
  sources = [],
  sourceCount,
  running = false,
  estimate,
  kinds: kindsProp,
  agent = { id: "main" },
  defaultOpen = false,
  className,
}: ReasoningSummaryProps) {
  const uid = useId();
  const stepsId = `${uid}-steps`;
  const sourcesId = `${uid}-sources`;
  const kinds = { ...DEFAULT_KINDS, ...kindsProp };

  const [panel, setPanel] = useState<"steps" | "sources" | null>(defaultOpen ? "steps" : null);
  const [openModel, setOpenModel] = useState<string | null>(null);
  const [hover, setHover] = useState<Focus | null>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [kindStop, setKindStop] = useState(0);
  const [modelStop, setModelStop] = useState(0);

  // Segments that weren't there before grow in from the left (data-fresh for the length of the animation).
  const [known, setKnown] = useState(() => new Set(steps.map((s) => s.id)));
  const [fresh, setFresh] = useState<string[]>([]);
  const added = steps.filter((s) => !known.has(s.id)).map((s) => s.id);
  if (added.length > 0) {
    setKnown(new Set([...known, ...added]));
    setFresh((list) => [...list, ...added]);
  }
  useEffect(() => {
    if (fresh.length === 0) return;
    const batch = fresh;
    const timer = window.setTimeout(() => setFresh((list) => list.filter((id) => !batch.includes(id))), 700);
    return () => window.clearTimeout(timer);
  }, [fresh]);

  // A running step without ms counts on its own.
  const [live, setLive] = useState<Record<string, number>>({});
  const starts = useRef(new Map<string, number>());
  const counting = steps.filter((s) => s.running && typeof s.ms !== "number").map((s) => s.id).join("\n");
  useEffect(() => {
    // Forget steps that stopped counting, so an id that runs again starts from 0.
    const live = new Set(counting ? counting.split("\n") : []);
    for (const id of starts.current.keys()) if (!live.has(id)) starts.current.delete(id);
    if (!counting) return;
    let frame = 0;
    const tick = () => {
      const now = performance.now();
      const next: Record<string, number> = {};
      for (const id of counting.split("\n")) {
        if (!starts.current.has(id)) starts.current.set(id, now);
        next[id] = Math.round(now - (starts.current.get(id) ?? now));
      }
      setLive(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [counting]);

  const msOf = (s: ReasonStep) => (s.running && typeof s.ms !== "number" ? live[s.id] ?? 0 : num(s.ms));
  const kindOf = (key: string): ReasonKind => kinds[key] ?? { label: key, color: UNKNOWN_COLOR };
  const total = steps.reduce((n, s) => n + msOf(s), 0);

  // Kinds in order of first appearance, with their time.
  const byKind: { key: string; kind: ReasonKind; ms: number }[] = [];
  for (const s of steps) {
    const found = byKind.find((k) => k.key === s.kind);
    if (found) found.ms += msOf(s);
    else byKind.push({ key: s.kind, kind: kindOf(s.kind), ms: msOf(s) });
  }
  const modelSteps = (id: string) => steps.filter((s) => s.model === id);
  const modelTime = (id: string) => modelSteps(id).reduce((n, s) => n + msOf(s), 0);
  const modelColor = (id: string) => {
    const times = new Map<string, number>();
    for (const s of modelSteps(id)) times.set(s.kind, (times.get(s.kind) ?? 0) + msOf(s));
    let best: string | null = null;
    for (const [key, ms] of times) if (best === null || ms > (times.get(best) ?? 0)) best = key;
    return best === null ? undefined : kindOf(best).color;
  };

  // What lights up: pointing first, then keyboard focus, then the open model.
  const current: Focus | null = hover ?? focus ?? (openModel ? { type: "model", id: openModel } : null);
  const lit = new Set<number>();
  if (current) {
    steps.forEach((s, i) => {
      if (current.type === "kind" ? s.kind === current.key : current.type === "model" ? s.model === current.id : i === current.index) lit.add(i);
    });
  }
  const litKinds = new Set([...lit].map((i) => steps[i].kind));
  const litModels = new Set([...lit].map((i) => steps[i].model));

  // The grey track: what's probably left; while running the bar always leaves 18% of its width to grow into.
  const rest = Math.max(num(estimate) - total, running ? (total * 0.18) / 0.82 : 0, 0);

  const bits = markBits(agent.id);
  const shownSources = sources.slice(0, 4);
  const count = Math.max(num(sourceCount), sources.length);

  const closeAll = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    if (!panel && !openModel) return;
    setPanel(null);
    setOpenModel(null);
  };

  /** Arrow keys walk a run of buttons (`columns` wide); Home/End jump to its ends. */
  const walk = (event: KeyboardEvent<HTMLButtonElement>, selector: string, at: number, columns: number, horizontal: boolean) => {
    const length = event.currentTarget.closest(".ui-rsc")?.querySelectorAll(selector).length ?? 0;
    const step: Record<string, number> = { ArrowDown: columns, ArrowUp: -columns, Home: -Infinity, End: Infinity };
    if (horizontal) Object.assign(step, { ArrowRight: 1, ArrowLeft: -1 });
    if (!(event.key in step) || length === 0) return null;
    event.preventDefault();
    const target = event.key === "Home" ? 0 : event.key === "End" ? length - 1 : at + step[event.key];
    const next = Math.min(length - 1, Math.max(0, target));
    event.currentTarget.closest(".ui-rsc")?.querySelectorAll<HTMLButtonElement>(selector)[next]?.focus();
    return next;
  };

  const growInner = useRef<HTMLDivElement>(null);
  const [growHeight, setGrowHeight] = useState<number>();
  useEffect(() => {
    const el = growInner.current;
    if (!el) return;
    const measure = () => setGrowHeight(el.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={["ui-rsc", className].filter(Boolean).join(" ")} aria-label="Reasoning summary" onKeyDown={closeAll}>
      <div className="ui-rsc__block">
        <div className="ui-rsc__head">
          <p className="ui-rsc__title">
            <span className="ui-rsc__mark" aria-hidden="true" data-busy={flag(running)} style={agent.color ? ({ "--ui-rsc-mark": agent.color } as CSSProperties) : undefined}>
              {bits.map((on, i) => <i key={i} data-on={flag(on)} style={{ animationDelay: `${(Math.floor(i / 3) + (i % 3)) * 120}ms` }} />)}
            </span>
            <span className="ui-rsc__label">{running ? <span className="ui-rsc__live">Reasoning</span> : "Reasoned for"}</span>
          </p>
          <p className="ui-rsc__total"><b>{formatTime(total)}</b></p>
        </div>
        <div className="ui-rsc__bar" role="img" aria-label={byKind.map((k) => `${k.kind.label} ${formatTime(k.ms)}`).join(", ")}>
          {steps.map((s, i) => (
            <span
              key={s.id}
              className="ui-rsc__seg"
              title={`${s.label || kindOf(s.kind).label} · ${formatTime(msOf(s))}`}
              data-fresh={flag(fresh.includes(s.id))}
              data-running={flag(s.running)}
              data-dim={flag(current && !lit.has(i))}
              style={{ "--ui-rsc-k": kindOf(s.kind).color, flexGrow: msOf(s) } as CSSProperties}
              onPointerEnter={() => setHover({ type: "step", index: i })}
              onPointerLeave={() => setHover(null)}
            />
          ))}
          {rest > 0 && <span className="ui-rsc__rest" aria-hidden="true" style={{ flexGrow: rest }} />}
        </div>
        <div className="ui-rsc__grow" style={growHeight === undefined ? undefined : { height: growHeight }}>
          <div ref={growInner}>
            <ul className="ui-rsc__kinds" aria-label="Time per kind">
              {byKind.map((k, i) => {
                const active = current?.type === "kind" && current.key === k.key;
                return (
                  <li key={k.key}>
                    <button
                      type="button"
                      className="ui-rsc__kind"
                      tabIndex={i === Math.min(kindStop, byKind.length - 1) ? 0 : -1}
                      aria-pressed={active}
                      data-hover={flag(active)}
                      data-dim={flag(current && !litKinds.has(k.key))}
                      style={{ "--ui-rsc-k": k.kind.color } as CSSProperties}
                      onPointerEnter={() => setHover({ type: "kind", key: k.key })}
                      onPointerLeave={() => setHover(null)}
                      onFocus={(e) => { setKindStop(i); if (e.currentTarget.matches(":focus-visible")) setFocus({ type: "kind", key: k.key }); }}
                      onBlur={() => setFocus(null)}
                      onKeyDown={(e) => { const next = walk(e, ".ui-rsc__kind", i, 2, true); if (next !== null) setKindStop(next); }}
                    >
                      <span className="ui-rsc__icon" aria-hidden="true">{k.kind.icon ?? <i />}</span>
                      <span className="ui-rsc__kind-name">{k.kind.label}</span>
                      <span className="ui-rsc__kind-time">{formatTime(k.ms)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      {models.length > 0 && (
        <ul className="ui-rsc__block ui-rsc__models" aria-label="Models">
          {models.map((m, i) => {
            const isOpen = openModel === m.id;
            const on = Boolean(current) && (litModels.has(m.id) || isOpen);
            const time = formatTime(modelTime(m.id));
            const own = modelSteps(m.id);
            const tokens = m.tokens ? num(m.tokens.input) + num(m.tokens.output) : null;
            const color = modelColor(m.id);
            const busy = own.some((s) => s.running);
            return (
              <li
                key={m.id}
                className="ui-rsc__model"
                data-on={flag(busy)}
                data-lit={flag(on)}
                data-dim={flag(current && !on)}
                style={color ? ({ "--ui-rsc-k": color } as CSSProperties) : undefined}
                onPointerEnter={() => setHover({ type: "model", id: m.id })}
                onPointerLeave={() => setHover(null)}
              >
                <button
                  type="button"
                  className="ui-rsc__model-btn"
                  tabIndex={i === Math.min(modelStop, models.length - 1) ? 0 : -1}
                  aria-expanded={isOpen}
                  aria-controls={`${uid}-${m.id}`}
                  aria-label={[m.name, m.role, time, m.effort && `${m.effort} effort`].filter(Boolean).join(", ")}
                  onClick={() => setOpenModel(isOpen ? null : m.id)}
                  onFocus={(e) => { setModelStop(i); if (e.currentTarget.matches(":focus-visible")) setFocus({ type: "model", id: m.id }); }}
                  onBlur={() => setFocus(null)}
                  onKeyDown={(e) => { const next = walk(e, ".ui-rsc__model-btn", i, 1, false); if (next !== null) setModelStop(next); }}
                >
                  <span className="ui-rsc__logo" aria-hidden="true">{m.logo ?? initial(m.name)}</span>
                  <span className="ui-rsc__model-name" dir="auto" title={m.name}>{m.name}</span>
                  {m.effort && (
                    <span className="ui-rsc__effort" aria-hidden="true">
                      {[0, 1, 2, 3].map((n) => <i key={n} data-on={flag(n < EFFORT[m.effort ?? "low"])} style={{ height: `${4.5 + n * 1.5}px` }} />)}
                    </span>
                  )}
                  {m.role && <span className="ui-rsc__role" dir="auto" title={m.role}><span className={busy ? "ui-rsc__live" : undefined}>{m.role}</span></span>}
                  <b className="ui-rsc__mtime">{time}</b>
                </button>
                <div className="ui-rsc__more" id={`${uid}-${m.id}`} data-open={flag(isOpen)} inert={!isOpen}>
                  <div className="ui-rsc__more-in">
                    {isOpen && (
                      <div className="ui-rsc__md">
                        <div className="ui-rsc__md-bar" aria-hidden="true">
                          {own.map((s) => <i key={s.id} style={{ "--ui-rsc-k": kindOf(s.kind).color, flexGrow: msOf(s) } as CSSProperties} />)}
                        </div>
                        <p className="ui-rsc__md-facts">
                          {m.provider && <span>{m.provider}</span>}
                          <span>{own.length === 1 ? "1 step" : `${own.length} steps`}</span>
                          {tokens !== null && <span>{formatCount(tokens)} tokens</span>}
                          {typeof m.cost === "number" && <span>${m.cost.toFixed(2)}</span>}
                        </p>
                        {m.note && <p className="ui-rsc__md-note" dir="auto">{m.note}</p>}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="ui-rsc__block ui-rsc__foot">
        <button type="button" className="ui-rsc__sources" aria-expanded={panel === "sources"} aria-controls={sourcesId} disabled={sources.length === 0} onClick={() => setPanel((p) => (p === "sources" ? null : "sources"))}>
          {shownSources.length > 0 && (
            <span className="ui-rsc__stack" aria-hidden="true">
              {shownSources.map((s) => <span key={s.id} className="ui-rsc__src" title={s.label}>{s.logo ?? initial(s.label)}</span>)}
            </span>
          )}
          <span>Searched {count.toLocaleString("en-US")} {count === 1 ? "source" : "sources"}</span>
        </button>
        <button type="button" className="ui-rsc__toggle" aria-label="Steps" title="Steps" aria-expanded={panel === "steps"} aria-controls={stepsId} onClick={() => setPanel((p) => (p === "steps" ? null : "steps"))}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
          </svg>
        </button>
      </div>

      <div className="ui-rsc__more" id={stepsId} data-open={flag(panel === "steps")} inert={panel !== "steps"}>
        <div className="ui-rsc__more-in">
          <ol className="ui-rsc__steps" aria-label="Steps">
            {steps.map((s) => {
              const kind = kindOf(s.kind);
              const model = models.find((m) => m.id === s.model);
              const text = s.label || kind.label;
              return (
                <li key={s.id} className="ui-rsc__step" data-running={flag(s.running)} style={{ "--ui-rsc-k": kind.color } as CSSProperties}>
                  <span className="ui-rsc__icon" aria-hidden="true">{kind.icon ?? <i />}</span>
                  <span className="ui-rsc__step-label" dir="auto" title={text}><span className={s.running ? "ui-rsc__live" : undefined}>{text}</span></span>
                  {model && <span className="ui-rsc__step-model" title={model.name}>{model.logo ?? initial(model.name)}</span>}
                  <span className="ui-rsc__step-time">{formatTime(msOf(s))}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="ui-rsc__more" id={sourcesId} data-open={flag(panel === "sources")} inert={panel !== "sources"}>
        <div className="ui-rsc__more-in">
          <ul className="ui-rsc__steps" aria-label="Sources">
            {sources.map((s) => (
              <li key={s.id} className="ui-rsc__step">
                <span className="ui-rsc__src" aria-hidden="true">{s.logo ?? initial(s.label)}</span>
                <span className="ui-rsc__step-label" dir="auto" title={s.label}>{s.href ? <a href={s.href} target="_blank" rel="noreferrer">{s.label}</a> : s.label}</span>
                {s.detail && <span className="ui-rsc__src-detail" dir="auto" title={s.detail}>{s.detail}</span>}
              </li>
            ))}
            {count > sources.length && <li className="ui-rsc__step ui-rsc__src-more">+{(count - sources.length).toLocaleString("en-US")} more</li>}
          </ul>
        </div>
      </div>

      <span className="ui-rsc__sr" aria-live="polite">{running ? "" : `Reasoned for ${formatTime(total)}, ${steps.length} ${steps.length === 1 ? "step" : "steps"}`}</span>
    </section>
  );
}

export default ReasoningSummary;
