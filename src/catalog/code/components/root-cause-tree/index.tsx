/* Adapted from Affect UI (components/root-cause-tree-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type ReactNode } from "react";
import "./index.css";

/*
 * Root Cause Tree – how an agent debugs a failure: one hypothesis after another, some ruled out, one
 * confirmed, and the way up to the failure drawn in blue when the cause is found.
 */

export type CauseStatus = "open" | "checking" | "ruled-out" | "confirmed";
export type Cause = {
  id: string;
  title: string;
  icon?: ReactNode;
  files?: string[];
  gate?: "or" | "and";
  status?: CauseStatus;
  verdict?: string;
  evidence?: { kind: string; source?: string; content: string };
  at?: number;
  children?: Cause[];
};
export type RootCauseTreeProps = {
  failure?: Cause & { detail?: string };
  onAction?: (cause: Cause, action: "fix" | "retry") => void;
  formatTime?: (ms: number) => string;
  title?: string;
  className?: string;
};

const DEFAULT_FAILURE: Cause & { detail?: string } = {
  id: "failure", title: "Checkout tests failing", files: ["checkout.test.ts"], status: "confirmed", detail: "4 of 12",
  gate: "or",
  children: [
    {
      id: "coupon", title: "Coupon ignored", files: ["coupon.ts"], status: "confirmed", gate: "and",
      verdict: "The discount was sent as an amount, then the total was recomputed.",
      children: [
        { id: "amount", title: "Sent as amount", files: ["coupon.ts"], status: "confirmed", evidence: { kind: "Diff", content: "- amount_off\n+ percent_off" } },
        { id: "total", title: "Cart drops it", files: ["total.ts"], status: "confirmed", evidence: { kind: "Log", content: "cart.total = 18400 // coupon not applied" } },
      ],
    },
    {
      id: "stripe", title: "Stripe errors", files: ["stripe.log"], status: "checking",
      verdict: "Every call came back 200 – checking again now.",
      evidence: { kind: "Log", source: "logs/stripe.log", content: "POST /v1/payment_intents 200\nPOST /v1/payment_intents 200" },
    },
    { id: "fixtures", title: "Stale fixtures", files: ["prices.json"], status: "ruled-out", verdict: "Prices match production." },
  ],
};

const STATUS_LABEL: Record<CauseStatus, string> = { open: "Not checked", checking: "Checking", "ruled-out": "Ruled out", confirmed: "Confirmed" };

