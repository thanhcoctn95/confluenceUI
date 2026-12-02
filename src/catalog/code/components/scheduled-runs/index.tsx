/* Adapted from Affect UI (components/scheduled-runs-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Scheduled Runs – a week of sessions with a usage limit each. Small tasks fill the gaps, big ones
 * are split across sessions, and any card can be dragged or moved with the keyboard between them.
 * `planWeek` is exported so the same plan can be made on the server.
 */

export type ScheduledTask = {
  id: string;
  title: string;
  /** Share of one session's limit, in percent */
  usage: number;
  agent?: string;
  detail?: string;
  logo?: ReactNode;
  /** Booked cards keep their place */
  at?: { day: number; session: number };
};
export type WeekSlot = { day: number; session: number };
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
  tasks?: ScheduledTask[];
  /** Column heads */
  days?: (string | { name: string; date?: string })[];
  /** Row heads – when a session starts */
  sessions?: string[];
  /** The session running now */
  now?: WeekSlot;
  /** What one session can take */
  limit?: number;
  /** A split task never leaves a smaller piece */
  minPiece?: number;
  agents?: ScheduledAgent[];
  defaultMode?: "auto" | "manual";
  /** Sort the stack in on its own */
  autoRun?: boolean | number;
  /** Clear the week and sort in again, for demos */
  loop?: boolean;
  title?: string;
  note?: string;
  onScheduled?: (parts: ScheduledPart[]) => void;
  onPlace?: (task: ScheduledTask, parts: ScheduledPart[]) => void;
  onMove?: (part: ScheduledPart, to: WeekSlot) => void;
  className?: string;
};

const DEFAULT_DAYS = [
  { name: "MON", date: "27" },
  { name: "TUE", date: "28" },
  { name: "WED", date: "29" },
];
const DEFAULT_SESSIONS = ["07:00", "12:00", "17:00"];
const DEFAULT_AGENTS = [
  { name: "Claude Code" },
  { name: "Codex" },
  { name: "Gemini CLI" },
];
const DEFAULT_TASKS: ScheduledTask[] = [
  { id: "upgrade", title: "Upgrade to React 19", usage: 30, agent: "Claude Code", detail: "Bump every package and fix the new types", at: { day: 0, session: 0 } },
  { id: "triage", title: "Triage 120 open issues", usage: 25, agent: "Codex", detail: "Label, size and close the stale ones", at: { day: 1, session: 0 } },
  { id: "release", title: "Ship the v3.0 release", usage: 60, agent: "Claude Code", detail: "Changelog, docs and the publish step", at: { day: 2, session: 0 } },
  { id: "metrics", title: "Q4 metrics report", usage: 40, agent: "Gemini CLI", detail: "Pull the numbers into one page", at: { day: 0, session: 1 } },
  { id: "oauth", title: "Migrate auth to OAuth 2.1", usage: 140, agent: "Claude Code", detail: "Move every login to PKCE and keep the old tokens working" },
  { id: "flaky", title: "Fix the flaky checkout suite", usage: 35, agent: "Claude Code", detail: "Find why 12 tests fail one run in twenty and fix them" },
  { id: "themes", title: "Support themes for October", usage: 25, agent: "Gemini CLI", detail: "Cluster 480 tickets into themes, with quotes for each" },
  { id: "billing", title: "Split billing into a service", usage: 90, agent: "Claude Code", detail: "Move invoices, usage and webhooks out of the monolith" },
  { id: "changelog", title: "November changelog", usage: 20, agent: "Gemini CLI", detail: "Everything merged since November 1, grouped for skimmers" },
  { id: "api", title: "Public API reference", usage: 45, agent: "Codex", detail: "Every endpoint with a curl and an SDK example" },
  { id: "migrate", title: "Migrate auth to OAuth 2.1", usage: 140, agent: "Claude Code", detail: "Roll the new login out behind a flag" },
];

