import assert from "node:assert/strict";
import test from "node:test";
import { activeCheckpoints, checkpointRun, initialRun } from "../src/catalog/code/components/agent-checkpoints/agent-checkpoint-run.ts";

function finish(run = initialRun) {
  for (let i = 0; i < 17; i++) run = checkpointRun(run, { type: "tick" });
  return run;
}

test("the scripted run keeps the failed branch and finishes at $0.61", () => {
  const run = finish();
  assert.equal(run.length, 9);
  assert.equal(run[5].status, "failed");
  assert.equal(run[6].parent, 3);
  assert.deepEqual([...activeCheckpoints(run)], [8, 7, 6, 3, 2, 1, 0]);
  assert.equal(run.at(-1).elapsed, 221);
  assert.equal(run.reduce((cost, row) => cost + row.cents, 0), 61);
});

test("rewind appends an attempt without deleting history", () => {
  const run = finish();
  const rewound = checkpointRun(run, { type: "rewind", index: 2 });
  assert.equal(run[8].status, "done");
  assert.equal(rewound[8].status, "stopped");
  assert.equal(rewound[9].lane, 2);
  assert.deepEqual([...activeCheckpoints(rewound)], [9, 2, 1, 0]);
  assert.equal(finish(rewound).length, 12);
  assert.equal(checkpointRun(rewound, { type: "rewind", index: 9 }), rewound);
});

test("restarting a finished run clears its history and repeats the same script", () => {
  const completed = finish();
  const restarted = checkpointRun(completed, { type: "restart" });
  assert.equal(restarted.length, 1);
  assert.equal(restarted[0].status, "running");
  assert.deepEqual(finish(restarted), completed);
});
