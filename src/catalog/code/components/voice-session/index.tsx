/* Adapted from Affect UI (components/voice-session-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./index.css";

/*
 * Voice Session – a live voice call with an agent. Both voices run as audio waves on two lanes, the pause
 * between them is measured and labelled, the agent's words firm up as they are spoken, and voice-to-voice
 * latency is split into its parts against a budget.
 */

export type VoiceStatus = "connecting" | "listening" | "thinking" | "speaking" | "ended";
export type VoiceLatencyPart = { label: string; ms: number; color?: string; icon?: ReactNode };
export type VoiceTurn = {
  id: string;
  speaker: "person" | "agent";
  text: string;
  /** Characters said so far (agent turns) – the rest stays faint */
  spoken?: number;
  /** Cut off by the person */
  interrupted?: boolean;
  /** Voice to voice in ms – the sum of `latency` without it */
  responseMs?: number;
  latency?: VoiceLatencyPart[];
};
export type VoiceLevels = { person?: number; agent?: number };
export type VoiceSettingsItem = { id: string; label: string; icon?: ReactNode; checked?: boolean; onSelect?: () => void };
export type VoiceSettingsSection = { title?: string; items: VoiceSettingsItem[] };
export type VoiceAgent = { id: string; name: string; color?: string };

export type VoiceSessionProps = {
  /** Who is on the call – its pixel mark is drawn from the id, its voice in color (blue by default) */
  agent: VoiceAgent;
  /** Heading of the card (agent.name by default) */
  title?: string;
  /** What the call is about, next to the heading */
  subtitle?: string;
  /** The person's name on their lane and in the transcript */
  personName?: string;
  /** The person's photo before their name – their initial in a circle without one */
  personAvatar?: string;
  /** Where the call is – the badge, the mark, the lanes and the big number follow it */
  status: VoiceStatus;
  /** Oldest first; the last exchange is the transcript, every agent turn counts toward the P50 */
  turns?: VoiceTurn[];
  /** How loud each side is right now, 0 to 1 – sampled every 90ms into the lanes */
  levels?: VoiceLevels;
  /** The last seconds before the card opened, one entry per 90ms */
  initialLevels?: VoiceLevels[];
  /** Date.now() when the call started – the footer counts from here */
  startedAt?: number;
  /** Voice to voice above this is over budget: a red badge and a red pause */
  budgetMs?: number;
  /** The lanes stand still and the call time stops */
  paused?: boolean;
  onPauseChange?: (paused: boolean) => void;
  /** Barge in – take over from the agent */
  onBargeIn?: () => void;
  /** What the settings icon opens; items with checked show a check and keep the menu open */
  settings?: VoiceSettingsSection[];
  /** The words of the turn above the lanes */
  showTranscript?: boolean;
  className?: string;
};

const STEP = 90; // ms per bar
const BAR_W = 3;
const BAR_DRAW = 2;
const PITCH = 4.5; // px between bars
const LANE_H = 32;
const GROW = 260; // ms a new bar takes to grow in
const TRACK_H = 84;
const EDGE = 4;
const PALETTE = ["var(--ui-vsnc-p1)", "var(--ui-vsnc-p2)", "var(--ui-vsnc-p3)", "var(--ui-vsnc-p4)", "var(--ui-vsnc-p5)"];

/** Lane time: performance.now() since the call opened, minus the time spent paused. */
const laneTime = (origin: number, frozenAt: number | null) => (frozenAt ?? performance.now()) - origin;

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const unit = (v: unknown) => (isNum(v) ? Math.min(1, Math.max(0, v)) : 0);
const reduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** 640 ms, 1,250 ms, 12.4 s, 125 s. Rounds once, then picks the unit (upstream rounded per unit: 9,999.6 → "10,000 ms"). */
const fmtMs = (v: unknown) => {
  const ms = Math.round(Math.max(0, isNum(v) ? v : 0));
  if (ms < 1e4) return `${ms.toLocaleString("en-US")} ms`;
  const tenths = Math.round(ms / 100);
  if (tenths < 1000) return `${(tenths / 10).toFixed(1)} s`;
  return `${Math.round(ms / 1e3).toLocaleString("en-US")} s`;
};

