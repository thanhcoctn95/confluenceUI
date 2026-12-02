"use client";

import { SegmentedControl } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function SegmentedControlDemo() {
  return <SegmentedControl options={[{ value: "overview", label: "Overview" }, { value: "activity", label: "Activity" }, { value: "tasks", label: "Tasks" }]} defaultValue="overview" aria-label="Workspace view" />;
}
