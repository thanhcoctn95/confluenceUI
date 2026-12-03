/* Adapted from Affect UI (components/tooltip-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
  type PointerEvent as ReactPointerEvent,
  type FocusEvent as ReactFocusEvent,
} from "react";

/*
 * Tooltip – a single self-contained file, clean style.
 * A small dark label for one control: it shows on hover after a short wait and at once under keyboard focus, and goes
 * on Escape, when the pointer leaves, on blur and on a click. Once one is open, its neighbours show at once (the
 * skip-delay window), so you can run along a toolbar and read every name. It lives in the top layer, so no card's
 * overflow cuts it, and flips to stay on screen. An optional shortcut sits inside it (⌘K). Never interactive content.
 */

export type TooltipProps = {
  /** The label – a few words; it wraps at about 240px. Empty or null: only the child is rendered */
  content: ReactNode;
  /** A keyboard shortcut shown after the label, e.g. "⌘K" */
  shortcut?: string;
  /** Exactly one element that takes a ref and focus – a button, a link, an Icon Button */
  children: ReactElement;
  /** Where it shows; it flips to the other side when there is no room */
  side?: "top" | "bottom" | "left" | "right";
  /** Which edges line up: start · center · end (start is the left, or the right in RTL) */
  align?: "start" | "center" | "end";
  /** Gap to the trigger in px */
  offset?: number;
  /** How long the pointer rests on the trigger before it shows, in ms – keyboard focus shows it at once */
  delay?: number;
  /** Never shows it, e.g. when a label is not cut off */
  disabled?: boolean;
  /** Controls it from outside (with onOpenChange); leave it out and it opens on its own */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** A class for the label */
  className?: string;
};

/** A neighbour that opens within this many ms of the last one closing shows at once */
const SKIP = 300;
/** The pointer may cross the gap onto the label without it closing (so it can be read under a magnifier) */
const GRACE = 120;

/** Only one label at a time on the page – and the skip-delay window that makes neighbours show at once */
const group: { current: { close: () => void } | null; warmUntil: number } = { current: null, warmUntil: 0 };

