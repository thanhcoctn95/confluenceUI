"use client";

import { useEffect, useState } from "react";
import { RootCauseTree, type Cause, type CauseStatus } from "./index";

const GitHub = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ color: "var(--ui-rctc-strong, #181717)" }}>
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

const Stripe = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill="#635BFF" />
    <path
      fill="#fff"
      transform="translate(5 5) scale(0.5833)"
      d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z"
    />
  </svg>
);

const Terminal = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ color: "var(--ui-rctc-strong, #000)" }}>
    <rect x="2.5" y="3.5" width="19" height="17" rx="4" stroke="currentColor" strokeWidth="2" />
    <path d="M7 9.5l3 2.5-3 2.5M12.5 15H17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Database = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ color: "#13b3a0" }}>
    <ellipse cx="12" cy="5" rx="8" ry="3" stroke="currentColor" strokeWidth="2" />
    <path d="M20 12C20 13.6569 16.4183 15 12 15C7.58172 15 4 13.6569 4 12" stroke="currentColor" strokeWidth="2" />
    <path d="M20 5V19C20 20.6569 16.4183 22 12 22C7.58172 22 4 20.6569 4 19V5" stroke="currentColor" strokeWidth="2" />
  </svg>
);

const failure: Cause & { detail: string } = {
  id: "failure",
  title: "Checkout tests failing",
  icon: <Terminal />,
  files: ["tests/checkout.test.ts"],
  detail: "4 of 12",
  gate: "or",
  children: [
    {
      id: "coupon",
      title: "Coupon ignored",
      icon: <Stripe />,
      files: ["app/checkout/coupon.ts", "app/cart/total.ts"],
      gate: "and",
      verdict: "Both halves are true – the discount goes out wrong and the cart throws it away.",
      children: [
        {
          id: "percent",
          title: "Sent as amount",
          icon: <Stripe />,
          files: ["app/checkout/coupon.ts"],
          verdict: "The coupon goes out as 20 – Stripe reads that as $20 off, not 20 %.",
          evidence: {
            kind: "Diff",
            source: "app/checkout/coupon.ts",
            content: "- discounts: [{ coupon: code, amount_off: value }]\n+ discounts: [{ coupon: code, percent_off: value }]",
          },
        },
        {
          id: "recompute",
          title: "Cart drops it",
          icon: <GitHub />,
          files: ["app/cart/total.ts", "app/cart/use-cart.ts"],
          verdict: "The cart recomputes its total after the coupon, so the discount is dropped.",
          evidence: {
            kind: "Log",
            source: "checkout.test.ts",
            content: "applyCoupon(LAUNCH20)   total 199.00 → 159.20\nupdateCart()            total 159.20 → 199.00\n✕ expected 159.20, received 199.00",
          },
        },
      ],
    },
    {
      id: "stripe",
      title: "Stripe errors",
      icon: <Stripe />,
      files: ["logs/stripe.log"],
      verdict: "Every Stripe call in the run came back fine – 14 of 14 with 200.",
      evidence: { kind: "Tool call", source: "stripe.logs.list", content: '{ "since": "14:02", "status": "error" }\n→ 0 results' },
    },
    {
      id: "fixtures",
      title: "Stale fixtures",
      icon: <Database />,
      files: ["fixtures/prices.json"],
      verdict: "The fixtures were made this morning – every price ID still matches.",
      evidence: { kind: "Query", source: "fixtures/prices.json", content: "price_monthly   1900   ✓ in Stripe\nprice_yearly   18000   ✓ in Stripe" },
    },
  ],
};

// The agent's run, as in the upstream preview: at tick `at` the hypothesis `id` turns `status`.
const SCRIPT: { at: number; id: string; status: CauseStatus }[] = [
  { at: 2, id: "stripe", status: "checking" },
  { at: 4, id: "stripe", status: "ruled-out" },
  { at: 5, id: "fixtures", status: "checking" },
  { at: 7, id: "fixtures", status: "ruled-out" },
  { at: 8, id: "coupon", status: "checking" },
  { at: 9, id: "percent", status: "checking" },
  { at: 11, id: "percent", status: "confirmed" },
  { at: 12, id: "recompute", status: "checking" },
  { at: 14, id: "recompute", status: "confirmed" },
  { at: 14, id: "coupon", status: "confirmed" },
];
const TICK = 900; // ms per tick
const LAST = 24; // ticks per round, then it starts over
const START = 161000; // ms into the run at tick 0
const STEP = 4000; // ms of run time per tick

function at(tick: number): Cause & { detail: string } {
  const state = new Map<string, { status: CauseStatus; at: number }>();
  for (const s of SCRIPT) if (s.at <= tick) state.set(s.id, { status: s.status, at: START + s.at * STEP });
  const apply = (c: Cause): Cause => {
    const s = state.get(c.id);
    const done = s && s.status !== "checking";
    return {
      ...c,
      status: s?.status ?? "open",
      at: done ? s.at : undefined,
      verdict: done ? c.verdict : undefined,
      evidence: done ? c.evidence : undefined,
      children: c.children?.map(apply),
    };
  };
  return { ...apply(failure), detail: failure.detail };
}

// It plays by itself and never stops: one tick every 900 ms, 25 ticks per round. "Retry from here" starts the
// round over; "Fix it" jumps past the confirmation and says the fix is re-running until the round restarts.
export function RootCauseTreeDemo() {
  // `fixed` lasts until the tick falls back below 14 (a new round or a retry), as upstream's ref does. Like the
  // ref, it only shows from the next render that changes the tick: `shown` is what the card says.
  const [{ tick, shown }, setRun] = useState({ tick: 0, fixed: false, shown: false });

  useEffect(() => {
    const timer = window.setInterval(
      () =>
        setRun((r) => {
          const next = r.tick >= LAST ? 0 : r.tick + 1;
          const fixed = r.fixed && next >= 14;
          return { tick: next, fixed, shown: fixed };
        }),
      TICK,
    );
    return () => window.clearInterval(timer);
  }, []);

  const now = at(tick);
  return (
    <div className="rct-demo" style={{ display: "grid", gridTemplateColumns: "minmax(0, 680px)", justifyContent: "center", width: "100%", alignSelf: "start", marginTop: 12, paddingInline: 24 }}>
      <RootCauseTree
        failure={{ ...now, detail: shown ? "Fix pushed – re-running" : now.detail }}
        onAction={(_cause, action) => {
          if (action === "retry") return setRun({ tick: 0, fixed: false, shown: false });
          const next = Math.max(tick, 15);
          setRun((r) => ({ tick: next, fixed: true, shown: next !== r.tick ? true : r.shown }));
        }}
      />
    </div>
  );
}

export default RootCauseTreeDemo;
