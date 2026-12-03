/* Adapted from Affect UI (components/trace-waterfall-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

// The chevron, warning and close icons are Hugeicons Free (MIT, © Hugeicons, hugeicons.com).
import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import "./index.css";

/*
 * Trace Waterfall – where the time and money of an agent run go: every LLM call, tool call and sub-agent as a
 * bar on a live timeline, with cost per step and the slowest call marked.
 */

export type TraceSpanKind = "agent" | "subagent" | "llm" | "tool";
export type TraceSpanStatus = "running" | "done" | "failed";

export type TraceSpan = {
  id: string;
  name: string;
  kind: TraceSpanKind;
  status: TraceSpanStatus;
  /** ms from the start of the run */
  start: number;
  /** ms from the start of the run; leave out while it runs */
  end?: number;
  detail?: string;
  icon?: ReactNode;
  model?: string;
  tokensIn?: number;
  tokensOut?: number;
  /** The span's own cost – agents add up their children */
  cost?: number;
  input?: string;
  output?: string;
  error?: string;
  children?: TraceSpan[];
};

export type TraceWaterfallProps = {
  root: TraceSpan;
  /** The clock in ms from the start of the run */
  now?: number;
  /** When the run started (epoch ms) – without `now`, the component ticks its own clock while a span runs */
  startedAt?: number;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (collapsed: string[]) => void;
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null, span?: TraceSpan) => void;
  markSlowest?: boolean;
  minRange?: number;
  formatCost?: (amount: number) => string;
  title?: string;
  className?: string;
};

const KIND_LABEL: Record<TraceSpanKind, string> = {
  agent: "Agent run",
  subagent: "Sub-agent",
  llm: "LLM call",
  tool: "Tool call",
};
const STATUS_LABEL: Record<TraceSpanStatus, string> = { running: "Running", done: "Done", failed: "Failed" };

const SEC = 1000;
const RANGES = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300, 450, 600, 900, 1200, 1800, 2700, 3600, 5400, 7200].map(
  (s) => s * SEC,
);
const STEPS = [1, 2, 3, 5, 10, 15, 20, 30, 60, 120, 300, 600, 900, 1800, 3600].map((s) => s * SEC);
const RANGE_GLIDE = 720;
const ROW_STAGGER = 36;

// Costs: rounding decides the unit, so a value that rounds up to the next precision uses that one ("$0.01", "$10").
const formatDollars = (n: number) =>
  n === 0
    ? "$0"
    : n < 0.001
      ? "<$0.001"
      : n < 0.0095
        ? `$${n.toFixed(3)}`
        : n < 9.995
          ? `$${n.toFixed(2)}`
          : `$${Math.round(n).toLocaleString("en-US")}`;

// Durations: round once, then split – 999.6 ms is "1.0s", 9.96 s is "10s", 59.6 s is "1m 00s".
const formatDuration = (ms: number) => {
  if (ms < SEC - 0.5) return `${Math.max(0, Math.round(ms))}ms`;
  if (ms < 10 * SEC - 50) return `${(ms / SEC).toFixed(1)}s`;
  const s = Math.round(ms / SEC);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ${String(m % 60).padStart(2, "0")}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
};

const formatTick = (ms: number) => {
  const s = Math.round(ms / SEC);
  return s < 60
    ? `${s}s`
    : s >= 3600
      ? s % 3600
        ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
        : `${s / 3600}h`
      : s % 60
        ? `${Math.floor(s / 60)}m ${s % 60}s`
        : `${s / 60}m`;
};

// Tokens: round once – 999.6 is "1.0k", 99,960 is "100k", 999,600 is "1.0M".
const formatTokens = (n: number) =>
  n < 999.5
    ? String(Math.round(n))
    : n < 99950
      ? `${(n / 1e3).toFixed(1)}k`
      : n < 999500
        ? `${Math.round(n / 1e3)}k`
        : `${(n / 1e6).toFixed(1)}M`;

