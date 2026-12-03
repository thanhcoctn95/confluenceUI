/* Adapted from Affect UI (components/rate-limit-planner-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import "./index.css";

/*
 * Rate Limit Planner – plan when agents run so they stay under one API rate limit: the day's modelled load as
 * a line chart (measured load solid, plan dashed, the picked run in its color, overflow red), one row per run
 * with a bar to drag, Spread out to lower the peak, Add run, an editor per run and a footer verdict with a fix.
 */

export type PlannedRun = {
  id: string;
  name: string;
  /** Start, in minutes after midnight */
  at: number;
  /** Peak tokens per minute */
  peak: number;
  /** Minutes until the run reaches its peak (default 30) */
  rise?: number;
  /** Minutes until its load has halved again – the tail (default 45) */
  halfLife?: number;
  days?: "daily" | "weekdays" | "weekend";
  /** Any CSS color – by default each run takes the next palette color */
  color?: string;
};

export type RateLimitPlannerProps = {
  runs?: PlannedRun[];
  defaultRuns?: PlannedRun[];
  onRunsChange?: (runs: PlannedRun[]) => void;
  /** The API's limit in tokens per minute */
  limit: number;
  /** Share of the limit to stay under – above it the badge says Close to limit */
  buffer?: number;
  startHour?: number;
  checkpoint?: { at: number; label: string };
  /** The time now, in minutes after midnight */
  now?: number;
  /** Measured tokens per minute from the window's start up to now */
  actual?: number[];
  today?: "weekdays" | "weekend";
  selected?: string;
  onSelectedChange?: (id: string) => void;
  title?: string;
  className?: string;
};

const DAY = 1440;
const STEP = 5;
const SCALE = 1.3;
const SOFT = 28;
const TAIL = 0.12;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const clock = (m: number) => {
  const t = ((Math.round(m) % DAY) + DAY) % DAY;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
const compact = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${Math.round(n)}`);
const finite = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
// Broken numbers from an API fall back to safe values instead of breaking the chart.
const sanitize = (run: PlannedRun): PlannedRun => ({
  ...run,
  at: ((Math.round(finite(run.at, 0)) % 1440) + 1440) % 1440,
  peak: Math.max(0, finite(run.peak, 0)),
  rise: run.rise === undefined ? undefined : Math.max(1, finite(run.rise, 30)),
  halfLife: run.halfLife === undefined ? undefined : Math.max(1, finite(run.halfLife, 45)),
});
const PALETTE = [
  "var(--aui-blue, #0190fe)",
  "var(--aui-purple, #a651f0)",
  "var(--aui-teal, #13b3a0)",
  "var(--aui-pink, #ee3e9e)",
  "var(--aui-cyan, #14b3f0)",
  "var(--aui-green, #5fc88a)",
  "var(--aui-amber, #e8b000)",
];
const newRunId = () => `run-${Date.now().toString(36)}`;
const runsToday = (run: PlannedRun, today: string) => !run.days || run.days === "daily" || run.days === today;

/** A run's load `t` minutes after its start: an S-shaped climb over `rise`, then a tail that halves every `halfLife`. */
const loadAt = (run: PlannedRun, t: number, peak: number) => {
  if (t < 0) return 0;
  const rise = Math.max(1, run.rise ?? 30);
  if (t < rise) {
    const p = t / rise;
    return peak * p * p * (3 - 2 * p);
  }
  const after = t - rise;
  return peak * 0.5 ** ((Math.sqrt(after * after + 784) - SOFT) / Math.max(1, run.halfLife ?? 45));
};
/** Minutes a run's bar covers: until its load has fallen below TAIL of its peak. */
const footprint = (run: PlannedRun) => {
  let t = Math.max(1, run.rise ?? 30);
  while (t < DAY && loadAt(run, t, 1) > TAIL) t += STEP;
  return t;
};
const addLoad = (into: Float64Array, run: PlannedRun, from: number, peak: number) => {
  for (let m = from; m < DAY; m++) {
    const v = loadAt(run, m - from, peak);
    if (v < peak * 0.002 && m - from > 60) break;
    into[m] += v;
  }
};

/** The modelled load of `runs`, one value per minute from `startHour`. */
export function plannedLoad(runs: PlannedRun[], { startHour = 6, day = "weekdays" }: { startHour?: number; day?: "weekdays" | "weekend" } = {}) {
  const total = new Float64Array(DAY);
  for (const run of runs) if (runsToday(run, day)) addLoad(total, run, (((run.at - startHour * 60) % DAY) + DAY) % DAY, run.peak);
  return total;
}

/** Catmull-Rom through the points, as cubic Béziers. */
const smoothPath = (pts: [number, number][]) => {
  if (!pts.length) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[Math.max(0, i - 1)];
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const [x3, y3] = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C ${x1 + (x2 - x0) / 6} ${y1 + (y2 - y0) / 6}, ${x2 - (x3 - x1) / 6} ${y2 - (y3 - y1) / 6}, ${x2} ${y2}`;
  }
  return d;
};