export function Tooltip({
  content,
  shortcut,
  children,
  side = "top",
  align = "center",
  offset = 6,
  delay = 500,
  disabled,
  open: openProp,
  onOpenChange,
  className,
}: TooltipProps) {
  const uid = useId();
  const tipId = `${uid}-tip`;
  const keysId = `${uid}-keys`;
  const trigger = useRef<HTMLElement | null>(null);
  const tip = useRef<HTMLSpanElement | null>(null);
  const timer = useRef(0);
  // After a click or Escape it stays closed until the pointer leaves or the focus goes
  const blocked = useRef(false);
  const [shown, setShown] = useState(false);
  const [instant, setInstant] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const empty = content == null || typeof content === "boolean" || content === "";
  const open = !disabled && !empty && (openProp ?? shown);
  const valid = isValidElement(children);
  const own = (valid ? children.props : {}) as Record<string, unknown> & { ref?: Ref<HTMLElement> };

  // The latest props for the handlers below (upstream reassigns its handlers on every render; this repo's React lint
  // forbids writing refs during render, so they read the latest values from here – synced before any event can run)
  const latest = useRef({ openProp, open, onOpenChange, disabled, empty, delay, own });
  useLayoutEffect(() => {
    latest.current = { openProp, open, onOpenChange, disabled, empty, delay, own };
  });

  const [api] = useState(() => {
    const change = (v: boolean) => {
      window.clearTimeout(timer.current);
      const l = latest.current;
      if (l.openProp === undefined) setShown(v);
      if (v !== l.open) l.onOpenChange?.(v);
    };
    const me = { close: () => change(false) };
    const show = (immediate: boolean) => {
      window.clearTimeout(timer.current);
      const el = trigger.current;
      const l = latest.current;
      if (l.disabled || l.empty || blocked.current || !el || el.getAttribute("aria-expanded") === "true") return;
      // A neighbour is open, or one just closed: no wait and no fade
      const warm = (group.current && group.current !== me) || now() < group.warmUntil;
      if (immediate || warm) {
        setInstant(!!warm);
        change(true);
      } else {
        timer.current = window.setTimeout(() => {
          setInstant(false);
          change(true);
        }, Math.max(0, l.delay));
      }
    };
    const hide = (later = false) => {
      window.clearTimeout(timer.current);
      if (later) timer.current = window.setTimeout(() => change(false), GRACE);
      else change(false);
    };
    // The child's handler runs first; when it calls preventDefault, the tooltip leaves the event alone
    const child = (name: string, e: SyntheticEvent) => {
      (latest.current.own[name] as ((e: SyntheticEvent) => void) | undefined)?.(e);
      return !e.defaultPrevented;
    };
    return {
      me,
      change,
      hide,
      // A ref callback that keeps the trigger and hands the element on to the child's own ref
      attach: (r: Ref<HTMLElement> | undefined) => (el: HTMLElement | null) => {
        trigger.current = el;
        assignRef(r, el);
      },
      // Touch has no hover: a tap never opens it (the label must not live only in a tooltip)
      onPointerEnter: (e: ReactPointerEvent) => {
        if (!child("onPointerEnter", e)) return;
        if (e.pointerType !== "touch") show(false);
      },
      onPointerLeave: (e: ReactPointerEvent) => {
        if (!child("onPointerLeave", e)) return;
        blocked.current = false;
        if (e.pointerType !== "touch") hide(true);
      },
      onPointerDown: (e: SyntheticEvent) => {
        if (!child("onPointerDown", e)) return;
        blocked.current = true;
        hide();
      },
      onClick: (e: SyntheticEvent) => {
        if (!child("onClick", e)) return;
        blocked.current = true;
        hide();
      },
      // Keyboard focus shows it at once; a click's focus does not
      onFocus: (e: ReactFocusEvent) => {
        if (!child("onFocus", e)) return;
        let visible = true;
        try {
          visible = (e.currentTarget as HTMLElement).matches(":focus-visible");
        } catch {}
        if (visible) show(true);
      },
      onBlur: (e: SyntheticEvent) => {
        if (!child("onBlur", e)) return;
        blocked.current = false;
        hide();
      },
      // The pointer can rest on the label itself; leaving it closes it
      onTipEnter: () => window.clearTimeout(timer.current),
      onTipLeave: () => hide(true),
    };
  });

  // A new callback whenever the child's own ref changes, so it is handed the element too (like upstream's per-render one)
  const childRef = own.ref;
  const setTrigger = useMemo(() => api.attach(childRef), [api, childRef]);

  // One at a time: opening this one closes the other; closing opens the skip-delay window
  useEffect(() => {
    if (!open) return;
    const self = api.me;
    if (group.current && group.current !== self) group.current.close();
    group.current = self;
    return () => {
      if (group.current === self) {
        group.current = null;
        group.warmUntil = Date.now() + SKIP;
      }
    };
  }, [open, api]);

  // When the label just repeats the trigger's own name, screen readers only get the shortcut from it. Upstream checks
  // only when it opens; this also re-checks when the label changes while it is open (Copy → Copied)
  useEffect(() => {
    if (!open) return;
    const el = trigger.current;
    const name = (el?.getAttribute("aria-label") || el?.textContent || "").trim();
    setQuiet(typeof content === "string" && content.trim() === name);
  }, [open, content]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Into the top layer next to the trigger before paint; it follows on scroll and resize
  useLayoutEffect(() => {
    const el = tip.current;
    if (!open || !el) return;
    showLayer(el);
    const update = () => {
      const a = trigger.current;
      if (a) place(el, a, side, align, offset);
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    ro?.observe(el);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      ro?.disconnect();
      hideLayer(el);
    };
  }, [open, side, align, offset]);

  // Escape closes it first – caught early, so a dialog around it stays open
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      e.stopPropagation();
      blocked.current = true;
      api.change(false);
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [open, api]);

  if (!valid) return <>{children}</>;

  const describedBy = [own["aria-describedby"], open && (quiet ? (shortcut ? keysId : null) : tipId)].filter(Boolean).join(" ") || undefined;

  const trig = cloneElement(children as ReactElement<Record<string, unknown>>, {
    ref: setTrigger,
    "aria-describedby": describedBy,
    onPointerEnter: api.onPointerEnter,
    onPointerLeave: api.onPointerLeave,
    onPointerDown: api.onPointerDown,
    onClick: api.onClick,
    onFocus: api.onFocus,
    onBlur: api.onBlur,
  });

  return (
    <>
      {trig}
      {open && (
        <span
          ref={tip}
          id={tipId}
          role="tooltip"
          className={["ui-tipc", className].filter(Boolean).join(" ")}
          popover="manual"
          data-side={side}
          data-instant={instant || undefined}
          onPointerEnter={api.onTipEnter}
          onPointerLeave={api.onTipLeave}
        >
          <span className="ui-tipc__text" dir="auto">
            {content}
          </span>
          {shortcut && (
            <kbd className="ui-tipc__keys" id={keysId}>
              {shortcut}
            </kbd>
          )}
        </span>
      )}
    </>
  );
}

