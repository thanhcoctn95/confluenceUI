/* Adapted from Affect UI (components/repo-map-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import "./index.css";

/*
 * Repo Map – a codebase as a treemap: every file a tile as large as its lines, grouped by folder, each coding
 * agent's pixel mark sitting on the file it is in, a file tinted by whoever last edited it, and two agents
 * editing one file blinking orange.
 */

export type RepoEdit = { agent: string; added?: number; removed?: number };
export type RepoFile = { path: string; lines: number; edits?: RepoEdit[] };
export type RepoAgent = {
  id: string;
  name?: string;
  color?: string;
  file?: string;
  action?: "edit" | "read";
  task?: string;
};

export type RepoMapProps = {
  files: RepoFile[];
  agents?: RepoAgent[];
  title?: string;
  branch?: string;
  /** How many folder levels group the files – 2 by default */
  depth?: number;
  className?: string;
};

type Rect = { x: number; y: number; w: number; h: number };
type Item = { id: string; value: number };
type File = { path: string; lines: number; edits: RepoEdit[] };
type Vars = CSSProperties & Record<`--${string}`, string | undefined>;

const PALETTE = [
  "rgba(166, 81, 240, 0.85)",
  "rgba(20, 179, 240, 0.85)",
  "rgba(95, 200, 138, 0.9)",
  "rgba(238, 62, 158, 0.8)",
  "rgba(94, 106, 210, 0.85)",
  "rgba(20, 160, 150, 0.85)",
];
const SOLO = "var(--ui-rpmc-blue)";
/** The twinkle runs in a diagonal wave over the 3×3 mark. */
const DELAYS = [0, 120, 240, 120, 240, 360, 240, 360, 480];

