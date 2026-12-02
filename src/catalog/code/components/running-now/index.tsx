/* Adapted from Affect UI (components/running-now-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import "./index.css";

/*
 * Running Now – a live pill for a header or sidebar that opens into the background tasks: each row
 * shows its step on a pie ring, Pause or Resume, and Open for the ones waiting for you. Esc and a
 * click or tab outside close it; Esc hands focus back to the trigger.
 */

export type RunningState = "running" | "paused" | "needs-you" | "done";
export type RunningTask = {
  /** Stable id – the crossfade and the live region track rows by it */
  id: string;
  title: string;
  step: string;
  done: number;
  total: number;
  state: RunningState;
};

export type RunningNowLabels = {
  title: string;
  running: string;
  needsYou: string;
  needsYouOne: string;
  needsYouBadge: string;
  paused: string;
  pausedCount: string;
  done: string;
  pause: string;
  resume: string;
  open: string;
  openAll: string;
  empty: string;
  idle: string;
};

export type RunningNowProps = {
  /** In the order they should be listed; rows never swap places */
  tasks?: RunningTask[];
  onPause?: (id: string) => void;
  onResume?: (id: string) => void;
  /** A click on a row, or Open on a task that needs you */
  onOpen?: (id: string) => void;
  /** Shows the "Open Tasks" footer */
  onOpenAll?: () => void;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which edge of the trigger the popover lines up with */
  align?: "start" | "end";
  labels?: Partial<RunningNowLabels>;
  className?: string;
};

const DEFAULT_LABELS: RunningNowLabels = {
  title: "Background tasks",
  running: "running",
  needsYou: "need you",
  needsYouOne: "needs you",
  needsYouBadge: "Needs you",
  paused: "Paused",
  pausedCount: "paused",
  done: "Done",
  pause: "Pause",
  resume: "Resume",
  open: "Open",
  openAll: "Open Tasks",
  empty: "Nothing running right now",
  idle: "No tasks running",
};

const fmt = new Intl.NumberFormat("en-US");
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);
const progress = (task: RunningTask) => {
  if (task.state === "done") return 1;
  const total = Math.max(0, num(task.total));
  return total > 0 ? Math.min(1, Math.max(0, num(task.done) / total)) : 0;
};
const tone = (task: RunningTask, value: number) =>
  task.state === "done"
    ? "var(--ui-rnc-blue)"
    : task.state === "paused"
      ? "var(--ui-rnc-muted)"
      : value <= 0.25
        ? "var(--ui-rnc-orange)"
        : value <= 0.5
          ? "var(--ui-rnc-amber)"
          : "var(--ui-rnc-teal)";

type FocusMemo = { el: HTMLElement; id?: string; index: number };

