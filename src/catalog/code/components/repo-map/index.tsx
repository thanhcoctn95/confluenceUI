/* Adapted from Affect UI (components/repo-map-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type CSSProperties, type KeyboardEvent } from "react";
import "./index.css";

/*
 * Repo Map – a codebase as a treemap: every file a tile as large as its lines, each coding agent's mark
 * sitting on the file it is in, and a file tinted by whoever last edited it.
 */

export type RepoEdit = { agent: string; added?: number; removed?: number };
export type RepoFile = { path: string; lines: number; edits?: RepoEdit[] };
export type RepoAgent = {
  id: string;
  name: string;
  color?: string;
  file?: string;
  action?: "edit" | "read";
  task?: string;
};
export type RepoMapProps = {
  files?: RepoFile[];
  agents?: RepoAgent[];
  title?: string;
  branch?: string;
  /** How many folder levels group the files */
  depth?: number;
  className?: string;
};

const WAVE = [0, 120, 240, 120, 240, 360, 240, 360, 480];
const PALETTE = ["#0060e0", "#12a5c7", "#a651f0", "#e8b000", "#5fc88a", "#ec4899"];

function pattern(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let k = 0; k < 64; k++) {
    const bits = (h >> (k % 26)) & 63;
    const cells = [0, 1, 2].flatMap((r) => [(bits >> (r * 2)) & 1, (bits >> (r * 2 + 1)) & 1, (bits >> (r * 2)) & 1]);
    if (cells.filter(Boolean).length >= 5) return cells;
    h = (h * 1103515245 + 12345) >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
}

const DEFAULT_FILES: RepoFile[] = [
  { path: "src/app/layout.tsx", lines: 140 }, { path: "src/app/page.tsx", lines: 220 },
  { path: "src/app/(marketing)/page.tsx", lines: 180 }, { path: "src/app/docs/page.tsx", lines: 260 },
  { path: "src/app/api/route.ts", lines: 120 },
  { path: "src/components/LoginForm.tsx", lines: 210, edits: [{ agent: "ui", added: 36, removed: 14 }] },
  { path: "src/components/Header.tsx", lines: 150 }, { path: "src/components/Sidebar.tsx", lines: 190 },
  { path: "src/components/ui/Button.tsx", lines: 90 }, { path: "src/components/ui/Dialog.tsx", lines: 170 },
  { path: "src/components/ui/Toast.tsx", lines: 80 },
  { path: "src/lib/auth.ts", lines: 320, edits: [{ agent: "auth", added: 64, removed: 12 }] },
  { path: "src/lib/session.ts", lines: 240 }, { path: "src/lib/api.ts", lines: 280 },
  { path: "src/lib/db.ts", lines: 160 }, { path: "src/lib/utils.ts", lines: 110 },
  { path: "tests/auth.test.ts", lines: 230 }, { path: "tests/session.test.ts", lines: 150 },
  { path: "tests/login.spec.ts", lines: 170 },
  { path: "docs/auth.md", lines: 130 }, { path: "docs/setup.md", lines: 90 },
  { path: "package.json", lines: 70 }, { path: "README.md", lines: 110 },
];
const DEFAULT_AGENTS: RepoAgent[] = [
  { id: "auth", name: "Auth agent", file: "src/lib/auth.ts", action: "edit", task: "Adding token refresh" },
  { id: "ui", name: "UI agent", file: "src/components/LoginForm.tsx", action: "edit", task: "Polishing the login form" },
  { id: "tests", name: "Test agent", file: "tests/auth.test.ts", action: "read" },
];