const formatCount = (n: number) => n.toLocaleString("en-US");

const flatten = (span: TraceSpan): TraceSpan[] => [span, ...(span.children ?? []).flatMap(flatten)];
const totalCost = (span: TraceSpan): number =>
  (span.cost ?? 0) + (span.children ?? []).reduce((sum, child) => sum + totalCost(child), 0);
const totalTokens = (span: TraceSpan): [number, number] =>
  (span.children ?? []).reduce<[number, number]>(
    (sum, child) => {
      const [i, o] = totalTokens(child);
      return [sum[0] + i, sum[1] + o];
    },
    [span.tokensIn ?? 0, span.tokensOut ?? 0],
  );
const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const SparkIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    <path
      d="M7 1.2c.4 2.9 1.9 4.4 4.8 4.8-2.9.4-4.4 1.9-4.8 4.8C6.6 7.9 5.1 6.4 2.2 6 5.1 5.6 6.6 4.1 7 1.2Z"
      fill="currentColor"
    />
    <circle cx="11.6" cy="11.4" r="1.1" fill="currentColor" opacity="0.55" />
  </svg>
);

const ChevronIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    />
  </svg>
);

const WarningIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    />
    <path d="M12 9V13" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
    <path d="M12 16.8V17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" />
  </svg>
);

const SpinIcon = () => (
  <svg className="ui-trwc__spin" width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
    <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" />
  </svg>
);

const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M19 5L5 19M5 5L19 19"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    />
  </svg>
);

type RowHandlers = {
  click: (id: string) => void;
  fold: (id: string) => void;
  focus: (id: string) => void;
  key: (e: KeyboardEvent<HTMLDivElement>, id: string) => void;
  el: (id: string, node: HTMLDivElement | null) => void;
};

const Mark = memo(function Mark({
  kind,
  status,
  start,
  dur,
}: {
  kind: TraceSpanKind;
  status: TraceSpanStatus;
  start: number;
  dur: number;
}) {
  return (
    <span
      className="ui-trwc__mark"
      data-kind={kind}
      data-status={status}
      style={{ "--s": start, "--d": dur } as CSSProperties}
      aria-hidden="true"
    />
  );
});

type RowProps = {
  span: TraceSpan;
  depth: number;
  hidden: boolean;
  /** Delay of the leave animation, in ms – set while the row is on its way out */
  leaving: number | undefined;
  folded: boolean;
  open: boolean;
  focusable: boolean;
  slowest: boolean;
  now: number | undefined;
  range: number;
  trackW: number;
  delay: number;
  formatCost: (amount: number) => string;
  on: RefObject<RowHandlers>;
};

