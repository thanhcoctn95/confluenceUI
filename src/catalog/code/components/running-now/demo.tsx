"use client";

import { startTransition, useEffect, useState, type ReactNode } from "react";
import { RunningNow, type RunningTask } from "./index";

// The upstream preview: an app header ("Acme / Agents") with the pill on its right, open from the start.
// Every TICK ms one running task (round robin) moves a step; "Lead enrichment" stops at step 3 to ask
// something, and after RESET_EVERY ticks everything starts over. It keeps playing while you use it.

type DemoTask = RunningTask & { steps: string[]; asks?: { at: number; step: string } };

const START: DemoTask[] = (
  [
    { id: "ingest", title: "Ingest pipeline", state: "running", done: 2, total: 4, step: "", steps: ["Fetching 38 sources", "Parsing 1,284 files", "Embedding chunks", "Writing the index"] },
    { id: "refund", title: "Refund review", state: "needs-you", done: 1, total: 3, step: "Approve a $240 refund to Acme", steps: ["Reading the ticket", "Checking the order", "Sending the refund"] },
    { id: "report", title: "Weekly report", state: "running", done: 1, total: 5, step: "", steps: ["Pulling metrics", "Drafting the summary", "Building 4 charts", "Checking numbers", "Formatting the PDF"] },
    { id: "deps", title: "Dependency upgrade", state: "paused", done: 1, total: 4, step: "", steps: ["Reading changelogs", "Running 212 tests", "Fixing 3 type errors", "Opening a pull request"] },
    {
      id: "leads",
      title: "Lead enrichment",
      state: "running",
      done: 0,
      total: 6,
      step: "",
      steps: ["Loading 420 leads", "Matching companies", "Finding titles", "Scoring fit", "Writing to the CRM", "Posting a summary"],
      asks: { at: 3, step: "Which CRM field gets the score?" },
    },
  ] satisfies DemoTask[]
).map((t) => ({ ...t, step: t.step || t.steps[Math.min(t.done, t.steps.length - 1)] }));

const currentStep = (t: DemoTask) => t.steps[Math.min(t.done, t.steps.length - 1)];

function advance(list: DemoTask[], tick: number): DemoTask[] {
  const running = list.filter((t) => t.state === "running");
  if (!running.length) return list;
  const pick = running[tick % running.length];
  return list.map((t) => {
    if (t.id !== pick.id) return t;
    const done = t.done + 1;
    if (done >= t.total) return { ...t, done: t.total, state: "done", step: t.steps[t.total - 1] };
    if (t.asks && done === t.asks.at) return { ...t, done, state: "needs-you", step: t.asks.step };
    return { ...t, done, step: t.steps[done] };
  });
}

const TICK = 1900;
const RESET_EVERY = 14;

const demoCss = `
.rn-demo{--rn-demo-bg:#fff;grid-template-columns:minmax(0,720px);place-content:start center;width:100%;height:440px;font-family:Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;display:grid}
.rn-demo__bar{background:var(--rn-demo-bg);border-radius:12px;justify-content:space-between;align-items:center;gap:12px;height:48px;padding:0 10px 0 14px;display:flex;box-shadow:0 0 0 1px #ececec,0 1px 2px #0000000a}
.rn-demo[data-style=clean] .rn-demo__bar{border-radius:10px;box-shadow:0 0 0 .5px #0000000f,0 1px 1px -1px #0000001a,0 1px 2px #0000000d}
.rn-demo__brand{color:#171717;align-items:center;gap:8px;min-width:0;display:flex}
.rn-demo__brand>svg{flex:none}
.rn-demo__crumb{color:#8a8a8a;white-space:nowrap;text-overflow:ellipsis;font-size:13px;line-height:20px;overflow:hidden}
.rn-demo__slash{color:#c8c8c8}
.rn-demo__page{color:#171717;font-weight:500}
:where(.dark,[data-theme=dark]) .rn-demo{--rn-demo-bg:#19191b}
:where(.dark,[data-theme=dark]) .rn-demo__bar{box-shadow:0 0 0 1px #2a2a2e}
:where(.dark,[data-theme=dark]) .rn-demo[data-style=clean] .rn-demo__bar{box-shadow:0 0 0 .5px #ffffff1a,0 1px 2px #0006}
:where(.dark,[data-theme=dark]) :is(.rn-demo__brand,.rn-demo__page){color:#ededed}
:where(.dark,[data-theme=dark]) .rn-demo__crumb{color:#7c7c82}
:where(.dark,[data-theme=dark]) .rn-demo__slash{color:#4a4a50}
`;

const Logo = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <rect width="16" height="16" rx="4" fill="currentColor" />
    <svg x="3.75" y="3.75" width="8.5" height="8.5" viewBox="0 0 107 107">
      <path
        fill="var(--rn-demo-bg, #fff)"
        d="M106.447 67.3367C106.447 69.7104 104.523 71.6348 102.149 71.6348H75.928C73.5542 71.6348 71.6299 73.5591 71.6299 75.9329V102.16C71.6299 104.534 69.7056 106.458 67.3318 106.458H35.8198C35.8185 106.458 35.8174 106.459 35.8174 106.46C35.8174 106.462 35.8163 106.463 35.8149 106.463H4.29811C1.92433 106.463 0 104.539 0 102.165V39.1262C0 36.7525 1.92433 34.8281 4.29811 34.8281H30.5193C32.8931 34.8281 34.8174 32.9038 34.8174 30.53V4.29812C34.8174 1.92433 36.7417 0 39.1155 0H102.149C104.523 0 106.447 1.92433 106.447 4.29811V67.3367ZM35.8174 66.3425C35.8174 68.7163 37.7417 70.6406 40.1155 70.6406H66.3318C68.7056 70.6406 70.6299 68.7163 70.6299 66.3425V40.1155C70.6299 37.7417 68.7056 35.8174 66.3318 35.8174H40.1155C37.7417 35.8174 35.8174 37.7417 35.8174 40.1155V66.3425Z"
      />
    </svg>
  </svg>
);

function Bar({ children }: { children: ReactNode }) {
  return (
    <header className="rn-demo__bar">
      <span className="rn-demo__brand">
        <Logo />
        <span className="rn-demo__crumb">
          Acme <span className="rn-demo__slash">/</span> <span className="rn-demo__page">Agents</span>
        </span>
      </span>
      {children}
    </header>
  );
}

export function RunningNowDemo() {
  const [tasks, setTasks] = useState(START);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => startTransition(() => setTick((n) => n + 1)), TICK);
    return () => window.clearInterval(timer);
  }, []);
  // Advance while rendering when the tick changes (render-safe alternative to setState in an effect).
  const [applied, setApplied] = useState(0);
  if (applied !== tick) {
    setApplied(tick);
    setTasks((list) => (tick % RESET_EVERY === 0 ? START : advance(list, tick)));
  }

  const update = (id: string, change: (t: DemoTask) => Partial<DemoTask>) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...change(t) } : t)));

  return (
    <div className="rn-demo" data-style="clean" style={{ alignSelf: "start" }}>
      <style href="running-now-demo" precedence="default">
        {demoCss}
      </style>
      <Bar>
        <RunningNow
          tasks={tasks}
          onPause={(id) => update(id, () => ({ state: "paused" }))}
          onResume={(id) => update(id, (t) => ({ state: "running", step: currentStep(t) }))}
          onOpen={(id) => update(id, (t) => (t.state === "needs-you" ? { state: "running", step: currentStep(t), asks: undefined } : {}))}
          onOpenAll={() => {}}
          defaultOpen
        />
      </Bar>
    </div>
  );
}

export default RunningNowDemo;
