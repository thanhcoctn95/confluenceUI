"use client";

import { ScrollArea } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function ScrollAreaDemo() {
  return <ScrollArea maxHeight={115} className="w-72 max-w-full">{Array.from({ length: 8 }, (_, i) => <p key={i} className="border-b border-line p-2 text-sm">Activity {i + 1}</p>)}</ScrollArea>;
}
