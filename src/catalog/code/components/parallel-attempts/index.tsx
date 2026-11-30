/* Adapted from Affect UI (components/parallel-attempts-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type ReactNode } from "react";
import "./index.css";

// The check icon is Hugeicons Free (MIT, © Hugeicons, hugeicons.com).

/*
 * Parallel Attempts – one task, several models at once. Every attempt races as a row with a live bar,
 * a score when it lands, and a Best tag; the best finished one is used until you pick another.
 */

export type AttemptStatus = "running" | "done" | "failed";
export type Attempt = {
  id: string;
  name: string;
  approach?: string;
  model?: string;
  icon?: ReactNode;
  status: AttemptStatus;
  /** 0 to 1 */
  progress?: number;
  step?: string;
  /** 0–100 once done */
  score?: number;
  note?: string;
  took?: number;
  cost?: number;
};

export type ParallelAttemptsProps = {
  attempts?: Attempt[];
  /** What they all try to do */
  task?: string;
  /** Controlled pick – leave it out and the best finished attempt wins */
  picked?: string | null;
  onPick?: (attempt: Attempt) => void;
  formatCost?: (amount: number) => string;
  title?: string;
  className?: string;
};

const DEFAULT_ATTEMPTS: Attempt[] = [
  { id: "a", name: "Opus 5.5", approach: "Add a retry with backoff", status: "running", progress: 0.41, step: "Writing the retry", cost: 0.13 },
  { id: "b", name: "GPT-6 Sol", approach: "Mock the payment API", status: "running", progress: 0.51, step: "Running tests 2/20", cost: 0.14 },
  { id: "c", name: "Gemini 3.8 Pro", approach: "Wait for the network to settle", status: "running", progress: 0.39, step: "Adding the waits", cost: 0.11 },
];

export function ParallelAttempts({
  attempts = DEFAULT_ATTEMPTS,
  task = "Fix the flaky checkout test",
  picked,
  onPick,
  formatCost = (n) => `$${n.toFixed(2)}`,
  title,
  className,
}: ParallelAttemptsProps) {
  const list = Array.isArray(attempts) ? attempts : [];
  const finished = list.filter((a) => a.status === "done" && Number.isFinite(a.score));
  const best = finished.reduce<Attempt | null>((top, a) => (!top || (a.score ?? 0) > (top.score ?? 0) ? a : top), null);
  const [own, setOwn] = useState<string | null>(null);
  const chosen = picked !== undefined ? picked : (own ?? best?.id ?? null);
  const done = list.filter((a) => a.status !== "running").length;
  const totalCost = list.reduce((n, a) => n + (Number.isFinite(a.cost) ? (a.cost as number) : 0), 0);
  const heading = title ?? `Best of ${list.length}`;

  const use = (attempt: Attempt) => {
    if (picked === undefined) setOwn(attempt.id);
    onPick?.(attempt);
  };

  return (
    <section className={["ui-pac", className].filter(Boolean).join(" ")} aria-label={`${heading} – ${task}`}>
      <div className="ui-pac__bar">
        <div className="ui-pac__heading">
          <span className="ui-pac__mark" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2 4h12M2 8h8M2 12h10" /></svg></span>
          <h3 className="ui-pac__title">{heading}</h3>
          <span className="ui-pac__task">{task}</span>
        </div>
        <p className="ui-pac__sum"><span>{done} of {list.length} done</span><span>{formatCost(totalCost)}</span></p>
      </div>

      <div className="ui-pac__rows" role="radiogroup" aria-label={`${heading} – pick an attempt`}>
        {list.map((attempt, i) => {
          const progress = Math.min(Math.max(Number.isFinite(attempt.progress) ? (attempt.progress as number) * 100 : 0, 0), 100);
          const isBest = best?.id === attempt.id && attempt.status === "done";
          const isChosen = chosen === attempt.id;
          const label = `${attempt.name}. ${attempt.approach ?? ""}. ${attempt.status === "running" ? `${Math.round(progress)}%, ${attempt.step ?? "working"}` : attempt.status === "done" ? `scored ${attempt.score} out of 100${isBest ? ", best" : ""}` : `failed, ${attempt.note ?? ""}`}`;
          return (
            <div
              key={attempt.id}
              className="ui-pac__row"
              data-status={attempt.status}
              data-best={isBest || undefined}
              data-chosen={isChosen || undefined}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="ui-pac__glyph" aria-hidden="true">{attempt.icon ?? attempt.name.slice(0, 1)}</span>
              <span className="ui-pac__info">
                <b>{attempt.name}<i>·</i>{attempt.approach}</b>
                <span className="ui-pac__step">{attempt.status === "running" ? attempt.step : attempt.note ?? (attempt.status === "done" ? "Finished" : "Failed")}</span>
              </span>
              <span className="ui-pac__track" aria-hidden="true">
                <span className="ui-pac__fill" style={{ width: `${progress}%` }} />
              </span>
              <span className="ui-pac__value">
                {attempt.status === "done" ? <><b>{attempt.score}/100</b>{isBest && <em>Best</em>}</> : attempt.status === "failed" ? <b className="ui-pac__failed">Failed</b> : <b>{Math.round(progress)}%</b>}
                {Number.isFinite(attempt.cost) && <span>{formatCost(attempt.cost as number)}</span>}
              </span>
              {attempt.status === "done" && (
                <button type="button" className="ui-pac__use" role="radio" aria-checked={isChosen} aria-label={`Use ${attempt.name}`} onClick={() => use(attempt)}>
                  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2.5 6.2 2.3 2.3 4.7-5" /></svg>
                  Use this one
                </button>
              )}
              <span className="ui-pac__sr">{label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
