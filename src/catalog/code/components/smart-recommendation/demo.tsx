/* Adapted from Affect UI (components/smart-recommendation-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { SmartRecommendation, type Recommendation } from "./index";
import "./demo.css";

/* The upstream preview: a nightly sync suggestion with two alternatives. It doesn't play itself. */
const OPTIONS: Recommendation[] = [
  {
    id: "incremental",
    label: "Incremental sync",
    reason: (
      <>
        Only 4% of rows changed since yesterday – switching to <strong>Incremental sync</strong> saves about 40 minutes.
      </>
    ),
    signal: 3,
  },
  {
    id: "full",
    label: "Full refresh",
    reason: (
      <>
        A <strong>Full refresh</strong> rebuilds every table. Safest after schema changes, but takes about 50 minutes.
      </>
    ),
    signal: 1,
  },
  {
    id: "skip",
    label: "Skip tonight",
    reason: (
      <>
        <strong>Skip tonight</strong> keeps yesterday&apos;s data. Fine if nobody needs fresh numbers tomorrow morning.
      </>
    ),
    signal: 0,
  },
];

export default function SmartRecommendationDemo() {
  return (
    <div className="recommendation-demo">
      <SmartRecommendation options={OPTIONS} />
    </div>
  );
}
