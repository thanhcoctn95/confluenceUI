/* Adapted from Affect UI (components/scheduled-runs-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import "./index.css";

/*
 * Scheduled Runs – agent tasks sorted into a week of sessions, each with a usage limit. Booked tasks keep their
 * session; Auto sorts the stack in one card at a time (small tasks fill the gaps, big ones are split across
 * sessions), Manual puts the sorted-in cards back. Cards can be dragged, or picked up with Space and moved with
 * the arrow keys; Enter or a click shows a card's details. `planWeek` makes the same plan without the component.
 */

export type ScheduledTaskStat = {
  icon: "files" | "pr" | "tests" | "messages" | "issues" | "links";
  value: number | string;
  label?: string;
};

export type ScheduledTask = {
  id: string;
  title: string;
  /** What it takes out of one session's limit, in the unit of `limit` (percent by default) */
  usage: number;
  agent?: string;
  detail?: string;
  logo?: ReactNode;
  /** Up to two small stats on the card */
  stats?: ScheduledTaskStat[];
  /** Booked: the session it runs in */
  at?: { day: number; session: number };
};

export type ScheduledSlot = { day: number; session: number };

export type ScheduledPart = {
  task: ScheduledTask;
  day: number;
  session: number;
  usage: number;
  part: number;
  parts: number;
};

export type ScheduledAgent = { name: string; logo?: ReactNode };

export type ScheduledRunsProps = {
  tasks: ScheduledTask[];
  /** Column heads – three days read best */
  days?: (string | { name: string; date?: string | number })[];
  /** Row heads – when each session starts */
  sessions?: string[];
  /** The session running now – earlier ones take no new tasks */
  now?: ScheduledSlot;
  /** What one session can take, in the unit of usage */
  limit?: number;
  /** A split task never leaves a piece smaller than this in a session */
  minPiece?: number;
  agents?: ScheduledAgent[];
  defaultMode?: "auto" | "manual";
  /** In Auto: sorts the stack in on its own – after 800ms, or after the number of ms */
  autoRun?: boolean | number;
  /** Clears the week and sorts in again, over and over – for demos */
  loop?: boolean;
  title?: string;
  note?: string;
  onScheduled?: (parts: ScheduledPart[]) => void;
  onPlace?: (task: ScheduledTask, parts: ScheduledPart[]) => void;
  onMove?: (part: ScheduledPart, to: ScheduledSlot) => void;
  className?: string;
};

type Piece = { cell: number; usage: number };
type Load = { used: number[]; count: number[] };
type Chip = {
  key: string;
  task: ScheduledTask;
  cell: number;
  usage: number;
  part: number;
  parts: number;
  booked?: boolean;
  manual?: boolean;
};
type Drag = { kind: "task"; id: string } | { kind: "card"; key: string; from: number; usage: number };
type Flight = { id: string; key: string; rest: Chip[] };
type Info = { of: Drag; left: number; top: number };
type KeyHold = { d: Drag; at: number; from: HTMLElement };

const DAYS = ["Mon", "Tue", "Wed"];
const SESSIONS = ["07:00", "12:00", "17:00"];
const MAX_CARDS = 2;
const FLY_MS = 640;
const INFO_WIDTH = 264;
const NEXT_MS = 160;

const usageOf = (task: ScheduledTask) => (Number.isFinite(task.usage) ? Math.max(1, task.usage) : 0);

// Where a task goes from `from` on. Auto (no mode) never splits a task that fits one session; "booked" puts it in
// `from` whatever is there; "drop" starts at `from` and runs on into the next sessions, then wraps to `earliest`.
function fit(task: ScheduledTask, from: number, load: Load, limit: number, minPiece: number, mode?: "booked" | "drop", earliest = from): Piece[] | null {
  let left = usageOf(task);
  if (left <= 0) return null;
  const whole = left <= limit && mode !== "drop";
  const pieces: Piece[] = [];
  const cells = Array.from({ length: load.used.length }, (_, i) => i).filter((i) => i >= from);
  if (mode === "drop") for (let i = earliest; i < from; i++) cells.push(i);
  for (const cell of cells) {
    if (left <= 0) break;
    const room = limit - load.used[cell];
    let take = 0;
    if (mode === "booked" && cell === from) take = whole ? left : Math.min(left, Math.max(room, minPiece));
    else if (load.count[cell] < MAX_CARDS && room > 0) {
      if (whole) take = room >= left ? left : 0;
      else if (room >= Math.min(minPiece, left)) {
        // Leave at least `minPiece` for the next session rather than a sliver (110 → 95 + 15, not 100 + 10).
        let piece = Math.min(room, left);
        if (left - piece > 0 && left - piece < minPiece) piece = left - minPiece;
        take = piece >= Math.min(minPiece, left) ? piece : 0;
      }
    }
    if (take === 0) {
      if (mode === "drop" && cell === from) return null;
      continue;
    }
    pieces.push({ cell, usage: take });
    left -= take;
  }
  return left > 0 && mode !== "booked" ? null : pieces;
}