const Row = memo(function Row({
  span,
  depth,
  hidden,
  leaving,
  folded,
  open,
  focusable,
  slowest,
  now,
  range,
  trackW,
  delay,
  formatCost,
  on,
}: RowProps) {
  const kids = span.children ?? [];
  const isLeaving = leaving !== undefined;
  const endOf = (s: TraceSpan) => s.end ?? (s.status === "running" ? Math.max(now ?? s.start, s.start) : s.start);
  const durOf = (s: TraceSpan) => Math.max(0, endOf(s) - s.start);
  const dur = durOf(span);
  const cost = kids.length ? totalCost(span) : span.cost;
  const showCost = cost !== undefined && cost > 0 && (span.kind !== "tool" || span.cost !== undefined);
  const amount = `${formatDuration(dur)}${showCost ? ` · ${formatCost(cost)}` : ""}`;
  const px = (ms: number) => (ms / range) * trackW;
  const tagW = amount.length * 6.4 + (slowest ? 58 : 0) + 8;
  const side =
    !trackW || px(span.start + dur) + 6 + tagW <= trackW
      ? "after"
      : px(dur) >= tagW + 10
        ? "inside"
        : px(span.start) >= tagW + 6
          ? "before"
          : "inside";
  const more = folded ? flatten(span).length - 1 : 0;
  const marks =
    folded || kids.length
      ? flatten(span)
          .slice(1)
          .filter((s) => s.kind === "llm" || s.kind === "tool")
      : [];
  const pos = { "--s": span.start, "--d": dur } as CSSProperties;
  const live = span.status === "running" ? "" : undefined;
  return (
    <div
      ref={isLeaving ? undefined : (node) => on.current.el(span.id, node)}
      className="ui-trwc__row"
      role="treeitem"
      aria-level={depth + 1}
      aria-expanded={kids.length ? !folded : undefined}
      aria-selected={open}
      aria-hidden={hidden || isLeaving || undefined}
      aria-label={`${span.name}, ${KIND_LABEL[span.kind]}, ${STATUS_LABEL[span.status]}, ${amount}`}
      tabIndex={focusable ? 0 : -1}
      data-kind={span.kind}
      data-status={span.status}
      data-parent={kids.length ? "" : undefined}
      data-hidden={hidden ? "" : undefined}
      data-folded={folded ? "" : undefined}
      data-leaving={isLeaving ? "" : undefined}
      data-open={open ? "" : undefined}
      style={{ animationDelay: `${isLeaving ? leaving : delay}ms` }}
      onClick={() => !isLeaving && on.current.click(span.id)}
      onFocus={(e) => e.target === e.currentTarget && on.current.focus(span.id)}
      onKeyDown={(e) => on.current.key(e, span.id)}
    >
      <div className="ui-trwc__name">
        {depth > 0 && (
          <span
            className="ui-trwc__guides"
            style={{ width: `calc(min(${depth}, var(--ui-trwc-depth)) * var(--ui-trwc-indent))` }}
            aria-hidden="true"
          />
        )}
        <span
          className="ui-trwc__chev"
          data-leaf={kids.length ? undefined : ""}
          aria-hidden="true"
          onClick={(e) => {
            if (kids.length && !isLeaving) {
              e.stopPropagation();
              on.current.fold(span.id);
            }
          }}
        >
          {kids.length > 0 && <ChevronIcon />}
        </span>
        <span className="ui-trwc__icon" data-logo={span.icon ? "" : undefined}>
          {span.icon ?? <span className="ui-trwc__swatch" />}
        </span>
        <span className="ui-trwc__label">
          <span className="ui-trwc__title" dir="auto">
            {span.name}
          </span>
          {span.detail && (
            <span className="ui-trwc__detail" dir="auto">
              {span.detail}
            </span>
          )}
        </span>
        {more > 0 && <span className="ui-trwc__more">+{formatCount(more)}</span>}
        {span.status === "running" && !kids.length && (
          <span className="ui-trwc__state" data-status="running">
            <SpinIcon />
          </span>
        )}
        {span.status === "failed" && (
          <span className="ui-trwc__state" data-status="failed">
            <WarningIcon />
          </span>
        )}
        <span className="ui-trwc__meta">
          {slowest && (
            <span className="ui-trwc__slow" title="Slowest">
              Slowest
            </span>
          )}
          <span className="ui-trwc__amount" data-live={live}>
            {formatDuration(dur)}
            {showCost && (
              <span className="ui-trwc__meta-cost">
                {" · "}
                {formatCost(cost)}
              </span>
            )}
          </span>
        </span>
      </div>
      <div className="ui-trwc__track">
        <span
          className="ui-trwc__bar"
          data-bar=""
          data-kind={span.kind}
          data-status={span.status}
          style={{ ...pos, animationDelay: `${delay + 60}ms` }}
        />
        {marks.map((s) => (
          <Mark kind={s.kind} status={s.status} start={s.start} dur={durOf(s)} key={s.id} />
        ))}
        <span className="ui-trwc__tag" data-side={side} style={pos}>
          <span className="ui-trwc__amount" data-live={live}>
            {amount}
          </span>
          {slowest && <span className="ui-trwc__slow">Slowest</span>}
        </span>
      </div>
    </div>
  );
});

