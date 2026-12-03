"use client";

import { TipsPanel } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function TipsPanelDemo() {
  return <TipsPanel tips={[{ id: "1", title: "Connect a tool", description: "Give your agent the context it needs.", action: "Connect", primary: true }]} />;
}
