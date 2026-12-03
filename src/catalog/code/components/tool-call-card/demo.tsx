/* Adapted from Affect UI (components/tool-call-card-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useRef, useState } from "react";
import { ToolCallCard, ToolCallGroup } from "./index";
import "./demo.css";

/* The upstream preview plays an agent turn on a loop: search_web runs and succeeds, fetch_page starts, fails with a
   timeout (the group opens on its own), retries and succeeds, then crm.list_deals runs and succeeds; the group folds
   to "Used 3 tools" and the round starts over 11.5 s after it began. Toggling the group stops the auto-fold and the
   restart for that round. */
const STEPS = [0, 1500, 2700, 4300, 5400, 6700, 8000];
const ROUND = 11500;

const SEARCH_RESULT = {
  results: [
    { title: "HubSpot Sales Hub pricing", url: "https://www.hubspot.com/pricing/sales", price_per_seat: 90 },
    { title: "Pipedrive plans and pricing", url: "https://www.pipedrive.com/en/pricing", price_per_seat: 49 },
    { title: "Attio pricing", url: "https://attio.com/pricing", price_per_seat: 59 },
    { title: "Salesforce Starter Suite", url: "https://www.salesforce.com/sales/pricing", price_per_seat: 25 },
    { title: "Close CRM pricing", url: "https://www.close.com/pricing", price_per_seat: 49 },
  ],
  total: 5,
  cached: false,
};

export default function ToolCallCardDemo() {
  const [round, setRound] = useState(0);
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(true);
  const touched = useRef(false);

  useEffect(() => {
    touched.current = false;
    const timers = STEPS.slice(1).map((at, i) => window.setTimeout(() => setStep((s) => Math.max(s, i + 1)), at));
    timers.push(window.setTimeout(() => !touched.current && setOpen(false), STEPS[6]));
    // Upstream resets step and open in the effect; resetting them with the round change is the same render
    timers.push(
      window.setTimeout(() => {
        if (touched.current) return;
        setStep(0);
        setOpen(true);
        setRound((r) => r + 1);
      }, ROUND),
    );
    return () => timers.forEach(clearTimeout);
  }, [round]);

  const fetchStatus = step === 2 ? "error" : step >= 4 ? "success" : "running";

  return (
    <div className="tc-demo">
      <div className="tc-demo__chat">
        <p className="tc-demo__you">Compare CRM pricing for our 10-person team and check open deals.</p>
        <ToolCallGroup
          key={round}
          open={open}
          onOpenChange={(next) => {
            touched.current = true;
            setOpen(next);
          }}
        >
          <ToolCallCard
            name="search_web"
            icon={<SearchIcon />}
            status={step >= 1 ? "success" : "running"}
            summary={step >= 1 ? "Searched the web for 'CRM pricing 2026'" : "Searching the web for 'CRM pricing 2026'"}
            args={{ query: "CRM pricing 2026 small sales team", max_results: 5 }}
            result={step >= 1 ? SEARCH_RESULT : undefined}
          />
          {step >= 1 && (
            <ToolCallCard
              name="fetch_page"
              icon={<PageIcon />}
              status={fetchStatus}
              summary={fetchStatus === "success" ? "Read hubspot.com/pricing" : "Reading hubspot.com/pricing"}
              args={{ url: "https://www.hubspot.com/pricing/sales", timeout_ms: 8000 }}
              result={fetchStatus === "success" ? { status: 200, title: "Sales Hub Pricing", words: 2140 } : undefined}
              error="Request timed out after 8s – hubspot.com didn't respond."
              onRetry={() => setStep((s) => Math.max(s, 3))}
            />
          )}
          {step >= 4 && (
            <ToolCallCard
              name="crm.list_deals"
              icon={<DatabaseIcon />}
              status={step >= 5 ? "success" : "running"}
              summary={step >= 5 ? "Found 4 open deals in negotiation" : "Looking up open deals"}
              args={{ stage: "negotiation", owner: "me", limit: 10 }}
              result={
                step >= 5
                  ? { count: 4, deals: [{ name: "Northwind", value: 18400 }, { name: "Globex", value: 9600 }] }
                  : undefined
              }
            />
          )}
        </ToolCallGroup>
      </div>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 16 16">
      <circle cx="7" cy="7" r="4.25" />
      <path d="m10.25 10.25 3 3" />
    </svg>
  );
}

function PageIcon() {
  return (
    <svg viewBox="0 0 16 16">
      <path d="M4 2.75h5l3 3v7.5H4z" />
      <path d="M9 2.75v3h3M6 9h4M6 11h3" />
    </svg>
  );
}

function DatabaseIcon() {
  return (
    <svg viewBox="0 0 16 16">
      <ellipse cx="8" cy="4" rx="4.75" ry="1.75" />
      <path d="M3.25 4v8c0 .97 2.13 1.75 4.75 1.75s4.75-.78 4.75-1.75V4M3.25 8c0 .97 2.13 1.75 4.75 1.75S12.75 8.97 12.75 8" />
    </svg>
  );
}
