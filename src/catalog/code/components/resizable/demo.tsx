/* Adapted from Affect UI (components/resizable-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "./index";
import "./demo.css";

/* The upstream preview: an agent workspace – a collapsible runs list beside the output, with a collapsible log under
   it. It doesn't play by itself. */
const RUNS = [
  { name: "Summarize churn interviews", meta: "Running · 1m 12s", state: "running" },
  { name: "Draft Q3 pricing memo", meta: "Done · 3m 40s", state: "done" },
  { name: "Tag 214 support tickets", meta: "Done · 58s", state: "done" },
  { name: "Sync invoices to billing-api", meta: "Failed · 12s", state: "failed" },
  { name: "Weekly usage report", meta: "Done · 4m 05s", state: "done" },
];

const LOG = [
  ["14:02:07", "Read 18 interview notes from /research/churn"],
  ["14:02:19", "Grouped quotes into 5 themes"],
  ["14:02:44", "Asked billing-api for plan changes in Q3"],
  ["14:03:01", "Writing the summary …"],
];

export default function ResizableDemo() {
  return (
    <div className="rsz-demo">
      <section className="rsz-demo__frame" aria-label="Agent workspace">
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel defaultSize={34} minSize={22} maxSize={55} collapsible>
            <div className="rsz-demo__pane">
              <div className="rsz-demo__head">
                <span className="rsz-demo__label">Runs</span>
                <span className="rsz-demo__count">{RUNS.length}</span>
              </div>
              <ul className="rsz-demo__runs">
                {RUNS.map((run, i) => (
                  <li key={run.name} className="rsz-demo__run" data-selected={i === 0 || undefined}>
                    <span className="rsz-demo__mark" data-state={run.state} aria-hidden="true" />
                    <span className="rsz-demo__text">
                      <span className="rsz-demo__name" title={run.name}>
                        {run.name}
                      </span>
                      <span className="rsz-demo__meta">{run.meta}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </ResizablePanel>
          <ResizableHandle withHandle aria-label="Resize the runs list" />
          <ResizablePanel defaultSize={66} minSize={40}>
            <ResizablePanelGroup direction="vertical">
              <ResizablePanel defaultSize={62} minSize={30}>
                <div className="rsz-demo__pane">
                  <div className="rsz-demo__head">
                    <span className="rsz-demo__label">Output</span>
                  </div>
                  <div className="rsz-demo__body">
                    <p className="rsz-demo__title">Summarize churn interviews</p>
                    <p>
                      Most customers who left in Q3 did so within two weeks of a price change. Five themes came up again and again: surprise overage fees,
                      unclear credit packs, missing annual discounts, slow support replies and seats they no longer used.
                    </p>
                  </div>
                </div>
              </ResizablePanel>
              <ResizableHandle aria-label="Resize the log" />
              <ResizablePanel defaultSize={38} minSize={20} collapsible>
                <div className="rsz-demo__pane">
                  <div className="rsz-demo__head">
                    <span className="rsz-demo__label">Log</span>
                  </div>
                  <ol className="rsz-demo__log">
                    {LOG.map(([time, line]) => (
                      <li key={time}>
                        <span className="rsz-demo__time">{time}</span>
                        <span className="rsz-demo__line">{line}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      </section>
    </div>
  );
}
