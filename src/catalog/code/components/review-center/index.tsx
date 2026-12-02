/* Adapted from Affect UI (components/review-center-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. Icons: Hugeicons Free (MIT). */
"use client";

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import "./index.css";

/* eslint-disable react-hooks/exhaustive-deps -- kept 1:1 with upstream: effects keyed on the current item id and per-render layout effects */

/*
 * Review Center – a review queue for what agents produced: the queue on the left (risk first, then oldest, with
 * waiting times against a service level), the current item on the right (agent, why, the proposal with flagged
 * spans that explain themselves) and single-key actions: A approve, E edit, R reject (1–4 reason), S skip, Z undo.
 */

export type ReviewRisk = "high" | "medium" | "low";

/** A span the agent is unsure about – marked in the text, with the agent's note on hover, focus or F */
export type ReviewFlag = { text: string; note: string; source?: string };

/** A string, or an array of strings and flagged spans */
export type ReviewText = string | (string | ReviewFlag)[];

export type ReviewField = { label: string; value: ReviewText };

export type ReviewSource = { label: string; href?: string; icon?: ReactNode };

export type ReviewFile = {
  path: string;
  added?: number;
  removed?: number;
  /** A unified diff – lines starting with "@@", "+", "-" or " " */
  diff?: ReviewText;
  /** The first line number of the diff (default 1) */
  start?: number;
};

export type ReviewStep = { title: ReviewText; tool?: string; icon?: ReactNode; detail?: ReviewText };

export type ReviewItem = {
  id: string;
  title: string;
  agent: string;
  model?: string;
  icon?: ReactNode;
  type: string;
  risk: ReviewRisk;
  /** 0–1 – below lowConfidence the item counts as Unsure */
  confidence: number;
  /** When the item started waiting – epoch ms or a Date */
  createdAt: number | Date;
  reasoning?: string;
  fields?: ReviewField[];
  body?: ReviewText;
  bodyLabel?: string;
  format?: "text" | "code";
  files?: ReviewFile[];
  steps?: ReviewStep[];
  sources?: ReviewSource[];
};

export type ReviewResult = {
  decision: "approved" | "rejected";
  reason?: string;
  /** The edited body – only when the reviewer changed it */
  text?: string;
  /** Edited fields by label – only those the reviewer changed */
  fields?: Record<string, string>;
};

export type ReviewFilter = "all" | "high" | "unsure";

export type ReviewCenterHandle = {
  approve: () => void;
  reject: (reason?: string) => void;
  edit: () => void;
  setDraft: (value: string, field?: string) => void;
  save: () => void;
  cancel: () => void;
  skip: () => void;
  next: () => void;
  previous: () => void;
  undo: () => void;
  peek: (index: number | null) => void;
  select: (id: string) => void;
};

export type ReviewCenterProps = {
  items: ReviewItem[];
  onDecide?: (item: ReviewItem, result: ReviewResult) => void;
  onUndo?: (item: ReviewItem, result: ReviewResult) => void;
  onSkip?: (item: ReviewItem) => void;
  /** How many were reviewed before – the header counts on from here */
  reviewed?: number;
  /** The total in the header (default reviewed + waiting) */
  total?: number;
  /** How long an item may wait, in ms – amber at 75%, red past it */
  sla?: number;
  /** The clock (epoch ms) – defaults to the real one, ticking every 10s */
  now?: number;
  lowConfidence?: number;
  reasons?: string[];
  order?: "risk" | "oldest" | "given";
  filter?: ReviewFilter;
  defaultFilter?: ReviewFilter;
  onFilterChange?: (filter: ReviewFilter) => void;
  onCurrentChange?: (item: ReviewItem | undefined) => void;
  title?: string;
  ref?: Ref<ReviewCenterHandle>;
  className?: string;
};

type Sla = "near" | "over" | undefined;
type Draft = Record<string, string>;
type Decided = { item: ReviewItem; result: ReviewResult; delay: number };
type Leaving = { item: ReviewItem; index: number; result?: ReviewResult; delay: number; key: number };
type Enter = { kind: "first" | "new" | "in"; delay: number };
type Outgoing = { item: ReviewItem; result: ReviewResult; draft: Draft; delay: number; key: number; dir: ReviewResult["decision"] };
type Toast = { text: string; decision: ReviewResult["decision"]; key: number };
type EnterMode = "first" | "down" | "up" | "decide" | "fade";
type Mode = "view" | "edit" | "reject";

const RISK: Record<ReviewRisk, { label: string; rank: number }> = {
  high: { label: "High risk", rank: 0 },
  medium: { label: "Medium risk", rank: 1 },
  low: { label: "Low risk", rank: 2 },
};
const REASONS = ["Wrong info", "Tone", "Not allowed", "Other"];
/** How long a decided row shows its check before it closes up */
const DECIDE_MS = 180;
/** How long a row takes to close up */
const LEAVE_MS = 300;
/** How long the undo chip stays */
const UNDO_MS = 6000;

