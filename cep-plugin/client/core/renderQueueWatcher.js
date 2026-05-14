// Polls the AE render queue every 2 seconds via CEP's CSInterface.evalScript
// bridge. Detects state transitions across queue items and emits item-finish
// or queue-finish events depending on the user's notification mode.
//
// CEP runs in a CEF process inside AE. CSInterface.evalScript runs JS in the
// AE ExtendScript context, which has direct access to app.project.renderQueue.

import { logger } from "./logger.js";
import { evalScript } from "./cepBridge.js";
import { dispatchAll } from "../channels/index.js";
import { buildItemMessage, buildQueueMessage } from "./messageBuilder.js";
import { appendActivity } from "./activityLog.js";

const POLL_INTERVAL_MS = 2000;

export const RQ_STATUS = Object.freeze({
  WILL_CONTINUE: "WILL_CONTINUE",
  NEEDS_OUTPUT: "NEEDS_OUTPUT",
  UNQUEUED: "UNQUEUED",
  QUEUED: "QUEUED",
  RENDERING: "RENDERING",
  USER_STOPPED: "USER_STOPPED",
  ERR_STOPPED: "ERR_STOPPED",
  DONE: "DONE",
});

// ---- Pure transition reducer (test-driven, identical to UXP version) ----

export function reduce(prev, items, mode) {
  const prevItems = prev.items || {};
  const nextItems = {};
  const transitions = [];

  for (const it of items) {
    nextItems[it.id] = { ...it };
    const before = prevItems[it.id];
    if (!before) continue;
    if (before.status !== it.status) {
      transitions.push({ from: before.status, to: it.status, item: it });
    }
  }

  const finishedTransitions = transitions.filter((t) => {
    const fromActive = t.from === RQ_STATUS.QUEUED || t.from === RQ_STATUS.RENDERING;
    const toFinished = t.to === RQ_STATUS.DONE || t.to === RQ_STATUS.ERR_STOPPED;
    return fromActive && toFinished;
  });

  const anyRenderingNow = items.some(
    (i) => i.status === RQ_STATUS.QUEUED || i.status === RQ_STATUS.RENDERING,
  );
  let sessionEvents = prev.sessionEvents ? prev.sessionEvents.slice() : [];
  let sessionActive = prev.sessionActive === true;

  if (!sessionActive && items.some((i) => i.status === RQ_STATUS.RENDERING)) {
    sessionActive = true;
    sessionEvents = [];
  }
  for (const t of finishedTransitions) {
    sessionEvents.push({
      id: t.item.id,
      comp: t.item.comp,
      status: t.to,
      outputPath: t.item.outputPath,
      durationSec: t.item.durationSec,
      fileSizeBytes: t.item.fileSizeBytes,
      errorMessage: t.item.errorMessage,
    });
  }

  let fire = null;
  if (mode === "each") {
    if (finishedTransitions.length > 0) {
      fire = {
        type: "item",
        payload: finishedTransitions.map((t) => ({
          id: t.item.id,
          comp: t.item.comp,
          status: t.to,
          outputPath: t.item.outputPath,
          durationSec: t.item.durationSec,
          fileSizeBytes: t.item.fileSizeBytes,
          errorMessage: t.item.errorMessage,
        })),
      };
    }
  } else if (mode === "queue") {
    if (sessionActive && !anyRenderingNow && sessionEvents.length > 0) {
      fire = { type: "queue", payload: sessionEvents.slice() };
      sessionEvents = [];
      sessionActive = false;
    }
  }

  return {
    next: { items: nextItems, sessionEvents, sessionActive },
    fire,
  };
}

// ---- AE bridge (ExtendScript via CSInterface.evalScript) ----------------

