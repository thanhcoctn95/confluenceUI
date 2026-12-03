/* Adapted from Affect UI (components/toggle-group-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { createElement, useEffect, useId, useRef, useState } from "react";
import { ToggleGroup, type ToggleGroupItem } from "./index";
import "./demo.css";

/* The upstream preview: a run-status filter (multiple), a prompt-formatting icon tray (multiple) and a group-by
   row (single, press again for none). The status filter plays itself once (four steps 1.3 s apart from 1 s after
   mounting); any press or key inside the preview stops it for good. */

type IconNode = [string, Record<string, string>][];

/* Hugeicons glyphs, drawn the way HugeiconsIcon renders them (16px, stroke 1.8) */
const BOLD: IconNode = [
  ["path", { d: "M5 6C5 4.58579 5 3.87868 5.43934 3.43934C5.87868 3 6.58579 3 8 3H12.5789C15.0206 3 17 5.01472 17 7.5C17 9.98528 15.0206 12 12.5789 12H5V6Z", fillRule: "evenodd", clipRule: "evenodd", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M12.4286 12H13.6667C16.0599 12 18 14.0147 18 16.5C18 18.9853 16.0599 21 13.6667 21H8C6.58579 21 5.87868 21 5.43934 20.5607C5 20.1213 5 19.4142 5 18V12", strokeLinecap: "round", strokeLinejoin: "round" }],
];
const ITALIC: IconNode = [
  ["path", { d: "M12 4H19", strokeLinecap: "round" }],
  ["path", { d: "M8 20L16 4", strokeLinecap: "round" }],
  ["path", { d: "M5 20H12", strokeLinecap: "round" }],
];
const CODE: IconNode = [
  ["path", { d: "M16 6.99998L19.0664 9.64296C20.3554 10.7541 21 11.3096 21 12C21 12.6903 20.3555 13.2459 19.0664 14.357L16 17", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M8 6.99998L4.93365 9.64296C3.64455 10.7541 3 11.3096 3 12C3 12.6903 3.64455 13.2459 4.93365 14.357L8 17", strokeLinecap: "round", strokeLinejoin: "round" }],
];
const LIST: IconNode = [
  ["path", { d: "M8 5.5L20 5.5", strokeLinecap: "round" }],
  ["path", { d: "M8 12.5L20 12.5", strokeLinecap: "round" }],
  ["path", { d: "M8 19.5L20 19.5", strokeLinecap: "round" }],
  ["path", { d: "M4.375 5.5H4.25M4.5 5.5C4.5 5.63807 4.38807 5.75 4.25 5.75C4.11193 5.75 4 5.63807 4 5.5C4 5.36193 4.11193 5.25 4.25 5.25C4.38807 5.25 4.5 5.36193 4.5 5.5Z", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M4.375 12.5H4.25M4.5 12.5C4.5 12.6381 4.38807 12.75 4.25 12.75C4.11193 12.75 4 12.6381 4 12.5C4 12.3619 4.11193 12.25 4.25 12.25C4.38807 12.25 4.5 12.3619 4.5 12.5Z", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M4.375 19.5H4.25M4.5 19.5C4.5 19.6381 4.38807 19.75 4.25 19.75C4.11193 19.75 4 19.6381 4 19.5C4 19.3619 4.11193 19.25 4.25 19.25C4.38807 19.25 4.5 19.3619 4.5 19.5Z", strokeLinecap: "round", strokeLinejoin: "round" }],
];

const Icon = ({ icon }: { icon: IconNode }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={16} height={16} viewBox="0 0 24 24" fill="none" color="currentColor" className="" strokeWidth={1.8} stroke="currentColor">
    {icon.map(([tag, attrs], i) => createElement(tag, { ...attrs, strokeWidth: 1.8, stroke: "currentColor", key: String(i) }))}
  </svg>
);

const STATUS: ToggleGroupItem[] = [
  { value: "running", label: "Running" },
  { value: "needs-you", label: "Needs you" },
  { value: "done", label: "Done" },
  { value: "failed", label: "Failed" },
];

const FORMAT: ToggleGroupItem[] = [
  { value: "bold", icon: <Icon icon={BOLD} />, ariaLabel: "Bold" },
  { value: "italic", icon: <Icon icon={ITALIC} />, ariaLabel: "Italic" },
  { value: "code", icon: <Icon icon={CODE} />, ariaLabel: "Code" },
  { value: "list", icon: <Icon icon={LIST} />, ariaLabel: "List" },
];

const GROUP: ToggleGroupItem[] = [
  { value: "agent", label: "Agent" },
  { value: "model", label: "Model" },
  { value: "day", label: "Day" },
];

const TOUR = [["running", "needs-you", "failed"], ["needs-you", "failed"], ["needs-you"], ["running", "needs-you"]];

export default function ToggleGroupDemo() {
  const [status, setStatus] = useState<string[]>(["running", "needs-you"]);
  const [format, setFormat] = useState<string[]>(["bold"]);
  const [group, setGroup] = useState<string | null>("agent");
  const timers = useRef<number[]>([]);
  const id = useId();

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => {
    timers.current = TOUR.map((v, i) => window.setTimeout(() => setStatus(v), 1000 + i * 1300));
    return stop;
  }, []);

  return (
    <div className="tgl-demo tgl-demo--clean" onPointerDownCapture={stop} onKeyDownCapture={stop}>
      <div className="tgl-demo__card">
        <div className="tgl-demo__row">
          <span className="tgl-demo__label" id={`${id}-status`}>
            Show runs
          </span>
          <ToggleGroup items={STATUS} value={status} onChange={setStatus} aria-labelledby={`${id}-status`} />
        </div>
        <div className="tgl-demo__row">
          <span className="tgl-demo__label" id={`${id}-format`}>
            Prompt formatting
          </span>
          <ToggleGroup items={FORMAT} value={format} onChange={setFormat} variant="tray" size="sm" aria-labelledby={`${id}-format`} />
        </div>
        <div className="tgl-demo__row">
          <span className="tgl-demo__label" id={`${id}-group`}>
            Group by · press again for none
          </span>
          <ToggleGroup type="single" items={GROUP} value={group} onChange={setGroup} size="sm" aria-labelledby={`${id}-group`} />
        </div>
      </div>
    </div>
  );
}
