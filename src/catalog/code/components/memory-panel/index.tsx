/* Adapted from Affect UI (components/memory-panel-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import "./index.css";

/*
 * Memory Panel – what an assistant remembers, grouped and editable: a master switch, category chips,
 * inline editing, pause, forget with Undo on the tray, and a new-memory editor that unfolds in place.
 */

export type PanelMemory = {
  id: string;
  text: string;
  category: string;
  source?: string;
  date?: string;
  paused?: boolean;
};

export type MemoryPanelProps = {
  memories?: PanelMemory[];
  /** With it the panel shows exactly the memories you pass */
  onChange?: (memories: PanelMemory[]) => void;
  onAdd?: (memory: PanelMemory) => void;
  onEdit?: (id: string, text: string) => void;
  onPause?: (id: string, paused: boolean) => void;
  onForget?: (id: string) => void;
  /** Restored at its old place */
  onRestore?: (memory: PanelMemory) => void;
  enabled?: boolean;
  defaultEnabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
  categories?: string[];
  title?: string;
  /** Height of the list in px before it scrolls */
  maxHeight?: number;
  /** How long Undo stays on the tray, in ms */
  undoFor?: number;
  addedSource?: string;
  /** A button on the tray – Undo takes its place after forgetting */
  action?: { label: string; onClick: () => void };
  className?: string;
};

const DEFAULT_MEMORIES: PanelMemory[] = [
  { id: "ts", text: "Prefers TypeScript examples over plain JavaScript", category: "Preferences", source: "From chat", date: "Oct 12" },
  { id: "short", text: "Likes short answers first, details only when asked", category: "Preferences", source: "You added", date: "Oct 2", paused: true },
  { id: "design", text: "Designs with Inter and a 4px spacing grid", category: "Preferences", source: "From Figma", date: "Oct 7" },
  { id: "role", text: "Product designer and front-end developer at a small studio", category: "Work", source: "From chat", date: "Sep 28" },
  { id: "stack", text: "Ships with React, Vite and Tailwind; deploys on Vercel", category: "Work", source: "From chat", date: "Oct 3" },
  { id: "friday", text: "Sends release notes to clients every Friday", category: "Work", source: "From chat", date: "Oct 9" },
  { id: "fintech", text: "Redesigning the onboarding flow for a fintech client, due Oct 24", category: "Projects", source: "From chat", date: "Oct 11" },
  { id: "tokens", text: "Keeps a shared design tokens file in the repo", category: "Projects", source: "From chat", date: "Oct 5" },
];