/** A mirrored 3×3 pixel pattern from the agent's id, with at least five pixels lit. */
const pattern = (id: string) => {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  for (let round = 0; round < 64; round++) {
    const bits = (hash >> (round % 26)) & 63;
    const cells = [0, 1, 2].flatMap((row) => {
      const side = (bits >> (row * 2)) & 1;
      return [side, (bits >> (row * 2 + 1)) & 1, side];
    });
    if (cells.filter(Boolean).length >= 5) return cells;
    hash = (hash * 1103515245 + 12345) >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
};

const count = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);
const short = (n: number) =>
  n >= 999500
    ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M`
    : n >= 1e4
      ? `${Math.round(n / 1e3)}k`
      : n >= 1e3
        ? `${(n / 1e3).toFixed(1).replace(/\.0$/, "")}k`
        : String(n);
const segments = (path: string) => path.split("/").filter(Boolean);
const baseName = (path: string) => segments(path).pop() || path || "untitled";
const flag = (on: unknown) => (on ? "" : undefined);

/** Binary-split treemap: halves the items by value and cuts the longer side, so neighbours stay together. */
function layout(items: Item[], rect: Rect, out: Map<string, Rect>) {
  if (!items.length) return;
  if (items.length === 1) {
    out.set(items[0].id, rect);
    return;
  }
  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  let acc = 0;
  let split = 1;
  for (let i = 0; i < items.length - 1; i++) {
    acc += items[i].value;
    split = i + 1;
    if (acc >= total / 2) break;
  }
  const share = items.slice(0, split).reduce((sum, item) => sum + item.value, 0) / total;
  if (rect.w >= rect.h) {
    const w = rect.w * share;
    layout(items.slice(0, split), { x: rect.x, y: rect.y, w, h: rect.h }, out);
    layout(items.slice(split), { x: rect.x + w, y: rect.y, w: rect.w - w, h: rect.h }, out);
  } else {
    const h = rect.h * share;
    layout(items.slice(0, split), { x: rect.x, y: rect.y, w: rect.w, h }, out);
    layout(items.slice(split), { x: rect.x, y: rect.y + h, w: rect.w, h: rect.h - h }, out);
  }
}

const BranchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {[
      "M7 19H13C15.8284 19 17.2426 19 18.1213 18.1213C19 17.2426 19 15.8284 19 13V10M19 10C19.7002 10 21.0085 11.9943 21.5 12.5M19 10C18.2998 10 16.9915 11.9943 16.5 12.5",
      "M5 7L5 17",
      "M7 5a2 2 0 1 1-4 0a2 2 0 1 1 4 0",
      "M21 5a2 2 0 1 1-4 0a2 2 0 1 1 4 0",
      "M7 19a2 2 0 1 1-4 0a2 2 0 1 1 4 0",
    ].map((d) => (
      <path key={d} d={d} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    ))}
  </svg>
);

const FolderIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M8 7H16.75C18.8567 7 19.91 7 20.6667 7.50559C20.9943 7.72447 21.2755 8.00572 21.4944 8.33329C22 9.08996 22 10.1433 22 12.25C22 15.7612 22 17.5167 21.1573 18.7779C20.7926 19.3238 20.3238 19.7926 19.7779 20.1573C18.5167 21 16.7612 21 13.25 21H12C7.28595 21 4.92893 21 3.46447 19.5355C2 18.0711 2 15.714 2 11V7.94427C2 6.12802 2 5.2199 2.38032 4.53848C2.65142 4.05275 3.05275 3.65142 3.53848 3.38032C4.2199 3 5.12802 3 6.94427 3C8.10789 3 8.6897 3 9.19897 3.19054C10.3617 3.62509 10.8417 4.68134 11.3664 5.73074L12 7"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

/** An agent's pixel mark; busy marks twinkle. */
const Mark = ({ id, busy }: { id: string; busy?: boolean }) => (
  <span className="ui-rpmc__mark" data-busy={flag(busy)} aria-hidden="true">
    {pattern(id).map((on, i) => (
      <i key={i} data-on={flag(on)} style={{ animationDelay: `${DELAYS[i]}ms` }} />
    ))}
  </span>
);

export function RepoMap({ files, agents, title = "Repository", branch, depth = 2, className }: RepoMapProps) {
  const titleId = useId();

  const list: File[] = [];
  const known = new Set<string>();
  for (const file of Array.isArray(files) ? files : []) {
    if (!file || typeof file.path !== "string") continue;
    const path = segments(file.path).join("/") || file.path.trim();
    if (!path || known.has(path)) continue;
    known.add(path);
    list.push({
      ...file,
      path,
      lines: count(file.lines),
      edits: Array.isArray(file.edits) ? file.edits.filter((edit) => edit && typeof edit.agent === "string") : [],
    });
  }

  const crew = (Array.isArray(agents) ? agents : [])
    .filter((agent, i, all) => agent && typeof agent.id === "string" && agent.id && all.findIndex((a) => a?.id === agent.id) === i)
    // Same normalisation as file paths, so "/src/app.ts" finds the tile stored as "src/app.ts".
    .map((agent) => (typeof agent.file === "string" ? { ...agent, file: segments(agent.file).join("/") || agent.file.trim() } : agent));
  const colors = new Map(crew.map((agent, i) => [agent.id, agent.color ?? (crew.length === 1 ? SOLO : PALETTE[i % PALETTE.length])]));
  const nameOf = (id: string) => {
    const agent = crew.find((a) => a.id === id);
    return (agent && typeof agent.name === "string" && agent.name.trim()) || "Agent";
  };
  const actionOf = (agent: RepoAgent) => agent.action ?? "edit";

  const levels = Math.max(1, Math.round(Number.isFinite(depth) ? depth : 2));
  const folderOf = (path: string) => segments(path).slice(0, -1).slice(0, levels).join("/") || "/";
  const folders: { id: string; files: File[] }[] = [];
  for (const file of list) {
    const id = folderOf(file.path);
    const folder = folders.find((f) => f.id === id);
    if (folder) folder.files.push(file);
    else folders.push({ id, files: [file] });
  }

  const areaRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const observer = new ResizeObserver(() => setSize({ w: area.clientWidth, h: area.clientHeight }));
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  const weight = (file: File) => Math.max(1, file.lines);
  const folderRects = new Map<string, Rect>();
  const tileRects = new Map<string, Rect>();
  const named = new Map<string, boolean>();
  if (size.w && size.h) {
    layout(
      folders.map((folder) => ({ id: folder.id, value: folder.files.reduce((sum, file) => sum + weight(file), 0) })),
      { x: 2, y: 2, w: size.w - 4, h: size.h - 4 },
      folderRects,
    );
    for (const folder of folders) {
      const rect = folderRects.get(folder.id);
      if (!rect) continue;
      const showName = rect.w >= 72 && rect.h >= 56 && folders.length > 1;
      named.set(folder.id, showName);
      const pad = folders.length > 1 ? 3 : 0;
      const top = showName ? 22 : pad;
      layout(
        folder.files.map((file) => ({ id: file.path, value: weight(file) })),
        { x: rect.x + pad, y: rect.y + top, w: Math.max(0, rect.w - pad * 2), h: Math.max(0, rect.h - top - pad) },
        tileRects,
      );
    }
  }

  const at = (path: string) => crew.filter((agent) => agent.file === path);
  const editing = (path: string) => at(path).filter((agent) => actionOf(agent) === "edit");
  const changed = list.filter((file) => file.edits.length > 0 || editing(file.path).length > 0);
  const conflicts = list.filter((file) => editing(file.path).length > 1);

  const [focusAgent, setFocusAgent] = useState<string | null>(null);
  if (focusAgent && !crew.some((agent) => agent.id === focusAgent)) setFocusAgent(null);
  const touched = (file: File, id: string) => file.edits.some((edit) => edit.agent === id) || at(file.path).some((agent) => agent.id === id);

  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  if (focused && !known.has(focused)) setFocused(null);
  const shown = hovered ?? focused;
  const card = shown ? list.find((file) => file.path === shown) : undefined;

  const tipRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tip = tipRef.current;
    const rect = shown ? tileRects.get(shown) : undefined;
    if (!tip || !rect) return;
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const left = Math.max(4, Math.min(rect.x + rect.w / 2 - w / 2, size.w - w - 4));
    const above = rect.y - h - 8;
    const below = rect.y + rect.h + 8;
    const top = above >= -40 ? above : below + h <= size.h + 40 ? below : Math.max(4, rect.y + 8);
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  });

  const order = folders.flatMap((folder) => folder.files.map((file) => file.path));
  const [active, setActive] = useState<string | null>(null);
  const tabStop = active && order.includes(active) ? active : order[0];
  const tiles = useRef(new Map<string, HTMLDivElement>());
  const onTileKey = (e: KeyboardEvent<HTMLDivElement>, path: string) => {
    const index = order.indexOf(path);
    const go = (i: number) => {
      const next = order[(i + order.length) % order.length];
      setActive(next);
      tiles.current.get(next)?.focus();
    };
    if (e.key === "ArrowRight" || e.key === "ArrowDown") go(index + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(index - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(order.length - 1);
    else if (e.key === "Escape" && (focused || focusAgent)) {
      if (focused) setFocused(null);
      else setFocusAgent(null);
    } else return;
    e.preventDefault();
  };

  const [announce, setAnnounce] = useState("");
  const seen = useRef(new Map<string, string>());
  // Where every agent is, as one string, so the effect runs exactly when one of them moves.
  const moves = JSON.stringify(crew.map((agent) => [agent.id, nameOf(agent.id), agent.file ?? "", actionOf(agent)]));
  useEffect(() => {
    for (const [id, name, file, action] of JSON.parse(moves) as string[][]) {
      const key = `${file}:${action}`;
      if (seen.current.get(id) === key) continue;
      const first = !seen.current.has(id);
      seen.current.set(id, key);
      if (!first && file) setAnnounce(`${name} is ${action === "edit" ? "editing" : "reading"} ${file}`);
    }
  }, [moves]);

  const slot = new Map<string, number>();
  for (const file of list) at(file.path).forEach((agent, i) => slot.set(agent.id, i));

  return (
    <section className={["ui-rpmc", className].filter(Boolean).join(" ")} data-focus={flag(focusAgent)} aria-labelledby={titleId}>
      <header className="ui-rpmc__bar">
        <span className="ui-rpmc__icon" aria-hidden="true">
          <FolderIcon />
        </span>
        <span className="ui-rpmc__title" id={titleId} dir="auto" title={title}>
          {title || "Repository"}
        </span>
        {branch ? (
          <span className="ui-rpmc__branch" title={branch}>
            <BranchIcon />
            <span dir="auto">{branch}</span>
          </span>
        ) : null}
        <span className="ui-rpmc__sum">
          {conflicts.length > 0 && (
            <span className="ui-rpmc__sum-warn">{conflicts.length === 1 ? "1 conflict" : `${conflicts.length} conflicts`}</span>
          )}
          <span>
            <b>{short(changed.length)}</b> of {short(list.length)} {list.length === 1 ? "file" : "files"} changed
          </span>
        </span>
        {crew.length > 0 && (
          <span className="ui-rpmc__agents" role="group" aria-label="Agents">
            {crew.map((agent) => {
              const n = list.filter((file) => touched(file, agent.id)).length;
              return (
                <button
                  key={agent.id}
                  type="button"
                  className="ui-rpmc__agent"
                  aria-pressed={focusAgent === agent.id}
                  data-dim={flag(focusAgent && focusAgent !== agent.id)}
                  title={[nameOf(agent.id), agent.task].filter(Boolean).join(" – ")}
                  style={{ "--ui-rpmc-c": colors.get(agent.id) } as Vars}
                  onClick={() => setFocusAgent((current) => (current === agent.id ? null : agent.id))}
                >
                  <Mark id={agent.id} busy={!!agent.file && actionOf(agent) === "edit"} />
                  <span className="ui-rpmc__agent-name" dir="auto">
                    {nameOf(agent.id)}
                  </span>
                  <span className="ui-rpmc__agent-n">{short(n)}</span>
                </button>
              );
            })}
          </span>
        )}
      </header>
      <div ref={areaRef} className="ui-rpmc__area" role="group" aria-labelledby={titleId} onMouseLeave={() => setHovered(null)}>
        {list.length === 0 ? <p className="ui-rpmc__empty">No files yet</p> : null}
        {folders.map((folder) => {
          const rect = folderRects.get(folder.id);
          if (!rect || folders.length < 2) return null;
          return (
            <div
              key={folder.id}
              className="ui-rpmc__folder"
              data-dim={flag(focusAgent && !folder.files.some((file) => touched(file, focusAgent)))}
              style={{ "--x": `${rect.x}px`, "--y": `${rect.y}px`, "--w": `${rect.w}px`, "--h": `${rect.h}px` } as Vars}
              aria-hidden="true"
            >
              {named.get(folder.id) && (
                <span className="ui-rpmc__folder-name" dir="auto" title={folder.id}>
                  {folder.id}
                </span>
              )}
            </div>
          );
        })}
        {list.map((file) => {
          const rect = tileRects.get(file.path);
          if (!rect) return null;
          const here = at(file.path);
          const writers = editing(file.path);
          const readers = here.filter((agent) => agent.action === "read");
          const conflict = writers.length > 1;
          const last = file.edits[file.edits.length - 1];
          const owner = writers[0]?.id ?? last?.agent;
          const color = owner ? colors.get(owner) : undefined;
          const added = file.edits.reduce((sum, edit) => sum + count(edit.added), 0);
          const removed = file.edits.reduce((sum, edit) => sum + count(edit.removed), 0);
          const showName = rect.w >= 56 && rect.h >= (here.length ? 50 : 28);
          const showLines = showName && rect.h >= (here.length ? 66 : 44);
          const state = conflict ? "conflict" : writers.length ? "editing" : file.edits.length ? "changed" : "idle";
          const who = [...new Set([...file.edits.map((edit) => edit.agent), ...here.map((agent) => agent.id)])].map(nameOf);
          return (
            <div
              key={file.path}
              ref={(el) => {
                if (el) tiles.current.set(file.path, el);
                else tiles.current.delete(file.path);
              }}
              role="img"
              tabIndex={file.path === tabStop ? 0 : -1}
              className="ui-rpmc__tile"
              data-state={state}
              data-read={flag(readers.length && !writers.length)}
              data-dim={flag(focusAgent && !touched(file, focusAgent))}
              aria-label={`${file.path}, ${file.lines} lines${conflict ? ", conflict" : ""}${
                writers.length ? `, ${writers.map((a) => nameOf(a.id)).join(" and ")} editing` : ""
              }${readers.length ? `, ${readers.map((a) => nameOf(a.id)).join(" and ")} reading` : ""}${
                file.edits.length ? `, changed by ${who.join(", ")}, +${added} −${removed}` : ""
              }`}
              style={
                {
                  "--x": `${rect.x}px`,
                  "--y": `${rect.y}px`,
                  "--w": `${rect.w}px`,
                  "--h": `${rect.h}px`,
                  "--ui-rpmc-c": color ?? (readers[0] ? colors.get(readers[0].id) : undefined),
                } as Vars
              }
              onMouseEnter={() => setHovered(file.path)}
              onFocus={(e) => {
                setActive(file.path);
                if (e.currentTarget.matches(":focus-visible")) setFocused(file.path);
              }}
              onBlur={() => setFocused(null)}
              onKeyDown={(e) => onTileKey(e, file.path)}
            >
              {color && state !== "idle" ? <span key={owner} className="ui-rpmc__fill" aria-hidden="true" /> : null}
              {state === "editing" ? <span className="ui-rpmc__sheen" aria-hidden="true" /> : null}
              <span className="ui-rpmc__label" aria-hidden="true">
                <span className="ui-rpmc__name" data-show={flag(showName)} dir="auto">
                  {baseName(file.path)}
                </span>
                <span className="ui-rpmc__lines" data-show={flag(showLines)}>
                  {conflict ? (
                    "Conflict"
                  ) : file.edits.length ? (
                    <>
                      <span className="ui-rpmc__add">+{short(added)}</span> <span className="ui-rpmc__del">−{short(removed)}</span>
                    </>
                  ) : (
                    `${short(file.lines)} lines`
                  )}
                </span>
              </span>
            </div>
          );
        })}
        {crew.map((agent) => {
          const rect = agent.file ? tileRects.get(agent.file) : undefined;
          if (!rect || !agent.file) return null;
          const index = slot.get(agent.id) ?? 0;
          const roomy = rect.w >= 30 && rect.h >= 28;
          const together = at(agent.file).length;
          const free = Math.max(0, rect.w - 12 - 22);
          const step = together > 1 ? Math.max(6, Math.min(22, free / (together - 1))) : 0;
          const rawX = roomy ? rect.x + 6 + index * step : rect.x + rect.w / 2 - 11 + index * step;
          const x = Math.max(2, Math.min(rawX, size.w - 24));
          const y = Math.max(2, Math.min(roomy ? rect.y + rect.h - 28 : rect.y + rect.h / 2 - 11, size.h - 24));
          return (
            <span
              key={agent.id}
              className="ui-rpmc__pin"
              data-action={actionOf(agent)}
              data-dim={flag(focusAgent && focusAgent !== agent.id)}
              style={{ "--ui-rpmc-c": colors.get(agent.id), transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)` } as Vars}
              title={`${nameOf(agent.id)} – ${actionOf(agent) === "edit" ? "editing" : "reading"} ${agent.file}`}
              aria-hidden="true"
            >
              <Mark id={agent.id} busy={actionOf(agent) === "edit"} />
            </span>
          );
        })}
        {card && (
          <div key={card.path} ref={tipRef} className="ui-rpmc__tip" role="tooltip">
            <span className="ui-rpmc__tip-path" dir="auto">
              {segments(card.path).length > 1 && <span className="ui-rpmc__tip-dir">{segments(card.path).slice(0, -1).join("/")}/</span>}
              <b>{baseName(card.path)}</b>
            </span>
            <span className="ui-rpmc__tip-meta">{short(card.lines)} lines</span>
            {at(card.path).map((agent) => (
              <span key={`now-${agent.id}`} className="ui-rpmc__tip-row" style={{ "--ui-rpmc-c": colors.get(agent.id) } as Vars}>
                <Mark id={agent.id} busy={actionOf(agent) === "edit"} />
                <bdi className="ui-rpmc__tip-who">{nameOf(agent.id)}</bdi>
                <span className="ui-rpmc__tip-what">
                  {editing(card.path).length > 1 && actionOf(agent) === "edit" ? "Conflict" : actionOf(agent) === "edit" ? "Editing" : "Reading"}
                </span>
              </span>
            ))}
            {[...new Set(card.edits.map((edit) => edit.agent))].map((id) => {
              const mine = card.edits.filter((edit) => edit.agent === id);
              return (
                <span key={`ed-${id}`} className="ui-rpmc__tip-row" style={{ "--ui-rpmc-c": colors.get(id) ?? "var(--ui-rpmc-muted)" } as Vars}>
                  <Mark id={id} />
                  <bdi className="ui-rpmc__tip-who">{nameOf(id)}</bdi>
                  <span className="ui-rpmc__tip-what">
                    <span className="ui-rpmc__add">+{short(mine.reduce((sum, edit) => sum + count(edit.added), 0))}</span>{" "}
                    <span className="ui-rpmc__del">−{short(mine.reduce((sum, edit) => sum + count(edit.removed), 0))}</span>
                  </span>
                </span>
              );
            })}
            {editing(card.path).length > 1 && <span className="ui-rpmc__tip-warn">Two agents are editing this file at once</span>}
          </div>
        )}
      </div>
      <div className="ui-rpmc__sr" aria-live="polite">
        {announce}
      </div>
    </section>
  );
}

export default RepoMap;
