/* Adapted from Affect UI (components/run-controls-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Run Controls – every control a running agent needs, in one composer: stop it, resume from the word it
 * stopped at, retry, steer it mid-answer or queue what's next, with Chat or Act and a permission level.
 */

export type RunStatus = "idle" | "running" | "stopped" | "error" | "done";
export type RunMode = "chat" | "act";
export type RunPermission = "ask" | "edits" | "full";
export type RunSteer = { at: number; text: string };
export type RunQueued = { id: string; text: string };
export type RunAgent = { id: string; name: string };

export type RunControlsProps = {
  /** Who runs – the pixel mark is drawn from the id */
  agent?: RunAgent;
  /** The message being answered – without it the log shows the empty state */
  prompt?: string;
  /** The answer so far – keep appending while it runs */
  answer?: string;
  status?: RunStatus;
  /** Character offsets in the answer where a steer landed; a chip shows there */
  steers?: RunSteer[];
  /** Messages waiting for the run to finish; the first reads Next */
  queue?: RunQueued[];
  mode?: RunMode;
  defaultMode?: RunMode;
  onModeChange?: (mode: RunMode) => void;
  permission?: RunPermission;
  defaultPermission?: RunPermission;
  onPermissionChange?: (permission: RunPermission) => void;
  /** Share of the context window in use, 0–1 – the ring shows only with it */
  context?: number;
  /** Seconds the finished run took */
  took?: number;
  onSend?: (text: string) => void;
  onSteer?: (text: string) => void;
  onQueue?: (text: string) => void;
  onUnqueue?: (id: string) => void;
  onStop?: () => void;
  onResume?: () => void;
  onRetry?: () => void;
  onDismiss?: () => void;
  placeholder?: string;
  className?: string;
};

const flag = (on: unknown) => (on ? "" : undefined);

