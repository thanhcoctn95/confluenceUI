"use client";

import { useSyncExternalStore } from "react";
import { ScreenStage, useScreenNavigate } from "../app-shell/demo";
import { SettingsProfileScreen } from "./index";

/*
 * Upstream's preview: the screen on the 1440 × 900 canvas with its sample profile (Alex Morgan); nothing plays by
 * itself. affectui.com's stage toolbar switches between sample data and the loading state; the local catalog has no
 * such toolbar, so the loading state opens with ?state=loading. Sidebar items open the catalog page of the screen
 * they stand for ("Settings" back row → Assistant Home).
 */
const noSubscribe = () => () => {};
const readQuery = () => window.location.search;

export default function SettingsProfileScreenDemo() {
  const navigate = useScreenNavigate();
  const query = new URLSearchParams(useSyncExternalStore(noSubscribe, readQuery, () => ""));
  return (
    <ScreenStage>
      <SettingsProfileScreen loading={query.get("state") === "loading"} onNavigate={navigate} />
    </ScreenStage>
  );
}
