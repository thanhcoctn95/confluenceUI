/* Adapted from Affect UI (components/reasoning-summary-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Reasoning Summary – how an agent spent its time on one answer: a segment per step, the time per kind,
 * the models that took part with their effort, and the sources it searched.
 */

export type ReasonStep = {
  id: string;
  kind: string;
  label: string;
  ms?: number;
  running?: boolean;
  model?: string;
};
export type ReasonModel = {
  id: string;
  name: string;
  logo?: ReactNode;
  effort?: "low" | "medium" | "high" | "max";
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
  /** How long it will likely take, in ms */
  estimate?: number;
  kinds?: Record<string, ReasonKind>;
  agent?: { id: string; color?: string; logo?: ReactNode };
  defaultOpen?: boolean;
  className?: string;
};

const DEFAULT_KINDS: Record<string, ReasonKind> = {
  search: { label: "Search", color: "#f04438", icon: "⌕" },
  analyze: { label: "Analyze", color: "#e8b000", icon: "◫" },
  code: { label: "Code", color: "#5fc88a", icon: "⌘" },
  test: { label: "Test", color: "#4fb0fe", icon: "◈" },
};
const DEFAULT_STEPS: ReasonStep[] = [
  { id: "s1", kind: "search", label: "Searched the docs for rate limits", ms: 1800, model: "opus" },
  { id: "s2", kind: "search", label: "Searched GitHub issues for 429 errors", ms: 1500, model: "opus" },
  { id: "s3", kind: "analyze", label: "Compared the limits across three plans", ms: 1100, model: "grok" },
  { id: "s4", kind: "code", label: "Wrote a retry with backoff", ms: 1600, model: "gpt" },
  { id: "s5", kind: "test", label: "Tested it against a sandbox", ms: 600, model: "gpt" },
];
const DEFAULT_MODELS: ReasonModel[] = [
  { id: "opus", name: "Claude Opus 5.5", logo: "☀", effort: "high", role: "Researching", provider: "Anthropic", cost: 0.12 },
  { id: "grok", name: "Grok 5", logo: "✦", effort: "medium", role: "Analyzing", provider: "xAI", cost: 0.04 },
  { id: "gpt", name: "GPT-5.5", logo: "◎", effort: "max", role: "Solving", provider: "OpenAI", cost: 0.08 },
];
const DEFAULT_SOURCES: ReasonSource[] = [
  { id: "gh", label: "GitHub", detail: "11 issues · 3 PRs", logo: "◉" },
  { id: "notion", label: "Notion", detail: "API limits", logo: "▤" },
  { id: "linear", label: "Linear", detail: "6 tickets", logo: "◆" },
  { id: "figma", label: "Figma", detail: "Rate limit banner", logo: "✿" },
];
const EFFORT_LEVEL = { low: 1, medium: 2, high: 3, max: 4 };

const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

/** Arrow keys walk one run of controls; Home/End jump to its ends. */
function navigate(event: ReactKeyboardEvent<HTMLButtonElement>, selector: string) {
  const key = event.key;
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(key)) return;
  event.preventDefault();
  const buttons = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(selector) ?? []);
  const at = buttons.indexOf(event.currentTarget);
  if (at < 0 || buttons.length === 0) return;
  const next = key === "Home" ? 0
    : key === "End" ? buttons.length - 1
      : key === "ArrowLeft" || key === "ArrowUp" ? Math.max(0, at - 1)
        : Math.min(buttons.length - 1, at + 1);
  buttons[next]?.focus();
}

