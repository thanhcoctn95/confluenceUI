"use client";

import { useEffect, useRef, useState } from "react";
import { ResponseStream, type ResponseBend, type ResponseSteer, type StreamStatus } from "./index";
import "./demo.css";

// The upstream preview plays forever (touching it does not stop it): the answer streams word by word, stops
// at ~40 % and continues 1.9 s later, gets a steer that bends it, a queued follow-up, fails at ~86 % and
// retries 2.6 s later, finishes, and starts over 5.2 s after that. The buttons work on top of the loop.
const FIRST = "Roll the new billing page out in three steps. First, ship it behind a flag to the internal team for a week and watch the error rate and the time to first payment. Then open it to 10 % of new sign-ups, keeping the old page as the fallback, and compare conversion day by day. ";
const WORDS = (FIRST + "In short: flag it for the team, then 10 % of new sign-ups, then everyone once conversion holds for a full week. I'll draft the rollout checklist next.").match(/\S+\s*/g) ?? [];
const FIRST_WORDS = (FIRST.match(/\S+\s*/g) ?? []).length;
const AT_STOP = Math.round(WORDS.length * 0.4);
const AT_STEER = Math.round(FIRST_WORDS * 0.78);
const AT_BEND = FIRST_WORDS;
const AT_QUEUE = AT_BEND + 6;
const AT_FAIL = Math.round(WORDS.length * 0.86);

type Seen = { stop?: boolean; steer?: boolean; bend?: boolean; queue?: boolean; fail?: boolean };
type State = { pos: number; status: StreamStatus; error?: string; steer: ResponseSteer[]; bends: ResponseBend[]; hidden: boolean; seen: Seen };
const fresh = (): State => ({ pos: 0, status: "streaming", steer: [], bends: [], hidden: false, seen: {} });

export function ResponseStreamDemo() {
  const [state, setState] = useState(fresh);
  const timers = useRef<number[]>([]);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (state.status !== "streaming" || state.hidden) return;
    const tick = window.setTimeout(() => {
      setState((s) => {
        if (s.status !== "streaming") return s;
        const pos = Math.min(WORDS.length, s.pos + 1);
        const seen = { ...s.seen };
        let next: State = { ...s, pos, seen };
        if (pos >= AT_STOP && !seen.stop) {
          seen.stop = true;
          next = { ...next, status: "stopped" };
          later(1900, () => setState((e) => (e.status === "stopped" && !e.hidden ? { ...e, status: "streaming" } : e)));
        } else if (pos >= AT_STEER && !seen.steer) {
          seen.steer = true;
          next = { ...next, steer: [...next.steer, { id: "s1", text: "Keep it shorter", kind: "steer" }] };
        } else if (pos >= AT_BEND && !seen.bend) {
          seen.bend = true;
          next = { ...next, bends: [{ at: 274, text: "Keep it shorter" }] };
          later(900, () => setState((e) => ({ ...e, steer: e.steer.filter((x) => x.id !== "s1") })));
        } else if (pos >= AT_QUEUE && !seen.queue) {
          seen.queue = true;
          next = { ...next, steer: [...next.steer, { id: "q1", text: "Then draft the email to the finance team", kind: "queued" }] };
        } else if (pos >= AT_FAIL && !seen.fail) {
          seen.fail = true;
          next = { ...next, status: "failed", error: "Rate limit – the model is busy. Retrying picks up from here." };
          later(2600, () => setState((e) => (e.status === "failed" ? { ...e, status: "streaming", error: undefined } : e)));
        } else if (pos >= WORDS.length) {
          next = { ...next, status: "done" };
          later(5200, () => setState(fresh()));
        }
        return next;
      });
    }, 70 + Math.random() * 40);
    return () => clearTimeout(tick);
  }, [state]);

  return (
    <div className="rstr-demo">
      <div className="rstr-demo__ask" dir="auto">
        How should we roll out the new billing page?
      </div>
      {state.hidden ? (
        <p className="rstr-demo__gone">Answer dismissed</p>
      ) : (
        <ResponseStream
          text={WORDS.slice(0, state.pos).join("")}
          status={state.status}
          error={state.error}
          steer={state.steer}
          bends={state.bends}
          agent={{ id: "atlas", name: "Atlas" }}
          meta={{ tokens: 182, ms: 6400 }}
          onStop={() => setState((s) => ({ ...s, status: "stopped" }))}
          onContinue={() => setState((s) => ({ ...s, status: "streaming" }))}
          onRetry={() => setState((s) => ({ ...s, status: "streaming", error: undefined }))}
          onDismiss={() => {
            setState((s) => ({ ...s, hidden: true }));
            later(1400, () => setState(fresh()));
          }}
          onRemoveSteer={(id) => setState((s) => ({ ...s, steer: s.steer.filter((x) => x.id !== id) }))}
          onRegenerate={() => setState(fresh())}
        />
      )}
    </div>
  );
}

export default ResponseStreamDemo;
