/* Adapted from Affect UI (components/trend-chart-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState } from "react";
import { TrendChart, type TrendSeries } from "./index";
import "./demo.css";

// Upstream's preview: an "AI spend" card with this period against the last, switchable between line, area and
// bars and between 7 and 30 days, above three sparkline cards. All four charts share one highlighted day.
// The preview does not play by itself.

const DAY = 864e5;
const LAST_DAY = Date.UTC(2026, 2, 9);
const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(LAST_DAY - (n - 1 - i) * DAY));
const short = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const long = (d: Date) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
// Deterministic daily values: weekends dip, a gentle wave and a steady trend.
const daily = (n: number, base: number, seed: number, trend = 0.012) =>
  Array.from({ length: n }, (_, i) => {
    const weekend = (i + seed) % 7 >= 5 ? 0.72 : 1;
    const wave = 1 + 0.09 * Math.sin(i * 1.7 + seed) + 0.05 * Math.cos(i * 0.6 + seed * 2);
    return Math.round(base * weekend * wave * (1 + trend * i));
  });

type Range = "7d" | "30d";
type Variant = "line" | "area" | "bar";
const RANGES: Record<Range, { label: string; n: number }> = { "7d": { label: "7D", n: 7 }, "30d": { label: "30D", n: 30 } };
const VARIANTS: Variant[] = ["line", "area", "bar"];

// Upstream's formatters, except that they round once and step up a unit when the rounded value reaches 1000
// (upstream shows 999.6 as "$1000" and 999,960,000 as "1000.0M").
const UNITS: [number, string][] = [
  [1e3, "k"],
  [1e6, "M"],
  [1e9, "B"],
];
const scaled = (n: number, from: number, last: number) => {
  let unit = from;
  let rounded = +(n / UNITS[unit][0]).toFixed(1);
  while (Math.abs(rounded) >= 1000 && unit < last) rounded = +(n / UNITS[++unit][0]).toFixed(1);
  return `${rounded}${UNITS[unit][1]}`;
};
const money = (n: number) => (Math.abs(Math.round(n)) >= 1e3 ? `$${scaled(n, 0, UNITS.length - 1)}` : `$${Math.round(n)}`);
const amount = (n: number) => {
  const unit = UNITS.findLastIndex(([size]) => n >= size);
  return unit < 0 ? `${n}` : scaled(n, unit, UNITS.length - 1);
};
const sum = (values: number[]) => values.reduce((total, n) => total + n, 0);

function usage(range: Range) {
  const n = RANGES[range].n;
  const dates = days(n);
  const spend = daily(n, 412, 1);
  const last = daily(n, 356, 3, 0.006);
  const tokens = daily(n, 384e5, 2);
  const requests = daily(n, 21800, 4, 0.016);
  const series: TrendSeries[] = [
    { label: "This period", values: spend },
    { label: "Last period", values: last, previous: true },
  ];
  return {
    labels: dates.map(short),
    tooltipLabels: dates.map(long),
    spend: series,
    total: sum(spend),
    change: ((sum(spend) - sum(last)) / sum(last)) * 100,
    small: [
      { title: "Tokens", value: amount(sum(tokens)), format: amount, values: tokens },
      { title: "Requests", value: amount(sum(requests)), format: amount, values: requests },
      {
        title: "Cost per 1k requests",
        value: `$${((sum(spend) / sum(requests)) * 1e3).toFixed(2)}`,
        format: (v: number) => `$${v.toFixed(2)}`,
        values: spend.map((v, i) => +((v / requests[i]) * 1e3).toFixed(2)),
      },
    ],
  };
}

export default function TrendChartDemo() {
  const [range, setRange] = useState<Range>("7d");
  const [variant, setVariant] = useState<Variant>("area");
  const [index, setIndex] = useState<number | null>(null);
  const data = usage(range);

  return (
    <div className="trd-demo">
      <section className="trd-demo__card">
        <header className="trd-demo__head">
          <div>
            <h3 className="trd-demo__title">AI spend</h3>
            <p className="trd-demo__value">
              {money(data.total)}
              <span className="trd-demo__delta">+{data.change.toFixed(1)}%</span>
            </p>
          </div>
          <div className="trd-demo__switches">
            <div className="trd-demo__seg" role="radiogroup" aria-label="Chart type">
              {VARIANTS.map((key) => (
                <button key={key} type="button" role="radio" aria-checked={variant === key} onClick={() => setVariant(key)}>
                  {key[0].toUpperCase() + key.slice(1)}
                </button>
              ))}
            </div>
            <div className="trd-demo__seg" role="radiogroup" aria-label="Range">
              {(Object.keys(RANGES) as Range[]).map((key) => (
                <button key={key} type="button" role="radio" aria-checked={range === key} onClick={() => setRange(key)}>
                  {RANGES[key].label}
                </button>
              ))}
            </div>
          </div>
        </header>
        <TrendChart
          variant={variant}
          label="AI spend per day"
          labels={data.labels}
          tooltipLabels={data.tooltipLabels}
          series={data.spend}
          format={money}
          index={index}
          onIndexChange={setIndex}
        />
      </section>
      <div className="trd-demo__row">
        {data.small.map((card) => (
          <section key={card.title} className="trd-demo__card trd-demo__card--small">
            <h4 className="trd-demo__small-title">{card.title}</h4>
            <p className="trd-demo__small-value">{card.value}</p>
            <TrendChart
              variant="sparkline"
              label={`${card.title} per day`}
              labels={data.labels}
              tooltipLabels={data.labels}
              series={[{ label: card.title, values: card.values }]}
              format={card.format}
              index={index}
              onIndexChange={setIndex}
            />
          </section>
        ))}
      </div>
    </div>
  );
}
