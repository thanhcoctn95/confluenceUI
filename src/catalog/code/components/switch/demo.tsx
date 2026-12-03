/* Adapted from Affect UI (components/switch-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState } from "react";
import { Switch } from "./index";
import "./demo.css";

/* The upstream preview: a card of notification settings (switch at the end of each row, one disabled) and a
   small switch underneath. It doesn't play itself. */
export default function SwitchDemo() {
  const [digest, setDigest] = useState(true);
  const [weekly, setWeekly] = useState(false);
  const [night, setNight] = useState(true);
  const [compact, setCompact] = useState(false);

  return (
    <div className="sw-demo">
      <div className="sw-democ">
        <div className="sw-democ__rows">
          <Switch
            placement="end"
            label="Daily digest"
            description="Approvals waiting, runs that finished or failed"
            checked={digest}
            onChange={(e) => setDigest(e.target.checked)}
          />
          <Switch
            placement="end"
            label="Weekly usage report"
            description="Credits spent and the busiest agents, every Monday"
            checked={weekly}
            onChange={(e) => setWeekly(e.target.checked)}
          />
          <Switch
            placement="end"
            label="Hold pushes at night"
            description="Mobile pushes wait until morning"
            checked={night}
            onChange={(e) => setNight(e.target.checked)}
          />
          <Switch placement="end" label="Sound on new messages" description="Needs the desktop app" disabled />
        </div>
        <Switch size="sm" label="Compact rows" checked={compact} onChange={(e) => setCompact(e.target.checked)} />
      </div>
    </div>
  );
}