/** A symmetric 3×3 glyph derived from the run's id. */
const markBits = (id: string) => {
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

/**
 * A number input that can be cleared and retyped: the text lives in a draft while editing and only valid
 * values (≥ min) are committed, so emptying "40" to type "60" doesn't snap to the minimum on the way.
 */
function NumberField({ value, min, step, onCommit }: { value: number; min: number; step: number; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="number"
      min={min}
      step={step}
      value={draft ?? value}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        const n = Number(text);
        if (text.trim() !== "" && Number.isFinite(n) && n >= min) onCommit(n);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

function Mark({ id }: { id: string }) {
  return (
    <span className="ui-rlpc__mark" aria-hidden="true">
      {markBits(id).map((on, i) => (
        <i key={i} data-on={on ? "" : undefined} />
      ))}
    </span>
  );
}

const RemoveIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);
const MoreIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3.5" cy="8" r="1.25" />
    <circle cx="8" cy="8" r="1.25" />
    <circle cx="12.5" cy="8" r="1.25" />
  </svg>
);
const PlusIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const SpreadIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 11.5c1.6 0 2-6 3.5-6s1.9 6 3.5 6 1.9-6 3.5-6" />
    <path d="M2.5 13.5h11" />
  </svg>
);

const Num = ({ v, w }: { v: string; w: number }) => (
  <span className="ui-rlpc__n" style={{ "--w": w } as CSSProperties}>
    {v}
  </span>
);

type Curves = { total: Float32Array; sel: Float32Array };
const zeros = (n: number): Curves => ({ total: new Float32Array(n), sel: new Float32Array(n) });

