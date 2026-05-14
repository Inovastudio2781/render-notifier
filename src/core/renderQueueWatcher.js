// Polls the AE render queue every 2 seconds and detects state transitions
// across queue items. Emits item-finish events ("each" mode) and queue-
// finish events ("queue" mode).
//
// State transitions tracked:
//   QUEUED / RENDERING -> DONE          → notify in "each" mode (success)
//   QUEUED / RENDERING -> ERR_STOPPED   → notify in "each" mode (error)
//   QUEUED / RENDERING -> USER_STOPPED  → DO NOT notify (user cancelled)
//
// "Queue finishes" mode: a session begins when at least one item enters
// RENDERING. The session ends when no items are QUEUED or RENDERING. We
// emit a single queue-finish event aggregating all transitions during the
// session that were DONE or ERR_STOPPED (not USER_STOPPED).

import { logger } from "./logger.js";
import { dispatchAll } from "../channels/index.js";
import { buildItemMessage, buildQueueMessage } from "./messageBuilder.js";
import { appendActivity } from "./activityLog.js";

const POLL_INTERVAL_MS = 2000;

// AE render queue status enum, mirrored from RQItemStatus in the AE scripting
// guide. Values are normalized to strings for the watcher.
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

// ---- Pure transition logic (test-driven) ----------------------------------

/**
 * Build the next state from a snapshot of render queue items.
 * @param {Object} prev   Previous state: { items: { [id]: { status, ... } }, sessionEvents, sessionActive }
 * @param {Array}  items  Current items from AE: [{ id, comp, status, outputPath, durationSec, fileSizeBytes, errorMessage }]
 * @param {"each"|"queue"} mode
 * @returns {{ next: Object, fire: { type: "item"|"queue", payload: any } | null }}
 */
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

  // A "finish" transition is QUEUED|RENDERING -> DONE|ERR_STOPPED.
  // USER_STOPPED is silently ignored.
  const finishedTransitions = transitions.filter((t) => {
    const fromActive = t.from === RQ_STATUS.QUEUED || t.from === RQ_STATUS.RENDERING;
    const toFinished = t.to === RQ_STATUS.DONE || t.to === RQ_STATUS.ERR_STOPPED;
    return fromActive && toFinished;
  });

  // Track session: starts on first RENDERING entry, ends when no items are
  // QUEUED or RENDERING anymore.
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
    // Queue session ends: was active, has events, nothing rendering anymore.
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

// ---- AE bridge (ExtendScript via evalScript) -----------------------------

// ExtendScript snippet that reads the current render queue. Only uses
// documented properties from Adobe's "After Effects Scripting Guide":
//   RenderQueue.numItems, .item(i)
//   RenderQueueItem.status, .comp, .numOutputModules, .outputModule(i),
//                      .elapsedSeconds
//   OutputModule.file
//   File.fsName, .exists, .length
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

// evalScript may be Promise-returning OR callback-style depending on the UXP
// host version. Try Promise/sync first, fall back to callback. Always
// resolves to a string ("" on failure) so the caller can JSON.parse safely.
function evalScriptCompat(host, script) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (v) => {
      if (settled) return;
      settled = true;
      resolve(typeof v === "string" ? v : "");
    };
    try {
      // Some hosts return a Promise<string>, some return string sync, some
      // call a callback. Pass a callback AND inspect the return value.
      const ret = host.evalScript(script, finish);
      if (ret && typeof ret.then === "function") {
        ret.then(finish, () => finish(""));
      } else if (typeof ret === "string") {
        finish(ret);
      }
      // If we got nothing back and the callback fires later, finish() handles it.
    } catch (err) {
      logger.warn("evalScript threw", err);
      finish("");
    }
  });
}

async function queryRenderQueue() {
  // The After Effects 24.0+ UXP bridge surfaces ExtendScript through
  // require("uxp").host.evalScript. We accept either Promise or callback
  // signatures (see evalScriptCompat).
  try {
    // eslint-disable-next-line no-undef
    const uxp = (typeof require === "function") ? require("uxp") : null;
    const host = uxp && uxp.host;
    if (host && typeof host.evalScript === "function") {
      const raw = await evalScriptCompat(host, EXTENDSCRIPT_QUERY_RQ);
      let parsed = null;
      try { parsed = JSON.parse(raw || '{"items":[]}'); } catch (_) { parsed = null; }
      return parsed && Array.isArray(parsed.items) ? parsed.items : [];
    }
  } catch (err) {
    logger.warn("renderQueue.query failed", err);
  }
  return [];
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

      // Update the visible status (queue count, listening flag). The
      // "configured" flag is derived from settings inside StatusStrip
      // so it updates instantly on toggle.
      app.setLiveState({
        rendering: items.some((i) => i.status === RQ_STATUS.RENDERING),
        queueCount: items.filter(
          (i) => i.status === RQ_STATUS.QUEUED || i.status === RQ_STATUS.RENDERING,
        ).length,
      });

      if (firstTick) {
        // Seed state without emitting events for items already in DONE/ERR.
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
            // appendActivity → notify() triggers the activity subscriber in
            // App.js which re-renders. No manual refresh needed here.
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
  // First tick runs after a short delay so the UI has a chance to mount.
  setTimeout(tick, 250);

  return {
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
