/* Adapted from Affect UI (components/tool-activity-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useState } from "react";
import { ToolActivity, type ActivityDay, type ActivityTool } from "./index";
import "./demo.css";

// Upstream's preview: a research agent's last 13 days (deterministic pseudo-random), plus today, which fills up
// live – every 0.7 s one more call batch (+4) lands on the next tool in SEQUENCE. After 90 batches it holds for
// 8 ticks, then today starts over from zero. It never stops.

const TOOLS: ActivityTool[] = [
  { id: "search", name: "Web search" },
  { id: "code", name: "Code runner" },
  { id: "browser", name: "Browser" },
  { id: "email", name: "Email" },
  { id: "db", name: "Database" },
];

const rand = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};
const USE = [0.85, 0.7, 0.5, 0.3, 0.55];
const PEAK = [90, 60, 40, 12, 30];
const PAST: ActivityDay[] = Array.from({ length: 13 }, (_, d) => ({
  label: String(13 + d),
  counts: Object.fromEntries(TOOLS.map((tool, t) => [tool.id, rand(d * 7 + t) < USE[t] ? Math.round(PEAK[t] * (0.3 + rand(d * 11 + t + 3))) : 0])),
}));
const SEQUENCE = ["search", "search", "code", "search", "db", "code", "search", "browser", "code", "search", "db", "search", "code", "browser", "search"];
const TICK = 700;
const noop = () => {};

export default function ToolActivityDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % (SEQUENCE.length * 6 + 8)), TICK);
    return () => clearInterval(id);
  }, []);
  const counts: Record<string, number> = {};
  for (let i = 0; i < Math.min(step, SEQUENCE.length * 6); i++) {
    const id = SEQUENCE[i % SEQUENCE.length];
    counts[id] = (counts[id] ?? 0) + 4;
  }
  const days = [...PAST, { label: "26", counts }];
  return (
    <div className="aact-demo">
      <ToolActivity title="Research agent activity" tools={TOOLS} days={days} onAction={noop} />
    </div>
  );
}
