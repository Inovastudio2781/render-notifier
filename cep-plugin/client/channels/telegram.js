// Telegram bot adapter
// API reference (re-read 2026-05): https://core.telegram.org/bots/api#sendmessage
//
// Endpoint: POST https://api.telegram.org/bot{TOKEN}/sendMessage
// JSON body: { chat_id, text, parse_mode? }
// parse_mode "Markdown" supports basic markdown; "MarkdownV2" requires
// escaping additional characters. We use "Markdown" for compatibility and
// strip the few characters that break it.

import { fetchWithTimeout } from "./_http.js";

export async function sendTelegram(message, config) {
  const token = (config && config.botToken) ? String(config.botToken).trim() : "";
  const chatId = (config && config.chatId) ? String(config.chatId).trim() : "";
  if (!token || !chatId) {
    return { ok: false, error: "Telegram bot token and chat ID are required" };
  }
  if (!/^\d+:[A-Za-z0-9_-]+$/.test(token)) {
    return { ok: false, error: "Bot token format looks invalid" };
  }
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const messageText = `*${mdEscape(message.title || "")}*\n\n${mdEscape(message.body || "")}`;
  const payload = {
    chat_id: chatId,
    text: messageText,
    parse_mode: "Markdown",
    disable_web_page_preview: true,
  };
  try {
    const res = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const responseText = await res.text().catch(() => "");
    if (!res.ok) {
      return { ok: false, error: `Telegram HTTP ${res.status}: ${trunc(responseText, 200)}` };
    }
    let json = null;
    try { json = JSON.parse(responseText); } catch (_) { /* ignore */ }
    if (json && json.ok === true) return { ok: true };
    return { ok: false, error: `Telegram error: ${trunc(responseText, 200)}` };
  } catch (err) {
    return { ok: false, error: errMsg(err) };
  }
}

// Strip characters that confuse Telegram's classic "Markdown" parser.
function mdEscape(s) {
  return String(s || "").replace(/[`_*[\]]/g, "");
}
function trunc(s, n) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }
function errMsg(err) { return (err && err.message) || String(err); }
