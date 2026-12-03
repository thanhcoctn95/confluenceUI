/* Adapted from Affect UI (components/tool-access-map-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import "./index.css";

/*
 * Tool Access Map – an agent in the middle with every tool it can reach around it: which ones it used, which
 * failed and which it calls right now. Open a tool to read its calls and replay one on its own.
 */

export type CallStatus = "queued" | "running" | "waiting" | "done" | "failed";

export type ToolCall = {
  id: string;
  status: CallStatus;
  input: unknown;
  output?: unknown;
  error?: string;
  /** When the call was made, in ms since the run started */
  at?: number;
  /** How long it took, in ms */
  duration?: number;
  /** A replayed call – shows a "Replay" chip */
  replay?: boolean;
};

export type AccessTool = { id: string; name: string; icon?: ReactNode; description?: string };

/** A tool an agent has access to – name and icon come from `tools` */
export type AgentTool = {
  id: string;
  name?: string;
  icon?: ReactNode;
  description?: string;
  calls?: ToolCall[];
};

export type MapAgent = {
  id: string;
  name: string;
  model?: string;
  avatar?: ReactNode;
  status: CallStatus;
  task?: string;
  tools: AgentTool[];
};

export type ToolAccessMapProps = {
  agents: MapAgent[];
  /** Every tool of the run, in the order they're laid out – the first half on the left */
  tools?: AccessTool[];
  agent?: string;
  defaultAgent?: string;
  onAgentChange?: (id: string) => void;
  onReplay?: (call: ToolCall, input: unknown, tool: AccessTool, agent: MapAgent) => void;
  formatTime?: (ms: number) => string;
  title?: string;
  className?: string;
};

type ToolState = "running" | "idle" | "failed" | "used" | "blocked";

const TOOL_W = 130;
const TOOL_H = 46;
const TOOL_GAP = 12;
const CARD_W = 200;
const EDGE = 0;
const GLINTS: [number, number][] = [
  [0.28, 0.25],
  [0.16, 0.5],
  [0.07, 1],
];
const CORNER = 8;
const NARROW = 540;

const STATUS_LABEL: Record<CallStatus, string> = {
  queued: "Queued",
  running: "Running",
  waiting: "Needs you",
  done: "Done",
  failed: "Failed",
};

const pad = (n: number) => String(n).padStart(2, "0");

const clock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
};

