// StatusStrip — colored dot + label + queue count.
// States: "Listening" (active accent dot, pulsing), "Idle" (muted dot),
// "Paused" (yellow), "Not configured" (muted dot, no channels enabled).

import { el } from "./dom.js";

export function StatusStrip({ state }) {
  const { rendering, queueCount } = state.live;
  // "configured" is derived from settings so it updates instantly when the
  // user toggles a channel, instead of waiting for the next watcher poll.
  const configured = Object.values(state.settings.channels || {}).some(
    (c) => c && c.enabled === true,
  );

  let dotClass, label;
  if (!configured) {
    dotClass = "unconfigured";
    label = "Not configured";
  } else if (rendering) {
    dotClass = "listening";
    label = "Listening";
  } else if (queueCount > 0) {
    dotClass = "listening";
    label = "Listening";
  } else {
    dotClass = "idle";
    label = "Idle";
  }

  const meta = queueCount > 0
    ? `${queueCount} ${queueCount === 1 ? "item" : "items"}`
    : "queue empty";

  return el("section", { class: "status-strip", "aria-live": "polite" }, [
    el("span", { class: `status-dot ${dotClass}` }),
    el("span", { class: "status-text" }, label),
    el("span", { class: "status-meta" }, meta),
  ]);
}
