"use client";

import { useSyncExternalStore } from "react";
import { ScreenStage, useScreenNavigate } from "../app-shell/demo";
import { CrmScreen } from "./index";

/*
 * Upstream's preview: the CRM on the 1440 × 900 screen canvas with its sample companies; nothing plays by itself.
 * affectui.com's stage toolbar switches Data (Sample · Loading · Empty); the catalog has no such toolbar, so the same
 * states open with ?state=loading / ?state=empty (and follow history.pushState + popstate without a remount).
 * Sidebar items open the catalog page of the screen they stand for.
 */
type DemoState = "data" | "loading" | "empty";

const readState = (): DemoState => {
  const value = new URLSearchParams(window.location.search).get("state");
  return value === "loading" || value === "empty" ? value : "data";
};
const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};

export default function CrmScreenDemo() {
  const navigate = useScreenNavigate();
  const state = useSyncExternalStore(subscribe, readState, () => "data" as DemoState);
  return (
    <ScreenStage>
      <CrmScreen loading={state === "loading"} empty={state === "empty"} onNavigate={navigate} />
    </ScreenStage>
  );
}