const flag = (on: unknown) => (on ? "" : undefined);
const toTime = (at: number | Date) => {
  const t = typeof at == "number" ? at : at.getTime();
  return Number.isFinite(t) ? t : Infinity;
};
const formatWait = (ms: number) => {
  if (!Number.isFinite(ms)) return "";
  const m = Math.floor(Math.max(0, ms) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? (m % 60 ? `${h}h ${m % 60}m` : `${h}h`) : `${Math.floor(h / 24)}d`;
};
const toParts = (text: ReviewText | undefined): (string | ReviewFlag)[] =>
  text === undefined ? [] : typeof text == "string" ? [text] : text;
const plainText = (text: ReviewText | undefined) =>
  toParts(text)
    .map((part) => (typeof part == "string" ? part : part.text))
    .join("");
const countFlags = (text: ReviewText | undefined) => toParts(text).filter((part) => typeof part != "string").length;
const formatConfidence = (c: number) =>
  Number.isFinite(c) ? `${Math.round(Math.max(0, Math.min(1, c)) * 100)}%` : "unknown";
const initialOf = (name: string) => (name.match(/[\p{L}\p{N}]/u)?.[0] ?? "?").toUpperCase();
const numberFormat = new Intl.NumberFormat("en");
/** Splits `next` into [same start, the changed middle, same end] compared with `prev` */
const diffSplit = (prev: string, next: string) => {
  let a = 0;
  while (a < prev.length && a < next.length && prev[a] === next[a]) a++;
  let b = 0;
  while (b < prev.length - a && b < next.length - a && prev[prev.length - 1 - b] === next[next.length - 1 - b]) b++;
  return [next.slice(0, a), next.slice(a, next.length - b), next.slice(next.length - b)];
};
/** Splits text parts into lines, keeping flags on the line they sit on */
const splitLines = (parts: (string | ReviewFlag)[]) => {
  const lines: (string | ReviewFlag)[][] = [[]];
  for (const part of parts) {
    if (typeof part != "string") {
      lines[lines.length - 1].push(part);
      continue;
    }
    part.split("\n").forEach((line, i) => {
      if (i) lines.push([]);
      if (line) lines[lines.length - 1].push(line);
    });
  }
  return lines;
};
/** Every text of an item that can hold flags, in reading order */
const proposalParts = (item: ReviewItem): (ReviewText | undefined)[] => [
  ...(item.fields ?? []).map((field) => field.value),
  item.body,
  ...(item.files ?? []).map((file) => file.diff),
  ...(item.steps ?? []).flatMap((step) => [step.title, step.detail]),
];
const TOKEN_RE =
  /(\/\/.*|--\s.*|"[^"]*"|'[^']*'|`[^`]*`|\b(?:const|let|var|return|if|else|await|async|function|export|import|from|new|throw|for|of|in|try|catch|null|undefined|true|false|SELECT|FROM|WHERE|UPDATE|SET|ALTER|TABLE|ADD|DROP|COLUMN|CREATE|INDEX|ON|NOT|NULL|DEFAULT|BEGIN|COMMIT|AND|IS)\b|\b[a-z_]\w*(?=\()|\b[A-Z][A-Za-z]+\b)/;
const KEYWORD_RE =
  /^(?:const|let|var|return|if|else|await|async|function|export|import|from|new|throw|for|of|in|try|catch|null|undefined|true|false|[A-Z]{2,})$/;
const highlight = (code: string) =>
  code.split(TOKEN_RE).map((token, i) => {
    if (i % 2 == 0 || !token) return token;
    const tok = /^(\/\/|--)/.test(token)
      ? "com"
      : /^["'`]/.test(token)
        ? "str"
        : KEYWORD_RE.test(token)
          ? "kw"
          : /^[A-Z]/.test(token)
            ? "type"
            : "fn";
    return (
      <span key={i} data-tok={tok}>
        {token}
      </span>
    );
  });
const reducedMotion = () => typeof window < "u" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M5 14L8.5 17.5L19 6.5"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    />
  </svg>
);
const XIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M18 6L6.00081 17.9992M17.9992 18L6 6.00085"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    />
  </svg>
);
const EditIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M16.4249 4.60509L17.4149 3.6151C18.2351 2.79497 19.5648 2.79497 20.3849 3.6151C21.205 4.43524 21.205 5.76493 20.3849 6.58507L19.3949 7.57506M16.4249 4.60509L9.76558 11.2644C9.25807 11.772 8.89804 12.4078 8.72397 13.1041L8 16L10.8959 15.276C11.5922 15.102 12.228 14.7419 12.7356 14.2344L19.3949 7.57506M16.4249 4.60509L19.3949 7.57506"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth="1.6"
    />
    <path
      d="M18.9999 13.5C18.9999 16.7875 18.9999 18.4312 18.092 19.5376C17.9258 19.7401 17.7401 19.9258 17.5375 20.092C16.4312 21 14.7874 21 11.4999 21H11C7.22876 21 5.34316 21 4.17159 19.8284C3.00003 18.6569 3 16.7712 3 13V12.5C3 9.21252 3 7.56879 3.90794 6.46244C4.07417 6.2599 4.2599 6.07417 4.46244 5.90794C5.56879 5 7.21252 5 10.5 5"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
    />
  </svg>
);
const ChevronIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    />
  </svg>
);
const WarnIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    />
    <path d="M12 9V13" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    <path d="M12 16.8V17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
  </svg>
);
const UndoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M3 12C3 16.9706 7.02944 21 12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C8.79275 3 5.97733 4.67765 4.38341 7.20327M3.29339 3.00076L3.46556 5.05452C3.58958 6.53384 3.65159 7.27349 4.13359 7.68914C4.61559 8.10479 5.32673 8.03185 6.74899 7.88595L8.79339 7.67625"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    />
  </svg>
);
const LinkIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M9.14339 10.691L9.35031 10.4841C11.329 8.50532 14.5372 8.50532 16.5159 10.4841C18.4947 12.4628 18.4947 15.671 16.5159 17.6497L13.6497 20.5159C11.671 22.4947 8.46279 22.4947 6.48405 20.5159C4.50532 18.5372 4.50532 15.329 6.48405 13.3503L6.9484 12.886"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="2"
    />
    <path
      d="M17.0516 11.114L17.5159 10.6497C19.4947 8.67095 19.4947 5.46279 17.5159 3.48405C15.5372 1.50532 12.329 1.50532 10.3503 3.48405L7.48405 6.35031C5.50532 8.32904 5.50532 11.5372 7.48405 13.5159C9.46279 15.4947 12.671 15.4947 14.6497 13.5159L14.8566 13.309"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="2"
    />
  </svg>
);
const ReviewMark = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M18.9905 19H19M18.9905 19C18.3678 19.6175 17.2393 19.4637 16.4479 19.4637C15.4765 19.4637 15.0087 19.6537 14.3154 20.347C13.7251 20.9374 12.9337 22 12 22C11.0663 22 10.2749 20.9374 9.68457 20.347C8.99128 19.6537 8.52349 19.4637 7.55206 19.4637C6.76068 19.4637 5.63218 19.6175 5.00949 19C4.38181 18.3776 4.53628 17.2444 4.53628 16.4479C4.53628 15.4414 4.31616 14.9786 3.59938 14.2618C2.53314 13.1956 2.00002 12.6624 2 12C2.00001 11.3375 2.53312 10.8044 3.59935 9.73817C4.2392 9.09832 4.53628 8.46428 4.53628 7.55206C4.53628 6.76065 4.38249 5.63214 5 5.00944C5.62243 4.38178 6.7556 4.53626 7.55208 4.53626C8.46427 4.53626 9.09832 4.2392 9.73815 3.59937C10.8044 2.53312 11.3375 2 12 2C12.6625 2 13.1956 2.53312 14.2618 3.59937C14.9015 4.23907 15.5355 4.53626 16.4479 4.53626C17.2393 4.53626 18.3679 4.38247 18.9906 5C19.6182 5.62243 19.4637 6.75559 19.4637 7.55206C19.4637 8.55858 19.6839 9.02137 20.4006 9.73817C21.4669 10.8044 22 11.3375 22 12C22 12.6624 21.4669 13.1956 20.4006 14.2618C19.6838 14.9786 19.4637 15.4414 19.4637 16.4479C19.4637 17.2444 19.6182 18.3776 18.9905 19Z"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path
      d="M9 12.8929C9 12.8929 10.2 13.5447 10.8 14.5C10.8 14.5 12.6 10.75 15 9.5"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
    />
  </svg>
);
const renderAvatar = (item: ReviewItem) => (
  <span className="ui-rvcc__avatar" data-logo={flag(item.icon)} aria-hidden="true">
    {item.icon ?? initialOf(item.agent)}
  </span>
);
type QueueRowProps = {
  it: ReviewItem;
  ghost?: Leaving;
  current: boolean;
  focusable: boolean;
  enter?: Enter;
  wait: string;
  sla: Sla;
  skipped: boolean;
  onPick: (id: string) => void;
  setEl: (id: string, el: HTMLButtonElement | null) => void;
};

