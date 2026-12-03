"use client";

import { useSyncExternalStore } from "react";
import { ScreenStage, useScreenNavigate } from "../app-shell/demo";
import { AnalyticsScreen } from "./index";

/*
 * Upstream's preview: the revenue dashboard on the 1440 × 900 screen canvas with sample data; nothing plays by itself.
 * affectui.com's stage toolbar switches Data (Sample · Loading · Empty); the local catalog has no such toolbar, so
 * the same states open from the URL: ?state=loading or ?state=empty. Sidebar items open the screen they stand for.
 */
const noSubscribe = () => () => {};
const readQuery = () => window.location.search;

export default function AnalyticsScreenDemo() {
  const navigate = useScreenNavigate();
  const query = new URLSearchParams(useSyncExternalStore(noSubscribe, readQuery, () => ""));
  const state = query.get("state");
  return (
    <ScreenStage>
      <AnalyticsScreen loading={state === "loading"} empty={state === "empty"} onNavigate={navigate} />
    </ScreenStage>
  );
}
