/* Adapted from Affect UI (components/tool-calls-network-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. Icons: Hugeicons Free (MIT). */
"use client";
/* eslint-disable react-hooks/refs, react-hooks/purity, react-hooks/exhaustive-deps -- kept 1:1 with upstream: the waterfall eases its range from refs written during render, rows read their entrance delay from the clock, and layout effects run per render or keyed on the call ids */

import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import "./index.css";

/*
 * Tool Calls Network – every LLM and tool call of an agent run as rows, like the Network tab of DevTools: a
 * waterfall per call, an overview strip to pick a time range, filters, sorting, and each call's request,
 * response, timing and retries in a details panel.
 */

export type NetworkAttempt = {
  /** ms from the start of the run */
  start: number;
  duration: number;
  code?: number | string;
  error?: string;
};

export type NetworkCall = {
  id: string;
  name: string;
  detail?: string;
  kind: "llm" | "tool";
  status: "queued" | "running" | "done" | "failed";
  /** The id of the agent that made the call */
  agent: string;
  /** ms from the start of the run */
  start: number;
  /** ms from the start of the run – leave it out while the call runs */
  end?: number;
  /** Queued ms and the wait for the first token (LLM) – the rest is streaming or tool exec */
  phases?: { queued?: number; waiting?: number };
  tokensIn?: number;
  tokensOut?: number;
  bytes?: number;
  code?: number | string;
  icon?: ReactNode;
  request?: unknown;
  response?: unknown;
  error?: string;
  /** Earlier attempts, oldest first */
  retries?: NetworkAttempt[];
};

export type NetworkAgent = { id: string; name: string; color?: string };

export type ToolCallsNetworkProps = {
  calls: NetworkCall[];
  agents?: NetworkAgent[];
  /** The clock in ms from the start of the run */
  now?: number;
  /** Epoch ms – without `now` the component keeps its own clock while anything runs */
  startedAt?: number;
  /** Whether the run still goes – defaults to true while a call is queued or running */
  live?: boolean;
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null, call?: NetworkCall) => void;
  /** How many rows show before the list scrolls */
  rows?: number;
  /** Names the list for screen readers */
  title?: string;
  className?: string;
};

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const SEC = 1000;
const ROW = 28;
const RANGES = [10, 15, 20, 30, 45, 60, 90, 120, 150, 180, 240, 300, 450, 600, 900, 1200, 1800, 2700, 3600, 5400, 7200, 10800, 21600, 43200, 86400].map((s) => s * SEC);
const STEPS = [1, 2, 5, 10, 15, 20, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200].map((s) => s * SEC);
const WINDOW = 36 * SEC;
const TWINKLE = [0, 120, 240, 120, 240, 360, 240, 360, 480];
const PALETTE = ["rgba(166, 81, 240, 0.85)", "rgba(20, 160, 120, 0.85)", "rgba(242, 138, 46, 0.9)", "rgba(238, 62, 158, 0.8)", "rgba(20, 179, 240, 0.85)"];
const CLIP = 20000;
const FILTERS = [
  { id: "all", label: "All" },
  { id: "llm", label: "LLM" },
  { id: "tool", label: "Tools" },
  { id: "errors", label: "Errors" },
  { id: "retries", label: "Retries" },
] as const;
const TABS = [
  { id: "request", label: "Request" },
  { id: "response", label: "Response" },
  { id: "timing", label: "Timing" },
  { id: "retries", label: "Retries" },
] as const;
const STATUS: Record<NetworkCall["status"], string> = { queued: "Queued", running: "Running", done: "Done", failed: "Failed" };

type FilterId = (typeof FILTERS)[number]["id"];
type TabId = (typeof TABS)[number]["id"];
type SortKey = "start" | "name" | "size" | "time";

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const pos = (v: unknown) => Math.max(0, num(v) ?? 0);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

// 182.4K, 2.4B – rounded once, so 999.6 reads 1K, not 1000 (upstream printed "1000").
const formatCount = (value?: number) => {
  const n = pos(value);
  if (Math.round(n) < 1000) return String(Math.round(n));
  const units: [number, string][] = [
    [1e3, "K"],
    [1e6, "M"],
    [1e9, "B"],
    [1e12, "T"],
  ];
  let u = 0;
  while (u < units.length - 1 && n / units[u][0] >= 999.95) u++;
  return `${(n / units[u][0]).toFixed(1).replace(/\.0$/, "")}${units[u][1]}`;
};

// 486 KB, 990 TB – same single rounding (upstream printed "1000 B" for 999.6).
const formatBytes = (value?: number) => {
  const n = pos(value);
  if (Math.round(n) < 1000) return `${Math.round(n)} B`;
  const units = ["KB", "MB", "GB", "TB", "PB"];
  let u = 0;
  let v = n / 1e3;
  while (u < units.length - 1 && v >= 999.95) {
    v /= 1e3;
    u++;
  }
  return `${v.toFixed(1).replace(/\.0$/, "")} ${units[u]}`;
};

// 840ms, 7.4s, 52s, 1m 04s, 2h 05m, 3d 4h – each step rounds once (upstream printed "1000ms" and "10.0s" at the edges).
const formatDuration = (value?: number) => {
  const ms = pos(value);
  if (Math.round(ms) < SEC) return `${Math.round(ms)}ms`;
  if (ms < 9.95 * SEC) return `${(ms / SEC).toFixed(1)}s`;
  const s = Math.round(ms / SEC);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ${String(m % 60).padStart(2, "0")}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
};

// Axis ticks and ranges: 30s, 1m, 1m 30s, 2h, 2h 15m.
const formatTick = (ms: number) => {
  const s = Math.round(ms / SEC);
  if (s < 60) return `${s}s`;
  if (s >= 3600) return s % 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${s / 3600}h`;
  return s % 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s / 60}m`;
};

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const callName = (c: NetworkCall) => c.name?.trim() || "Untitled call";

