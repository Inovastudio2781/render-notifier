// Header — MXM-inspired brand lockup. Large AXIS wordmark in accent,
// uppercase mono micro-tag in the top-left, hamburger-style menu top-right.
//
// To replace the wordmark with a custom logo, swap the .header-wordmark
// element for an <img> or SVG and remove the text node.

import { el } from "./dom.js";

export function Header(_ctx) {
  return el("header", { class: "header" }, [
    el("div", { class: "header-tag-row" }, [
      el("span", { class: "dot" }),
      el("span", { class: "header-tag" }, "axis · 01"),
    ]),
    el("button", {
      class: "header-menu",
      title: "Settings",
      "aria-label": "Settings",
      onClick: () => {
        const channels = document.querySelector('[data-section="channels"]');
        if (channels) channels.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    }, [hamburgerIcon()]),
    el("div", { class: "header-brand" }, [
      el("div", { class: "header-wordmark" }, "AXIS"),
      el("div", { class: "header-meta" }, "render notifier"),
    ]),
  ]);
}

function hamburgerIcon() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.6");
  svg.setAttribute("stroke-linecap", "round");
  for (const y of [7, 12, 17]) {
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", "4");
    line.setAttribute("x2", "20");
    line.setAttribute("y1", String(y));
    line.setAttribute("y2", String(y));
    svg.appendChild(line);
  }
  return svg;
}
