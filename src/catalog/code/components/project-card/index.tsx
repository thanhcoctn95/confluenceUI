/* Adapted from Affect UI (components/project-card-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Project Card – a two-line summary that unfolds below the head: a ring with one segment per subtask,
 * a status picker, people who filter the tasks, and a tray with a hint and an action.
 */

export type ProjectTask = { id: string; label: string; done?: boolean; assignee?: string };
export type ProjectOption = { id: string; label: string; tone?: string; icon?: ReactNode };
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
  { id: "todo", label: "To do", tone: "gray" },
  { id: "progress", label: "In progress", tone: "amber" },
  { id: "review", label: "In review", tone: "blue" },
  { id: "done", label: "Done", tone: "green" },
];
const DEFAULT_TASKS: ProjectTask[] = [
  { id: "welcome", label: "Welcome screen", done: true, assignee: "Mara" },
  { id: "workspace", label: "Workspace setup", done: true, assignee: "Jonas" },
  { id: "invite", label: "Invite teammates", done: true, assignee: "Mara" },
  { id: "checklist", label: "First-run checklist", assignee: "Priya" },
  { id: "emails", label: "Lifecycle emails", assignee: "Jonas" },
];
const DEFAULT_MEMBERS: ProjectMember[] = [{ name: "Mara" }, { name: "Jonas" }, { name: "Priya" }];

export function ProjectCard({
  title = "Onboarding flow",
  tasks = DEFAULT_TASKS,
  onTasksChange,
  status,
  statuses = DEFAULT_STATUSES,
  onStatusChange,
  due = "Oct 24",
  members = DEFAULT_MEMBERS,
  action,
  hint,
  trigger = "hover",
  open,
  defaultOpen = false,
  onOpenChange,
  className,
}: ProjectCardProps) {
  const [own, setOwn] = useState<ProjectTask[]>(() => tasks.map((t) => ({ ...t })));
  const [ownStatus, setOwnStatus] = useState(status ?? statuses[1]?.id ?? statuses[0]?.id ?? "");
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [picking, setPicking] = useState(false);
  const [member, setMember] = useState<string | null>(null);
  const [hoverTask, setHoverTask] = useState<string | null>(null);
  const list = onTasksChange ? tasks : own;
  const isOpen = open ?? ownOpen;
  const chosen = status ?? ownStatus;
  const option = statuses.find((s) => s.id === chosen) ?? statuses[0];
  const done = list.filter((t) => t.done).length;
  const left = list.length - done;

  const setOpen = (next: boolean) => {
    if (open === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const tick = (task: ProjectTask) => {
    const next = list.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t));
    if (!onTasksChange) setOwn(next);
    onTasksChange?.(next);
  };
  const pickStatus = (id: string) => {
    if (status === undefined) setOwnStatus(id);
    onStatusChange?.(id);
    setPicking(false);
  };

  const onHeadKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setOpen(!isOpen); }
    else if (event.key === "Escape") { setPicking(false); setOpen(false); }
  };

  return (
    <section
      className={["ui-pcc", className].filter(Boolean).join(" ")}
      data-open={isOpen || undefined}
      onPointerEnter={trigger === "hover" ? () => setOpen(true) : undefined}
      onPointerLeave={trigger === "hover" ? () => { setOpen(false); setPicking(false); setMember(null); } : undefined}
      aria-label={title}
    >
      <div className="ui-pcc__card">
        <div role="button" tabIndex={0} className="ui-pcc__head" aria-expanded={isOpen} aria-label={`${title}. ${done} of ${list.length} done. ${option?.label}. Due ${due}`} onClick={() => setOpen(!isOpen)} onKeyDown={onHeadKey}>
          <span className="ui-pcc__progress" style={{ "--ui-pcc-count": list.length } as CSSProperties} aria-hidden="true">
            {list.map((task, i) => <i key={task.id} data-done={task.done || undefined} data-hot={hoverTask === task.id || undefined} style={{ "--ui-pcc-i": i } as CSSProperties} />)}
            <b>{done}</b>
          </span>
          <span className="ui-pcc__summary">
            <b>{title}</b>
            <span><i className="ui-pcc__status" data-tone={option?.tone}>{option?.icon}{option?.label}</i><em>Due {due}</em></span>
          </span>
          <span className="ui-pcc__members">
            {members.map((m) => (
              <button key={m.name} type="button" className="ui-pcc__member" aria-pressed={member === m.name} aria-label={`Filter by ${m.name}`} title={m.name} onClick={(e) => { e.stopPropagation(); setMember((v) => (v === m.name ? null : m.name)); }} onPointerEnter={() => trigger === "hover" && setMember(m.name)} onPointerLeave={() => trigger === "hover" && setMember(null)}>
                {m.avatar ?? m.name.slice(0, 1)}
              </button>
            ))}
          </span>
        </div>

        {isOpen && (
          <div className="ui-pcc__body">
            <div className="ui-pcc__status-wrap">
              <button type="button" className="ui-pcc__status-btn" aria-haspopup="menu" aria-expanded={picking} onClick={() => setPicking(!picking)}>{option?.label} <span aria-hidden="true">▾</span></button>
              {picking && (
                <div className="ui-pcc__options" role="menu" aria-label="Status">
                  {statuses.map((s) => (
                    <button key={s.id} type="button" role="menuitemradio" aria-checked={chosen === s.id} className="ui-pcc__option" onClick={() => pickStatus(s.id)} onKeyDown={(e) => {
                      if (e.key === "Escape") { e.stopPropagation(); setPicking(false); }
                    }}><i data-tone={s.tone} />{s.label}</button>
                  ))}
                </div>
              )}
            </div>

            <ul className="ui-pcc__tasks">
              {list.filter((task) => !member || task.assignee === member).map((task) => (
                <li key={task.id} data-done={task.done || undefined} data-dim={member && task.assignee !== member || undefined}>
                  <button type="button" className="ui-pcc__task" role="checkbox" aria-checked={!!task.done} aria-label={`${task.label}${task.assignee ? `, ${task.assignee}` : ""}`} onClick={() => tick(task)} onPointerEnter={() => setHoverTask(task.id)} onPointerLeave={() => setHoverTask(null)} onFocus={() => setHoverTask(task.id)} onBlur={() => setHoverTask(null)}>
                    <span className="ui-pcc__check" aria-hidden="true">{task.done && <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m2.5 6.2 2.3 2.3 4.7-5" /></svg>}</span>
                    <span>{task.label}</span>
                    {task.assignee && <i title={task.assignee}>{task.assignee.slice(0, 1)}</i>}
                  </button>
                </li>
              ))}
            </ul>

            <footer className="ui-pcc__tray">
              <span role="status" aria-live="polite">{member ? `${member}'s tasks` : hint ?? (left === 0 ? "All done" : `${left} left`)}</span>
              {action && <button type="button" className="ui-pcc__action" onClick={(e) => { e.stopPropagation(); action.onClick(); }}>{action.label} <span aria-hidden="true">→</span></button>}
            </footer>
          </div>
        )}
      </div>
    </section>
  );
}
