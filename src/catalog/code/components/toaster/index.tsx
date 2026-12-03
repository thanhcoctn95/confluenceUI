/* Adapted from Affect UI (components/toaster-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import {
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import "./index.css";

/*
 * Toaster – calm toasts from anywhere: a stack that fans out on hover, promise toasts that morph from spinner
 * to check, swipe to dismiss. Render <Toaster /> once and call toast() from anywhere – no hook or context.
 */

export type ToastId = string | number;
export type ToastType = "default" | "success" | "error" | "info" | "loading";
export type ToastAction = { label: ReactNode; onClick: (event: MouseEvent<HTMLButtonElement>) => void };
export type ToastOptions = {
  /** Pass an existing id to update that toast in place (the timer restarts, the text crossfades) */
  id?: ToastId;
  description?: ReactNode;
  /** onClick closes the toast unless it calls event.preventDefault() */
  action?: ToastAction;
  /** Time on screen in ms; Infinity keeps it open */
  duration?: number;
  icon?: ReactNode;
  /** Sends the toast to <Toaster id={…} /> instead of the default stack */
  toaster?: string;
  onDismiss?: (id: ToastId) => void;
};
export type ToastMessage = ReactNode | { title: ReactNode; description?: ReactNode };
export type ToastPromiseMessages<T> = {
  loading: ToastMessage;
  success: ToastMessage | ((value: T) => ToastMessage);
  error: ToastMessage | ((error: unknown) => ToastMessage);
};
export type ToasterPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";
export type ToasterProps = {
  /** Corner or edge the stack sits in; new toasts come in from that edge */
  position?: ToasterPosition;
  /** Positions the stack inside the nearest positioned ancestor instead of the viewport */
  inline?: boolean;
  /** Only shows toasts sent with { toaster: id } – for a second, separate stack */
  id?: string;
  /** Default time on screen in ms; each toast can override it, Infinity keeps it open */
  duration?: number;
  /** Toasts visible at once; older ones wait (with a paused timer) until there's room */
  visibleToasts?: number;
  /** Always shows the stack fanned out instead of on hover and focus */
  expand?: boolean;
  /** Distance from the edges in px (24, 20 inline); phones always use 12px gutters */
  offset?: number;
  /** Space between toasts when fanned out, in px */
  gap?: number;
  /** Key (KeyboardEvent.key or .code) that moves focus to the newest toast */
  hotkey?: string | null;
  /** A 1px line along the bottom that runs down with the timer and stops when it pauses */
  hairline?: boolean;
  /** Small close button on hover and focus – always visible on touch screens */
  closeButton?: boolean;
  /** Name of the region for screen readers (the hotkey is added) */
  label?: string;
  className?: string;
};

type ToastRecord = Omit<ToastOptions, "id"> & {
  id: ToastId;
  type: ToastType;
  title: ReactNode;
  version: number;
  removing?: boolean;
  /** Internal identity of this toast's lifetime – a reused id gets a fresh component, timer and announcement */
  key: number;
};

/* ---------- store ---------- */