export function ReasoningSummary({
  steps = DEFAULT_STEPS,
  models = DEFAULT_MODELS,
  sources = DEFAULT_SOURCES,
  sourceCount = 24,
  running = false,
  estimate,
  kinds = DEFAULT_KINDS,
  agent = { id: "reasoner" },
  defaultOpen = false,
  className,
}: ReasoningSummaryProps) {
  const [open, setOpen] = useState<"sources" | "steps" | string | null>(defaultOpen ? "steps" : null);
  const [focus, setFocus] = useState<string | null>(null);
  const total = steps.reduce((n, s) => n + (s.ms ?? 0), 0);
  const byKind = Object.keys(kinds).map((key) => ({ key, ...kinds[key], ms: steps.filter((s) => s.kind === key).reduce((n, s) => n + (s.ms ?? 0), 0) })).filter((k) => k.ms > 0);
  const timeById = new Map(models.map((m) => [m.id, steps.filter((s) => s.model === m.id).reduce((n, s) => n + (s.ms ?? 0), 0)]));

  return (
    <section className={["ui-rsc", className].filter(Boolean).join(" ")} data-running={running || undefined} aria-label={`Reasoning summary, ${secs(total)}`}>
      <div className="ui-rsc__block ui-rsc__first">
        <header className="ui-rsc__head">
          <span className="ui-rsc__mark" aria-hidden="true">{agent.logo ?? <i />}</span>
          <h3 className="ui-rsc__title">{running ? "Reasoning" : "Reasoned"}</h3>
          <span className="ui-rsc__total">{secs(total)}</span>
        </header>
        <div className="ui-rsc__bar" role="img" aria-label={byKind.map((k) => `${k.label} ${secs(k.ms)}`).join(", ")}>
          {byKind.map((k) => (
            <span key={k.key} title={`${k.label} ${secs(k.ms)}`} style={{ width: `${(k.ms / Math.max(total, 1)) * 100}%`, background: k.color }} data-dim={focus && focus !== k.key || undefined} />
          ))}
          {running && estimate && <span className="ui-rsc__estimate" style={{ width: `${(Math.max(0, estimate - total) / Math.max(estimate, 1)) * 100}%` }} />}
          {running && <span className="ui-rsc__live" style={{ width: `${Math.min(6, 100)}%` }} />}
        </div>
        <div className="ui-rsc__kinds">
          {byKind.map((k) => (
            <button key={k.key} type="button" className="ui-rsc__kind" data-dim={focus && focus !== k.key || undefined} onPointerEnter={() => setFocus(k.key)} onPointerLeave={() => setFocus(null)} onFocus={() => setFocus(k.key)} onBlur={() => setFocus(null)} onKeyDown={(e) => navigate(e, ".ui-rsc__kind")}>
              <i style={{ color: k.color }}>{k.icon}</i><span>{k.label}</span><b>{secs(k.ms)}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="ui-rsc__block">
        <p className="ui-rsc__section">MODELS</p>
        <div className="ui-rsc__models">
          {models.map((m) => (
            <div key={m.id} className="ui-rsc__model-wrap" data-dim={focus && focus !== m.id || undefined}>
              <button type="button" className="ui-rsc__model" aria-expanded={open === m.id} onClick={() => setOpen((o) => (o === m.id ? null : m.id))} onPointerEnter={() => setFocus(m.id)} onPointerLeave={() => setFocus(null)} onKeyDown={(e) => navigate(e, ".ui-rsc__model")}>
                <i className="ui-rsc__logo" aria-hidden="true">{m.logo ?? m.name.slice(0, 1)}</i>
                <span className="ui-rsc__model-text"><b>{m.name}</b><span className="ui-rsc__effort" aria-label={`Effort ${m.effort ?? "low"}`}>
                  {Array.from({ length: 4 }, (_, i) => <i key={i} data-on={i < EFFORT_LEVEL[m.effort ?? "low"] || undefined} />)}
                </span></span>
                <span className="ui-rsc__model-tail"><i>{m.role}</i><b>{secs(timeById.get(m.id) ?? 0)}</b></span>
              </button>
              {open === m.id && (
                <div className="ui-rsc__detail">
                  {m.provider && <span>{m.provider}</span>}
                  {m.tokens && <span>{m.tokens.input ?? 0} in · {m.tokens.output ?? 0} out</span>}
                  {m.cost != null && <span>${m.cost.toFixed(2)}</span>}
                  {m.note && <p>{m.note}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="ui-rsc__block ui-rsc__last">
        <div className="ui-rsc__toggles">
          <button type="button" className="ui-rsc__toggle" aria-expanded={open === "sources"} onClick={() => setOpen((o) => (o === "sources" ? null : "sources"))}>
            Sources <span>{sourceCount}</span><i aria-hidden="true">⌄</i>
          </button>
          <button type="button" className="ui-rsc__toggle" aria-expanded={open === "steps"} onClick={() => setOpen((o) => (o === "steps" ? null : "steps"))}>
            Steps <span>{steps.length}</span><i aria-hidden="true">⌄</i>
          </button>
        </div>
        {open === "sources" && (
          <div className="ui-rsc__list">
            {sources.map((s) => <div key={s.id}><i aria-hidden="true">{s.logo ?? "◫"}</i><b>{s.label}</b><span>{s.detail}</span></div>)}
            {sourceCount > sources.length && <p>+{sourceCount - sources.length} more</p>}
          </div>
        )}
        {open === "steps" && (
          <div className="ui-rsc__list ui-rsc__steps">
            {steps.map((s) => (
              <div key={s.id} data-kind={s.kind}>
                <i aria-hidden="true" style={{ color: kinds[s.kind]?.color }}>{kinds[s.kind]?.icon ?? "•"}</i>
                <b>{s.label}</b>
                <span>{s.running ? "now" : secs(s.ms ?? 0)}</span>
              </div>
            ))}
          </div>
        )}
        <p className="ui-rsc__summary">{running ? "Reasoning now" : `Reasoned for ${secs(total)}, ${steps.length} steps`}</p>
      </div>
      <p className="ui-rsc__sr" role="status" aria-live="polite">{running ? "Reasoning" : `Reasoned for ${secs(total)}, ${steps.length} steps`}</p>
    </section>
  );
}
