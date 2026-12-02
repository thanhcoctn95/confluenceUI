/* Adapted from Affect UI (components/review-center-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useState, type ReactNode } from "react";
import "./index.css";

// Icons are Hugeicons Free (MIT, © Hugeicons, hugeicons.com).

/*
 * Review Center – a queue sorted by risk, one item at a time with the shaky spans marked, and Approve,
 * Edit, Reject and Skip on single keys.
 */

export type ReviewFlag = { text: string; note?: string; source?: string };
export type ReviewText = string | (string | ReviewFlag)[];
export type ReviewFile = { path: string; added?: number; removed?: number; diff?: string; start?: number };
export type ReviewStep = { title: string; tool?: string; icon?: ReactNode; detail?: string; flag?: boolean };
export type ReviewItem = {
  id: string;
  title: string;
  agent: string;
  model?: string;
  icon?: ReactNode;
  type: string;
  risk: "high" | "medium" | "low";
  confidence?: number;
  createdAt: number;
  reasoning?: string;
  fields?: { label: string; value: ReviewText }[];
  body?: ReviewText;
  bodyLabel?: string;
  format?: "text" | "code";
  files?: ReviewFile[];
  steps?: ReviewStep[];
};
export type ReviewResult = { decision: "approved" | "rejected" | "skipped"; reason?: string; text?: string };

export type ReviewCenterProps = {
  items?: ReviewItem[];
  reviewed?: number;
  total?: number;
  sla?: number;
  now?: number;
  lowConfidence?: number;
  reasons?: string[];
  order?: "risk" | "oldest" | "given";
  filter?: "all" | "high" | "unsure";
  defaultFilter?: "all" | "high" | "unsure";
  onFilterChange?: (filter: "all" | "high" | "unsure") => void;
  onDecide?: (item: ReviewItem, result: ReviewResult) => void;
  onUndo?: (item: ReviewItem, result: ReviewResult) => void;
  onSkip?: (item: ReviewItem) => void;
  title?: string;
  className?: string;
};

const RISK_ORDER = { high: 0, medium: 1, low: 2 };
/** A stable clock so the sample queue reads "28m", "18m" … instead of drifting. */
const BASE_CLOCK = Date.UTC(2026, 10, 14, 12);

const DEFAULT_ITEMS: ReviewItem[] = [
  {
    id: "webhook", title: "Merge #511 – retries for webhook delivery", agent: "Coder", model: "GPT-6 Sol", type: "Code change", risk: "high", confidence: 0.62,
    createdAt: BASE_CLOCK - 28 * 60000,
    reasoning: "Deliveries time out under load – I added retries with backoff. Tests pass.",
    files: [{ path: "src/webhooks/deliver.ts", added: 3, removed: 2, diff: "38   const endpoint = await getEndpoint(event.accountId)\n− 39   if (!endpoint) return\n+ 39   // endpoint is nullable; retries need a guard\n+ 40   if (!endpoint) throw new RetryableError('no endpoint')", start: 38 }],
  },
  { id: "contract", title: "Redline §7.2 Limitation of liability", agent: "Legal agent", type: "Contract clause", risk: "medium", confidence: 0.81, createdAt: BASE_CLOCK - 18 * 60000, reasoning: "Caps liability at 12 months of fees." },
  { id: "names", title: "Split customers.name into first and last name", agent: "Coder", type: "Migration", risk: "high", confidence: 0.7, createdAt: BASE_CLOCK - 14 * 60000, reasoning: "Names are used in 14 places; a view keeps the old field." },
  { id: "keys", title: "Rotate the Stripe API keys", agent: "Ops agent", type: "Plan", risk: "medium", confidence: 0.88, createdAt: BASE_CLOCK - 11 * 60000 },
  { id: "refund", title: "Refund order #4821 for Maya Chen", agent: "Support agent", type: "Refund", risk: "medium", confidence: 0.62, createdAt: BASE_CLOCK - 9 * 60000, reasoning: "Her blender arrived cracked; damaged items are covered within 30 days." },
  { id: "tickets", title: "Tag 14 tickets as Billing", agent: "Triage agent", type: "Triage", risk: "low", confidence: 0.94, createdAt: BASE_CLOCK - 6 * 60000 },
  { id: "bump", title: "Bump @stripe/stripe-js to 4.2.1", agent: "Coder", type: "Code change", risk: "low", confidence: 0.91, createdAt: BASE_CLOCK - 4 * 60000 },
  { id: "post", title: "Post release notes to #announcements", agent: "Writer", type: "Slack message", risk: "low", confidence: 0.89, createdAt: BASE_CLOCK - 2 * 60000 },
];

const waitText = (ms: number) => (ms < 60000 ? `${Math.max(1, Math.round(ms / 1000))}s` : `${Math.round(ms / 60000)}m`);

