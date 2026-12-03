/* Adapted from Affect UI (components/project-card-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Project Card – a two-line summary (ring, title, status, due date, people) that unfolds below the head:
 * a status picker, one checkbox row per subtask and a last row with a live caption and an action.
 * Ring segments, rows and people are linked: hovering one highlights the others.
 */

export type ProjectTask = { id: string; label: string; done?: boolean; assignee?: string };
export type ProjectTone = "red" | "amber" | "green" | "blue" | "violet" | "gray";
export type ProjectOption = { id: string; label: string; tone?: ProjectTone; icon?: ReactNode };
export type ProjectMember = { name: string; avatar?: ReactNode };

export type ProjectCardProps = {
  title?: string;
  tasks?: ProjectTask[];
  onTasksChange?: (tasks: ProjectTask[]) => void;
  status?: string;
  statuses?: ProjectOption[];
  onStatusChange?: (id: string) => void;
  due?: string;
  members?: ProjectMember[];
  action?: { label: string; onClick: () => void };
  hint?: ReactNode;
  trigger?: "hover" | "click";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

const DEFAULT_STATUSES: ProjectOption[] = [
  { id: "todo", label: "To do", tone: "violet" },
  { id: "progress", label: "In progress", tone: "amber" },
  { id: "review", label: "In review", tone: "blue" },
  { id: "done", label: "Done", tone: "green" },
];

const stroke = { stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
function ToneIcon({ tone }: { tone?: ProjectTone }) {
  const body = tone === "amber" ? <><circle cx="6" cy="6" r="4.25" {...stroke} /><path d="M6 3.4a2.6 2.6 0 0 1 0 5.2V3.4Z" fill="currentColor" /></>
    : tone === "blue" ? <><path d="M1.2 6S3 2.7 6 2.7 10.8 6 10.8 6 9 9.3 6 9.3 1.2 6 1.2 6Z" {...stroke} /><circle cx="6" cy="6" r="1.4" fill="currentColor" /></>
    : tone === "green" ? <><circle cx="6" cy="6" r="4.25" {...stroke} /><path d="m4.1 6.1 1.3 1.3 2.5-2.7" {...stroke} /></>
    : tone === "red" ? <><circle cx="6" cy="6" r="4.25" {...stroke} /><path d="M6 3.9v2.4" {...stroke} /><circle cx="6" cy="8.1" r="0.7" fill="currentColor" /></>
    : <circle cx="6" cy="6" r="4.25" {...stroke} strokeDasharray="2.2 2.25" />;
  return <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">{body}</svg>;
}

/** Boolean data attribute rendered as `data-x=""`, absent when off. */
const flag = (on: unknown) => (on ? "" : undefined);

/** Soft, stable color per name. */
const hue = (name: string) => [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

function Avatar({ member, name }: { member?: ProjectMember; name: string }) {
  return (
    <span className="ui-pcc__avatar" style={{ "--ui-pcc-hue": hue(name) } as CSSProperties}>
      {member?.avatar ?? name.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}

/** One arc per subtask on a 32px ring, with a fixed gap so round caps never touch. */
function segments(count: number) {
  const r = 12.5;
  const c = 16;
  if (count <= 1) return [`M 16 3.5 A ${r} ${r} 0 1 1 15.99 3.5`];
  const gap = 4.32 / r; // radians
  const step = (Math.PI * 2) / count;
  const point = (a: number) => `${(c + r * Math.sin(a)).toFixed(2)} ${(c - r * Math.cos(a)).toFixed(2)}`;
  return Array.from({ length: count }, (_, i) => {
    const from = i * step + gap / 2;
    const to = (i + 1) * step - gap / 2;
    return `M ${point(from)} A ${r} ${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${point(to)}`;
  });
}

export function ProjectCard({
  title = "Untitled project",
  tasks = [],
  onTasksChange,
  status,
  statuses = DEFAULT_STATUSES,
  onStatusChange,
  due,
  members = [],
  action,
  hint,
  trigger = "hover",
  open,
  defaultOpen = false,
  onOpenChange,
  className,
}: ProjectCardProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [own, setOwn] = useState<ProjectTask[]>(() => tasks.map((t) => ({ ...t })));
  const [ownStatus, setOwnStatus] = useState(status ?? statuses[0]?.id ?? "");
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [picking, setPicking] = useState(false);
  const [pinned, setPinned] = useState<string | null>(null);
  const [hoverMember, setHoverMember] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);

  const list = onTasksChange ? tasks : own;
  const isOpen = open ?? ownOpen;
  const chosen = status ?? ownStatus;
  const option = statuses.find((s) => s.id === chosen) ?? statuses[0];
  const done = list.filter((t) => t.done).length;
  const left = list.length - done;
  const person = hoverMember ?? pinned;
  const hotTask = list.find((t) => t.id === hot);
  const paths = segments(list.length);

  // Leave and enter can arrive in one batch (pointer moving between parts), so within a task compare against
  // the value just requested, not the one this render saw. The request expires after the task: if a controlled
  // parent refused it, `open` never changed and the next request must go through again.
  const pendingOpen = useRef<boolean | null>(null);
  const setOpen = (next: boolean) => {
    if (next === (pendingOpen.current ?? isOpen)) return;
    pendingOpen.current = next;
    window.setTimeout(() => { pendingOpen.current = null; }, 0);
    if (open === undefined) setOwnOpen(next);
    if (!next) { setPicking(false); setHot(null); setHoverMember(null); }
    onOpenChange?.(next);
  };
  const tick = (task: ProjectTask) => {
    const next = list.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t));
    if (!onTasksChange) setOwn(next);
    onTasksChange?.(next);
  };
  const pickStatus = (next: string) => {
    if (status === undefined) setOwnStatus(next);
    onStatusChange?.(next);
    setPicking(false);
  };

  // A tap or click outside closes the card.
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  });

  const mouse = (event: ReactPointerEvent) => event.pointerType === "mouse";
  /** Keyboard focus mirrors hover; a focus left behind by a click does not. */
  const keyboard = (event: FocusEvent<HTMLElement>) => event.currentTarget.matches(":focus-visible");
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") return;
    if (picking) { event.stopPropagation(); setPicking(false); }
    else if (isOpen) {
      event.stopPropagation();
      setOpen(false);
      // Everything below the head turns inert, so hand focus back to the head (upstream does this always).
      toggle.current?.focus();
    }
  };

  const mine = person ? list.filter((t) => t.assignee === person) : [];
  const caption: ReactNode = hotTask
    ? hotTask.assignee ? <>{hotTask.done ? "Done by" : "Assigned to"} <b>{hotTask.assignee}</b></> : hotTask.done ? "Done" : "Not done yet"
    : person ? <><b>{person}</b> · {mine.filter((t) => t.done).length} of {mine.length} done</>
    : hint ?? (left === 0 ? "All done" : `${left} left`);
  const captionKey = hotTask ? `task:${hotTask.id}:${hotTask.done}` : person ? `person:${person}` : `idle:${left}`;

  const dim = (task: ProjectTask) => Boolean(person && task.assignee !== person);
  const hotProps = (taskId: string) => ({
    onPointerEnter: (e: ReactPointerEvent) => mouse(e) && setHot(taskId),
    onPointerLeave: (e: ReactPointerEvent) => mouse(e) && setHot((v) => (v === taskId ? null : v)),
  });
  const inner = isOpen ? 0 : -1;

  return (
    <div
      ref={root}
      className={["ui-pcc", className].filter(Boolean).join(" ")}
      data-open={flag(isOpen)}
      onPointerEnter={(e) => trigger === "hover" && mouse(e) && setOpen(true)}
      onPointerLeave={(e) => { if (trigger === "hover" && mouse(e)) setOpen(false); }}
      onKeyDown={onKeyDown}
    >
      <div className="ui-pcc__card">
        <div className="ui-pcc__head">
          <button
            ref={toggle}
            type="button"
            className="ui-pcc__toggle"
            aria-expanded={isOpen}
            aria-controls={`${id}-body`}
            aria-label={`${title}: ${done} of ${list.length} done, ${option?.label ?? ""}${due ? `, due ${due}` : ""}`}
            onClick={() => setOpen(!isOpen)}
          />
          <span className="ui-pcc__progress" data-live={flag(isOpen)}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              {list.map((task, i) => (
                <path
                  key={task.id}
                  className="ui-pcc__seg"
                  d={paths[i]}
                  data-done={flag(task.done)}
                  data-hot={flag(hot === task.id)}
                  data-dim={flag(dim(task))}
                  onClick={() => isOpen && tick(task)}
                  {...hotProps(task.id)}
                />
              ))}
            </svg>
            <span key={done} className="ui-pcc__num">{done}</span>
          </span>
          <span className="ui-pcc__titles">
            <span className="ui-pcc__name" dir="auto" title={title}>{title}</span>
            <span className="ui-pcc__sub">
              {option && (
                <button type="button" className="ui-pcc__status" data-tone={option.tone ?? "gray"} title={option.label} aria-expanded={picking} aria-controls={`${id}-status`} tabIndex={inner} onClick={() => setPicking(!picking)}>
                  {option.icon ?? <ToneIcon tone={option.tone} />}
                  <span className="ui-pcc__status-text" dir="auto">{option.label}</span>
                </button>
              )}
              {due && <span className="ui-pcc__due" dir="auto" title={due}><span className="ui-pcc__due-word">Due </span>{due}</span>}
            </span>
          </span>
          {members.length > 0 && (
            <span className="ui-pcc__people">
              {members.map((m) => (
                <button
                  key={m.name}
                  type="button"
                  title={m.name}
                  className="ui-pcc__member"
                  aria-label={`Only ${m.name}'s subtasks`}
                  aria-pressed={pinned === m.name}
                  data-on={flag(person === m.name)}
                  data-off={flag(person && person !== m.name)}
                  tabIndex={inner}
                  onClick={() => setPinned((v) => (v === m.name ? null : m.name))}
                  onPointerEnter={(e) => mouse(e) && setHoverMember(m.name)}
                  onPointerLeave={(e) => mouse(e) && setHoverMember(null)}
                  onFocus={(e) => keyboard(e) && setHoverMember(m.name)}
                  onBlur={() => setHoverMember(null)}
                >
                  <Avatar member={m} name={m.name} />
                </button>
              ))}
            </span>
          )}
        </div>

        <div id={`${id}-body`} className="ui-pcc__fold" inert={!isOpen}>
          <div className="ui-pcc__body">
            <div id={`${id}-status`} className="ui-pcc__fold ui-pcc__fold--status" data-open={flag(picking)} inert={!picking}>
              <div className="ui-pcc__clip">
                <div className="ui-pcc__options" role="radiogroup" aria-label="Status">
                  {statuses.map((s) => (
                    <button key={s.id} title={s.label} type="button" role="radio" aria-checked={chosen === s.id} className="ui-pcc__option" data-tone={s.tone ?? "gray"} onClick={() => pickStatus(s.id)}>
                      {s.icon ?? <span className="ui-pcc__dot" aria-hidden="true" />}
                      <span className="ui-pcc__option-text" dir="auto">{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <ul className="ui-pcc__tasks">
              {list.map((task) => {
                const member = members.find((m) => m.name === task.assignee);
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      className="ui-pcc__task"
                      role="checkbox"
                      aria-checked={!!task.done}
                      data-hot={flag(hot === task.id)}
                      data-dim={flag(dim(task))}
                      onClick={() => tick(task)}
                      onFocus={(e) => keyboard(e) && setHot(task.id)}
                      onBlur={() => setHot((v) => (v === task.id ? null : v))}
                      {...hotProps(task.id)}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <circle className="ui-pcc__ring" cx="8" cy="8" r="6.3" />
                        <circle className="ui-pcc__disc" cx="8" cy="8" r="7" />
                        <path className="ui-pcc__tick" d="m5.2 8.2 1.9 1.9 3.7-4" />
                      </svg>
                      <span className="ui-pcc__label" dir="auto" title={task.label}>{task.label}</span>
                      {task.assignee && <Avatar member={member} name={task.assignee} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="ui-pcc__fold" inert={!isOpen}>
          <div className="ui-pcc__clip">
            <div className="ui-pcc__foot">
              <span className="ui-pcc__caption" aria-live="polite"><span key={captionKey} dir="auto">{caption}</span></span>
              {action && (
                <button type="button" className="ui-pcc__action" title={action.label} onClick={action.onClick}>
                  <span className="ui-pcc__action-text">{action.label}</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6h7M6.5 3l3 3-3 3" {...stroke} strokeWidth={1.4} /></svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProjectCard;