let toasts: ToastRecord[] = [];
const listeners = new Set<() => void>();
const EMPTY: ToastRecord[] = [];
let count = 0;
let lifetimes = 0;
const set = (next: ToastRecord[]) => {
  toasts = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => toasts;
const getServerSnapshot = () => EMPTY;

const REMOVE_MS = 420;
const same = (a: ToastId, b: ToastId) => String(a) === String(b);

const isMessage = (value: unknown): value is { title: ReactNode; description?: ReactNode } =>
  typeof value === "object" && !!value && !isValidElement(value) && !Array.isArray(value) && "title" in value;
const toMessage = (value: ToastMessage) => (isMessage(value) ? value : { title: value, description: undefined });

function create(type: ToastType, title: ToastMessage, options: ToastOptions = {}, updateOnly = false): ToastId {
  if (isMessage(title)) {
    options = { description: title.description, ...options };
    title = title.title;
  }
  const { id, ...rest } = options;
  const existing = id === undefined ? undefined : toasts.find((t) => same(t.id, id) && !t.removing);
  if (existing) {
    set(toasts.map((t) => (t === existing ? { ...t, ...rest, type, title, version: t.version + 1 } : t)));
    return existing.id;
  }
  const next = id ?? `toast-${++count}`;
  if (!updateOnly) set([...toasts.filter((t) => !same(t.id, next)), { ...rest, id: next, type, title, version: 0, key: ++lifetimes }]);
  return next;
}

function dismiss(id?: ToastId) {
  const closing = toasts.filter((t) => !t.removing && (id === undefined || same(t.id, id)));
  if (!closing.length) return;
  set(toasts.map((t) => (closing.includes(t) ? { ...t, removing: true } : t)));
  closing.forEach((t) => t.onDismiss?.(t.id));
  window.setTimeout(() => set(toasts.filter((t) => !(t.removing && closing.some((c) => c.key === t.key)))), REMOVE_MS);
}

function promise<T>(input: Promise<T> | (() => Promise<T>), messages: ToastPromiseMessages<T>, options: ToastOptions = {}) {
  const p = typeof input === "function" ? input() : input;
  const loading = toMessage(messages.loading);
  const id = create("loading", loading.title, { ...options, description: loading.description });
  const settle = (type: ToastType, message: ToastMessage) => {
    const m = toMessage(message);
    create(type, m.title, { ...options, id, description: m.description }, true);
  };
  // A message callback that throws must still end the loading state, not leave the spinner up forever.
  const messageOf = (pick: () => ToastMessage, fallback: ToastMessage): ToastMessage => {
    try {
      return pick();
    } catch {
      return fallback;
    }
  };
  const errorMessage = (error: unknown) =>
    messageOf(() => (typeof messages.error === "function" ? messages.error(error) : messages.error), "Something went wrong");
  p.then(
    (value) => {
      try {
        settle("success", typeof messages.success === "function" ? messages.success(value) : messages.success);
      } catch (error) {
        settle("error", errorMessage(error));
      }
    },
    (error) => settle("error", errorMessage(error)),
  );
  return p;
}

export const toast = Object.assign((title: ToastMessage, options?: ToastOptions) => create("default", title, options), {
  success: (title: ToastMessage, options?: ToastOptions) => create("success", title, options),
  error: (title: ToastMessage, options?: ToastOptions) => create("error", title, options),
  info: (title: ToastMessage, options?: ToastOptions) => create("info", title, options),
  loading: (title: ToastMessage, options?: ToastOptions) => create("loading", title, options),
  promise,
  dismiss,
});

/* ---------- toast ---------- */

function StatusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="ui-tsc__status" aria-hidden="true">
      <g className="ui-tsc__spin">
        <circle className="ui-tsc__ring" cx="12" cy="12" r="9.25" pathLength={1} />
      </g>
      <path className="ui-tsc__mark ui-tsc__check" d="M8.3 12.4l2.5 2.5 4.9-5.3" pathLength={1} />
      <path className="ui-tsc__mark ui-tsc__x1" d="M9.5 9.5l5 5" pathLength={1} />
      <path className="ui-tsc__mark ui-tsc__x2" d="M14.5 9.5l-5 5" pathLength={1} />
      <path className="ui-tsc__info" d="M12 11.2v4.6M12 8.2h.01" />
    </svg>
  );
}

const CloseGlyph = () => (
  <svg viewBox="0 0 24 24" className="ui-tsc__glyph" aria-hidden="true">
    <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" />
  </svg>
);

const idOf = (t: ToastRecord) => String(t.id);
const validDuration = (value: unknown) =>
  typeof value === "number" && (value === Infinity || (Number.isFinite(value) && value >= 0)) ? value : undefined;
const present = (value: ReactNode) => value != null && value !== "" && value !== false;
// setTimeout overflows (fires at once) past 2^31 - 1 ms.
const MAX_DELAY = 2147483647;

