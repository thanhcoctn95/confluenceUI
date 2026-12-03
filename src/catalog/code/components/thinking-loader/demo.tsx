/* Adapted from Affect UI (components/thinking-loader-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useState } from "react";
import { ThinkingLoader } from "./index";
import "./demo.css";

/* The upstream preview: a chat question and the loader below it. It walks the five phases (2 s each), turns done
   at 10 s ("Thought for 10s"), holds that for 2.6 s, then remounts and starts over – forever, nothing stops it. */
const PHASES = ["Thinking", "Searching the web", "Reading 12 sources", "Comparing pricing", "Writing response"];
const INTERVAL = 2000;
const HOLD = 2600;

export default function ThinkingLoaderDemo() {
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const finish = window.setTimeout(() => setDone(true), PHASES.length * INTERVAL);
    const restart = window.setTimeout(() => {
      setDone(false);
      setRound((r) => r + 1);
    }, PHASES.length * INTERVAL + HOLD);
    return () => {
      window.clearTimeout(finish);
      window.clearTimeout(restart);
    };
  }, [round]);

  return (
    <div className="tl-demo tl-demo--clean">
      <div className="tl-demo__chat">
        <p className="tl-demo__you">Which CRM fits a 10-person sales team best?</p>
        <ThinkingLoader key={round} phases={PHASES} interval={INTERVAL} done={done} />
      </div>
    </div>
  );
}
