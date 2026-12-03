/* Adapted from Affect UI (components/response-stream-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./index.css";

/*
 * Response Stream – one answer through every state: words arriving, stopped and continued from the
 * exact word, failed and retried from there, done with its footer. Steers bend the answer where they
 * landed; queued messages wait their turn. Only whole sentences are announced, never every word.
 */

export type StreamStatus = "streaming" | "stopped" | "failed" | "done";
export type ResponseSteer = { id: string; text: string; kind: "steer" | "queued" };
export type ResponseBend = { at: number; text?: string };
export type ResponseAgent = { id: string; name: string; color?: string };

export type ResponseStreamProps = {
  /** The answer so far – keep appending while it streams. A trailing half word waits until it is whole; ``` fences become code blocks */
  text?: string;
  /** Which state the answer is in – the footer, caret and agent mark follow it */
  status: StreamStatus;
  /** What went wrong, in one sentence – shown when failed */
  error?: string;
  /** Chips above the answer; the first queued one reads Next; more than three fold behind “+ n more” */
  steer?: ResponseSteer[];
  /** Character offsets where a steer bent the answer; a quiet divider there */
  bends?: ResponseBend[];
  /** Who answers – the pixel mark is drawn from the id */
  agent?: ResponseAgent;
  /** Time and tokens in the done footer */
  meta?: { tokens?: number; ms?: number };
  onStop?: () => void;
  onContinue?: () => void;
  onRetry?: () => void;
  /** Called once the stopped answer has faded out */
  onDismiss?: () => void;
  onRemoveSteer?: (id: string) => void;
  onCopy?: (text: string) => void;
  /** Regenerate in the done footer – the button shows only with it */
  onRegenerate?: () => void;
  /** Esc stops a streaming answer, unless focus is in a text field */
  escToStop?: boolean;
  className?: string;
};

/* Delays of the 3×3 pixel mark: a diagonal wave. */
const WAVE = [0, 120, 240, 120, 240, 360, 240, 360, 480];

/** A symmetric 3×3 pattern drawn from the agent id (at least five pixels on). */
const pattern = (id: string): number[] => {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = 0; i < 64; i++) {
    const bits = (h >> (i % 26)) & 63;
    const cells = [0, 1, 2].flatMap((row) => {
      const side = (bits >> (row * 2)) & 1;
      return [side, (bits >> (row * 2 + 1)) & 1, side];
    });
    if (cells.filter(Boolean).length >= 5) return cells;
    h = (h * 1103515245 + 12345) >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
};

function Mark({ id, color, busy }: { id: string; color?: string; busy: boolean }) {
  return (
    <span
      className="ui-rstrc__mark"
      data-busy={busy || undefined}
      style={color ? ({ "--ui-rstrc-mark": color } as CSSProperties) : undefined}
      aria-hidden="true">
      {pattern(id).map((on, i) => (
        <i key={i} data-on={on ? "" : undefined} style={{ animationDelay: `${WAVE[i]}ms` }} />
      ))}
    </span>
  );
}

const Icon = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const P = {
  stop: "M5 9.5c0-2.12 0-3.18.66-3.84C6.32 5 7.38 5 9.5 5h5c2.12 0 3.18 0 3.84.66.66.66.66 1.72.66 3.84v5c0 2.12 0 3.18-.66 3.84-.66.66-1.72.66-3.84.66h-5c-2.12 0-3.18 0-3.84-.66C5 17.68 5 16.62 5 14.5v-5Z",
  play: "M18.89 12.85c-.35 1.34-2.02 2.29-5.36 4.19-3.23 1.83-4.84 2.75-6.14 2.38a3.2 3.2 0 0 1-1.42-.84C5 17.62 5 15.75 5 12s0-5.62.97-6.58a3.2 3.2 0 0 1 1.42-.84c1.3-.37 2.91.55 6.14 2.38 3.34 1.9 5.01 2.85 5.36 4.19.15.55.15 1.15 0 1.7Z",
  retry: "M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5",
  close: "M18 6 6 18M6 6l12 12",
  copy: "M9 15c0-2.83 0-4.24.88-5.12C10.76 9 12.17 9 15 9h1c2.83 0 4.24 0 5.12.88.88.88.88 2.3.88 5.12v1c0 2.83 0 4.24-.88 5.12-.88.88-2.3.88-5.12.88h-1c-2.83 0-4.24 0-5.12-.88C9 20.24 9 18.83 9 16v-1ZM17 9c0-2.96-.04-4.49-.9-5.53a3.5 3.5 0 0 0-.47-.47C14.52 2 12.85 2 9.5 2c-3.29 0-5 .03-6.03.97a3.5 3.5 0 0 0-.47.47C2 4.52 2 6.17 2 9.5c0 3.35 0 5.02.91 6.13.14.17.3.33.47.47.98.81 2.62.89 5.62.9",
  check: "M5 14.5s1.5 0 3.5 3.5c0 0 5.56-9.17 10.5-11",
  steer: "M4 20v-5a6 6 0 0 1 6-6h10m0 0-4-4m4 4-4 4",
  clock: "M12 8v4l2 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  alert: "M12 8v5m0 3.5v.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
};

