// TestButton — primary CTA, full-width, accent. Disabled if no channels are
// enabled. Shows inline per-channel results below.

import { el } from "./dom.js";

export function TestButton({ state, actions }) {
  const anyEnabled = Object.values(state.settings.channels || {}).some(
    (c) => c && c.enabled === true,
  );
  const tr = state.testResults;
  const running = tr && tr.running;

  const button = el("button", {
    class: "btn-primary",
    disabled: !anyEnabled || running,
    "aria-disabled": !anyEnabled || running ? "true" : "false",
    onClick: () => actions.runTest(),
  }, running ? "Sending…" : "Send test notification");

  const results = tr && !tr.running && Array.isArray(tr.results) && tr.results.length > 0
    ? el("div", { class: "test-results", role: "status" },
        tr.results.map((r) =>
          el("div", { class: `test-result-row ${r.ok ? "ok" : "err"}` }, [
            el("span", { class: "icon" }, r.ok ? "✓" : "✕"),
            el("span", { class: "label" }, r.label || r.key),
            el("span", { class: "detail" }, r.ok ? "sent" : (r.error || "failed")),
          ])
        )
      )
    : null;

  return el("section", { class: "section" }, [button, results].filter(Boolean));
}