const commit = (load: Load, pieces: Piece[]) =>
  pieces.forEach((piece) => {
    load.used[piece.cell] += piece.usage;
    load.count[piece.cell] += 1;
  });

/** The plan without the component: booked tasks in their sessions, the rest sorted in from `now` on. */
export function planWeek(tasks: ScheduledTask[], days: number, sessions: number, now: ScheduledSlot = { day: 0, session: 0 }, limit = 100, minPiece = 15) {
  const cells = days * sessions;
  const load: Load = { used: Array(cells).fill(0), count: Array(cells).fill(0) };
  const parts = (task: ScheduledTask, pieces: Piece[]): ScheduledPart[] =>
    pieces.map((piece, i) => ({
      task,
      day: Math.floor(piece.cell / sessions),
      session: piece.cell % sessions,
      usage: piece.usage,
      part: i + 1,
      parts: pieces.length,
    }));
  const booked: ScheduledPart[] = [];
  const placed: ScheduledPart[][] = [];
  const unplaced: ScheduledTask[] = [];
  for (const task of tasks) {
    if (!task.at) continue;
    const cell = task.at.day * sessions + task.at.session;
    if (cell < 0 || cell >= cells) continue;
    const pieces = fit(task, cell, load, limit, minPiece, "booked") ?? [];
    commit(load, pieces);
    booked.push(...parts(task, pieces));
  }
  const start = Math.max(0, now.day * sessions + now.session);
  for (const task of tasks) {
    if (task.at) continue;
    const pieces = fit(task, start, load, limit, minPiece);
    if (pieces) {
      commit(load, pieces);
      placed.push(parts(task, pieces));
    } else unplaced.push(task);
  }
  return { booked, placed, unplaced, used: load.used };
}

const pct = (v: number) => `${Math.round(v)}%`;
const shareOf = (usage: number, limit: number) => (Number.isFinite(usage) ? pct((Math.max(1, usage) / limit) * 100) : "–");
const compact = (v: number | string) =>
  typeof v === "number" && v >= 1e4 ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v) : String(v);

