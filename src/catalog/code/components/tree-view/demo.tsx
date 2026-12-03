"use client";

import { TreeView } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function TreeViewDemo() {
  return <TreeView defaultExpanded={["docs"]} items={[{ id: "docs", label: "Documents", children: [{ id: "notes", label: "notes.md" }, { id: "report", label: "report.md" }] }]} aria-label="Files" />;
}