const QueueRow = memo(function QueueRow({
  it: item,
  ghost,
  current,
  focusable,
  enter,
  wait,
  sla,
  skipped,
  onPick,
  setEl,
}: QueueRowProps) {
  const decision = ghost?.result?.decision;
  return (
    <li
      className="ui-rvcc__item"
      data-enter={enter?.kind}
      data-leaving={flag(ghost)}
      data-decision={decision}
      style={{ "--d": `${ghost ? ghost.delay : (enter?.delay ?? 0)}ms` } as CSSProperties}
    >
      <button
        ref={ghost ? undefined : (el) => setEl(item.id, el)}
        type="button"
        className="ui-rvcc__row"
        data-risk={item.risk}
        aria-current={current ? "true" : undefined}
        aria-label={`${item.title}. ${item.type}, ${RISK[item.risk].label.toLowerCase()}, ${formatConfidence(item.confidence)} confidence${wait ? (wait === "now" ? ", just in" : `, waiting ${wait}`) : ""}${skipped ? ", skipped" : ""}`}
        tabIndex={focusable ? 0 : -1}
        onClick={() => !ghost && onPick(item.id)}
      >
        {renderAvatar(item)}
        <span className="ui-rvcc__row-main">
          <span className="ui-rvcc__row-top">
            <span className="ui-rvcc__row-title" dir="auto" title={item.title}>
              {item.title}
            </span>
            {decision ? (
              <span className="ui-rvcc__row-done" data-decision={decision} aria-hidden="true">
                {decision === "rejected" ? <XIcon /> : <CheckIcon />}
              </span>
            ) : (
              <span className="ui-rvcc__wait" data-sla={sla}>
                {wait}
              </span>
            )}
          </span>
          <span className="ui-rvcc__row-meta">
            <span className="ui-rvcc__tag" dir="auto" title={item.type}>
              {item.type}
            </span>
            {skipped && <span className="ui-rvcc__skipped">· skipped</span>}
          </span>
        </span>
      </button>
    </li>
  );
});
const FILTERS: { id: ReviewFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "high", label: "High risk" },
  { id: "unsure", label: "Unsure" },
];

type ButtonOptions = { primary?: boolean; danger?: boolean; disabled?: boolean };
type FlagCounter = { n: number };

