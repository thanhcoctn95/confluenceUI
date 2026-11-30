/* Adapted from Affect UI (components/memory-graph-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import "./index.css";

/*
 * Memory Graph – an agent in the middle with what it remembers on one side and the tools it can reach
 * on the other. A light runs out to a tool it starts using and in from the tool that taught it
 * something; each card opens its own details, and the agent opens Add.
 */

export type MemoryArtifact = { name: string; kind?: string; logo?: ReactNode; href?: string };
export type Memory = {
  id: string;
  text: string;
  source?: string;
  tag?: string;
  artifact?: MemoryArtifact;
  via?: string;
  replaces?: string;
  outdated?: boolean;
  related?: string[];
  learned?: number;
  uses?: number;
  disabled?: boolean;
};
export type MemoryTool = {
  id: string;
  name: string;
  logo?: ReactNode;
  access?: string;
  scope?: string;
  note?: string;
  used?: number;
  calls?: number;
  disabled?: boolean;
};

export type MemoryGraphProps = {
  /** The agent in the middle */
  agent?: { id: string; name: string; subtitle?: string; logo?: ReactNode };
  /** On the left half of the ring */
  memories?: Memory[];
  /** On the right half of the ring */
  tools?: MemoryTool[];
  /** What the agent uses right now */
  using?: string[];
  /** Memories being recalled right now */
  recalling?: string[];
  /** Adds a switch to every card's details */
  onToggle?: (kind: "memory" | "tool", id: string, enabled: boolean) => void;
  /** Adds Forget to a memory's details */
  onForget?: (memory: Memory) => void;
  /** Tools in the Add panel */
  catalog?: MemoryTool[];
  onAddTool?: (tool: MemoryTool) => void;
  onAddFiles?: (files: FileList | null) => void;
  onSelect?: (memory: Memory | null) => void;
  title?: string;
  /** What "42m ago" counts from */
  now?: number;
  formatDate?: (ms: number) => string;
  className?: string;
};

const WAVE = [0, 120, 240, 120, 240, 360, 240, 360, 480];
const SPOTS = [14, 34, 50, 66, 84];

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

