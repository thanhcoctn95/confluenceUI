/* Adapted from Affect UI (components/petri-net-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./index.css";

/*
 * Petri Net – agents working in parallel and waiting on each other. Tokens sit in places; a step fires
 * only when every input holds one, then passes tokens on to its outputs. A person's step waits in amber.
 */

export type PetriPlace = { id: string; label: string; col: number; row: number; tokens?: number; kind?: "end" };
export type PetriTransition = {
  id: string;
  label: string;
  col: number;
  row: number;
  inputs: string[];
  outputs: string[];
  agent?: { id: string; name: string; color?: string; logo?: ReactNode };
  person?: { name: string; photo?: string };
};
export type PetriProps = {
  name?: string;
  places?: PetriPlace[];
  transitions?: PetriTransition[];
  /** Transition ids to fire by themselves, in order */
  run?: (string | string[])[];
  loop?: boolean;
  /** Milliseconds a step takes */
  pace?: number;
  onFire?: (transitionId: string) => void;
  className?: string;
};

const WAVE = [0, 120, 240, 120, 240, 360, 240, 360, 480];
const PALETTE = ["#12a594", "#ec4899", "#a651f0", "#0190fe", "#e8b000", "#12a5c7"];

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

const DEFAULT_PLACES: PetriPlace[] = [
  { id: "api-todo", label: "API to build", col: 0, row: 0, tokens: 1 },
  { id: "ui-todo", label: "UI to build", col: 0, row: 1, tokens: 1 },
  { id: "docs-todo", label: "Docs to write", col: 0, row: 2, tokens: 1 },
  { id: "api-ready", label: "API ready", col: 2, row: 0 },
  { id: "ui-ready", label: "UI ready", col: 2, row: 1 },
  { id: "docs-drafted", label: "Docs drafted", col: 2, row: 2 },
  { id: "tested", label: "Tests pass", col: 4, row: 0.5, kind: "end" },
  { id: "approved", label: "Docs approved", col: 4, row: 2 },
  { id: "shipped", label: "Shipped", col: 6, row: 1, kind: "end" },
];
const DEFAULT_TRANSITIONS: PetriTransition[] = [
  { id: "api", label: "Build API", col: 1, row: 0, inputs: ["api-todo"], outputs: ["api-ready"], agent: { id: "backend", name: "Backend agent" } },
  { id: "ui", label: "Build UI", col: 1, row: 1, inputs: ["ui-todo"], outputs: ["ui-ready"], agent: { id: "frontend", name: "Frontend agent" } },
  { id: "docs", label: "Write docs", col: 1, row: 2, inputs: ["docs-todo"], outputs: ["docs-drafted"], agent: { id: "writer", name: "Docs agent" } },
  { id: "integrate", label: "Integrate", col: 3, row: 0.5, inputs: ["api-ready", "ui-ready"], outputs: ["tested"], agent: { id: "qa", name: "QA agent" } },
  { id: "review", label: "Review docs", col: 3, row: 2, inputs: ["docs-drafted"], outputs: ["approved"], person: { name: "You" } },
  { id: "release", label: "Release", col: 5, row: 1, inputs: ["tested", "approved"], outputs: ["shipped"], agent: { id: "release", name: "Release agent" } },
];
const DEFAULT_RUN = [["api", "ui", "docs"], "integrate", "review", "release"];

const initialTokens = (places: PetriPlace[]) => Object.fromEntries(places.map((p) => [p.id, p.tokens ?? 0])) as Record<string, number>;