export function RepoMap({
  files = DEFAULT_FILES,
  agents = DEFAULT_AGENTS,
  title = "acme/web",
  branch = "feat/token-refresh",
  depth = 2,
  className,
}: RepoMapProps) {
  const [filter, setFilter] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const list = Array.isArray(files) ? files : [];
  const folderOf = (path: string) => {
    const parts = path.split("/");
    if (parts.length <= depth) return parts.length > 1 ? parts[0] : "/";
    return parts.slice(0, depth).join("/") || "/";
  };
  const folders = Array.from(new Set(list.map((f) => folderOf(f.path))));
  const touched = new Set(list.flatMap((f) => (f.edits ?? []).map((e) => e.agent)));
  const colorOf = (id: string) => {
    const i = agents.findIndex((a) => a.id === id);
    return i < 0 ? PALETTE[0] : (agents[i].color ?? PALETTE[i % PALETTE.length]);
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { setDetail(null); return; }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const file = list[cursor];
      if (file) setDetail((d) => (d === file.path ? null : file.path));
      return;
    }
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (step) {
      event.preventDefault();
      setCursor((c) => Math.min(Math.max(c + step, 0), Math.max(list.length - 1, 0)));
    } else if (event.key === "Home") { event.preventDefault(); setCursor(0); }
    else if (event.key === "End") { event.preventDefault(); setCursor(Math.max(list.length - 1, 0)); }
  };

  const current = list[cursor];
  const currentAgent = current && agents.find((a) => a.file === current.path);

  return (
    <section className={["ui-rpmc", className].filter(Boolean).join(" ")} aria-label={`${title} repository map`}>
      <header className="ui-rpmc__bar">
        <div className="ui-rpmc__repo">
          <span className="ui-rpmc__folder" aria-hidden="true">▤</span>
          <b>{title}</b>
          <span className="ui-rpmc__branch">⑂ {branch}</span>
        </div>
        <span className="ui-rpmc__changed">{touched.size} of {list.length} files changed</span>
      </header>
      <div className="ui-rpmc__agents" aria-label="Agents">
        {agents.map((agent, i) => {
          const count = list.filter((f) => (f.edits ?? []).some((e) => e.agent === agent.id) || f.path === agent.file).length;
          return (
            <button key={agent.id} type="button" aria-pressed={filter === agent.id} className="ui-rpmc__agent" style={{ "--ui-rpmc-color": agent.color ?? PALETTE[i % PALETTE.length] } as CSSProperties} onClick={() => setFilter((f) => (f === agent.id ? null : agent.id))} title={agent.name}>
              <span className="ui-rpmc__mark" aria-hidden="true">{pattern(agent.id).map((on, k) => <i key={k} data-on={on ? "" : undefined} style={{ "--ui-rpmc-delay": `${WAVE[k]}ms` } as CSSProperties} />)}</span>
              {agent.name}<span>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="ui-rpmc__map" role="group" tabIndex={0} aria-label="Repository files – use the arrow keys to walk the tiles" onKeyDown={onKey}>
        {folders.map((folder) => {
          const group = list.filter((f) => folderOf(f.path) === folder);
          const totalLines = group.reduce((n, f) => n + f.lines, 0) || 1;
          return (
            <div className="ui-rpmc__folder" key={folder}>
              <p className="ui-rpmc__folder-name">{folder}</p>
              <div className="ui-rpmc__tiles" style={{ flexBasis: `${totalLines}px` }}>
                {group.map((file) => {
                  const last = file.edits?.[file.edits.length - 1];
                  const editors = new Set((file.edits ?? []).map((e) => e.agent));
                  const editing = agents.filter((a) => a.file === file.path);
                  const conflict = editors.size + editing.length > 1;
                  const agent = editing[0] ?? agents.find((a) => a.id === last?.agent);
                  const name = file.path.split("/").pop() ?? file.path;
                  const index = list.indexOf(file);
                  return (
                    <button
                      key={file.path}
                      type="button"
                      className="ui-rpmc__tile"
                      data-cursor={cursor === index || undefined}
                      data-dim={filter && !editors.has(filter) && agent?.id !== filter || undefined}
                      data-conflict={conflict || undefined}
                      data-read={agent?.action === "read" || undefined}
                      style={{ flexGrow: file.lines, "--ui-rpmc-color": agent ? colorOf(agent.id) : "var(--ui-rpmc-line)" } as CSSProperties}
                      aria-label={`${file.path}, ${file.lines} lines${last ? `, ${last.added ?? 0} added ${last.removed ?? 0} removed` : ""}${conflict ? ", conflict" : ""}`}
                      onClick={() => { setCursor(index); setDetail((d) => (d === file.path ? null : file.path)); }}
                    >
                      <b>{name}</b>
                      <span>{last ? <><i>+{last.added ?? 0}</i> <i>−{last.removed ?? 0}</i></> : `${file.lines} lines`}</span>
                      {agent && (
                        <i className="ui-rpmc__mark" aria-hidden="true" data-working={agent.action === "edit" || undefined}>
                          {pattern(agent.id).map((on, k) => <em key={k} data-on={on ? "" : undefined} style={{ "--ui-rpmc-delay": `${WAVE[k]}ms` } as CSSProperties} />)}
                        </i>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {(detail || current) && (
        <div className="ui-rpmc__detail" role="status" aria-live="polite">
          <b>{current?.path}</b>
          <span>{current?.lines} lines</span>
          {currentAgent && <span>{currentAgent.name} · {currentAgent.action === "read" ? "reading" : "editing"}{currentAgent.task ? ` · ${currentAgent.task}` : ""}</span>}
          {(current?.edits ?? []).map((edit, i) => <span key={i}>+{edit.added ?? 0} −{edit.removed ?? 0} by {agents.find((a) => a.id === edit.agent)?.name ?? edit.agent}</span>)}
        </div>
      )}
    </section>
  );
}
