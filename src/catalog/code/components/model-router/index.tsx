/* Adapted from Affect UI (components/model-router-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import "./index.css";

/*
 * Model Router – how a gateway splits traffic across models. Streaks of light run into each line as
 * wide as its share; Cost, Balanced and Quality change the split and the blended cost, and the policy
 * can be deployed with a fallback model.
 */

export type RouterModel = {
  id: string;
  name: string;
  provider?: string;
  logo?: ReactNode;
  color?: string;
  /** p95 latency in seconds */
  p95: number;
  /** Price per 1K tokens in dollars */
  cost: number;
};
export type RouterStrategy = { id: string; label: string; shares: Record<string, number> };
export type RouterPolicy = { strategy: string; fallback: { enabled: boolean; from: string; to: string } };

export type ModelRouterProps = {
  models?: RouterModel[];
  strategies?: RouterStrategy[];
  /** The policy that's live now */
  live?: RouterPolicy;
  version?: number;
  environment?: string;
  onDeploy?: (policy: RouterPolicy) => void | Promise<void>;
  onChange?: (policy: RouterPolicy) => void;
  title?: string;
  className?: string;
};

const DEFAULT_MODELS: RouterModel[] = [
  { id: "opus", name: "Claude Opus 5.5", provider: "Anthropic", color: "#f04438", p95: 2.16, cost: 0.0126 },
  { id: "gpt", name: "GPT-5.5", provider: "OpenAI", color: "#e8b000", p95: 1.34, cost: 0.0048 },
  { id: "flash", name: "Gemini 3 Flash", provider: "Google", color: "#5fc88a", p95: 0.64, cost: 0.0007 },
  { id: "grok", name: "Grok 5 Fast", provider: "xAI", color: "#0190fe", p95: 1.09, cost: 0.0019 },
];
const DEFAULT_STRATEGIES: RouterStrategy[] = [
  { id: "cost", label: "Cost", shares: { opus: 6, gpt: 30, flash: 50, grok: 14 } },
  { id: "balanced", label: "Balanced", shares: { opus: 17, gpt: 42, flash: 27, grok: 14 } },
  { id: "quality", label: "Quality", shares: { opus: 60, gpt: 32, flash: 3, grok: 5 } },
];
const DEFAULT_LIVE: RouterPolicy = { strategy: "balanced", fallback: { enabled: true, from: "opus", to: "gpt" } };