const now = () => Date.now();

/** Hands the element to the child's own ref, whether it is a callback or an object */
function assignRef(r: Ref<HTMLElement> | undefined, el: HTMLElement | null) {
  if (typeof r === "function") r(el);
  else if (r) (r as { current: HTMLElement | null }).current = el;
}

/* ---------- Helpers ---------- */

/** The top layer, so no overflow cuts it and no z-index fights it */
function showLayer(el: HTMLElement) {
  if ("showPopover" in el && !el.matches(":popover-open")) el.showPopover();
}
function hideLayer(el: HTMLElement) {
  if ("hidePopover" in el && el.isConnected && el.matches(":popover-open")) el.hidePopover();
}

/**
 * Puts the fixed label next to the trigger: on the preferred side, or the other one when that has more room (beside it
 * with no room either way: above or under it); the edge it lines up with switches when it would stick out, and it is
 * pushed inside the window as a last resort
 */
function place(el: HTMLElement, trigger: HTMLElement, side: "top" | "bottom" | "left" | "right", align: "start" | "center" | "end", gap: number) {
  const pad = 8;
  const r = trigger.getBoundingClientRect();
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = window.innerHeight;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const room = { bottom: vh - r.bottom - gap - pad, top: r.top - gap - pad, right: vw - r.right - gap - pad, left: r.left - gap - pad };
  const flip = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
  let s: keyof typeof room = side;
  if (room[s] < (s === "top" || s === "bottom" ? h : w) && room[flip[s]] > room[s]) s = flip[s];
  if ((s === "left" || s === "right") && room[s] < w) s = room.top >= h || room.top >= room.bottom ? "top" : "bottom";
  // start and end follow the reading direction above and below
  const rtl = getComputedStyle(trigger).direction === "rtl";
  const a = (s === "top" || s === "bottom") && rtl && align !== "center" ? (align === "start" ? "end" : "start") : align;
  let top: number;
  let left: number;
  if (s === "top" || s === "bottom") {
    top = s === "bottom" ? r.bottom + gap : r.top - gap - h;
    left = a === "start" ? r.left : a === "end" ? r.right - w : r.left + r.width / 2 - w / 2;
    // Upstream: Math.min(Math.max(pad, left), vw - pad - w) – a label wider than the window minus its scrollbar then
    // started off-screen on the left; the start edge wins instead (identical whenever it fits)
    left = Math.max(pad, Math.min(left, vw - pad - w));
  } else {
    left = s === "right" ? r.right + gap : r.left - gap - w;
    top = a === "start" ? r.top : a === "end" ? r.bottom - h : r.top + r.height / 2 - h / 2;
    top = Math.min(Math.max(pad, top), Math.max(pad, vh - pad - h));
  }
  el.style.top = `${Math.round(top)}px`;
  el.style.left = `${Math.round(left)}px`;
  el.dataset.side = s;
}
