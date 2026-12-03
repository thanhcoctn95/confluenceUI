/* Local preview rebuilt from the upstream Clean preview's .rtr-demo stage. */
"use client";

import { useEffect, useState } from "react";
import { RunTransit } from "./index";

// Like the upstream preview, the run plays itself on a 17.5 s loop that nothing stops: the bar travels for
// TRAVEL ms (easing a little behind and ahead of linear), lands, rests as done, then starts over.
const TRAVEL = 14_000;
const TOOK = 846_000;
const LOOP = 17_500;
const TICK = 200;

export default function RunTransitDemo() {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => setElapsed((performance.now() - start) % LOOP), TICK);
    return () => clearInterval(timer);
  }, []);

  const done = elapsed >= TRAVEL;
  const linear = Math.min(1, elapsed / TRAVEL);
  const progress = done ? 1 : linear - Math.sin(linear * Math.PI) * 0.06;

  return (
    <div className="rtr-demo">
      <style href="ui-run-transit-demo" precedence="default">{demoCss}</style>
      <RunTransit
        title="Customer migration"
        from={{ code: "Postgres", label: "prod-eu-1" }}
        to={{ code: "Supabase", label: "eu-central-1" }}
        progress={progress}
        eta={TOOK * (1 - progress)}
        took={TOOK}
        status={done ? "done" : "running"}
        agent={{ id: "migrator", name: "Migrator" }}
        onAction={() => {}}
      />
    </div>
  );
}

/* The preview's own styles: upstream's .rtr-demo plus its full-size .stage rules. */
const demoCss = `.rtr-demo{grid-template-columns:minmax(0,500px);justify-content:center;width:100%;display:grid;align-self:center;padding-inline:24px}@media (width<=760px){.rtr-demo{padding-inline:0}}`;