export function RunningNow({
  tasks,
  onPause,
  onResume,
  onOpen,
  onOpenAll,
  defaultOpen = false,
  open,
  onOpenChange,
  align = "end",
  labels,
  className,
}: RunningNowProps) {
  const words: RunningNowLabels = {
    ...DEFAULT_LABELS,
    ...(labels?.needsYou && !labels.needsYouOne ? { needsYouOne: labels.needsYou } : null),
    ...labels,
  };
  const list = (Array.isArray(tasks) ? tasks : []).filter((t) => !!t && typeof t === "object" && !!t.id);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;
  const setOpen = (next: boolean) => {
    if (open === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const running = list.filter((t) => t.state === "running").length;
  const waiting = list.filter((t) => t.state === "needs-you").length;
  const waitingWord = waiting === 1 ? words.needsYouOne : words.needsYou;
  const paused = list.filter((t) => t.state === "paused").length;

  // A tap or click outside closes the popover (every pointer type).
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  });

  // Keep the popover 16px clear of the viewport edges.
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    if (!isOpen) return;
    const place = () => {
      const pop = panel.current;
      const box = root.current;
      if (!pop || !box) return;
      const rect = box.getBoundingClientRect();
      const width = pop.offsetWidth;
      const rtl = getComputedStyle(box).direction === "rtl";
      const left = (align === "start") === rtl ? rect.right - width : rect.left;
      const viewport = document.documentElement.clientWidth;
      const delta = left < 16 ? 16 - left : left + width > viewport - 16 ? Math.max(16 - left, viewport - 16 - left - width) : 0;
      setShift(Math.round(delta));
    };
    place();
    window.addEventListener("resize", place);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    if (root.current) observer?.observe(root.current);
    return () => {
      window.removeEventListener("resize", place);
      observer?.disconnect();
    };
  }, [isOpen, align]);

  // Polite announcements when a task starts waiting for you or finishes. Derived while rendering by comparing
  // with the states seen last time (state, not a ref, so it stays render-safe).
  const [seen, setSeen] = useState<Map<string, RunningState> | null>(null);
  const [announce, setAnnounce] = useState("");
  const stateKey = list.map((t) => `${t.id}\u0000${t.state}`).join("\u0001");
  const [seenKey, setSeenKey] = useState<string | null>(null);
  if (seenKey !== stateKey) {
    const next = new Map(list.map((t) => [t.id, t.state] as const));
    if (seen) {
      const lines: string[] = [];
      for (const task of list) {
        const before = seen.get(task.id);
        if (before === task.state || before === undefined) continue;
        if (task.state === "needs-you") lines.push(`${task.title} ${words.needsYouBadge.toLowerCase()}`);
        if (task.state === "done") lines.push(`${task.title}: ${words.done.toLowerCase()}`);
      }
      if (lines.length) setAnnounce(lines.join(". "));
    }
    setSeen(next);
    setSeenKey(stateKey);
  }

  const mains = () => [...(listRef.current?.querySelectorAll<HTMLButtonElement>(".ui-rnc__main") ?? [])];
  const focusRow = (last = false) =>
    requestAnimationFrame(() => {
      const rows = mains();
      (rows[last ? rows.length - 1 : 0] ?? panel.current?.querySelector("button") ?? panel.current)?.focus();
    });
  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (!isOpen) setOpen(true);
    focusRow(event.key === "ArrowUp");
  };
  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
      return;
    }
    const rows = mains();
    const row = (event.target as HTMLElement).closest?.(".ui-rnc__row");
    const at = rows.findIndex((r) => r.parentElement === row);
    if (at < 0) return;
    const to =
      event.key === "ArrowDown" ? Math.min(rows.length - 1, at + 1)
      : event.key === "ArrowUp" ? Math.max(0, at - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? rows.length - 1
      : null;
    if (to !== null) {
      event.preventDefault();
      rows[to]?.focus();
    }
  };

  // Remember what has focus inside the popover; if a re-render removes it (a task finished or left the
  // list), move focus to the same row or the nearest one instead of dropping it to the page.
  const lastFocus = useRef<FocusMemo | null>(null);
  const onPanelFocus = (event: FocusEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const row = target.closest<HTMLElement>(".ui-rnc__row");
    lastFocus.current = { el: target, id: row?.dataset.id, index: row ? mains().findIndex((r) => r.parentElement === row) : -1 };
  };
  useLayoutEffect(() => {
    const memo = lastFocus.current;
    if (!isOpen || !memo || memo.el.isConnected) return;
    lastFocus.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && active !== memo.el) return;
    const rows = mains();
    (rows.find((r) => r.parentElement?.dataset.id === memo.id) ?? rows[Math.min(memo.index, rows.length - 1)] ?? panel.current?.querySelector("button") ?? panel.current)?.focus();
  });

  const summary =
    running || waiting
      ? [running ? `${fmt.format(running)} ${words.running}` : "", waiting ? `${fmt.format(waiting)} ${waitingWord}` : ""].filter(Boolean).join(", ")
      : paused
        ? `${fmt.format(paused)} ${words.pausedCount}`
        : words.idle;

  return (
    <div
      ref={root}
      className={["ui-rnc", className].filter(Boolean).join(" ")}
      data-open={isOpen || undefined}
      data-align={align}
      data-both={(running > 0 && waiting > 0) || undefined}
      data-long={fmt.format(running).length + fmt.format(waiting).length > 4 || undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen && event.target === trigger.current) setOpen(false);
      }}
      onBlur={(event) => {
        if (isOpen && event.relatedTarget && !root.current?.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="ui-rnc__trigger"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={id}
        aria-label={`${words.title}: ${summary}`}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          setOpen(!isOpen);
          // Enter / Space (a click with detail 0) opens straight into the first task.
          if (!isOpen && event.detail === 0) focusRow();
        }}
        onKeyDown={onTriggerKeyDown}
      >
        {running || waiting ? (
          <>
            {running > 0 && (
              <span className="ui-rnc__part">
                <span className="ui-rnc__ring" aria-hidden="true" />
                <Swap className="ui-rnc__n" value={fmt.format(running)} />
                <span className="ui-rnc__word">{words.running}</span>
              </span>
            )}
            {running > 0 && waiting > 0 && (
              <span className="ui-rnc__sep" aria-hidden="true">
                ·
              </span>
            )}
            {waiting > 0 && (
              <span className="ui-rnc__part">
                <span className="ui-rnc__dot" aria-hidden="true" />
                <Swap className="ui-rnc__n" value={fmt.format(waiting)} />
                <span className="ui-rnc__word">{waitingWord}</span>
              </span>
            )}
          </>
        ) : paused > 0 ? (
          <span className="ui-rnc__part">
            <span className="ui-rnc__ring" data-idle="" aria-hidden="true" />
            <Swap className="ui-rnc__n" value={fmt.format(paused)} />
            <span className="ui-rnc__word">{words.pausedCount}</span>
          </span>
        ) : (
          <span className="ui-rnc__part">
            <span className="ui-rnc__ring" data-idle="" aria-hidden="true" />
            <span className="ui-rnc__word">{words.idle}</span>
          </span>
        )}
        <ChevronDown />
      </button>

      <div
        ref={panel}
        id={id}
        className="ui-rnc__panel"
        style={shift ? { translate: `${shift}px 0` } : undefined}
        role="dialog"
        aria-label={words.title}
        tabIndex={-1}
        hidden={!isOpen}
        onKeyDown={onPanelKeyDown}
        onFocus={onPanelFocus}
      >
        <div className="ui-rnc__head">
          <span className="ui-rnc__label">{words.title}</span>
          <span className="ui-rnc__count">{fmt.format(list.length)}</span>
        </div>
        <div className="ui-rnc__body">
          {list.length ? (
            <ul ref={listRef} className="ui-rnc__list">
              {list.map((task) => (
                <Row key={task.id} task={task} labels={words} onPause={onPause} onResume={onResume} onOpen={onOpen} />
              ))}
            </ul>
          ) : (
            <p className="ui-rnc__empty">{words.empty}</p>
          )}
        </div>
        {onOpenAll && (
          <div className="ui-rnc__foot">
            <button type="button" className="ui-rnc__all" onClick={onOpenAll}>
              <TasksIcon />
              <span>{words.openAll}</span>
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <span className="ui-rnc__sr" role="status" aria-live="polite">
        {announce}
      </span>
    </div>
  );
}

function Row({
  task,
  labels,
  onPause,
  onResume,
  onOpen,
}: {
  task: RunningTask;
  labels: RunningNowLabels;
  onPause?: (id: string) => void;
  onResume?: (id: string) => void;
  onOpen?: (id: string) => void;
}) {
  const value = progress(task);
  const total = Math.max(0, num(task.total));
  const done = task.state === "done" ? total : Math.min(total, Math.max(0, num(task.done)));
  const step = task.state === "done" ? labels.done : task.state === "paused" ? `${labels.paused} · ${task.step}` : task.step;
  const stateWord =
    task.state === "needs-you" ? labels.needsYouBadge : task.state === "paused" ? labels.paused : task.state === "done" ? labels.done : labels.running;
  return (
    <li className="ui-rnc__row" data-state={task.state} data-id={task.id}>
      <button
        type="button"
        className="ui-rnc__main"
        aria-label={`${task.title} – ${stateWord}. ${task.state === "done" || !task.step ? "" : `${task.step}. `}${fmt.format(done)} of ${fmt.format(total)} steps`}
        onClick={() => onOpen?.(task.id)}
      >
        <Mark value={value} color={tone(task, value)} />
        <span className="ui-rnc__text">
          <span className="ui-rnc__title" dir="auto" title={task.title}>
            {task.title}
          </span>
          <Swap className="ui-rnc__step" value={step} />
        </span>
        {task.state === "needs-you" ? (
          <span className="ui-rnc__badge">{labels.needsYouBadge}</span>
        ) : (
          <span className="ui-rnc__steps">
            {fmt.format(done)}/{fmt.format(total)}
          </span>
        )}
      </button>
      <span className="ui-rnc__act">
        {task.state === "needs-you" ? (
          <button
            type="button"
            className="ui-rnc__btn ui-rnc__btn--text"
            aria-label={`${labels.open} ${task.title} – ${labels.needsYouBadge.toLowerCase()}`}
            onClick={() => onOpen?.(task.id)}
          >
            {labels.open}
          </button>
        ) : task.state === "running" ? (
          <button type="button" className="ui-rnc__btn" aria-label={`${labels.pause} ${task.title}`} title={labels.pause} onClick={() => onPause?.(task.id)}>
            <PauseIcon />
          </button>
        ) : task.state === "paused" ? (
          <button type="button" className="ui-rnc__btn" aria-label={`${labels.resume} ${task.title}`} title={labels.resume} onClick={() => onResume?.(task.id)}>
            <PlayIcon />
          </button>
        ) : (
          <span className="ui-rnc__btn" aria-hidden="true">
            <CheckIcon />
          </span>
        )}
      </span>
    </li>
  );
}

/** Ring with a pie inside: a 2px-radius circle stroked 4px wide fills like a pie as `value` goes 0 → 1. */
function Mark({ value, color }: { value: number; color: string }) {
  const circumference = 2 * Math.PI * 2;
  return (
    <svg className="ui-rnc__mark" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" style={{ color }}>
      <circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle
        className="ui-rnc__pie"
        cx="7"
        cy="7"
        r={2}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        style={{ strokeDasharray: `${circumference * value} ${circumference}` }}
        transform="rotate(-90 7 7)"
      />
    </svg>
  );
}

type Layer = { k: number; v: string; fresh?: boolean; out?: boolean };

/** Text that crossfades when it changes: the old line slides up and out while the new one rises in. */
function Swap({ value, className }: { value: string; className?: string }) {
  const [layers, setLayers] = useState<Layer[]>([{ k: 0, v: value }]);
  const [shown, setShown] = useState(value);
  const [count, setCount] = useState(0);
  // Start the crossfade while rendering (render-safe "previous value" pattern); the effect only drops the
  // outgoing line once its animation is over.
  if (value !== shown) {
    const k = count + 1;
    setShown(value);
    setCount(k);
    setLayers((prev) => [
      { k, v: value, fresh: true },
      ...prev.filter((l) => !l.out).slice(0, 1).map((l) => ({ ...l, out: true, fresh: false })),
    ]);
  }
  useEffect(() => {
    if (!layers.some((l) => l.out)) return;
    const timer = setTimeout(() => setLayers((prev) => prev.filter((l) => !l.out)), 360);
    return () => clearTimeout(timer);
  }, [layers]);
  return (
    <span className={["ui-rnc__swap", className].filter(Boolean).join(" ")}>
      {layers.map((l) => (
        <span key={l.k} data-out={l.out || undefined} data-fresh={l.fresh || undefined} aria-hidden={l.out || undefined} dir="auto" title={l.out ? undefined : l.v}>
          {l.v}
        </span>
      ))}
    </span>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
const PauseIcon = () => (
  <Icon>
    <path d="M4 7C4 5.59 4 4.88 4.44 4.44C4.88 4 5.59 4 7 4C8.41 4 9.12 4 9.56 4.44C10 4.88 10 5.59 10 7V17C10 18.41 10 19.12 9.56 19.56C9.12 20 8.41 20 7 20C5.59 20 4.88 20 4.44 19.56C4 19.12 4 18.41 4 17V7Z" />
    <path d="M14 7C14 5.59 14 4.88 14.44 4.44C14.88 4 15.59 4 17 4C18.41 4 19.12 4 19.56 4.44C20 4.88 20 5.59 20 7V17C20 18.41 20 19.12 19.56 19.56C19.12 20 18.41 20 17 20C15.59 20 14.88 20 14.44 19.56C14 19.12 14 18.41 14 17V7Z" />
  </Icon>
);
const PlayIcon = () => (
  <Icon>
    <path d="M18.89 12.85C18.54 14.19 16.87 15.14 13.53 17.04C10.3 18.87 8.68 19.79 7.38 19.42C6.84 19.27 6.35 18.98 5.96 18.58C5 17.61 5 15.74 5 12C5 8.26 5 6.39 5.96 5.42C6.35 5.02 6.84 4.73 7.38 4.58C8.68 4.21 10.3 5.13 13.53 6.96C16.87 8.86 18.54 9.81 18.89 11.15C19.04 11.71 19.04 12.29 18.89 12.85Z" />
  </Icon>
);
const CheckIcon = () => (
  <Icon>
    <path d="M5 14L8.5 17.5L19 6.5" />
  </Icon>
);
const TasksIcon = () => (
  <Icon>
    <path d="M13.5 2H8.5C7.67 2 7 2.67 7 3.5C7 4.33 7.67 5 8.5 5H13.5C14.33 5 15 4.33 15 3.5C15 2.67 14.33 2 13.5 2Z" />
    <path d="M7 15H10.43M7 11H15" />
    <path d="M19 13.5V9.48C19 6.65 19 5.24 18.12 4.36C17.48 3.72 16.55 3.55 15 3.5M12 22L9 22C6.17 22 4.76 22 3.88 21.12C3 20.24 3 18.83 3 16L3 9.48C3 6.65 3 5.24 3.88 4.36C4.52 3.72 5.44 3.55 7 3.5" />
    <path d="M14 20C14 20 15 20 16 22C16 22 18.17 17 21 16" />
  </Icon>
);
const ChevronDown = () => (
  <svg className="ui-rnc__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 9C18 9 13.58 15 12 15C10.42 15 6 9 6 9" />
  </svg>
);
const ChevronRight = () => (
  <svg className="ui-rnc__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 6C9 6 15 10.42 15 12C15 13.58 9 18 9 18" />
  </svg>
);

export default RunningNow;