// IIFE that returns a JSON string with the current render queue. Only uses
// documented AE scripting properties.
const EXTENDSCRIPT_QUERY_RQ = `
(function () {
  function safeFile(om) {
    try { return om && om.file ? om.file.fsName : ""; } catch (e) { return ""; }
  }
  function safeSize(om) {
    try { if (om && om.file && om.file.exists) return om.file.length; } catch (e) {}
    return -1;
  }
  function statusName(s) {
    if (s === RQItemStatus.WILL_CONTINUE) return "WILL_CONTINUE";
    if (s === RQItemStatus.NEEDS_OUTPUT) return "NEEDS_OUTPUT";
    if (s === RQItemStatus.UNQUEUED) return "UNQUEUED";
    if (s === RQItemStatus.QUEUED) return "QUEUED";
    if (s === RQItemStatus.RENDERING) return "RENDERING";
    if (s === RQItemStatus.USER_STOPPED) return "USER_STOPPED";
    if (s === RQItemStatus.ERR_STOPPED) return "ERR_STOPPED";
    if (s === RQItemStatus.DONE) return "DONE";
    return "UNKNOWN";
  }
  var rq = (typeof app !== "undefined" && app.project) ? app.project.renderQueue : null;
  if (!rq) return JSON.stringify({ items: [] });
  var out = [];
  for (var i = 1; i <= rq.numItems; i++) {
    var item = null;
    try { item = rq.item(i); } catch (e) { continue; }
    if (!item) continue;
    var compName = "";
    try { compName = (item.comp && item.comp.name) ? item.comp.name : ""; } catch (e) {}
    var outPath = "";
    var fileSize = -1;
    try {
      if (item.numOutputModules && item.numOutputModules >= 1) {
        var om = item.outputModule(1);
        outPath = safeFile(om);
        fileSize = safeSize(om);
      }
    } catch (e) {}
    var dur = -1;
    try {
      if (typeof item.elapsedSeconds === "number" && item.elapsedSeconds >= 0) {
        dur = item.elapsedSeconds;
      }
    } catch (e) {}
    var st = "UNKNOWN";
    try { st = statusName(item.status); } catch (e) {}
    out.push({
      id: "rq-" + i,
      index: i,
      comp: compName,
      status: st,
      outputPath: outPath,
      fileSizeBytes: fileSize >= 0 ? fileSize : null,
      durationSec: dur >= 0 ? dur : null
    });
  }
  return JSON.stringify({ items: out });
})()
`;

async function queryRenderQueue() {
  try {
    const raw = await evalScript(EXTENDSCRIPT_QUERY_RQ);
    let parsed = null;
    try { parsed = JSON.parse(raw || '{"items":[]}'); } catch (_) { parsed = null; }
    return parsed && Array.isArray(parsed.items) ? parsed.items : [];
  } catch (err) {
    logger.warn("renderQueue.query failed", err);
    return [];
  }
}

// ---- Watcher loop --------------------------------------------------------

export function startWatcher(app) {
  let state = { items: {}, sessionEvents: [], sessionActive: false };
  let timer = null;
  let firstTick = true;

  async function tick() {
    try {
      const items = await queryRenderQueue();
      const settings = app.getSettings();
      const mode = settings.notificationMode === "queue" ? "queue" : "each";

      app.setLiveState({
        rendering: items.some((i) => i.status === RQ_STATUS.RENDERING),
        queueCount: items.filter(
          (i) => i.status === RQ_STATUS.QUEUED || i.status === RQ_STATUS.RENDERING,
        ).length,
      });

      if (firstTick) {
        const seed = {};
        for (const it of items) seed[it.id] = { ...it };
        state = { items: seed, sessionEvents: [], sessionActive: false };
        firstTick = false;
        return;
      }

      const { next, fire } = reduce(state, items, mode);
      state = next;

      if (fire && app.hasAnyChannelEnabled()) {
        const opts = settings.message;
        if (fire.type === "item") {
          for (const ev of fire.payload) {
            const msg = buildItemMessage(ev, opts);
            const result = await dispatchAll(msg, settings);
            await appendActivity({
              comp: ev.comp,
              channels: result.results,
              status: result.allOk ? "ok" : (result.anyOk ? "partial" : "err"),
              error: result.allOk ? null : result.results.find((r) => !r.ok)?.error,
            });
          }
        } else if (fire.type === "queue") {
          const msg = buildQueueMessage(fire.payload, opts);
          const result = await dispatchAll(msg, settings);
          await appendActivity({
            comp: fire.payload.length === 1 ? fire.payload[0].comp : `Queue (${fire.payload.length} items)`,
            channels: result.results,
            status: result.allOk ? "ok" : (result.anyOk ? "partial" : "err"),
            error: result.allOk ? null : result.results.find((r) => !r.ok)?.error,
          });
        }
      }
    } catch (err) {
      logger.warn("watcher tick failed", err);
    }
  }

  timer = setInterval(tick, POLL_INTERVAL_MS);
  setTimeout(tick, 250);

  return {
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