export function ReviewCenter({
  items = DEFAULT_ITEMS,
  reviewed = 24,
  total,
  sla = 1800000,
  now,
  lowConfidence = 0.7,
  reasons = ["Wrong info", "Tone", "Not allowed", "Other"],
  order = "risk",
  filter,
  defaultFilter = "all",
  onFilterChange,
  onDecide,
  onUndo,
  onSkip,
  title = "Review center",
  className,
}: ReviewCenterProps) {
  const [ownFilter, setOwnFilter] = useState(defaultFilter);
  const [decided, setDecided] = useState<Record<string, ReviewResult>>({});
  const [index, setIndex] = useState(0);
  const [rejecting, setRejecting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [flagNote, setFlagNote] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const activeFilter = filter ?? ownFilter;
  const clock = now ?? BASE_CLOCK;

  const waiting = items.filter((item) => !decided[item.id]);
  const sorted = [...waiting].sort((a, b) => {
    if (order === "given") return 0;
    if (order === "oldest") return a.createdAt - b.createdAt;
    return RISK_ORDER[a.risk] - RISK_ORDER[b.risk] || a.createdAt - b.createdAt;
  });
  const visible = sorted.filter((item) => activeFilter === "all" || (activeFilter === "high" ? item.risk === "high" : (item.confidence ?? 1) < lowConfidence));
  const current = Math.min(index, Math.max(visible.length - 1, 0));
  const item = visible[current];

  const changeFilter = (next: "all" | "high" | "unsure") => {
    if (filter === undefined) setOwnFilter(next);
    onFilterChange?.(next);
    setIndex(0);
  };
  const decide = (result: ReviewResult) => {
    if (!item) return;
    setDecided((all) => ({ ...all, [item.id]: result }));
    onDecide?.(item, result);
    setNotice(`${result.decision} ${item.title}`);
    setRejecting(false);
    setEditing(false);
    const next = visible.filter((x) => x.id !== item.id);
    if (next.length) setIndex(Math.min(current, next.length - 1));
  };
  const skip = () => {
    if (!item) return;
    onSkip?.(item);
    setNotice(`Skipped ${item.title}`);
    setIndex((current + 1) % Math.max(visible.length, 1));
  };
  const undo = () => {
    const ids = Object.keys(decided);
    const last = ids[ids.length - 1];
    if (!last) return;
    const original = items.find((i) => i.id === last);
    if (!original) return;
    const result = decided[last];
    setDecided((all) => { const next = { ...all }; delete next[last]; return next; });
    onUndo?.(original, result);
    setNotice(`Restored ${original.title}`);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA)$/.test(target.tagName)) {
        if (event.key === "Escape") { setEditing(false); setRejecting(false); }
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") { event.preventDefault(); undo(); return; }
      if (editing && (event.metaKey || event.ctrlKey) && event.key === "Enter") { event.preventDefault(); decide({ decision: "approved", text: draft }); return; }
      switch (event.key.toLowerCase()) {
        case "a": decide({ decision: "approved" }); break;
        case "e": setEditing(true); setDraft(item?.body && typeof item.body === "string" ? item.body : ""); break;
        case "r": setRejecting(!rejecting); break;
        case "s": skip(); break;
        case "j": case "arrowdown": event.preventDefault(); setIndex((i) => Math.min(i + 1, visible.length - 1)); break;
        case "k": case "arrowup": event.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); break;
        case "z": undo(); break;
        case "f": setFlagNote((n) => (n ? null : "Needs a look")); break;
        case "escape": setRejecting(false); setEditing(false); setFlagNote(null); break;
      }
      if (/^[1-4]$/.test(event.key) && rejecting) decide({ decision: "rejected", reason: reasons[Number(event.key) - 1] });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const renderText = (value: ReviewText | undefined) => {
    if (!value) return null;
    const parts = typeof value === "string" ? [value] : value;
    return parts.map((part, i) => typeof part === "string" ? <span key={i}>{part} </span> : (
      <mark key={i} tabIndex={0} aria-describedby="ui-rvcc-note" onFocus={() => setFlagNote(part.note ?? "Unsure")} onBlur={() => setFlagNote(null)} onPointerEnter={() => setFlagNote(part.note ?? "Unsure")} onPointerLeave={() => setFlagNote(null)}>{part.text} </mark>
    ));
  };

  return (
    <section className={["ui-rvcc", className].filter(Boolean).join(" ")} aria-label={title}>
      <header className="ui-rvcc__head">
        <div className="ui-rvcc__heading">
          <span className="ui-rvcc__mark" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 2.5h10v11l-2-1.4-3 1.4-3-1.4-2 1.4z" /></svg></span>
          <h3 className="ui-rvcc__title">{title}</h3>
          <span className="ui-rvcc__progress"><i style={{ width: `${total ? Math.round((reviewed / total) * 100) : 0}%` }} /></span>
          <span className="ui-rvcc__count">{reviewed} of {total ?? reviewed + waiting.length} reviewed</span>
          {waiting.length > 0 && <span className="ui-rvcc__oldest" title={`SLA ${waitText(sla)}`}>oldest {waitText(clock - Math.min(...waiting.map((w) => w.createdAt)))}</span>}
        </div>
      </header>

      <div className="ui-rvcc__body">
        <div className="ui-rvcc__queue">
          <div className="ui-rvcc__filters" role="group" aria-label="Filter">
            {([
              ["all", "All", waiting.length],
              ["high", "High risk", waiting.filter((w) => w.risk === "high").length],
              ["unsure", "Unsure", waiting.filter((w) => (w.confidence ?? 1) < lowConfidence).length],
            ] as const).map(([id, label, count]) => (
              <button key={id} type="button" aria-pressed={activeFilter === id} onClick={() => changeFilter(id)}>{label}<span>{count}</span></button>
            ))}
          </div>
          <div className="ui-rvcc__rows">
            {visible.map((entry, i) => (
              <button key={entry.id} type="button" className="ui-rvcc__queue-row" data-active={i === current || undefined} aria-current={i === current || undefined} aria-label={`${entry.title}. ${entry.type}. ${entry.risk} risk. Confidence ${entry.confidence ?? 1}. Waiting ${waitText(clock - entry.createdAt)}`} onClick={() => setIndex(i)}>
                <i data-risk={entry.risk} aria-hidden="true">{entry.risk === "low" ? "·" : "✦"}</i>
                <span><b>{entry.title}</b><em>{entry.type}</em></span>
                <time>{waitText(clock - entry.createdAt)}</time>
              </button>
            ))}
            {!visible.length && <p className="ui-rvcc__empty">All clear.</p>}
          </div>
        </div>

        <div className="ui-rvcc__detail">
          {item ? (
            <>
              <div className="ui-rvcc__item-head">
                <span className="ui-rvcc__agent-logo" aria-hidden="true">{item.icon ?? item.agent.slice(0, 1)}</span>
                <span><b>{item.agent}</b>{item.risk !== "low" && <i data-risk={item.risk}>{item.risk === "high" ? "High risk" : "Medium risk"}</i>}{item.model && <em>{item.model}</em>}</span>
              </div>
              <h4 className="ui-rvcc__item-title">{item.title}</h4>
              {item.reasoning && <p className="ui-rvcc__reasoning">Why {item.reasoning}</p>}
              {item.fields && (
                <div className="ui-rvcc__fields">
                  {item.fields.map((field) => <div key={field.label}><span>{field.label}</span><p>{renderText(field.value)}</p></div>)}
                </div>
              )}
              {item.files && (
                <div className="ui-rvcc__files">
                  {item.files.map((file) => (
                    <div key={file.path} className="ui-rvcc__file">
                      <p><span>{file.path}</span><i>+{file.added ?? 0}</i><i>−{file.removed ?? 0}</i></p>
                      {file.diff && <pre>{file.diff.split("\n").map((line, i) => <code key={i} data-sign={line.trimStart()[0]}>{line}</code>)}</pre>}
                    </div>
                  ))}
                </div>
              )}
              {item.body && <div className="ui-rvcc__body-text"><p>{item.bodyLabel ?? "Proposed"}</p>{editing ? <textarea value={draft} autoFocus onChange={(e) => setDraft(e.target.value)} aria-label={item.bodyLabel ?? "Edit proposal"} /> : <div>{renderText(item.body)}</div>}</div>}
              {flagNote && <p className="ui-rvcc__flag-note" id="ui-rvcc-note" role="tooltip">{flagNote}</p>}
              {rejecting && (
                <div className="ui-rvcc__reasons" role="group" aria-label="Reason">
                  {reasons.map((reason, i) => <button key={reason} type="button" onClick={() => decide({ decision: "rejected", reason })}><kbd>{i + 1}</kbd>{reason}</button>)}
                </div>
              )}
              <div className="ui-rvcc__actions">
                <button type="button" className="ui-rvcc__primary" aria-keyshortcuts="A" onClick={() => decide({ decision: "approved", text: editing ? draft : undefined })}>Approve <kbd>A</kbd></button>
                <button type="button" aria-keyshortcuts="E" onClick={() => { setEditing(!editing); if (!editing) setDraft(typeof item.body === "string" ? item.body : ""); }}>Edit <kbd>E</kbd></button>
                <button type="button" aria-keyshortcuts="R" onClick={() => setRejecting(!rejecting)}>Reject <kbd>R</kbd></button>
                <button type="button" aria-keyshortcuts="S" onClick={skip}>Skip <kbd>S</kbd></button>
                {Object.keys(decided).length > 0 && <button type="button" className="ui-rvcc__undo" aria-keyshortcuts="Z" onClick={undo}>Undo <kbd>Z</kbd></button>}
              </div>
            </>
          ) : (
            <p className="ui-rvcc__done">Everything reviewed.</p>
          )}
        </div>
      </div>
      <p className="ui-rvcc__sr" role="status" aria-live="polite">{notice}</p>
    </section>
  );
}