export function MemoryPanel({
  memories = DEFAULT_MEMORIES,
  onChange,
  onAdd,
  onEdit,
  onPause,
  onForget,
  onRestore,
  enabled,
  defaultEnabled = true,
  onEnabledChange,
  categories,
  title = "Memory",
  maxHeight = 360,
  undoFor = 5000,
  addedSource = "You added",
  action,
  className,
}: MemoryPanelProps) {
  const [own, setOwn] = useState<PanelMemory[]>(() => memories.map((m) => ({ ...m })));
  const [ownEnabled, setOwnEnabled] = useState(defaultEnabled);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [forgotten, setForgotten] = useState<{ memory: PanelMemory; index: number } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const list = onChange ? memories : own;
  const isEnabled = enabled ?? ownEnabled;
  const groups = categories ?? Array.from(new Set(list.map((m) => m.category)));
  const counts = (name: string) => (name === "All" ? list.length : list.filter((m) => m.category === name).length);
  const visible = list.filter(
    (m) => (category === "All" || m.category === category) && (!query || m.text.toLowerCase().includes(query.toLowerCase())),
  );
  const paused = list.filter((m) => m.paused).length;

  const commit = (next: PanelMemory[]) => {
    if (!onChange) setOwn(next);
    onChange?.(next);
  };
  const toggleEnabled = () => {
    if (enabled === undefined) setOwnEnabled(!isEnabled);
    onEnabledChange?.(!isEnabled);
  };

  useEffect(() => {
    if (!forgotten) return;
    const id = window.setTimeout(() => setForgotten(null), undoFor);
    return () => window.clearTimeout(id);
  }, [forgotten, undoFor]);

  const forget = (memory: PanelMemory) => {
    const index = list.findIndex((m) => m.id === memory.id);
    commit(list.filter((m) => m.id !== memory.id));
    setForgotten({ memory, index });
    onForget?.(memory.id);
  };
  const restore = () => {
    if (!forgotten) return;
    const next = [...list];
    next.splice(Math.min(forgotten.index, next.length), 0, forgotten.memory);
    commit(next);
    onRestore?.(forgotten.memory);
    setForgotten(null);
  };
  const saveEdit = () => {
    if (!editing) return;
    const text = draft.trim();
    if (text) {
      commit(list.map((m) => (m.id === editing ? { ...m, text } : m)));
      onEdit?.(editing, text);
    }
    setEditing(null);
  };
  const saveNew = () => {
    const text = draft.trim();
    if (!text) return;
    const memory: PanelMemory = {
      id: `m-${Date.now()}`,
      text,
      category: category === "All" ? groups[0] : category,
      source: addedSource,
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    };
    commit([...list, memory]);
    onAdd?.(memory);
    setAdding(false);
    setDraft("");
  };

  const onChipKey = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const names = ["All", ...groups];
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const next = (i + (event.key === "ArrowRight" ? 1 : names.length - 1)) % names.length;
      setCategory(names[next]);
      (event.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
    }
  };
  const onEditorKey = (event: KeyboardEvent<HTMLTextAreaElement>, save: () => void) => {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); save(); }
    else if (event.key === "Escape") { setEditing(null); setAdding(false); }
  };

  return (
    <section className={["ui-mpc", className].filter(Boolean).join(" ")} aria-label={title} data-off={!isEnabled || undefined}>
      <div className="ui-mpc__card">
        <header className="ui-mpc__head">
          <h3 className="ui-mpc__title">{title} <span>{list.length}</span></h3>
          <span className="ui-mpc__enable">Use memory
            <button type="button" className="ui-mpc__switch" role="switch" aria-checked={isEnabled} aria-label="Use memory" onClick={toggleEnabled}><i /></button>
          </span>
        </header>
        {!isEnabled && <p className="ui-mpc__note">The assistant will not use or save memories in new chats. Nothing here is deleted.</p>}

        <div className="ui-mpc__filters">
          <div className="ui-mpc__chips" role="radiogroup" aria-label="Categories">
            {["All", ...groups].map((name, i) => (
              <button key={name} type="button" role="radio" aria-checked={category === name} className="ui-mpc__chip" data-on={category === name || undefined} onClick={() => setCategory(name)} onKeyDown={(e) => onChipKey(e, i)}>
                {name}<span>{counts(name)}</span>
              </button>
            ))}
          </div>
          <button type="button" className="ui-mpc__search-btn" aria-label="Search memories" aria-expanded={searching} onClick={() => { setSearching(!searching); requestAnimationFrame(() => searchRef.current?.focus()); }}>⌕</button>
        </div>
        {searching && (
          <div className="ui-mpc__search">
            <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search memories…" aria-label="Search memories" onKeyDown={(e) => e.key === "Escape" && (setSearching(false), setQuery(""))} />
            {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>×</button>}
          </div>
        )}

        <div className="ui-mpc__list" style={{ maxHeight: `${maxHeight}px` } as CSSProperties}>
          {groups.filter((g) => category === "All" || category === g).map((group) => {
            const rows = visible.filter((m) => m.category === group);
            if (!rows.length) return null;
            return (
              <div className="ui-mpc__group" key={group} role="group" aria-label={group}>
                <p className="ui-mpc__group-title">{group}</p>
                {rows.map((memory) => (
                  <div className="ui-mpc__row" key={memory.id} data-paused={memory.paused || undefined}>
                    {editing === memory.id ? (
                      <div className="ui-mpc__editor">
                        <textarea value={draft} autoFocus rows={2} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => onEditorKey(e, saveEdit)} aria-label={`Edit ${memory.text}`} />
                        <button type="button" className="ui-mpc__save" onClick={saveEdit}>Save</button>
                        <button type="button" className="ui-mpc__cancel" onClick={() => setEditing(null)}>Cancel</button>
                      </div>
                    ) : (
                      <>
                        <div className="ui-mpc__text"><b>{memory.text}</b><span>{memory.source}{memory.source && memory.date ? " · " : ""}{memory.date}</span>{memory.paused && <em>Paused</em>}</div>
                        <div className="ui-mpc__actions">
                          <button type="button" aria-label={`Edit ${memory.text}`} onClick={() => { setEditing(memory.id); setDraft(memory.text); }}>Edit</button>
                          <button type="button" aria-label={`${memory.paused ? "Resume" : "Pause"} ${memory.text}`} onClick={() => {
                            commit(list.map((m) => (m.id === memory.id ? { ...m, paused: !m.paused } : m)));
                            onPause?.(memory.id, !memory.paused);
                          }}>{memory.paused ? "Resume" : "Pause"}</button>
                          <button type="button" aria-label={`Forget ${memory.text}`} onClick={() => forget(memory)}>×</button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
          {!visible.length && <p className="ui-mpc__empty">Nothing here.</p>}
        </div>

        {adding ? (
          <div className="ui-mpc__editor ui-mpc__new">
            <textarea value={draft} autoFocus rows={2} placeholder="What should the assistant remember?" aria-label="New memory" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => onEditorKey(e, saveNew)} />
            <button type="button" className="ui-mpc__save" onClick={saveNew}>Save</button>
            <button type="button" className="ui-mpc__cancel" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        ) : (
          <button type="button" className="ui-mpc__add" onClick={() => { setAdding(true); setDraft(""); }}>+ New memory</button>
        )}

        <footer className="ui-mpc__tray">
          {forgotten ? (
            <>
              <span>Forgot “{forgotten.memory.text}”</span>
              <button type="button" className="ui-mpc__undo" onClick={restore}>Undo</button>
            </>
          ) : (
            <>
              <span>{list.length} memories · {paused} paused</span>
              {action && <button type="button" className="ui-mpc__undo" onClick={action.onClick}>{action.label}</button>}
            </>
          )}
        </footer>
      </div>
    </section>
  );
}
