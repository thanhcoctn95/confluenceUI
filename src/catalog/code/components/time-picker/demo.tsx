/* Adapted from Affect UI (components/time-picker-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState } from "react";
import { TimePicker } from "./index";
import "./demo.css";

/* The upstream preview: a schedule form – when a run starts, and an optional latest start every 30 minutes that
   can't be earlier than the first. It doesn't play by itself. */
export default function TimePickerDemo() {
  const [start, setStart] = useState<string | null>("09:30");
  const [latest, setLatest] = useState<string | null>(null);

  return (
    <div className="tpk-demo">
      <form className="tpk-democ" onSubmit={(e) => e.preventDefault()}>
        <TimePicker label="Run at" value={start} onChange={(next) => {
            setStart(next);
            // The latest start can't be earlier than the first: drop one that the new start overtook
            setLatest((l) => (l && next && l < next ? null : l));
          }} hint="Every weekday, in your time zone (Europe/Vienna)." />
        <TimePicker
          label="Don't start after"
          optional
          value={latest}
          onChange={setLatest}
          step={30}
          min={start ?? undefined}
          placeholder="Any time"
          hint="A run that would start later waits for the next day."
        />
      </form>
    </div>
  );
}
