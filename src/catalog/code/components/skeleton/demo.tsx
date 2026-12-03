/* Adapted from Affect UI (components/skeleton-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type CSSProperties } from "react";
import { Loading, Skeleton } from "./index";
import "./demo.css";

/* The upstream preview: a "Recent runs" card with a Data / Loading toggle. It starts on Loading (five skeleton rows
   inside <Loading>) and doesn't play by itself; the toggle swaps in the real rows. */
const RUNS = [
  { id: "research", title: "Summarize competitor pricing pages", meta: "Research agent · 14 sources", time: "2m", color: "rgba(0, 96, 226, 0.78)" },
  { id: "triage", title: "Triage new support tickets", meta: "Support agent · 23 tickets", time: "8m", color: "rgba(166, 81, 240, 0.85)" },
  { id: "review", title: "Review pull request #482", meta: "Code agent · 6 files", time: "21m", color: "rgba(19, 179, 160, 0.9)" },
  { id: "digest", title: "Draft the weekly product digest", meta: "Writer agent · 1 draft", time: "1h", color: "rgba(242, 138, 46, 0.9)" },
  { id: "sync", title: "Sync CRM contacts", meta: "Ops agent · 312 records", time: "3h", color: "rgba(95, 200, 138, 0.95)" },
];

/** Title and meta bar widths of the five skeleton rows */
const WIDTHS: [number, number][] = [
  [212, 136],
  [164, 124],
  [176, 104],
  [196, 112],
  [128, 128],
];

/** A 3×3 mirrored dot pattern hashed from the id (at least five dots on) */
function pattern(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  for (let i = 0; i < 64; i++) {
    const bits = (h >> (i % 26)) & 63;
    const cells = [0, 1, 2].flatMap((row) => {
      const edge = (bits >> (row * 2)) & 1;
      return [edge, (bits >> (row * 2 + 1)) & 1, edge];
    });
    if (cells.filter(Boolean).length >= 5) return cells;
    h = (h * 1103515245 + 12345) >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
}

function Mark({ id, color }: { id: string; color: string }) {
  return (
    <span className="skd-mark" style={{ "--skd-mark": color } as CSSProperties} aria-hidden>
      {pattern(id).map((on, i) => (
        <i key={i} data-on={on ? "" : undefined} />
      ))}
    </span>
  );
}

export default function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="skd-demo">
      <section className="skd-democ" aria-label="Recent runs">
        <header className="skd-democ__head">
          <h3>Recent runs</h3>
          <div className="skd-toggle" role="group" aria-label="Preview state">
            {["Data", "Loading"].map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={(option === "Loading") === loading}
                className="skd-toggle__opt"
                onClick={() => setLoading(option === "Loading")}
              >
                {option}
              </button>
            ))}
          </div>
        </header>
        {loading ? (
          <Loading label="Loading runs" className="skd-list">
            {WIDTHS.map(([title, meta], i) => (
              <div className="skd-row" key={i}>
                <Skeleton width={16} height={16} radius={4} className="skd-row__mark" />
                <span className="skd-row__text">
                  <span className="skd-row__title">
                    <Skeleton line width={title} height={10} />
                  </span>
                  <span className="skd-row__meta">
                    <Skeleton line width={meta} height={8} />
                  </span>
                </span>
                <span className="skd-row__time">
                  <Skeleton line width={20} height={8} />
                </span>
              </div>
            ))}
          </Loading>
        ) : (
          <div className="skd-list">
            {RUNS.map((run) => (
              <div className="skd-row" key={run.id}>
                <span className="skd-row__mark">
                  <Mark id={run.id} color={run.color} />
                </span>
                <span className="skd-row__text">
                  <span className="skd-row__title">{run.title}</span>
                  <span className="skd-row__meta">{run.meta}</span>
                </span>
                <span className="skd-row__time">{run.time}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
