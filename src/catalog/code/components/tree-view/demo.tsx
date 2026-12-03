/* Adapted from Affect UI (components/tree-view-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { createElement, useEffect, useId, useMemo, useRef, useState } from "react";
import { TreeView, type TreeNode } from "./index";
import "./demo.css";

/* The upstream preview: a research agent's workspace. It plays itself once – opens "runs" 0.9 s after mounting,
   then "run-418", then selects its report (1.1 s apart); any press or key inside the preview stops it for good.
   The footer shows the selected row's path. */

type IconNode = [string, Record<string, string>][];

/* Hugeicons Free glyphs (MIT, © Hugeicons, hugeicons.com), drawn the way HugeiconsIcon renders them (16px, stroke 1.6) */
const FOLDER: IconNode = [
  ["path", { d: "M8 7H16.75C18.8567 7 19.91 7 20.6667 7.50559C20.9943 7.72447 21.2755 8.00572 21.4944 8.33329C22 9.08996 22 10.1433 22 12.25C22 15.7612 22 17.5167 21.1573 18.7779C20.7926 19.3238 20.3238 19.7926 19.7779 20.1573C18.5167 21 16.7612 21 13.25 21H12C7.28595 21 4.92893 21 3.46447 19.5355C2 18.0711 2 15.714 2 11V7.94427C2 6.1278 2 5.21956 2.38032 4.53806C2.65142 4.05227 3.05227 3.65142 3.53806 3.38032C4.21956 3 5.1278 3 6.94427 3C8.10802 3 8.6899 3 9.19926 3.19101C10.3622 3.62712 10.8418 4.68358 11.3666 5.73313L12 7", strokeLinecap: "round" }],
];
const FOLDER_OPEN: IconNode = [
  ["path", { d: "M2.5 20V8.87695C2.5 7.58945 2.5 6.9457 2.78533 6.47048C2.9541 6.18939 3.18939 5.9541 3.47048 5.78533C3.9457 5.5 4.59449 5.5 5.89206 5.5C6.52339 5.5 6.83906 5.5 7.12612 5.58819C7.31759 5.64702 7.49914 5.73428 7.66469 5.84705C7.91289 6.01611 8.10859 6.26074 8.5 6.75C8.89141 7.23926 9.08711 7.48389 9.33531 7.65295C9.50086 7.76572 9.68241 7.85298 9.87388 7.91181C10.1609 8 10.4742 8 11.1008 8H15C16.4045 8 17.1067 8 17.6111 8.33706C17.8295 8.48298 18.017 8.67048 18.1629 8.88886C18.5 9.39331 18.5 10.0955 18.5 11.5", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M4.42028 14.0144L3.63368 16.0144C2.65618 18.4998 2.16743 19.7425 2.7524 20.6213C3.33737 21.5 4.65337 21.5 7.28537 21.5H15.1903C16.4249 21.5 17.0422 21.5 17.5295 21.1795C18.0169 20.859 18.2702 20.2865 18.7769 19.1415L19.6618 17.1415C20.7866 14.5992 21.349 13.3281 20.7679 12.4141C20.1868 11.5 18.8163 11.5 16.0752 11.5H8.07196C6.78232 11.5 6.1375 11.5 5.63811 11.8439C5.13872 12.1877 4.89924 12.7966 4.42028 14.0144Z" }],
  ["path", { d: "M11.5 4.51456C12.4151 3.28409 13.6662 2.55594 15.5125 2.50161C16.1155 2.48386 16.7152 2.61395 17.2682 2.85544C18.5748 3.42601 19.4185 4.15644 20 5.5L21.5 3", strokeLinecap: "round", strokeLinejoin: "round" }],
];
const FILE_TEXT: IconNode = [
  ["path", { d: "M8 7L16 7", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M8 11L12 11", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M13 21.5V21C13 18.1716 13 16.7574 13.8787 15.8787C14.7574 15 16.1716 15 19 15H19.5M20 13.3431V10C20 6.22876 20 4.34315 18.8284 3.17157C17.6569 2 15.7712 2 12 2C8.22877 2 6.34315 2 5.17157 3.17157C4 4.34314 4 6.22876 4 10L4 14.5442C4 17.7892 4 19.4117 4.88607 20.5107C5.06508 20.7327 5.26731 20.9349 5.48933 21.1139C6.58831 22 8.21082 22 11.4558 22C12.1614 22 12.5141 22 12.8372 21.886C12.9044 21.8623 12.9702 21.835 13.0345 21.8043C13.3436 21.6564 13.593 21.407 14.0919 20.9081L18.8284 16.1716C19.4065 15.5935 19.6955 15.3045 19.8478 14.9369C20 14.5694 20 14.1606 20 13.3431Z", strokeLinecap: "round", strokeLinejoin: "round" }],
];
const FILE_CODE: IconNode = [
  ["path", { d: "M10 18C10 18 7.50004 16.1588 7.50003 15.5C7.50003 14.8412 10 13 10 13", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M14 18C14 18 16.5 16.1588 16.5 15.5C16.5 14.8412 14 13 14 13", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z", strokeLinecap: "round", strokeLinejoin: "round" }],
];
const CSV: IconNode = [
  ["path", { d: "M7.5 17.2196C7.44458 16.0292 6.62155 16 5.50505 16C3.78514 16 3.5 16.406 3.5 18V20C3.5 21.594 3.78514 22 5.50505 22C6.62154 22 7.44458 21.9708 7.5 20.7804M20.5 16L18.7229 20.6947C18.3935 21.5649 18.2288 22 17.968 22C17.7071 22 17.5424 21.5649 17.213 20.6947L15.4359 16M12.876 16H11.6951C11.2231 16 10.9872 16 10.8011 16.0761C10.1672 16.3354 10.1758 16.9448 10.1758 17.5C10.1758 18.0553 10.1672 18.6647 10.8011 18.9239C10.9872 19 11.2232 19 11.6951 19C12.167 19 12.4029 19 12.5891 19.0761C13.2229 19.3354 13.2143 19.9447 13.2143 20.5C13.2143 21.0553 13.2229 21.6647 12.5891 21.9239C12.4029 22 12.167 22 11.6951 22H10.4089", strokeLinecap: "round" }],
  ["path", { d: "M20 13V10.6569C20 9.83935 20 9.4306 19.8478 9.06306C19.6955 8.69552 19.4065 8.40649 18.8284 7.82843L14.0919 3.09188C13.593 2.593 13.3436 2.34355 13.0345 2.19575C12.9702 2.165 12.9044 2.13772 12.8372 2.11401C12.5141 2 12.1614 2 11.4558 2C8.21082 2 6.58831 2 5.48933 2.88607C5.26731 3.06508 5.06508 3.26731 4.88607 3.48933C4 4.58831 4 6.21082 4 9.45584V13M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5", strokeLinecap: "round", strokeLinejoin: "round" }],
];
const IMAGE: IconNode = [
  ["circle", { cx: "7.5", cy: "7.5", r: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z" }],
  ["path", { d: "M5 21C9.37246 15.775 14.2741 8.88406 21.4975 13.5424" }],
];
const PDF: IconNode = [
  ["path", { d: "M20 13V10.6569C20 9.83935 20 9.4306 19.8478 9.06306C19.6955 8.69552 19.4065 8.40649 18.8284 7.82843L14.0919 3.09188C13.593 2.593 13.3436 2.34355 13.0345 2.19575C12.9702 2.165 12.9044 2.13772 12.8372 2.11401C12.5141 2 12.1614 2 11.4558 2C8.21082 2 6.58831 2 5.48933 2.88607C5.26731 3.06508 5.06508 3.26731 4.88607 3.48933C4 4.58831 4 6.21082 4 9.45584V13M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5", strokeLinecap: "round", strokeLinejoin: "round" }],
  ["path", { d: "M19.75 16H17.25C16.6977 16 16.25 16.4477 16.25 17V19M16.25 19V22M16.25 19H19.25M4.25 22V19.5M4.25 19.5V16H6C6.9665 16 7.75 16.7835 7.75 17.75C7.75 18.7165 6.9665 19.5 6 19.5H4.25ZM10.25 16H11.75C12.8546 16 13.75 16.8954 13.75 18V20C13.75 21.1046 12.8546 22 11.75 22H10.25V16Z", strokeLinecap: "round", strokeLinejoin: "round" }],
];

const glyph = (icon: IconNode) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={16} height={16} viewBox="0 0 24 24" fill="none" color="currentColor" className="" strokeWidth={1.6} stroke="currentColor">
    {icon.map(([tag, attrs], i) => createElement(tag, { ...attrs, strokeWidth: 1.6, stroke: "currentColor", key: String(i) }))}
  </svg>
);

const folder = (id: string, label: string, children: TreeNode[], extra: Partial<TreeNode> = {}): TreeNode => ({
  id,
  label,
  icon: glyph(FOLDER),
  openIcon: glyph(FOLDER_OPEN),
  children,
  ...extra,
});
const file = (id: string, label: string, icon: IconNode = FILE_TEXT, meta?: string): TreeNode => ({ id, label, icon: glyph(icon), meta });

const ITEMS: TreeNode[] = [
  folder("prompts", "prompts", [file("prompts/system", "system.md"), file("prompts/tools", "tools.md"), file("prompts/style", "style-guide.md")], { meta: "3" }),
  folder("runs", "runs", [
    folder(
      "runs/418",
      "run-418",
      [
        file("runs/418/report", "report.md", FILE_TEXT, "12 KB"),
        file("runs/418/sources", "sources.csv", CSV, "48 rows"),
        folder("runs/418/charts", "charts", [file("runs/418/charts/revenue", "revenue-by-region.png", IMAGE)]),
      ],
      { meta: "Today" },
    ),
    folder("runs/417", "run-417", [file("runs/417/report", "report.md", FILE_TEXT, "9 KB")], { meta: "Yesterday" }),
    folder("runs/409", "run-409 · archived", [], { disabled: true }),
  ]),
  folder("memory", "memory", []),
  folder("knowledge", "knowledge", [file("knowledge/pricing", "pricing-2026-competitor-analysis-final-v3-reviewed.pdf", PDF, "2.4 MB")]),
  file("agent", "agent.yaml", FILE_CODE),
  file("readme", "README.md"),
];

const index = (list: TreeNode[], parent: string | null, map = new Map<string, { node: TreeNode; parent: string | null }>()) => {
  for (const node of list) {
    map.set(node.id, { node, parent });
    if (node.children) index(node.children, node.id, map);
  }
  return map;
};

/* The self-play: [open branches, selected row], 0.9 s after mounting and then every 1.1 s */
const TOUR: [string[], string | null][] = [
  [["runs"], null],
  [["runs", "runs/418"], null],
  [["runs", "runs/418"], "runs/418/report"],
];

export default function TreeViewDemo() {
  const [expanded, setExpanded] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const id = useId();
  const byId = useMemo(() => index(ITEMS, null), []);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => {
    timers.current = TOUR.map(([open, sel], i) =>
      window.setTimeout(() => {
        setExpanded(open);
        setSelected(sel);
      }, 900 + i * 1100),
    );
    return stop;
  }, []);

  // The selected row's path, root first; the loop is bounded so a node that lists itself can't hang it
  const path: string[] = [];
  for (let at = selected ?? undefined, guard = 0; at && guard <= byId.size; at = byId.get(at)?.parent ?? undefined, guard++)
    path.unshift(byId.get(at)?.node.label ?? "");

  return (
    <div className="tv-demo tv-demo--clean" onPointerDownCapture={stop} onKeyDownCapture={stop}>
      <div className="tv-demo__card">
        <div className="tv-demo__head">
          <span className="tv-demo__title" id={`${id}-title`}>
            Workspace
          </span>
          <span className="tv-demo__sub">research-agent</span>
        </div>
        <div className="tv-demo__scroll">
          <TreeView
            items={ITEMS}
            expanded={expanded}
            onExpandedChange={setExpanded}
            selected={selected}
            onSelect={setSelected}
            aria-labelledby={`${id}-title`}
          />
        </div>
        <div className="tv-demo__foot" title={path.join(" / ") || undefined}>
          {path.length ? path.join(" / ") : "Pick a file"}
        </div>
      </div>
    </div>
  );
}
