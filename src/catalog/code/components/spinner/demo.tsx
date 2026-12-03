/* Adapted from Affect UI (components/spinner-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useState } from "react";
import { Spinner } from "./index";
import "./demo.css";

/* The upstream preview: a checks card whose rows spin until each check passes (at 1.1 s, 1.9 s, 3.2 s, 4.3 s),
   then a tick replaces the spinner. The run restarts by itself 7.6 s after it began, or from "Re-run" once all
   checks passed. Below it, the spinner at 12, 14, 16 and 20 px. */
const CHECKS = [
  { name: "Type check", took: "12s", at: 1100 },
  { name: "Lint", took: "8s", at: 1900 },
  { name: "Unit tests", took: "41s", at: 3200 },
  { name: "Eval suite", took: "1m 04s", at: 4300 },
];

function Tick() {
  return (
    <svg className="spd-tick" viewBox="0 0 16 16" width="14" height="14" aria-label="Passed" role="img">
      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function SpinnerDemo() {
  const [run, setRun] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      const t = performance.now() - start;
      setElapsed(t);
      if (t > 7600) {
        setElapsed(0);
        setRun((r) => r + 1);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [run]);

  const done = CHECKS.filter((c) => elapsed >= c.at).length;
  const running = done < CHECKS.length;

  return (
    <div className="spd-demo">
      <section className="spd-democ" aria-label="Checks">
        <header className="spd-democ__head">
          <span className="spd-democ__title">
            <b>Checks</b>
            <span>
              {done}/{CHECKS.length}
            </span>
          </span>
          <button
            type="button"
            className="spd-btn"
            aria-disabled={running || undefined}
            onClick={() => {
              if (running) return;
              setElapsed(0);
              setRun((r) => r + 1);
            }}
          >
            <span className="spd-btn__icon">
              {running ? (
                <Spinner />
              ) : (
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                  <path d="M13 8a5 5 0 1 1-1.5-3.55M13 3v2.5h-2.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            {running ? "Running" : "Re-run"}
          </button>
        </header>
        <ul className="spd-list">
          {CHECKS.map((c) => {
            const passed = elapsed >= c.at;
            return (
              <li className="spd-row" data-done={passed || undefined} key={c.name}>
                <span className="spd-row__icon">{passed ? <Tick /> : <Spinner label={`${c.name} running`} />}</span>
                <span className="spd-row__name">{c.name}</span>
                <span className="spd-row__took">{passed ? c.took : ""}</span>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="spd-sizes" aria-label="Sizes">
        {[12, 14, 16, 20].map((size) => (
          <span className="spd-size" key={size}>
            <span className="spd-size__box">
              <Spinner size={size} />
            </span>
            <small>{size}</small>
          </span>
        ))}
      </div>
    </div>
  );
}
