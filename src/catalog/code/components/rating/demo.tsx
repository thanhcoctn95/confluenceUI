/* Adapted from Affect UI (components/rating-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useId, useState } from "react";
import { Rating } from "./index";
import "./demo.css";

/* The upstream preview: an agent's answer with thumbs, a 1–5 star row for the run and a read-only average. It
   doesn't play by itself. */
const MARK_ON = [0, 1, 2, 4, 6, 8];
const WORDS = ["", "Poor", "Fair", "Good", "Great", "Excellent"];

export default function RatingDemo() {
  const labelId = useId();
  const [thumb, setThumb] = useState<"up" | "down" | null>(null);
  const [stars, setStars] = useState<number | null>(4);

  return (
    <div className="rtg-demo">
      <section className="rtg-demo__card" aria-label="Answer from Research agent">
        <div className="rtg-demo__answer">
          <div className="rtg-demo__who">
            <span className="rtg-demo__mark" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => <i key={i} data-on={MARK_ON.includes(i) ? "" : undefined} />)}
            </span>
            <span className="rtg-demo__name">Research agent</span>
            <span className="rtg-demo__time">2m</span>
          </div>
          <p className="rtg-demo__text">
            Three of the five competitors raised prices this quarter, by 8 to 15%. Linear and Height moved seats to annual billing only; the others kept monthly plans.
          </p>
          <div className="rtg-demo__ask">
            <span className="rtg-demo__hint" aria-live="polite">
              {thumb ? "Thanks – this helps the agent learn" : "Was this helpful?"}
            </span>
            <Rating variant="thumbs" size="sm" aria-label="Rate this answer" value={thumb} onValueChange={setThumb} />
          </div>
        </div>
        <div className="rtg-demo__row">
          <span className="rtg-demo__label" id={labelId}>Rate this run</span>
          <Rating aria-labelledby={labelId} value={stars} onValueChange={setStars} />
          <span className="rtg-demo__word">{stars ? WORDS[stars] : ""}</span>
        </div>
        <div className="rtg-demo__foot">
          <Rating readOnly value={4.5} size="sm" />
          <span>
            <b>4.5</b> · 2,184 runs rated
          </span>
        </div>
      </section>
    </div>
  );
}