export function PetriNet({
  name = "Ship v2.4",
  places = DEFAULT_PLACES,
  transitions = DEFAULT_TRANSITIONS,
  run = DEFAULT_RUN,
  loop = true,
  pace = 650,
  onFire,
  className,
}: PetriProps) {
  const [tokens, setTokens] = useState<Record<string, number>>(() => initialTokens(places));
  const [fired, setFired] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const step = useRef(0);
  const firedRef = useRef<string[]>([]);
  const tokensRef = useRef<Record<string, number>>(initialTokens(places));

  const reset = () => {
    step.current = 0;
    firedRef.current = [];
    tokensRef.current = initialTokens(places);
    setFired([]);
    setTokens(tokensRef.current);
    setActive(null);
    setDetail(null);
    setPaused(false);
  };

  useEffect(() => {
    if (paused || !run.length) return;
    const fire = (id: string) => {
      const t = transitions.find((x) => x.id === id);
      if (!t) return false;
      const ready = t.inputs.every((input) => (tokensRef.current[input] ?? 0) > 0);
      if (!ready) return false;
      const next = { ...tokensRef.current };
      t.inputs.forEach((input) => { next[input] = Math.max(0, (next[input] ?? 0) - 1); });
      t.outputs.forEach((output) => { next[output] = (next[output] ?? 0) + 1; });
      tokensRef.current = next;
      setTokens(next);
      firedRef.current = [...firedRef.current, id];
      setFired(firedRef.current);
      onFire?.(id);
      return true;
    };

    let cancelled = false;
    const timers: number[] = [];
    const advance = () => {
      if (cancelled || paused) return;
      if (step.current >= run.length) {
        if (loop) {
          const id = window.setTimeout(() => { step.current = 0; firedRef.current = []; tokensRef.current = initialTokens(places); setFired([]); setTokens(tokensRef.current); advance(); }, pace * 4);
          timers.push(id);
        }
        return;
      }
      const batch = run[step.current];
      const ids = Array.isArray(batch) ? batch : [batch];
      setActive(ids[0]);
      const id = window.setTimeout(() => {
        if (cancelled) return;
        ids.forEach(fire);
        setActive(null);
        step.current += 1;
        advance();
      }, pace * (ids.some((x) => transitions.find((t) => t.id === x)?.person) ? 1.6 : 1));
      timers.push(id);
    };
    const start = window.setTimeout(advance, pace);
    timers.push(start);
    return () => { cancelled = true; timers.forEach(window.clearTimeout); };
  }, [paused, run, transitions, places, pace, loop, onFire]);

  const canFire = (t: PetriTransition) => t.inputs.every((input) => (tokens[input] ?? 0) > 0);
  const fireNow = (t: PetriTransition) => {
    if (!canFire(t)) return;
    const next = { ...tokens };
    t.inputs.forEach((input) => { next[input] = Math.max(0, (next[input] ?? 0) - 1); });
    t.outputs.forEach((output) => { next[output] = (next[output] ?? 0) + 1; });
    tokensRef.current = next;
    setTokens(next);
    setFired((all) => [...all, t.id]);
    onFire?.(t.id);
    setDetail(null);
  };

  const totalTokens = Object.values(tokens).reduce((a, b) => a + b, 0);
  const px = (col: number) => `${(col / 6) * 100}%`;
  const py = (row: number) => `${12 + (row / 2) * 76}%`;
  const ay = (row: number) => 12 + (row / 2) * 76;

  return (
    <section className={["ui-pnc", className].filter(Boolean).join(" ")} aria-label={`${name} workflow`}>
      <header className="ui-pnc__head">
        <div className="ui-pnc__heading">
          <span className="ui-pnc__mark" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2 4h4v8H2zM10 4h4v8h-4zM6 8h4" /></svg></span>
          <h3 className="ui-pnc__name">{name}</h3>
        </div>
        <div className="ui-pnc__stat"><span>{totalTokens} tokens</span><span>{fired.length}/{transitions.length} fired</span>
          <button type="button" aria-label={paused ? "Resume run" : "Pause run"} onClick={() => setPaused(!paused)}>{paused ? "▷" : "‖"}</button>
          <button type="button" aria-label="Reset run" onClick={reset}>↻</button>
        </div>
      </header>

      <div className="ui-pnc__net">
        <svg className="ui-pnc__arcs" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {transitions.flatMap((t) => [
            ...t.inputs.map((input) => {
              const p = places.find((x) => x.id === input);
              return p ? <path key={`${t.id}-in-${input}`} d={`M ${(p.col / 6) * 100} ${ay(p.row)} L ${(t.col / 6) * 100} ${ay(t.row)}`} className="ui-pnc__arc" data-active={active === t.id || undefined} /> : null;
            }),
            ...t.outputs.map((output) => {
              const p = places.find((x) => x.id === output);
              return p ? <path key={`${t.id}-out-${output}`} d={`M ${(t.col / 6) * 100} ${ay(t.row)} L ${(p.col / 6) * 100} ${ay(p.row)}`} className="ui-pnc__arc" data-active={active === t.id || undefined} /> : null;
            }),
          ])}
        </svg>

        {places.map((place) => (
          <div key={place.id} className="ui-pnc__place" style={{ left: px(place.col), top: py(place.row) }} title={`${place.label} · ${tokens[place.id] ?? 0} ${tokens[place.id] === 1 ? "token" : "tokens"}`}>
            <span className="ui-pnc__circle" data-has={(tokens[place.id] ?? 0) > 0 || undefined} data-end={place.kind === "end" || undefined}>
              {place.kind === "end" ? ((tokens[place.id] ?? 0) > 0 ? "✓" : "") : (tokens[place.id] ?? 0)}
            </span>
            <span className="ui-pnc__place-label">{place.label}</span>
          </div>
        ))}

        {transitions.map((t, i) => {
          const color = t.agent?.color ?? PALETTE[i % PALETTE.length];
          const count = t.inputs.filter((input) => (tokens[input] ?? 0) > 0).length;
          const state = active === t.id ? (t.person ? "Approving" : "Working") : canFire(t) ? (t.person ? "Needs approval" : "Ready") : fired.includes(t.id) ? "Fired" : `Waiting for ${t.inputs.length - count} inputs`;
          return (
            <button
              key={t.id}
              type="button"
              className="ui-pnc__transition"
              style={{ left: px(t.col), top: py(t.row), "--ui-pnc-color": color, animationDelay: `${i * 60}ms` } as CSSProperties}
              data-active={active === t.id || undefined}
              data-person={t.person ? "" : undefined}
              data-fired={fired.includes(t.id) || undefined}
              aria-label={`${t.label}. ${t.agent?.name ?? t.person?.name ?? "Step"}. ${state}. ${count} of ${t.inputs.length} inputs`}
              onClick={() => setDetail(detail === t.id ? null : t.id)}
            >
              <span className="ui-pnc__who">
                {t.agent ? <span className="ui-pnc__mark" aria-hidden="true">{t.agent.logo ?? pattern(t.agent.id).map((on, k) => <i key={k} data-on={on ? "" : undefined} style={{ "--ui-pnc-delay": `${WAVE[k]}ms` } as CSSProperties} />)}</span> : <span className="ui-pnc__mark ui-pnc__person" aria-hidden="true">◉</span>}
                {t.agent?.name ?? t.person?.name}
              </span>
              <b>{t.label}</b>
              <span className="ui-pnc__meta"><i>{count}/{t.inputs.length} {t.inputs.length === 1 ? "input" : "inputs"}</i>{state}</span>
              {detail === t.id && (
                <span className="ui-pnc__detail" role="dialog" aria-label={t.label}>
                  Needs {t.inputs.map((id) => places.find((p) => p.id === id)?.label ?? id).join(", ")} → gives {t.outputs.map((id) => places.find((p) => p.id === id)?.label ?? id).join(", ")}
                  {canFire(t) && <button type="button" onClick={(e) => { e.stopPropagation(); fireNow(t); }}>{t.person ? "Approve" : "Fire"}</button>}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="ui-pnc__sr" role="status" aria-live="polite">{active ? `${transitions.find((t) => t.id === active)?.label} working` : fired.length ? `${transitions.find((t) => t.id === fired[fired.length - 1])?.label} fired` : ""}</p>
    </section>
  );
}
