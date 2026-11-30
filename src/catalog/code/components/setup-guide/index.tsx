/* Adapted from Affect UI (components/setup-guide-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type KeyboardEvent } from "react";
import "./index.css";

/*
 * Setup Guide – an onboarding panel with a progress bar and groups that unfold. Each task unlocks the
 * next; a finished group strikes through, folds away and opens the one after it.
 */

export type SetupTask = { id: string; label: string; done?: boolean };
export type SetupGroup = { id: string; title: string; tasks: SetupTask[] };

export type SetupGuideProps = {
  /** Groups with an id, a title and tasks */
  groups?: SetupGroup[];
  /** Heading above the bar */
  title?: string;
  /** Shows an Edit link in the header */
  onEdit?: () => void;
  /** Shows a close button in the header */
  onClose?: () => void;
  /** Called with the ids of all finished tasks */
  onChange?: (done: string[]) => void;
  className?: string;
};

const DEFAULT_GROUPS: SetupGroup[] = [
  {
    id: "workspace", title: "Set up your workspace",
    tasks: [
      { id: "name", label: "Choose a workspace name" },
      { id: "invite", label: "Invite your teammates to collaborate" },
      { id: "calendar", label: "Connect your calendar" },
    ],
  },
  {
    id: "billing", title: "Set up billing",
    tasks: [
      { id: "payment", label: "Add a payment method" },
      { id: "plan", label: "Choose a plan" },
    ],
  },
  {
    id: "verify", title: "Verify your account",
    tasks: [{ id: "email", label: "Confirm your email address", done: true }],
  },
];

export function SetupGuide({ groups = DEFAULT_GROUPS, title = "Setup guide", onEdit, onClose, onChange, className }: SetupGuideProps) {
  const list = Array.isArray(groups) ? groups : [];
  const all = list.flatMap((g) => g.tasks ?? []);
  const [done, setDone] = useState<string[]>(() => all.filter((t) => t?.done).map((t) => t.id));
  const [open, setOpen] = useState<string[]>(() => list[0] ? [list[0].id] : []);

  const finished = (id: string) => done.includes(id);
  const groupDone = (group: SetupGroup) => group.tasks.every((t) => finished(t.id));
  const firstIncomplete = list.find((g) => !groupDone(g))?.id;
  const count = all.length;
  const share = count ? done.filter((id) => all.some((t) => t.id === id)).length / count : 0;

  const toggle = (id: string, group: SetupGroup) => {
    const index = group.tasks.findIndex((t) => t.id === id);
    if (index > 0 && !finished(group.tasks[index - 1].id)) return;
    let next: string[];
    if (finished(id)) {
      next = done.filter((t) => t !== id);
      // Closing a task closes the groups after it again.
      setOpen((all) => all.filter((g) => groupDone(group) ? g !== group.id : true));
    } else {
      next = [...done, id];
      if (groupDone(group)) {
        const at = list.findIndex((g) => g.id === group.id);
        const nextGroup = list[at + 1];
        if (nextGroup) setOpen((all) => [...new Set([...all.filter((g) => g !== group.id), nextGroup.id])]);
      }
      setOpen((all) => (groupDone(group) ? all : [...new Set([...all, group.id])]));
    }
    setDone(next);
    onChange?.(next);
  };

  const onGroupKey = (event: KeyboardEvent<HTMLButtonElement>, group: SetupGroup) => {
    if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen((all) => (all.includes(group.id) ? all.filter((g) => g !== group.id) : [...all, group.id]));
    }
  };

  return (
    <section className={["ui-sgdc", className].filter(Boolean).join(" ")} aria-label={title} data-done={share >= 1 || undefined}>
      <header className="ui-sgdc__head">
        <h3 className="ui-sgdc__title">{title}</h3>
        <span className="ui-sgdc__actions">
          {onEdit && <button type="button" className="ui-sgdc__edit" onClick={onEdit}>Edit</button>}
          {onClose && <button type="button" className="ui-sgdc__icon" aria-label="Close the guide" onClick={onClose}><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg></button>}
        </span>
      </header>
      <div className="ui-sgdc__progress">
        <span
          className="ui-sgdc__bar"
          role="progressbar"
          aria-label={`${title} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(share * 100)}
          aria-valuetext={`${done.length} of ${count} tasks`}
        ><i style={{ width: `${share * 100}%` }} /></span>
        <span className="ui-sgdc__count">{done.length}/{count}</span>
      </div>

      <div className="ui-sgdc__groups">
          {list.map((group) => {
            const complete = groupDone(group);
            const isOpen = complete ? false : open.includes(group.id);
            const locked = firstIncomplete !== undefined && list.findIndex((g) => g.id === firstIncomplete) > list.findIndex((g) => g.id === group.id);
            return (
              <div className="ui-sgdc__group" key={group.id} data-complete={complete || undefined} data-locked={locked || undefined} data-open={isOpen || undefined}>
                <button type="button" className="ui-sgdc__group-btn" aria-expanded={isOpen} onClick={() => setOpen((all) => (all.includes(group.id) ? all.filter((g) => g !== group.id) : [...all, group.id]))} onKeyDown={(e) => onGroupKey(e, group)}>
                  <span className="ui-sgdc__chev" aria-hidden="true">⌄</span>
                  <span className="ui-sgdc__group-title">{group.title}</span>
                  <span className="ui-sgdc__group-meta">{complete ? "Done" : `${group.tasks.length} tasks`}</span>
                </button>
                {isOpen && (
                  <ul className="ui-sgdc__tasks">
                    {group.tasks.map((task, i) => {
                      const checked = finished(task.id);
                      const unlocked = checked || i === group.tasks.findIndex((t) => !finished(t.id));
                      return (
                        <li key={task.id}>
                          <button
                            type="button"
                            className="ui-sgdc__task"
                            aria-pressed={checked}
                            disabled={!unlocked || locked}
                            onClick={() => toggle(task.id, group)}
                          >
                            <span className="ui-sgdc__check" aria-hidden="true">{checked && <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m2.5 6.2 2.3 2.3 4.7-5" /></svg>}</span>
                            <span className="ui-sgdc__task-label">{task.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
      </div>
    </section>
  );
}
