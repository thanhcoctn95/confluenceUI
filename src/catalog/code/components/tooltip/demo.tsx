"use client";

import { Tooltip } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function TooltipDemo() {
  return <Tooltip content="Copy to clipboard" shortcut="Ctrl+C"><button type="button" aria-label="Copy">Copy</button></Tooltip>;
}
