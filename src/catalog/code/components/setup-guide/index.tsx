/* Adapted from Affect UI (components/setup-guide-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import "./index.css";

/*
 * Setup Guide – an onboarding panel with a progress bar and groups that unfold one at a time. Each task
 * unlocks the next; a finished group is struck through, folds away and opens the next unfinished one.
 * The header can minimize the panel to its title and bar.
 */

export type SetupTask = { id: string; label: string; done?: boolean };
export type SetupGroup = { id: string; title: string; tasks: SetupTask[] };

export type SetupGuideProps = {
  /** Groups with an id, a title and tasks; each task has an id, a label and an optional done flag */
  groups: SetupGroup[];
  /** Heading above the bar */
  title?: string;
  /** Shows an Edit link in the header */
  onEdit?: () => void;
  /** Shows a close button in the header */
  onClose?: () => void;
  /** Called with the ids of all finished tasks */
  onChange?: (done: string[]) => void;
  /** Extra class on the panel */
  className?: string;
};

const numbers = new Intl.NumberFormat("en");
/** A finished group folds away and the next one opens after this delay (matches the strike-through). */
const ADVANCE_MS = 420;

/** Done state is kept per group, so the same task id in two groups doesn't tick both. */
const keyOf = (group: SetupGroup, taskId: string) => `${group.id}\u0000${taskId}`;
const initialDone = (list: SetupGroup[]) => new Set(list.flatMap((g) => g.tasks.filter((t) => t.done).map((t) => keyOf(g, t.id))));
const firstOpenOf = (list: SetupGroup[], done: Set<string>) => list.find((g) => g.tasks.some((t) => !done.has(keyOf(g, t.id))))?.id ?? null;

