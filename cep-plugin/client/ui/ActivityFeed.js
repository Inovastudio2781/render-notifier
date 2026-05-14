// ActivityFeed — last 10 entries. Each row: status dot (green/red/yellow),
// comp name in mono, time elapsed (e.g. "2m"). Empty state shows
// "no recent activity" in muted text.

import { el } from "./dom.js";

export function ActivityFeed({ state }) {
  const entries = (state.activity || []).slice(0, 10);
  return el("section", { class: "section" }, [
    el("div", { class: "section-label" }, "recent"),
    entries.length === 0
      ? el("div", { class: "activity-list" }, [
          el("div", { class: "activity-empty" }, "no recent activity"),
        ])
      : el("div", { class: "activity-list" }, entries.map(row)),
  ]);
}

function row(entry) {
  const dotClass = entry.status === "ok" ? "ok" : entry.status === "partial" ? "paused" : "err";
  return el("div", { class: "activity-row" }, [
    el("span", { class: `status-dot ${dotClass}` }),
    el("span", { class: "activity-comp", title: entry.comp }, entry.comp),
    el("span", { class: "activity-time" }, formatElapsed(entry.timestamp)),
  ]);
}

function formatElapsed(ts) {
  if (!ts) return "—";
  const diff = Math.max(0, Date.now() - ts);
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  return `${day}d`;
}
