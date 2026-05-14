// ChannelCard — name, masked status, "configure" link, toggle, and a small
// glyph tile on the left. The glyph block lights up in accent when the
// channel is enabled, like the active tiles in the MXM reference.
// When expanded, an inline form lets the user edit credentials.

import { el } from "./dom.js";
import { maskCredential } from "../core/settings.js";

const GLYPHS = {
  ntfy:     "n",
  pushover: "p",
  discord:  "d",
  slack:    "s",
  telegram: "t",
  email:    "@",
};

export function ChannelCard(ctx, channel) {
  const { state, actions } = ctx;
  const cfg = state.settings.channels[channel.key] || {};
  const expanded = !!state.expanded[channel.key];
  const isEmail = channel.key === "email";
  const enabled = !!cfg.enabled;

  return el("div", {
    class: `channel-card ${enabled ? "enabled" : ""}`,
    dataset: { channel: channel.key },
  }, [
    el("div", { class: "channel-row" }, [
      el("div", { class: "channel-glyph", "aria-hidden": "true" }, GLYPHS[channel.key] || "?"),
      el("div", { class: "channel-info" }, [
        el("div", { class: "channel-name" }, channel.label),
        el("div", { class: `channel-status ${isEmail ? "disabled-tag" : ""}` },
          isEmail ? "v1.1 · soon" : describe(channel.key, cfg)
        ),
      ]),
      isEmail
        ? null
        : el("button", {
            class: "configure-link",
            onClick: () => actions.toggleConfigure(channel.key),
          }, expanded ? "close" : "configure"),
      el("div", {
        class: `toggle ${enabled ? "on" : ""} ${isEmail ? "disabled" : ""}`,
        role: "switch",
        "aria-checked": enabled ? "true" : "false",
        "aria-disabled": isEmail ? "true" : "false",
        tabindex: "0",
        onClick: () => !isEmail && actions.setChannelEnabled(channel.key, !enabled),
        onKeydown: (e) => {
          if (isEmail) return;
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            actions.setChannelEnabled(channel.key, !enabled);
          }
        },
      }),
    ]),
    expanded && !isEmail ? configureForm(channel.key, cfg, actions) : null,
  ]);
}

function describe(key, cfg) {
  if (!cfg) return "Not configured";
  switch (key) {
    case "ntfy":
      return cfg.topic ? `topic · ${cfg.topic}` : "Not configured";
    case "pushover":
      return cfg.token && cfg.user
        ? `token ${maskCredential(cfg.token)} · user ${maskCredential(cfg.user)}`
        : "Not configured";
    case "discord":
      return cfg.webhook ? `webhook · ${shortUrl(cfg.webhook)}` : "Not configured";
    case "slack":
      return cfg.webhook ? `webhook · ${shortUrl(cfg.webhook)}` : "Not configured";
    case "telegram":
      return cfg.botToken && cfg.chatId
        ? `bot ${maskCredential(cfg.botToken)} · chat ${cfg.chatId}`
        : "Not configured";
    default:
      return "Not configured";
  }
}

function shortUrl(url) {
  try {
    const u = new URL(url);
    const tail = u.pathname.split("/").filter(Boolean).slice(-1)[0] || "";
    return `${u.host}/…/${tail.slice(0, 6)}…`;
  } catch (_) {
    return "(set)";
  }
}

function configureForm(key, cfg, actions) {
  switch (key) {
    case "ntfy":
      return form([
        field("topic", "axis-renders-abc123", cfg.topic || "", (v) => actions.setChannelConfig(key, { topic: v.trim() }), {
          hint: "Pick any unguessable string. The topic is your secret — anyone who knows it can publish to your phone. Default server: ntfy.sh.",
        }),
      ]);
    case "pushover":
      return form([
        field("application token", "azGDORePK8gMaC0QOYAMyEEuzJnyUi", cfg.token || "", (v) => actions.setChannelConfig(key, { token: v.trim() }), {
          hint: "From pushover.net → Create New Application.",
          password: true,
        }),
        field("user key",          "uQiRzpo4DXghDmr9QzzfQu27cmVRsG", cfg.user  || "", (v) => actions.setChannelConfig(key, { user:  v.trim() }), {
          hint: "Shown at the top of your Pushover dashboard.",
          password: true,
        }),
      ]);
    case "discord":
      return form([
        field("webhook url", "https://discord.com/api/webhooks/…", cfg.webhook || "", (v) => actions.setChannelConfig(key, { webhook: v.trim() }), {
          hint: "Server settings → Integrations → Webhooks → New webhook → Copy URL.",
          password: true,
        }),
      ]);
    case "slack":
      return form([
        field("webhook url", "https://hooks.slack.com/services/…", cfg.webhook || "", (v) => actions.setChannelConfig(key, { webhook: v.trim() }), {
          hint: "Slack → Apps → Incoming Webhooks → Add to a channel → Copy URL.",
          password: true,
        }),
      ]);
    case "telegram":
      return form([
        field("bot token", "1234567890:ABCdef-…", cfg.botToken || "", (v) => actions.setChannelConfig(key, { botToken: v.trim() }), {
          hint: "Talk to @BotFather → /newbot → copy the token.",
          password: true,
        }),
        field("chat id",   "123456789",          cfg.chatId   || "", (v) => actions.setChannelConfig(key, { chatId:   v.trim() }), {
          hint: "Send your bot a message, then visit api.telegram.org/bot<token>/getUpdates to find your chat id.",
        }),
      ]);
    default:
      return el("div");
  }
}

function form(children) {
  return el("div", { class: "configure-form" }, children);
}

function field(label, placeholder, value, onChange, opts = {}) {
  let timer = null;
  return el("label", { class: "field" }, [
    el("span", { class: "field-label" }, label),
    el("input", {
      type: opts.password ? "password" : "text",
      placeholder,
      value,
      autocomplete: "off",
      spellcheck: "false",
      onInput: (e) => {
        const v = e.target.value;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => onChange(v), 250);
      },
    }),
    opts.hint ? el("span", { class: "field-hint" }, opts.hint) : null,
  ]);
}
