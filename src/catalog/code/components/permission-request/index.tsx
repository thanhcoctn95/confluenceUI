/* Adapted from Affect UI (components/permission-request-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

// Icons drawn below are Hugeicons Free (MIT, © Hugeicons, hugeicons.com).
import { useEffect, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Permission Request – one right, asked for precisely: who asks, why, and exactly what will happen.
 * The answer folds the card into one line with Revoke; a timed grant drains until it runs out.
 */

export type PermissionScope = "once" | "timed" | "always";
export type PermissionRisk = "safe" | "risky" | "destructive";
export type PermissionDecision = { allow: boolean; scope: PermissionScope; at: number; until?: number };
export type PreviewRow = { id: string; label: string; meta?: string; icon?: ReactNode };

export type PermissionRequestProps = {
  /** Who asks */
  agent?: { name: string; model?: string; avatar?: ReactNode };
  /** What it wants to do, read after "wants to" */
  action?: string;
  /** Where, e.g. "acme/web" */
  target?: string;
  /** The tool's mark next to the target */
  toolIcon?: ReactNode;
  /** Risky and destructive carry a tag; destructive turns Allow red */
  risk?: PermissionRisk;
  /** The agent's own words on why it needs this */
  reason?: string;
  /** Exactly what will happen */
  preview?: PreviewRow[];
  /** Heading of the preview */
  previewTitle?: string;
  /** Rows shown before "N more" */
  previewLimit?: number;
  /** Choices of how long */
  scopes?: PermissionScope[];
  scope?: PermissionScope;
  defaultScope?: PermissionScope;
  onScopeChange?: (scope: PermissionScope) => void;
  /** Minutes a timed grant holds */
  duration?: number;
  /** Null while it waits */
  decision?: PermissionDecision | null;
  defaultDecision?: PermissionDecision | null;
  /** Allow, Deny – and null for Revoke, Change or Ask again */
  onDecisionChange?: (decision: PermissionDecision | null) => void;
  /** The clock for the time left */
  now?: number;
  className?: string;
};

/** Read the clock outside the component so a decision never makes rendering unstable. */
const clockNow = () => Date.now();

const SCOPE_LABEL: Record<PermissionScope, string> = { once: "Just once", timed: "1 hour", always: "Always" };
const ALLOW_LABEL: Record<PermissionScope, string> = { once: "Allow once", timed: "Allow for 1 hour", always: "Allow always" };