const Svg = ({ children, size = 16 }: { children: ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const SendIcon = () => (
  <Svg>
    <path d="M12 5.5V19" />
    <path d="M18 11C18 11 13.5811 5.00001 12 5C10.4188 4.99999 6 11 6 11" />
  </Svg>
);
const StopIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="6" y="6" width="12" height="12" rx="3" fill="currentColor" />
  </svg>
);
const PlayIcon = () => (
  <Svg size={14}>
    <path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z" />
  </Svg>
);
const RetryIcon = () => (
  <Svg size={14}>
    <path d="M20.0092 2V5.13219C20.0092 5.42605 19.6418 5.55908 19.4537 5.33333C17.6226 3.2875 14.9617 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12" />
  </Svg>
);
const CloseIcon = () => (
  <Svg size={14}>
    <path d="M18 6L6.00081 17.9992M17.9992 18L6 6.00085" />
  </Svg>
);
const SteerIcon = () => (
  <Svg size={14}>
    <path d="M4 3V5.07692C4 7.07786 4 8.07833 4.14533 8.91545C4.94529 13.5235 8.90656 17.1376 13.9574 17.8674C14.8749 18 16.8068 18 19 18" />
    <path d="M17 21C17.6068 20.4102 20 18.8403 20 18C20 17.1597 17.6068 15.5898 17 15" />
  </Svg>
);
const QueueIcon = () => (
  <Svg size={14}>
    <path d="M18 18H6C5.05719 18 4.58579 18 4.29289 17.7071C4 17.4142 4 16.9428 4 16C4 15.0572 4 14.5858 4.29289 14.2929C4.58579 14 5.05719 14 6 14H18C18.9428 14 19.4142 14 19.7071 14.2929C20 14.5858 20 15.0572 20 16C20 16.9428 20 17.4142 19.7071 17.7071C19.4142 18 18.9428 18 18 18Z" />
    <path d="M4 10H20" />
    <path d="M4 6H20" />
  </Svg>
);
const ChevronIcon = () => (
  <Svg size={12}>
    <path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" />
  </Svg>
);
const CheckIcon = () => (
  <Svg size={14}>
    <path d="M5 14L8.5 17.5L19 6.5" />
  </Svg>
);

const PERMISSIONS: { id: RunPermission; label: string; hint: string; icon: () => ReactNode }[] = [
  {
    id: "ask",
    label: "Ask first",
    hint: "Asks before every change",
    icon: () => (
      <Svg>
        <path d="M18.7088 3.49534C16.8165 2.55382 14.5009 2 12 2C9.4991 2 7.1835 2.55382 5.29116 3.49534C4.36318 3.95706 3.89919 4.18792 3.4496 4.91378C3 5.63965 3 6.34248 3 7.74814V11.2371C3 16.9205 7.54236 20.0804 10.173 21.4338C10.9067 21.8113 11.2735 22 12 22C12.7265 22 13.0933 21.8113 13.8269 21.4338C16.4576 20.0804 21 16.9205 21 11.2371L21 7.74814C21 6.34249 21 5.63966 20.5504 4.91378C20.1008 4.18791 19.6368 3.95706 18.7088 3.49534Z" />
      </Svg>
    ),
  },
  {
    id: "edits",
    label: "Auto-edit",
    hint: "Edits files, asks for the rest",
    icon: () => (
      <Svg>
        <path d="M16.4249 4.60509L17.4149 3.6151C18.2351 2.79497 19.5648 2.79497 20.3849 3.6151C21.205 4.43524 21.205 5.76493 20.3849 6.58507L19.3949 7.57506M16.4249 4.60509L9.76558 11.2644C9.25807 11.772 8.89804 12.4078 8.72397 13.1041L8 16L10.8959 15.276C11.5922 15.102 12.228 14.7419 12.7356 14.2344L19.3949 7.57506M16.4249 4.60509L19.3949 7.57506" />
        <path d="M18.9999 13.5C18.9999 16.7875 18.9999 18.4312 18.092 19.5376C17.9258 19.7401 17.7401 19.9258 17.5375 20.092C16.4312 21 14.7874 21 11.4999 21H11C7.22876 21 5.34316 21 4.17159 19.8284C3.00003 18.6569 3 16.7712 3 13V12.5C3 9.21252 3 7.56879 3.90794 6.46244C4.07417 6.2599 4.2599 6.07417 4.46244 5.90794C5.56879 5 7.21252 5 10.5 5" />
      </Svg>
    ),
  },
  {
    id: "full",
    label: "Full access",
    hint: "Runs commands without asking",
    icon: () => (
      <Svg>
        <path d="M5.22576 11.3294L12.224 2.34651C12.7713 1.64397 13.7972 2.08124 13.7972 3.01707V9.96994C13.7972 10.5305 14.1995 10.985 14.6958 10.985H18.0996C18.8729 10.985 19.2851 12.0149 18.7742 12.6706L11.776 21.6535C11.2287 22.356 10.2028 21.9188 10.2028 20.9829V14.0301C10.2028 13.4695 9.80048 13.015 9.3042 13.015H5.90035C5.12711 13.015 4.71494 11.9851 5.22576 11.3294Z" />
      </Svg>
    ),
  },
];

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

function Mark({ id, busy }: { id: string; busy?: boolean }) {
  return (
    <span className="ui-rclc__mark" data-busy={flag(busy)} aria-hidden="true">
      {pattern(id).map((on, i) => (
        <i key={i} data-on={flag(on)} style={{ animationDelay: `${WAVE[i]}ms` }} />
      ))}
    </span>
  );
}

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "word" }) : null;
const countWords = (text: string) => {
  if (!text.trim()) return 0;
  if (!segmenter) return text.trim().split(/\s+/).length;
  let n = 0;
  for (const part of segmenter.segment(text)) if (part.isWordLike) n++;
  return n;
};
/** Seconds as m:ss or h:mm:ss – rounded once, then split. */
const clock = (seconds: number) => {
  const total = Math.max(0, Math.round(seconds));
  const pad = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(total % 60)}` : `${m}:${pad(total % 60)}`;
};

export function RunControls({
  agent = { id: "agent", name: "Agent" },
  prompt,
  answer = "",
  status = "idle",
  steers = [],
  queue = [],
  mode: modeProp,
  defaultMode = "act",
  onModeChange,
  permission: permissionProp,
  defaultPermission = "ask",
  onPermissionChange,
  context,
  took,
  onSend,
  onSteer,
  onQueue,
  onUnqueue,
  onStop,
  onResume,
  onRetry,
  onDismiss,
  placeholder,
  className,
}: RunControlsProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [ownMode, setOwnMode] = useState<RunMode>(defaultMode);
  const mode = modeProp ?? ownMode;
  const setMode = (next: RunMode) => {
    setOwnMode(next);
    onModeChange?.(next);
  };
  const [ownPermission, setOwnPermission] = useState<RunPermission>(defaultPermission);
  const permission = permissionProp ?? ownPermission;
  const setPermission = (next: RunPermission) => {
    setOwnPermission(next);
    onPermissionChange?.(next);
  };
  const running = status === "running";
  const halted = status === "stopped" || status === "error";

  const [draft, setDraft] = useState("");
  const hasDraft = draft.trim().length > 0;
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const clear = () => {
    setDraft("");
    fieldRef.current?.focus();
  };
  const send = () => {
    if (!hasDraft) return;
    onSend?.(draft.trim());
    clear();
  };
  // Without a handler there is nowhere for the text to go, so keep the draft instead of wiping it.
  const steer = () => {
    if (!hasDraft || !onSteer) return;
    onSteer(draft.trim());
    clear();
  };
  const enqueue = () => {
    if (!hasDraft || !onQueue) return;
    onQueue(draft.trim());
    clear();
  };
  const onFieldKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (running) (e.altKey ? enqueue : steer)();
    else send();
  };

  const [menuOpen, setMenuOpen] = useState(false);
  // A Chat run can't change anything, so the permission menu has nothing to offer.
  const menuShown = menuOpen && mode !== "chat";
  const onRootKey = (e: KeyboardEvent<HTMLElement>) => {
    // Esc that cancels an IME composition belongs to the field, not to the run.
    if (e.key === "Escape" && running && !menuShown && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      onStop?.();
    }
  };

  // Keep the log pinned to the newest line unless the reader scrolled up.
  const logRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  // A new prompt pins the log again (before the scroll below runs).
  useLayoutEffect(() => {
    pinned.current = true;
  }, [prompt]);
  useLayoutEffect(() => {
    const log = logRef.current;
    if (log && pinned.current) log.scrollTop = log.scrollHeight;
  }, [answer, steers.length, status, prompt]);
  const onLogScroll = () => {
    const log = logRef.current;
    if (log) pinned.current = log.scrollHeight - log.scrollTop - log.clientHeight < 24;
  };

  const menuRef = useRef<HTMLDivElement>(null);
  const permRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuShown) return;
    [...(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? [])].find((el) => el.getAttribute("aria-checked") === "true")?.focus();
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !permRef.current?.contains(target)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [menuShown]);
  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      items[(at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      items[e.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      e.stopPropagation();
      setMenuOpen(false);
      if (e.key === "Escape") permRef.current?.focus();
    }
  };
  const choose = (next: RunPermission) => {
    setPermission(next);
    setMenuOpen(false);
    permRef.current?.focus();
  };
  const current = PERMISSIONS.find((p) => p.id === permission) ?? PERMISSIONS[0];

  const onModeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const next: RunMode = mode === "chat" ? "act" : "chat";
    setMode(next);
    e.currentTarget.querySelector<HTMLElement>(`[data-mode="${next}"]`)?.focus();
  };

  // Steer chips sit in the answer at the character where they landed.
  const marks = steers
    .filter((s) => Number.isFinite(s.at) && s.at <= answer.length)
    .map((s) => ({ ...s, at: Math.max(0, s.at) }))
    .sort((a, b) => a.at - b.at);
  const pieces: ReactNode[] = [];
  let from = 0;
  marks.forEach((s, i) => {
    pieces.push(<span key={`t${i}`}>{answer.slice(from, s.at)}</span>);
    pieces.push(
      <span key={`s${i}`} className="ui-rclc__steer" title={`You steered: ${s.text}`}>
        <SteerIcon />
        <span>{s.text}</span>
      </span>,
    );
    from = s.at;
  });
  pieces.push(<span key="end">{answer.slice(from)}</span>);

  const stateText =
    status === "running"
      ? answer
        ? marks.length
          ? "Writing · steered"
          : "Writing"
        : "Thinking"
      : status === "stopped"
        ? "Stopped"
        : status === "error"
          ? "Connection lost"
          : status === "done"
            ? "Done"
            : "";
  const words = countWords(answer);
  // A missing or non-numeric share hides the ring instead of drawing NaN.
  const share = context === undefined || !Number.isFinite(context) ? null : Math.min(1, Math.max(0, context));
  const ring = 2 * Math.PI * 6;

  return (
    <section className={["ui-rclc", className].filter(Boolean).join(" ")} data-status={status} onKeyDown={onRootKey} aria-label={`${agent.name} run`}>
      <div ref={logRef} className="ui-rclc__log" onScroll={onLogScroll} tabIndex={0} role="region" aria-label="Conversation">
        {prompt ? (
          <div key={prompt} className="ui-rclc__turn">
            <p className="ui-rclc__you">{prompt}</p>
            <div className="ui-rclc__agent">
              <Mark id={agent.id} busy={running} />
              <span className="ui-rclc__name" title={agent.name}>
                {agent.name}
              </span>
              <span className="ui-rclc__state" data-tone={status === "error" ? "alert" : undefined}>
                {stateText}
              </span>
            </div>
            <div className="ui-rclc__answer" data-empty={flag(!answer)}>
              {answer ? (
                pieces
              ) : running ? (
                <span className="ui-rclc__dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              ) : null}
              {running && answer && <span className="ui-rclc__caret" aria-hidden="true" />}
              {halted && answer && <span className="ui-rclc__cut" data-tone={status === "error" ? "alert" : undefined} aria-hidden="true" />}
            </div>
            <div className="ui-rclc__after">
              {running ? (
                <span className="ui-rclc__note" data-keys="">
                  <kbd>Esc</kbd> to stop
                </span>
              ) : halted ? (
                <>
                  <span className="ui-rclc__note">
                    {words === 0 ? "Stopped before it answered" : status === "error" ? "Stopped mid-answer" : `Stopped at ${words} ${words === 1 ? "word" : "words"}`}
                  </span>
                  <span className="ui-rclc__acts">
                    <button type="button" className="ui-rclc__act" data-main="" onClick={onResume}>
                      <PlayIcon />
                      Resume
                    </button>
                    <button type="button" className="ui-rclc__act" onClick={onRetry}>
                      <RetryIcon />
                      Retry
                    </button>
                    <button type="button" className="ui-rclc__act" onClick={onDismiss}>
                      <CloseIcon />
                      Dismiss
                    </button>
                  </span>
                </>
              ) : status === "done" ? (
                <>
                  <span className="ui-rclc__note">{took === undefined || !Number.isFinite(took) ? "Done" : `Done in ${clock(took)}`}</span>
                  <span className="ui-rclc__acts">
                    <button type="button" className="ui-rclc__act" onClick={onRetry}>
                      <RetryIcon />
                      Retry
                    </button>
                  </span>
                </>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="ui-rclc__empty">
            <Mark id={agent.id} />
            <p>Ask {agent.name} anything – steer it or stop it while it works.</p>
          </div>
        )}
      </div>
      <div className="ui-rclc__composer">
        {queue.length > 0 && (
          <ul className="ui-rclc__queue" data-more={flag(queue.length > 4)} aria-label="Queued messages">
            {queue.map((q, i) => (
              <li key={q.id} className="ui-rclc__queued">
                <QueueIcon />
                <span className="ui-rclc__queued-text" title={q.text}>
                  {q.text}
                </span>
                <span className="ui-rclc__queued-n">{i === 0 ? "Next" : `#${i + 1}`}</span>
                <button type="button" className="ui-rclc__icon" aria-label={`Remove “${q.text}” from the queue`} onClick={() => onUnqueue?.(q.id)}>
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="ui-rclc__write" onClick={() => fieldRef.current?.focus()}>
          <textarea
            ref={fieldRef}
            className="ui-rclc__field"
            rows={2}
            value={draft}
            placeholder={placeholder ?? (running ? "Steer the agent, or queue what's next…" : "Ask the agent…")}
            aria-label={running ? "Steer or queue a message" : "Message"}
            aria-describedby={`${id}-keys`}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onFieldKey}
          />
          <span id={`${id}-keys`} className="ui-rclc__sr">
            {running ? "Enter steers the agent now, Option Enter queues the message, Escape stops the run" : "Enter sends, Shift Enter adds a line"}
          </span>
          <div className="ui-rclc__tools">
            <div className="ui-rclc__left">
              <div className="ui-rclc__mode" role="radiogroup" aria-label="Mode" onKeyDown={onModeKey}>
                {(["chat", "act"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    data-mode={m}
                    aria-checked={mode === m}
                    tabIndex={mode === m ? 0 : -1}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMode(m);
                    }}>
                    {m === "chat" ? "Chat" : "Act"}
                  </button>
                ))}
              </div>
              <div className="ui-rclc__perm-wrap">
                <button
                  ref={permRef}
                  type="button"
                  className="ui-rclc__perm"
                  data-tone={permission === "full" ? "alert" : undefined}
                  aria-label={`Permissions: ${current.label}`}
                  aria-haspopup="menu"
                  aria-expanded={menuShown}
                  aria-controls={menuShown ? `${id}-menu` : undefined}
                  disabled={mode === "chat"}
                  title={mode === "chat" ? "Chat only answers – it never changes anything" : current.hint}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen((open) => !open);
                  }}>
                  <current.icon />
                  <span className="ui-rclc__perm-label">{current.label}</span>
                  <ChevronIcon />
                </button>
                {menuShown && (
                  <div
                    ref={menuRef}
                    id={`${id}-menu`}
                    className="ui-rclc__menu"
                    role="menu"
                    aria-label="What the agent may do"
                    onKeyDown={onMenuKey}
                    onClick={(e) => e.stopPropagation()}>
                    {PERMISSIONS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={p.id === permission}
                        tabIndex={-1}
                        className="ui-rclc__item"
                        data-tone={p.id === "full" ? "alert" : undefined}
                        onClick={() => choose(p.id)}>
                        <span className="ui-rclc__item-icon">
                          <p.icon />
                        </span>
                        <span className="ui-rclc__item-text">
                          <span>{p.label}</span>
                          <span>{p.hint}</span>
                        </span>
                        <span className="ui-rclc__item-check">{p.id === permission && <CheckIcon />}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="ui-rclc__right">
              {share !== null && (
                <span className="ui-rclc__ctx" data-high={flag(share >= 0.8)} title={`${Math.round(share * 100)}% of the context window in use`}>
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <circle cx="8" cy="8" r={6} className="ui-rclc__ctx-track" />
                    <circle cx="8" cy="8" r={6} className="ui-rclc__ctx-fill" strokeDasharray={`${ring * share} ${ring}`} transform="rotate(-90 8 8)" />
                  </svg>
                  <span>{Math.round(share * 100)}%</span>
                  <span className="ui-rclc__sr"> of the context in use</span>
                </span>
              )}
              {running && hasDraft && (onSteer || onQueue) ? (
                <>
                  {onQueue && <button
                    type="button"
                    className="ui-rclc__btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      enqueue();
                    }}
                    title="Queue for when the run is done (⌥ Enter)">
                    <QueueIcon />
                    Queue
                  </button>}
                  {onSteer && <button
                    type="button"
                    className="ui-rclc__btn"
                    data-solid=""
                    onClick={(e) => {
                      e.stopPropagation();
                      steer();
                    }}
                    title="Steer the agent now (Enter)">
                    <SteerIcon />
                    Steer
                  </button>}
                </>
              ) : running ? (
                <button
                  type="button"
                  className="ui-rclc__round"
                  data-stop=""
                  aria-label="Stop the run (Esc)"
                  title="Stop (Esc)"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStop?.();
                  }}>
                  <StopIcon />
                </button>
              ) : (
                <button
                  type="button"
                  className="ui-rclc__round"
                  aria-label="Send (Enter)"
                  title="Send (Enter)"
                  disabled={!hasDraft}
                  onClick={(e) => {
                    e.stopPropagation();
                    send();
                  }}>
                  <SendIcon />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <p className="ui-rclc__sr" role="status" aria-live="polite">
        {stateText && `${agent.name}: ${stateText}`}
        {queue.length ? `, ${queue.length} queued` : ""}
      </p>
    </section>
  );
}

export default RunControls;
