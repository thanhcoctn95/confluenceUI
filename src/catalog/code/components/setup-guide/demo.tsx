"use client";

import { useState } from "react";
import { SetupGuide, type SetupGroup } from "./index";

// The upstream preview: a static guide (no self-play) with Edit and Close. Close remounts it fresh.

const GROUPS: SetupGroup[] = [
  {
    id: "workspace",
    title: "Set up your workspace",
    tasks: [
      { id: "name", label: "Choose a workspace name" },
      { id: "invite", label: "Invite your teammates to collaborate" },
      { id: "calendar", label: "Connect your calendar" },
    ],
  },
  {
    id: "billing",
    title: "Set up billing",
    tasks: [
      { id: "card", label: "Add a payment method" },
      { id: "plan", label: "Choose a plan" },
    ],
  },
  { id: "verify", title: "Verify your account", tasks: [{ id: "email", label: "Confirm your email address", done: true }] },
];

// Upstream's preview-stage rules (.setup-demo and `.stage .setup-demo`).
const demoCss = `
.setup-demo{grid-template-columns:minmax(0,1fr);place-items:center;width:100%;display:grid;align-self:start;margin-top:40px}
@media (width<=760px){.setup-demo{margin-top:8px}}
`;

export function SetupGuideDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className="setup-demo">
      <style href="setup-guide-demo" precedence="default">
        {demoCss}
      </style>
      <SetupGuide key={round} groups={GROUPS} onEdit={() => {}} onClose={() => setRound((n) => n + 1)} />
    </div>
  );
}

export default SetupGuideDemo;