export function PermissionRequest({
  agent = { name: "Coder", model: "GPT-6 Sol" },
  action = "push to main",
  target = "acme/web",
  toolIcon,
  risk = "risky",
  reason = "The fix for the flaky checkout test passed review and all 214 checks.",
  preview = [
    { id: "a", label: "src/checkout/cart.ts", meta: "+12 −4" },
    { id: "b", label: "tests/checkout.spec.ts", meta: "+31 −2" },
    { id: "c", label: "Deploys to production after the merge" },
  ],
  previewTitle = "What will happen",
  previewLimit = 3,
  scopes = ["once", "timed", "always"],
  scope,
  defaultScope = "timed",
  onScopeChange,
  duration = 60,
  decision,
  defaultDecision = null,
  onDecisionChange,
  now,
  className,
}: PermissionRequestProps) {
  const [ownScope, setOwnScope] = useState<PermissionScope>(defaultScope);
  const [ownDecision, setOwnDecision] = useState<PermissionDecision | null>(defaultDecision);
  const [remaining, setRemaining] = useState(1);
  const activeScope = scope ?? ownScope;
  const answer = decision !== undefined ? decision : ownDecision;
  const choices = scopes.filter((s) => !(risk === "destructive" && s === "always"));
  const chosen = choices.includes(activeScope) ? activeScope : (choices[0] ?? "once");

  const decide = (allow: boolean) => {
    const at = typeof now === "number" ? now : clockNow();
    const next: PermissionDecision = { allow, scope: chosen, at, until: chosen === "timed" && allow ? at + duration * 60_000 : undefined };
    if (decision === undefined) setOwnDecision(next);
    onDecisionChange?.(next);
  };
  const reset = () => {
    if (decision === undefined) setOwnDecision(null);
    onDecisionChange?.(null);
  };
  const choose = (next: PermissionScope) => {
    if (scope === undefined) setOwnScope(next);
    onScopeChange?.(next);
  };

  useEffect(() => {
    if (!answer?.allow || answer.scope !== "timed" || !answer.until) {
      const frame = requestAnimationFrame(() => setRemaining(1));
      return () => cancelAnimationFrame(frame);
    }
    const tick = () => {
      const clock = typeof now === "number" ? now : clockNow();
      setRemaining(Math.min(Math.max((answer.until! - clock) / (duration * 60_000), 0), 1));
    };
    const frame = requestAnimationFrame(tick);
    const id = window.setInterval(tick, 1000);
    return () => { cancelAnimationFrame(frame); window.clearInterval(id); };
  }, [answer, duration, now]);

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (answer) return;
    if (event.key === "Enter") { event.preventDefault(); decide(true); }
    else if (event.key === "Escape") { event.preventDefault(); decide(false); }
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const i = choices.indexOf(chosen);
      choose(choices[(i + (event.key === "ArrowRight" ? 1 : choices.length - 1)) % choices.length]);
    }
  };

  const summary = answer
    ? `${answer.allow ? "Allowed" : "Denied"} ${answer.scope === "once" ? "once" : answer.scope === "timed" ? `for ${duration} minutes` : "always"}`
    : "";

  if (answer) {
    return (
      <div
        className={["ui-prc", "ui-prc--decided", className].filter(Boolean).join(" ")}
        data-allow={answer.allow || undefined}
        role="status"
        aria-label={`${summary} · ${action}`}
      >
        <span className="ui-prc__decided-icon" aria-hidden="true">{answer.allow ? "✓" : "×"}</span>
        <span className="ui-prc__decided-text"><b>{answer.allow ? "Allowed" : "Denied"}</b> {action}{answer.scope === "timed" ? ` · ${duration} min` : answer.scope === "always" ? " · always" : ""}</span>
        <span className="ui-prc__decided-note">{answer.allow ? "The agent can carry on." : "The agent was told and will not do it."}</span>
        <button type="button" className="ui-prc__link" onClick={reset}>{answer.allow ? "Revoke" : "Change"}</button>
        {answer.allow && answer.scope === "timed" && <span className="ui-prc__drain" style={{ "--ui-prc-left": `${remaining * 100}%` } as CSSProperties} aria-hidden="true" />}
      </div>
    );
  }

  return (
    <div className={["ui-prc", className].filter(Boolean).join(" ")} data-risk={risk} role="dialog" aria-label={`${agent.name} wants to ${action}`} aria-describedby="ui-prc-reason" tabIndex={0} onKeyDown={keys}>
      <div className="ui-prc__card">
        <div className="ui-prc__ask">
          <span className="ui-prc__avatar" aria-hidden="true">{agent.avatar ?? agent.name.slice(0, 2).toUpperCase()}</span>
          <div className="ui-prc__body">
            <div className="ui-prc__head">
              <p className="ui-prc__title"><b>{agent.name}</b> wants to {action}</p>
              {risk !== "safe" && <span className="ui-prc__risk" data-risk={risk}>{risk === "destructive" ? "Destructive" : "Risky"}</span>}
            </div>
            {target && <p className="ui-prc__target">{toolIcon && <span className="ui-prc__tool">{toolIcon}</span>}{target}{agent.model ? ` · ${agent.model}` : ""}</p>}
          </div>
        </div>

        {reason && <p className="ui-prc__reason" id="ui-prc-reason">{reason}</p>}

        {preview.length > 0 && (
          <div className="ui-prc__preview">
            <p className="ui-prc__preview-title">{previewTitle} <span>{preview.length}</span></p>
            <ul>
              {preview.slice(0, previewLimit).map((row, i) => (
                <li key={row.id} style={{ animationDelay: `${i * 60}ms` }}>
                  <span className="ui-prc__row-icon" aria-hidden="true">{row.icon ?? <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M4 1.8h5l3 3v9.4H4z" /><path d="M9 1.8v3h3" /></svg>}</span>
                  <span className="ui-prc__row-label">{row.label}</span>
                  {row.meta && <span className="ui-prc__row-meta">{row.meta}</span>}
                </li>
              ))}
              {preview.length > previewLimit && <li className="ui-prc__more">+{preview.length - previewLimit} more</li>}
            </ul>
          </div>
        )}

        {choices.length > 1 && (
          <div className="ui-prc__scopes" role="radiogroup" aria-label="How long" style={{ "--ui-prc-n": choices.length } as CSSProperties}>
            {choices.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={chosen === s} className="ui-prc__scope" data-on={chosen === s || undefined} onClick={() => choose(s)}>{SCOPE_LABEL[s]}</button>
            ))}
          </div>
        )}
        {risk === "destructive" && scopes.includes("always") && <p className="ui-prc__warning">Destructive actions cannot be allowed for always</p>}
        <div className="ui-prc__actions">
          <button type="button" className="ui-prc__deny" onClick={() => decide(false)}>Deny</button>
          <button type="button" className="ui-prc__allow" data-risk={risk} onClick={() => decide(true)}>{ALLOW_LABEL[chosen]}</button>
        </div>
      </div>
    </div>
  );
}
