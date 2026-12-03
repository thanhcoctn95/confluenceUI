/* Adapted from Affect UI (components/select-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState } from "react";
import { Select, type SelectOption } from "./index";
import "./demo.css";

/* The upstream preview: a settings form with three selects – a role with icons and a hint, a model with second
   lines and a disabled option, and a long time zone list that starts empty with an error. It doesn't play by itself. */
const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const roles: SelectOption[] = [
  { value: "design", label: "Design", icon: icon("M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4") },
  { value: "engineering", label: "Engineering", icon: icon("m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14") },
  { value: "product", label: "Product", icon: icon("M4 19V9M10 19V5M16 19v-7M21 19H3") },
  { value: "founder", label: "Founder", icon: icon("M12 3c3 2 5 5.5 5 9.5L15 15H9l-2-2.5C7 8.5 9 5 12 3ZM9 15l-2 4 3-1M15 15l2 4-3-1M12 9.5v.01") },
  { value: "other", label: "Something else", icon: icon("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.6-6 8-6s8 2 8 6") },
];

const models: SelectOption[] = [
  { value: "auto", label: "Auto", description: "Picks the model for each message" },
  { value: "opus", label: "Claude Opus 5.5", description: "Best for hard, long questions" },
  { value: "sonnet", label: "Claude Sonnet 5.5", description: "Fast and strong for most work" },
  { value: "haiku", label: "Claude Haiku 5.5", description: "Quickest, for short answers" },
  { value: "custom", label: "Your own model", description: "Add an endpoint in Models first", disabled: true },
];

const zones: SelectOption[] = [
  "Pacific Time – Los Angeles",
  "Mountain Time – Denver",
  "Central Time – Chicago",
  "Eastern Time – New York",
  "Brasília Time – São Paulo",
  "Greenwich Time – London",
  "Central European Time – Berlin",
  "Central European Time – Warsaw",
  "Eastern European Time – Athens",
  "Gulf Time – Dubai",
  "India Time – Mumbai",
  "China Time – Shanghai",
  "Japan Time – Tokyo",
  "Australian Eastern Time – Sydney",
].map((z) => ({ value: z, label: z }));

export default function SelectDemo() {
  const [role, setRole] = useState<string | null>("design");
  const [model, setModel] = useState<string | null>("auto");
  const [zone, setZone] = useState<string | null>(null);

  return (
    <div className="sel-demo">
      <form className="sel-democ" onSubmit={(e) => e.preventDefault()}>
        <Select label="Role" options={roles} value={role} onChange={setRole} hint="Helps tailor suggestions to your work." />
        <Select label="Default model" options={models} value={model} onChange={setModel} />
        <Select
          label="Time zone"
          options={zones}
          value={zone}
          onChange={setZone}
          placeholder="Choose a time zone"
          error={zone ? undefined : "Pick one, so reminders arrive on time."}
        />
      </form>
    </div>
  );
}