// A 3×3 mirrored pixel mark per agent id, with at least five lit pixels.
const markBits = (id: string) => {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  for (let n = 0; n < 64; n++) {
    const bits = (h >> n % 26) & 63;
    const cells = [0, 1, 2].flatMap((row) => {
      const side = (bits >> (row * 2)) & 1;
      return [side, (bits >> (row * 2 + 1)) & 1, side];
    });
    if (cells.filter(Boolean).length >= 5) return cells;
    h = (h * 1103515245 + 12345) >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
};

const objectText = new WeakMap<object, string>();
const stringText = new Map<string, string>();
const bodyText = (body: unknown) => {
  if (typeof body === "object" && body) {
    let text = objectText.get(body);
    if (text === undefined) objectText.set(body, (text = toText(body)));
    return text;
  }
  if (typeof body !== "string" || body.length < 2000) return toText(body);
  let text = stringText.get(body);
  if (text === undefined) {
    if (stringText.size > 16) stringText.clear();
    stringText.set(body, (text = toText(body)));
  }
  return text;
};
const toText = (body: unknown): string => {
  if (body == null) return "";
  if (typeof body === "string") {
    const t = body.trim();
    if (/^[{[]/.test(t)) {
      try {
        return JSON.stringify(JSON.parse(t), null, 2);
      } catch {
        /* not JSON – show it as is */
      }
    }
    return body;
  }
  try {
    return JSON.stringify(body, (_, v) => (typeof v === "bigint" ? String(v) : v), 2) ?? String(body);
  } catch {
    return String(body);
  }
};

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
// JSON syntax colors: keys, strings and literals as spans; escaped newlines in strings break the line, indented.
const highlight = (text: string) => {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of text.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const isKey = m[2] !== undefined;
    let token = m[1] ?? m[0];
    if (!isKey && m[1] && token.includes("\\n")) {
      const line = text.slice(text.lastIndexOf("\n", at) + 1, at);
      const pad = " ".repeat((/^ */.exec(line)?.[0].length ?? 0) + 2);
      token = token.replace(/\\n/g, `\n${pad}`);
    }
    out.push(
      <span data-t={isKey ? "key" : m[1] ? "str" : "lit"} key={k++}>
        {token}
      </span>,
    );
    if (m[2]) out.push(m[2]);
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

type Item = {
  c: NetworkCall;
  i: number;
  /** Start of the first attempt */
  first: number;
  start: number;
  end: number;
  dur: number;
  q: number;
  w: number;
  rest: number;
  running: boolean;
  failed: boolean;
  retried: boolean;
  tokens: number;
  size: number;
};

const measure = (c: NetworkCall, i: number, at: number): Item => {
  const start = num(c.start) ?? 0;
  const running = c.status === "running" || c.status === "queued";
  const end = Math.max(start, num(c.end) ?? (running ? Math.max(at, start) : start));
  const dur = end - start;
  const q = c.status === "queued" ? dur : clamp(pos(c.phases?.queued), 0, dur);
  const w = c.kind === "llm" ? (c.status === "running" && c.phases?.waiting === undefined ? dur - q : clamp(pos(c.phases?.waiting), 0, dur - q)) : 0;
  const tries = (c.retries ?? []).filter((r) => num(r.start) !== undefined);
  const first = Math.min(start, ...tries.map((r) => r.start));
  const tokens = pos(c.tokensIn) + pos(c.tokensOut);
  return {
    c,
    i,
    first,
    start,
    end,
    dur,
    q,
    w,
    rest: Math.max(0, dur - q - w),
    running,
    failed: c.status === "failed",
    retried: tries.length > 0,
    tokens,
    size: c.kind === "llm" ? tokens * 4 : pos(c.bytes),
  };
};

const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M17.5 17.5L22 22" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path
      d="M20 11C20 6.02944 15.9706 2 11 2C6.02944 2 2 6.02944 2 11C2 15.9706 6.02944 20 11 20C15.9706 20 20 15.9706 20 11Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);
const CloseIcon = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M19 5L5 19M5 5L19 19" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
  </svg>
);
const DownIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 4V20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M17 15C17 15 13.3176 20 12 20C10.6824 20 7 15 7 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ChevronIcon = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const CopyIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M9 15C9 12.1716 9 10.7574 9.87868 9.87868C10.7574 9 12.1716 9 15 9L16 9C18.8284 9 20.2426 9 21.1213 9.87868C22 10.7574 22 12.1716 22 15V16C22 18.8284 22 20.2426 21.1213 21.1213C20.2426 22 18.8284 22 16 22H15C12.1716 22 10.7574 22 9.87868 21.1213C9 20.2426 9 18.8284 9 16L9 15Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M16.9999 9C16.9975 6.04291 16.9528 4.51121 16.092 3.46243C15.9258 3.25989 15.7401 3.07418 15.5376 2.90796C14.4312 2 12.7875 2 9.5 2C6.21252 2 4.56878 2 3.46243 2.90796C3.25989 3.07417 3.07418 3.25989 2.90796 3.46243C2 4.56878 2 6.21252 2 9.5C2 12.7875 2 14.4312 2.90796 15.5376C3.07417 15.7401 3.25989 15.9258 3.46243 16.092C4.51121 16.9528 6.04291 16.9975 9 16.9999"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const CheckIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const CallsIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M19 9H6.65856C5.65277 9 5.14987 9 5.02472 8.69134C4.89957 8.38268 5.25517 8.01942 5.96637 7.29289L8.21091 5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5 15H17.3414C18.3472 15 18.8501 15 18.9753 15.3087C19.1004 15.6173 18.7448 15.9806 18.0336 16.7071L15.7891 19"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const FailedIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.8" />
    <path d="M14.5 9.5L9.5 14.5M9.5 9.5L14.5 14.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const TokensIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <ellipse cx="12" cy="6.5" rx="7.5" ry="3" stroke="currentColor" strokeWidth="1.8" />
    <path d="M4.5 6.5V12C4.5 13.66 7.86 15 12 15C16.14 15 19.5 13.66 19.5 12V6.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M4.5 12V17.5C4.5 19.16 7.86 20.5 12 20.5C16.14 20.5 19.5 19.16 19.5 17.5V12" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);
const ClockIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 8V12L14.5 14.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function Mark({ id, color, busy }: { id: string; color?: string; busy?: boolean }) {
  return (
    <span className="ui-tcnc__mark" data-busy={busy ? "" : undefined} style={color ? ({ "--ui-tcnc-c": color } as Vars) : undefined} aria-hidden="true">
      {markBits(id).map((on, i) => (
        <i data-on={on ? "" : undefined} style={{ animationDelay: `${TWINKLE[i]}ms` }} key={i} />
      ))}
    </span>
  );
}

type Who = { name: string; color?: string; busy: boolean };
type RowHandlers = {
  click: (id: string) => void;
  focus: (id: string) => void;
  key: (e: ReactKeyboardEvent<HTMLDivElement>, id: string) => void;
  el: (id: string, el: HTMLDivElement | null) => void;
};

type RowProps = { it: Item; index: number; who: Who; open: boolean; focusable: boolean; enter?: number; on: RefObject<RowHandlers | null> };

const Row = memo(
  function Row({ it, index, who, open, focusable, enter, on }: RowProps) {
    const { c } = it;
    // The entrance delay is fixed when the row mounts.
    const [delay] = useState(enter);
    const tries = (c.retries ?? []).filter((r) => num(r.start) !== undefined);
    const state = c.status === "failed" ? "failed" : it.retried ? "retried" : c.status;
    const size = c.kind === "llm" ? (it.tokens > 0 ? `${formatCount(it.tokens)} tok` : undefined) : num(c.bytes) === undefined ? undefined : formatBytes(c.bytes);
    const badge = c.status === "failed" ? String(c.code ?? "Error") : it.retried ? `×${tries.length + 1}` : undefined;
    return (
      <div
        ref={(el) => on.current?.el(c.id, el)}
        className="ui-tcnc__row"
        role="row"
        aria-rowindex={index + 2}
        aria-selected={open}
        aria-label={`${callName(c)}${c.detail ? ` ${c.detail}` : ""}, ${c.kind === "llm" ? "LLM call" : "Tool call"} by ${who.name}, ${STATUS[c.status]}${c.code === undefined ? "" : ` ${c.code}`}${it.retried ? `, retried ${tries.length}×` : ""}, ${formatDuration(it.dur)}`}
        tabIndex={focusable ? 0 : -1}
        data-kind={c.kind}
        data-state={state}
        data-open={open ? "" : undefined}
        data-enter={delay === undefined ? undefined : ""}
        style={{ top: index * ROW, animationDelay: delay ? `${delay}ms` : undefined }}
        onClick={() => on.current?.click(c.id)}
        onFocus={(e) => e.target === e.currentTarget && on.current?.focus(c.id)}
        onKeyDown={(e) => on.current?.key(e, c.id)}
      >
        <span className="ui-tcnc__cell ui-tcnc__state" role="gridcell" aria-hidden="true">
          <span className="ui-tcnc__dot" data-state={state} />
        </span>
        <span className="ui-tcnc__cell ui-tcnc__name" role="gridcell">
          <span className="ui-tcnc__icon">{c.icon ?? (c.kind === "llm" ? <Mark id={c.agent} color={who.color} busy={it.running} /> : <span className="ui-tcnc__swatch" />)}</span>
          <span className="ui-tcnc__label" title={`${callName(c)}${c.detail ? ` · ${c.detail}` : ""}`}>
            <span className="ui-tcnc__title" dir="auto" data-live={c.status === "running" ? "" : undefined}>
              {callName(c)}
            </span>
            {c.detail && (
              <span className="ui-tcnc__detail" dir="auto">
                {c.detail}
              </span>
            )}
          </span>
          {badge && (
            <span className="ui-tcnc__badge" data-state={state}>
              {badge}
            </span>
          )}
        </span>
        <span className="ui-tcnc__cell ui-tcnc__agent" role="gridcell" data-col="agent" title={who.name}>
          <Mark id={c.agent} color={who.color} busy={who.busy} />
          <span dir="auto">{who.name}</span>
        </span>
        <span className="ui-tcnc__cell ui-tcnc__num" role="gridcell" data-col="size" data-none={size ? undefined : ""}>
          {size ?? "–"}
        </span>
        <span className="ui-tcnc__cell ui-tcnc__num" role="gridcell" data-col="time">
          <span className="ui-tcnc__amount" data-live={it.running ? "" : undefined}>
            {formatDuration(it.dur)}
          </span>
        </span>
        <span className="ui-tcnc__cell ui-tcnc__track" role="gridcell" aria-hidden="true">
          {tries.map((t, n) => {
            const next = n + 1 < tries.length ? tries[n + 1].start : it.start;
            const done = t.start + pos(t.duration);
            return (
              <span key={n}>
                <span className="ui-tcnc__try" style={{ "--s": t.start, "--w": pos(t.duration) } as Vars} />
                {next > done && <span className="ui-tcnc__gap" style={{ "--s": done, "--w": next - done } as Vars} />}
              </span>
            );
          })}
          {it.q > 0 && <span className="ui-tcnc__queue" style={{ "--s": it.start, "--w": it.q } as Vars} />}
          {c.status !== "queued" && (
            <span
              className="ui-tcnc__bar"
              data-kind={c.kind}
              data-status={c.status}
              style={
                {
                  "--s": it.start + it.q,
                  "--w": it.w + it.rest,
                  "--wp": `${it.w + it.rest > 0 ? (it.w / (it.w + it.rest)) * 100 : 0}%`,
                  animationDelay: delay ? `${delay + 60}ms` : undefined,
                } as Vars
              }
            />
          )}
        </span>
      </div>
    );
  },
  (a, b) =>
    a.it.c === b.it.c &&
    a.it.dur === b.it.dur &&
    a.index === b.index &&
    a.open === b.open &&
    a.focusable === b.focusable &&
    a.who.name === b.who.name &&
    a.who.color === b.who.color &&
    a.who.busy === b.who.busy &&
    a.on === b.on,
);

const Code = memo(function Code({ text, bad, label }: { text: string; bad?: boolean; label: string }) {
  const [all, setAll] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(t);
  }, [copied]);
  const clipped = !all && text.length > CLIP;
  const shown = clipped ? text.slice(0, CLIP) : text;
  return (
    <div className="ui-tcnc__code" data-bad={bad ? "" : undefined}>
      <pre tabIndex={0} aria-label={label}>
        <code>{text.length > 2e5 ? shown : highlight(shown)}</code>
        {clipped && "\n…"}
      </pre>
      <button
        type="button"
        className="ui-tcnc__copy"
        aria-label={copied ? "Copied" : `Copy ${label.toLowerCase()}`}
        onClick={() => {
          // Only a write that went through shows "Copied".
          navigator.clipboard?.writeText(text).then(
            () => setCopied(true),
            () => undefined,
          );
        }}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
      </button>
      {clipped && (
        <button type="button" className="ui-tcnc__more" onClick={() => setAll(true)}>
          {"Show all "}
          {formatBytes(text.length)}
        </button>
      )}
    </div>
  );
});

