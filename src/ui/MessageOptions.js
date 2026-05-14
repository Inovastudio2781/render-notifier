// MessageOptions — three toggles: render duration, file path, file size.
// "thumbnail" is intentionally omitted in v1 because reliable frame
// extraction across AE's many output formats is too much work for v1
// (codec coverage, color management, large-file overhead). See
// BUILD.md → "v1.1 ideas".

import { el } from "./dom.js";

export function MessageOptions({ state, actions }) {
  const m = state.settings.message;
  const opts = [
    { key: "includeDuration", label: "Render duration" },
    { key: "includeFilePath", label: "File path" },
    { key: "includeFileSize", label: "File size" },
  ];
  return el("section", { class: "section" }, [
    el("div", { class: "section-label" }, "include in message"),
    ...opts.map((o) => el("div", { class: "option-row" }, [
      el("span", { class: "option-label" }, o.label),
      el("div", {
        class: `toggle ${m[o.key] ? "on" : ""}`,
        role: "switch",
        "aria-checked": m[o.key] ? "true" : "false",
        tabindex: "0",
        onClick: () => actions.setMessageOption(o.key, !m[o.key]),
        onKeydown: (e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            actions.setMessageOption(o.key, !m[o.key]);
          }
        },
      }),
    ])),
  ]);
}