type Layout = { y: number; scale: number; height: number; z: number; behind: boolean; hidden: boolean };
type Copy = { title: ReactNode; description: ReactNode; version: number };
type Drag = { pointer: number; x: number; y: number; axis: "x" | "y" | null; samples: { v: number; at: number }[] };

function Toast({
  t,
  layout,
  edge,
  paused,
  defaultDuration,
  hairline,
  closeButton,
  onHeight,
}: {
  t: ToastRecord;
  layout: Layout;
  edge: number;
  paused: boolean;
  defaultDuration: number;
  hairline: boolean;
  closeButton: boolean;
  onHeight: (id: string, height: number) => void;
}) {
  const [entered, setEntered] = useState(false);
  const [swiping, setSwiping] = useState(false);
  const [ghost, setGhost] = useState<Copy | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<Copy>({ title: t.title, description: t.description, version: t.version });
  const ghostTimer = useRef(0);
  const timer = useRef({ version: -1, duration: 0, left: 0 });
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const removing = !!t.removing;
  // The custom icon that failed to load (an <img> error); a new icon is tried again.
  const [failedIcon, setFailedIcon] = useState<ReactNode>(undefined);
  const iconFailed = failedIcon !== undefined && failedIcon === t.icon;

  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)));
    return () => cancelAnimationFrame(frame);
  }, []);
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const id = idOf(t);
    const report = () => onHeight(id, el.offsetHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => observer.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- measured once per toast, like upstream
  useLayoutEffect(() => {
    const prev = copyRef.current;
    if (prev.version === t.version) return;
    copyRef.current = { title: t.title, description: t.description, version: t.version };
    if (prev.title === t.title && prev.description === t.description) return;
    // The old text crossfades out above the new one for 320 ms.
    setGhost(prev);
    window.clearTimeout(ghostTimer.current);
    ghostTimer.current = window.setTimeout(() => setGhost(null), 320);
  }, [t.version]); // eslint-disable-line react-hooks/exhaustive-deps -- runs when the toast is updated in place
  useEffect(() => () => window.clearTimeout(ghostTimer.current), []);

  const duration = validDuration(t.duration) ?? validDuration(defaultDuration) ?? 4000;
  const timed = t.type !== "loading" && Number.isFinite(duration);
  const running = timed && !paused && !swiping && !removing;
  useEffect(() => {
    // A new version of the toast, or a new default duration, starts the countdown over.
    if (timer.current.version !== t.version || timer.current.duration !== duration) timer.current = { version: t.version, duration, left: duration };
    if (!running) return;
    const version = t.version;
    const started = Date.now();
    const id = window.setTimeout(() => dismiss(t.id), Math.min(MAX_DELAY, Math.max(0, timer.current.left)));
    return () => {
      window.clearTimeout(id);
      if (timer.current.version === version) timer.current.left -= Date.now() - started;
    };
  }, [running, t.version, duration, t.id]);

  const onPointerDown = (e: PointerEvent<HTMLLIElement>) => {
    if (e.button !== 0 || removing || (e.target as Element).closest("button, a, input, textarea, select")) return;
    drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, axis: null, samples: [] };
    dragged.current = false;
  };
  const onPointerMove = (e: PointerEvent<HTMLLIElement>) => {
    const d = drag.current;
    const el = swipeRef.current;
    if (!d || d.pointer !== e.pointerId || !el) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      e.currentTarget.setPointerCapture(e.pointerId);
      dragged.current = true;
      setSwiping(true);
      el.style.transition = "none";
    }
    let v = d.axis === "x" ? dx : dy;
    const out = d.axis === "x" || v * edge > 0;
    // Towards the stack it only rubber-bands.
    if (!out) v = Math.sign(v) * Math.abs(v) ** 0.7 * 0.6;
    const span = d.axis === "x" ? el.offsetWidth : el.offsetHeight * 2;
    el.style.transform = d.axis === "x" ? `translateX(${v}px)` : `translateY(${v}px)`;
    el.style.opacity = out ? String(Math.max(0.25, 1 - Math.abs(v) / (span * 1.1))) : "";
    d.samples.push({ v, at: e.timeStamp });
    if (d.samples.length > 6) d.samples.shift();
  };
  const onPointerEnd = (e: PointerEvent<HTMLLIElement>) => {
    const d = drag.current;
    const el = swipeRef.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    if (!d.axis || !el) return;
    setSwiping(false);
    const last = d.samples[d.samples.length - 1] ?? { v: 0, at: 0 };
    const first = d.samples[0] ?? last;
    const velocity = last.at > first.at ? (last.v - first.v) / (last.at - first.at) : 0;
    const out = d.axis === "x" || last.v * edge > 0;
    const flick = Math.abs(velocity) > 0.45 && Math.sign(velocity) === Math.sign(last.v);
    if (e.type === "pointerup" && out && (Math.abs(last.v) > 64 || flick)) {
      const distance = (d.axis === "x" ? el.offsetWidth : el.offsetHeight) + 48;
      el.style.transition = "transform 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease";
      el.style.transform = `${d.axis === "x" ? "translateX" : "translateY"}(${Math.sign(last.v) * distance}px)`;
      el.style.opacity = "0";
      dismiss(t.id);
    } else {
      el.style.transition = "";
      el.style.transform = "";
      el.style.opacity = "";
    }
  };

  const back = -edge;
  let transform = `translateY(${back * layout.y}px) scale(${layout.scale})`;
  if (!entered) transform = `translateY(${edge * 100}%) scale(${layout.scale})`;
  if (removing) transform = `translateY(${back * layout.y + edge * 10}px) scale(${layout.scale * 0.96})`;
  const custom = !iconFailed && t.icon != null && t.type !== "loading";
  const icon = custom ? t.icon : t.type === "default" ? null : <StatusIcon />;

  return (
    <li
      className="ui-tsc__toast"
      data-toast-id={idOf(t)}
      data-type={t.type}
      data-behind={layout.behind || undefined}
      data-removing={removing || undefined}
      data-swiping={swiping || undefined}
      tabIndex={0}
      inert={layout.hidden || removing}
      style={{
        transform,
        opacity: !entered || removing || layout.hidden ? 0 : 1,
        height: layout.height ? `${layout.height}px` : undefined,
        zIndex: layout.z,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClickCapture={(e) => {
        // A swipe ends in a click; swallow it so it doesn't hit the action.
        if (!dragged.current) return;
        dragged.current = false;
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <div ref={swipeRef} className="ui-tsc__swipe">
        <div className="ui-tsc__card">
          <div ref={contentRef} className="ui-tsc__content" data-action={t.action ? "" : undefined}>
            {icon && (
              <span className="ui-tsc__icon" data-type={custom ? "custom" : t.type} onErrorCapture={() => setFailedIcon(t.icon)}>
                {icon}
              </span>
            )}
            <div className="ui-tsc__text">
              <div key={t.version} className="ui-tsc__copy" data-changed={t.version > 0 || undefined}>
                {present(t.title) && (
                  <div className="ui-tsc__title" dir="auto">
                    {t.title}
                  </div>
                )}
                {present(t.description) && (
                  <div className="ui-tsc__desc" dir="auto">
                    {t.description}
                  </div>
                )}
              </div>
              {ghost && (
                <div key={`ghost-${ghost.version}`} className="ui-tsc__copy ui-tsc__ghost" aria-hidden="true">
                  {present(ghost.title) && (
                    <div className="ui-tsc__title" dir="auto">
                      {ghost.title}
                    </div>
                  )}
                  {present(ghost.description) && (
                    <div className="ui-tsc__desc" dir="auto">
                      {ghost.description}
                    </div>
                  )}
                </div>
              )}
            </div>
            {t.action && (
              <button
                type="button"
                className="ui-tsc__action"
                title={typeof t.action.label === "string" ? t.action.label : undefined}
                onClick={(e) => {
                  t.action?.onClick(e);
                  if (!e.defaultPrevented) dismiss(t.id);
                }}
              >
                <span className="ui-tsc__action-label" dir="auto">
                  {t.action.label}
                </span>
              </button>
            )}
          </div>
          {hairline && timed && (
            <span
              key={t.version}
              className="ui-tsc__timer"
              aria-hidden="true"
              style={{ animationDuration: `${duration}ms`, animationPlayState: running ? "running" : "paused" }}
            />
          )}
        </div>
        {closeButton && (
          <button type="button" className="ui-tsc__close" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}>
            <CloseGlyph />
          </button>
        )}
      </div>
    </li>
  );
}

/* ---------- toaster ---------- */

const POSITIONS: ToasterPosition[] = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"];
const PEEK = 10;
const SHRINK = 0.05;
const HIDDEN: Layout = { y: 0, scale: 1, height: 0, z: 0, behind: false, hidden: true };

export function Toaster({
  position = "bottom-right",
  inline = false,
  id,
  duration = 4000,
  visibleToasts = 3,
  expand = false,
  offset,
  gap = 10,
  hotkey = "F8",
  hairline = true,
  closeButton = true,
  label = "Notifications",
  className,
}: ToasterProps) {
  const all = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [politeText, setPoliteText] = useState("");
  const [alertText, setAlertText] = useState("");
  const rootRef = useRef<HTMLElement>(null);
  const lastLayouts = useRef(new Map<string, Layout>());
  const frontHeight = useRef(0);
  const returnFocus = useRef<Element | null>(null);
  const pointerType = useRef("mouse");
  const announced = useRef(new Map<number, number>());

  const [y, x] = (POSITIONS.includes(position) ? position : "bottom-right").split("-");
  const edge = y === "bottom" ? 1 : -1;
  const mine = all.filter((t) => (t.toaster ?? null) === (id ?? null)).reverse();
  const live = mine.filter((t) => !t.removing);
  const expanded = expand || hovered || focused || tapped;
  const pausedAll = hovered || focused || tapped || hidden;
  const visible = Number.isFinite(visibleToasts) ? Math.max(1, Math.floor(visibleToasts)) : 3;
  const space = Number.isFinite(gap) ? gap : 10;
  const onHeight = useCallback((key: string, height: number) => {
    setHeights((h) => (h[key] === height ? h : { ...h, [key]: height }));
  }, []);

  /* eslint-disable react-hooks/refs -- kept 1:1 with upstream: the stack remembers the last front height and each toast's last layout during render, so a closing toast keeps its place and a just-mounted front toast starts from the previous height */
  const front = (live[0] && heights[idOf(live[0])]) || frontHeight.current;
  if (front) frontHeight.current = front;
  const layouts = new Map<string, Layout>();
  let stacked = 0;
  live.forEach((t, i) => {
    const h = heights[idOf(t)] ?? 0;
    const slot = Math.min(i, visible - 1);
    const layout: Layout = expanded
      ? { y: stacked, scale: 1, height: h, z: live.length - i, behind: false, hidden: i >= visible }
      : { y: slot * PEEK, scale: 1 - slot * SHRINK, height: i === 0 ? h : front, z: live.length - i, behind: i > 0, hidden: i >= visible };
    if (i < visible) stacked += h + space;
    layouts.set(idOf(t), layout);
    lastLayouts.current.set(idOf(t), layout);
  });
  const shown = Math.min(live.length, visible);
  const listHeight = live.length ? (expanded ? Math.max(0, stacked - space) : front + PEEK * (shown - 1)) : 0;
  const rendered = mine.map((t) => ({ t, layout: layouts.get(idOf(t)) ?? lastLayouts.current.get(idOf(t)) ?? HIDDEN }));
  /* eslint-enable react-hooks/refs */

  useEffect(() => {
    const ids = new Set(mine.map(idOf));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prunes heights of toasts that left the store, like upstream
    setHeights((h) => {
      const gone = Object.keys(h).filter((key) => !ids.has(key));
      if (!gone.length) return h;
      const next = { ...h };
      gone.forEach((key) => delete next[key]);
      return next;
    });
    lastLayouts.current.forEach((_, key) => !ids.has(key) && lastLayouts.current.delete(key));
    if (!live.length) setTapped(false);
  }, [all]); // eslint-disable-line react-hooks/exhaustive-deps -- prunes on every store change, like upstream

  // Announce new and updated toasts: errors in the alert region, the rest in the polite status region.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    live.forEach((t) => {
      if (announced.current.get(t.key) === t.version) return;
      announced.current.set(t.key, t.version);
      const text = Array.from(root.querySelectorAll<HTMLElement>("[data-toast-id]"))
        .find((el) => el.dataset.toastId === idOf(t))
        ?.querySelector(".ui-tsc__copy:not(.ui-tsc__ghost)")
        ?.textContent?.trim();
      // The same text twice gets a trailing no-break space so screen readers read it again.
      if (text) (t.type === "error" ? setAlertText : setPoliteText)((prev) => (prev === text ? `${text}\u00A0` : text));
    });
    announced.current.forEach((_, key) => !mine.some((t) => t.key === key) && announced.current.delete(key));
  }, [all]); // eslint-disable-line react-hooks/exhaustive-deps -- runs on every store change, like upstream

  useEffect(() => {
    const update = () => setHidden(document.visibilityState === "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  // A tap opened the stack: a tap outside folds it again.
  useEffect(() => {
    if (!tapped) return;
    const onDown = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setTapped(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [tapped]);

  const toastEls = () => Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[data-toast-id]:not([data-removing])") ?? []);

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== hotkey && e.code !== hotkey) return;
      const first = toastEls().find((el) => !el.inert);
      if (!first) return;
      e.preventDefault();
      if (!rootRef.current?.contains(document.activeElement)) returnFocus.current = document.activeElement;
      first.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey]);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape" || !live.length) return;
    e.preventDefault();
    e.stopPropagation();
    const el = (e.target as Element).closest<HTMLElement>("[data-toast-id]");
    const current = live.find((t) => idOf(t) === el?.dataset.toastId) ?? live[0];
    const index = live.indexOf(current);
    dismiss(current.id);
    const next = live.filter((t) => t !== current)[Math.min(index, live.length - 2)];
    const nextEl = next && toastEls().find((node) => node.dataset.toastId === idOf(next));
    if (nextEl) nextEl.focus();
    else if (returnFocus.current instanceof HTMLElement && returnFocus.current.isConnected) returnFocus.current.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  };
  const onFocus = (e: FocusEvent<HTMLElement>) => {
    if ((e.target as Element).matches(":focus-visible")) setFocused(true);
  };
  const onBlur = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };

  return (
    <section
      ref={rootRef}
      className={["ui-tsc", className].filter(Boolean).join(" ")}
      data-y={y}
      data-x={x}
      data-inline={inline || undefined}
      data-expanded={expanded || undefined}
      data-empty={!live.length || undefined}
      aria-label={hotkey ? `${label} (${hotkey})` : label}
      tabIndex={-1}
      style={{ "--ui-tsc-offset": offset !== undefined && Number.isFinite(offset) ? `${offset}px` : undefined } as CSSProperties}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onBlur={onBlur}
      onPointerDownCapture={(e) => (pointerType.current = e.pointerType)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
      onClick={() => pointerType.current !== "mouse" && live.length > 1 && setTapped(true)}
    >
      <ol className="ui-tsc__list" style={{ height: `${listHeight}px` }}>
        {rendered.map(({ t, layout }) => (
          <Toast
            key={t.key}
            t={t}
            layout={layout}
            edge={edge}
            paused={pausedAll || (layouts.get(idOf(t))?.hidden ?? false)}
            defaultDuration={duration}
            hairline={hairline}
            closeButton={closeButton}
            onHeight={onHeight}
          />
        ))}
      </ol>
      <div className="ui-tsc__sr" role="status" aria-live="polite">
        {politeText}
      </div>
      <div className="ui-tsc__sr" role="alert">
        {alertText}
      </div>
    </section>
  );
}

export default Toaster;