export function ReviewCenter({
  items,
  onDecide,
  onUndo,
  onSkip,
  reviewed = 0,
  total,
  sla = 1800000,
  now,
  lowConfidence = 0.7,
  reasons = REASONS,
  order = "risk",
  filter: filterProp,
  defaultFilter = "all",
  onFilterChange,
  onCurrentChange,
  title = "Review center",
  ref,
  className,
}: ReviewCenterProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const rowEls = useRef(new Map<string, HTMLButtonElement>());
  const flagEls = useRef(new Map<number, HTMLElement>());
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // The clock – the real one ticks every 10s unless `now` is passed.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    if (now !== undefined) return;
    const timer = window.setInterval(() => setClock(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, [now]);
  const nowMs = now ?? clock;
  const slaOf = (item: ReviewItem): Sla => {
    const waited = nowMs - toTime(item.createdAt);
    return waited >= sla ? "over" : waited >= sla * 0.75 ? "near" : undefined;
  };

  const [filterState, setFilterState] = useState<ReviewFilter>(defaultFilter);
  const filter = filterProp ?? filterState;
  const [decided, setDecided] = useState<Record<string, Decided>>({});
  const [history, setHistory] = useState<string[][]>([]);
  const [skipped, setSkipped] = useState<Record<string, boolean>>({});
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("view");
  const [draft, setDraft] = useState<Draft>({});
  const [peek, setPeek] = useState<number | null>(null);
  const [hoverFlag, setHoverFlag] = useState<number | null>(null);
  const [outgoing, setOutgoing] = useState<Outgoing | null>(null);
  const [pressed, setPressed] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const queue = (
    order === "given"
      ? items
      : [...items].sort(
          (a, b) =>
            (order === "risk" ? RISK[a.risk].rank - RISK[b.risk].rank : 0) || toTime(a.createdAt) - toTime(b.createdAt),
        )
  ).filter((item) => !decided[item.id]);
  const matches = (item: ReviewItem, f: ReviewFilter) =>
    f === "all" || (f === "high" ? item.risk === "high" : item.confidence < lowConfidence);
  const visible = queue.filter((item) => matches(item, filter));
  const visibleIds = new Set(visible.map((item) => item.id));
  const counts: Record<ReviewFilter, number> = {
    all: queue.length,
    high: queue.filter((item) => matches(item, "high")).length,
    unsure: queue.filter((item) => matches(item, "unsure")).length,
  };
  const done = reviewed + Object.keys(decided).length;
  const totalCount = Math.max(total ?? done + queue.length, done);
  const oldest = queue.reduce<ReviewItem | undefined>(
    (a, b) => (!a || toTime(b.createdAt) < toTime(a.createdAt) ? b : a),
    undefined,
  );

  // The current item: the picked one while it's visible, else the one now at the last position.
  const lastIndex = useRef(0);
  const foundIndex = visible.findIndex((item) => item.id === currentId);
  const index = foundIndex >= 0 ? foundIndex : Math.min(lastIndex.current, visible.length - 1);
  const current = index >= 0 ? visible[index] : undefined;
  const flagCount = current ? proposalParts(current).reduce((n, text) => n + countFlags(text), 0) : 0;

  // How the next item enters (slides down/up, follows a decision, fades) – fixed once per item.
  const nextEnter = useRef<EnterMode | null>("first");
  const enterRef = useRef<{ id?: string; mode: EnterMode }>({ mode: "first" });
  if (current?.id !== enterRef.current.id) {
    enterRef.current = { id: current?.id, mode: nextEnter.current ?? "down" };
    nextEnter.current = null;
  }
  useLayoutEffect(() => {
    lastIndex.current = Math.max(0, index);
    if (current && current.id !== currentId) setCurrentId(current.id);
  });

  const onCurrentRef = useRef(onCurrentChange);
  onCurrentRef.current = onCurrentChange;
  useEffect(() => onCurrentRef.current?.(current), [current?.id]);
  useLayoutEffect(() => {
    setMode("view");
    setPeek(null);
    setHoverFlag(null);
    setDraft({});
    if (stageRef.current) stageRef.current.scrollTop = 0;
  }, [current?.id]);

  // Rows that just left the visible queue stay as ghosts while they close up.
  const [leaving, setLeaving] = useState<Leaving[]>([]);
  const prevVisible = useRef<ReviewItem[]>([]);
  useLayoutEffect(() => {
    const prev = prevVisible.current;
    prevVisible.current = visible;
    const gone = prev.map((item, i) => ({ item, i })).filter((entry) => !visibleIds.has(entry.item.id));
    if (!gone.length || reducedMotion()) return;
    const key = performance.now();
    const next: Leaving[] = gone.map((entry) => ({
      item: entry.item,
      index: entry.i,
      result: decided[entry.item.id]?.result,
      delay: decided[entry.item.id]?.delay ?? 0,
      key,
    }));
    setLeaving((list) => [...list.filter((g) => !next.some((n) => n.item.id === g.item.id)), ...next]);
    const longest = Math.max(...next.map((g) => g.delay + (g.result ? DECIDE_MS : 0) + LEAVE_MS));
    later(() => setLeaving((list) => list.filter((g) => g.key !== key)), longest + 80);
  });
  const rows: { item: ReviewItem; ghost?: Leaving }[] = visible.map((item) => ({ item }));
  for (const g of [...leaving].filter((g) => !visibleIds.has(g.item.id)).sort((a, b) => a.index - b.index))
    rows.splice(Math.min(g.index, rows.length), 0, { item: g.item, ghost: g });

  // How each row enters: staggered on mount, highlighted when new, plain when it comes back.
  const seen = useRef(new Set<string>());
  const mounted = useRef(false);
  const enterMap = useRef(new Map<string, Enter>());
  let enterCount = 0;
  for (const item of visible) {
    if (enterMap.current.has(item.id)) continue;
    const kind = mounted.current ? (seen.current.has(item.id) ? "in" : "new") : "first";
    enterMap.current.set(item.id, {
      kind,
      delay: Math.min(420, kind === "first" ? 80 + enterCount++ * 50 : enterCount++ * 30),
    });
  }
  useLayoutEffect(() => {
    mounted.current = true;
    for (const item of items) seen.current.add(item.id);
    for (const key of [...enterMap.current.keys()]) if (!visibleIds.has(key)) enterMap.current.delete(key);
  });

  // When the focused row or field goes away, the focus moves to the next item instead of getting lost.
  const focusIntent = useRef<"row" | "root" | null>(null);
  const rememberFocus = () => {
    const active = document.activeElement;
    focusIntent.current = listRef.current?.contains(active) ? "row" : rootRef.current?.contains(active) ? "root" : null;
  };
  useLayoutEffect(() => {
    const intent = focusIntent.current;
    if (!intent) return;
    focusIntent.current = null;
    const root = rootRef.current;
    const active = document.activeElement;
    if (intent === "row" && current) rowEls.current.get(current.id)?.focus({ preventScroll: true });
    else if (!root?.contains(active) || active === document.body) root?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => {
    const list = listRef.current;
    const row = current ? rowEls.current.get(current.id)?.parentElement : undefined;
    if (!list || !row || list.scrollHeight <= list.clientHeight) return;
    const top = row.offsetTop - 6;
    const bottom = row.offsetTop + row.offsetHeight + 6;
    const behavior = reducedMotion() ? "auto" : "smooth";
    if (top < list.scrollTop) list.scrollTo({ top, behavior });
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTo({ top: bottom - list.clientHeight, behavior });
  }, [current?.id]);

  const press = (name: string) => {
    setPressed(name);
    later(() => setPressed((p) => (p === name ? null : p)), 220);
  };
  const announce = (text: string) => setAnnouncement(text);

  const decide = (list: ReviewItem[], result: ReviewResult) => {
    if (!list.length) return;
    rememberFocus();
    const added: Record<string, Decided> = {};
    list.forEach((item) => (added[item.id] = { item, result, delay: 0 }));
    setDecided((d) => ({ ...d, ...added }));
    setHistory((h) => [...h.slice(-19), list.map((item) => item.id)]);
    if (current && added[current.id] && !reducedMotion()) {
      const key = performance.now();
      const delay = added[current.id].delay;
      nextEnter.current = "decide";
      setOutgoing({ item: current, result, draft: { ...draft }, delay, key, dir: result.decision });
      later(() => setOutgoing((o) => (o?.key === key ? null : o)), delay + DECIDE_MS + LEAVE_MS + 100);
    } else if (current && added[current.id]) nextEnter.current = "fade";
    setMode("view");
    setPeek(null);
    const verb = result.decision === "approved" ? "Approved" : "Rejected";
    const edited = result.text !== undefined || result.fields !== undefined;
    const text =
      list.length > 1
        ? `${list.length} approved`
        : `${verb}${edited ? " with edits" : result.reason ? ` · ${result.reason}` : ""}`;
    const key = performance.now();
    setToast({ text, decision: result.decision, key });
    later(() => setToast((t) => (t?.key === key ? null : t)), UNDO_MS);
    announce(
      `${list.length > 1 ? `${list.length} items approved` : `${verb}: ${list[0].title}${result.reason ? `, ${result.reason}` : ""}`}. ${done + list.length} of ${totalCount} reviewed.`,
    );
    for (const item of list) onDecide?.(item, result);
  };

  const approve = () => {
    if (!current) return;
    if (mode === "edit") return save();
    press("approve");
    decide([current], { decision: "approved" });
  };
  const toggleReject = () => {
    if (!current) return;
    press("reject");
    setMode(mode === "reject" ? "view" : "reject");
  };
  const rejectWith = (reason: string) => {
    if (!current) return;
    press(`reason:${reason}`);
    decide([current], { decision: "rejected", reason });
  };
  const draftFrom = (item: ReviewItem) => {
    const d: Draft = {};
    for (const field of item.fields ?? []) d[`field:${field.label}`] = plainText(field.value);
    if (item.body !== undefined) d.body = plainText(item.body);
    return d;
  };
  const startEdit = (focus = true) => {
    if (!current) return;
    press("edit");
    if (mode === "edit") return;
    setDraft(draftFrom(current));
    setMode("edit");
    setPeek(null);
    if (focus)
      requestAnimationFrame(() =>
        (textareaRef.current ?? rootRef.current?.querySelector<HTMLElement>(".ui-rvcc__input"))?.focus({
          preventScroll: true,
        }),
      );
  };
  const save = () => {
    if (!current || mode !== "edit") return;
    press("save");
    const original = draftFrom(current);
    const result: ReviewResult = { decision: "approved" };
    if (draft.body !== undefined && draft.body !== original.body) result.text = draft.body;
    const fields: Record<string, string> = {};
    for (const field of current.fields ?? []) {
      const key = `field:${field.label}`;
      if (draft[key] !== undefined && draft[key] !== original[key]) fields[field.label] = draft[key];
    }
    if (Object.keys(fields).length) result.fields = fields;
    decide([current], result);
  };
  const cancel = () => {
    if (mode === "view") return;
    rememberFocus();
    setMode("view");
    setDraft({});
  };
  const move = (step: number) => {
    if (visible.length < 2 || !current) return;
    rememberFocus();
    const next = (index + step + visible.length) % visible.length;
    nextEnter.current = step > 0 ? "down" : "up";
    setCurrentId(visible[next].id);
  };
  const skip = () => {
    if (!current) return;
    press("skip");
    setSkipped((s) => ({ ...s, [current.id]: true }));
    onSkip?.(current);
    announce(`Skipped: ${current.title}`);
    move(1);
  };
  const changeFilter = (next: ReviewFilter) => {
    nextEnter.current = "fade";
    setFilterState(next);
    onFilterChange?.(next);
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    rememberFocus();
    press("undo");
    const back = last.map((itemId) => decided[itemId]).filter(Boolean);
    setDecided((d) => {
      const next = { ...d };
      for (const itemId of last) delete next[itemId];
      return next;
    });
    setHistory((h) => h.slice(0, -1));
    setToast(null);
    if (back[0]) {
      nextEnter.current = "up";
      setCurrentId(back[0].item.id);
      if (!matches(back[0].item, filter)) changeFilter("all");
    }
    announce(`Undone – ${back.length > 1 ? `${back.length} items are` : `${back[0]?.item.title} is`} back in the queue.`);
    for (const entry of back) onUndo?.(entry.item, entry.result);
  };
  const cycleFlag = () => {
    if (flagCount) setPeek((p) => (p === null ? 0 : p + 1 >= flagCount ? null : p + 1));
  };
  const select = (itemId: string) => {
    const i = visible.findIndex((item) => item.id === itemId);
    if (i < 0 || i === index) return;
    nextEnter.current = i > index ? "down" : "up";
    setCurrentId(itemId);
  };
  const selectRef = useRef(select);
  selectRef.current = select;
  const onPick = useCallback((itemId: string) => selectRef.current(itemId), []);
  const setRowEl = useCallback((itemId: string, el: HTMLButtonElement | null) => {
    if (el) rowEls.current.set(itemId, el);
    else rowEls.current.delete(itemId);
  }, []);

  useImperativeHandle(ref, () => ({
    approve,
    reject: (reason?: string) => (reason ? rejectWith(reason) : toggleReject()),
    edit: () => startEdit(false),
    setDraft: (value: string, field?: string) => setDraft((d) => ({ ...d, [field ? `field:${field}` : "body"]: value })),
    save,
    cancel,
    skip,
    next: () => move(1),
    previous: () => move(-1),
    undo,
    peek: (i: number | null) => setPeek(i),
    select,
  }));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.nativeEvent.isComposing) return;
    const typing = (e.target as HTMLElement).closest("textarea, input, select, [contenteditable='true']");
    const mod = e.metaKey || e.ctrlKey;
    const run = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    if (mode === "edit" && mod && e.key === "Enter") return run(save);
    if (e.key === "Escape") return mode === "view" ? (peek === null ? undefined : run(() => setPeek(null))) : run(cancel);
    if (typing || e.altKey) return;
    if (mod) {
      if (e.key.toLowerCase() === "z" && !e.shiftKey) run(undo);
      return;
    }
    if (mode === "reject") {
      const n = Number(e.key);
      if (n >= 1 && n <= reasons.length) return run(() => rejectWith(reasons[n - 1]));
    }
    const action = (
      {
        a: approve,
        e: () => startEdit(),
        r: toggleReject,
        s: skip,
        j: () => move(1),
        arrowdown: () => move(1),
        k: () => move(-1),
        arrowup: () => move(-1),
        f: cycleFlag,
        z: undo,
        u: undo,
      } as Record<string, (() => void) | undefined>
    )[e.key.toLowerCase()];
    if (action) run(action);
  };

  // The agent's note for the hovered, focused or peeked flag, placed under (or above) its span.
  const activeFlag = hoverFlag ?? peek;
  const activeNote =
    current && activeFlag !== null
      ? proposalParts(current)
          .flatMap((text) => toParts(text))
          .filter((part): part is ReviewFlag => typeof part != "string")[activeFlag]
      : undefined;
  const tipId = `${id}-tip`;
  useLayoutEffect(() => {
    const tip = tipRef.current;
    const stage = stageRef.current;
    const span = activeFlag === null ? undefined : flagEls.current.get(activeFlag);
    if (!tip || !stage || !span) return;
    const box = stage.getBoundingClientRect();
    const scale = stage.offsetWidth ? box.width / stage.offsetWidth : 1;
    const rects = span.getClientRects();
    const first = rects[0] ?? span.getBoundingClientRect();
    const last = rects[rects.length - 1] ?? first;
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const top = (first.top - box.top) / scale + stage.scrollTop;
    const bottom = (last.bottom - box.top) / scale + stage.scrollTop;
    const center = (first.left + first.width / 2 - box.left) / scale;
    const above = !(bottom + 8 + h <= stage.scrollTop + stage.clientHeight - 4) && top - h - 8 >= stage.scrollTop + 4;
    const left = Math.max(10, Math.min(center - w / 2, stage.offsetWidth - w - 10));
    tip.style.top = `${above ? top - h - 8 : bottom + 8}px`;
    tip.style.left = `${left}px`;
    tip.style.setProperty("--x", `${center - left}px`);
    tip.dataset.side = above ? "above" : "below";
  });

  // Narrow (queue on top): the stage glides to each item's height.
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (!narrow) {
      stage.style.height = "";
      return;
    }
    const fit = () => {
      const h = detailRef.current?.offsetHeight ?? 0;
      const ghost =
        outgoing && performance.now() - outgoing.key < outgoing.delay + DECIDE_MS ? (ghostRef.current?.offsetHeight ?? 0) : 0;
      stage.style.height = `${Math.max(h, ghost)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (detailRef.current) ro.observe(detailRef.current);
    const timer = outgoing
      ? window.setTimeout(fit, Math.max(0, outgoing.key + outgoing.delay + DECIDE_MS - performance.now()) + 10)
      : 0;
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
    };
  });
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver(() => setNarrow(root.clientWidth - 8 < 640));
    ro.observe(root);
    return () => ro.disconnect();
  }, []);

  /** Text with its flags; `code` renders a unified diff with line numbers and a light syntax tint */
  const renderParts = (text: ReviewText | undefined, live: boolean, counter: FlagCounter, format?: "code", start = 1) => {
    const parts = toParts(text);
    const mark = (part: ReviewFlag, key: number) => {
      const n = counter.n++;
      const on = live && activeFlag === n;
      return (
        <mark
          key={key}
          ref={
            live
              ? (el) => {
                  if (el) flagEls.current.set(n, el);
                  else flagEls.current.delete(n);
                }
              : undefined
          }
          className="ui-rvcc__flag"
          data-on={flag(on)}
          tabIndex={live ? 0 : -1}
          aria-describedby={on ? tipId : undefined}
          aria-label={`${part.text} – the agent is unsure`}
          onMouseEnter={live ? () => setHoverFlag(n) : undefined}
          onMouseLeave={live ? () => setHoverFlag((f) => (f === n ? null : f)) : undefined}
          onFocus={live ? () => setPeek(n) : undefined}
          onBlur={live ? () => setPeek((p) => (p === n ? null : p)) : undefined}
        >
          {part.text}
        </mark>
      );
    };
    const inline = (list: (string | ReviewFlag)[], tint = false) =>
      list.map((part, i) => (typeof part == "string" ? <span key={i}>{tint ? highlight(part) : part}</span> : mark(part, i)));
    if (format !== "code") return inline(parts);
    let oldLine = start;
    let newLine = start;
    return splitLines(parts).map((line, i) => {
      const head = line[0];
      const raw = typeof head == "string" ? head : "";
      if (raw.startsWith("@@")) {
        const hunk = /-(\d+)(?:,\d+)? \+(\d+)/.exec(raw);
        if (hunk) {
          oldLine = Number(hunk[1]);
          newLine = Number(hunk[2]);
        }
        return (
          <span key={i} className="ui-rvcc__hunk">
            {raw}
          </span>
        );
      }
      const kind = raw.startsWith("+") ? "add" : raw.startsWith("-") ? "del" : "ctx";
      const rest = typeof head == "string" ? [head.slice(1), ...line.slice(1)] : line;
      let number: number;
      if (kind === "add") number = newLine++;
      else if (kind === "del") number = oldLine++;
      else {
        oldLine++;
        number = newLine++;
      }
      return (
        <span key={i} className="ui-rvcc__line" data-diff={kind}>
          <span className="ui-rvcc__ln">
            {kind !== "ctx" && <span className="ui-rvcc__sign">{kind === "add" ? "+" : "−"}</span>}
            {number}
          </span>
          <span className="ui-rvcc__src">{rest.length ? inline(rest, true) : "​"}</span>
        </span>
      );
    });
  };
  /** `next` with what changed from `prev` marked as inserted */
  const renderIns = (prev: string, next: string) => {
    const [same, changed, end] = diffSplit(prev, next);
    return (
      <>
        {same}
        {changed && <ins className="ui-rvcc__ins">{changed}</ins>}
        {end}
      </>
    );
  };
  /** The item on the right – or, with `out`, the decided one fading away */
  const renderDetail = (item: ReviewItem, out?: Outgoing) => {
    const live = !out;
    const counter: FlagCounter = { n: 0 };
    const editing = live && mode === "edit";
    const outDraft = out?.draft ?? {};
    const original: Draft = out ? draftFrom(item) : {};
    const decision = out?.result.decision;
    const bodyEdited = !!out && outDraft.body !== undefined && outDraft.body !== original.body;
    return (
      <div
        key={out ? `out-${out.key}` : item.id}
        ref={out ? ghostRef : detailRef}
        className="ui-rvcc__detail"
        data-ghost={flag(out)}
        data-decision={decision}
        data-enter={out ? undefined : enterRef.current.mode}
        aria-hidden={out ? true : undefined}
        style={{ "--d": `${out?.delay ?? outgoing?.delay ?? 0}ms` } as CSSProperties}
      >
        <div className="ui-rvcc__who">
          {renderAvatar(item)}
          <div className="ui-rvcc__meta">
            <span className="ui-rvcc__name">
              <span className="ui-rvcc__agent" dir="auto" title={item.agent}>
                {item.agent}
              </span>
              {item.risk !== "low" && (
                <span className="ui-rvcc__risk" data-risk={item.risk}>
                  {RISK[item.risk].label}
                </span>
              )}
            </span>
            {item.model && (
              <span className="ui-rvcc__model" title={item.model}>
                {item.model}
              </span>
            )}
          </div>
        </div>
        <div className="ui-rvcc__ask">
          <h3 className="ui-rvcc__title" dir="auto">
            {item.title}
          </h3>
        </div>
        {item.reasoning && (
          <p className="ui-rvcc__why" dir="auto">
            <b>{"Why "}</b>
            {item.reasoning}
          </p>
        )}
        <section className="ui-rvcc__proposal" data-editing={flag(editing)} aria-label={`Proposal: ${item.type}`}>
          {!!item.fields?.length && (
            <dl className="ui-rvcc__fields">
              {item.fields.map((field, i) => {
                const key = `field:${field.label}`;
                return (
                  <div key={`${field.label}-${i}`}>
                    <dt>{field.label}</dt>
                    <dd dir="auto" title={editing ? undefined : plainText(field.value)}>
                      {editing ? (
                        <input
                          className="ui-rvcc__input"
                          value={draft[key] ?? ""}
                          aria-label={field.label}
                          onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                        />
                      ) : out && outDraft[key] !== undefined && outDraft[key] !== original[key] ? (
                        renderIns(original[key], outDraft[key])
                      ) : (
                        renderParts(field.value, live, counter)
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
          {item.body !== undefined && (
            <div className="ui-rvcc__body" data-format={item.format}>
              {item.bodyLabel && <span className="ui-rvcc__body-label">{item.bodyLabel}</span>}
              {editing ? (
                <div className="ui-rvcc__editor">
                  <div className="ui-rvcc__mirror" aria-hidden="true">
                    {renderIns(plainText(item.body), draft.body ?? "")}
                    {"​"}
                  </div>
                  <textarea
                    ref={textareaRef}
                    value={draft.body ?? ""}
                    aria-label={item.bodyLabel ?? "Proposal"}
                    spellCheck={false}
                    onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
                  />
                </div>
              ) : item.format === "code" && !bodyEdited ? (
                <div className="ui-rvcc__code">
                  <div className="ui-rvcc__diff">{renderParts(item.body, live, counter, "code")}</div>
                </div>
              ) : (
                <p className="ui-rvcc__text" dir="auto">
                  {bodyEdited ? renderIns(original.body, outDraft.body) : renderParts(item.body, live, counter)}
                </p>
              )}
            </div>
          )}
          {!!item.files?.length && (
            <div className="ui-rvcc__code">
              {item.files.map((file, i) => (
                <div key={`${file.path}-${i}`} className="ui-rvcc__file">
                  <div className="ui-rvcc__file-head">
                    <span className="ui-rvcc__path" title={file.path}>
                      {file.path.includes("/") && (
                        <span className="ui-rvcc__dir">{file.path.slice(0, file.path.lastIndexOf("/") + 1)}</span>
                      )}
                      {file.path.slice(file.path.lastIndexOf("/") + 1)}
                    </span>
                    {file.added !== undefined && (
                      <span className="ui-rvcc__count-add">+{numberFormat.format(file.added)}</span>
                    )}
                    {file.removed !== undefined && (
                      <span className="ui-rvcc__count-del">−{numberFormat.format(file.removed)}</span>
                    )}
                  </div>
                  {file.diff !== undefined && (
                    <div className="ui-rvcc__diff">{renderParts(file.diff, live, counter, "code", file.start ?? 1)}</div>
                  )}
                </div>
              ))}
            </div>
          )}
          {!!item.steps?.length && (
            <ol className="ui-rvcc__steps">
              {item.steps.map((step, i) => (
                <li key={i} className="ui-rvcc__step" data-flagged={flag(countFlags(step.title) + countFlags(step.detail))}>
                  <span className="ui-rvcc__step-n" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="ui-rvcc__step-main">
                    <span className="ui-rvcc__step-title" dir="auto">
                      {renderParts(step.title, live, counter)}
                    </span>
                    {step.tool && (
                      <span className="ui-rvcc__step-tool" title={step.tool}>
                        {step.icon && <span className="ui-rvcc__source-icon">{step.icon}</span>}
                        <span className="ui-rvcc__source-label">{step.tool}</span>
                      </span>
                    )}
                    {step.detail !== undefined && (
                      <span className="ui-rvcc__step-detail" dir="auto">
                        {renderParts(step.detail, live, counter)}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
        {!!item.sources?.length && (
          <div className="ui-rvcc__foot">
            <ul className="ui-rvcc__sources" aria-label="Sources">
              {item.sources.map((source, i) => {
                const inner = (
                  <>
                    <span className="ui-rvcc__source-icon">{source.icon ?? <LinkIcon />}</span>
                    <span className="ui-rvcc__source-label" dir="auto">
                      {source.label}
                    </span>
                  </>
                );
                return (
                  <li key={`${source.label}-${i}`} title={source.label}>
                    {source.href && live ? (
                      <a className="ui-rvcc__source" href={source.href} target="_blank" rel="noreferrer">
                        {inner}
                      </a>
                    ) : (
                      <span className="ui-rvcc__source">{inner}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  };
  const actionButton = (
    name: string,
    label: string,
    icon: ReactNode,
    key: string,
    onClick: () => void,
    options: ButtonOptions = {},
  ) => (
    <button
      type="button"
      className="ui-rvcc__btn"
      data-primary={flag(options.primary)}
      data-danger={flag(options.danger)}
      data-pressed={flag(pressed === name)}
      data-tone={options.danger ? "rejected" : options.primary ? "approved" : undefined}
      disabled={options.disabled}
      aria-keyshortcuts={key.length === 1 ? key.toUpperCase() : undefined}
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
      <kbd className="ui-rvcc__kbd">{key}</kbd>
    </button>
  );

  const showTip = !!activeNote && mode !== "edit";
  const progress = totalCount ? done / totalCount : 0;
  const empty = !current;

  return (
    <div
      ref={rootRef}
      className={["ui-rvcc", className].filter(Boolean).join(" ")}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onMouseDown={(e) => {
        // A click on plain content keeps the shortcuts working.
        if (!(e.target as HTMLElement).closest("button, a, input, textarea, mark"))
          requestAnimationFrame(() => rootRef.current?.focus({ preventScroll: true }));
      }}
    >
      <header className="ui-rvcc__head">
        <span className="ui-rvcc__mark">
          <ReviewMark />
        </span>
        <span className="ui-rvcc__heading" title={title}>
          {title}
        </span>
        <span className="ui-rvcc__progress">
          <span className="ui-rvcc__track" data-live={flag(queue.length)} aria-hidden="true">
            <span className="ui-rvcc__fill" style={{ width: `${progress * 100}%` }} />
          </span>
          <span className="ui-rvcc__count">
            <b key={done}>{numberFormat.format(done)}</b>
            {" of "}
            {numberFormat.format(totalCount)}
            {" reviewed"}
          </span>
        </span>
        {oldest && (
          <span className="ui-rvcc__oldest">
            {"oldest "}
            <b data-sla={slaOf(oldest)}>{formatWait(nowMs - toTime(oldest.createdAt))}</b>
          </span>
        )}
        {toast && (
          <div key={toast.key} className="ui-rvcc__undo" data-decision={toast.decision}>
            <span className="ui-rvcc__undo-text">
              {toast.decision === "rejected" ? <XIcon /> : <CheckIcon />}
              {toast.text}
            </span>
            <button
              type="button"
              className="ui-rvcc__undo-btn"
              data-pressed={flag(pressed === "undo")}
              onClick={undo}
              aria-keyshortcuts="Z"
            >
              <UndoIcon />
              Undo<kbd className="ui-rvcc__kbd">Z</kbd>
            </button>
          </div>
        )}
      </header>
      <div className="ui-rvcc__card" data-narrow={flag(narrow)}>
        <div className="ui-rvcc__queue">
          <div className="ui-rvcc__queue-head">
            <div className="ui-rvcc__filters" role="group" aria-label="Filter the queue">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="ui-rvcc__filter"
                  aria-pressed={filter === f.id}
                  onClick={() => changeFilter(f.id)}
                >
                  {f.label}
                  <span className="ui-rvcc__filter-count">{numberFormat.format(counts[f.id])}</span>
                </button>
              ))}
            </div>
          </div>
          <ul ref={listRef} className="ui-rvcc__list" aria-label="Queue">
            {rows.map(({ item, ghost }) => (
              <QueueRow
                key={ghost ? `${item.id}~out` : item.id}
                it={item}
                ghost={ghost}
                current={!ghost && current?.id === item.id}
                focusable={!ghost && (current?.id === item.id || (!current && item === visible[0]))}
                enter={ghost ? undefined : enterMap.current.get(item.id)}
                wait={formatWait(nowMs - toTime(item.createdAt))}
                sla={slaOf(item)}
                skipped={!!skipped[item.id]}
                onPick={onPick}
                setEl={setRowEl}
              />
            ))}
            {!rows.length && (
              <li className="ui-rvcc__none">{queue.length ? "Nothing matches this filter" : "Nothing waiting"}</li>
            )}
          </ul>
        </div>
        <div className="ui-rvcc__main">
          <div ref={stageRef} className="ui-rvcc__stage">
            {outgoing && renderDetail(outgoing.item, outgoing)}
            {current ? (
              renderDetail(current)
            ) : (
              <div
                ref={detailRef}
                className="ui-rvcc__empty"
                data-after={flag(outgoing)}
                style={{ "--d": `${outgoing?.delay ?? 0}ms` } as CSSProperties}
              >
                <span className="ui-rvcc__empty-mark">
                  <ReviewMark size={22} />
                </span>
                <b>{queue.length ? "Nothing matches this filter" : "All caught up"}</b>
                <span>
                  {queue.length
                    ? `${numberFormat.format(queue.length)} more in the queue under All`
                    : `${numberFormat.format(done)} of ${numberFormat.format(totalCount)} reviewed – new items from your agents show up here`}
                </span>
              </div>
            )}
            {showTip && activeNote && (
              <div key={activeFlag} ref={tipRef} id={tipId} role="tooltip" className="ui-rvcc__tip">
                <span className="ui-rvcc__tip-head">
                  <WarnIcon />
                  Agent&apos;s note
                </span>
                <p>{activeNote.note}</p>
                {activeNote.source && <span className="ui-rvcc__tip-source">{activeNote.source}</span>}
              </div>
            )}
          </div>
          <div className="ui-rvcc__actions" data-mode={mode}>
            {mode === "view" && (
              <div key="view" className="ui-rvcc__btns">
                {actionButton("approve", "Approve", <CheckIcon />, "A", approve, { primary: true, disabled: empty })}
                {actionButton("edit", "Edit", <EditIcon />, "E", () => startEdit(), {
                  disabled: empty || (!current?.body && !current?.fields?.length),
                })}
                {actionButton("reject", "Reject", <XIcon />, "R", toggleReject, { disabled: empty, danger: true })}
                {actionButton("skip", "Skip", <ChevronIcon />, "S", skip, { disabled: visible.length < 2 })}
              </div>
            )}
            {mode === "reject" && (
              <div key="reject" className="ui-rvcc__btns" role="group" aria-label="Why reject it?">
                <span className="ui-rvcc__why-label">Why?</span>
                {reasons.map((reason, i) => (
                  <button
                    key={reason}
                    type="button"
                    className="ui-rvcc__reason"
                    data-pressed={flag(pressed === `reason:${reason}`)}
                    onClick={() => rejectWith(reason)}
                    aria-keyshortcuts={String(i + 1)}
                  >
                    <kbd className="ui-rvcc__kbd">{i + 1}</kbd>
                    {reason}
                  </button>
                ))}
                <button type="button" className="ui-rvcc__cancel" onClick={cancel} aria-label="Cancel">
                  Esc
                </button>
              </div>
            )}
            {mode === "edit" && (
              <div key="edit" className="ui-rvcc__btns">
                {actionButton("save", "Approve with edits", <CheckIcon />, "⌘↵", save, { primary: true })}
                {actionButton("cancel", "Cancel", <XIcon />, "Esc", cancel)}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="ui-rvcc__sr" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
