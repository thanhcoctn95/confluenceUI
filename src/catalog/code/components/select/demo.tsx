"use client";

import { Select } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function SelectDemo() {
  return <Select label="Workspace view" options={[{ value: "overview", label: "Overview" }, { value: "activity", label: "Activity" }, { value: "tasks", label: "Tasks" }]} defaultValue="overview" />;
}