export function ModelRouter({
  models = DEFAULT_MODELS,
  strategies = DEFAULT_STRATEGIES,
  live = DEFAULT_LIVE,
  version = 14,
  environment = "chat-prod",
  onDeploy,
  onChange,
  title = "Model router",
  className,
}: ModelRouterProps) {
  const [policy, setPolicy] = useState<RouterPolicy>(live);
  const [deploying, setDeploying] = useState(false);
  const chosen = strategies.find((s) => s.id === policy.strategy) ?? strategies[0];
  const shares = chosen?.shares ?? {};
  const total = models.reduce((n, m) => n + Math.max(0, shares[m.id] ?? 0), 0) || 1;
  const blended = models.reduce((n, m) => n + ((shares[m.id] ?? 0) / total) * m.cost, 0);
  const changed = JSON.stringify(policy) !== JSON.stringify(live);

  const update = (next: RouterPolicy) => {
    setPolicy(next);
    onChange?.(next);
  };
  const setFallback = (patch: Partial<RouterPolicy["fallback"]>) => update({ ...policy, fallback: { ...policy.fallback, ...patch } });
  const deploy = async () => {
    if (!changed || deploying) return;
    setDeploying(true);
    try { await onDeploy?.(policy); } finally { setDeploying(false); }
  };

  return (
    <section className={["ui-mrc", className].filter(Boolean).join(" ")} aria-label={title}>
      <header className="ui-mrc__head">
        <div className="ui-mrc__heading"><h3 className="ui-mrc__title">{title}</h3><span className="ui-mrc__env"><i />{environment}</span></div>
        <div className="ui-mrc__strategies" role="radiogroup" aria-label="Routing strategy">
          {strategies.map((strategy) => (
            <button key={strategy.id} type="button" role="radio" aria-checked={policy.strategy === strategy.id} className="ui-mrc__strategy" data-on={policy.strategy === strategy.id || undefined} onClick={() => update({ ...policy, strategy: strategy.id })} onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const i = strategies.findIndex((s) => s.id === strategy.id);
                update({ ...policy, strategy: strategies[(i + (e.key === "ArrowRight" ? 1 : strategies.length - 1)) % strategies.length].id });
              }
            }}>{strategy.label}</button>
          ))}
        </div>
      </header>

      <div className="ui-mrc__summary">
        <p><span>Blended cost <i>·</i> Live policy</span><b>{blended.toFixed(4).replace(/0+$/, "").replace(/\.$/, "")}<small> / 1K tokens</small></b></p>
      </div>

      <div className="ui-mrc__flow" aria-hidden="true">
        <svg viewBox="0 0 440 112" preserveAspectRatio="none" className="ui-mrc__svg">
          {models.map((m, i) => {
            const y = 12 + i * 30;
            const share = (shares[m.id] ?? 0) / total;
            const width = Math.max(1.5, share * 13);
            const color = m.color ?? PALETTE[i % PALETTE.length];
            return (
              <g key={m.id}>
                <path d={`M 8 56 C 150 56, 170 ${y}, 300 ${y}`} fill="none" stroke={color} strokeWidth="1" opacity="0.28" />
                <path className="ui-mrc__streak" d={`M 8 56 C 150 56, 170 ${y}, 300 ${y}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" style={{ "--ui-mrc-delay": `${i * 320}ms` } as CSSProperties} />
                <circle cx="300" cy={y} r="2.5" fill={color} />
              </g>
            );
          })}
          <circle cx="8" cy="56" r="3" fill="var(--ui-mrc-gatedge)" stroke="var(--ui-mrc-gate)" strokeWidth="1" />
        </svg>
        <div className="ui-mrc__lines">
          {models.map((m, i) => (
            <span key={m.id} className="ui-mrc__line" style={{ top: `${((12 + i * 30) / 112) * 100}%` }}>
              {m.logo && <i className="ui-mrc__logo">{m.logo}</i>}
              <b>{m.name}</b>
            </span>
          ))}
        </div>
      </div>

      <table className="ui-mrc__table">
        <thead><tr><th>Routes</th><th>Share</th><th>p95</th><th>$ / 1K</th></tr></thead>
        <tbody>
          {models.map((m, i) => (
            <tr key={m.id}>
              <th scope="row"><i style={{ background: m.color ?? PALETTE[i % PALETTE.length] }} />{m.logo && <span>{m.logo}</span>}{m.name}</th>
              <td><span className="ui-mrc__share"><i style={{ width: `${((shares[m.id] ?? 0) / total) * 100}%`, background: m.color ?? PALETTE[i % PALETTE.length] }} />{Math.round(shares[m.id] ?? 0)}%</span></td>
              <td>{m.p95.toFixed(2)} s</td>
              <td>${m.cost.toFixed(4)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ui-mrc__fallback">
        <button type="button" className="ui-mrc__switch" role="switch" aria-checked={policy.fallback.enabled} onClick={() => setFallback({ enabled: !policy.fallback.enabled })}>
          <i aria-hidden="true" />Fallback
        </button>
        <label className="ui-mrc__select">From
          <select value={policy.fallback.from} onChange={(e) => setFallback({ from: e.target.value })} aria-label="Fallback from model">
            {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <span aria-hidden="true">→</span>
        <label className="ui-mrc__select">To
          <select value={policy.fallback.to} onChange={(e) => setFallback({ to: e.target.value })} aria-label="Fallback to model">
            {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
      </div>

      <footer className="ui-mrc__foot">
        <span className="ui-mrc__state" role="status" aria-live="polite">
          <i data-state={deploying ? "deploying" : changed ? "dirty" : "live"} />Policy v{version} · {deploying ? "Deploying" : changed ? "Unsaved changes" : `Live on ${environment}`}
        </span>
        <button type="button" className="ui-mrc__deploy" aria-disabled={!changed || deploying} onClick={deploy}>{deploying ? "Deploying…" : "Deploy policy"}</button>
      </footer>
    </section>
  );
}

const PALETTE = ["#f04438", "#e8b000", "#5fc88a", "#0190fe", "#a651f0"];
