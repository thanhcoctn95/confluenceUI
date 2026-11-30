/* Adapted from Affect UI (components/judge-bracket-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Judge Bracket – an LLM judge picks the best of several attempts as a tournament: two answers at a
 * time, the preferred one moves on, and every match opens both answers with the judge's reason.
 */

export type Contender = { id: string; name: string; icon?: ReactNode; meta?: string; output?: string };
export type Verdict = { winner: string; reason?: string; scores?: [number, number] };
export type JudgeBracketProps = {
  contenders?: Contender[];
  verdicts?: Record<string, Verdict>;
  judging?: string;
  judge?: string;
  task?: string;
  onPick?: (winner: Contender) => void;
  title?: string;
  className?: string;
};

const DEFAULT_CONTENDERS: Contender[] = [
  { id: "a", name: "Idempotency key", icon: "✦", meta: "Sonnet · +18 −4 · 3 files · 42/42 tests", output: "Sends one idempotency key per checkout, so Stripe returns the first charge on a retry instead of making a second.\n\nstripe.paymentIntents.create(params, { idempotencyKey: checkout.id })" },
  { id: "b", name: "Retry guard", icon: "◎", meta: "GPT-5 · +9 −1 · 1 file · 41/42 tests", output: "Skips the retry when the first request is still pending, so a slow response cannot trigger a second charge." },
  { id: "c", name: "Row lock", icon: "▦", meta: "Gemini · +26 −7 · 4 files · 42/42 tests", output: "Locks the checkout row while the payment runs, then records the result before releasing it." },
  { id: "d", name: "No retries", icon: "↻", meta: "Sonnet · +3 −2 · 1 file · 39/42 tests", output: "Removes automatic retries entirely and shows the customer a clear error instead." },
  { id: "e", name: "Webhook dedupe", icon: "↔", meta: "GPT-5 · +14 −3 · 2 files · 40/42 tests", output: "Deduplicates succeeded webhooks by event id before creating another charge." },
  { id: "f", name: "State machine", icon: "◇", meta: "Gemini · +31 −9 · 5 files · 42/42 tests", output: "Moves checkout through explicit states so a retry can only start from the right one." },
  { id: "g", name: "Button debounce", icon: "⌘", meta: "Haiku · +2 −1 · 1 file · 38/42 tests", output: "Disables the pay button while the request is in flight." },
  { id: "h", name: "Refund later", icon: "↩", meta: "Sonnet · +6 −2 · 2 files · 40/42 tests", output: "Detects the duplicate and schedules a refund instead of preventing the charge." },
];
const DEFAULT_VERDICTS: Record<string, Verdict> = {
  "0:0": { winner: "a", scores: [8.1, 7.4], reason: "Warmer, and it names the trial length." },
  "0:1": { winner: "c", scores: [7.9, 6.2], reason: "The row lock holds under concurrent checkouts." },
  "1:0": { winner: "a", scores: [8.4, 7.1], reason: "Fewer files and no extra state to maintain." },
};

const ROUND_LABELS = ["QUARTERFINAL", "SEMIFINAL", "FINAL"];