/** "42m ago", "3h ago", "2d ago" */
function ago(ms: number | undefined, now: number) {
  if (!Number.isFinite(ms)) return "";
  // A small number is a duration ("42m ago"); a large one is an absolute timestamp.
  const d = Math.max(0, (ms as number) < 1e12 ? (ms as number) : now - (ms as number));
  const m = Math.floor(d / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function MemoryGraph({
  agent = { id: "assistant", name: "Assistant", subtitle: "Personal assistant" },
  memories = [
    { id: "m1", text: "Prefers short answers", source: "You asked for it twice", artifact: { name: "Feedback", kind: "chat" } },
    { id: "m2", text: "Product designer at Lumen", source: "From your profile", artifact: { name: "maya-cv.pdf" } },
    { id: "m3", text: "Redesign ships Dec 4", source: "From the kickoff notes", artifact: { name: "kickoff-notes.docx" } },
    { id: "m4", text: "Q4 design budget €48k", source: "From the budget sheet", artifact: { name: "budget-q4.xlsx" } },
  ],
  tools = [
    { id: "github", name: "GitHub", access: "Read & write", scope: "lumen/web", note: "Opened PR #482", used: 42 * 60000, calls: 18 },
    { id: "linear", name: "Linear", access: "Read", scope: "Redesign", note: "Listed the redesign issues", used: 3 * 3600000, calls: 7 },
    { id: "notion", name: "Notion", access: "Read", scope: "Design wiki", note: "Read the standup notes", used: 86400000, calls: 4 },
    { id: "figma", name: "Figma", access: "Read", scope: "Lumen files", note: "Looked at the latest drafts", used: 5 * 3600000, calls: 11 },
    { id: "vercel", name: "Vercel", access: "Deploy", scope: "Previews", note: "Deployed a preview", used: 2 * 86400000, calls: 3 },
  ],
  using = ["github"],
  recalling = [],
  onToggle,
  onForget,
  catalog,
  onAddTool,
  onAddFiles,
  onSelect,
  title = "What Assistant knows and can reach",
  now = Date.UTC(2026, 10, 14, 12),
  formatDate = (ms) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
  className,
}: MemoryGraphProps) {
  const [detail, setDetail] = useState<{ kind: "memory" | "tool" | "add"; id?: string } | null>(null);
  const [adding, setAdding] = useState<string[]>([]);
  const clock = now;
  const shownMemories = memories.slice(0, 5);
  const shownTools = tools.slice(0, 5);
  const extraMemories = memories.length - shownMemories.length;
  const subtitle = using.length ? `Using ${tools.find((t) => t.id === using[0])?.name ?? using[0]}` : recalling.length ? `Recalling ${recalling.length} ${recalling.length === 1 ? "memory" : "memories"}` : agent.subtitle ?? "Personal assistant";

  const openDetail = (kind: "memory" | "tool", id: string) => {
    setDetail({ kind, id });
    if (kind === "memory") onSelect?.(memories.find((m) => m.id === id) ?? null);
  };
  const closeDetail = () => {
    setDetail(null);
    onSelect?.(null);
  };
  const add = (tool: MemoryTool) => {
    setAdding((all) => [...all, tool.id]);
    onAddTool?.(tool);
  };

  return (
    <section className={["ui-mgc", className].filter(Boolean).join(" ")} aria-label={title}>
      <div className="ui-mgc__bar">
        <h3 className="ui-mgc__title">{title}</h3>
        <p className="ui-mgc__sum"><span>{memories.length} memories</span><span>{tools.length} tools</span></p>
      </div>

      <div className="ui-mgc__stage">
        <svg className="ui-mgc__wires" viewBox="0 0 760 460" preserveAspectRatio="none" aria-hidden="true">
          {shownMemories.map((m, i) => (
            <path key={`m-${m.id}`} className="ui-mgc__wire" data-lit={recalling.includes(m.id) || undefined} d={`M 268 ${SPOTS[i] * 4.6} H 350 V 230 H 380`} />
          ))}
          {shownTools.map((t, i) => (
            <path key={`t-${t.id}`} className="ui-mgc__wire" data-lit={using.includes(t.id) || adding.includes(t.id) || undefined} d={`M 380 230 H 410 V ${SPOTS[i] * 4.6} H 492`} />
          ))}
        </svg>

        <div className="ui-mgc__side ui-mgc__side--memories" role="group" aria-label="Memories">
          {shownMemories.map((memory, i) => (
            <button
              key={memory.id}
              type="button"
              className="ui-mgc__card"
              data-index={i}
              data-off={memory.disabled || undefined}
              data-lit={recalling.includes(memory.id) || undefined}
              data-outdated={memory.outdated || undefined}
              style={{ top: `${SPOTS[i]}%`, animationDelay: `${i * 70}ms` } as CSSProperties}
              aria-label={`Memory: ${memory.text}. ${memory.source ?? ""}${memory.outdated ? ". Outdated" : ""}${memory.disabled ? ". Switched off" : ""}`}
              onClick={() => openDetail("memory", memory.id)}
            >
              <b>{memory.text}</b>
              {memory.source && <span>{memory.source}</span>}
              {memory.artifact && <span className="ui-mgc__artifact">{memory.artifact.logo ?? <i>{memory.artifact.name.slice(0, 1)}</i>}{memory.artifact.name}</span>}
            </button>
          ))}
          {extraMemories > 0 && <button type="button" className="ui-mgc__card ui-mgc__more" style={{ top: `${SPOTS[SPOTS.length - 1]}%` }}>+{extraMemories} more</button>}
        </div>

        <div className="ui-mgc__center">
          <button type="button" className="ui-mgc__agent" aria-haspopup="dialog" aria-label={`${agent.name}. ${subtitle}. Open Add`} onClick={() => setDetail({ kind: "add" })}>
            <span className="ui-mgc__mark" aria-hidden="true" data-working={using.length > 0 || undefined}>
              {agent.logo ?? pattern(agent.id).map((on, i) => <i key={i} data-on={on ? "" : undefined} style={{ "--ui-mgc-delay": `${WAVE[i]}ms` } as CSSProperties} />)}
            </span>
            <span className="ui-mgc__agent-text"><b>{agent.name}</b><span>{subtitle}</span></span>
          </button>
          <div className="ui-mgc__logos" aria-hidden="true">
            {shownTools.map((tool) => (
              <span key={tool.id} className="ui-mgc__logo" data-on={using.includes(tool.id) || undefined}>{tool.logo ?? tool.name.slice(0, 1)}</span>
            ))}
          </div>
        </div>

        <div className="ui-mgc__side ui-mgc__side--tools" role="group" aria-label="Tools">
          {shownTools.map((tool, i) => (
            <button
              key={tool.id}
              type="button"
              className="ui-mgc__card ui-mgc__tool"
              data-index={i}
              data-off={tool.disabled || undefined}
              data-lit={using.includes(tool.id) || adding.includes(tool.id) || undefined}
              style={{ top: `${SPOTS[i]}%`, animationDelay: `${i * 70}ms` } as CSSProperties}
              aria-label={`Tool: ${tool.name}. ${tool.access ?? ""} ${tool.scope ?? ""}. Last used ${ago(tool.used, clock)}${tool.disabled ? ". Switched off" : ""}`}
              onClick={() => openDetail("tool", tool.id)}
            >
              <b>{tool.logo && <span className="ui-mgc__tool-logo">{tool.logo}</span>}{tool.name}<span className="ui-mgc__time">{ago(tool.used, clock)}</span></b>
              <span>{tool.access}{tool.access && tool.scope ? " · " : ""}{tool.scope}</span>
              {tool.note && <span className="ui-mgc__note">{tool.note}</span>}
            </button>
          ))}
        </div>

        {detail && (
          <div className="ui-mgc__details" role="dialog" aria-label={detail.kind === "add" ? "Add" : detail.id ?? ""} onKeyDown={(e) => e.key === "Escape" && closeDetail()}>
            {detail.kind === "memory" && (() => {
              const memory = memories.find((m) => m.id === detail.id);
              if (!memory) return null;
              return (
                <>
                  <p className="ui-mgc__detail-title">{memory.text}</p>
                  <p className="ui-mgc__detail-meta">{memory.source}{memory.learned ? ` · ${formatDate(memory.learned)}` : ""}{memory.uses ? ` · used ${memory.uses}×` : ""}</p>
                  {memory.artifact?.href && <a className="ui-mgc__link" href={memory.artifact.href}>Open {memory.artifact.name}</a>}
                  {memory.replaces && <p className="ui-mgc__detail-note">Replaced by a newer memory · marked outdated</p>}
                  {onToggle && <button type="button" className="ui-mgc__switch" role="switch" aria-checked={!memory.disabled} onClick={() => onToggle("memory", memory.id, !!memory.disabled)}>Enabled <i /></button>}
                  {onForget && <button type="button" className="ui-mgc__link ui-mgc__danger" onClick={() => { onForget(memory); closeDetail(); }}>Forget</button>}
                </>
              );
            })()}
            {detail.kind === "tool" && (() => {
              const tool = tools.find((t) => t.id === detail.id);
              if (!tool) return null;
              return (
                <>
                  <p className="ui-mgc__detail-title">{tool.name}</p>
                  <p className="ui-mgc__detail-meta">{tool.access}{tool.scope ? ` · ${tool.scope}` : ""}{tool.calls ? ` · ${tool.calls} calls` : ""}</p>
                  {tool.note && <p className="ui-mgc__detail-note">{tool.note}</p>}
                  {onToggle && <button type="button" className="ui-mgc__switch" role="switch" aria-checked={!tool.disabled} onClick={() => onToggle("tool", tool.id, !!tool.disabled)}>Enabled <i /></button>}
                </>
              );
            })()}
            {detail.kind === "add" && (
              <>
                <p className="ui-mgc__detail-title">Add</p>
                <label className="ui-mgc__drop">
                  <input type="file" multiple onChange={(e) => onAddFiles?.(e.target.files)} />
                  Drop files here or click to add
                </label>
                {(catalog ?? tools).slice(0, 4).map((tool) => (
                  <button key={tool.id} type="button" className="ui-mgc__catalog" onClick={() => add(tool)}>{tool.name}<span>+</span></button>
                ))}
              </>
            )}
            <button type="button" className="ui-mgc__close" aria-label="Close details" onClick={closeDetail}>×</button>
          </div>
        )}
      </div>
      <p className="ui-mgc__sr" role="status" aria-live="polite">{adding.length ? `Connected ${adding.length} tools` : using.length ? `Using ${using.join(", ")}` : recalling.length ? `Recalling ${recalling.length} memories` : ""}</p>
    </section>
  );
}