export function RateLimitPlanner({
  runs,
  defaultRuns = [],
  onRunsChange,
  limit,
  buffer = 0.8,
  startHour = 6,
  checkpoint,
  now,
  today = "weekdays",
  actual,
  selected,
  onSelectedChange,
  title = "Rate limit",
  className,
}: RateLimitPlannerProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [ownRuns, setOwnRuns] = useState(defaultRuns);
  const all = useMemo(() => (runs ?? ownRuns).map(sanitize), [runs, ownRuns]);
  const cap = Number.isFinite(limit) && limit > 0 ? limit : 1;
  const commit = (next: PlannedRun[]) => {
    if (runs === undefined) setOwnRuns(next);
    onRunsChange?.(next);
  };
  const peakOf = (run: PlannedRun) => run.peak;
  const list = useMemo(() => all.filter((run) => runsToday(run, today)), [all, today]);
  const colorOf = (run: PlannedRun) => run.color ?? PALETTE[Math.max(0, all.findIndex((r) => r.id === run.id)) % PALETTE.length];

  const [ownSelected, setOwnSelected] = useState<string>();
  const picked = selected ?? ownSelected;
  const start = startHour * 60;
  const offset = (m: number) => (((m - start) % DAY) + DAY) % DAY;
  const nowAt = now === undefined ? null : offset(now);
  const activeId = list.some((run) => run.id === picked) ? picked : (list.find((run) => nowAt === null || offset(run.at) >= nowAt) ?? list[0])?.id;
  const select = (id: string) => {
    setOwnSelected(id);
    onSelectedChange?.(id);
  };
  const started = (run: PlannedRun) => nowAt !== null && offset(run.at) < nowAt;

  const measured = useMemo(() => {
    if (nowAt === null || !actual?.length) return undefined;
    let last = 0;
    return actual.map((v) => (Number.isFinite(v) && v >= 0 ? (last = v) : last));
  }, [actual, nowAt]);

  const loads = useMemo(() => {
    const total = new Float64Array(DAY);
    const sel = new Float64Array(DAY);
    const without = new Float64Array(DAY);
    for (const run of list) {
      const from = (((run.at - start) % DAY) + DAY) % DAY;
      addLoad(total, run, from, run.peak);
      addLoad(run.id === activeId ? sel : without, run, from, run.peak);
    }
    return { total, sel, without };
  }, [list, activeId, start]);

  const stats = useMemo(() => {
    let peakM = 0;
    let amount = 0;
    for (let m = 0; m < DAY; m++) {
      amount += loads.total[m];
      if (loads.total[m] > loads.total[peakM]) peakM = m;
    }
    const over: [number, number][] = [];
    for (let m = 0; m < DAY; m++) {
      if (loads.total[m] <= cap) continue;
      const last = over[over.length - 1];
      if (last && last[1] === m - 1) last[1] = m;
      else over.push([m, m]);
    }
    return { peakM, peak: loads.total[peakM], amount, over, overWithout: loads.without.some((v) => v > cap) };
  }, [loads, cap]);

  // Measured vs planned over the last hour before now – the pace the rest of the day is read at.
  const pace = useMemo(() => {
    if (!measured || nowAt === null || nowAt < 30) return null;
    let real = 0;
    let plan = 0;
    for (let m = Math.max(0, nowAt - 60); m < Math.min(nowAt, measured.length); m++) {
      real += measured[m];
      plan += loads.total[m];
    }
    if (plan < 1) return null;
    const ratio = real / plan;
    let at = nowAt;
    for (let m = nowAt; m < DAY; m++) if (loads.total[m] > loads.total[at]) at = m;
    return { ratio, peak: loads.total[at] * ratio, at };
  }, [measured, nowAt, loads]);

  // The nearest start that keeps the picked run under the limit, when it alone takes the day over.
  const fix = useMemo(() => {
    const run = list.find((r) => r.id === activeId);
    if (!run || started(run) || !stats.over.length || stats.overWithout) return null;
    const peak = run.peak;
    const fits = (from: number) => {
      for (let m = from; m < DAY; m++) {
        const v = loadAt(run, m - from, peak);
        if (v < 1 && m - from > 60) return true;
        if (loads.without[m] + v > cap) return false;
      }
      return true;
    };
    const at = offset(run.at);
    const earliest = nowAt ?? 0;
    for (let d = STEP; d < DAY; d += STEP) for (const m of [at - d, at + d]) if (m >= earliest && m < 1380 && fits(m)) return { run, at: (m + start) % DAY };
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, activeId, loads, stats, cap, nowAt]);

  /** The quarter-hour within `range` of `from` where the run adds the lowest peak on top of `base`. */
  const bestSlot = (run: PlannedRun, base: Float64Array, earliest: number, from: number, range = DAY) => {
    const peak = peakOf(run);
    let best = from;
    let bestScore = Infinity;
    const lo = Math.max(earliest, from - range);
    const hi = Math.min(DAY - footprint(run), from + range);
    for (let m = Math.ceil(lo / 15) * 15; m <= hi; m += 15) {
      let top = 0;
      for (let t = m; t < DAY; t++) {
        const v = loadAt(run, t - m, peak);
        if (v < peak * 0.01 && t - m > 60) break;
        top = Math.max(top, base[t] + v);
      }
      const score = top + Math.abs(m - from) * 1e-6;
      if (score < bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return best;
  };

  const [gliding, setGliding] = useState(false);
  const glideTimer = useRef(0);
  const glide = () => {
    setGliding(true);
    window.clearTimeout(glideTimer.current);
    glideTimer.current = window.setTimeout(() => setGliding(false), 900);
  };

  const spreadOut = () => {
    const at = new Map(all.map((run) => [run.id, run.at]));
    const from = new Map(all.map((run) => [run.id, offset(run.at)]));
    const movable = list.filter((run) => !started(run));
    for (let pass = 0; pass < 3; pass++)
      for (const run of movable) {
        const base = new Float64Array(DAY);
        for (const other of list) if (other.id !== run.id) addLoad(base, other, offset(at.get(other.id)!), peakOf(other));
        at.set(run.id, (bestSlot(run, base, nowAt ?? 0, from.get(run.id)!, 180) + start) % DAY);
      }
    glide();
    commit(all.map((run) => ({ ...run, at: at.get(run.id)! })));
  };

  const [fresh, setFresh] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string[]>([]);
  const latest = useRef(all);
  useLayoutEffect(() => {
    latest.current = all;
  }, [all]);
  const rootRef = useRef<HTMLDivElement>(null);

  const [editing, setEditing] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const addRun = () => {
    const peaks = list.map((run) => run.peak).sort((a, b) => a - b);
    const draft: PlannedRun = {
      id: newRunId(),
      name: "New run",
      at: 0,
      peak: peaks[Math.floor(peaks.length / 2)] ?? Math.round(cap / 3),
      rise: 40,
      halfLife: 70,
      days: today,
    };
    const earliest = Math.ceil((nowAt ?? 0) / 15) * 15;
    const span = footprint(draft);
    let slot = -1;
    for (let m = earliest; m <= DAY - span && slot < 0; m += 15) {
      let ok = true;
      for (let t = m; t < m + span && ok; t++) ok = loads.total[t] + loadAt(draft, t - m, peakOf(draft)) <= cap * buffer;
      if (ok) slot = m;
    }
    if (slot < 0) slot = bestSlot(draft, loads.total, earliest, earliest);
    const run = { ...draft, at: (slot + start) % DAY };
    glide();
    commit([...all, run]);
    select(run.id);
    setFresh(run.id);
    window.setTimeout(() => setFresh((id) => (id === run.id ? null : id)), 600);
    window.setTimeout(() => setEditing(run.id), 320);
  };

  const removeRun = (id: string) => {
    if (editing === id) setEditing(null);
    const root = rootRef.current;
    const lane = root?.querySelector(`[data-run="${CSS.escape(id)}"]`);
    const hadFocus = !!lane && lane.contains(document.activeElement);
    setLeaving((ids) => [...ids, id]);
    window.setTimeout(() => {
      setLeaving((ids) => ids.filter((x) => x !== id));
      glide();
      commit(latest.current.filter((run) => run.id !== id));
      if (hadFocus && root) {
        const ids = list.map((run) => run.id);
        const next = ids[ids.indexOf(id) + 1] ?? ids[ids.indexOf(id) - 1];
        window.requestAnimationFrame(() =>
          (root.querySelector<HTMLElement>(next ? `[data-run="${CSS.escape(next)}"] .ui-rlpc__bar` : ".ui-rlpc__add") ??
            root.querySelector<HTMLElement>(".ui-rlpc__add"))?.focus(),
        );
      }
    }, 240);
  };

  const patch = (id: string, change: Partial<PlannedRun>) => commit(latest.current.map((run) => (run.id === id ? { ...run, ...change } : run)));
  const closeEditor = (refocus: boolean) => {
    const id = editing;
    const more = id ? editorRef.current?.closest(".ui-rlpc")?.querySelector<HTMLElement>(`[data-more="${CSS.escape(id)}"]`) : null;
    setEditing(null);
    if (refocus && more) window.requestAnimationFrame(() => more.focus());
  };

  useEffect(() => {
    if (!editing) return;
    editorRef.current?.querySelector("input")?.focus();
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!editorRef.current?.contains(target) && !target?.closest?.("[data-more]")) setEditing(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [editing]);

  const chartRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // One sample every 4px; the drawn curves ease toward the target every frame.
  const samples = Math.max(2, Math.round(box.w / 4) + 1);
  const sampleOf = (m: number) => clamp(Math.round((m / 1439) * (samples - 1)), 0, samples - 1);
  const target = useMemo(() => {
    const total = new Float32Array(samples);
    const sel = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const m = Math.min(1439, Math.round((i / (samples - 1)) * 1439));
      total[i] = loads.total[m] / cap;
      sel[i] = loads.sel[m] / cap;
    }
    return { total, sel };
  }, [loads, samples, cap]);

  const animRef = useRef<Curves | null>(null);
  const [shown, setShown] = useState<Curves>(() => zeros(samples));
  useEffect(() => {
    if (!animRef.current || animRef.current.total.length !== samples) animRef.current = zeros(samples);
    const cur = animRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const tick = () => {
      let moving = false;
      for (let i = 0; i < samples; i++)
        for (const key of ["total", "sel"] as const) {
          const delta = target[key][i] - cur[key][i];
          if (Math.abs(delta) > 5e-4) {
            cur[key][i] += reduce ? delta : delta * 0.2;
            moving = true;
          } else cur[key][i] = target[key][i];
        }
      setShown({ total: cur.total.slice(), sel: cur.sel.slice() });
      if (moving) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, samples]);

  const xOf = (i: number) => (i / (samples - 1)) * box.w;
  const yOf = (ratio: number) => box.h * (1 - clamp(ratio, 0, SCALE) / SCALE);
  const drawn = shown.total.length === samples ? shown : zeros(samples);
  const points = (values: Float32Array, last = samples - 1) => Array.from(values.subarray(0, last + 1), (v, i): [number, number] => [xOf(i), yOf(v)]);
  const nowSample = nowAt === null ? -1 : sampleOf(nowAt);
  // No measured minute yet when now sits exactly at the start of the window.
  const actualNow = measured && nowAt !== null && nowAt > 0 && measured.length ? measured[Math.min(nowAt, measured.length) - 1] / cap : null;
  // Ahead of now the plan starts from the measured value and blends back into the model.
  const planned = (() => {
    if (actualNow === null || nowSample < 0) return drawn.total;
    const out = Float32Array.from(drawn.total);
    const gap = actualNow - drawn.total[nowSample];
    for (let i = nowSample; i < samples; i++) out[i] = Math.max(0, out[i] + gap * Math.exp(-(((i - nowSample) / (samples - 1)) * DAY) / 40));
    return out;
  })();
  const planPath = box.w ? smoothPath(points(planned)) : "";
  const selPath = box.w ? smoothPath(points(drawn.sel)) : "";
  const area = (d: string) => (d ? `${d} L ${box.w} ${box.h} L 0 ${box.h} Z` : "");
  const limitY = yOf(1);
  const bufferY = yOf(buffer);
  const nowX = nowAt === null ? null : (nowAt / DAY) * box.w;
  const actualPath = useMemo(() => {
    if (!measured || nowAt === null || !box.w) return "";
    const pts: [number, number][] = [];
    const last = sampleOf(Math.min(nowAt, measured.length) - 1);
    for (let i = 0; i <= last; i++) {
      const m = Math.min(measured.length - 1, Math.round((i / (samples - 1)) * 1439));
      pts.push([xOf(i), yOf((measured[m] ?? 0) / cap)]);
    }
    pts.push([(nowAt / DAY) * box.w, yOf((measured[Math.min(nowAt, measured.length) - 1] ?? 0) / cap)]);
    return smoothPath(pts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measured, nowAt, samples, box.w, box.h, cap]);
  let peakSample = 0;
  for (let i = 1; i < samples; i++) if (drawn.total[i] > drawn.total[peakSample]) peakSample = i;
  const overSamples: [number, number][] = [];
  for (let i = 0; i < samples; i++) {
    if (drawn.total[i] <= 1) continue;
    const last = overSamples[overSamples.length - 1];
    if (last && last[1] === i - 1) last[1] = i;
    else overSamples.push([i, i]);
  }

  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; offset: number } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const minuteAt = (clientX: number) => {
    const r = trackRef.current?.getBoundingClientRect();
    return r ? ((clientX - r.left) / r.width) * DAY : 0;
  };
  const moveTo = (id: string, m: number) => {
    const earliest = nowAt === null ? 0 : Math.ceil(nowAt / STEP) * STEP;
    // Past the last slot of the day there is nowhere left to move to; never put a run in the past.
    if (earliest > 1380) return;
    const at = (clamp(Math.round(m / STEP) * STEP, earliest, 1380) + start) % DAY;
    const run = all.find((r) => r.id === id);
    if (run && run.at !== at) commit(all.map((r) => (r.id === id ? { ...r, at } : r)));
  };
  const onBarDown = (run: PlannedRun) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    select(run.id);
    if (started(run)) return;
    dragRef.current = { id: run.id, offset: minuteAt(event.clientX) - offset(run.at) };
    setDragging(run.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onBarMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (drag) moveTo(drag.id, minuteAt(event.clientX) - drag.offset);
  };
  const onBarUp = () => {
    dragRef.current = null;
    setDragging(null);
  };
  const onBarKey = (run: PlannedRun) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (started(run)) return;
    if (event.key === "Enter") {
      event.preventDefault();
      setEditing(run.id);
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      removeRun(run.id);
      return;
    }
    const step = event.shiftKey ? 60 : 15;
    const key = event.key;
    const at =
      key === "ArrowRight" || key === "ArrowUp"
        ? offset(run.at) + step
        : key === "ArrowLeft" || key === "ArrowDown"
          ? offset(run.at) - step
          : key === "PageUp"
            ? offset(run.at) + 60
            : key === "PageDown"
              ? offset(run.at) - 60
              : key === "Home"
                ? 0
                : key === "End"
                  ? DAY
                  : null;
    if (at !== null) {
      event.preventDefault();
      select(run.id);
      moveTo(run.id, at);
    }
  };

  const [hoverAt, setHoverAt] = useState<number | null>(null);
  const onChartMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current) return setHoverAt(null);
    const r = event.currentTarget.getBoundingClientRect();
    const m = ((event.clientX - r.left) / r.width) * DAY;
    setHoverAt(m >= 0 && m < DAY ? Math.floor(m) : null);
  };
  const hoverValue = hoverAt === null ? 0 : measured && nowAt !== null && hoverAt < nowAt ? (measured[hoverAt] ?? 0) : loads.total[hoverAt];

  const pct = (m: number) => `${(m / DAY) * 100}%`;
  const isOver = stats.over.length > 0;
  const isClose = !isOver && stats.peak > cap * buffer;
  const active = list.find((run) => run.id === activeId);
  const check = checkpoint ? { ...checkpoint, m: offset(checkpoint.at), load: loads.total[offset(checkpoint.at)] } : null;
  const ticks = Array.from({ length: 8 }, (_, i) => ({ m: i * 180, label: `${String((startHour + i * 3) % 24).padStart(2, "0")}:00` }));
  const overRange = isOver ? `${clock(stats.over[0][0] + start)}–${clock(stats.over[stats.over.length - 1][1] + start + 1)}` : "";
  const share = (v: number) => `${Math.round((v / cap) * 100)}%`;

  const verdict = isOver ? (
    stats.overWithout ? (
      <>Over the limit even without {active?.name ?? "this run"} – try Spread out, or move another run</>
    ) : (
      <>
        {active?.name ?? "This run"} takes the day over the limit at {clock(stats.over[0][0] + start)}.{fix ? <> It fits at {clock(fix.at)}.</> : null}
      </>
    )
  ) : pace && Math.abs(pace.ratio - 1) >= 0.03 ? (
    <>
      Today runs <Num v={`${Math.round(Math.abs(pace.ratio - 1) * 100)}%`} w={3.9} /> {pace.ratio > 1 ? "above" : "below"} plan – at this pace the peak
      reaches <Num v={share(pace.peak)} w={4.9} /> of the limit at {clock(pace.at + start)}
    </>
  ) : check ? (
    check.load >= cap / 100 ? (
      <>
        <Num v={compact(check.load)} w={3.9} /> / min still running when the {check.label.toLowerCase()} starts at {clock(check.at)}
      </>
    ) : (
      <>All quiet by the {check.label.toLowerCase()} at {clock(check.at)}</>
    )
  ) : (
    <>Stays under the limit all day</>
  );

  return (
    <div
      ref={rootRef}
      className={["ui-rlpc", className].filter(Boolean).join(" ")}
      data-over={isOver ? "" : undefined}
      data-gliding={gliding ? "" : undefined}
      style={active ? ({ "--ui-rlpc-accent": colorOf(active) } as CSSProperties) : undefined}
    >
      <header className="ui-rlpc__head">
        <div className="ui-rlpc__heading">
          <h3 className="ui-rlpc__title">{title}</h3>
          <p className="ui-rlpc__sub">
            {list.length} {list.length === 1 ? "run" : "runs"} · {compact(stats.amount)} tokens · {compact(cap)} / min
          </p>
        </div>
        <div className="ui-rlpc__head-end">
          <span className="ui-rlpc__badge" data-state={isOver ? "over" : isClose ? "close" : "ok"}>
            {isOver ? `Over limit · ${overRange}` : isClose ? `Close to limit · peak ${share(stats.peak)}` : `Under limit · peak ${share(stats.peak)}`}
          </span>
          <button type="button" className="ui-rlpc__btn" onClick={spreadOut} disabled={!list.some((run) => !started(run))}>
            <SpreadIcon />
            Spread out
          </button>
        </div>
      </header>
      <div className="ui-rlpc__body">
        <div className="ui-rlpc__row ui-rlpc__row--chart">
          <div className="ui-rlpc__scale" aria-hidden="true">
            <span style={{ top: limitY }} data-limit="">
              {compact(cap)}
            </span>
            <span style={{ top: bufferY }}>{compact(cap * buffer)}</span>
          </div>
          <div ref={chartRef} className="ui-rlpc__chart" onPointerMove={onChartMove} onPointerLeave={() => setHoverAt(null)}>
            <svg className="ui-rlpc__svg" width={box.w} height={box.h} aria-hidden="true">
              <defs>
                <linearGradient id={`${uid}-gray`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" className="ui-rlpc__stop-gray" />
                  <stop offset="1" className="ui-rlpc__stop-gray" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${uid}-blue`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" className="ui-rlpc__stop-blue" />
                  <stop offset="1" className="ui-rlpc__stop-blue" stopOpacity="0" />
                </linearGradient>
                <pattern id={`${uid}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect className="ui-rlpc__hatch-bg" width="6" height="6" />
                  <line className="ui-rlpc__hatch-line" x1="0" y1="0" x2="0" y2="6" />
                </pattern>
                <clipPath id={`${uid}-over`}>
                  <rect x="0" y="0" width={box.w} height={Math.max(0, limitY)} />
                </clipPath>
                <clipPath id={`${uid}-future`}>
                  <rect x={nowX ?? 0} y="-20" width={Math.max(0, box.w - (nowX ?? 0))} height={box.h + 40} />
                </clipPath>
              </defs>
              <line className="ui-rlpc__buffer" x1="0" x2={box.w} y1={Math.round(bufferY) + 0.5} y2={Math.round(bufferY) + 0.5} />
              {overSamples.map(([a, b]) => (
                <rect
                  key={a}
                  fill={`url(#${uid}-hatch)`}
                  x={xOf(Math.max(0, a - 0.5))}
                  y="0"
                  width={Math.max(2, xOf(Math.min(samples - 1, b + 0.5)) - xOf(Math.max(0, a - 0.5)))}
                  height={box.h}
                />
              ))}
              <path d={area(planPath)} fill={`url(#${uid}-gray)`} clipPath={measured ? `url(#${uid}-future)` : undefined} />
              <path d={area(selPath)} fill={`url(#${uid}-blue)`} />
              <line className="ui-rlpc__limit" x1="0" x2={box.w} y1={limitY} y2={limitY} />
              <path className="ui-rlpc__line" data-plan={measured ? "" : undefined} d={planPath} clipPath={measured ? `url(#${uid}-future)` : undefined} />
              {actualPath && <path className="ui-rlpc__line" data-actual="" d={actualPath} />}
              <path className="ui-rlpc__line" data-sel="" d={selPath} />
              <path className="ui-rlpc__line" data-over="" d={planPath} clipPath={`url(#${uid}-over)`} />
              {check && <line className="ui-rlpc__checkpoint" x1={(check.m / DAY) * box.w} x2={(check.m / DAY) * box.w} y1="0" y2={box.h} />}
              {nowX !== null && <line className="ui-rlpc__now" x1={nowX} x2={nowX} y1="0" y2={box.h} />}
              {hoverAt !== null && <line className="ui-rlpc__guide" x1={(hoverAt / DAY) * box.w} x2={(hoverAt / DAY) * box.w} y1="0" y2={box.h} />}
            </svg>
            {nowX !== null && (
              <span
                className="ui-rlpc__flag"
                data-now=""
                data-quiet={stats.peak > 0 && Math.abs((stats.peakM / DAY) * box.w - nowX) < 110 ? "" : undefined}
                style={{ left: nowX }}
                aria-hidden="true"
              >
                Now {clock(now ?? 0)}
              </span>
            )}
            {check && (
              <span
                className="ui-rlpc__flag"
                data-side={(check.m / DAY) * box.w + 170 > box.w ? "left" : undefined}
                data-quiet={stats.peak > 0 && Math.abs(((stats.peakM - check.m) / DAY) * box.w) < 110 ? "" : undefined}
                style={{ left: pct(check.m) }}
                aria-hidden="true"
              >
                {check.label} {clock(check.at)}
              </span>
            )}
            {stats.peak > 0 && (
              <span
                className="ui-rlpc__peak"
                data-over={drawn.total[peakSample] > 1 ? "" : undefined}
                data-side={peakSample > (samples - 1) * 0.72 ? "left" : undefined}
                style={{ left: xOf(peakSample), top: yOf(drawn.total[peakSample]) }}
                aria-hidden="true"
              >
                <i />
                <b>
                  Peak {compact(stats.peak)} · {clock(stats.peakM + start)}
                </b>
              </span>
            )}
            {hoverAt !== null && (
              <span className="ui-rlpc__tip" data-side={hoverAt > DAY * 0.72 ? "left" : undefined} style={{ left: pct(hoverAt), top: yOf(hoverValue / cap) }} aria-hidden="true">
                {clock(hoverAt + start)} · {compact(hoverValue)} / min{measured && nowAt !== null && hoverAt < nowAt ? " measured" : ""}
              </span>
            )}
          </div>
        </div>
        <div className="ui-rlpc__row ui-rlpc__row--axis" aria-hidden="true">
          <span />
          <div className="ui-rlpc__axis">
            {ticks.map((tick) => (
              <span key={tick.m} style={{ left: pct(tick.m) }}>
                {tick.label}
              </span>
            ))}
          </div>
        </div>
        <div className="ui-rlpc__lanes" role="group" aria-label="Scheduled runs">
          <div ref={trackRef} className="ui-rlpc__lanes-track" aria-hidden="true">
            {ticks.slice(1).map((tick) => (
              <i key={tick.m} className="ui-rlpc__vline" style={{ left: pct(tick.m) }} />
            ))}
            {check && <i className="ui-rlpc__vline" data-dashed="" style={{ left: pct(check.m) }} />}
            {nowX !== null && <i className="ui-rlpc__vline" data-now="" style={{ left: pct(nowAt ?? 0) }} />}
          </div>
          {list.map((run) => {
            const from = offset(run.at);
            const span = Math.min(footprint(run), DAY - from);
            const on = run.id === activeId;
            const isStarted = started(run);
            const state = isStarted ? (nowAt !== null && nowAt < from + span ? "running" : "done") : undefined;
            const overParts = stats.over
              .map(([a, b]) => [Math.max(a, from), Math.min(b + 1, from + span)])
              .filter(([a, b]) => b > a)
              .map(([a, b]) => ({ left: (a - from) / span, width: (b - a) / span }));
            return (
              <div
                key={run.id}
                className="ui-rlpc__row ui-rlpc__lane"
                data-on={on ? "" : undefined}
                data-state={state}
                data-fresh={fresh === run.id ? "" : undefined}
                data-leaving={leaving.includes(run.id) ? "" : undefined}
                data-editing={editing === run.id ? "" : undefined}
                data-run={run.id}
                style={{ "--k": colorOf(run) } as CSSProperties}
                onPointerDown={() => select(run.id)}
              >
                <div className="ui-rlpc__who">
                  <Mark id={run.id} />
                  <span className="ui-rlpc__name" title={run.name}>
                    {run.name}
                  </span>
                  <span className="ui-rlpc__at">{state === "running" ? "Running" : clock(run.at)}</span>
                </div>
                <div className="ui-rlpc__slot">
                  <button
                    type="button"
                    role="slider"
                    className="ui-rlpc__bar"
                    data-on={on ? "" : undefined}
                    data-state={state}
                    data-drag={dragging === run.id ? "" : undefined}
                    data-tight={(span / DAY) * box.w < 38 ? "" : undefined}
                    style={{ left: `min(${pct(from)}, calc(100% - 18px))`, width: pct(span) }}
                    aria-label={run.name}
                    aria-valuemin={nowAt ?? 0}
                    aria-valuemax={1380}
                    aria-valuenow={from}
                    aria-valuetext={`${run.name} starts at ${clock(run.at)}, up to ${compact(peakOf(run))} tokens a minute${isStarted ? ", already started" : ""}`}
                    aria-disabled={isStarted || undefined}
                    aria-describedby={`${uid}-verdict`}
                    onPointerDown={onBarDown(run)}
                    onPointerMove={onBarMove}
                    onPointerUp={onBarUp}
                    onPointerCancel={onBarUp}
                    onFocus={() => select(run.id)}
                    onKeyDown={onBarKey(run)}
                  >
                    {overParts.map((part) => (
                      <span key={part.left} className="ui-rlpc__bar-over" style={{ left: `${part.left * 100}%`, width: `${part.width * 100}%` }} />
                    ))}
                    <span className="ui-rlpc__bar-peak">{compact(peakOf(run))}</span>
                  </button>
                  {!isStarted && (
                    <span className="ui-rlpc__row-tools">
                      <button type="button" className="ui-rlpc__square" aria-label={`Remove ${run.name}`} title="Remove" onClick={() => removeRun(run.id)}>
                        <RemoveIcon />
                      </button>
                      <button
                        type="button"
                        className="ui-rlpc__square"
                        data-more={run.id}
                        aria-label={`Edit ${run.name}`}
                        aria-haspopup="dialog"
                        aria-expanded={editing === run.id}
                        title="Edit"
                        onClick={() => setEditing((id) => (id === run.id ? null : run.id))}
                      >
                        <MoreIcon />
                      </button>
                    </span>
                  )}
                  {editing === run.id && (
                    <div
                      ref={editorRef}
                      className="ui-rlpc__editor"
                      role="dialog"
                      aria-label={`Edit ${run.name}`}
                      onPointerDown={(event) => event.stopPropagation()}
                      onBlur={(event: FocusEvent<HTMLDivElement>) => {
                        const next = event.relatedTarget as Element | null;
                        if (next && !event.currentTarget.contains(next) && !next.closest("[data-more]")) setEditing(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.stopPropagation();
                          closeEditor(true);
                        }
                      }}
                    >
                      <label className="ui-rlpc__field ui-rlpc__field--wide">
                        <span>Name</span>
                        <input type="text" value={run.name} onChange={(event) => patch(run.id, { name: event.target.value })} />
                      </label>
                      <label className="ui-rlpc__field">
                        <span>Starts</span>
                        <input
                          type="time"
                          step={300}
                          value={clock(run.at)}
                          onChange={(event) => {
                            const [h, m] = event.target.value.split(":").map(Number);
                            if (Number.isFinite(h) && Number.isFinite(m)) {
                              glide();
                              moveTo(run.id, offset(h * 60 + m));
                            }
                          }}
                        />
                      </label>
                      <label className="ui-rlpc__field">
                        <span>Peak</span>
                        <span className="ui-rlpc__input-unit">
                          <NumberField min={1} step={1} value={Math.round(run.peak / 1e3)} onCommit={(n) => patch(run.id, { peak: n * 1e3 })} />
                          <i>k / min</i>
                        </span>
                      </label>
                      <label className="ui-rlpc__field">
                        <span>Climbs for</span>
                        <span className="ui-rlpc__input-unit">
                          <NumberField min={1} step={5} value={run.rise ?? 30} onCommit={(n) => patch(run.id, { rise: n })} />
                          <i>min</i>
                        </span>
                      </label>
                      <label className="ui-rlpc__field">
                        <span>Halves every</span>
                        <span className="ui-rlpc__input-unit">
                          <NumberField min={5} step={5} value={run.halfLife ?? 45} onCommit={(n) => patch(run.id, { halfLife: n })} />
                          <i>min</i>
                        </span>
                      </label>
                      <div className="ui-rlpc__editor-foot">
                        <button type="button" className="ui-rlpc__done" onClick={() => closeEditor(true)}>
                          Done
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {!list.length && (
            <div className="ui-rlpc__row ui-rlpc__lane ui-rlpc__empty">
              <span />
              <p>No runs planned for today yet</p>
            </div>
          )}
          <div className="ui-rlpc__row ui-rlpc__add-row">
            <div className="ui-rlpc__who">
              <button type="button" className="ui-rlpc__add" onClick={addRun}>
                <PlusIcon />
                Add run
              </button>
            </div>
          </div>
        </div>
      </div>
      <footer className="ui-rlpc__foot">
        <p id={`${uid}-verdict`} className="ui-rlpc__verdict" aria-live="polite">
          {verdict}
        </p>
        {fix && (
          <button
            type="button"
            className="ui-rlpc__fix"
            onClick={() => {
              glide();
              moveTo(fix.run.id, offset(fix.at));
            }}
          >
            Move to {clock(fix.at)}
          </button>
        )}
      </footer>
    </div>
  );
}

export default RateLimitPlanner;