export function RootCauseTree({
  failure = DEFAULT_FAILURE,
  onAction,
  title = "Root cause",
  className,
}: RootCauseTreeProps) {
  const [selected, setSelected] = useState<string | null>("stripe");
  const [cursor, setCursor] = useState(0);

  const all: { cause: Cause; depth: number; parent?: string }[] = [];
  const walk = (cause: Cause, depth: number, parent?: string) => {
    all.push({ cause, depth, parent });
    (cause.children ?? []).forEach((child) => walk(child, depth + 1, cause.id));
  };
  walk(failure, 0);

  const confirmedRoots = all.filter(({ cause }) => cause.status === "confirmed" && !cause.children?.length);
  const path = new Set<string>();
  confirmedRoots.forEach(({ cause, parent }) => {
    path.add(cause.id);
    let up = parent;
    while (up) {
      path.add(up);
      up = all.find((c) => c.cause.id === up)?.parent;
    }
  });
  const ruled = all.filter(({ cause }) => cause.status === "ruled-out").length;
  const active = all.find(({ cause }) => cause.id === selected)?.cause;
  const current = all[Math.min(cursor, all.length - 1)]?.cause as (Cause & { detail?: string }) | undefined;

  return (
    <section className={["ui-rctc", className].filter(Boolean).join(" ")} aria-label={title}>
      <header className="ui-rctc__head">
        <div className="ui-rctc__heading">
          <span className="ui-rctc__mark" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="6" /><path d="M8 5v4M8 11h.01" /></svg></span>
          <h3 className="ui-rctc__title">{title}</h3>
          <span className="ui-rctc__live" data-investigating={all.some(({ cause }) => cause.status === "checking") || undefined}>Investigating</span>
        </div>
        <span className="ui-rctc__stat">{all.length - 1} hypotheses · {ruled} ruled out</span>
      </header>

      <div
        className="ui-rctc__tree"
        role="tree"
        tabIndex={0}
        aria-label="Cause hypotheses"
        onKeyDown={(event) => {
          if (event.key === "Escape") { setSelected(null); return; }
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setSelected((s) => (s === current?.id ? null : current?.id ?? null));
            return;
          }
          const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
          if (step) {
            event.preventDefault();
            setCursor((c) => Math.min(Math.max(c + step, 0), all.length - 1));
          } else if (event.key === "Home") { event.preventDefault(); setCursor(0); }
          else if (event.key === "End") { event.preventDefault(); setCursor(all.length - 1); }
        }}
      >
        {Array.from(new Set(all.map((x) => x.depth))).sort((a, b) => a - b).map((depth) => (
          <div className="ui-rctc__row" key={depth}>
            {depth > 0 && <span className="ui-rctc__gate" aria-hidden="true">{failure.gate?.toUpperCase() ?? "OR"}</span>}
            {all.map((entry, i) => ({ ...entry, i })).filter((entry) => entry.depth === depth).map(({ cause, i }) => {
              const isRoot = depth === 0;
              const isPath = path.has(cause.id);
              const children = cause.children ?? [];
              return (
                <button
                  key={cause.id}
                  type="button"
                  role="treeitem"
                  aria-selected={selected === cause.id || undefined}
                  aria-expanded={children.length ? true : undefined}
                  className="ui-rctc__card"
                  data-status={cause.status ?? "open"}
                  data-path={isPath || undefined}
                  data-selected={selected === cause.id || undefined}
                  data-cursor={cursor === i || undefined}
                  onClick={() => { setSelected((s) => (s === cause.id ? null : cause.id)); setCursor(i); }}
                >
                  <span className="ui-rctc__icon" aria-hidden="true">{cause.icon ?? (isRoot ? "⚑" : "◇")}</span>
                  <span className="ui-rctc__text">
                    <b>{cause.title}</b>
                    {cause.files && <span className="ui-rctc__file">▤ {cause.files[0]}{cause.files.length > 1 ? ` +${cause.files.length - 1}` : ""}</span>}
                  </span>
                  <span className="ui-rctc__status">{isRoot ? "Failed" : STATUS_LABEL[cause.status ?? "open"]}</span>
                  {isRoot && (cause as Cause & { detail?: string }).detail && <span className="ui-rctc__detail">{(cause as Cause & { detail?: string }).detail}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="ui-rctc__evidence" aria-live="polite">
        {active ? (
          <>
            <div className="ui-rctc__evidence-head"><b>{active.title}</b><span data-status={active.status ?? "open"}>{STATUS_LABEL[active.status ?? "open"]}</span></div>
            {active.verdict && <p>{active.verdict}</p>}
            {active.evidence && (
              <pre><span>{active.evidence.kind}{active.evidence.source ? ` · ${active.evidence.source}` : ""}</span><code>{active.evidence.content}</code></pre>
            )}
            {active.files && active.files.length > 1 && <p className="ui-rctc__files">{active.files.join(", ")}</p>}
            {active.status === "confirmed" && !active.children?.length && onAction && (
              <div className="ui-rctc__actions">
                <button type="button" onClick={() => onAction(active, "fix")}>Fix it</button>
                <button type="button" onClick={() => onAction(active, "retry")}>Retry from here</button>
              </div>
            )}
          </>
        ) : (
          <p className="ui-rctc__placeholder">Pick a hypothesis to see its evidence.</p>
        )}
      </div>
    </section>
  );
}
