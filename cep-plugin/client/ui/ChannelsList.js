// ChannelsList — six cards: ntfy.sh, Pushover, Discord, Slack, Telegram,
// Email. Email is locked off (v1.1).

import { el } from "./dom.js";
import { ChannelCard } from "./ChannelCard.js";

export function ChannelsList(ctx) {
  return el("section", { class: "section", dataset: { section: "channels" } }, [
    el("div", { class: "section-label" }, "channels"),
    el("div", { class: "channels-list" },
      ctx.channels.map((c) => ChannelCard(ctx, c))
    ),
  ]);
}