export function SetupGuide({ title = "Setup guide", groups: groupsProp, onEdit, onClose, onChange, className }: SetupGuideProps) {
  // Tolerate groups that arrive later (undefined/[] first) or come without tasks.
  const groups = useMemo(
    () => (Array.isArray(groupsProp) ? groupsProp : []).map((g) => ({ ...g, tasks: Array.isArray(g.tasks) ? g.tasks : [] })),
    [groupsProp],
  );
  const [done, setDone] = useState(() => initialDone(groups));
  const [openId, setOpenId] = useState<string | null>(() => firstOpenOf(groups, initialDone(groups)));
  // New groups or tasks (not just a new array) start the guide over from their own `done` flags.
  const shape = JSON.stringify(groups.map((g) => [g.id, g.tasks.map((t) => [t.id, !!t.done])]));
  const [shapeFor, setShapeFor] = useState(shape);
  if (shapeFor !== shape) {
    const next = initialDone(groups);
    setShapeFor(shape);
    setDone(next);
    setOpenId(firstOpenOf(groups, next));
  }
  const [minimized, setMinimized] = useState(false);
  const uid = useId();
  const advance = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(advance.current), []);

  const total = groups.reduce((n, g) => n + g.tasks.length, 0);
  const finished = groups.reduce((n, g) => n + g.tasks.filter((t) => done.has(keyOf(g, t.id))).length, 0);
  const share = total ? Math.min(1, finished / total) : 0;

  const toggle = (group: SetupGroup, id: string) => {
    const next = new Set(done);
    const key = keyOf(group, id);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setDone(next);
    onChange?.(groups.flatMap((g) => g.tasks.filter((t) => next.has(keyOf(g, t.id))).map((t) => t.id)));
    // A newer tick supersedes a pending fold (unticking right after finishing a group must not fold it).
    window.clearTimeout(advance.current);
    if (group.tasks.every((t) => next.has(keyOf(group, t.id)))) {
      const following = firstOpenOf(groups, next);
      advance.current = window.setTimeout(() => setOpenId(following), ADVANCE_MS);
    }
  };

  return (
    <section className={["ui-sgdc", className].filter(Boolean).join(" ")} aria-label={title}>
      <header className="ui-sgdc__head">
        <h3 className="ui-sgdc__title" title={title} dir="auto">
          {title}
        </h3>
        <div className="ui-sgdc__actions">
          {onEdit && (
            <button type="button" className="ui-sgdc__edit" onClick={onEdit}>
              Edit
            </button>
          )}
          <button
            type="button"
            className="ui-sgdc__icon-btn"
            aria-label={minimized ? "Expand setup guide" : "Minimize setup guide"}
            aria-expanded={!minimized}
            onClick={() => setMinimized((m) => !m)}
          >
            {minimized ? <ExpandIcon /> : <MinimizeIcon />}
          </button>
          {onClose && (
            <button type="button" className="ui-sgdc__icon-btn" aria-label="Close setup guide" onClick={onClose}>
              <CloseIcon />
            </button>
          )}
        </div>
      </header>
      <div className="ui-sgdc__progress">
        <span
          className="ui-sgdc__track"
          role="progressbar"
          aria-label={`${title} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(share * 100)}
          aria-valuetext={`${finished} of ${total} tasks`}
        >
          <span className="ui-sgdc__fill" style={{ transform: `scaleX(${share})` }} />
        </span>
        <span className="ui-sgdc__count" aria-hidden="true">
          {numbers.format(finished)}/{numbers.format(total)}
        </span>
      </div>
      {/* inert while minimized: the body is clipped to 0fr but its buttons would stay tabbable (not upstream) */}
      <div className="ui-sgdc__body" data-hidden={minimized || undefined} inert={minimized}>
        <div className="ui-sgdc__groups">
          {groups.map((group, gi) => {
            const open = openId === group.id;
            const groupDone = group.tasks.every((t) => done.has(keyOf(group, t.id)));
            const current = group.tasks.findIndex((t) => !done.has(keyOf(group, t.id)));
            // aria-controls is a space-separated id list, so the id must not carry spaces from group.id.
            const panelId = `ui-sgdc-${uid}-${gi}-${group.id.replace(/[^A-Za-z0-9_-]/g, "_")}`;
            return (
              <div key={`${gi}-${group.id}`} className="ui-sgdc__group" data-open={open || undefined}>
                <button
                  type="button"
                  className="ui-sgdc__group-head"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenId(open ? null : group.id)}
                >
                  <span className="ui-sgdc__group-title" data-done={groupDone || undefined} dir="auto">
                    {group.title}
                  </span>
                  <Chevron />
                </button>
                <div className="ui-sgdc__panel" id={panelId} inert={!open}>
                  <ul className="ui-sgdc__tasks">
                    {group.tasks.map((task, ti) => {
                      const checked = done.has(keyOf(group, task.id));
                      const locked = !checked && current !== -1 && ti > current;
                      const state = checked ? "done" : locked ? "locked" : "current";
                      return (
                        <li key={`${ti}-${task.id}`}>
                          <button
                            type="button"
                            className="ui-sgdc__task"
                            data-state={state}
                            disabled={locked}
                            aria-pressed={checked}
                            onClick={() => toggle(group, task.id)}
                          >
                            <span className="ui-sgdc__mark" aria-hidden="true">
                              {state === "done" ? <DoneMark /> : state === "locked" ? <LockedMark /> : null}
                            </span>
                            <span className="ui-sgdc__task-label" dir="auto">
                              {task.label}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const Chevron = () => (
  <svg className="ui-sgdc__chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
  </svg>
);

const MinimizeIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.5 2.5v4h4M9.5 6.5l4.5-4.5M6.5 13.5v-4h-4M6.5 9.5 2 14" />
  </svg>
);

const ExpandIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 2h4v4M14 2 9.5 6.5M6 14H2v-4M2 14l4.5-4.5" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" aria-hidden="true">
    <path d="m4 4 8 8M12 4l-8 8" />
  </svg>
);

const DoneMark = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="7" fill="currentColor" />
    <path d="m5.2 8.2 1.9 1.9 3.7-3.9" fill="none" stroke="var(--ui-sgdc-on-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LockedMark = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" strokeDasharray="2 2" />
  </svg>
);
