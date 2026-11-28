import assert from "node:assert/strict";
import test from "node:test";
import { crewAt, crewRoute, projects } from "../src/catalog/code/components/agent-crew/agent-crew-data.ts";

test("handoffs go from sender to recipient via their shared branch", () => {
  const { agents } = projects[0];
  assert.deepEqual(crewRoute(agents, [1, 2]), [1, 2]);
  assert.deepEqual(crewRoute(agents, [2, 1]), [2, 1]);
  assert.deepEqual(crewRoute(agents, [3, 6]), [3, 0, 6]);
  assert.deepEqual(crewRoute(agents, [5, 2]), [5, 3, 0, 1, 2]);
});

for (const project of projects) {
  test(`${project.name}: handoffs and approval preserve the crew`, () => {
    const initial = crewAt(project, 0);
    const last = project.beats.length - 1;
    const waiting = crewAt(project, last);
    const approved = crewAt(project, last, "approve");
    const declined = crewAt(project, last, "decline");
    assert.equal(initial[0].status, "active");
    assert.equal(waiting[0].status, "waiting");
    assert.ok(waiting[0].handoff?.text);
    assert.equal(approved[0].status, "done");
    assert.equal(declined[0].status, "paused");
    assert.deepEqual(approved.slice(1), waiting.slice(1));
    assert.deepEqual(crewAt(project, 0), initial);
  });
}