/** Booked tasks keep their slot; the rest fill the first session with room, splitting only when needed. */
export function planWeek(
  tasks: ScheduledTask[],
  days: number,
  sessions: number,
  limit: number,
  minPiece: number,
): { parts: ScheduledPart[]; stack: ScheduledTask[] } {
  const parts: ScheduledPart[] = [];
  const used: number[] = Array(days * sessions).fill(0);
  const stack: ScheduledTask[] = [];
  const valid = (t: ScheduledTask) => t && Number.isFinite(t.usage) && t.usage > 0;
  const size = (t: ScheduledTask) => Math.max(1, t.usage);
  const slots = Array.from({ length: days * sessions }, (_, i) => ({ day: Math.floor(i / sessions), session: i % sessions }));

  tasks.filter(valid).forEach((task) => {
    if (task.at && task.at.day >= 0 && task.at.day < days && task.at.session >= 0 && task.at.session < sessions) {
      const key = task.at.day * sessions + task.at.session;
      const whole = Math.min(limit, size(task));
      parts.push({ task, ...task.at, usage: whole, part: 1, parts: 1 });
      used[key] += whole;
      return;
    }
    stack.push(task);
  });

  // A task that fits one session waits for one with room; only a task bigger than the limit is split.
  const rest: ScheduledTask[] = [];
  stack.sort((a, b) => size(b) - size(a)).forEach((task) => {
    const need = size(task);
    if (need <= limit) {
      const free = slots.find((s) => used[s.day * sessions + s.session] + need <= limit);
      if (free) {
        parts.push({ task, ...free, usage: need, part: 1, parts: 1 });
        used[free.day * sessions + free.session] += need;
        return;
      }
      rest.push(task);
      return;
    }
    let left = need;
    const pieces: ScheduledPart[] = [];
    for (const slot of slots) {
      if (left <= 0) break;
      const room = limit - used[slot.day * sessions + slot.session];
      if (room < minPiece) continue;
      const take = Math.min(room, left);
      pieces.push({ task, ...slot, usage: take, part: pieces.length + 1, parts: 0 });
      used[slot.day * sessions + slot.session] += take;
      left -= take;
    }
    if (left > 0 && pieces.length) {
      const last = pieces[pieces.length - 1];
      last.usage += left;
      used[last.day * sessions + last.session] += left;
    }
    pieces.forEach((p) => { p.parts = pieces.length; parts.push(p); });
    if (!pieces.length) rest.push(task);
  });

  return { parts, stack: rest };
}