export function ToolCallsNetwork({
  calls,
  agents = [],
  now,
  startedAt,
  live,
  openId,
  defaultOpenId = null,
  onOpenChange,
  rows = 12,
  title = "Tool calls",
  className,
}: ToolCallsNetworkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const rowEls = useRef(new Map<string, HTMLDivElement>());
  const rowCount = Math.max(3, Math.round(num(rows) ?? 12));
  const anyActive = calls.some((c) => c.status === "running" || c.status === "queued");
  const isLive = live ?? anyActive;

  // Without `now`, a run with `startedAt` keeps its own clock while it is live.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    if (now !== undefined || startedAt === undefined || !isLive) return;
    const t = window.setInterval(() => setClock(Date.now()), 100);
    return () => window.clearInterval(t);
  }, [isLive, now, startedAt]);
  const lastEnd = Math.max(0, ...calls.map((c) => num(c.end) ?? num(c.start) ?? 0));
  const at = Math.max(0, num(now) ?? (startedAt !== undefined && isLive ? clock - startedAt : lastEnd));
  const items = calls.map((c, i) => measure(c, i, at));
  const busyAgents = new Set(items.filter((it) => it.running).map((it) => it.c.agent));

  // Agent name, color and busy flag – the same object while nothing changes, so memoized rows don't re-render.
  const whoCache = useRef(new Map<string, Who>());
  const who = (id: string) => {
    const index = agents.findIndex((a) => a.id === id);
    const agent = agents[index];
    const next: Who = {
      name: agent?.name?.trim() || id || "Agent",
      color: agent?.color ?? (index > 0 ? PALETTE[(index - 1) % PALETTE.length] : undefined),
      busy: busyAgents.has(id),
    };
    const prev = whoCache.current.get(id);
    if (prev && prev.name === next.name && prev.color === next.color && prev.busy === next.busy) return prev;
    whoCache.current.set(id, next);
    return next;
  };

  const extent = Math.max(isLive ? at : 0, ...items.map((it) => it.end));
  const want = Math.max(10 * SEC, extent * 1.08);
  const range = RANGES.find((r) => r >= want) ?? Math.ceil(want / 864e5) * 864e5;
  const [stripWidth, setStripWidth] = useState(0);
  const maxTicks = Math.min(8, Math.max(2, Math.round((stripWidth || 600) / 110)));
  const tickStep = STEPS.find((s) => range / s <= maxTicks) ?? range / maxTicks;
  const ticks: number[] = [];
  for (let t = tickStep; t < range - tickStep * 0.35 && ticks.length < 12; t += tickStep) ticks.push(t);

  const [filter, setFilter] = useState<FilterId>("all");
  const [query, setQuery] = useState("");
  const [brush, setBrush] = useState<[number, number] | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "start", dir: 1 });
  const needle = query.trim().toLowerCase();
  const matches = (it: Item) =>
    !needle || [callName(it.c), it.c.detail, who(it.c.agent).name, it.c.code === undefined ? "" : String(it.c.code)].some((s) => s?.toLowerCase().includes(needle));
  const inBrush = (it: Item) => !brush || (it.first <= brush[1] && it.end >= brush[0]);
  const passes = (it: Item, f: FilterId) =>
    f === "all" || (f === "llm" ? it.c.kind === "llm" : f === "tool" ? it.c.kind === "tool" : f === "errors" ? it.failed : it.retried);
  const counts = Object.fromEntries(FILTERS.map((f) => [f.id, items.filter((it) => passes(it, f.id)).length])) as Record<FilterId, number>;
  const filtered = items.filter((it) => passes(it, filter) && matches(it) && inBrush(it));
  const sortValue = (it: Item) => (sort.key === "time" ? it.dur : sort.key === "size" ? it.size : it.first);
  const sorted =
    sort.key === "name"
      ? [...filtered].sort((a, b) => sort.dir * callName(a.c).localeCompare(callName(b.c)) || a.i - b.i)
      : [...filtered].sort((a, b) => sort.dir * (sortValue(a) - sortValue(b)) || sort.dir * (a.first - b.first) || a.i - b.i);
  const inOrder = sort.key === "start" && sort.dir === 1;
  // A new column sorts big-first for time and size; a second click flips it; Waterfall flips back to ascending.
  const toggleSort = (key: SortKey) =>
    setSort((s) =>
      s.key === key
        ? key === "start" && s.dir === -1
          ? { key, dir: 1 }
          : { key, dir: s.dir === 1 ? -1 : 1 }
        : { key, dir: key === "time" || key === "size" ? -1 : 1 },
    );

  // While live and following the newest call, the waterfall shows the last ~36 s and slides along with now.
  const followRef = useRef(true);
  const windowed = isLive && !brush && range > WINDOW && followRef.current;
  const span = brush ? Math.max(1, brush[1] - brush[0]) : windowed ? WINDOW : range;
  const from = brush ? brush[0] : windowed ? Math.max(0, at + WINDOW * 0.08 - WINDOW) : 0;
  const shownRef = useRef([range, from, span]);
  const targetRef = useRef([range, from, span]);
  targetRef.current = [range, from, span];
  const rafRef = useRef(0);
  const lastFrameRef = useRef(0);
  const firstRef = useRef(true);
  const draggingRef = useRef(false);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const apply = (v: number[]) => {
      shownRef.current = v;
      root.style.setProperty("--ui-tcnc-range", String(v[0]));
      root.style.setProperty("--ui-tcnc-from", String(v[1]));
      root.style.setProperty("--ui-tcnc-span", String(v[2]));
    };
    if (firstRef.current || reducedMotion() || draggingRef.current || document.hidden) {
      firstRef.current = false;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      apply(targetRef.current);
      return;
    }
    // If frames stop (a background tab), jump to the target instead of freezing mid-way.
    const stall = window.setTimeout(() => {
      if (!rafRef.current || performance.now() - lastFrameRef.current < 500) return;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      apply(targetRef.current);
    }, 600);
    const cleanup = () => window.clearTimeout(stall);
    if (rafRef.current && performance.now() - lastFrameRef.current < 400) return cleanup;
    cancelAnimationFrame(rafRef.current);
    let prev = performance.now();
    lastFrameRef.current = prev;
    const step = (t: number) => {
      lastFrameRef.current = performance.now();
      const k = 1 - Math.exp(-Math.max(0, t - prev) / 110);
      prev = t;
      const cur = shownRef.current;
      const target = targetRef.current;
      const next = cur.map((v, i) => v + (target[i] - v) * k);
      const done = next.every((v, i) => Math.abs(v - target[i]) < Math.max(1, target[i] / 4e3));
      apply(done ? target : next);
      rafRef.current = done ? 0 : requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return cleanup;
  }, [range, from, span]);
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // Overview lanes: each call keeps its lane while it fits; a running call holds its lane open.
  const laneRef = useRef(new Map<string, number>());
  const lanes: number[] = [];
  const laneGap = range / 160;
  const byFirst = [...items].sort((a, b) => a.first - b.first || a.i - b.i);
  const laneOf = new Map<string, number>();
  for (const it of byFirst) {
    let lane = laneRef.current.get(it.c.id);
    if (lane === undefined || (lanes[lane] ?? -Infinity) > it.first) {
      lane = lanes.findIndex((end) => end <= it.first);
      if (lane < 0) lane = lanes.length;
      laneRef.current.set(it.c.id, lane);
    }
    lanes[lane] = it.running ? Infinity : Math.max(lanes[lane] ?? 0, it.end + laneGap);
    laneOf.set(it.c.id, lane);
  }
  if (laneRef.current.size > items.length * 2 + 64) for (const id of [...laneRef.current.keys()]) if (!laneOf.has(id)) laneRef.current.delete(id);
  const laneCount = Math.max(4, lanes.length);

  useLayoutEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const ro = new ResizeObserver(() => setStripWidth(strip.offsetWidth));
    ro.observe(strip);
    return () => ro.disconnect();
  }, []);

  // Brushing a time range on the overview strip.
  const dragRef = useRef<{ mode: "new" | "a" | "b" | "move"; x0: number; t0: number; was: [number, number] | null } | null>(null);
  const timeAt = (x: number) => {
    const r = stripRef.current!.getBoundingClientRect();
    return clamp((x - r.left) / Math.max(1, r.width), 0, 1) * shownRef.current[0];
  };
  const pxPerMs = () => (stripRef.current?.getBoundingClientRect().width ?? 1) / Math.max(1, shownRef.current[0]);
  const minSpan = range / 60;
  const onStripDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as Element).closest("button")) return;
    const t = timeAt(e.clientX);
    const near = 8 / pxPerMs();
    let mode: "new" | "a" | "b" | "move" = "new";
    if (brush && Math.abs(t - brush[0]) <= near) mode = "a";
    else if (brush && Math.abs(t - brush[1]) <= near) mode = "b";
    else if (brush && t > brush[0] && t < brush[1]) mode = "move";
    dragRef.current = { mode, x0: e.clientX, t0: t, was: brush };
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onStripMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const t = timeAt(e.clientX);
    const total = shownRef.current[0];
    if (drag.mode === "new") {
      if (Math.abs(e.clientX - drag.x0) < 4) return;
      setBrush([Math.min(drag.t0, t), Math.max(drag.t0, t)]);
    } else if (drag.mode === "move" && drag.was) {
      const width = drag.was[1] - drag.was[0];
      // Never past the start, even if the range is wider than the axis (upstream could go negative).
      const a = Math.max(0, clamp(drag.was[0] + (t - drag.t0), 0, total - width));
      setBrush([a, a + width]);
    } else if (drag.was) {
      const [a, b] = drag.mode === "a" ? [t, drag.was[1]] : [drag.was[0], t];
      setBrush([Math.min(a, b), Math.max(a, b)]);
    }
  };
  const onStripUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    draggingRef.current = false;
    if (!drag) return;
    if (drag.mode === "new" && Math.abs(e.clientX - drag.x0) < 4) return setBrush(null);
    setBrush((b) => (b && b[1] - b[0] < minSpan ? [b[0], Math.min(shownRef.current[0], b[0] + minSpan)] : b));
  };
  const onStripKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const stepMs = range / 50;
    if (e.key === "Escape" || e.key === "Backspace" || e.key === "Delete") {
      if (!brush) return;
      e.preventDefault();
      return setBrush(null);
    }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const dir = e.key === "ArrowLeft" ? -1 : 1;
    const cur = brush ?? [0, range / 5];
    if (!brush) return setBrush(cur as [number, number]);
    if (e.shiftKey) return setBrush([cur[0], clamp(cur[1] + dir * stepMs, cur[0] + minSpan, Math.max(range, cur[0] + minSpan))]);
    const width = cur[1] - cur[0];
    const a = Math.max(0, clamp(cur[0] + dir * stepMs, 0, range - width));
    setBrush([a, a + width]);
  };

  // The open call – controlled or not.
  const [innerOpen, setInnerOpen] = useState<string | null>(defaultOpenId);
  const open = openId === undefined ? innerOpen : openId;
  const openItem = open ? items.find((it) => it.c.id === open) : undefined;
  const setOpen = (id: string | null) => {
    setInnerOpen(id);
    onOpenChange?.(id, id ? calls.find((c) => c.id === id) : undefined);
  };
  const [tab, setTab] = useState<TabId>("request");
  // The panel stays a moment after closing, so it can slide out.
  const [closing, setClosing] = useState<Item | null>(null);
  const prevOpenRef = useRef<Item | undefined>(undefined);
  useLayoutEffect(() => {
    const prev = prevOpenRef.current;
    prevOpenRef.current = openItem;
    if (prev && !openItem && !reducedMotion()) {
      setClosing(prev);
      const t = window.setTimeout(() => setClosing(null), 180);
      return () => window.clearTimeout(t);
    }
    if (openItem) setClosing(null);
  }, [openItem?.c.id]);
  const panelItem = openItem ?? closing ?? undefined;
  const [wide, setWide] = useState(true);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver(() => setWide(root.offsetWidth > 480));
    ro.observe(root);
    return () => ro.disconnect();
  }, []);

  // Following the newest call: stick to the bottom unless the reader scrolled up; count what arrived meanwhile.
  const [scrollTop, setScrollTop] = useState(0);
  const atBottomRef = useRef(true);
  const holdUntilRef = useRef(0);
  const [fresh, setFresh] = useState<string[]>([]);
  const isAtBottom = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight < ROW / 2;
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setScrollTop(el.scrollTop);
    const bottom = isAtBottom(el);
    if (performance.now() < holdUntilRef.current && !bottom) return;
    atBottomRef.current = bottom;
    if (bottom) setFresh((f) => (f.length ? [] : f));
  };
  const toBottom = (smooth: boolean) => {
    const el = scrollRef.current;
    if (!el) return;
    holdUntilRef.current = performance.now() + 700;
    atBottomRef.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
    setFresh([]);
  };
  const seenRef = useRef<Set<string> | null>(null);
  const arrivedRef = useRef(new Map<string, number>());
  const mountedAtRef = useRef(0);
  const ids = calls.map((c) => c.id);
  // A separator that can't occur in ids, so ["a1","2"] and ["a","12"] give different keys
  const idsKey = ids.join("\u0000");
  useLayoutEffect(() => {
    if (!seenRef.current) {
      seenRef.current = new Set(ids);
      mountedAtRef.current = performance.now();
      if (inOrder) toBottom(false);
      return;
    }
    const added = ids.filter((id) => !seenRef.current!.has(id));
    seenRef.current = new Set(ids);
    if (!added.length) return;
    const t = performance.now();
    for (const id of added) arrivedRef.current.set(id, t);
    for (const [id, when] of arrivedRef.current) if (t - when > 2e3) arrivedRef.current.delete(id);
    const shown = added.filter((id) => sorted.some((it) => it.c.id === id));
    if (shown.length && inOrder && scrollRef.current) {
      if (atBottomRef.current && !prevOpenRef.current) toBottom(true);
      else setFresh((f) => [...f, ...shown.filter((id) => !f.includes(id))]);
    }
  }, [idsKey]);
  // A new filter, search, range or sort starts from the top – or from the bottom in run order.
  const viewKey = `${filter}|${needle}|${brush ? "b" : ""}|${sort.key}${sort.dir}`;
  const viewKeyRef = useRef(viewKey);
  useLayoutEffect(() => {
    if (viewKeyRef.current === viewKey) return;
    viewKeyRef.current = viewKey;
    setFresh([]);
    const el = scrollRef.current;
    if (!el) return;
    if (inOrder) toBottom(false);
    else {
      atBottomRef.current = false;
      el.scrollTop = 0;
    }
  });
  const inOrderRef = useRef(inOrder);
  inOrderRef.current = inOrder;
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let height = el.clientHeight;
    const ro = new ResizeObserver(() => {
      if (el.clientHeight !== height && atBottomRef.current && inOrderRef.current) el.scrollTop = el.scrollHeight;
      height = el.clientHeight;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  followRef.current = atBottomRef.current && inOrder;

  // Virtual rows: only the ones in view (plus a margin) are drawn, plus the focusable one.
  const total = sorted.length;
  const firstShown = Math.max(0, Math.floor(scrollTop / ROW) - 6);
  const lastShown = Math.min(total, Math.ceil((scrollTop + rowCount * ROW) / ROW) + 6);
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeIndex = sorted.findIndex((it) => it.c.id === activeId);
  const cursor = activeIndex >= 0 ? activeIndex : clamp(Math.ceil(scrollTop / ROW), 0, Math.max(0, sorted.length - 1));
  const focusId = sorted[cursor]?.c.id;
  const focusNextRef = useRef<string | null>(null);
  const reveal = (index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const top = index * ROW;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + ROW > el.scrollTop + el.clientHeight) el.scrollTop = top + ROW - el.clientHeight;
    setScrollTop(el.scrollTop);
  };
  const moveTo = (index: number) => {
    if (!sorted.length) return;
    const it = sorted[clamp(index, 0, sorted.length - 1)];
    setActiveId(it.c.id);
    reveal(sorted.indexOf(it));
    focusNextRef.current = it.c.id;
    if (openItem) setOpen(it.c.id);
  };
  useLayoutEffect(() => {
    const id = focusNextRef.current;
    if (!id) return;
    const el = rowEls.current.get(id);
    if (!el) return;
    focusNextRef.current = null;
    el.focus({ preventScroll: true });
  });
  const toggleRow = (id: string) => {
    setActiveId(id);
    setOpen(open === id ? null : id);
  };
  const closeTo = (id: string) => {
    setOpen(null);
    const index = sorted.findIndex((it) => it.c.id === id);
    if (index < 0) return;
    setActiveId(id);
    reveal(index);
    focusNextRef.current = id;
  };
  // On a narrow list, Enter moves focus into the details (they cover the list).
  const focusTabRef = useRef(false);
  useEffect(() => {
    if (!focusTabRef.current || !openItem) return;
    focusTabRef.current = false;
    panelRef.current?.querySelector<HTMLElement>("[role='tab'][aria-selected='true']")?.focus();
  });
  const handlersRef = useRef<RowHandlers | null>(null);
  handlersRef.current = {
    click: (id) => toggleRow(id),
    focus: (id) => setActiveId(id),
    key: (e, id) => {
      if (e.target !== e.currentTarget) return;
      const index = sorted.findIndex((it) => it.c.id === id);
      const page = rowCount - 1;
      const keys: Record<string, () => void> = {
        ArrowDown: () => moveTo(index + 1),
        ArrowUp: () => moveTo(index - 1),
        PageDown: () => moveTo(index + page),
        PageUp: () => moveTo(index - page),
        Home: () => moveTo(0),
        End: () => moveTo(sorted.length - 1),
        Enter: () => {
          if (!wide && open !== id) focusTabRef.current = true;
          toggleRow(id);
        },
        " ": () => toggleRow(id),
        Escape: () => {
          if (open) setOpen(null);
        },
      };
      if (keys[e.key]) {
        e.preventDefault();
        keys[e.key]();
      }
    },
    el: (id, el) => {
      if (el) rowEls.current.set(id, el);
      else rowEls.current.delete(id);
    },
  };
  const visible = sorted.slice(firstShown, lastShown);
  if (focusId && cursor < firstShown) visible.unshift(sorted[cursor]);
  if (focusId && cursor >= lastShown) visible.push(sorted[cursor]);
  const sinceMount = performance.now() - mountedAtRef.current;
  // Rows stagger in on the first render; a call that just arrived slides in; others don't animate.
  const enterDelay = (it: Item, n: number) => {
    if (!seenRef.current || sinceMount < 50) return Math.min(360, n * 22);
    const when = arrivedRef.current.get(it.c.id);
    return when !== undefined && performance.now() - when < 900 ? 0 : undefined;
  };

  const failedAll = items.filter((it) => it.failed).length;
  const tokensAll = items.reduce((s, it) => s + it.tokens, 0);
  const tokensShown = filtered.reduce((s, it) => s + it.tokens, 0);
  const narrowed = filtered.length !== items.length;
  const elapsed = isLive ? at : Math.max(0, ...items.map((it) => it.end)) - Math.min(0, ...items.map((it) => it.first));
  const failedShown = narrowed ? filtered.filter((it) => it.failed).length : failedAll;
  const stats: { id: string; icon: ReactNode; text: string; unit?: string; bad?: boolean; live?: boolean }[] = [
    {
      id: "calls",
      icon: <CallsIcon />,
      text: narrowed ? `${filtered.length.toLocaleString("en-US")}/${items.length.toLocaleString("en-US")}` : items.length.toLocaleString("en-US"),
      unit: items.length === 1 ? "call" : "calls",
    },
    { id: "failed", icon: <FailedIcon />, text: `${failedShown.toLocaleString("en-US")} failed`, bad: failedShown > 0 },
    { id: "tokens", icon: <TokensIcon />, text: formatCount(narrowed ? tokensShown : tokensAll), unit: "tokens" },
    { id: "time", icon: <ClockIcon />, text: formatDuration(elapsed), live: isLive },
  ];

  const renderPanel = (it: Item) => {
    const c = it.c;
    const agent = who(c.agent);
    const tries = (c.retries ?? []).filter((r) => num(r.start) !== undefined);
    const request = bodyText(c.request);
    const response = bodyText(c.response);
    const lastLabel = c.kind === "llm" ? "Streaming" : "Tool exec";
    const phases = [
      { id: "queued", label: "Queued", ms: it.q, at: it.start },
      ...(c.kind === "llm" ? [{ id: "waiting", label: "Waiting (TTFT)", ms: it.w, at: it.start + it.q }] : []),
      { id: c.kind === "llm" ? "streaming" : "exec", label: lastLabel, ms: it.rest, at: it.start + it.q + it.w },
    ];
    const whole = Math.max(1, it.dur);
    const rate = c.kind === "llm" && it.rest > 300 && pos(c.tokensOut) > 0 ? Math.round(pos(c.tokensOut) / (it.rest / SEC)) : undefined;
    const meta = [c.kind === "llm" ? "LLM call" : "Tool call", agent.name, c.code === undefined ? undefined : String(c.code), formatDuration(it.dur)].filter(Boolean).join(" · ");
    const onTabKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
      const index = TABS.findIndex((t) => t.id === tab);
      const next = e.key === "ArrowRight" ? index + 1 : e.key === "ArrowLeft" ? index - 1 : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : null;
      if (next === null) return;
      e.preventDefault();
      const id = TABS[(next + TABS.length) % TABS.length].id;
      setTab(id);
      panelRef.current?.querySelector<HTMLElement>(`#${uid}-tab-${id}`)?.focus();
    };
    const attempts = [
      ...tries.map((t) => ({ start: t.start, duration: pos(t.duration), code: t.code, error: t.error, last: false })),
      { start: it.start, duration: it.dur, code: c.code, error: c.status === "failed" ? c.error : undefined, last: true },
    ];
    return (
      <div
        ref={panelRef}
        className="ui-tcnc__panel"
        role="region"
        aria-label={`${callName(c)} details`}
        data-closing={openItem ? undefined : ""}
        // A closing panel is on its way out: keep it out of the tab order (upstream left it focusable).
        inert={!openItem}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            closeTo(c.id);
          }
        }}
      >
        <div className="ui-tcnc__panel-head">
          <span className="ui-tcnc__icon ui-tcnc__icon--lg">
            {c.icon ?? (c.kind === "llm" ? <Mark id={c.agent} color={agent.color} busy={it.running} /> : <span className="ui-tcnc__swatch" data-kind={c.kind} />)}
          </span>
          <span className="ui-tcnc__panel-who">
            <span className="ui-tcnc__panel-name" dir="auto" title={callName(c)}>
              {callName(c)}
              {c.detail && (
                <span>
                  {" "}
                  {c.detail}
                </span>
              )}
            </span>
            <span className="ui-tcnc__panel-meta">{meta}</span>
          </span>
          <span className="ui-tcnc__pill" data-status={c.status}>
            {STATUS[c.status]}
          </span>
          <button type="button" className="ui-tcnc__close" aria-label="Close details" onClick={() => closeTo(c.id)}>
            <CloseIcon />
          </button>
        </div>
        <div className="ui-tcnc__tabs" role="tablist" aria-label="Call details">
          {TABS.map((t) => (
            <button
              id={`${uid}-tab-${t.id}`}
              type="button"
              role="tab"
              className="ui-tcnc__seg"
              aria-selected={tab === t.id}
              aria-controls={`${uid}-tabpanel`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={onTabKey}
              key={t.id}
            >
              {t.label}
              {t.id === "retries" && tries.length > 0 && <span className="ui-tcnc__count">{tries.length}</span>}
            </button>
          ))}
        </div>
        <div className="ui-tcnc__panel-body" id={`${uid}-tabpanel`} role="tabpanel" aria-labelledby={`${uid}-tab-${tab}`} key={`${c.id}-${tab}`}>
          {tab === "request" &&
            (request ? (
              <Code text={request} label="Request" />
            ) : (
              <p className="ui-tcnc__empty-note">{c.status === "queued" ? "Not sent yet – the call is queued." : "No request body."}</p>
            ))}
          {tab === "response" &&
            (c.status === "failed" ? (
              <>
                {c.error && (
                  <p className="ui-tcnc__error" dir="auto">
                    {c.error}
                  </p>
                )}
                {response ? (
                  <Code text={response} label="Response" bad />
                ) : (
                  !c.error && <p className="ui-tcnc__empty-note">The call failed without a response.</p>
                )}
              </>
            ) : response ? (
              <Code text={response} label="Response" />
            ) : (
              <p className="ui-tcnc__empty-note">{it.running ? "Waiting for the response…" : "No response body."}</p>
            ))}
          {tab === "timing" && (
            <div className="ui-tcnc__timing">
              <span className="ui-tcnc__timing-start">
                Started at +{formatDuration(it.start)}
                {" into the run"}
              </span>
              {phases.map((p) => (
                <div className="ui-tcnc__phase" data-phase={p.id} data-kind={c.kind} data-status={c.status} key={p.id}>
                  <span className="ui-tcnc__phase-label">{p.label}</span>
                  <span className="ui-tcnc__phase-track">
                    <span className="ui-tcnc__phase-bar" style={{ "--a": (p.at - it.start) / whole, "--b": p.ms / whole } as Vars} />
                  </span>
                  <span className="ui-tcnc__phase-ms">
                    <span
                      className="ui-tcnc__amount"
                      data-live={it.running && p.ms === phases[phases.length - 1].ms && p.id === phases[phases.length - 1].id ? "" : undefined}
                    >
                      {formatDuration(p.ms)}
                    </span>
                  </span>
                </div>
              ))}
              <div className="ui-tcnc__phase ui-tcnc__phase--total">
                <span className="ui-tcnc__phase-label">Total</span>
                <span className="ui-tcnc__phase-note">
                  {c.kind === "llm" && it.tokens > 0
                    ? `${formatCount(c.tokensIn)} in · ${formatCount(c.tokensOut)} out${rate ? ` · ${formatCount(rate)} tok/s` : ""}`
                    : c.kind === "tool" && num(c.bytes) !== undefined
                      ? formatBytes(c.bytes)
                      : ""}
                </span>
                <span className="ui-tcnc__phase-ms">{formatDuration(it.dur)}</span>
              </div>
            </div>
          )}
          {tab === "retries" &&
            (tries.length ? (
              <ol className="ui-tcnc__tries">
                {attempts.map((a, i, list) => {
                  const next = list[i + 1];
                  const waited = next ? next.start - (a.start + a.duration) : 0;
                  const bad = !a.last || c.status === "failed";
                  return (
                    <li key={i}>
                      <span className="ui-tcnc__try-n">{i + 1}</span>
                      <span className="ui-tcnc__try-main">
                        <span className="ui-tcnc__try-line">
                          <span className="ui-tcnc__badge" data-state={bad ? (a.last ? "failed" : "retried") : "ok"}>
                            {a.code ?? (bad ? "Error" : a.last && it.running ? "…" : "OK")}
                          </span>
                          <span className="ui-tcnc__try-what" dir="auto">
                            {a.error ?? (a.last ? (it.running ? "In flight" : c.status === "failed" ? "Failed" : "Went through") : "Failed")}
                          </span>
                        </span>
                        <span className="ui-tcnc__try-when">
                          +{formatDuration(a.start)}
                          {" · took "}
                          {formatDuration(a.duration)}
                          {waited > 0 ? ` · waited ${formatDuration(waited)}` : ""}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="ui-tcnc__empty-note">No retries – it went through on the first try.</p>
            ))}
        </div>
      </div>
    );
  };

  const tickEls = ticks.map((t) => (
    <span className="ui-tcnc__tick" style={{ "--v": t } as Vars} key={t}>
      <span>{formatTick(t)}</span>
    </span>
  ));
  const head = (key: SortKey | null, label: string, col?: string) => {
    if (!key)
      return (
        <span className="ui-tcnc__th" role="columnheader" data-col={col}>
          {label}
        </span>
      );
    const on = sort.key === key;
    return (
      <span className="ui-tcnc__th" role="columnheader" data-col={col} aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
        <button type="button" className="ui-tcnc__sort" data-on={on ? "" : undefined} data-dir={sort.dir === 1 ? "up" : "down"} onClick={() => toggleSort(key)}>
          {label}
          <ChevronIcon />
        </button>
      </span>
    );
  };

  return (
    <div
      ref={rootRef}
      className={["ui-tcnc", className].filter(Boolean).join(" ")}
      data-live={isLive ? "" : undefined}
      data-panel={openItem ? "" : undefined}
      style={{ "--ui-tcnc-at": at, "--ui-tcnc-rows": rowCount } as Vars}
    >
      <div className="ui-tcnc__toolbar">
        <div
          className="ui-tcnc__filters"
          role="radiogroup"
          aria-label="Show"
          onKeyDown={(e) => {
            const index = FILTERS.findIndex((f) => f.id === filter);
            const next =
              e.key === "ArrowRight" || e.key === "ArrowDown" ? index + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? index - 1 : null;
            if (next === null) return;
            e.preventDefault();
            const id = FILTERS[(next + FILTERS.length) % FILTERS.length].id;
            setFilter(id);
            e.currentTarget.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus();
          }}
        >
          {FILTERS.map((f) => (
            <button
              type="button"
              role="radio"
              data-id={f.id}
              className="ui-tcnc__seg"
              aria-checked={filter === f.id}
              tabIndex={filter === f.id ? 0 : -1}
              onClick={() => setFilter(f.id)}
              key={f.id}
            >
              {f.label}
              <span className="ui-tcnc__count">{counts[f.id].toLocaleString("en-US")}</span>
            </button>
          ))}
        </div>
        <label className="ui-tcnc__search">
          <SearchIcon />
          <input
            type="search"
            placeholder="Filter calls"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter calls by name or agent"
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault();
                setQuery("");
              }
            }}
          />
          {query && (
            <button type="button" className="ui-tcnc__clear" aria-label="Clear filter" onClick={() => setQuery("")}>
              <CloseIcon size={12} />
            </button>
          )}
        </label>
      </div>
      <div className="ui-tcnc__overview">
        <div
          ref={stripRef}
          className="ui-tcnc__strip"
          role="group"
          tabIndex={0}
          aria-label={
            brush
              ? `Time range ${formatTick(brush[0])} to ${formatTick(brush[1])} – arrows move it, Shift arrows resize it, Escape clears it`
              : "Timeline – drag to pick a time range, or press an arrow key"
          }
          data-brush={brush ? "" : undefined}
          onPointerDown={onStripDown}
          onPointerMove={onStripMove}
          onPointerUp={onStripUp}
          onPointerCancel={onStripUp}
          onKeyDown={onStripKey}
        >
          <div className="ui-tcnc__bins" aria-hidden="true">
            {tickEls}
            {byFirst.map((it) => (
              <span
                className="ui-tcnc__line"
                data-kind={it.c.kind}
                data-status={it.failed ? "failed" : it.running ? "running" : undefined}
                style={{ "--s": it.first, "--w": it.end - it.first, "--l": laneOf.get(it.c.id) ?? 0, "--n": laneCount } as Vars}
                key={it.c.id}
              />
            ))}
            {windowed && <span className="ui-tcnc__window" />}
            {isLive && <span className="ui-tcnc__now" />}
          </div>
          {brush && (
            <>
              <span className="ui-tcnc__shade" data-side="a" style={{ "--a": brush[0], "--b": brush[1] } as Vars} aria-hidden="true" />
              <span className="ui-tcnc__shade" data-side="b" style={{ "--a": brush[0], "--b": brush[1] } as Vars} aria-hidden="true" />
              <span className="ui-tcnc__brush" style={{ "--a": brush[0], "--b": brush[1] } as Vars} aria-hidden="true">
                <span className="ui-tcnc__grip" data-side="a" />
                <span className="ui-tcnc__grip" data-side="b" />
              </span>
            </>
          )}
        </div>
        {brush && (
          <button type="button" className="ui-tcnc__chip" onClick={() => setBrush(null)} aria-label={`Clear time range ${formatTick(brush[0])} to ${formatTick(brush[1])}`}>
            <span>
              {formatTick(brush[0])}
              {" – "}
              {formatTick(brush[1])}
            </span>
            <span className="ui-tcnc__chip-x">
              Clear
              <CloseIcon size={11} />
            </span>
          </button>
        )}
      </div>
      <div className="ui-tcnc__body">
        <div className="ui-tcnc__grid" role="treegrid" aria-label={title} aria-rowcount={total + 1} aria-colcount={6}>
          <div className="ui-tcnc__head" role="row" aria-rowindex={1}>
            <span className="ui-tcnc__th" role="columnheader" aria-label="Status" />
            {head("name", "Name")}
            {head(null, "Agent", "agent")}
            {head("size", "Size", "size")}
            {head("time", "Time", "time")}
            <span className="ui-tcnc__th ui-tcnc__th--wf" role="columnheader" aria-sort={sort.key === "start" ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
              <button
                type="button"
                className="ui-tcnc__sort"
                data-on={sort.key === "start" ? "" : undefined}
                data-dir={sort.dir === 1 ? "up" : "down"}
                onClick={() => toggleSort("start")}
                aria-describedby={`${uid}-legend`}
              >
                Waterfall
                <ChevronIcon />
              </button>
            </span>
          </div>
          <div ref={scrollRef} className="ui-tcnc__scroll" role="rowgroup" onScroll={onScroll}>
            <div className="ui-tcnc__rows" style={{ height: total * ROW }}>
              {visible.map((it) => {
                const index = sorted.indexOf(it);
                return (
                  <Row
                    it={it}
                    index={index}
                    who={who(it.c.agent)}
                    open={open === it.c.id}
                    focusable={focusId === it.c.id}
                    enter={enterDelay(it, index - firstShown)}
                    on={handlersRef}
                    key={it.c.id}
                  />
                );
              })}
            </div>
            {total === 0 && (
              <div className="ui-tcnc__empty">
                {items.length === 0 ? (
                  <>
                    <b>No calls yet</b>
                    <span>Calls show up here as the agents make them.</span>
                  </>
                ) : (
                  <>
                    <b>No calls match</b>
                    <button
                      type="button"
                      className="ui-tcnc__button"
                      onClick={() => {
                        setFilter("all");
                        setQuery("");
                        setBrush(null);
                      }}
                    >
                      Clear filters
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        <span className="ui-tcnc__legend" id={`${uid}-legend`} role="tooltip">
          <span data-phase="queued">Queued</span>
          <span data-phase="waiting">Waiting / TTFT</span>
          <span data-phase="streaming">Streaming</span>
          <span data-phase="exec">Tool exec</span>
          <span data-phase="error">Failed</span>
        </span>
        {fresh.length > 0 && !openItem && (
          <button type="button" className="ui-tcnc__new" onClick={() => toBottom(true)}>
            <DownIcon />
            {fresh.length.toLocaleString("en-US")}
            {" new"}
          </button>
        )}
        {panelItem && renderPanel(panelItem)}
      </div>
      <div className="ui-tcnc__foot">
        {/* The visible summary isn't a live region (its clock ticks every 100 ms); only the counts are announced. */}
        <span
          aria-live="polite"
          style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}
        >
          {stats
            .filter((s) => s.id === "calls" || s.id === "failed")
            .map((s) => `${s.text}${s.unit ? ` ${s.unit}` : ""}`)
            .join(", ")}
        </span>
        <span className="ui-tcnc__summary">
          {stats.map((s) => (
            <span className="ui-tcnc__stat" data-bad={s.bad ? "" : undefined} key={s.id}>
              {s.icon}
              <span className={s.live ? "ui-tcnc__amount" : undefined} data-live={s.live ? "" : undefined}>
                {s.text}
                {s.unit && (
                  <span className="ui-tcnc__unit">
                    {" "}
                    {s.unit}
                  </span>
                )}
              </span>
            </span>
          ))}
        </span>
        {isLive && (
          <span className="ui-tcnc__pill ui-tcnc__live" data-status="running" title="Live">
            <span className="ui-tcnc__pulse" aria-hidden="true" />
            <span className="ui-tcnc__live-label">Live</span>
          </span>
        )}
      </div>
    </div>
  );
}

export default ToolCallsNetwork;
