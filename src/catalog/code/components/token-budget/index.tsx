/* Adapted from Affect UI (components/token-budget-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import "./index.css";

import { useId, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

/*
 * Token Budget – how many tokens an agent's runs take against a limit: the average per run large, every run as a
 * bar in its model's color, the part above the limit in pink. The scale follows the usual runs (room above the
 * 90th percentile and the limit); a bar past it is cut at the top with a small break. The runs are one tab stop,
 * walked with the arrow keys; the run you're on is the chart's description.
 */

export type BudgetRun = {
  /** Keeps the bar in place as new runs come in */
  id: string | number;
  /** Plain token count; broken values are left out */
  tokens: number;
  /** A BudgetModel id – runs without a known model are gray */
  model?: string;
  /** Name in the tooltip, e.g. "Run #1204" */
  label?: string;
};

export type BudgetModel = {
  id: string;
  name: string;
  /** Defaults to green, cyan, purple, amber, blue */
  color?: string;
};

export type TokenBudgetProps = {
  /** Oldest first, the last one is the latest */
  runs: BudgetRun[];
  /** Tokens per run to stay under */
  limit?: number;
  /** The bars' colors and the legend */
  models?: BudgetModel[];
  /** Heading on the frame */
  title?: string;
  /** A small mark before the title – defaults to a coin, in green */
  icon?: ReactNode;
  /** Label of the top-right button */
  actionLabel?: string;
  /** Shows the top-right button */
  onAction?: () => void;
  /** Formats every count – defaults to "184k" / "1.2M" */
  formatTokens?: (n: number) => string;
  /** Extra class on the root */
  className?: string;
};

const PALETTE = [0, 1, 2, 3, 4].map((i) => `var(--ui-tbgc-c${i})`);
const valid = (n: number) => Number.isFinite(n) && n >= 0;

// Upstream rounds per unit separately (999.6 → "1000", 9_960 → "10.0k", 999_600 → "1000k"); this rounds once and
// moves to the next unit when the rounded value reaches it. Same output for every other value.
export const formatTokenCount = (n: number) => {
  if (!valid(n)) return "–";
  if (Math.round(n) < 1e3) return String(Math.round(n));
  const k = n / 1e3;
  if (+k.toFixed(1) < 10) return `${k.toFixed(1)}k`;
  if (Math.round(k) < 1e3) return `${Math.round(k)}k`;
  const m = n / 1e6;
  return +m.toFixed(1) < 10 ? `${m.toFixed(1)}M` : `${Math.round(m)}M`;
};

const CoinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <ellipse cx="8" cy="5" rx="5.25" ry="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M2.75 5v6c0 1.38 2.35 2.5 5.25 2.5s5.25-1.12 5.25-2.5V5M2.75 8c0 1.38 2.35 2.5 5.25 2.5s5.25-1.12 5.25-2.5"
      stroke="currentColor"
      strokeWidth="1.5"
    />
  </svg>
);

const ArrowIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M20 12L4 12M20 12L15 17M20 12L15 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const vars = (style: Record<string, string | number>) => style as CSSProperties;

