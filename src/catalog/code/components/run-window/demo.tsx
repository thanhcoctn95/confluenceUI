"use client";

import { useEffect, useState } from "react";
import { RunWindow } from "./index";
import "./demo.css";

// As in the upstream preview: the ruler runs 08:30–11:30 and now sweeps from 08:40 to 10:20 every 20 s
// (updated every 200 ms), so the window goes ahead → running → done and starts over. It never stops.
const NOW_FROM = 520;
const LOOP = 20000;

export default function RunWindowDemo() {
  const [now, setNow] = useState(NOW_FROM);
  const [win, setWin] = useState<[number, number]>([540, 600]);

  useEffect(() => {
    const t0 = performance.now();
    const timer = setInterval(() => setNow(NOW_FROM + (((performance.now() - t0) % LOOP) / LOOP) * 100), 200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="rwn-demo">
      <RunWindow
        title="Nightly reindex"
        range={[510, 690]}
        start={win[0]}
        end={win[1]}
        now={now}
        onChange={(start, end) => setWin([start, end])}
        agent={{ id: "indexer", name: "Indexer" }}
        label="Reindex search"
        onAction={() => {}}
      />
    </div>
  );
}
