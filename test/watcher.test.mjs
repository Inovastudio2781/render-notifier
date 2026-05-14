// Test harness for the renderQueueWatcher reducer.
// Run: node test/watcher.test.mjs
//
// We feed the reducer fake AE state objects representing successive polls
// of the render queue, and assert that the right events fire (or don't).

import assert from "node:assert/strict";
import { reduce, RQ_STATUS } from "../src/core/renderQueueWatcher.js";

let failures = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  ok  ${name}`);
  } catch (err) {
    failures++;
    console.error(`  FAIL ${name}`);
    console.error(`    ${err.message}`);
    if (err.actual !== undefined) {
      console.error(`    actual:   ${JSON.stringify(err.actual)}`);
      console.error(`    expected: ${JSON.stringify(err.expected)}`);
    }
  }
}

const empty = { items: {}, sessionEvents: [], sessionActive: false };

console.log("renderQueueWatcher.reduce");

test("first poll seeds without firing", () => {
  const items = [{ id: "rq-1", comp: "A", status: RQ_STATUS.QUEUED }];
  const { fire } = reduce(empty, items, "each");
  // first poll: no prior state for these IDs so no transitions detected
  assert.equal(fire, null);
});

test("each-mode: QUEUED -> DONE fires item event", () => {
  const prev = { items: { "rq-1": { id: "rq-1", comp: "A", status: RQ_STATUS.QUEUED } }, sessionEvents: [], sessionActive: false };
  const items = [{ id: "rq-1", comp: "A", status: RQ_STATUS.DONE, durationSec: 10, outputPath: "/o/a.mp4" }];
  const { fire, next } = reduce(prev, items, "each");
  assert.ok(fire);
  assert.equal(fire.type, "item");
  assert.equal(fire.payload.length, 1);
  assert.equal(fire.payload[0].comp, "A");
  assert.equal(fire.payload[0].status, "DONE");
  assert.equal(next.items["rq-1"].status, "DONE");
});

test("each-mode: RENDERING -> ERR_STOPPED fires item error event", () => {
  const prev = { items: { "rq-2": { id: "rq-2", comp: "B", status: RQ_STATUS.RENDERING } }, sessionEvents: [], sessionActive: true };
  const items = [{ id: "rq-2", comp: "B", status: RQ_STATUS.ERR_STOPPED, errorMessage: "out of memory" }];
  const { fire } = reduce(prev, items, "each");
  assert.equal(fire.type, "item");
  assert.equal(fire.payload[0].status, "ERR_STOPPED");
  assert.equal(fire.payload[0].errorMessage, "out of memory");
});

test("each-mode: USER_STOPPED does not fire", () => {
  const prev = { items: { "rq-3": { id: "rq-3", comp: "C", status: RQ_STATUS.RENDERING } }, sessionEvents: [], sessionActive: true };
  const items = [{ id: "rq-3", comp: "C", status: RQ_STATUS.USER_STOPPED }];
  const { fire } = reduce(prev, items, "each");
  assert.equal(fire, null);
});

test("each-mode: multiple finishes in one poll fire one event with multiple payloads", () => {
  const prev = {
    items: {
      "rq-1": { id: "rq-1", comp: "A", status: RQ_STATUS.RENDERING },
      "rq-2": { id: "rq-2", comp: "B", status: RQ_STATUS.RENDERING },
    },
    sessionEvents: [], sessionActive: true,
  };
  const items = [
    { id: "rq-1", comp: "A", status: RQ_STATUS.DONE },
    { id: "rq-2", comp: "B", status: RQ_STATUS.DONE },
  ];
  const { fire } = reduce(prev, items, "each");
  assert.equal(fire.type, "item");
  assert.equal(fire.payload.length, 2);
});

test("queue-mode: does not fire while items still rendering", () => {
  const prev = { items: { "rq-1": { id: "rq-1", comp: "A", status: RQ_STATUS.RENDERING } }, sessionEvents: [], sessionActive: true };
  const items = [
    { id: "rq-1", comp: "A", status: RQ_STATUS.DONE },
    { id: "rq-2", comp: "B", status: RQ_STATUS.RENDERING },
  ];
  const { fire } = reduce(prev, items, "queue");
  assert.equal(fire, null);
});

test("queue-mode: fires once when last item finishes", () => {
  // session begins with one rendering item
  let state = empty;
  // poll 1 — seed: nothing rendering yet
  let r = reduce(state, [
    { id: "rq-1", comp: "A", status: RQ_STATUS.QUEUED },
    { id: "rq-2", comp: "B", status: RQ_STATUS.QUEUED },
  ], "queue");
  state = r.next;
  assert.equal(r.fire, null);

  // poll 2 — both rendering, session begins
  r = reduce(state, [
    { id: "rq-1", comp: "A", status: RQ_STATUS.RENDERING },
    { id: "rq-2", comp: "B", status: RQ_STATUS.QUEUED },
  ], "queue");
  state = r.next;
  assert.equal(r.fire, null);
  assert.equal(state.sessionActive, true);

  // poll 3 — first item finishes
  r = reduce(state, [
    { id: "rq-1", comp: "A", status: RQ_STATUS.DONE, durationSec: 5 },
    { id: "rq-2", comp: "B", status: RQ_STATUS.RENDERING },
  ], "queue");
  state = r.next;
  assert.equal(r.fire, null);
  assert.equal(state.sessionEvents.length, 1);

  // poll 4 — second item finishes — queue is empty of activity
  r = reduce(state, [
    { id: "rq-1", comp: "A", status: RQ_STATUS.DONE },
    { id: "rq-2", comp: "B", status: RQ_STATUS.DONE, durationSec: 7 },
  ], "queue");
  state = r.next;
  assert.ok(r.fire);
  assert.equal(r.fire.type, "queue");
  assert.equal(r.fire.payload.length, 2);
  assert.equal(r.fire.payload[0].comp, "A");
  assert.equal(r.fire.payload[1].comp, "B");
  assert.equal(state.sessionActive, false);
});

test("queue-mode: USER_STOPPED items are excluded from session payload", () => {
  let state = empty;
  // seed
  let r = reduce(state, [
    { id: "rq-1", comp: "A", status: RQ_STATUS.RENDERING },
    { id: "rq-2", comp: "B", status: RQ_STATUS.QUEUED },
  ], "queue");
  state = r.next;
  // user stops both
  r = reduce(state, [
    { id: "rq-1", comp: "A", status: RQ_STATUS.USER_STOPPED },
    { id: "rq-2", comp: "B", status: RQ_STATUS.USER_STOPPED },
  ], "queue");
  // session ends with no events → no queue fire
  assert.equal(r.fire, null);
});

test("queue-mode: mixed DONE + USER_STOPPED fires only DONE in payload", () => {
  let state = empty;
  let r = reduce(state, [
    { id: "rq-1", comp: "A", status: RQ_STATUS.RENDERING },
    { id: "rq-2", comp: "B", status: RQ_STATUS.RENDERING },
  ], "queue");
  state = r.next;
  r = reduce(state, [
    { id: "rq-1", comp: "A", status: RQ_STATUS.DONE },
    { id: "rq-2", comp: "B", status: RQ_STATUS.USER_STOPPED },
  ], "queue");
  assert.ok(r.fire);
  assert.equal(r.fire.type, "queue");
  assert.equal(r.fire.payload.length, 1);
  assert.equal(r.fire.payload[0].comp, "A");
});

test("re-opening panel mid-render does not re-fire on already-DONE items", () => {
  // First poll = seed; both items already DONE.
  const items = [
    { id: "rq-1", comp: "A", status: RQ_STATUS.DONE },
    { id: "rq-2", comp: "B", status: RQ_STATUS.DONE },
  ];
  const { fire } = reduce(empty, items, "each");
  assert.equal(fire, null);
});

test("each-mode payload includes outputPath, durationSec, fileSizeBytes", () => {
  const prev = { items: { "rq-1": { id: "rq-1", comp: "A", status: RQ_STATUS.RENDERING } }, sessionEvents: [], sessionActive: true };
  const items = [{
    id: "rq-1", comp: "A", status: RQ_STATUS.DONE,
    outputPath: "/x/y.mov", durationSec: 12.4, fileSizeBytes: 1234567,
  }];
  const { fire } = reduce(prev, items, "each");
  assert.equal(fire.payload[0].outputPath, "/x/y.mov");
  assert.equal(fire.payload[0].durationSec, 12.4);
  assert.equal(fire.payload[0].fileSizeBytes, 1234567);
});

console.log(failures === 0 ? "\nALL TESTS PASSED" : `\n${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