export function JudgeBracket({
  contenders = DEFAULT_CONTENDERS,
  verdicts = DEFAULT_VERDICTS,
  judging = "0:2",
  judge = "Claude Opus",
  task = "Fix: customers charged twice when a payment is retried",
  onPick,
  title = "Judge",
  className,
}: JudgeBracketProps) {
  const [open, setOpen] = useState<string | null>(judging);
  const rounds: string[][][] = [];
  let current = contenders.map((c) => c.id);
  while (current.length > 1) {
    const next: string[][] = [];
    for (let i = 0; i < current.length; i += 2) next.push([current[i], current[i + 1]].filter(Boolean));
    rounds.push(next);
    current = next.map((pair, i) => verdicts[`${rounds.length - 1}:${i}`]?.winner ?? pair[0]);
  }
  const byId = (id: string) => contenders.find((c) => c.id === id);
  const winnerId = current[0];
  const winner = winnerId ? byId(winnerId) : undefined;
  const judgedCount = Object.keys(verdicts).length;
  const openPair = open?.split(":").map(Number);
  const pair = openPair ? rounds[openPair[0]]?.[openPair[1]] : undefined;
  const verdict = open ? verdicts[open] : undefined;

  // Tab still reaches matches one by one; arrows walk the bracket and Home/End its ends.
  const onMatchKey = (event: ReactKeyboardEvent<HTMLButtonElement>, r: number, i: number) => {
    const key = event.key;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(key)) return;
    event.preventDefault();
    const bracket = event.currentTarget.closest(".ui-jbc__bracket");
    const groups = Array.from(bracket?.querySelectorAll<HTMLElement>(".ui-jbc__round") ?? []).map(
      (round) => Array.from(round.querySelectorAll<HTMLButtonElement>(".ui-jbc__match")),
    );
    const matches = groups[r] ?? [];
    let target: HTMLButtonElement | undefined;
    if (key === "ArrowUp" || key === "ArrowDown") {
      target = matches[Math.min(Math.max(i + (key === "ArrowUp" ? -1 : 1), 0), matches.length - 1)];
    } else if (key === "Home" || key === "End") {
      target = matches[key === "Home" ? 0 : matches.length - 1];
    } else {
      const round = key === "ArrowLeft" ? groups[r - 1] : groups[r + 1];
      const at = key === "ArrowLeft" ? i * 2 : Math.floor(i / 2);
      target = round?.[Math.min(at, (round?.length ?? 1) - 1)];
    }
    target?.focus();
  };

  const announcement = verdict
    ? `${byId(verdict.winner)?.name ?? "A contender"} won the ${ROUND_LABELS[openPair?.[0] ?? 0]?.toLowerCase() ?? "match"}. ${verdict.reason ?? ""}`.trim()
    : winner
      ? `Winner ${winner.name}`
      : judging
        ? `Judging ${ROUND_LABELS[openPair?.[0] ?? 0]?.toLowerCase() ?? "match"} ${(openPair?.[1] ?? 0) + 1}`
        : "";

  return (
    <section className={["ui-jbc", className].filter(Boolean).join(" ")} aria-label={`${title} bracket`}>
      <header className="ui-jbc__head">
        <div className="ui-jbc__heading"><span className="ui-jbc__mark" aria-hidden="true">⚑</span><h3>{title}</h3><span className="ui-jbc__task">{task}</span></div>
        <div><span className="ui-jbc__judging">Judging</span><span className="ui-jbc__count">Quarterfinal · {judgedCount}/{contenders.length - 1}</span></div>
      </header>

      <div className="ui-jbc__bracket">
        <svg className="ui-jbc__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {rounds.slice(0, -1).flatMap((round, r) => round.map((_, i) => {
            const y1 = ((i * 2 + 0.5) / (round.length * 2)) * 100;
            const y2 = ((i + 0.5) / round.length) * 100;
            return <path key={`${r}-${i}`} d={`M ${25 + r * 32} ${y1} H ${32 + r * 32} V ${y2} H ${43 + r * 32}`} fill="none" stroke="var(--ui-jbc-line)" strokeWidth="1" vectorEffect="non-scaling-stroke" />;
          }))}
        </svg>
        {rounds.map((round, r) => (
          <div className="ui-jbc__round" key={r} data-round={r}>
            <p>{ROUND_LABELS[r]}</p>
            <div className="ui-jbc__matches">
              {round.map((ids, i) => {
                const key = `${r}:${i}`;
                const result = verdicts[key];
                const isJudging = judging === key;
                return (
                  <button key={key} type="button" className="ui-jbc__match" data-open={open === key || undefined} data-judging={isJudging || undefined} aria-label={`${ROUND_LABELS[r].toLowerCase()} ${i + 1}. ${ids.map((id) => byId(id)?.name).join(" against ")}${result ? `. ${byId(result.winner)?.name} won` : ". Not judged yet"}`} onClick={() => setOpen((o) => (o === key ? null : key))} onKeyDown={(e) => onMatchKey(e, r, i)}>
                    {ids.map((id, k) => {
                      const contender = byId(id);
                      const isWinner = result?.winner === id;
                      return (
                        <span key={id} className="ui-jbc__side" data-won={isWinner || undefined} data-lost={result && !isWinner || undefined}>
                          <i aria-hidden="true">{contender?.icon ?? "•"}</i>{contender?.name}
                          {result?.scores?.[k] != null && <b>{result.scores[k].toFixed(1)}</b>}
                          {isWinner && <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m2.5 6.2 2.3 2.3 4.7-5" /></svg>}
                        </span>
                      );
                    })}
                    {!result && <em>{isJudging ? "Judging…" : "Not judged yet"}</em>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {pair && (
        <div className="ui-jbc__answers" key={open}>
          <div className="ui-jbc__answers-head"><b>{judge} on {ROUND_LABELS[openPair?.[0] ?? 0]?.toLowerCase()} {(openPair?.[1] ?? 0) + 1}</b>{verdict?.reason && <span>{verdict.reason}</span>}</div>
          <div className="ui-jbc__cards">
            {pair.map((id, i) => {
              const c = byId(id);
              if (!c) return null;
              return (
                <article key={id} className="ui-jbc__answer" data-won={verdict?.winner === id || undefined}>
                  <p><i aria-hidden="true">{c.icon ?? "•"}</i><b>{c.name}</b><em>{c.meta}</em></p>
                  <pre>{c.output}</pre>
                  {verdict?.scores?.[i] != null && <span className="ui-jbc__score">{verdict.scores[i].toFixed(1)} / 10</span>}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {winner && (
        <footer className="ui-jbc__foot">
          <span>Winner <b>{winner.name}</b></span>
          {onPick && <button type="button" onClick={() => onPick(winner)}>Use this answer <span aria-hidden="true">→</span></button>}
        </footer>
      )}
      <p className="ui-jbc__sr" role="status" aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{announcement}</p>
    </section>
  );
}

/** Alias kept for the catalog, which imports this preview by its demo name. */
export const JudgeBracketDemo = JudgeBracket;
export default JudgeBracket;
