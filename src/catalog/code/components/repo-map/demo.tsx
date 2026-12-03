"use client";

import { startTransition, useEffect, useState, type FocusEvent } from "react";
import { RepoMap, type RepoAgent, type RepoFile } from "./index";

const files: RepoFile[] = [
  { path: "src/app/layout.tsx", lines: 140 },
  { path: "src/app/page.tsx", lines: 220 },
  { path: "src/app/login/page.tsx", lines: 180 },
  { path: "src/app/settings/page.tsx", lines: 260 },
  { path: "src/app/api/auth/route.ts", lines: 120 },
  { path: "src/components/LoginForm.tsx", lines: 210 },
  { path: "src/components/Header.tsx", lines: 150 },
  { path: "src/components/Sidebar.tsx", lines: 190 },
  { path: "src/components/Button.tsx", lines: 90 },
  { path: "src/components/Dialog.tsx", lines: 170 },
  { path: "src/components/Toast.tsx", lines: 80 },
  { path: "src/lib/auth.ts", lines: 320 },
  { path: "src/lib/session.ts", lines: 240 },
  { path: "src/lib/api.ts", lines: 280 },
  { path: "src/lib/db.ts", lines: 160 },
  { path: "src/lib/utils.ts", lines: 110 },
  { path: "tests/auth.test.ts", lines: 230 },
  { path: "tests/session.test.ts", lines: 150 },
  { path: "tests/login.spec.ts", lines: 170 },
  { path: "docs/auth.md", lines: 130 },
  { path: "docs/setup.md", lines: 90 },
  { path: "package.json", lines: 70 },
  { path: "README.md", lines: 110 },
];

const crew: RepoAgent[] = [
  { id: "auth", name: "Auth agent", task: "Adding token refresh" },
  { id: "ui", name: "UI agent", task: "Session expiry in the UI" },
  { id: "tests", name: "Test agent", task: "Covering the refresh flow" },
];

type Step = [path: string, action: "edit" | "read", added: number, removed: number];

// Each agent's tool calls, one per beat: where it is and what it writes there.
const script: Record<string, Step[]> = {
  auth: [
    ["src/lib/auth.ts", "read", 0, 0],
    ["src/lib/auth.ts", "edit", 64, 12],
    ["src/lib/api.ts", "edit", 28, 6],
    ["src/lib/session.ts", "edit", 41, 9],
    ["src/app/api/auth/route.ts", "edit", 22, 4],
    ["src/lib/db.ts", "read", 0, 0],
    ["docs/auth.md", "edit", 18, 2],
    ["src/lib/utils.ts", "edit", 9, 1],
  ],
  ui: [
    ["src/components/LoginForm.tsx", "edit", 36, 14],
    ["src/app/login/page.tsx", "edit", 19, 7],
    ["src/components/Toast.tsx", "edit", 12, 0],
    ["src/lib/session.ts", "edit", 8, 3],
    ["src/components/Header.tsx", "edit", 15, 5],
    ["src/components/Dialog.tsx", "edit", 24, 2],
    ["src/app/settings/page.tsx", "edit", 31, 11],
    ["src/components/Sidebar.tsx", "read", 0, 0],
  ],
  tests: [
    ["tests/auth.test.ts", "read", 0, 0],
    ["src/lib/auth.ts", "read", 0, 0],
    ["tests/auth.test.ts", "edit", 58, 3],
    ["tests/session.test.ts", "edit", 44, 0],
    ["tests/login.spec.ts", "edit", 37, 8],
    ["src/components/LoginForm.tsx", "read", 0, 0],
    ["package.json", "edit", 2, 1],
    ["README.md", "edit", 6, 0],
  ],
};

const LAST = 7;
const BEAT = 1500;
const reduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Like the upstream preview, the run plays itself: every 1.5 s each agent moves to its next file, the last beat
// holds 2.4× as long, then the map starts over empty. It pauses while keyboard focus is inside the map.
export function RepoMapDemo() {
  const [step, setStep] = useState(() => (reduced() ? LAST : 1));
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || reduced()) return;
    const end = step >= LAST;
    const timer = setTimeout(() => startTransition(() => setStep(end ? 0 : step + 1)), end ? BEAT * 2.4 : BEAT);
    return () => clearTimeout(timer);
  }, [step, paused]);

  const withEdits: RepoFile[] = files.map((file) => ({
    ...file,
    edits: crew.flatMap((agent) =>
      script[agent.id]
        .slice(0, step)
        .filter(([path, action]) => path === file.path && action === "edit")
        .map(([, , added, removed]) => ({ agent: agent.id, added, removed })),
    ),
  }));
  const agents: RepoAgent[] = crew.map((agent) => {
    const [file, action] = script[agent.id][step];
    return { ...agent, file, action };
  });

  return (
    <div
      className="rpm-demo"
      style={{ display: "grid", gridTemplateColumns: "minmax(0, 720px)", justifyContent: "center", alignSelf: "center", width: "100%", paddingInline: 24 }}
      onFocus={(e: FocusEvent<HTMLDivElement>) => setPaused(e.target instanceof HTMLElement && e.target.matches(":focus-visible"))}
      onBlur={(e: FocusEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <RepoMap title="acme/web" branch="feat/token-refresh" files={withEdits} agents={agents} />
    </div>
  );
}

export default RepoMapDemo;
