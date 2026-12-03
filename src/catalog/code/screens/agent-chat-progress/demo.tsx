"use client";

import { useSyncExternalStore } from "react";
import { ScreenStage, useScreenNavigate } from "../app-shell/demo";
import { AgentChatProgressScreen } from "./index";

/*
 * Upstream's preview: the screen on the 1440 × 900 canvas with its sample chat, nothing playing by itself. The site's
 * stage toolbar switches it between Sample data, Loading state and Empty state; the catalog has no such toolbar, so
 * the same states open with ?state=loading / ?state=empty (and follow history.pushState + popstate without a remount,
 * like upstream's picker: the shell keeps the chats it mounted with).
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

export default function AgentChatProgressScreenDemo() {
  const navigate = useScreenNavigate();
  const state = useSyncExternalStore(subscribe, readState, () => "data" as DemoState);
  return (
    <ScreenStage>
      <AgentChatProgressScreen loading={state === "loading"} empty={state === "empty"} onNavigate={navigate} />
    </ScreenStage>
  );
}
