/* Adapted from Affect UI (components/run-controls-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useState, type CSSProperties, type KeyboardEvent } from "react";
import "./index.css";

/*
 * Run Controls – every control a running agent needs, in one composer: stop, resume from the word it
 * stopped at, retry, steer mid-answer or queue what comes next, with Chat or Act and a permission menu.
 * The transcript is focusable and scrolls on its own; status changes are announced, streamed words are not.
 */

export type RunStatus = "idle" | "running" | "stopped" | "error" | "done";
export type RunMode = "chat" | "act";
export type Permission = "ask" | "edits" | "full";
export type RunSteer = { at: number; text: string };
export type QueuedMessage = { id: string; text: string };

export type RunControlsProps = {
  /** The agent – its id gives it its own pixel mark */
  agent?: { id: string; name: string };
  /** What was asked; without it the run area shows a quiet start */
  prompt?: string;
  /** The answer so far – it streams in as you update it */
  answer?: string;
  /** Running shows the caret and Stop; stopped and error show Resume, Retry and Dismiss */
  status?: RunStatus;
  /** Notes sent while it ran, drawn into the answer at the character they landed on */
  steers?: RunSteer[];
  /** Messages waiting for the run to finish */
  queue?: QueuedMessage[];
  /** Share of the context window in use, 0–1 */
  context?: number;
  /** Seconds the run took */
  took?: number;
  /** Chat only answers; Act may change things */
  mode?: RunMode;
  defaultMode?: RunMode;
  onModeChange?: (mode: RunMode) => void;
  /** What the agent may do without asking */
  permission?: Permission;
  defaultPermission?: Permission;
  onPermissionChange?: (permission: Permission) => void;
  onSend?: (text: string) => void;
  /** Enter while it runs */
  onSteer?: (text: string) => void;
  /** Option Enter while it runs */
  onQueue?: (text: string) => void;
  onUnqueue?: (id: string) => void;
  onStop?: () => void;
  onResume?: () => void;
  onRetry?: () => void;
  onDismiss?: () => void;
  placeholder?: string;
  className?: string;
};

const WAVE = [0, 120, 240, 120, 240, 360, 240, 360, 480];

/** Count whole words the way a reader would, including punctuation inside them. */
function countWords(value: string) {
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const parts = new Intl.Segmenter(undefined, { granularity: "word" }).segment(value);
    let words = 0;
    for (const part of parts) if (part.isWordLike) words++;
    return words;
  }
  return value.trim().split(/\s+/).filter(Boolean).length;
}
const PERMISSIONS: { id: Permission; label: string }[] = [
  { id: "ask", label: "Ask first" },
  { id: "edits", label: "Edits only" },
  { id: "full", label: "Full access" },
];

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