export function TokenBudget({
  runs,
  limit,
  models = [],
  title = "Token Budget",
  icon,
  actionLabel = "Open",
  onAction,
  formatTokens = formatTokenCount,
  className,
}: TokenBudgetProps) {
  const tipId = `${useId()}-tip`;
  const [hovered, setHovered] = useState<number | null>(null);
  // The keyboard pick follows its run (by id) as new runs push the bars left; hover stays on the slot under the pointer.
  const [pickedId, setPickedId] = useState<BudgetRun["id"] | null>(null);

  // Repeated ids would share a React key; later copies get a suffix, as Tips Panel does.
  const seen = new Map<string, number>();
  const shown = runs
    .filter((run) => valid(run.tokens))
    .map((run) => {
      const n = seen.get(String(run.id)) ?? 0;
      seen.set(String(run.id), n + 1);
      return n ? { ...run, id: `${run.id}#${n}` } : run;
    });
  const count = shown.length;
  const max = limit !== undefined && valid(limit) && limit > 0 ? limit : undefined;
  const modelIndex = new Map(models.map((model, i) => [model.id, i]));
  const colorOf = (run: BudgetRun) => {
    const i = run.model === undefined ? undefined : modelIndex.get(run.model);
    return i === undefined ? "var(--ui-tbgc-plain)" : (models[i].color ?? PALETTE[i % PALETTE.length]);
  };
  const sorted = shown.map((run) => run.tokens).sort((a, b) => a - b);
  const p90 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))] : 0;
  const scale = Math.max(max ? max * 1.25 : 0, p90 * 1.2, 1);
  const pct = (n: number) => (Math.min(n, scale) / scale) * 100;
  const average = count ? shown.reduce((total, run) => total + run.tokens, 0) / count : 0;
  const over = max ? shown.filter((run) => run.tokens > max).length : 0;
  const pickedAt = pickedId === null ? -1 : shown.findIndex((r) => r.id === pickedId);
  const picked = pickedAt < 0 ? null : pickedAt;
  const setPicked = (i: number | null) => setPickedId(i === null ? null : shown[i].id);
  const active = hovered ?? picked;
  const run = active !== null && active < count ? shown[active] : undefined;
  const model = run?.model === undefined ? undefined : models[modelIndex.get(run.model) ?? -1];
  const runs1 = `${count} ${count === 1 ? "run" : "runs"}`;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!count) return;
    const from = picked ?? count - 1;
    const next = ({ ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: count - 1 } as Record<string, number>)[e.key];
    if (next === undefined) {
      if (e.key === "Escape") setPicked(null);
      return;
    }
    e.preventDefault();
    // The first arrow press starts at the latest run; Home and End always go where they say
    const first = picked === null && (e.key === "ArrowLeft" || e.key === "ArrowRight");
    setPicked(Math.max(0, Math.min(count - 1, first ? count - 1 : next)));
  };

  return (
    <div className={["ui-tbgc", className].filter(Boolean).join(" ")}>
      <header className="ui-tbgc__head">
        <span className="ui-tbgc__icon">{icon ?? <CoinIcon />}</span>
        <span className="ui-tbgc__title" title={title}>
          {title}
        </span>
        {onAction && (
          <button type="button" className="ui-tbgc__btn" onClick={onAction}>
            {actionLabel}
            <ArrowIcon />
          </button>
        )}
      </header>
      <div className="ui-tbgc__panel">
        <div className="ui-tbgc__top">
          <span className="ui-tbgc__value">
            {count ? formatTokens(average) : "–"} <span className="ui-tbgc__unit">avg / run</span>
          </span>
          <span className="ui-tbgc__way" aria-hidden="true">
            {max && (
              <span className="ui-tbgc__pill">
                Limit<span className="ui-tbgc__sep">·</span>
                <b>{formatTokens(max)}</b>
              </span>
            )}
          </span>
          <span className="ui-tbgc__state" data-over={over ? "" : undefined}>
            {count ? (max ? (over ? `${over} over budget` : "All within budget") : runs1) : "No runs yet"}
          </span>
        </div>
        <div
          className="ui-tbgc__chart"
          style={vars({ "--n": Math.max(1, count) })}
          role="group"
          tabIndex={count ? 0 : -1}
          aria-label={`Tokens per run, ${runs1}${max ? `, ${over} over the limit` : ""} – arrow keys show each one`}
          aria-describedby={run ? tipId : undefined}
          onKeyDown={onKeyDown}
          onBlur={() => setPicked(null)}
          onMouseLeave={() => setHovered(null)}
          data-picking={run ? "" : undefined}
        >
          {max && (
            <span className="ui-tbgc__axis" style={{ bottom: `${pct(max)}%` }} aria-hidden="true">
              {formatTokens(max)}
            </span>
          )}
          <span className="ui-tbgc__axis" data-zero="" aria-hidden="true">
            0
          </span>
          <div className="ui-tbgc__plot">
            <div className="ui-tbgc__bars">
              {max && <span className="ui-tbgc__limit" style={{ bottom: `${pct(max)}%` }} aria-hidden="true" />}
              {shown.map((r, i) => {
                const h = Math.max(pct(r.tokens), 3);
                const cut = max && r.tokens > max ? (pct(max) / h) * 100 : 100;
                return (
                  <span
                    key={r.id}
                    className="ui-tbgc__bar"
                    data-over={cut < 100 ? "" : undefined}
                    data-clip={r.tokens > scale ? "" : undefined}
                    data-on={active === i ? "" : undefined}
                    style={vars({
                      "--x": `${((i + 0.5) / count) * 100}%`,
                      "--h": `${h}%`,
                      "--cut": `${cut}%`,
                      "--c": colorOf(r),
                      "--d": `${Math.max(0, i - count + 24) * 22}ms`,
                    })}
                    onMouseEnter={() => setHovered(i)}
                  />
                );
              })}
            </div>
            {run && active !== null && (
              <span
                key={run.id}
                id={tipId}
                role="tooltip"
                className="ui-tbgc__tip"
                data-side={active > count / 2 ? "left" : "right"}
                style={vars({
                  "--x": `${((active + 0.5) / count) * 100}%`,
                  "--y": `${Math.min(100, pct(run.tokens))}%`,
                  "--c": colorOf(run),
                })}
              >
                <span className="ui-tbgc__tip-head">
                  <i aria-hidden="true" />
                  <span dir="auto">{run.label ?? `Run ${active + 1}`}</span>
                  {model && <span className="ui-tbgc__tip-muted"> · {model.name}</span>}
                </span>
                <span className="ui-tbgc__tip-row">
                  <span>Tokens</span>
                  <b>{formatTokens(run.tokens)}</b>
                </span>
                {max && run.tokens > max && (
                  <span className="ui-tbgc__tip-row" data-over="">
                    <span>Over by</span>
                    <b>{formatTokens(run.tokens - max)}</b>
                  </span>
                )}
              </span>
            )}
          </div>
          {!count && <span className="ui-tbgc__empty">No runs yet</span>}
        </div>
        {models.length > 0 && (
          <div className="ui-tbgc__legend" aria-hidden="true">
            <span className="ui-tbgc__keys">
              {models.slice(0, models.length > 4 ? 3 : 4).map((m, i) => (
                <span key={m.id} style={vars({ "--c": m.color ?? PALETTE[i % PALETTE.length] })} title={m.name}>
                  <i />
                  {m.name}
                </span>
              ))}
            </span>
            {models.length > 4 && <span className="ui-tbgc__more">+{models.length - 3} more</span>}
          </div>
        )}
      </div>
    </div>
  );
}