const fmtClock = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1e3));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(total % 60)}` : `${pad(m)}:${pad(total % 60)}`;
};

type Part = { label: string; ms: number; color: string; icon?: ReactNode };
const partsOf = (latency: VoiceLatencyPart[] | undefined): Part[] =>
  (Array.isArray(latency) ? latency : [])
    .filter((p) => p && isNum(p.ms) && p.ms > 0)
    .slice(0, 8)
    .map((p, i) => ({ label: String(p.label ?? "").trim() || "Other", ms: p.ms, color: p.color || PALETTE[i % PALETTE.length], icon: p.icon }));

const responseOf = (turn: VoiceTurn | undefined) => {
  if (!turn) return undefined;
  if (isNum(turn.responseMs) && turn.responseMs >= 0) return turn.responseMs;
  const parts = partsOf(turn.latency);
  return parts.length ? parts.reduce((s, p) => s + p.ms, 0) : undefined;
};

const percentile = (values: number[], p: number) => {
  if (!values.length) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))];
};

/** Parts, largest first, with percentages that add up to 100 (largest remainder). */
function shares(latency: VoiceLatencyPart[] | undefined) {
  const parts = partsOf(latency).sort((a, b) => b.ms - a.ms);
  const total = parts.reduce((s, p) => s + p.ms, 0);
  if (!total) return [];
  const exact = parts.map((p) => (p.ms / total) * 100);
  const floors = exact.map(Math.floor);
  let left = 100 - floors.reduce((s, v) => s + v, 0);
  exact
    .map((v, i) => ({ i, rest: v - Math.floor(v) }))
    .sort((a, b) => b.rest - a.rest)
    .forEach(({ i }) => left-- > 0 && floors[i]++);
  return parts.map((p, i) => ({ ...p, pct: exact[i], text: floors[i] === 0 ? "<1%" : `${floors[i]}%` }));
}

/** The text up to the last whole word before `at`. */
const wholeWords = (text: string, at: number) => {
  if (at >= text.length) return text;
  const head = text.slice(0, Math.max(0, at));
  const cut = head.search(/\s\S*$/);
  return cut < 0 ? (/\s/.test(text[at] ?? "") ? head : "") : head.slice(0, cut);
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

function Mark({ id, busy }: { id: string; busy?: boolean }) {
  return (
    <span className="ui-vsnc__mark" data-busy={busy || undefined} aria-hidden="true">
      {pattern(id).map((on, i) => (
        <i key={i} data-on={on ? "" : undefined} style={{ animationDelay: `${WAVE[i]}ms` }} />
      ))}
    </span>
  );
}

const Icon = ({ d }: { d: string[] }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((p, i) => (
      <path key={i} d={p} />
    ))}
  </svg>
);

const MIC = ["M7 6.5a4.5 4.5 0 0 1 9 0v5a4.5 4.5 0 0 1-9 0z", "M11.5 19h-.42C7.57 19 4.58 16.46 4 13m7.5 6h.42c3.51 0 6.5-2.54 7.08-6m-7.5 6v3"];
const PAUSE = [
  "M6 5.5A1.5 1.5 0 0 1 7.5 4h1A1.5 1.5 0 0 1 10 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-1A1.5 1.5 0 0 1 6 18.5z",
  "M14 5.5A1.5 1.5 0 0 1 15.5 4h1A1.5 1.5 0 0 1 18 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5z",
];
const PLAY = [
  "M18.89 12.85c-.35 1.34-2.02 2.29-5.36 4.18-3.23 1.83-4.84 2.75-6.14 2.38a3.2 3.2 0 0 1-1.42-.83C5 17.6 5 15.74 5 12s0-5.6.97-6.58c.4-.4.89-.69 1.42-.83 1.3-.37 2.91.55 6.14 2.38 3.34 1.9 5.01 2.84 5.36 4.18.15.55.15 1.15 0 1.7z",
];
const SLIDERS = ["M3 7h3m0 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0m4 0h11", "M3 17h11m0 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0m4 0h3"];
const CLOCK = ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7.5V12l3 2"];
const BUBBLE = ["M8 9h8M8 13h5", "M12 20.5c4.7 0 8.5-3.6 8.5-8s-3.8-8-8.5-8-8.5 3.6-8.5 8c0 1.6.5 3.1 1.3 4.3L4 20l3.9-.9a8.9 8.9 0 0 0 4.1 1.4z"];
const GAUGE = ["M3.5 15a8.5 8.5 0 1 1 17 0", "M12 15l3.5-4.5", "M12 16a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"];
const CHECK = ["M5 12.5l4.5 4.5L19 7.5"];
const PART_ICONS: [RegExp, string[]][] = [
  [/endpoint|end of|silence|vad|turn/i, ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M9.5 9.5h5v5h-5z"]],
  [/transcri|stt|speech to text|asr/i, ["M4 6h16", "M4 12h11", "M4 18h7"]],
  [
    /model|llm|ttft|think|reason/i,
    ["M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z", "M9.5 3v3M14.5 3v3M9.5 18v3M14.5 18v3M3 9.5h3M3 14.5h3M18 9.5h3M18 14.5h3"],
  ],
  [/voice|tts|speak|audio/i, ["M4 9.5v5h3.5l4.5 4v-13l-4.5 4z", "M15.5 9a4 4 0 0 1 0 6", "M18 6.5a7.5 7.5 0 0 1 0 11"]],
  [
    /network|net|transport|latency|rtt/i,
    ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M3 12h18", "M12 3c2.4 2.6 3.6 5.6 3.6 9s-1.2 6.4-3.6 9c-2.4-2.6-3.6-5.6-3.6-9S9.6 5.6 12 3z"],
  ],
];
const partIcon = (label: string) => {
  const hit = PART_ICONS.find(([re]) => re.test(label));
  return hit ? <Icon d={hit[1]} /> : <i className="ui-vsnc__swatch" />;
};

const STATUS_TEXT: Record<VoiceStatus, string> = {
  connecting: "Connecting",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
  ended: "Ended",
};
const STATUS_TONE: Partial<Record<VoiceStatus, string>> = { listening: "green", thinking: "blue", speaking: "blue" };

/** A latency that eases to its new value over 420 ms. */
function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const latest = useRef(value);
  useLayoutEffect(() => {
    latest.current = shown;
  });
  useEffect(() => {
    const from = latest.current;
    let raf = 0;
    if (from === value || reduced()) {
      raf = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(raf);
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 420);
      setShown(from + (value - from) * (1 - (1 - t) ** 3));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{fmtMs(shown)}</>;
}

function Settings({ sections }: { sections: VoiceSettingsSection[] }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const items = () => Array.from(menu.current?.querySelectorAll<HTMLElement>("[data-item]") ?? []);
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    if (open) items()[0]?.focus();
  }, [open]);

  return (
    <span className="ui-vsnc__settings" ref={wrap}>
      <button
        ref={button}
        type="button"
        className="ui-vsnc__icon"
        aria-label="Call settings"
        aria-haspopup="menu"
        aria-expanded={open}
        data-on={open || undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Icon d={SLIDERS} />
      </button>
      <div
        ref={menu}
        className="ui-vsnc__menu"
        role="menu"
        aria-label="Call settings"
        hidden={!open}
        onKeyDown={(e) => {
          const list = items();
          const at = list.indexOf(document.activeElement as HTMLElement);
          const go = (i: number) => list[(i + list.length) % list.length]?.focus();
          if (e.key === "ArrowDown") go(at + 1);
          else if (e.key === "ArrowUp") go(at - 1);
          else if (e.key === "Home") go(0);
          else if (e.key === "End") go(list.length - 1);
          else if (e.key === "Escape") close();
          else if (e.key === "Tab") return setOpen(false);
          else return;
          e.preventDefault();
        }}
      >
        {sections
          .filter((s) => s.items?.length)
          .map((section, i) => (
            <div key={i} className="ui-vsnc__menu-section" role="group" aria-label={section.title}>
              {section.title && (
                <div className="ui-vsnc__menu-title" aria-hidden="true">
                  {section.title}
                </div>
              )}
              {section.items.map((item) => {
                const toggle = item.checked !== undefined;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-item=""
                    className="ui-vsnc__menu-item"
                    role={toggle ? "menuitemcheckbox" : "menuitem"}
                    aria-checked={toggle ? !!item.checked : undefined}
                    tabIndex={-1}
                    onClick={() => {
                      item.onSelect?.();
                      if (!toggle) close();
                    }}
                  >
                    <span className="ui-vsnc__menu-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="ui-vsnc__menu-label" dir="auto">
                      {item.label}
                    </span>
                    {toggle && (
                      <span className="ui-vsnc__menu-check" data-on={item.checked || undefined} aria-hidden="true">
                        <Icon d={CHECK} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
      </div>
    </span>
  );
}

type Bar = { person: number; agent: number; think: boolean; born: number };
type PauseSpan = { id: string; from: number; to: number };

export function VoiceSession({
  agent,
  title,
  subtitle,
  personName = "You",
  personAvatar,
  status,
  turns = [],
  levels,
  initialLevels,
  startedAt,
  budgetMs = 800,
  paused = false,
  onPauseChange,
  onBargeIn,
  settings,
  showTranscript = true,
  className,
}: VoiceSessionProps) {
  const budget = isNum(budgetMs) && budgetMs >= 0 ? budgetMs : 800;
  const rootRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [resizing, setResizing] = useState(false);

  // The card keeps the body's height and glides to a new one (clipped while it moves).
  useEffect(() => {
    const body = bodyRef.current;
    if (!body || typeof ResizeObserver === "undefined") return;
    let timer = 0;
    let last: number | null = null;
    const ro = new ResizeObserver(() => {
      const h = Math.ceil(body.offsetHeight);
      if (last !== null && last !== h && !reduced()) {
        setResizing(true);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => setResizing(false), 360);
      }
      last = h;
      setHeight(h);
    });
    ro.observe(body);
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bigNumRef = useRef<HTMLElement>(null);
  const bigUnitRef = useRef<HTMLSpanElement>(null);
  const levelsRef = useRef(levels);
  const statusRef = useRef(status);
  const initialRef = useRef(initialLevels);
  useLayoutEffect(() => {
    levelsRef.current = levels;
    statusRef.current = status;
  });

  // Lane clock: runs on performance.now(), stands still while paused or ended.
  const origin = useRef(0);
  const frozenAt = useRef<number | null>(null);
  const stopped = paused || status === "ended";
  useLayoutEffect(() => {
    const now = performance.now();
    origin.current ||= now;
    if (stopped && frozenAt.current === null) frozenAt.current = now;
    if (!stopped && frozenAt.current !== null) {
      origin.current += now - frozenAt.current;
      frozenAt.current = null;
    }
  }, [stopped]);
  const laneMs = () => laneTime(origin.current, frozenAt.current);
  const laneStep = () => Math.floor(laneMs() / STEP);

  const bars = useRef<Bar[]>([]);
  const firstStep = useRef(0);
  const lastStep = useRef(0);
  const [pauses, setPauses] = useState<PauseSpan[]>([]);
  const [hot, setHot] = useState<number | null>(null);
  const [thinkFrom, setThinkFrom] = useState<number | null>(null);
  const prevStatus = useRef<VoiceStatus | null>(null);
  const agentTurns = turns.filter((t) => t.speaker === "agent");
  const lastAgent = agentTurns[agentTurns.length - 1];

  // Thinking starts a live pause; speaking closes it (or derives it from the reported latency).
  useLayoutEffect(() => {
    origin.current ||= performance.now();
    const prev = prevStatus.current;
    prevStatus.current = status;
    if (status === "thinking" && prev !== "thinking") setThinkFrom(laneStep());
    if (status === "speaking" && prev !== "speaking" && lastAgent && !pauses.some((p) => p.id === lastAgent.id)) {
      const now = laneStep();
      const ms = responseOf(lastAgent);
      const from = prev === "thinking" && thinkFrom !== null ? thinkFrom : ms === undefined ? null : now - Math.round(ms / STEP);
      if (from !== null && now > from) setPauses((list) => [...list.slice(-12), { id: lastAgent.id, from, to: now }]);
    }
    if (status !== "thinking") setThinkFrom(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on status changes only, like upstream
  }, [status]);

  // Call time (wall clock), minus the time spent paused or ended. Like upstream, it is read on every render and a
  // 1 s ticker re-renders while the call runs; the shown value only changes when the whole second does.
  const call = useRef<{ start: number | undefined; pausedMs: number; pausedAt: number | null }>({ start: startedAt, pausedMs: 0, pausedAt: null });
  const [callMs, setCallMs] = useState<number | null>(null);
  const [, setTick] = useState(0);
  useLayoutEffect(() => {
    let c = call.current;
    if (c.start !== startedAt) c = call.current = { start: startedAt, pausedMs: 0, pausedAt: null };
    const now = Date.now();
    if (stopped && c.pausedAt === null) c.pausedAt = now;
    if (!stopped && c.pausedAt !== null) {
      c.pausedMs += now - c.pausedAt;
      c.pausedAt = null;
    }
  }, [startedAt, stopped]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- every render, like upstream; bails out unless the second changed
  useLayoutEffect(() => {
    const c = call.current;
    const ms = startedAt ? (c.pausedAt ?? Date.now()) - startedAt - c.pausedMs : null;
    setCallMs((prev) => (prev !== null && ms !== null && Math.floor(prev / 1e3) === Math.floor(ms / 1e3) ? prev : ms));
  });
  useEffect(() => {
    if (!startedAt || stopped) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 1e3);
    return () => window.clearInterval(id);
  }, [startedAt, stopped]);

  const pauseEls = useRef(new Map<string, HTMLElement>());

  // The lanes: one bar per 90 ms on a canvas, gliding left; pause labels follow their bars.
  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let colors = { person: "#000", agent: "#0060e2", dot: "rgba(0,0,0,.09)" };
    let colorsAt = -1;
    const still = reduced();
    const frame = () => {
      const now = laneMs();
      const step = Math.floor(now / STEP);
      if (!bars.current.length) {
        lastStep.current = step - 1;
        const seed = (Array.isArray(initialRef.current) ? initialRef.current : []).slice(-400);
        bars.current = seed.map((l) => ({ person: unit(l?.person), agent: unit(l?.agent), think: false, born: -Infinity }));
      }
      if (step - lastStep.current > 6)
        while (lastStep.current < step - 1) {
          lastStep.current++;
          bars.current.push({ person: 0, agent: 0, think: false, born: -Infinity });
        }
      while (lastStep.current < step) {
        lastStep.current++;
        const lv = levelsRef.current;
        const st = statusRef.current;
        const prev = bars.current[bars.current.length - 1];
        const smooth = (v: number, p: number | undefined) => (p === undefined ? v : p * 0.3 + v * 0.7);
        const person = st === "ended" ? 0 : unit(lv?.person);
        const agentLv = st === "ended" ? 0 : unit(lv?.agent);
        bars.current.push({ person: smooth(person, prev?.person), agent: smooth(agentLv, prev?.agent), think: st === "thinking", born: now });
      }
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const keep = Math.ceil(w / PITCH) + 4;
      if (bars.current.length > keep + 40) bars.current.splice(0, bars.current.length - keep);
      firstStep.current = lastStep.current - bars.current.length + 1;
      if (colorsAt < 0 || now - colorsAt > 600 || now < colorsAt) {
        const cs = getComputedStyle(root);
        const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
        colors = { person: v("--ui-vsnc-person", colors.person), agent: v("--ui-vsnc-agent", colors.agent), dot: v("--ui-vsnc-dot", colors.dot) };
        colorsAt = now;
      }
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const glide = still || frozenAt.current !== null ? 0 : (now % STEP) / STEP;
      const xOf = (s: number) => w - EDGE - BAR_W - (lastStep.current - s + glide) * PITCH;
      const mids = [Math.round(LANE_H / 2 - BAR_W / 2), Math.round(68 - BAR_W / 2)];
      for (let i = bars.current.length - 1; i >= 0; i--) {
        const s = firstStep.current + i;
        const x = xOf(s);
        if (x < -3) break;
        const bar = bars.current[i];
        const grown = still ? 1 : 1 - (1 - Math.min(1, Math.max(0, (now - bar.born) / GROW))) ** 3;
        const draw = (level: number, top: number, color: string, think: boolean) => {
          const mid = top + BAR_W / 2;
          const left = x + 1 / 2;
          if (think) {
            ctx.globalAlpha = still ? 0.6 : 0.2 + 0.65 * Math.max(0, Math.sin(now / 160 - s * 0.55));
            ctx.fillStyle = colors.agent;
            ctx.fillRect(left, mid - 1, BAR_DRAW, 2);
            return;
          }
          const half = level * grown * (LANE_H / 2 - 1);
          if (half < 1.2) {
            ctx.globalAlpha = 1;
            ctx.fillStyle = colors.dot;
            ctx.fillRect(left, mid - 1, BAR_DRAW, 2);
            return;
          }
          ctx.globalAlpha = (0.45 + 0.55 * level) * (0.4 + 0.6 * grown);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.roundRect(left, mid - half, BAR_DRAW, half * 2, BAR_DRAW / 2);
          ctx.fill();
        };
        draw(bar.person, mids[0], colors.person, false);
        draw(bar.agent, mids[1], colors.agent, bar.think);
      }
      ctx.globalAlpha = 1;
      pauseEls.current.forEach((el) => {
        const a = xOf(Number(el.dataset.from));
        const b = el.dataset.to === "now" ? xOf(lastStep.current + glide) : xOf(Number(el.dataset.to));
        const left = a + BAR_W;
        const width = Math.max(0, b - left);
        el.style.transform = `translateX(${left.toFixed(1)}px)`;
        el.style.width = `${width.toFixed(1)}px`;
        const centre = (Math.max(left, 0) + left + width) / 2;
        const label = el.firstElementChild as HTMLElement | null;
        if (label) {
          const half = label.offsetWidth / 2;
          const at = Math.min(centre, w - EDGE + 2 - half);
          label.style.translate = `${(at - (left + width / 2)).toFixed(1)}px 0`;
        }
        const fade = Math.min(1, Math.max(0, (centre - 10) / (w * 0.2)));
        el.style.opacity = String(fade);
        el.style.visibility = fade === 0 ? "hidden" : "";
      });
      const live = pauseEls.current.get("__think");
      if (live) {
        const ms = (lastStep.current + glide - Number(live.dataset.from)) * STEP;
        const b = live.querySelector("b");
        if (b) b.textContent = fmtMs(ms);
        if (bigNumRef.current) bigNumRef.current.textContent = fmtMs(ms).split(" ")[0];
        if (bigUnitRef.current) bigUnitRef.current.textContent = fmtMs(ms).split(" ")[1];
      }
      if (frozenAt.current === null) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [stopped]);

  // Drop pauses that have scrolled far off the left edge.
  useEffect(() => {
    const id = window.setInterval(() => {
      const gone = (p: PauseSpan) => p.to < firstStep.current - 20;
      setPauses((list) => (list.some(gone) ? list.filter((p) => !gone(p)) : list));
    }, 2000);
    return () => window.clearInterval(id);
  }, []);

  /* eslint-disable react-hooks/refs -- ref callbacks register the pause labels the canvas loop positions */
  const pauseRef = (id: string) => (el: HTMLElement | null) => {
    if (el) pauseEls.current.set(id, el);
    else pauseEls.current.delete(id);
  };
  /* eslint-enable react-hooks/refs */

  const personTurns = turns.filter((t) => t.speaker === "person").length;
  const lastPerson = [...turns].reverse().find((t) => t.speaker === "person");
  const answer = lastAgent && lastPerson && turns.indexOf(lastAgent) > turns.indexOf(lastPerson) ? lastAgent : undefined;
  const before = lastPerson ? [...turns.slice(0, turns.indexOf(lastPerson))].reverse().find((t) => t.speaker === "agent") : undefined;
  const lines = (lastPerson ? (answer ? [lastPerson, answer] : [before, lastPerson]) : [lastAgent]).filter((t): t is VoiceTurn => !!t);
  const thinking = status === "thinking";
  const latest = lastAgent;
  const total = responseOf(latest);
  const parts = partsOf(latest?.latency);
  const scale = Math.max(budget * 1.25, total ?? 0, 1);
  const delta = total === undefined ? undefined : total - budget;
  const p50 = percentile(agentTurns.map(responseOf).filter(isNum), 50);
  const busy = status === "thinking" || status === "speaking";
  const tone = paused ? undefined : STATUS_TONE[status];
  const budgetAt = Math.min(100, (budget / scale) * 100);
  const agentName = String(agent?.name ?? "").trim() || "Agent";
  const person = String(personName ?? "").trim() || "You";
  const markId = agent.id || agent.name || "agent";
  const avatar = (speaker: VoiceTurn["speaker"]) =>
    speaker === "agent" ? (
      <Mark id={markId} />
    ) : personAvatar ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="ui-vsnc__avatar" src={personAvatar} alt="" />
    ) : (
      <span className="ui-vsnc__avatar" data-initial="">
        {[...person][0].toUpperCase()}
      </span>
    );

  // Each turn is announced once it is over, never word by word.
  const [said, setSaid] = useState("");
  // When the call ends, the last turn is over too, so it gets announced as well.
  const done = status === "ended" ? turns[turns.length - 1] : turns.length > 1 ? turns[turns.length - 2] : undefined;
  useEffect(() => {
    if (!done) return;
    const text = done.speaker === "agent" && isNum(done.spoken) ? wholeWords(done.text, done.spoken) : done.text;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- announce the finished turn once
    setSaid(`${done.speaker === "agent" ? agentName : person}: ${text}${done.interrupted ? " (interrupted)" : ""}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per finished turn, like upstream
  }, [done?.id, done?.interrupted]);

  const style = {
    ...(agent.color ? { "--ui-vsnc-agent": agent.color } : null),
    ...(height === null ? null : { height }),
  } as CSSProperties;

  return (
    <section
      ref={rootRef}
      className={["ui-vsnc", className].filter(Boolean).join(" ")}
      data-status={status}
      data-paused={paused || undefined}
      data-resizing={resizing || undefined}
      style={style}
      aria-label={`Voice call with ${agentName}`}
    >
      <div className="ui-vsnc__body" ref={bodyRef}>
        <header className="ui-vsnc__head">
          <Mark id={markId} busy={busy && !paused} />
          <h3 className="ui-vsnc__title" dir="auto">
            {String(title ?? "").trim() || agentName}
          </h3>
          {subtitle && (
            <span className="ui-vsnc__sub" dir="auto">
              {subtitle}
            </span>
          )}
          {settings && settings.some((s) => s.items?.length) && <Settings sections={settings} />}
        </header>
        <div className="ui-vsnc__panel">
          <div className="ui-vsnc__row">
            <b className="ui-vsnc__turn">{personTurns ? `Turn ${personTurns}` : "Waiting"}</b>
            <span className="ui-vsnc__badge" data-tone={tone} role="status">
              {paused ? "Paused" : (STATUS_TEXT[status] ?? status)}
            </span>
          </div>
          {showTranscript && (
            <div className="ui-vsnc__words">
              {lines.length === 0 && <p className="ui-vsnc__hint">{status === "connecting" ? "Connecting the call…" : "Waiting for someone to speak"}</p>}
              {lines.map((turn) => {
                const isAgent = turn.speaker === "agent";
                const upTo = isAgent && isNum(turn.spoken) ? Math.max(0, turn.spoken) : turn.text.length;
                const ahead = turn.text.slice(upTo).match(/^(\s*\S+){0,6}/)?.[0] ?? "";
                const shown = isAgent && turn.interrupted ? wholeWords(turn.text, upTo) : isAgent && upTo < turn.text.length ? turn.text.slice(0, upTo) + ahead : turn.text;
                const words = shown.match(/\S+\s*/g) ?? [];
                const starts = words.map((_, i) => words.slice(0, i).reduce((n, w) => n + w.length, 0));
                return (
                  <p key={turn.id} className="ui-vsnc__line" data-speaker={turn.speaker}>
                    <span className="ui-vsnc__speaker" dir="auto">
                      {avatar(turn.speaker)}
                      <span>{isAgent ? agentName : person}</span>
                    </span>
                    <span className="ui-vsnc__text" dir="auto">
                      <span>
                        {words.map((word, i) => (
                          <span key={i} className="ui-vsnc__w" data-said={!isAgent || turn.interrupted || starts[i] < upTo || undefined}>
                            {word}
                          </span>
                        ))}
                        {isAgent && turn.interrupted && <span className="ui-vsnc__cut">Interrupted</span>}
                      </span>
                    </span>
                  </p>
                );
              })}
            </div>
          )}
          <div className="ui-vsnc__lanes">
            <span className="ui-vsnc__lane-name" style={{ top: LANE_H / 2 - 8 }} dir="auto">
              {avatar("person")}
              <span>{person}</span>
            </span>
            <span className="ui-vsnc__lane-name" style={{ top: 60 }} dir="auto">
              {avatar("agent")}
              <span>{agentName}</span>
            </span>
            <div className="ui-vsnc__track" style={{ height: TRACK_H }}>
              <canvas ref={canvasRef} className="ui-vsnc__canvas" aria-hidden="true" />
              {pauses.map((span) => {
                const turn = turns.find((t) => t.id === span.id);
                const ms = responseOf(turn) ?? (span.to - span.from) * STEP;
                const split = shares(turn?.latency);
                const slow = ms > budget;
                const label = `Answered in ${fmtMs(ms)}${slow ? `, ${fmtMs(ms - budget)} over budget` : ""}${split.length ? ` – ${split.map((p) => `${p.label} ${p.text}`).join(", ")}` : ""}`;
                return (
                  <span key={span.id} ref={pauseRef(span.id)} className="ui-vsnc__pause" data-from={span.from} data-to={span.to} data-slow={slow || undefined} style={{ top: LANE_H }}>
                    <button type="button" className="ui-vsnc__pause-label" aria-label={label}>
                      <b>{fmtMs(ms)}</b>
                      <span className="ui-vsnc__tag" aria-hidden="true">
                        <span className="ui-vsnc__tag-head">
                          <b>{fmtMs(ms)}</b>
                          <span>{slow ? `${fmtMs(ms - budget)} over` : "voice to voice"}</span>
                        </span>
                        {split.length > 0 && (
                          <span className="ui-vsnc__parts">
                            {split.map((p, i) => (
                              <span key={`${p.label}-${i}`} className="ui-vsnc__part">
                                <i style={{ background: p.color }} />
                                <span className="ui-vsnc__part-label" dir="auto">
                                  {p.label}
                                </span>
                                <span className="ui-vsnc__part-pct">{p.text}</span>
                              </span>
                            ))}
                          </span>
                        )}
                      </span>
                    </button>
                  </span>
                );
              })}
              {thinking && thinkFrom !== null && (
                <span ref={pauseRef("__think")} className="ui-vsnc__pause" data-live="" data-from={thinkFrom} data-to="now" style={{ top: LANE_H }} aria-hidden="true">
                  <span className="ui-vsnc__pause-label">
                    <b>0 ms</b>
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="ui-vsnc__panel">
          <div className="ui-vsnc__big-row">
            <span className="ui-vsnc__big">
              {/* The canvas loop writes into these while thinking; a new key when thinking ends lets React redraw them. */}
              <b key={thinking ? "live-num" : "num"} ref={bigNumRef}>{thinking ? "0" : total === undefined ? "—" : fmtMs(total).split(" ")[0]}</b>
              {(thinking || total !== undefined) && <span key={thinking ? "live-unit" : "unit"} ref={bigUnitRef}>{thinking ? "ms" : fmtMs(total ?? 0).split(" ")[1]}</span>}
              <span className="ui-vsnc__big-label">voice to voice</span>
            </span>
            {thinking ? (
              <span key="measuring" className="ui-vsnc__badge">
                Measuring
              </span>
            ) : delta === undefined ? null : (
              <span key="delta" className="ui-vsnc__badge" data-tone={delta > 0 ? "red" : "green"}>
                {fmtMs(Math.abs(delta))} {delta > 0 ? "over" : "under"}
              </span>
            )}
          </div>
          <div
            className="ui-vsnc__bar"
            data-waiting={thinking || undefined}
            role="img"
            aria-label={total === undefined ? "No answer yet" : `${fmtMs(total)} of a ${fmtMs(budget)} budget${parts.length ? ": " + parts.map((p) => `${p.label} ${fmtMs(p.ms)}`).join(", ") : ""}`}
          >
            {parts.length ? (
              parts.map((p, i) => (
                <span
                  key={`${p.label}-${i}`}
                  className="ui-vsnc__seg"
                  data-dim={(hot !== null && hot !== i) || undefined}
                  onPointerEnter={() => setHot(i)}
                  onPointerLeave={() => setHot(null)}
                  style={{ width: `calc(${(p.ms / scale) * 100}% - ${(2 * (parts.length - 1)) / parts.length}px)`, background: p.color }}
                />
              ))
            ) : total === undefined ? null : (
              <span className="ui-vsnc__seg" style={{ width: `${(total / scale) * 100}%` }} />
            )}
            <i className="ui-vsnc__budget" style={{ left: `${budgetAt}%` }} />
          </div>
          {parts.length > 0 ? (
            <dl className="ui-vsnc__legend" data-waiting={thinking || undefined}>
              {parts.map((p, i) => (
                <div
                  key={`${p.label}-${i}`}
                  className="ui-vsnc__legend-item"
                  style={{ "--ui-vsnc-c": p.color } as CSSProperties}
                  data-dim={(hot !== null && hot !== i) || undefined}
                  data-hot={hot === i || undefined}
                  tabIndex={0}
                  aria-label={`${p.label}: ${fmtMs(p.ms)}${total ? `, ${Math.round((p.ms / total) * 100)}% of the wait` : ""}`}
                  onPointerEnter={() => setHot(i)}
                  onPointerLeave={() => setHot(null)}
                  onFocus={() => setHot(i)}
                  onBlur={() => setHot(null)}
                >
                  <dt dir="auto">
                    <span className="ui-vsnc__legend-icon" aria-hidden="true">
                      {p.icon ?? partIcon(p.label)}
                    </span>
                    <span className="ui-vsnc__legend-label">{p.label}</span>
                  </dt>
                  <dd>
                    <CountUp value={p.ms} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="ui-vsnc__legend-wait" aria-hidden="true" />
          )}
        </div>
        <p className="ui-vsnc__sr" aria-live="polite">
          {said}
        </p>
        <footer className="ui-vsnc__foot">
          <span className="ui-vsnc__stats">
            {status === "ended" && <span className="ui-vsnc__stat">Call ended</span>}
            {callMs !== null && (
              <span className="ui-vsnc__stat" title="Call time">
                <Icon d={CLOCK} />
                {fmtClock(callMs)}
              </span>
            )}
            <span className="ui-vsnc__stat">
              <Icon d={BUBBLE} />
              {personTurns} {personTurns === 1 ? "turn" : "turns"}
            </span>
            {p50 !== undefined && (
              <span className="ui-vsnc__stat" title="Median voice to voice">
                <Icon d={GAUGE} />
                P50 {fmtMs(p50)}
              </span>
            )}
          </span>
          {status !== "ended" && (
            <span className="ui-vsnc__actions">
              <button type="button" className="ui-vsnc__btn" aria-pressed={paused} onClick={() => onPauseChange?.(!paused)}>
                <Icon d={paused ? PLAY : PAUSE} />
                {paused ? "Resume" : "Pause"}
              </button>
              <button type="button" className="ui-vsnc__btn ui-vsnc__btn--main" onClick={onBargeIn} disabled={status === "connecting"}>
                <Icon d={MIC} />
                Barge in
              </button>
            </span>
          )}
        </footer>
      </div>
    </section>
  );
}

export default VoiceSession;
