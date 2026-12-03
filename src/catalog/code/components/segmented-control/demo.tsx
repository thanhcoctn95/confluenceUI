/* Adapted from Affect UI (components/segmented-control-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SegmentedControl, type SegmentOption } from "./index";
import "./demo.css";

/* The upstream preview: a dashboard switch, a compact icon tray and a billing underline. The dashboard switch plays
   itself once (Analytics, Reports, Notifications, back to Overview, 1.4 s apart from 1 s after mounting); any press
   or key inside the preview stops it for good. */
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const SECTIONS: SegmentOption[] = [
  { value: "overview", label: "Overview" },
  { value: "analytics", label: "Analytics" },
  { value: "reports", label: "Reports" },
  { value: "notifications", label: "Notifications", count: 3 },
];

const VIEWS: SegmentOption[] = [
  { value: "list", label: "List", icon: <Icon d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /> },
  { value: "board", label: "Board", icon: <Icon d="M5 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4h4a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" /> },
  { value: "calendar", label: "Calendar", icon: <Icon d="M8 3v3M16 3v3M4 9.5h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" /> },
];

const BILLING: SegmentOption[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", badge: "Save 20%" },
];

const TOUR = ["analytics", "reports", "notifications", "overview"];

export default function SegmentedControlDemo() {
  const [section, setSection] = useState("overview");
  const [view, setView] = useState("board");
  const [period, setPeriod] = useState("yearly");
  const timers = useRef<number[]>([]);
  const id = useId();

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => {
    timers.current = TOUR.map((v, i) => window.setTimeout(() => setSection(v), 1000 + i * 1400));
    return stop;
  }, []);

  return (
    <div className="seg-demo seg-demo--clean" onPointerDownCapture={stop} onKeyDownCapture={stop} onFocusCapture={stop}>
      <div className="seg-demo__card">
        <div className="seg-demo__row">
          <span className="seg-demo__label" id={`${id}-section`}>
            Dashboard
          </span>
          <SegmentedControl options={SECTIONS} value={section} onChange={setSection} aria-labelledby={`${id}-section`} />
        </div>
        <div className="seg-demo__row">
          <span className="seg-demo__label" id={`${id}-view`}>
            Layout
          </span>
          <SegmentedControl options={VIEWS} value={view} onChange={setView} size="sm" variant="tray" aria-labelledby={`${id}-view`} />
        </div>
        <div className="seg-demo__row">
          <span className="seg-demo__label" id={`${id}-billing`}>
            Billing
          </span>
          <SegmentedControl options={BILLING} value={period} onChange={setPeriod} variant="underline" aria-labelledby={`${id}-billing`} />
        </div>
      </div>
    </div>
  );
}
