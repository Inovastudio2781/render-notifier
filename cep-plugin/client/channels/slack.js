// Slack incoming-webhook adapter
// API reference (re-read 2026-05):
//   https://api.slack.com/messaging/webhooks
//   https://api.slack.com/reference/messaging/payload
//
// Endpoint: POST {webhook_url}
// Body: JSON. Minimal payload is { text: "..." }. We use blocks for nicer
// formatting when supported (Slack falls back to text for older clients).

import { fetchWithTimeout } from "./_http.js";

export async function sendSlack(message, config) {
  const webhook = (config && config.webhook) ? String(config.webhook).trim() : "";
  if (!webhook) {
    return { ok: false, error: "Slack webhook URL is empty" };
  }
  if (!/^https:\/\/hooks\.slack\.com\//.test(webhook)) {
    return { ok: false, error: "Webhook URL does not look like a Slack webhook" };
  }
  const text = `*${escape(message.title || "")}*\n${escape(message.body || "")}`;
  const payload = {
    text,
    blocks: [
      {
        type: "section",
        text: { type: "mrkdwn", text: `*${escape(message.title || "")}*` },
      },
      {
        type: "section",
        text: { type: "mrkdwn", text: trunc(escape(message.body || ""), 2900) || " " },
      },
      {
        type: "context",
        elements: [{ type: "mrkdwn", text: "axis · render notifier" }],
      },
    ],
  };
  try {
    const res = await fetchWithTimeout(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const responseText = await res.text().catch(() => "");
    if (!res.ok) {
      return { ok: false, error: `Slack HTTP ${res.status}: ${trunc(responseText, 200)}` };
    }
    if (responseText.trim() !== "ok") {
      return { ok: false, error: `Slack response: ${trunc(responseText, 200)}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errMsg(err) };
  }
}

function escape(s) { return String(s || "").replace(/[<>&]/g, (c) => ({"<":"&lt;",">":"&gt;","&":"&amp;"}[c])); }
function trunc(s, n) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }
function errMsg(err) { return (err && err.message) || String(err); }