/** A trailing half word waits until it is whole (except when done). */
function whole(text: string, status: StreamStatus) {
  if (status === "done" || !text || /\s$/.test(text)) return text;
  const at = text.search(/\S+$/);
  return at <= 0 ? (status === "streaming" ? "" : text) : text.slice(0, at);
}

type Word = { w: string; n: number };
type Block = { kind: "code"; lang: string; code: string; n: number } | { kind: "text"; words: Word[] };

/** Splits text into paragraphs of numbered words and ``` code blocks; numbering continues from `start`. */
function blocksOf(text: string, start: number) {
  const blocks: Block[] = [];
  let n = start;
  for (const part of text.split(/(```[^\n]*\n?[\s\S]*?(?:```|$))/g)) {
    if (!part) continue;
    const fence = /^```([^\n]*)\n?([\s\S]*?)(```)?$/.exec(part);
    if (fence && part.startsWith("```")) {
      blocks.push({ kind: "code", lang: fence[1].trim(), code: fence[2].replace(/\n$/, ""), n: n++ });
      continue;
    }
    const words = (part.replace(/^\n+/, "").replace(/\n+(?=[ \t]*$)/, "").match(/\s*\S+\s*/g) ?? []).map((w) => ({ w, n: n++ }));
    if (words.length) blocks.push({ kind: "text", words });
  }
  return { blocks, next: n };
}

/** How many of the newest words come in with the blur. */
const FRESH = 48;
const duration = (ms: number) => {
  // Round once, then split, so 119.6 s reads "2m 0s" and never "1m 60s".
  const tenths = Math.round(ms / 100) / 10;
  if (tenths < 10) return `${tenths.toFixed(1)}s`;
  const total = Math.round(ms / 1000);
  return total < 60 ? `${total}s` : `${Math.floor(total / 60)}m ${total % 60}s`;
};
const tokens = (count: number) =>
  `${new Intl.NumberFormat("en-US", { notation: count >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(count)} tokens`;

