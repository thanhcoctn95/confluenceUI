/* Adapted from Affect UI (components/separator-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { Separator } from "./index";
import "./demo.css";

/* The upstream preview: a run history card. Upright decorative lines between the stats, a plain decorative line
   under the head, and labelled semantic separators ("Today", "Earlier") above each group. It doesn't play by itself. */
const GROUPS = [
  {
    label: "Today",
    rows: [
      { name: "Sync invoices to billing-api", meta: "14:02 · 3m 12s" },
      { name: "Draft replies for 14 tickets", meta: "11:40 · 58s" },
    ],
  },
  {
    label: "Earlier",
    rows: [
      { name: "Weekly usage report", meta: "Mon · 4m 05s" },
      { name: "Migrate webhooks to v2", meta: "Sun · failed" },
    ],
  },
];

export default function SeparatorDemo() {
  return (
    <div className="sep-demo">
      <section className="sep-demo__card" aria-label="Run history">
        <div className="sep-demo__head">
          <span className="sep-demo__title">Run history</span>
          {/* A div, not upstream's span: the vertical Separator renders a div, which a span may not contain. */}
          <div className="sep-demo__stats">
            <span>12 runs</span>
            <Separator orientation="vertical" />
            <span>1 failed</span>
            <Separator orientation="vertical" />
            <span>41 min</span>
          </div>
        </div>
        <Separator />
        {GROUPS.map((group) => (
          <div className="sep-demo__group" key={group.label}>
            <Separator label={group.label} decorative={false} />
            <ul className="sep-demo__list">
              {group.rows.map((row) => (
                <li className="sep-demo__row" key={row.name}>
                  <span className="sep-demo__name">{row.name}</span>
                  <span className="sep-demo__meta">{row.meta}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
