// Root component. Owns the in-memory state (settings + activity + live UI
// state), wires up listeners, and renders the panel by composing the smaller
// components. Each component is a pure function that takes the current state
// and a small `actions` object, and returns a DOM node.

import { Header } from "./Header.js";
import { StatusStrip } from "./StatusStrip.js";
import { ModeSelector } from "./ModeSelector.js";
import { ChannelsList } from "./ChannelsList.js";
import { MessageOptions } from "./MessageOptions.js";
import { TestButton } from "./TestButton.js";
import { ActivityFeed } from "./ActivityFeed.js";
import { saveSettings } from "../core/settings.js";
import { appendActivity, subscribe as subscribeActivity } from "../core/activityLog.js";
import { dispatchTest } from "../channels/index.js";
import { buildTestMessage } from "../core/messageBuilder.js";
import { CHANNELS } from "../channels/index.js";
import { logger } from "../core/logger.js";

export function mountApp(root, { settings, activity }) {
  const state = {
    settings,
    activity: activity.slice(),
    live: {
      rendering: false,
      queueCount: 0,
    },
    testResults: null, // { results: [...], at: Date }
    expanded: {}, // channelKey -> boolean (configure form open)
  };

  function hasAnyChannelEnabled() {
    return Object.values(state.settings.channels || {}).some(
      (c) => c && c.enabled === true,
    );
  }

  const actions = {
    async setMode(mode) {
      state.settings.notificationMode = mode;
      state.settings = await saveSettings(state.settings);
      render();
    },
    async setChannelEnabled(key, enabled) {
      if (key === "email" && enabled) return; // locked off in v1
      const ch = state.settings.channels[key] || {};
      state.settings.channels[key] = { ...ch, enabled };
      state.settings = await saveSettings(state.settings);
      render();
    },
    async setChannelConfig(key, partial) {
      const ch = state.settings.channels[key] || {};
      state.settings.channels[key] = { ...ch, ...partial };
      state.settings = await saveSettings(state.settings);
      render();
    },
    async setMessageOption(key, value) {
      state.settings.message[key] = !!value;
      state.settings = await saveSettings(state.settings);
      render();
    },
    toggleConfigure(key) {
      state.expanded[key] = !state.expanded[key];
      render();
    },
    async runTest() {
      if (!hasAnyChannelEnabled()) return;
      state.testResults = { running: true, results: [], at: Date.now() };
      render();
      try {
        const msg = buildTestMessage();
        const out = await dispatchTest(msg, state.settings);
        state.testResults = { running: false, results: out.results, at: Date.now() };
        // appendActivity → notify() fires the activity subscriber, which
        // updates state.activity and re-renders. Don't double-render here.
        await appendActivity({
          comp: "Test_Comp",
          channels: out.results,
          status: out.allOk ? "ok" : (out.anyOk ? "partial" : "err"),
          error: out.allOk ? null : out.results.find((r) => !r.ok)?.error,
        });
      } catch (err) {
        logger.error("test dispatch failed", err);
        state.testResults = {
          running: false,
          results: [{ key: "_global", label: "Dispatch", ok: false, error: (err && err.message) || String(err) }],
          at: Date.now(),
        };
        render();
      }
    },
  };

  // Subscribe to background activity updates (from the watcher).
  subscribeActivity((entries) => {
    state.activity = entries;
    render();
  });

  function render() {
    root.replaceChildren();
    const ctx = { state, actions, channels: CHANNELS };
    root.appendChild(Header(ctx));
    root.appendChild(StatusStrip(ctx));
    root.appendChild(ModeSelector(ctx));
    root.appendChild(ChannelsList(ctx));
    root.appendChild(MessageOptions(ctx));
    root.appendChild(TestButton(ctx));
    root.appendChild(ActivityFeed(ctx));
  }

  render();

  return {
    getSettings: () => state.settings,
    hasAnyChannelEnabled,
    setLiveState(next) {
      const before = state.live;
      const merged = { ...before, ...next };
      if (
        merged.rendering === before.rendering &&
        merged.queueCount === before.queueCount
      ) {
        return;
      }
      state.live = merged;
      render();
    },
    rerender: render,
  };
}