type FlatRow = { span: TraceSpan; depth: number; parentId: string | undefined; hidden: boolean; leaving?: number };

export function TraceWaterfall({
  root,
  now,
  startedAt,
  collapsed,
  defaultCollapsed = [],
  onCollapsedChange,
  openId,
  defaultOpenId = null,
  onOpenChange,
  markSlowest = true,
  minRange = 10 * SEC,
  formatCost = formatDollars,
  title = "Trace",
  className,
}: TraceWaterfallProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const rowEls = useRef(new Map<string, HTMLDivElement>());

  const [ownCollapsed, setOwnCollapsed] = useState(defaultCollapsed);
  const folded = collapsed ?? ownCollapsed;
  const toggleFold = (id: string) => {
    const next = folded.includes(id) ? folded.filter((x) => x !== id) : [...folded, id];
    setOwnCollapsed(next);
    onCollapsedChange?.(next);
  };

  const [ownOpen, setOwnOpen] = useState(defaultOpenId);
  const all = flatten(root);
  const openKey = openId === undefined ? ownOpen : openId;
  const openSpan = openKey ? all.find((s) => s.id === openKey) : undefined;
  const setOpen = (id: string | null) => {
    setOwnOpen(id);
    onOpenChange?.(id, id ? all.find((s) => s.id === id) : undefined);
  };

  const anyRunning = all.some((s) => s.status === "running");
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    if (now !== undefined || startedAt === undefined || !anyRunning) return;
    const t = window.setInterval(() => setClock(Date.now()), 100);
    return () => window.clearInterval(t);
  }, [anyRunning, now, startedAt]);

  const lastEnd = Math.max(0, ...all.map((s) => s.end ?? s.start));
  const at = now ?? (startedAt !== undefined && anyRunning ? clock - startedAt : lastEnd);
  const endOf = (s: TraceSpan) => s.end ?? (s.status === "running" ? Math.max(at, s.start) : s.start);
  const durOf = (s: TraceSpan) => Math.max(0, endOf(s) - s.start);

  // Axis: the range grows in round steps; the ticks follow the track's width
  const [trackW, setTrackW] = useState(0);
  const reach = Math.max(anyRunning ? at : 0, ...all.map(endOf));
  const want = Math.max(minRange, reach * 1.2);
  const range = RANGES.find((r) => r >= want) ?? Math.ceil(want / 36e5) * 36e5;
  const maxTicks = Math.min(8, Math.max(3, Math.round((trackW || 600) / 96)));
  const step = STEPS.find((s) => range / s <= maxTicks) ?? range / maxTicks;
  const ticks: number[] = [];
  for (let v = 0; v < range - 1; v += step) ticks.push(v);

  const prevTicks = useRef<number[]>([]);
  const [leavingTicks, setLeavingTicks] = useState<number[]>([]);
  const tickKey = ticks.join(",");
  useLayoutEffect(() => {
    const gone = prevTicks.current.filter((v) => !ticks.includes(v));
    prevTicks.current = ticks;
    if (!gone.length || reducedMotion()) return;
    setLeavingTicks((cur) => [...cur.filter((v) => !ticks.includes(v) && !gone.includes(v)), ...gone]);
    // Not cleared on the next change: a quick second change (a resize) must not leave these ticks behind
    window.setTimeout(
      () => setLeavingTicks((cur) => cur.filter((v) => !gone.includes(v) || prevTicks.current.includes(v))),
      520,
    );
  }, [tickKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // The range glides to its new value: bars and ticks rescale through --ui-trwc-range
  const shownRange = useRef(range);
  const glideFrame = useRef(0);
  const firstRange = useRef(true);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const set = (v: number) => {
      shownRange.current = v;
      el.style.setProperty("--ui-trwc-range", String(v));
    };
    cancelAnimationFrame(glideFrame.current);
    if (firstRange.current || reducedMotion()) {
      firstRange.current = false;
      set(range);
      return;
    }
    const from = shownRange.current;
    if (from === range) return;
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / RANGE_GLIDE);
      set(from + (range - from) * easeInOut(p));
      if (p < 1) glideFrame.current = requestAnimationFrame(tick);
    };
    glideFrame.current = requestAnimationFrame(tick);
  }, [range]);
  useEffect(() => () => cancelAnimationFrame(glideFrame.current), []);
  useLayoutEffect(() => {
    const el = layerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setTrackW(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Rows: the tree flattened; spans under a folded one stay as hidden rows so they can close up
  const rows: FlatRow[] = [];
  const walk = (span: TraceSpan, depth: number, parentId: string | undefined, hidden: boolean) => {
    rows.push({ span, depth, parentId, hidden });
    const hideKids = hidden || folded.includes(span.id);
    for (const child of span.children ?? []) walk(child, depth + 1, span.id, hideKids);
  };
  walk(root, 0, undefined, false);
  const ids = new Set(rows.map((r) => r.span.id));

  // Rows whose span left the data close up a beat after each other, bottom first
  const [leftRows, setLeftRows] = useState<{ row: FlatRow; index: number }[]>([]);
  const prevRows = useRef<FlatRow[]>([]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- compares against the last render every time, like upstream
  useLayoutEffect(() => {
    const before = prevRows.current;
    prevRows.current = rows;
    if (reducedMotion()) return;
    const gone = before.filter((r) => !ids.has(r.span.id));
    if (!gone.length) return;
    const out = gone.map((r, i) => ({
      row: { ...r, leaving: Math.min(240, (gone.length - 1 - i) * 22) },
      index: before.indexOf(r),
    }));
    const outIds = new Set(out.map((o) => o.row.span.id));
    setLeftRows((cur) => [...cur.filter((o) => !outIds.has(o.row.span.id)), ...out]);
    window.setTimeout(() => setLeftRows((cur) => cur.filter((o) => !outIds.has(o.row.span.id))), 580);
  });
  const shown = [...rows];
  const leftovers = leftRows.filter((o) => !ids.has(o.row.span.id)).sort((a, b) => a.index - b.index);
  const rootLeft = leftovers.some((o) => o.row.depth === 0);
  for (const o of leftovers) {
    if (rootLeft) shown.push(o.row);
    else shown.splice(Math.min(o.index, shown.length), 0, o.row);
  }
  const visible = shown.filter((r) => !r.hidden && r.leaving === undefined);

  // Entry delays: the first rows stagger in, later ones slide in at once. Assigned once per id, pruned when it goes.
  const [delays] = useState(() => new Map<string, number>());
  const mounted = useRef(false);
  let fresh = 0;
  for (const r of shown) {
    if (r.leaving !== undefined || delays.has(r.span.id)) continue;
    // eslint-disable-next-line react-hooks/refs -- the stagger only applies to rows of the first render, as upstream
    delays.set(r.span.id, Math.min(400, (mounted.current ? 0 : 60) + fresh++ * ROW_STAGGER));
  }
  useLayoutEffect(() => {
    mounted.current = true;
    const live = new Set(shown.filter((r) => r.leaving === undefined).map((r) => r.span.id));
    for (const id of [...delays.keys()]) if (!live.has(id)) delays.delete(id);
  });

  // Roving focus: one row is in the tab order; it falls back to the nearest visible ancestor
  const [focusId, setFocusId] = useState(root.id);
  const findRow = (id: string | undefined) => shown.find((r) => r.span.id === id);
  let tabId = focusId;
  for (let r = findRow(tabId); r && (r.hidden || r.leaving !== undefined); r = findRow(r.parentId))
    tabId = r.parentId ?? root.id;
  if (!visible.some((r) => r.span.id === tabId)) tabId = visible[0]?.span.id ?? root.id;

  // Folding a span (by click, keyboard or from outside) must not strand focus on a row that just closed up:
  // move it to the row that now holds the tab stop – the nearest visible ancestor. (Upstream leaves it there.)
  useLayoutEffect(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !rowsRef.current?.contains(active)) return;
    if (active.classList.contains("ui-trwc__row") && active.hasAttribute("data-hidden"))
      rowEls.current.get(tabId)?.focus();
  });

  const focusRow = (r: FlatRow | undefined) => {
    if (!r) return;
    setFocusId(r.span.id);
    rowEls.current.get(r.span.id)?.focus();
  };
  const onRowKey = (e: KeyboardEvent<HTMLDivElement>, r: FlatRow) => {
    if (e.target !== e.currentTarget) return;
    const i = visible.findIndex((v) => v.span.id === r.span.id);
    const hasKids = (r.span.children ?? []).length > 0;
    const isFolded = folded.includes(r.span.id);
    const actions: Record<string, () => void> = {
      ArrowDown: () => focusRow(visible[i + 1]),
      ArrowUp: () => focusRow(visible[i - 1]),
      Home: () => focusRow(visible[0]),
      End: () => focusRow(visible[visible.length - 1]),
      ArrowRight: () => (hasKids && isFolded ? toggleFold(r.span.id) : hasKids ? focusRow(visible[i + 1]) : undefined),
      ArrowLeft: () => (hasKids && !isFolded ? toggleFold(r.span.id) : focusRow(findRow(r.parentId))),
      Enter: () => setOpen(openKey === r.span.id ? null : r.span.id),
      " ": () => setOpen(openKey === r.span.id ? null : r.span.id),
      Escape: () => openKey && setOpen(null),
    };
    const run = actions[e.key];
    if (run) {
      e.preventDefault();
      run();
    }
  };

  // Details window: stays a beat while it closes
  const [closing, setClosing] = useState<TraceSpan | null>(null);
  const prevOpen = useRef<TraceSpan | undefined>(undefined);
  useLayoutEffect(() => {
    const before = prevOpen.current;
    prevOpen.current = openSpan;
    if (before && !openSpan && !reducedMotion()) {
      setClosing(before);
      const t = window.setTimeout(() => setClosing(null), 170);
      return () => window.clearTimeout(t);
    }
    if (openSpan) setClosing(null);
  }, [openSpan?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const popSpan = openSpan ?? closing ?? undefined;

  useEffect(() => {
    if (!openSpan) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!popRef.current?.contains(t) && !rowsRef.current?.contains(t)) setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  });

  // Place the window under the row's bar, or above it when there's no room below
  useLayoutEffect(() => {
    const pop = popRef.current;
    const body = bodyRef.current;
    const row = popSpan ? rowEls.current.get(popSpan.id) : undefined;
    if (!pop || !body || !row) return;
    const b = body.getBoundingClientRect();
    const zoom = body.offsetWidth ? b.width / body.offsetWidth : 1;
    const r = row.getBoundingClientRect();
    const bar = row.querySelector("[data-bar]")?.getBoundingClientRect();
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    const rowTop = (r.top - b.top) / zoom;
    const below = (r.bottom - b.top) / zoom + 6;
    const rowH = row.offsetHeight || 1;
    const rowsTop = rowsRef.current ? (rowsRef.current.getBoundingClientRect().top - b.top) / zoom + 4 : 0;
    const raw = rowTop - h - 6;
    const snapped = rowsTop + Math.floor((raw - rowsTop) / rowH) * rowH;
    const above = snapped >= rowsTop ? snapped : raw;
    const top = below + h > body.offsetHeight + 24 && above > 0 ? above : below;
    const left = bar ? (bar.left - b.left) / zoom : 8;
    pop.style.left = `${Math.max(8, Math.min(left, body.offsetWidth - w - 8))}px`;
    pop.style.top = `${top}px`;
    pop.dataset.side = top === above ? "above" : "below";
  });

  const calls = all.filter((s) => s.kind === "llm" || s.kind === "tool");
  const [tokensIn, tokensOut] = totalTokens(root);
  const failures = all.filter((s) => s.status === "failed").length;
  const finished = calls.filter((s) => s.status !== "running" && s.end !== undefined);
  const slowest =
    markSlowest && finished.length > 1
      ? finished.reduce((a, b) => (durOf(b) > durOf(a) ? b : a))
      : undefined;
  const runState: TraceSpanStatus =
    root.status === "running" || anyRunning ? "running" : root.status === "failed" ? "failed" : "done";
  const growing = new Set<string>();
  const markGrowing = (s: TraceSpan): boolean => {
    let running = s.status === "running";
    for (const child of s.children ?? []) if (markGrowing(child)) running = true;
    if (running) growing.add(s.id);
    return running;
  };
  markGrowing(root);

  // Row callbacks go through a ref so memoised rows don't re-render for new closures
  const handlers = useRef<RowHandlers>({
    click: () => {},
    fold: () => {},
    focus: () => {},
    key: () => {},
    el: (id, node) => {
      if (node) rowEls.current.set(id, node);
      else rowEls.current.delete(id);
    },
  });
  useLayoutEffect(() => {
    const h = handlers.current;
    h.click = (id) => {
      setFocusId(id);
      setOpen(openKey === id ? null : id);
    };
    h.fold = (id) => {
      setFocusId(id);
      toggleFold(id);
    };
    h.focus = (id) => setFocusId(id);
    h.key = (e, id) => {
      const r = findRow(id);
      if (r && r.leaving === undefined) onRowKey(e, r);
    };
  });

  const closeDetails = (id: string) => {
    setOpen(null);
    rowEls.current.get(id)?.focus();
  };

  const details = (span: TraceSpan) => {
    const hasKids = (span.children ?? []).length > 0;
    const [tin, tout] = totalTokens(span);
    const cost = hasKids ? totalCost(span) : span.cost;
    const stats: [string, string][] = [
      ["Duration", formatDuration(durOf(span))],
      ["Started", `+${formatDuration(span.start)}`],
      ...(cost !== undefined && cost > 0 ? ([["Cost", formatCost(cost)]] as [string, string][]) : []),
      ...(tin > 0 ? ([["Tokens in", formatTokens(tin)]] as [string, string][]) : []),
      ...(tout > 0 ? ([["Tokens out", formatTokens(tout)]] as [string, string][]) : []),
      ...(hasKids ? ([["Spans", formatCount(flatten(span).length - 1)]] as [string, string][]) : []),
    ];
    return (
      <div
        ref={popRef}
        className="ui-trwc__pop"
        role="dialog"
        aria-label={`${span.name} details`}
        data-closing={openSpan ? undefined : ""}
        data-kind={span.kind}
        data-status={span.status}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            closeDetails(span.id);
          }
        }}
      >
        <div className="ui-trwc__pop-head">
          <span className="ui-trwc__icon" data-logo={span.icon ? "" : undefined}>
            {span.icon ?? <span className="ui-trwc__swatch" />}
          </span>
          <span className="ui-trwc__pop-who">
            <span className="ui-trwc__pop-name" dir="auto">
              {span.name}
            </span>
            <span className="ui-trwc__pop-kind">
              {KIND_LABEL[span.kind]}
              {span.model ? ` · ${span.model}` : span.detail ? ` · ${span.detail}` : ""}
            </span>
          </span>
          <span className="ui-trwc__pill" data-status={span.status}>
            {STATUS_LABEL[span.status]}
          </span>
          <button
            type="button"
            className="ui-trwc__close"
            aria-label="Close details"
            onClick={() => closeDetails(span.id)}
          >
            <CloseIcon />
          </button>
        </div>
        <dl className="ui-trwc__pop-stats">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {span.error && (
          <p className="ui-trwc__pop-error">
            <WarningIcon />
            <span className="ui-trwc__pop-error-text" dir="auto">
              {span.error}
            </span>
          </p>
        )}
        {span.input && (
          <div className="ui-trwc__pop-io">
            <span>Input</span>
            <p dir="auto">{span.input}</p>
          </div>
        )}
        {span.output && (
          <div className="ui-trwc__pop-io">
            <span>Output</span>
            <p dir="auto">{span.output}</p>
          </div>
        )}
      </div>
    );
  };

  const live = runState === "running";
  const stats: { label: string; value: string; live?: boolean; kind?: string }[] = [
    { label: "Duration", value: formatDuration(durOf(root)), live },
    { label: "Cost", value: formatCost(totalCost(root)), live },
    { label: "Tokens", value: formatTokens(tokensIn + tokensOut), live },
    { label: "LLM calls", value: formatCount(all.filter((s) => s.kind === "llm").length) },
    { label: "Tool calls", value: formatCount(all.filter((s) => s.kind === "tool").length) },
    { label: "Errors", value: formatCount(failures), kind: failures ? "failed" : undefined },
  ];
  const tickList = [
    ...ticks.map((v) => ({ v, leaving: false })),
    ...leavingTicks.filter((v) => !ticks.includes(v)).map((v) => ({ v, leaving: true })),
  ];

  return (
    <div
      ref={rootRef}
      className={["ui-trwc", className].filter(Boolean).join(" ")}
      data-live={live ? "" : undefined}
      style={{ "--ui-trwc-at": at } as CSSProperties}
    >
      <header className="ui-trwc__bar-head">
        <span className="ui-trwc__spark">
          <SparkIcon />
        </span>
        <span className="ui-trwc__heading" title={title}>
          {title}
        </span>
        <span className="ui-trwc__task" dir="auto">
          {root.input ?? root.name}
        </span>
        <span className="ui-trwc__pill" data-status={runState} aria-live="polite">
          {live && <span className="ui-trwc__pulse" aria-hidden="true" />}
          {live ? "Live" : STATUS_LABEL[runState]}
        </span>
      </header>
      <div className="ui-trwc__card">
        <dl className="ui-trwc__stats">
          {stats.map((s) => (
            <div className="ui-trwc__stat" data-kind={s.kind} key={s.label}>
              <dt>{s.label}</dt>
              <dd>
                <span className="ui-trwc__amount" data-live={s.live ? "" : undefined}>
                  {s.value}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <div ref={bodyRef} className="ui-trwc__body">
          <div ref={layerRef} className="ui-trwc__layer" aria-hidden="true">
            {tickList.map(({ v, leaving }) => (
              <span
                className="ui-trwc__tick"
                data-zero={v === 0 ? "" : undefined}
                data-leaving={leaving ? "" : undefined}
                style={{ "--v": v } as CSSProperties}
                key={v}
              >
                <span>{formatTick(v)}</span>
              </span>
            ))}
            {live && <span className="ui-trwc__now" />}
          </div>
          <div className="ui-trwc__axis" aria-hidden="true">
            <span>Span</span>
          </div>
          <div ref={rowsRef} className="ui-trwc__rows" role="tree" aria-label={title}>
            {shown.map((r) => (
              <Row
                span={r.span}
                depth={r.depth}
                hidden={r.hidden}
                leaving={r.leaving}
                folded={(r.span.children ?? []).length > 0 && folded.includes(r.span.id)}
                open={openKey === r.span.id}
                focusable={!r.hidden && r.leaving === undefined && tabId === r.span.id}
                slowest={slowest?.id === r.span.id}
                now={growing.has(r.span.id) ? at : undefined}
                range={range}
                trackW={trackW}
                delay={delays.get(r.span.id) ?? 0}
                formatCost={formatCost}
                on={handlers}
                key={r.leaving === undefined ? r.span.id : `${r.span.id}~out`}
              />
            ))}
          </div>
          {popSpan && details(popSpan)}
        </div>
      </div>
    </div>
  );
}

export default TraceWaterfall;
