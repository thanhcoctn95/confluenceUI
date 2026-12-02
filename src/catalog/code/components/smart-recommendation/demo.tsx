"use client";

import { SmartRecommendation } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function SmartRecommendationDemo() {
  return <SmartRecommendation defaultOpen options={[{ id: "1", label: "Review authorization", reason: "This run touched a restricted tool.", signal: 2 }]} />;
}