export function ScheduledRuns({
  tasks: tasksProp,
  days = DAYS,
  sessions = SESSIONS,
  now = { day: 0, session: 0 },
  limit = 100,
  minPiece = 15,
  agents,
  defaultMode = "auto",
  autoRun = false,
  loop = false,
  title = "This week",
  note,
  onScheduled,
  onPlace,
  onMove,
  className,
}: ScheduledRunsProps) {
  // Parents often pass a fresh array every render (a filter, or state set from onScheduled). Only a change in
  // content counts as new tasks; otherwise the schedule would reset on every parent render.
  const tasksKey = JSON.stringify(tasksProp.map((t) => [t.id, t.title, t.usage, t.agent, t.detail, t.at?.day, t.at?.session, t.stats]));
  const [stable, setStable] = useState({ key: tasksKey, tasks: tasksProp });
  if (stable.key !== tasksKey) setStable({ key: tasksKey, tasks: tasksProp });
  const tasks = stable.key === tasksKey ? stable.tasks : tasksProp;
  const perDay = sessions.length;
  const cells = days.length * perDay;
  const nowCell = now.day * perDay + now.session;
  const toPart = (chip: Chip): ScheduledPart => ({
    task: chip.task,
    day: Math.floor(chip.cell / perDay),
    session: chip.cell % perDay,
    usage: chip.usage,
    part: chip.part,
    parts: chip.parts,
  });
  const bookedChips = useMemo<Chip[]>(
    () =>
      planWeek(
        tasks.filter((task) => task.at),
        days.length,
        perDay,
        undefined,
        limit,
        minPiece,
      ).booked.map((part, i) => ({
        key: `booked-${i}`,
        task: part.task,
        cell: part.day * perDay + part.session,
        usage: part.usage,
        part: part.part,
        parts: part.parts,
        booked: true,
      })),
    [tasks, days.length, perDay, limit, minPiece],
  );
  const queue = useMemo(() => tasks.filter((task) => !task.at), [tasks]);
  const [chips, setChips] = useState<Chip[]>(bookedChips);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [running, setRunning] = useState(false);
  const [fresh, setFresh] = useState<string[]>([]);
  const [held, setHeld] = useState<Drag | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const [mode, setMode] = useState(defaultMode);
  const [hovered, setHovered] = useState(false);
  const [agent, setAgent] = useState<string | null>(null);
  const [info, setInfo] = useState<Info | null>(null);
  const [announce, setAnnounce] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const placedIds = new Set(chips.map((chip) => chip.task.id));
  const waiting = queue.filter((task) => !placedIds.has(task.id) && !skipped.includes(task.id));
  const left = queue.filter((task) => !placedIds.has(task.id)).length;
  const loadOf = (list: Chip[], except?: string): Load => {
    const load: Load = { used: Array(cells).fill(0), count: Array(cells).fill(0) };
    for (const chip of list)
      if (chip.key !== except) {
        load.used[chip.cell] += chip.usage;
        load.count[chip.cell] += 1;
      }
    return load;
  };
  const toChips = (task: ScheduledTask, pieces: Piece[]): Chip[] =>
    pieces.map((piece, i) => ({ key: `${task.id}#${i + 1}`, task, cell: piece.cell, usage: piece.usage, part: i + 1, parts: pieces.length }));

  // Clears the week back to the booked tasks: on mount, when the tasks change and every loop round.
  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setRunning(false);
    setFlight(null);
    setChips(bookedChips);
    setSkipped([]);
    setFresh([]);
    setTouched(false);
    pausedRef.current = false;
  }, [bookedChips]);
  // Reset during render when the tasks change (setState in an effect is off-limits here); timers go in the effect.
  const [resetFor, setResetFor] = useState(bookedChips);
  if (resetFor !== bookedChips) {
    setResetFor(bookedChips);
    setRunning(false);
    setFlight(null);
    setChips(bookedChips);
    setSkipped([]);
    setFresh([]);
    setTouched(false);
  }
  useEffect(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    pausedRef.current = false;
  }, [reset]);

  // One step of Auto: the next task that fits flies into its first session; the flight's end runs the next step.
  const step = useRef<() => void>(() => {});
  const stepNow = () => {
    if (pausedRef.current) return setRunning(false);
    const list = chips;
    const nope: string[] = [];
    for (const task of queue) {
      if (placedIds.has(task.id) || skipped.includes(task.id)) continue;
      const pieces = fit(task, Math.max(0, nowCell), loadOf(list), limit, minPiece);
      if (!pieces) {
        nope.push(task.id);
        continue;
      }
      const made = toChips(task, pieces);
      if (nope.length) setSkipped((prev) => [...prev, ...nope]);
      setChips((prev) => [...prev, made[0]]);
      setFlight({ id: task.id, key: made[0].key, rest: made.slice(1) });
      return;
    }
    if (nope.length) setSkipped((prev) => [...prev, ...nope]);
    setRunning(false);
    onScheduled?.(list.map(toPart));
    setAnnounce("Auto-schedule is done");
  };
  useLayoutEffect(() => {
    step.current = stepNow;
  });

  const started = queue.some((task) => placedIds.has(task.id));
  useEffect(() => {
    if (mode !== "auto" || autoRun === false || running || started || touched) return;
    const timer = window.setTimeout(
      () => {
        setRunning(true);
        step.current();
      },
      autoRun === true ? 800 : autoRun,
    );
    return () => window.clearTimeout(timer);
  }, [mode, autoRun, running, started, touched]);
  useEffect(() => {
    if (!loop || mode !== "auto" || running || touched || hovered || waiting.length > 0 || !started) return;
    const timer = window.setTimeout(reset, 3200);
    return () => window.clearTimeout(timer);
  }, [loop, mode, running, touched, hovered, waiting.length, started, reset]);

  const switchMode = (next: "auto" | "manual") => {
    if (next === mode) return;
    setMode(next);
    setTouched(true);
    if (next === "auto") {
      pausedRef.current = false;
      if (!running && waiting.length > 0) {
        setRunning(true);
        step.current();
      }
      return;
    }
    pausedRef.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setRunning(false);
    setFlight(null);
    setSkipped([]);
    setFresh([]);
    setChips((prev) => {
      const manual = new Set(prev.filter((chip) => chip.manual).map((chip) => chip.task.id));
      return prev.filter((chip) => chip.booked || manual.has(chip.task.id));
    });
  };

  const crew = useMemo(
    () => agents ?? [...new Set(tasks.map((task) => task.agent).filter((name): name is string => !!name))].map((name) => ({ name }) as ScheduledAgent),
    [agents, tasks],
  );
  const pickAgent = (name: string) => {
    setTouched(true);
    setAgent((current) => (current === name ? null : name));
  };
  const dimmed = (task: ScheduledTask) => agent !== null && task.agent !== agent;
  const shown = agent ? tasks.filter((task) => task.agent === agent).length : tasks.length;

  // The flight: a copy of the stack card flies to its chip, then the task's other pieces drop in.
  useLayoutEffect(() => {
    if (!flight) return;
    const root = rootRef.current;
    const card = root?.querySelector<HTMLElement>(`[data-card="${CSS.escape(flight.id)}"]`);
    const chip = root?.querySelector<HTMLElement>(`[data-chip="${CSS.escape(flight.key)}"]`);
    const land = () => {
      setChips((prev) => [...prev, ...flight.rest]);
      setFresh(flight.rest.map((part) => part.key));
      setFlight(null);
      later(() => step.current(), NEXT_MS);
    };
    if (!root || !card || !chip || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const timer = window.setTimeout(land, 120);
      return () => window.clearTimeout(timer);
    }
    const box = root.getBoundingClientRect();
    const from = card.getBoundingClientRect();
    const to = chip.getBoundingClientRect();
    const flier = document.createElement("div");
    flier.className = "ui-srn__tile ui-srn__flier";
    flier.innerHTML = card.innerHTML;
    root.append(flier);
    const place = (r: DOMRect) => ({ left: `${r.left - box.left}px`, top: `${r.top - box.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    const animation = flier.animate(
      [
        { ...place(from), borderRadius: "7px", boxShadow: "0 12px 28px -10px rgba(166, 81, 240, 0.28), 0 0 0 1px rgba(166, 81, 240, 0.06)" },
        { offset: 0.55, borderRadius: "7px", boxShadow: "0 16px 32px -12px rgba(166, 81, 240, 0.3), 0 0 0 1px rgba(166, 81, 240, 0.06)" },
        { ...place(to), borderRadius: "7px", boxShadow: "0 0 0 0.5px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.05)" },
      ],
      { duration: FLY_MS, easing: "cubic-bezier(0.32, 0.72, 0.24, 1)", fill: "forwards" },
    );
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      land();
    };
    animation.onfinish = finish;
    const backup = window.setTimeout(finish, 1040);
    return () => {
      // A discarded run (StrictMode, or a new flight) must not land later.
      done = true;
      window.clearTimeout(backup);
      animation.onfinish = null;
      animation.cancel();
      flier.remove();
    };
  }, [flight]);

  const byCell = useMemo(() => {
    const list: Chip[][] = Array.from({ length: cells }, () => []);
    for (const chip of chips) list[chip.cell]?.push(chip);
    return list;
  }, [chips, cells]);
  const usedPct = (cell: number) => Math.min(100, (byCell[cell].reduce((sum, chip) => sum + (chip.key === flight?.key ? 0 : chip.usage), 0) / limit) * 100);
  const dropPieces = (cell: number, drag: Drag | null) => {
    if (!drag || cell < nowCell) return null;
    if (drag.kind === "card") {
      const chip = chips.find((c) => c.key === drag.key);
      return !chip || cell === drag.from ? null : fit({ ...chip.task, usage: chip.usage }, cell, loadOf(chips, drag.key), limit, minPiece, "drop", nowCell);
    }
    const task = queue.find((t) => t.id === drag.id);
    return task ? fit(task, cell, loadOf(chips), limit, minPiece, "drop", nowCell) : null;
  };
  const fits = (cell: number, drag: Drag | null) => dropPieces(cell, drag) !== null;
  // A task's pieces merge within a session and are numbered by time.
  const merge = (list: Chip[], task: ScheduledTask) => {
    const own = list.filter((chip) => chip.task.id === task.id);
    const byCellMap = new Map<number, Chip>();
    for (const chip of own) {
      const prev = byCellMap.get(chip.cell);
      byCellMap.set(chip.cell, prev ? { ...prev, usage: prev.usage + chip.usage, booked: prev.booked || chip.booked } : chip);
    }
    const sorted = [...byCellMap.values()].sort((a, b) => a.cell - b.cell);
    const made = sorted.map((chip, i) => ({ ...chip, key: `${task.id}@${chip.cell}`, part: i + 1, parts: sorted.length, manual: true }));
    return { list: [...list.filter((chip) => chip.task.id !== task.id), ...made], made };
  };
  const drop = (cell: number, drag: Drag) => {
    const pieces = dropPieces(cell, drag);
    if (!pieces) return;
    if (drag.kind === "card") {
      const chip = chips.find((c) => c.key === drag.key);
      if (!chip) return;
      const moved = pieces.map((piece, i) => ({ ...chip, key: `${chip.key}~${i}`, cell: piece.cell, usage: piece.usage }));
      const { list, made } = merge([...chips.filter((c) => c.key !== drag.key), ...moved], chip.task);
      setChips(list);
      setFresh(made.filter((m) => pieces.some((piece) => piece.cell === m.cell)).map((m) => m.key));
      onMove?.(toPart(chip), { day: Math.floor(cell / perDay), session: cell % perDay });
    } else {
      const task = queue.find((t) => t.id === drag.id);
      if (!task || chips.some((chip) => chip.task.id === task.id)) return;
      const { list, made } = merge([...chips, ...toChips(task, pieces)], task);
      setChips(list);
      setFresh(made.map((m) => m.key));
      onPlace?.(task, made.map(toPart));
    }
  };
  const live = useRef({ fits, over, drop });
  useLayoutEffect(() => {
    live.current = { fits, over, drop };
  });

  const sameDrag = (a: Drag, b: Drag) => (a.kind === "card" && b.kind === "card" ? a.key === b.key : a.kind === "task" && b.kind === "task" && a.id === b.id);
  const toggleInfo = (el: HTMLElement, drag: Drag) => {
    const root = rootRef.current;
    if (!root) return;
    if (info && sameDrag(info.of, drag)) return setInfo(null);
    setTouched(true);
    const box = root.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setInfo({ of: drag, left: Math.max(0, Math.min(r.left - box.left, box.width - INFO_WIDTH)), top: r.bottom - box.top + 6 });
  };
  useEffect(() => {
    if (!info) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.(".ui-srn__tile")) setInfo(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInfo(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [info]);

  const endDrag = useRef<((commit: boolean) => void) | null>(null);
  // Unmounting mid-drag must not leave document listeners (and a ghost) behind.
  useEffect(() => () => endDrag.current?.(false), []);
  const runningRef = useRef(running);
  const resume = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    runningRef.current = running;
    resume.current = () => {
      if (!pausedRef.current || mode !== "auto") return;
      pausedRef.current = false;
      if (!running && waiting.length > 0) {
        setRunning(true);
        step.current();
      }
    };
  });

  // A press that moves less than 4px is a click (details); more is a drag with a copy under the pointer.
  const press = (e: ReactPointerEvent<HTMLElement>, drag: Drag, movable: boolean) => {
    if (e.button !== 0) return;
    endDrag.current?.(false);
    const root = rootRef.current;
    const el = e.currentTarget;
    if (!root) return;
    e.preventDefault();
    const pausing = drag.kind === "task" && runningRef.current && !pausedRef.current;
    if (pausing) pausedRef.current = true;
    const r = el.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top };
    let ghost: HTMLElement | null = null;
    const move = (ev: PointerEvent) => {
      if (!ghost) {
        if (!movable || Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 4) return;
        setInfo(null);
        if (runningRef.current || pausing) {
          pausedRef.current = true;
          setMode("manual");
        }
        ghost = el.cloneNode(true) as HTMLElement;
        ghost.removeAttribute("data-chip");
        ghost.removeAttribute("data-card");
        ghost.classList.add("ui-srn__ghost");
        ghost.style.width = `${r.width}px`;
        root.append(ghost);
        setHeld(drag);
        setTouched(true);
      }
      ev.preventDefault();
      const box = root.getBoundingClientRect();
      ghost.style.transform = `translate(${ev.clientX - box.left - start.ox}px, ${ev.clientY - box.top - start.oy}px) rotate(-1.5deg)`;
      const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-cell]");
      setOver(target && root.contains(target) ? Number(target.dataset.cell) : null);
    };
    const end = (ok: boolean) => {
      endDrag.current = null;
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", cancel);
      document.removeEventListener("keydown", key);
      window.removeEventListener("blur", cancel);
      if (!ghost) {
        if (pausing) resume.current();
        if (ok) toggleInfo(el, drag);
        return;
      }
      const target = live.current.over;
      if (ok && target !== null && live.current.fits(target, drag)) {
        ghost.remove();
        live.current.drop(target, drag);
      } else {
        const box = root.getBoundingClientRect();
        const home = el.getBoundingClientRect();
        const flying = ghost;
        flying.animate([{ transform: flying.style.transform }, { transform: `translate(${home.left - box.left}px, ${home.top - box.top}px)` }], {
          duration: 260,
          easing: "cubic-bezier(0.32, 0.72, 0.24, 1)",
          fill: "forwards",
        }).onfinish = () => flying.remove();
        window.setTimeout(() => flying.remove(), 400);
      }
      setHeld(null);
      setOver(null);
    };
    const up = () => end(true);
    const cancel = () => end(false);
    const key = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") end(false);
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", cancel);
    document.addEventListener("keydown", key);
    window.addEventListener("blur", cancel);
    endDrag.current = end;
  };

  const id = useId();
  const keyHold = useRef<KeyHold | null>(null);
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    const key = focusNext.current;
    const chip = key && rootRef.current?.querySelector<HTMLElement>(`[data-chip="${CSS.escape(key)}"]`);
    if (chip) {
      focusNext.current = null;
      chip.focus();
    }
  });
  const dayName = (day: number) => {
    const d = days[day];
    return typeof d === "string" ? d : [d?.name, d?.date].filter((v) => v !== undefined).join(" ");
  };
  const cellName = (cell: number) => `${dayName(Math.floor(cell / perDay))}, ${sessions[cell % perDay]}`;
  const whyNot = (cell: number, drag: Drag) =>
    drag.kind === "card" && cell === drag.from
      ? "it's already here"
      : cell < nowCell
        ? "that session is over"
        : byCell[cell].filter((chip) => drag.kind !== "card" || chip.key !== drag.key).length >= MAX_CARDS
          ? "it's full"
          : "not enough of its limit left";
  const taskOf = (drag: Drag) => (drag.kind === "card" ? chips.find((chip) => chip.key === drag.key)?.task : queue.find((task) => task.id === drag.id));
  const letGo = () => {
    keyHold.current = null;
    setHeld(null);
    setOver(null);
  };
  const pickUp = (drag: Drag, el: HTMLElement) => {
    if (runningRef.current) {
      pausedRef.current = true;
      setMode("manual");
    }
    setInfo(null);
    const first = Array.from({ length: cells }, (_, i) => i).find((cell) => live.current.fits(cell, drag));
    const at = drag.kind === "card" ? drag.from : (first ?? Math.max(0, nowCell));
    keyHold.current = { d: drag, at, from: el };
    setHeld(drag);
    setOver(at);
    setTouched(true);
    setAnnounce(`Picked up ${taskOf(drag)?.title ?? "the task"}. Arrow keys choose a session, Space drops it, Escape cancels. ${cellName(at)}.`);
  };
  const keyMove = useRef<(e: KeyboardEvent) => void>(() => {});
  useLayoutEffect(() => {
    keyMove.current = (e: KeyboardEvent) => {
      const hold = keyHold.current;
      if (!hold) return;
      // Auto-repeat of the Space that picked the card up is not a drop.
      if (e.repeat && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const delta = e.key === "ArrowRight" ? perDay : e.key === "ArrowLeft" ? -perDay : e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (delta) {
        const at = hold.at + delta;
        if (at >= 0 && at < cells) {
          hold.at = at;
          setOver(at);
          setAnnounce(`${cellName(at)} – ${live.current.fits(at, hold.d) ? "room to drop" : `can't drop, ${whyNot(at, hold.d)}`}`);
        }
      } else if (e.key === " " || e.key === "Enter") {
        if (live.current.fits(hold.at, hold.d)) {
          const task = taskOf(hold.d);
          live.current.drop(hold.at, hold.d);
          if (task) focusNext.current = `${task.id}@${hold.at}`;
          setAnnounce(`Moved to ${cellName(hold.at)}`);
          letGo();
        } else setAnnounce(`Can't drop here – ${whyNot(hold.at, hold.d)}`);
      } else if (e.key === "Escape" || e.key === "Tab") {
        if (e.key === "Escape") hold.from.focus();
        setAnnounce("Cancelled – it's back where it was");
        letGo();
        if (e.key === "Tab") return;
      } else return;
      e.preventDefault();
      e.stopPropagation();
    };
  });
  useEffect(() => {
    if (!held || !keyHold.current) return;
    const onKey = (e: KeyboardEvent) => keyMove.current(e);
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [held]);
  const tileKey = (e: ReactKeyboardEvent<HTMLElement>, drag: Drag, movable: boolean) => {
    if (e.target !== e.currentTarget || keyHold.current) return;
    if (e.key === "Enter") {
      e.preventDefault();
      toggleInfo(e.currentTarget, drag);
    } else if (e.key === " " && movable) {
      e.preventDefault();
      pickUp(drag, e.currentTarget);
    }
  };

  const details = (() => {
    if (!info) return null;
    const of = info.of;
    const chip = of.kind === "card" ? chips.find((c) => c.key === of.key) : undefined;
    const task = chip?.task ?? (of.kind === "task" ? queue.find((t) => t.id === of.id) : undefined);
    if (!task) return null;
    const past = chip ? chip.cell < nowCell : false;
    const session = chip ? `${dayName(Math.floor(chip.cell / perDay))} · ${sessions[chip.cell % perDay]}` : "Not scheduled yet";
    const share = chip && chip.parts > 1 ? `Part ${chip.part} of ${chip.parts} · ${pct((chip.usage / limit) * 100)} of the session` : chip ? `${pct((chip.usage / limit) * 100)} of the session` : null;
    const need = usageOf(task) / limit;
    const hint = past
      ? "This session is over"
      : chip
        ? "Drag it to another session to move it"
        : skipped.includes(task.id)
          ? "No session has room for it this week"
          : "Drag it into a session to book it";
    return (
      <div className="ui-srn__info" role="dialog" aria-label={task.title} style={{ left: info.left, top: info.top, width: INFO_WIDTH }}>
        <div className="ui-srn__info-head">
          <Mark logo={task.logo} title={task.title} />
          <span className="ui-srn__info-title">{task.title}</span>
        </div>
        {task.detail && <p className="ui-srn__info-text">{task.detail}</p>}
        <dl className="ui-srn__info-rows">
          {task.agent && (
            <>
              <dt>Agent</dt>
              <dd>{task.agent}</dd>
            </>
          )}
          <dt>Session</dt>
          <dd>{session}</dd>
          {(task.stats ?? []).slice(0, 2).map((stat, i) => (
            <Fragment key={i}>
              <dt>{stat.label ? stat.label[0].toUpperCase() + stat.label.slice(1) : stat.icon[0].toUpperCase() + stat.icon.slice(1)}</dt>
              <dd>{stat.value}</dd>
            </Fragment>
          ))}
          <dt>Needs</dt>
          <dd>{share ?? (need > 1 ? `${pct(need * 100)} · split over ${Math.ceil(need)} sessions` : `${pct(need * 100)} of a session`)}</dd>
        </dl>
        <p className="ui-srn__info-hint">{hint}</p>
      </div>
    );
  })();

  return (
    <div
      ref={rootRef}
      className={["ui-srn", className].filter(Boolean).join(" ")}
      data-dragging={held ? "" : undefined}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      style={{ "--ui-srn-days": days.length } as CSSProperties}>
      <p className="ui-srn__sr" aria-live="polite">
        {announce}
      </p>
      <p id={`${id}-help`} hidden>
        Enter shows the details. Space picks it up to move it.
      </p>
      <p id={`${id}-help-past`} hidden>
        Enter shows the details. This session is over, so it can&apos;t be moved.
      </p>
      <div className="ui-srn__bar">
        <div className="ui-srn__heading">
          <span className="ui-srn__title">{title}</span>
          {note && <span className="ui-srn__note">{note}</span>}
        </div>
        <div className="ui-srn__tools">
          {crew.length > 0 && (
            <div className="ui-srn__crew" data-open={agent !== null || undefined} role="group" aria-label="Show one agent's tasks">
              {crew.map((a, i) => (
                <button
                  key={a.name}
                  type="button"
                  className="ui-srn__agent"
                  data-on={agent === a.name || undefined}
                  aria-pressed={agent === a.name}
                  aria-label={a.name}
                  title={agent === a.name ? undefined : a.name}
                  style={{ zIndex: crew.length - i }}
                  onClick={() => pickAgent(a.name)}>
                  <span className="ui-srn__agent-logo" aria-hidden="true">
                    {a.logo ?? Array.from(a.name.trim())[0]?.toUpperCase()}
                  </span>
                  <span className="ui-srn__agent-name" aria-hidden="true">
                    {a.name}
                  </span>
                </button>
              ))}
            </div>
          )}
          <span className="ui-srn__total">
            {shown} {shown === 1 ? "task" : "tasks"}
          </span>
          <div
            className="ui-srn__modes"
            role="radiogroup"
            aria-label="Scheduling"
            onKeyDown={(e) => {
              if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
              e.preventDefault();
              const next = mode === "auto" ? "manual" : "auto";
              switchMode(next);
              e.currentTarget.querySelector<HTMLElement>(`[data-mode="${next}"]`)?.focus();
            }}>
            {(["auto", "manual"] as const).map((m) => (
              <button key={m} type="button" role="radio" data-mode={m} aria-checked={mode === m} tabIndex={mode === m ? 0 : -1} onClick={() => switchMode(m)}>
                {m === "auto" && <Sparkle />}
                {m === "auto" ? "Auto" : "Manual"}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="ui-srn__body">
        <section className="ui-srn__stack" aria-label="To schedule">
          <header className="ui-srn__stack-head">
            <span>To schedule</span>
            <span className="ui-srn__count">{left}</span>
          </header>
          <ul className="ui-srn__cards">
            {queue.map((task, i) => {
              const gone = placedIds.has(task.id) || flight?.id === task.id;
              const nope = skipped.includes(task.id);
              const drag: Drag = { kind: "task", id: task.id };
              const open = info?.of.kind === "task" && info.of.id === task.id;
              return (
                <li key={`${task.id}:${i}`} className="ui-srn__slot" data-gone={gone || undefined}>
                  <div
                    className="ui-srn__tile ui-srn__card"
                    data-card={task.id}
                    data-dim={dimmed(task) || undefined}
                    data-flying={flight?.id === task.id || undefined}
                    data-held={(held?.kind === "task" && held.id === task.id) || undefined}
                    data-movable={!gone || undefined}
                    data-open={open || undefined}
                    onPointerDown={(e) => !gone && press(e, drag, true)}
                    tabIndex={gone ? -1 : 0}
                    role="button"
                    aria-describedby={`${id}-help`}
                    aria-expanded={open}
                    onKeyDown={(e) => !gone && tileKey(e, drag, true)}>
                    <span className="ui-srn__tile-top">
                      <Mark logo={task.logo} title={task.title} />
                      <span className="ui-srn__tile-title" title={task.title}>
                        {task.title}
                      </span>
                    </span>
                    <span className="ui-srn__tile-meta" data-nope={nope || undefined}>
                      {nope
                        ? Number.isFinite(task.usage)
                          ? "No room this week"
                          : "No usage set – can't schedule"
                        : [task.agent, task.detail].filter(Boolean).join(" · ")}
                    </span>
                    <TileStats task={task} share={shareOf(task.usage, limit)} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="ui-srn__empty" data-show={left === 0 || undefined} aria-hidden={left > 0}>
            Everything&apos;s scheduled
          </p>
        </section>
        <div className="ui-srn__scroll">
          <div className="ui-srn__week" role="grid" aria-label={title}>
            <div role="row" className="ui-srn__row ui-srn__row--head">
              <span aria-hidden="true" />
              {days.map((d, i) => {
                const name = typeof d === "string" ? d : d.name;
                const date = typeof d === "string" ? undefined : d.date;
                return (
                  <span key={i} role="columnheader" className="ui-srn__day" data-today={i === now.day || undefined}>
                    {name}
                    {date !== undefined && <b>{date}</b>}
                  </span>
                );
              })}
            </div>
            {sessions.map((time, s) => (
              <div key={s} role="row" className="ui-srn__row">
                <span role="rowheader" className="ui-srn__time">
                  {time}
                </span>
                {days.map((_, d) => {
                  const cell = d * perDay + s;
                  const list = byCell[cell];
                  const used = usedPct(cell);
                  const extra = list.length - MAX_CARDS;
                  const aiming = held !== null && (held.kind !== "card" || held.from !== cell);
                  const ok = aiming && fits(cell, held);
                  const free = Math.max(0, 100 - usedPct(cell));
                  const why = !aiming || ok ? null : cell < nowCell ? "Over" : list.length >= MAX_CARDS || free < 1 ? "Full" : `Only ${pct(free)} left`;
                  const movable = cell >= nowCell;
                  return (
                    <div
                      key={d}
                      role="gridcell"
                      className="ui-srn__cell"
                      data-cell={cell}
                      data-past={cell < nowCell || undefined}
                      data-blocked={(aiming && !ok) || undefined}
                      data-over={(ok && over === cell) || undefined}
                      title={`${pct(used)} of the session limit booked`}>
                      <ul className="ui-srn__chips">
                        {list.slice(0, extra > 0 ? 1 : MAX_CARDS).map((chip, i) => {
                          const drag: Drag = { kind: "card", key: chip.key, from: cell, usage: chip.usage };
                          const open = info?.of.kind === "card" && info.of.key === chip.key;
                          return (
                            <li
                              key={`${chip.key}:${i}`}
                              className="ui-srn__tile ui-srn__chip"
                              data-chip={chip.key}
                              data-dim={dimmed(chip.task) || undefined}
                              data-landing={chip.key === flight?.key || undefined}
                              data-fresh={fresh.includes(chip.key) || undefined}
                              data-held={(held?.kind === "card" && held.key === chip.key) || undefined}
                              data-movable={movable || undefined}
                              data-open={open || undefined}
                              onPointerDown={(e) => press(e, drag, movable)}
                              tabIndex={chip.key === flight?.key ? -1 : 0}
                              role="button"
                              aria-describedby={movable ? `${id}-help` : `${id}-help-past`}
                              aria-expanded={open}
                              onKeyDown={(e) => tileKey(e, drag, movable)}
                              title={`${chip.task.title}${chip.parts > 1 ? ` – part ${chip.part} of ${chip.parts}` : ""} · ${pct((chip.usage / limit) * 100)}`}>
                              <span className="ui-srn__tile-top">
                                <Mark logo={chip.task.logo} title={chip.task.title} />
                                <span className="ui-srn__tile-title">{chip.task.title}</span>
                                {chip.parts > 1 && (
                                  <span className="ui-srn__tile-part">
                                    {chip.part}/{chip.parts}
                                  </span>
                                )}
                              </span>
                              <span className="ui-srn__tile-meta" title={chip.task.detail}>
                                {[chip.task.agent, chip.task.detail].filter(Boolean).join(" · ")}
                              </span>
                              <TileStats task={chip.task} share={pct((chip.usage / limit) * 100)} />
                            </li>
                          );
                        })}
                        {extra > 0 && <li className="ui-srn__more">+{extra + 1} more</li>}
                      </ul>
                      {why && (
                        <span className="ui-srn__why" aria-hidden="true">
                          {why}
                        </span>
                      )}
                      {cell === nowCell && <span className="ui-srn__now" aria-hidden="true" />}
                      <span className="ui-srn__use" aria-hidden="true">
                        <i style={{ width: `${used}%` }} />
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      {details}
    </div>
  );
}

function TileStats({ task, share }: { task: ScheduledTask; share: string }) {
  return (
    <span className="ui-srn__tile-stats">
      {(task.stats ?? []).slice(0, 2).map((stat, i) => (
        <span key={i} className="ui-srn__stat" aria-label={`${stat.value} ${stat.label ?? stat.icon}`}>
          <StatIcon icon={stat.icon} />
          {compact(stat.value)}
        </span>
      ))}
      <span className="ui-srn__tag">{share}</span>
    </span>
  );
}

const STAT_ICONS: Record<ScheduledTaskStat["icon"], ReactNode> = {
  files: (
    <>
      <path d="M4 2.5h5l3 3v8H4z" />
      <path d="M9 2.5v3h3" />
    </>
  ),
  pr: (
    <>
      <circle cx="4.5" cy="3.75" r="1.5" />
      <circle cx="4.5" cy="12.25" r="1.5" />
      <circle cx="11.5" cy="12.25" r="1.5" />
      <path d="M4.5 5.25v5.5M11.5 10.75V8a2 2 0 0 0-2-2H7.5" />
    </>
  ),
  tests: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="m5.75 8.25 1.5 1.5 3-3.25" />
    </>
  ),
  messages: <path d="M3 3.5h10v7.5H7.5L4.5 13.5V11H3z" />,
  issues: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <circle cx="8" cy="8" r="1" fill="currentColor" />
    </>
  ),
  links: <path d="m6.5 9.5 3-3M5.75 7.25l-1 1a2.12 2.12 0 0 0 3 3l1-1M10.25 8.75l1-1a2.12 2.12 0 0 0-3-3l-1 1" />,
};

function StatIcon({ icon }: { icon: ScheduledTaskStat["icon"] }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {STAT_ICONS[icon]}
    </svg>
  );
}

function Mark({ logo, title }: { logo?: ReactNode; title: string }) {
  return (
    <span className="ui-srn__mark" aria-hidden="true">
      {logo ?? Array.from(title.trim())[0]?.toUpperCase()}
    </span>
  );
}

function Sparkle() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 1.75c.3 2.9 1.35 3.95 4.25 4.25C9.35 6.3 8.3 7.35 8 10.25 7.7 7.35 6.65 6.3 3.75 6 6.65 5.7 7.7 4.65 8 1.75Z" fill="currentColor" />
      <path d="M12.25 9.5c.15 1.3.6 1.75 1.9 1.9-1.3.15-1.75.6-1.9 1.9-.15-1.3-.6-1.75-1.9-1.9 1.3-.15 1.75-.6 1.9-1.9Z" fill="currentColor" />
    </svg>
  );
}
