"use client";

import { ToggleGroup } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function ToggleGroupDemo() {
  return <ToggleGroup type="single" items={[{ value: "overview", label: "Overview" }, { value: "activity", label: "Activity" }, { value: "tasks", label: "Tasks" }]} defaultValue="overview" aria-label="View" />;
}
