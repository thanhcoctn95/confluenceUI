"use client";

import { ToolCallCard } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function ToolCallCardDemo() {
  return <ToolCallCard name="search_sources" summary="Read three documents" status="success" duration={1200} result={{ matched: 3 }} />;
}
