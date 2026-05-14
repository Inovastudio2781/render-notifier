// Discord webhook adapter
// API reference (re-read 2026-05):
//   https://discord.com/developers/docs/resources/webhook#execute-webhook
//
// Endpoint: POST {webhook_url}
// Body: JSON. Either { content: "..." } or { embeds: [...] }. Max content
// length 2000. We use a single embed for richer formatting.

import { fetchWithTimeout } from "./_http.js";

const DISCORD_OK_COLOR = 0x4ADE80;  // green
const DISCORD_ERR_COLOR = 0xF87171; // red

export async function sendDiscord(message, config) {
  const webhook = (config && config.webhook) ? String(config.webhook).trim() : "";
  if (!webhook) {
    return { ok: false, error: "Discord webhook URL is empty" };
  }
  if (!/^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\//.test(webhook)) {
    return { ok: false, error: "Webhook URL does not look like a Discord webhook" };
  }
  const isError = message.metadata && message.metadata.ok === false;
  const payload = {
    username: "Axis Render Notifier",
    embeds: [
      {
        title: trunc(message.title, 256),
        description: trunc(message.body, 4000),
        color: isError ? DISCORD_ERR_COLOR : DISCORD_OK_COLOR,
        timestamp: new Date().toISOString(),
        footer: { text: "axis · render notifier" },
      },
    ],
  };
  try {
    const res = await fetchWithTimeout(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return { ok: false, error: `Discord HTTP ${res.status}: ${trunc(text, 200)}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errMsg(err) };
  }
}

function trunc(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
function errMsg(err) { return (err && err.message) || String(err); }