export function ResponseStream({
  text = "",
  status,
  error,
  steer = [],
  bends = [],
  agent = { id: "assistant", name: "Assistant" },
  meta,
  onStop,
  onContinue,
  onRetry,
  onDismiss,
  onRemoveSteer,
  onCopy,
  onRegenerate,
  escToStop = true,
  className,
}: ResponseStreamProps) {
  const shown = whole(String(text ?? ""), status);
  const streaming = status === "streaming";

  const cuts = bends
    .filter((b) => Number.isFinite(b.at) && b.at > 0 && b.at < shown.length)
    .map((b) => {
      let at = Math.round(b.at);
      while (at < shown.length && !/\s/.test(shown[at - 1])) at++;
      return { ...b, at };
    })
    .filter((b, i, all) => b.at < shown.length && all.findIndex((o) => o.at === b.at) === i)
    .sort((a, b) => a.at - b.at);
  const segments: { text: string; bend?: ResponseBend }[] = [];
  let from = 0;
  for (const cut of cuts) {
    segments.push({ text: shown.slice(from, cut.at), bend: segments.length ? cuts[segments.length - 1] : undefined });
    from = cut.at;
  }
  segments.push({ text: shown.slice(from), bend: cuts.length ? cuts[cuts.length - 1] : undefined });
  let count = 0;
  const parts = segments.map((segment) => {
    const parsed = blocksOf(segment.text, count);
    count = parsed.next;
    return { ...segment, blocks: parsed.blocks };
  });
  const total = count;

  const stopRef = useRef(onStop);
  useEffect(() => {
    stopRef.current = onStop;
  });
  useEffect(() => {
    if (!streaming || !escToStop) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      stopRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [streaming, escToStop]);

  // Announce new text politely, in whole sentences only.
  const [announced, setAnnounced] = useState("");
  const said = useRef(0);
  useEffect(() => {
    if (shown.length < said.current) said.current = 0;
    const rest = shown.slice(said.current);
    const ends = status === "streaming" ? [...rest.matchAll(/[.!?…:](?=\s)/g)] : [];
    const end = status === "streaming" ? (ends.length ? (ends[ends.length - 1].index ?? -1) : -1) : rest.length - 1;
    if (end < 0) return;
    const sentence = rest.slice(0, end + 1).trim();
    said.current += end + 1;
    if (sentence) setAnnounced(sentence.length > 400 ? `${sentence.slice(0, 400)}…` : sentence);
  }, [shown, status]);

  const statusText =
    status === "stopped" ? "Answer stopped" : status === "failed" ? `Answer failed${error ? ` – ${error}` : ""}` : status === "done" ? "Answer finished" : "Writing an answer";

  const [leaving, setLeaving] = useState(false);
  const dismiss = () => {
    if (leaving) return;
    const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setLeaving(true);
    window.setTimeout(() => onDismiss?.(), reduced ? 0 : 260);
  };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new status cancels the fade, as upstream
    if (status !== "stopped") setLeaving(false);
  }, [status]);

  const [copied, setCopied] = useState(false);
  const copy = async () => {
    // Only report a copy that happened: no clipboard API (plain http) or a denied permission shows nothing.
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(shown);
    } catch {
      return;
    }
    onCopy?.(shown);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const [expanded, setExpanded] = useState(false);
  const chips = expanded ? steer : steer.slice(0, 3);
  const nextId = steer.find((s) => s.kind === "queued")?.id;
  const caret = streaming ? <span className="ui-rstrc__caret" aria-hidden="true" /> : null;
  const lastPart = parts.length - 1;

  const renderBlock = (block: Block, last: boolean): ReactNode => {
    if (block.kind === "code")
      return (
        <pre key={`c${block.n}`} className="ui-rstrc__code" data-new={block.n >= total - FRESH || undefined}>
          {block.lang && <span className="ui-rstrc__lang">{block.lang}</span>}
          <code>{block.code}</code>
          {last && caret}
        </pre>
      );
    const split = block.words.findIndex((w) => w.n >= total - FRESH);
    const settled = split === -1 ? block.words : block.words.slice(0, split);
    const fresh = split === -1 ? [] : block.words.slice(split);
    return (
      <p key={`t${block.words[0].n}`} className="ui-rstrc__p" dir="auto">
        {settled.map((w) => w.w).join("")}
        {fresh.map((w) => (
          <span key={w.n} className="ui-rstrc__w">
            {w.w}
          </span>
        ))}
        {last && caret}
      </p>
    );
  };

  return (
    <article
      className={["ui-rstrc", className].filter(Boolean).join(" ")}
      data-status={status}
      data-leaving={leaving || undefined}
      aria-label={`${agent.name || "Assistant"} answer`}
      aria-busy={streaming || undefined}>
      {steer.length > 0 && (
        <ul className="ui-rstrc__chips" aria-label="Sent while it writes">
          {chips.map((s) => (
            <li key={s.id} className="ui-rstrc__chip" data-kind={s.kind}>
              <span className="ui-rstrc__chip-icon">
                <Icon d={s.kind === "steer" ? P.steer : P.clock} size={14} />
              </span>
              <span className="ui-rstrc__badge" data-tone={s.kind === "steer" ? "blue" : undefined}>
                {s.kind === "steer" ? "Steer" : s.id === nextId ? "Next" : "Queued"}
              </span>
              <span className="ui-rstrc__chip-text" title={s.text} dir="auto">
                {s.text}
              </span>
              {onRemoveSteer && (
                <button type="button" className="ui-rstrc__x" aria-label={`Remove “${s.text.slice(0, 60)}”`} onClick={() => onRemoveSteer(s.id)}>
                  <Icon d={P.close} size={12} />
                </button>
              )}
            </li>
          ))}
          {steer.length > 3 && (
            <li>
              <button type="button" className="ui-rstrc__more" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
                {expanded ? "Show less" : `+ ${steer.length - 3} more`}
              </button>
            </li>
          )}
        </ul>
      )}
      <header className="ui-rstrc__head">
        <Mark id={agent.id || agent.name || "assistant"} color={agent.color} busy={streaming} />
        <span className="ui-rstrc__name" title={agent.name} dir="auto">
          {agent.name || "Assistant"}
        </span>
        <span className="ui-rstrc__state">{status === "streaming" ? "Writing" : ""}</span>
      </header>
      <div className="ui-rstrc__body">
        {total === 0 ? (
          <p className="ui-rstrc__p ui-rstrc__p--empty">
            {streaming ? <span className="ui-rstrc__wait">Thinking</span> : <span className="ui-rstrc__wait">No answer yet</span>}
            {caret}
          </p>
        ) : (
          parts.map((part, i) => (
            <Fragment key={i}>
              {i > 0 && (
                <div className="ui-rstrc__bend" role="separator" aria-label={`Changed course${part.bend?.text ? `: ${part.bend.text}` : ""}`}>
                  <Icon d={P.steer} size={12} />
                  <span title={part.bend?.text}>{part.bend?.text ? `Steered · ${part.bend.text}` : "Steered"}</span>
                </div>
              )}
              {part.blocks.map((block, j) => renderBlock(block, i === lastPart && j === part.blocks.length - 1))}
            </Fragment>
          ))
        )}
        {status === "failed" && (
          <p className="ui-rstrc__fail" dir="auto">
            {error || "Something went wrong"}
          </p>
        )}
        {status === "stopped" && (
          <div className="ui-rstrc__cut" aria-hidden="true">
            <span>Stopped</span>
          </div>
        )}
      </div>
      <footer className="ui-rstrc__foot">
        {status === "streaming" && (
          <button type="button" className="ui-rstrc__btn" onClick={onStop}>
            <Icon d={P.stop} size={14} />
            Stop
            {escToStop && <kbd className="ui-rstrc__kbd">Esc</kbd>}
          </button>
        )}
        {status === "stopped" && (
          <>
            <button type="button" className="ui-rstrc__btn ui-rstrc__btn--primary" onClick={onContinue}>
              <Icon d={P.play} size={14} />
              Continue
            </button>
            <button type="button" className="ui-rstrc__btn" onClick={dismiss}>
              <Icon d={P.close} size={14} />
              Dismiss
            </button>
          </>
        )}
        {status === "failed" && (
          <>
            <span className="ui-rstrc__badge" data-tone="red">
              <Icon d={P.alert} size={12} />
              Failed
            </span>
            <button type="button" className="ui-rstrc__btn ui-rstrc__btn--primary" onClick={onRetry}>
              <Icon d={P.retry} size={14} />
              Retry
            </button>
          </>
        )}
        {status === "done" && (
          <>
            <button
              type="button"
              className="ui-rstrc__icon"
              aria-label={copied ? "Copied" : "Copy answer"}
              title={copied ? "Copied" : "Copy"}
              data-done={copied || undefined}
              onClick={() => void copy()}>
              <Icon d={copied ? P.check : P.copy} />
            </button>
            {onRegenerate && (
              <button type="button" className="ui-rstrc__icon" aria-label="Regenerate answer" title="Regenerate" onClick={onRegenerate}>
                <Icon d={P.retry} />
              </button>
            )}
            {meta && (meta.ms !== undefined || meta.tokens !== undefined) && (
              <span className="ui-rstrc__meta">
                {[
                  meta.ms !== undefined && Number.isFinite(meta.ms) ? duration(Math.max(0, meta.ms)) : null,
                  meta.tokens !== undefined && Number.isFinite(meta.tokens) ? tokens(Math.max(0, meta.tokens)) : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </>
        )}
      </footer>
      <span className="ui-rstrc__sr" aria-live="polite">
        {announced}
      </span>
      <span className="ui-rstrc__sr" role="status">
        {statusText}
      </span>
    </article>
  );
}

export default ResponseStream;