export function ScheduledRuns({
  tasks = DEFAULT_TASKS,
  days = DEFAULT_DAYS,
  sessions = DEFAULT_SESSIONS,
  now = { day: 0, session: 0 },
  limit = 100,
  minPiece = 15,
  agents = DEFAULT_AGENTS,
  defaultMode = "auto",
  autoRun = false,
  loop = false,
  title = "This week",
  note = "5-hour sessions",
  onScheduled,
  onPlace,
  onMove,
  className,
}: ScheduledRunsProps) {
  const [mode, setMode] = useState<"auto" | "manual">(defaultMode);
  const [parts, setParts] = useState<ScheduledPart[]>(() =>
    tasks.filter((t) => t.at).map((t) => ({ task: t, ...t.at!, usage: Math.min(limit, Math.max(1, t.usage)), part: 1, parts: 1 })),
  );
  const [stack, setStack] = useState<ScheduledTask[]>(() => tasks.filter((t) => !t.at && Number.isFinite(t.usage)));
  const [details, setDetails] = useState<string | null>(null);
  const [held, setHeld] = useState<{ key: string; day: number; session: number } | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode !== "auto" || !autoRun) return;
    const delay = typeof autoRun === "number" ? autoRun : 800;
    const id = window.setTimeout(() => {
      const plan = planWeek(tasks, days.length, sessions.length, limit, minPiece);
      setParts(plan.parts);
      setStack(plan.stack);
      onScheduled?.(plan.parts);
      if (loop) setMode("manual");
    }, delay);
    return () => window.clearTimeout(id);
  }, [mode, autoRun, tasks, days.length, sessions.length, limit, minPiece, onScheduled, loop]);

  const place = (task: ScheduledTask, slot: WeekSlot) => {
    const made = planWeek([{ ...task, at: slot }], days.length, sessions.length, limit, minPiece).parts;
    setParts((all) => [...all, ...made]);
    setStack((all) => all.filter((t) => t.id !== task.id));
    setLive(`${task.title} placed in ${days[slot.day]} ${sessions[slot.session]}`);
    onPlace?.(task, made);
  };

  const move = (part: ScheduledPart, to: WeekSlot) => {
    setParts((all) => all.map((p) => (p === part ? { ...p, ...to } : p)));
    setLive(`${part.task.title} moved to ${days[to.day]} ${sessions[to.session]}`);
    onMove?.(part, to);
  };

  const drop = (slot: WeekSlot) => {
    if (!held) return;
    setHeld(null);
    if (held.key.startsWith("stack:")) {
      const task = stack.find((t) => t.id === held.key.slice(6));
      if (task) place(task, slot);
    } else {
      const part = parts.find((p) => `${p.task.id}-${p.part}` === held.key);
      if (part) move(part, slot);
    }
  };

  const onKey = (event: KeyboardEvent<HTMLElement>, slot: WeekSlot) => {
    if (event.key === "Enter") {
      event.preventDefault();
      setDetails((d) => (d === slot.day + "-" + slot.session ? null : slot.day + "-" + slot.session));
    } else if (event.key === " " && held) {
      event.preventDefault();
      drop(slot);
    } else if (event.key === "Escape") {
      setHeld(null);
      setDetails(null);
    }
  };

  const onPointerUp = (event: PointerEvent<HTMLElement>, slot: WeekSlot) => {
    if (held) {
      event.preventDefault();
      drop(slot);
    }
  };

  const usedBy = (day: number, session: number) => parts.filter((p) => p.day === day && p.session === session);
  const filtered = (t: ScheduledTask) => !filter || t.agent === filter;
  const agentList: ScheduledAgent[] = agents.length ? agents : Array.from(new Set(tasks.map((t) => t.agent).filter(Boolean) as string[])).map((name) => ({ name }));

  return (
    <section className={["ui-srn", className].filter(Boolean).join(" ")} aria-label="Scheduled runs">
      <header className="ui-srn__heading">
        <div><h3 className="ui-srn__title">{title}</h3><span className="ui-srn__note">{note}</span></div>
        <div className="ui-srn__tools">
          <div className="ui-srn__agents" aria-label="Agents">
            {agentList.map((agent) => (
              <button key={agent.name} type="button" aria-pressed={filter === agent.name} title={agent.name} onClick={() => setFilter((f) => (f === agent.name ? null : agent.name))} className="ui-srn__agent" data-on={filter === agent.name || undefined}>
                {agent.logo ?? <span>{agent.name.slice(0, 2).toUpperCase()}</span>}
              </button>
            ))}
          </div>
          <span className="ui-srn__count">{parts.length} tasks</span>
          <div className="ui-srn__modes" role="radiogroup" aria-label="Scheduling" onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setMode((m) => (m === "auto" ? "manual" : "auto")); }
          }}>
            {(["auto", "manual"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className="ui-srn__mode" data-on={mode === m || undefined} onClick={() => setMode(m)}>{m === "auto" ? "↻ Auto" : "Manual"}</button>
            ))}
          </div>
        </div>
      </header>

      <div className="ui-srn__week" ref={board} style={{ "--ui-srn-cols": String(days.length) } as CSSProperties}>
        <div className="ui-srn__stack-col">
          <div className="ui-srn__col-head">To schedule <span className="ui-srn__count">{stack.length}</span></div>
          <div className="ui-srn__stack">
            {stack.filter(filtered).map((task) => (
              <button
                key={task.id}
                type="button"
                className="ui-srn__card ui-srn__card--stack"
                data-held={held?.key === `stack:${task.id}` || undefined}
                aria-label={`${task.title}. ${task.agent ?? "No agent"} · ${Math.max(1, task.usage)}%. Press Enter for details, Space to pick up.`}
                onPointerDown={(e) => { setMode("manual"); setHeld({ key: `stack:${task.id}`, day: -1, session: -1 }); e.currentTarget.setPointerCapture(e.pointerId); }}
                onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); setMode("manual"); setHeld({ key: `stack:${task.id}`, day: -1, session: -1 }); } else if (e.key === "Enter") setDetails((d) => (d === task.id ? null : task.id)); if (e.key === "Escape") setHeld(null); }}
              >
                <span className="ui-srn__card-title">{task.title}</span>
                {task.detail && <span className="ui-srn__card-detail">{task.agent} · {task.detail}</span>}
                <span className="ui-srn__card-foot"><i>◷</i> {Math.max(1, task.usage)}<i>◔</i> {Math.round(task.usage / 2)}<b>{Math.max(1, task.usage)}%</b></span>
                {details === task.id && <span className="ui-srn__details">{task.detail ?? "No details"}</span>}
              </button>
            ))}
            {stack.length === 0 && <span className="ui-srn__done">Everything is scheduled</span>}
          </div>
        </div>

        {days.map((day, di) => {
          const name = typeof day === "string" ? day : day.name;
          const date = typeof day === "string" ? "" : day.date ?? "";
          return (
            <div className="ui-srn__day" key={di}>
              <div className="ui-srn__col-head"><b>{name}</b> <span>{date}</span></div>
              {sessions.map((session, si) => {
                const slot = { day: di, session: si };
                const cards = usedBy(di, si).filter((p) => filtered(p.task));
                const used = cards.reduce((n, p) => n + p.usage, 0);
                const isNow = now.day === di && now.session === si;
                return (
                  <div key={si} className="ui-srn__session" data-now={isNow || undefined} data-aim={held && held.day === di && held.session === si || undefined} onPointerUp={(e) => onPointerUp(e, slot)} onClick={() => held && drop(slot)}>
                    <span className="ui-srn__session-label">{session}</span>
                    <div className="ui-srn__slot">
                      {cards.map((part) => (
                        <button
                          key={`${part.task.id}-${part.part}`}
                          type="button"
                          className="ui-srn__card"
                          data-dim={filter && part.task.agent !== filter || undefined}
                          data-held={held?.key === `${part.task.id}-${part.part}` || undefined}
                          aria-label={`${part.task.title}, ${part.task.agent ?? "no agent"}${part.parts > 1 ? `, part ${part.part} of ${part.parts}` : ""}, ${part.usage}%. Press Enter for details, Space to move.`}
                          onPointerDown={(e) => { setMode("manual"); setHeld({ key: `${part.task.id}-${part.part}`, day: di, session: si }); e.currentTarget.setPointerCapture(e.pointerId); }}
                          onKeyDown={(e) => onKey(e, slot)}
                          onClick={(e) => { e.stopPropagation(); if (!held) setDetails((d) => (d === `${di}-${si}` ? null : `${di}-${si}`)); }}
                        >
                          <span className="ui-srn__card-title">{part.task.title}</span>
                          {part.task.detail && <span className="ui-srn__card-detail">{part.task.agent} · {part.task.detail}</span>}
                          <span className="ui-srn__card-foot"><i>◷</i> {Math.round(part.usage / 2)}<i>◔</i> {Math.round(part.usage / 10)}<b>{part.usage}%</b></span>
                          {details === `${di}-${si}` && <span className="ui-srn__details">{part.task.detail}</span>}
                        </button>
                      ))}
                      <span className="ui-srn__meter"><i style={{ width: `${Math.min((used / limit) * 100, 100)}%` }} /></span>
                    </div>
                    {isNow && <span className="ui-srn__now" aria-hidden="true"><i /></span>}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <p className="ui-srn__sr" role="status" aria-live="polite">{live}</p>
    </section>
  );
}