export function RunControls({
  agent = { id: "travel", name: "Trip planner" },
  prompt = "Plan four days in Lisbon in March – good food, one day trip, nothing too touristy.",
  answer = "March in Lisbon is mild but changeable – around 17 °C by day, cooler and windy by the river at night.",
  status = "running",
  steers = [],
  queue = [],
  context = 0.34,
  took,
  mode,
  defaultMode = "act",
  onModeChange,
  permission,
  defaultPermission = "ask",
  onPermissionChange,
  onSend,
  onSteer,
  onQueue,
  onUnqueue,
  onStop,
  onResume,
  onRetry,
  onDismiss,
  placeholder = "Ask the agent…",
  className,
}: RunControlsProps) {
  const [draft, setDraft] = useState("");
  const [ownMode, setOwnMode] = useState<RunMode>(defaultMode);
  const [ownPermission, setOwnPermission] = useState<Permission>(defaultPermission);
  const [menu, setMenu] = useState(false);
  const activeMode = mode ?? ownMode;
  const activePermission = permission ?? ownPermission;
  const running = status === "running";
  const share = Math.min(Math.max(Number.isFinite(context) ? context : 0, 0), 1);
  const percent = Math.round(share * 100);

  const chooseMode = (next: RunMode) => {
    if (mode === undefined) setOwnMode(next);
    onModeChange?.(next);
  };
  const choosePermission = (next: Permission) => {
    if (permission === undefined) setOwnPermission(next);
    onPermissionChange?.(next);
    setMenu(false);
  };
  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    if (running) onSteer?.(text);
    else onSend?.(text);
    setDraft("");
  };
  // Esc always stops a run – the permission menu closes on the way out.
  useEffect(() => {
    if (!running) return;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenu(false);
      onStop?.();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [running, onStop]);

  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      const text = draft.trim();
      if (!text) return;
      if (event.altKey) onQueue?.(text);
      else if (running) onSteer?.(text);
      else onSend?.(text);
      setDraft("");
    }
  };

  const statusText = running ? "Writing" : status === "stopped" ? "Stopped" : status === "error" ? "Failed" : status === "done" ? (Number.isFinite(took) ? `Done in ${formatSeconds(took as number)}` : "Done") : "Ready";
  const notice = running
    ? "Writing"
    : status === "stopped"
      ? `Stopped at ${countWords(answer)} words`
      : status === "error"
        ? "Failed"
        : status === "done"
          ? "Done"
          : "";

  // Draw the steers into the answer at their character offsets.
  const marks = (Array.isArray(steers) ? steers : [])
    .filter((s) => s && Number.isFinite(s.at) && s.at >= 0 && s.at <= answer.length)
    .sort((a, b) => a.at - b.at);
  const pieces: { text: string; steer?: RunSteer }[] = [];
  let cursor = 0;
  marks.forEach((s) => {
    pieces.push({ text: answer.slice(cursor, s.at) });
    pieces.push({ text: "", steer: s });
    cursor = s.at;
  });
  pieces.push({ text: answer.slice(cursor) });

  return (
    <section className={["ui-rclc", className].filter(Boolean).join(" ")} data-status={status} aria-label={`${agent?.name ?? "Agent"} controls`}>
      {prompt && <div className="ui-rclc__turn ui-rclc__turn--you">{prompt}</div>}

      <div className="ui-rclc__log" role="group" tabIndex={0} aria-label={`Conversation with ${agent?.name ?? "the agent"}`}>
        <div className="ui-rclc__agent-line">
          <span className="ui-rclc__mark" aria-hidden="true" data-working={running || undefined}>
            {pattern(agent?.id ?? "agent").map((on, i) => <i key={i} data-on={on ? "" : undefined} style={{ "--ui-rclc-delay": `${WAVE[i]}ms` } as CSSProperties} />)}
          </span>
          <b>{agent?.name}</b>
          <span className="ui-rclc__status">{statusText}</span>
        </div>

        <div className="ui-rclc__answer" aria-busy={running || undefined}>
          {pieces.map((piece, i) => piece.steer ? (
            <span key={`steer-${i}`} className="ui-rclc__bend" role="separator" aria-label={`Steered: ${piece.steer.text}`}>
              <span>↷ Steered · {piece.steer.text}</span>
            </span>
          ) : (
            <span key={`text-${i}`}>{piece.text}</span>
          ))}
          {running && <span className="ui-rclc__caret" aria-hidden="true" />}
          {!answer && status === "idle" && <span className="ui-rclc__start">Start a run to see the answer here.</span>}
        </div>

        {queue.length > 0 && (
          <div className="ui-rclc__queue" aria-label="Queued messages">
            {queue.slice(0, 3).map((item, i) => (
              <span className="ui-rclc__queued" key={item.id}>
                <i>{i === 0 ? "Next" : `+${i + 1}`}</i>{item.text}
                {onUnqueue && <button type="button" aria-label={`Remove queued message ${item.text}`} onClick={() => onUnqueue(item.id)}>×</button>}
              </span>
            ))}
            {queue.length > 3 && <span className="ui-rclc__more">+{queue.length - 3} more</span>}
          </div>
        )}

        <div className="ui-rclc__actions">
          {running && <button type="button" className="ui-rclc__action" onClick={onStop}>Stop <kbd>Esc</kbd></button>}
          {(status === "stopped" || status === "error") && (
            <>
              <button type="button" className="ui-rclc__action" onClick={onResume}>Resume</button>
              <button type="button" className="ui-rclc__action" onClick={onRetry}>Retry</button>
              <button type="button" className="ui-rclc__action" onClick={onDismiss}>Dismiss</button>
            </>
          )}
          {status === "done" && <button type="button" className="ui-rclc__action" onClick={onRetry}>Retry</button>}
        </div>
      </div>

      <div className="ui-rclc__composer">
        <textarea
          className="ui-rclc__input"
          value={draft}
          rows={2}
          placeholder={placeholder}
          aria-label={running ? `Steer ${agent?.name ?? "the agent"}` : `Message ${agent?.name ?? "the agent"}`}
          aria-describedby="ui-rclc-keys"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={keys}
        />
        <div className="ui-rclc__tools">
          <div className="ui-rclc__modes" role="radiogroup" aria-label="Mode" onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              chooseMode(activeMode === "chat" ? "act" : "chat");
            }
          }}>
            {(["chat", "act"] as RunMode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={activeMode === m} className="ui-rclc__mode" data-on={activeMode === m || undefined} onClick={() => chooseMode(m)}>
                {m === "chat" ? "Chat" : "Act"}
              </button>
            ))}
          </div>
          <div className="ui-rclc__permission-wrap">
            <button type="button" className="ui-rclc__permission" aria-haspopup="menu" aria-expanded={menu} aria-label={`Permissions: ${PERMISSIONS.find((p) => p.id === activePermission)?.label}`} onClick={() => setMenu(!menu)}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M8 1.8 13 4v4c0 3-2 5.2-5 6.2C5 13.2 3 11 3 8V4z" /></svg>
              {PERMISSIONS.find((p) => p.id === activePermission)?.label}
              <span aria-hidden="true">▾</span>
            </button>
            {menu && (
              <div className="ui-rclc__menu" role="menu" aria-label="Permissions" onKeyDown={(e) => {
                if (e.key === "Escape") { e.preventDefault(); setMenu(false); }
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault();
                  const i = PERMISSIONS.findIndex((p) => p.id === activePermission);
                  const next = (i + (e.key === "ArrowDown" ? 1 : PERMISSIONS.length - 1)) % PERMISSIONS.length;
                  choosePermission(PERMISSIONS[next].id);
                }
              }}>
                {PERMISSIONS.map((p) => (
                  <button key={p.id} type="button" role="menuitemradio" aria-checked={activePermission === p.id} className="ui-rclc__menu-item" onClick={() => choosePermission(p.id)}>{p.label}</button>
                ))}
              </div>
            )}
          </div>
          <span className="ui-rclc__context" style={{ "--ui-rclc-pct": `${percent}%` } as CSSProperties} title={`${percent}% of the context in use`} aria-label={`${percent}% of the context in use`}><span>{percent}%</span></span>
          <button type="button" className="ui-rclc__send" aria-label={running ? "Steer the agent" : "Send message"} disabled={!draft.trim()} onClick={submit}><span aria-hidden="true">↑</span></button>
        </div>
        <p id="ui-rclc-keys" className="ui-rclc__hint">{running ? "Enter steers the agent now, Option Enter queues the message, Escape stops the run" : "Enter sends, Shift Enter makes a new line"}</p>
      </div>
      <p className="ui-rclc__sr" role="status" aria-live="polite">{notice}{queue.length ? `, ${queue.length} queued` : ""}</p>
    </section>
  );
}

function formatSeconds(s: number) {
  const n = Math.max(0, Math.round(s));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}