// Upstream rounds per unit ("1000ms", "10.0s"); round once, then pick the unit.
const formatDuration = (ms: number) => {
  const v = Math.max(0, ms);
  if (Math.round(v) < 1000) return `${Math.round(v)}ms`;
  const tenths = Math.round(v / 100);
  if (tenths < 100) return `${(tenths / 10).toFixed(1)}s`;
  const s = Math.round(v / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${pad(s % 60)}s`;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const finite = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => Array.from(w.replace(/^[^\p{L}\p{N}]+/u, ""))[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

const pretty = (v: unknown): string => {
  if (v === undefined) return "";
  if (typeof v === "string") return v;
  try {
    return JSON.stringify(v, null, 2) ?? String(v);
  } catch {
    return String(v);
  }
};

const oneLine = (v: unknown) =>
  typeof v === "string"
    ? v
    : v && typeof v === "object" && !Array.isArray(v)
      ? Object.entries(v)
          .map(([k, x]) => `${k}: ${typeof x === "string" ? JSON.stringify(x) : (JSON.stringify(x) ?? String(x))}`)
          .join(", ")
      : pretty(v).replace(/\s+/g, " ");

const toolState = (calls: ToolCall[]): ToolState =>
  calls.some((c) => c.status === "running")
    ? "running"
    : calls.length === 0
      ? "idle"
      : calls[calls.length - 1].status === "failed"
        ? "failed"
        : "used";

const MORPH_MS = 340;
const MORPH_EASE = "cubic-bezier(0.32, 0.72, 0.24, 1)";
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The panel's box as an inset over the tool it opened from */
const insetOver = (panel: HTMLElement, tool: HTMLElement): Keyframe => {
  const parent = panel.offsetParent as HTMLElement | null;
  let left = 0;
  let top = 0;
  for (let el: HTMLElement | null = tool; el && el !== parent; el = el.offsetParent as HTMLElement | null) {
    left += el.offsetLeft;
    top += el.offsetTop;
  }
  const w = parent?.clientWidth ?? 0;
  const h = parent?.clientHeight ?? 0;
  return {
    top: `${top}px`,
    right: `${w - left - tool.offsetWidth}px`,
    bottom: `${h - top - tool.offsetHeight}px`,
    left: `${left}px`,
    borderRadius: "9px",
  };
};

const PANEL_BOX: Keyframe = { top: "8px", right: "0px", bottom: "0px", left: "0px", borderRadius: "12px" };

const MarkIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M5.6 8H2.8M10.4 8h2.8M8 5.6V3M8 10.4V13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.45" />
    <rect x="5.2" y="5.2" width="5.6" height="5.6" rx="1.6" fill="currentColor" />
    <circle cx="2.2" cy="8" r="1.4" fill="currentColor" />
    <circle cx="13.8" cy="8" r="1.4" fill="currentColor" />
  </svg>
);

const Spinner = () => (
  <svg className="ui-tamc__spin" width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
  </svg>
);

const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
  </svg>
);

const AlertIcon = () => (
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

const BackIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M15 6C15 6 9 10.4189 9 12C9 13.5812 15 18 15 18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
);

const ReplayIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M2.6 3.6A4 4 0 1 1 2 6.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M2.2 1.6v2.4h2.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CallIcon = ({ status }: { status: CallStatus }) => (
  <span className="ui-tamc__call-icon" data-status={status}>
    {status === "running" ? <Spinner /> : status === "failed" ? <AlertIcon /> : <CheckIcon />}
  </span>
);

export function ToolAccessMap({
  agents,
  tools,
  agent,
  defaultAgent,
  onAgentChange,
  onReplay,
  formatTime = clock,
  title = "Tool access",
  className,
}: ToolAccessMapProps) {
  const [ownAgent, setOwnAgent] = useState(defaultAgent ?? agents[0]?.id);
  const currentId = agent ?? ownAgent;
  const current = agents.find((a) => a.id === currentId) ?? agents[0];
  const [openId, setOpenId] = useState<string | null>(null);
  const [pickedCall, setPickedCall] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closing = useRef(false);
  const [leaving, setLeaving] = useState(false);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const narrow = width > 0 && width < NARROW;
  const tabsRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const measureMore = () => {
    const el = tabsRef.current;
    setMore(!!el && el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  };
  useLayoutEffect(measureMore, [agents.length, width]);

  const pickAgent = (id: string) => {
    if (id === current?.id) return;
    setOwnAgent(id);
    onAgentChange?.(id);
    setOpenId(null);
    setDraft(null);
  };

  const allTools: AccessTool[] = tools ?? [];
  if (!tools) {
    const byId = new Map<string, AccessTool>();
    for (const a of agents)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      for (const { calls: _calls, ...t } of a.tools) {
        const seen = byId.get(t.id);
        byId.set(t.id, { ...t, ...seen, name: seen?.name ?? t.name ?? t.id });
      }
    allTools.push(...byId.values());
  }

  const rows = allTools.map((t) => {
    const own = current?.tools.find((x) => x.id === t.id);
    const calls = (own?.calls ?? []).map((c) => ({ ...c, at: finite(c.at), duration: finite(c.duration) }));
    return {
      tool: { ...t, ...own, name: own?.name ?? t.name, calls: own?.calls } as AccessTool & { calls?: ToolCall[] },
      calls,
      state: (own ? toolState(calls) : "blocked") as ToolState,
    };
  });
  const open = rows.find((r) => r.tool.id === openId && r.state !== "blocked");
  const reachable = rows.filter((r) => r.state !== "blocked").length;
  const totalCalls = rows.reduce((n, r) => n + r.calls.length, 0);
  const running = rows.filter((r) => r.state === "running").length;

  // The live tag keeps its last count while it fades out
  const [lastRunning, setLastRunning] = useState(1);
  if (running > 0 && running !== lastRunning) setLastRunning(running);

  // A tool that went away (or lost access) closes its calls
  if (openId && !open) setOpenId(null);

  useEffect(() => {
    if (openId) backRef.current?.focus();
    else if (returnTo.current) {
      stageRef.current?.querySelector<HTMLElement>(`[data-tool="${CSS.escape(returnTo.current)}"]`)?.focus();
      returnTo.current = null;
    }
  }, [openId]);

  const toolEl = (id: string | null) =>
    id ? stageRef.current?.querySelector<HTMLElement>(`[data-tool="${CSS.escape(id)}"]`) : null;

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const from = toolEl(openId);
    if (openId && panel && from && !reducedMotion()) {
      closing.current = false;
      panel.animate([insetOver(panel, from), PANEL_BOX], { duration: MORPH_MS, easing: MORPH_EASE });
    }
  }, [openId]);

  const close = () => {
    if (closing.current) return;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      closing.current = false;
      setLeaving(false);
      returnTo.current = openId;
      setOpenId(null);
      setDraft(null);
    };
    const panel = panelRef.current;
    const to = toolEl(openId);
    if (!panel || !to || reducedMotion()) return finish();
    closing.current = true;
    setLeaving(true);
    for (const child of panel.children) child.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" });
    const anim = panel.animate([PANEL_BOX, insetOver(panel, to)], { duration: MORPH_MS * 0.85, easing: MORPH_EASE, fill: "forwards" });
    const fallback = setTimeout(finish, 420);
    anim.onfinish = () => {
      clearTimeout(fallback);
      finish();
    };
  };

  const half = Math.ceil(rows.length / 2);
  const column = Math.max(half, rows.length - half);
  const mapH = Math.max(column * TOOL_H + Math.max(0, column - 1) * TOOL_GAP + 28, 148);
  const w = width || 680;
  const cx = w / 2;
  const cy = mapH / 2;
  const laid = rows.map((row, idx) => {
    const left = idx < half;
    const k = left ? idx : idx - half;
    const count = left ? half : rows.length - half;
    const top = (mapH - (count * TOOL_H + (count - 1) * TOOL_GAP)) / 2 + k * 58;
    const x0 = left ? 130 : w - EDGE - TOOL_W;
    const x1 = left ? cx - CARD_W / 2 : cx + CARD_W / 2;
    const y = top + TOOL_H / 2;
    const mid = Math.round((x0 + x1) / 2);
    const dir = Math.sign(x1 - x0);
    const dy = cy - y;
    const vdir = Math.sign(dy);
    const rad = Math.min(CORNER, Math.abs(dy) / 2, Math.abs(mid - x0));
    const d =
      Math.abs(dy) < 1
        ? `M${x0} ${y}H${x1}`
        : `M${x0} ${y}H${mid - dir * rad}Q${mid} ${y} ${mid} ${y + vdir * rad}V${cy - vdir * rad}Q${mid} ${cy} ${mid + dir * rad} ${cy}H${x1}`;
    return { ...row, left, k, top, x: left ? EDGE : w - EDGE - TOOL_W, d };
  });

  const calls = open?.calls ?? [];
  const call = calls.find((c) => c.id === pickedCall) ?? calls[calls.length - 1];
  const valid = (() => {
    if (draft === null || !call || typeof call.input === "string") return true;
    try {
      JSON.parse(draft);
      return true;
    } catch {
      return false;
    }
  })();

  const replay = () => {
    if (!onReplay || !call || !open || !current || !valid || call.status === "running") return;
    const input = draft === null ? call.input : typeof call.input === "string" ? draft : JSON.parse(draft);
    onReplay(call, input, open.tool, current);
    setDraft(null);
    setPickedCall(null);
  };

  const panelH = narrow ? 460 : Math.max(mapH, 320);

  return (
    <div className={["ui-tamc", className].filter(Boolean).join(" ")} data-narrow={narrow ? "" : undefined}>
      <header className="ui-tamc__head">
        <span className="ui-tamc__mark">
          <MarkIcon />
        </span>
        <span className="ui-tamc__title" dir="auto">
          {title}
        </span>
        <span className="ui-tamc__live" data-on={running > 0 ? "" : undefined} aria-hidden={running > 0 ? undefined : true}>
          <Spinner />
          {Math.max(running, lastRunning)}
          <span className="ui-tamc__live-word"> running</span>
        </span>
        <span className="ui-tamc__sum" aria-live="polite">
          <span className="ui-tamc__sum-tools">
            {reachable}/{plural(rows.length, "tool")}
          </span>
          <span className="ui-tamc__sum-calls">
            <span className="ui-tamc__sum-dot">· </span>
            {plural(totalCalls, "call")}
          </span>
        </span>
      </header>
      {agents.length > 1 && (
        <div
          className="ui-tamc__agents"
          role="tablist"
          aria-label="Agents"
          ref={tabsRef}
          data-more={more ? "" : undefined}
          onScroll={measureMore}
        >
          {agents.map((a, idx) => {
            const selected = a.id === current?.id;
            return (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                className="ui-tamc__agent-tab"
                onClick={() => pickAgent(a.id)}
                onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
                  const next =
                    e.key === "ArrowRight"
                      ? idx + 1
                      : e.key === "ArrowLeft"
                        ? idx - 1
                        : e.key === "Home"
                          ? 0
                          : e.key === "End"
                            ? agents.length - 1
                            : -1;
                  if (next < 0 || next >= agents.length) return;
                  e.preventDefault();
                  pickAgent(agents[next].id);
                  (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
                }}
              >
                <span className="ui-tamc__tab-avatar" data-logo={a.avatar ? "" : undefined}>
                  {a.avatar ?? initials(a.name)}
                </span>
                <span className="ui-tamc__tab-name" dir="auto" title={a.name}>
                  {a.name}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <div
        ref={stageRef}
        className="ui-tamc__stage"
        role="tabpanel"
        aria-label={current ? `Tools of ${current.name}` : undefined}
        style={{ "--ui-tamc-map-h": `${openId ? panelH : mapH}px` } as CSSProperties}
      >
        {current ? (
          <div className="ui-tamc__map" inert={openId ? true : undefined} aria-hidden={openId && !leaving ? true : undefined}>
            {!narrow && width > 0 && (
              <svg className="ui-tamc__lines" width={w} height={mapH} aria-hidden="true">
                <g>
                  {laid.map((t) => (
                    <path key={t.tool.id} className="ui-tamc__base" d={t.d} pathLength={1} />
                  ))}
                </g>
                <g key={`${current.id}:fill`}>
                  {laid
                    .filter((t) => t.state !== "blocked")
                    .map((t) => (
                      <path
                        key={t.tool.id}
                        className="ui-tamc__line"
                        d={t.d}
                        pathLength={1}
                        style={{ "--ui-tamc-k": t.k } as CSSProperties}
                      />
                    ))}
                  {laid
                    .filter((t) => t.state === "running")
                    .map((t) => (
                      <g key={t.tool.id} data-state={t.state} style={{ "--ui-tamc-k": t.k } as CSSProperties}>
                        <path className="ui-tamc__line ui-tamc__line--top" d={t.d} pathLength={1} />
                        {GLINTS.map(([len, opacity]) => (
                          <path
                            key={len}
                            className="ui-tamc__glint"
                            d={t.d}
                            pathLength={1}
                            style={{ "--ui-tamc-l": len, opacity } as CSSProperties}
                          />
                        ))}
                      </g>
                    ))}
                </g>
                {half > 0 && (
                  <circle
                    className="ui-tamc__joint"
                    data-on={laid.some((t) => t.left && t.state !== "blocked") ? "" : undefined}
                    cx={cx - CARD_W / 2}
                    cy={cy}
                    r="3"
                  />
                )}
                {rows.length > half && (
                  <circle
                    className="ui-tamc__joint"
                    data-on={laid.some((t) => !t.left && t.state !== "blocked") ? "" : undefined}
                    cx={cx + CARD_W / 2}
                    cy={cy}
                    r="3"
                  />
                )}
              </svg>
            )}
            <div className="ui-tamc__card" data-status={current.status} style={narrow ? undefined : { left: cx - CARD_W / 2, top: cy }}>
              <div key={current.id} className="ui-tamc__card-body">
                <div className="ui-tamc__card-top">
                  <span className="ui-tamc__avatar" data-logo={current.avatar ? "" : undefined}>
                    {current.avatar ?? initials(current.name)}
                  </span>
                  <span className="ui-tamc__who">
                    <span className="ui-tamc__name" dir="auto" title={current.name}>
                      {current.name}
                    </span>
                    {current.model && (
                      <span className="ui-tamc__model" title={current.model}>
                        {current.model}
                      </span>
                    )}
                  </span>
                  <span className="ui-tamc__status" data-status={current.status}>
                    {current.status === "running" && <Spinner />}
                    {STATUS_LABEL[current.status]}
                  </span>
                </div>
                {current.task && (
                  <p className="ui-tamc__task" dir="auto" title={current.task}>
                    {current.task}
                  </p>
                )}
              </div>
            </div>
            {rows.length === 0 && <p className="ui-tamc__none">No tools</p>}
            <div className="ui-tamc__tools">
              {laid.map((t, idx) => {
                const last = t.calls[t.calls.length - 1];
                const blocked = t.state === "blocked";
                const style = {
                  "--ui-tamc-k": narrow ? idx : t.k,
                  "--ui-tamc-from": t.left ? "-14px 0" : "14px 0",
                  ...(narrow ? null : { left: t.x, top: t.top }),
                } as CSSProperties;
                return (
                  <button
                    key={t.tool.id}
                    type="button"
                    className="ui-tamc__tool"
                    data-tool={t.tool.id}
                    data-state={t.state}
                    style={style}
                    aria-disabled={blocked ? true : undefined}
                    tabIndex={blocked ? -1 : undefined}
                    aria-label={
                      blocked
                        ? `${t.tool.name}, no access`
                        : `${t.tool.name}, ${t.state === "idle" ? "not used yet" : t.state === "used" ? "used" : t.state}, ${plural(t.calls.length, "call")} – open its calls`
                    }
                    onClick={() => {
                      if (blocked) return;
                      setOpenId(t.tool.id);
                      setPickedCall(null);
                      setDraft(null);
                    }}
                  >
                    <span className="ui-tamc__tool-top">
                      <span className="ui-tamc__tile">{t.tool.icon ?? initials(t.tool.name).slice(0, 1)}</span>
                      <span className="ui-tamc__tool-name" dir="auto" title={t.tool.name}>
                        {t.tool.name}
                      </span>
                      {t.calls.length > 0 && <span className="ui-tamc__count">{t.calls.length}×</span>}
                    </span>
                    <span className="ui-tamc__tool-meta">
                      {t.state === "running" ? (
                        <span className="ui-tamc__badge" data-kind="running">
                          Running
                        </span>
                      ) : t.state === "failed" ? (
                        <span className="ui-tamc__badge" data-kind="failed">
                          Failed
                        </span>
                      ) : t.state === "used" ? (
                        `Last call ${last.duration === undefined ? "done" : formatDuration(last.duration)}`
                      ) : blocked ? (
                        "No access"
                      ) : (
                        "Not used yet"
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="ui-tamc__empty">No agents yet</p>
        )}
        {open && current && (
          <section
            ref={panelRef}
            className="ui-tamc__panel"
            aria-label={`Calls to ${open.tool.name}`}
            onKeyDown={(e) => {
              if (e.key !== "Escape") return;
              e.preventDefault();
              close();
            }}
          >
            <div className="ui-tamc__panel-head">
              <button ref={backRef} type="button" className="ui-tamc__back" onClick={close} aria-label="Back to the map">
                <BackIcon />
              </button>
              <span className="ui-tamc__tile">{open.tool.icon ?? initials(open.tool.name).slice(0, 1)}</span>
              <span className="ui-tamc__panel-name" dir="auto">
                {open.tool.name}
              </span>
              {open.tool.description && (
                <span className="ui-tamc__panel-desc" dir="auto" title={open.tool.description}>
                  {open.tool.description}
                </span>
              )}
              <span className="ui-tamc__panel-sum">{plural(calls.length, "call")}</span>
            </div>
            {calls.length === 0 ? (
              <p className="ui-tamc__empty">{current.name} hasn&apos;t called it yet</p>
            ) : (
              <div className="ui-tamc__panel-body">
                <ol
                  className="ui-tamc__calls"
                  aria-label="Calls"
                  onKeyDown={(e) => {
                    const list = calls.slice().reverse();
                    const at = list.findIndex((c) => c === call);
                    const next =
                      e.key === "ArrowDown"
                        ? at + 1
                        : e.key === "ArrowUp"
                          ? at - 1
                          : e.key === "Home"
                            ? 0
                            : e.key === "End"
                              ? list.length - 1
                              : -1;
                    if (next < 0 || next >= list.length) return;
                    e.preventDefault();
                    setPickedCall(list[next].id);
                    setDraft(null);
                    e.currentTarget.querySelectorAll<HTMLElement>(".ui-tamc__call")[next]?.focus();
                  }}
                >
                  {calls
                    .slice()
                    .reverse()
                    .map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          className="ui-tamc__call"
                          aria-pressed={c === call}
                          tabIndex={c === call ? 0 : -1}
                          onClick={() => {
                            setPickedCall(c.id);
                            setDraft(null);
                          }}
                        >
                          <CallIcon status={c.status} />
                          <span className="ui-tamc__call-text" title={oneLine(c.input)}>
                            {oneLine(c.input)}
                          </span>
                          {c.replay && <span className="ui-tamc__chip">Replay</span>}
                          <span className="ui-tamc__call-time">
                            {c.status === "running"
                              ? "…"
                              : c.duration === undefined
                                ? c.at === undefined
                                  ? ""
                                  : formatTime(c.at)
                                : formatDuration(c.duration)}
                          </span>
                        </button>
                      </li>
                    ))}
                </ol>
                {call && (
                  <div key={call.id} className="ui-tamc__detail">
                    <div className="ui-tamc__label">
                      Input
                      {call.at !== undefined && <span className="ui-tamc__label-meta">{formatTime(call.at)}</span>}
                    </div>
                    {draft === null ? (
                      <pre className="ui-tamc__code">{pretty(call.input)}</pre>
                    ) : (
                      <textarea
                        className="ui-tamc__code ui-tamc__edit"
                        value={draft}
                        spellCheck={false}
                        aria-label="Input to replay with"
                        aria-invalid={!valid}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                            e.preventDefault();
                            replay();
                          }
                          if (e.key === "Escape") {
                            e.preventDefault();
                            e.stopPropagation();
                            setDraft(null);
                          }
                        }}
                        autoFocus
                      />
                    )}
                    <div className="ui-tamc__label">
                      {call.status === "failed" ? "Error" : "Output"}
                      {call.duration !== undefined && <span className="ui-tamc__label-meta">{formatDuration(call.duration)}</span>}
                    </div>
                    {call.status === "running" ? (
                      <p className="ui-tamc__code ui-tamc__waiting">Waiting for the result</p>
                    ) : (
                      <pre className="ui-tamc__code" data-error={call.status === "failed" ? "" : undefined}>
                        {/* Upstream used `?? "Failed"` after a string that is never undefined, so an error-less failure showed nothing */}
                        {call.status === "failed" ? (call.error ?? (pretty(call.output) || "Failed")) : pretty(call.output) || "No output"}
                      </pre>
                    )}
                    {onReplay && (
                      <div className="ui-tamc__actions">
                        {draft !== null && !valid && <span className="ui-tamc__invalid">Not valid JSON</span>}
                        {draft === null ? (
                          <button
                            type="button"
                            className="ui-tamc__btn"
                            onClick={() => {
                              // Pin the call being edited, so a new call arriving meanwhile doesn't take over the draft
                              setPickedCall(call.id);
                              // An input with no JSON form (undefined) starts as {} so Run isn't blocked by an empty draft
                              setDraft(pretty(call.input) || "{}");
                            }}
                            disabled={call.status === "running"}
                          >
                            Edit input
                          </button>
                        ) : (
                          <button type="button" className="ui-tamc__btn" onClick={() => setDraft(null)}>
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          className="ui-tamc__btn ui-tamc__btn--primary"
                          onClick={replay}
                          disabled={!valid || call.status === "running"}
                        >
                          <ReplayIcon />
                          {draft === null ? "Replay" : "Run"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export default ToolAccessMap;
