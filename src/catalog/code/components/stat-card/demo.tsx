/* Adapted from Affect UI (components/stat-card-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useRef, useState } from "react";
import { StatCard } from "./index";
import { TrendChart } from "../trend-chart";
import "./demo.css";

// Upstream's preview: a "Usage" row of four cards (spend, tokens, latency, error rate) with a 7D / 30D switch.
// Switching shows the loading placeholders for 650 ms, then the numbers roll to the new range. All four charts
// share one highlighted day. The preview does not play by itself.

const DAY = 864e5;
const LAST_DAY = Date.UTC(2026, 2, 9);
const dayLabels = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    new Date(LAST_DAY - (n - 1 - i) * DAY).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
  );
// Deterministic daily values: weekends dip, a gentle wave and a steady trend.
const daily = (n: number, base: number, seed: number, trend = 0.012) =>
  Array.from({ length: n }, (_, i) => {
    const weekend = (i + seed) % 7 >= 5 ? 0.72 : 1;
    const wave = 1 + 0.09 * Math.sin(i * 1.7 + seed) + 0.05 * Math.cos(i * 0.6 + seed * 2);
    return +(base * weekend * wave * (1 + trend * i)).toFixed(3);
  });
const sum = (values: number[]) => values.reduce((total, n) => total + n, 0);
const mean = (values: number[]) => sum(values) / values.length;

type Range = "7d" | "30d";
const RANGES: Record<Range, { label: string; n: number; vs: string }> = {
  "7d": { label: "7D", n: 7, vs: "vs last week" },
  "30d": { label: "30D", n: 30, vs: "vs last month" },
};

function usage(range: Range) {
  const { n } = RANGES[range];
  const spend = daily(n, 412, 1);
  const tokens = daily(n, 384e5, 2);
  const latency = daily(n, 1.31, 3, -0.004);
  const errors = daily(n, 0.38, 4, 0.01);
  const week = range === "7d";
  return {
    labels: dayLabels(n),
    spend: { total: sum(spend), values: spend, change: week ? 16.5 : 24.1 },
    tokens: { total: sum(tokens), values: tokens, change: week ? 8.2 : 11.7 },
    latency: { total: mean(latency), values: latency, change: week ? -6.1 : -9.4 },
    errors: { total: mean(errors), values: errors, change: week ? 12.3 : 0 },
  };
}

const money = (n: number) => (n >= 1e3 ? `$${(n / 1e3).toFixed(1)}k` : `$${Math.round(n)}`);
const count = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n)}`);
const seconds = (n: number) => `${n.toFixed(2)}s`;
const percent = (n: number) => `${n.toFixed(2)}%`;
const noop = () => {};

export default function StatCardDemo() {
  const [range, setRange] = useState<Range>("7d");
  const [loading, setLoading] = useState(false);
  const [index, setIndex] = useState<number | null>(null);
  const [shownRange, setShownRange] = useState<Range>("7d");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pick = (next: Range) => {
    if (next === range) return;
    setRange(next);
    setLoading(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setShownRange(next);
      setLoading(false);
    }, 650);
  };

  const data = usage(shownRange);
  const vs = RANGES[shownRange].vs;
  const chart = (values: number[], format: (n: number) => string, name: string, variant: "sparkline" | "bar" = "sparkline") => (
    <TrendChart
      variant={variant}
      axis={false}
      height={40}
      label={`${name} per day`}
      labels={data.labels}
      series={[{ label: name, values }]}
      format={format}
      index={index}
      onIndexChange={setIndex}
    />
  );

  return (
    <div className="stat-demo">
      <div className="stat-demo__bar">
        <span className="stat-demo__title">Usage</span>
        <div className="stat-demo__seg" role="radiogroup" aria-label="Range">
          {(Object.keys(RANGES) as Range[]).map((key) => (
            <button key={key} type="button" role="radio" aria-checked={range === key} onClick={() => pick(key)}>
              {RANGES[key].label}
            </button>
          ))}
        </div>
      </div>
      <div className="stat-demo__grid">
        <StatCard
          label="Spend"
          value={data.spend.total}
          format={money}
          change={data.spend.change}
          changeLabel={vs}
          loading={loading}
          chart={chart(data.spend.values, money, "Spend")}
          onClick={noop}
        />
        <StatCard
          label="Tokens"
          value={data.tokens.total}
          format={count}
          change={data.tokens.change}
          changeLabel={vs}
          loading={loading}
          chart={chart(data.tokens.values, count, "Tokens", "bar")}
          onClick={noop}
        />
        <StatCard
          label="Avg. latency"
          value={data.latency.total}
          format={seconds}
          change={data.latency.change}
          changeLabel={vs}
          lowerIsBetter
          loading={loading}
          chart={chart(data.latency.values, seconds, "Latency")}
          onClick={noop}
        />
        <StatCard
          label="Error rate"
          value={data.errors.total}
          format={percent}
          change={data.errors.change}
          changeLabel={vs}
          lowerIsBetter
          loading={loading}
          chart={chart(data.errors.values, percent, "Errors")}
          onClick={noop}
        />
      </div>
    </div>
  );
}
