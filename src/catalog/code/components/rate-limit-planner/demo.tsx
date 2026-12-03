"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RateLimitPlanner, plannedLoad, type PlannedRun } from "./index";

const at = (h: number, m = 0) => h * 60 + m;

const initialRuns: PlannedRun[] = [
  { id: "triage", name: "Inbox triage", at: at(8), peak: 46000, rise: 45, halfLife: 70 },
  { id: "research", name: "Lead research", at: at(11), peak: 82000, rise: 60, halfLife: 90 },
  { id: "report", name: "Report writer", at: at(15, 30), peak: 74000, rise: 55, halfLife: 100 },
  { id: "review", name: "Code review", at: at(18, 30), peak: 36000, rise: 30, halfLife: 60 },
  { id: "digest", name: "Weekly digest", at: at(19, 30), peak: 40000, rise: 40, halfLife: 80, days: "weekend" },
];
const NOW = at(10, 30);
const START_HOUR = 6;

// Today's measured load: the plan up to now, running a little hot with some wobble.
const measuredLoad = () => {
  const plan = plannedLoad(initialRuns, { startHour: START_HOUR });
  return Array.from({ length: NOW - START_HOUR * 60 }, (_, m) => plan[m] * (1.12 + 0.05 * Math.sin(m / 7) + 0.03 * Math.sin(m / 2.3)));
};

// Like the upstream preview, Lead research slides back and forth between 11:00 and 14:50 (5 minutes every
// 110 ms, pausing 14 ticks at each end, 6 ticks before the first move) until a real pointer or key touches it.
const FROM = at(11);
const TO = at(14, 50);
const TICK = 110;

export default function RateLimitPlannerDemo() {
  const [runs, setRuns] = useState(initialRuns);
  const [selected, setSelected] = useState("research");
  const playing = useRef(true);
  const actual = useMemo(() => measuredLoad(), []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pos = FROM;
    let dir = 1;
    let wait = 6;
    const timer = window.setInterval(() => {
      if (!playing.current) return window.clearInterval(timer);
      if (wait > 0) {
        wait--;
        return;
      }
      pos += dir * 5;
      if (pos >= TO || pos <= FROM) {
        pos = Math.min(TO, Math.max(FROM, pos));
        dir = -dir;
        wait = 14;
      }
      setRuns((list) => list.map((run) => (run.id === "research" ? { ...run, at: pos } : run)));
    }, TICK);
    return () => window.clearInterval(timer);
  }, []);

  // Only a real touch stops it (synthetic events from scripts don't).
  const stop = (trusted: boolean) => {
    if (trusted) playing.current = false;
  };

  return (
    <div
      className="rlp-demo"
      style={{ display: "grid", gridTemplateColumns: "minmax(0, 760px)", justifyContent: "center", width: "100%" }}
      onPointerDownCapture={(e) => stop(e.nativeEvent.isTrusted)} onKeyDownCapture={(e) => stop(e.nativeEvent.isTrusted)}>
      <RateLimitPlanner
        runs={runs}
        onRunsChange={setRuns}
        selected={selected}
        onSelectedChange={setSelected}
        limit={120000}
        now={NOW}
        actual={actual}
        checkpoint={{ at: at(23), label: "Nightly batch" }}
      />
    </div>
  );
}
