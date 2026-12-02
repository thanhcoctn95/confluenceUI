"use client";

import { useEffect, useState } from "react";
import { ProjectCard, type ProjectTask } from "./index";

const initialTasks: ProjectTask[] = [
  { id: "welcome", label: "Welcome screen", done: true, assignee: "Mara" },
  { id: "workspace", label: "Workspace setup", done: true, assignee: "Jonas" },
  { id: "invite", label: "Invite teammates", done: true, assignee: "Mara" },
  { id: "checklist", label: "First-run checklist", assignee: "Priya" },
  { id: "emails", label: "Lifecycle emails", assignee: "Jonas" },
];

// Like the upstream preview, the card plays by itself until someone touches it: it starts closed, opens
// FIRST_OPEN ms after mounting and then flips every HALF_CYCLE ms.
const FIRST_OPEN = 1200;
const HALF_CYCLE = 3400;

export function ProjectCardDemo() {
  const [tasks, setTasks] = useState(initialTasks);
  const [status, setStatus] = useState("progress");
  const [auto, setAuto] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!auto) return;
    let timer = window.setTimeout(function flip() {
      setOpen((value) => !value);
      timer = window.setTimeout(flip, HALF_CYCLE);
    }, FIRST_OPEN);
    return () => window.clearTimeout(timer);
  }, [auto]);

  const stop = () => setAuto(false);

  return (
    <div style={{ display: "grid", justifyItems: "center", alignItems: "start", minHeight: 360, width: "100%" }}>
      <div onPointerEnter={stop} onPointerDown={stop} onFocus={stop} style={{ display: "contents" }}>
        <ProjectCard
          title="Onboarding flow"
          tasks={tasks}
          onTasksChange={setTasks}
          status={status}
          onStatusChange={setStatus}
          due="Oct 24"
          members={[{ name: "Mara" }, { name: "Jonas" }, { name: "Priya" }]}
          action={{ label: "Open", onClick: () => {} }}
          open={open}
          onOpenChange={(next) => { stop(); setOpen(next); }}
        />
      </div>
    </div>
  );
}

export default ProjectCardDemo;
