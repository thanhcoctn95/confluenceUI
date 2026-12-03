/* Adapted from Affect UI (components/tips-panel-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useRef, useState } from "react";
import { Kbd, TipsPanel, type Tip } from "./index";
import "./demo.css";

/* The upstream preview: nine tips (one primary) in a 3-column grid with a Close row. Close fades the panel out and
   brings it back fresh (all tips undone) 900 ms later. It doesn't play by itself. The upstream card-grid zoom
   (`--fit`, only under `.card__preview`) is left out: the local catalog has no card preview. */
const tips: Tip[] = [
  { id: "invite", title: "Invite your team", description: "Work on projects together and keep feedback in one place.", action: "Invite", doneLabel: "Invite sent" },
  {
    id: "search",
    title: "Quick search",
    description: (
      <>
        Press <Kbd>⌘K</Kbd> to jump to any page, project or setting.
      </>
    ),
    action: "Try it",
    doneLabel: "Got it",
  },
  { id: "digest", title: "Weekly digest", description: "Get a short summary of what changed every Monday morning.", action: "Turn on", doneLabel: "Turned on" },
  { id: "slack", title: "Connect Slack", description: "Post an update to a channel when something needs your attention.", action: "Connect", doneLabel: "Connected" },
  { id: "mobile", title: "Mobile app", description: "Check activity and approve requests while you're on the go.", action: "Get the app", doneLabel: "Link sent" },
  { id: "pro", title: "Ready for Pro?", description: "Unlimited projects, priority support and advanced analytics.", action: "See plans", doneLabel: "Opened", primary: true },
  { id: "theme", title: "Dark mode", description: "Switch the theme or follow your system setting automatically.", action: "Switch", doneLabel: "Switched" },
  { id: "api", title: "API keys", description: "Automate your workflow and pull data into your own tools.", action: "Create key", doneLabel: "Key created" },
  { id: "export", title: "Export data", description: "Download every project as CSV whenever you need a copy.", action: "Export", doneLabel: "Export started" },
];

export default function TipsPanelDemo() {
  const [round, setRound] = useState(0);
  const [closing, setClosing] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div className="tips-demo" data-closing={closing || undefined} inert={closing}>
      <TipsPanel
        key={round}
        tips={tips}
        onClose={() => {
          setClosing(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => {
            setRound((r) => r + 1);
            setClosing(false);
          }, 900);
        }}
      />
    </div>
  );
}
