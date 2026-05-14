// ModeSelector — two radio rows: "Each render finishes" vs "Entire queue
// finishes". Persists immediately on change.

import { el } from "./dom.js";

export function ModeSelector({ state, actions }) {
  const mode = state.settings.notificationMode;
  const opts = [
    { key: "each",  label: "Each render finishes" },
    { key: "queue", label: "Entire queue finishes" },
  ];
  return el("section", { class: "section" }, [
    el("div", { class: "section-label" }, "notify when"),
    el("div", { class: "radio-group", role: "radiogroup" },
      opts.map((o) => el("button", {
        class: `radio-row ${mode === o.key ? "selected" : ""}`,
        role: "radio",
        "aria-checked": mode === o.key ? "true" : "false",
        onClick: () => actions.setMode(o.key),
      }, [
        el("span", { class: "radio-circle", "aria-hidden": "true" }),
        el("span", { class: "radio-label" }, o.label),
      ]))
    ),
  ]);
}
