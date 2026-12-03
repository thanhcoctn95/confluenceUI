/* Adapted from Affect UI (components/token-budget-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useState } from "react";
import { TokenBudget, type BudgetModel, type BudgetRun } from "./index";
import "./demo.css";

// Upstream's preview: a research agent's last 26 runs against a 250k limit. Every 2.2 s a new run comes in on the
// right (the window slides by one, wrapping after 200 steps). Runs are deterministic pseudo-random; it never stops.

const MODELS: BudgetModel[] = [
  { id: "opus", name: "Opus 5.5" },
  { id: "gpt", name: "GPT-5" },
  { id: "gemini", name: "Gemini Pro" },
  { id: "haiku", name: "Haiku 5.5" },
];

const rand = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};
const PICK = ["opus", "gpt", "opus", "gemini", "haiku", "opus", "gpt", "haiku"];
const makeRun = (i: number): BudgetRun => {
  const model = PICK[Math.floor(rand(i + 7) * PICK.length)];
  const base = model === "haiku" ? 6e4 : model === "opus" ? 15e4 : 12e4;
  const spike = rand(i + 31) > 0.86 ? 12e4 + rand(i + 3) * 6e4 : 0;
  return { id: `r${i}`, label: `Run #${1200 + i}`, model, tokens: Math.round(base + rand(i) * 8e4 + spike) };
};
const COUNT = 26;
const noop = () => {};

export default function TokenBudgetDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % 200), 2200);
    return () => clearInterval(id);
  }, []);
  const runs = Array.from({ length: COUNT }, (_, i) => makeRun(step + i));
  return (
    <div className="tbg-demo">
      <TokenBudget title="Research agent tokens" runs={runs} limit={25e4} models={MODELS} onAction={noop} />
    </div>
  );
}
