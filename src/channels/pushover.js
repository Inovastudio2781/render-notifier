// Pushover adapter
// API reference (re-read 2026-05): https://pushover.net/api
//
// Endpoint: POST https://api.pushover.net/1/messages.json
// Required form params: token (application API token), user (user/group key),
// message. Optional: title, priority, sound, url, etc.
// Content-Type: application/x-www-form-urlencoded.

import { fetchWithTimeout } from "./_http.js";

export async function sendPushover(message, config) {
  const token = (config && config.token) ? String(config.token).trim() : "";
  const user  = (config && config.user)  ? String(config.user).trim()  : "";
  if (!token || !user) {
    return { ok: false, error: "Pushover token and user key are required" };
  }
  const params = new URLSearchParams();
  params.set("token", token);
  params.set("user", user);
  params.set("title", message.title || "Axis Render Notifier");
  params.set("message", message.body || "");
  if (message.metadata && message.metadata.ok === false) {
    params.set("priority", "1"); // high
  }

  try {
    const res = await fetchWithTimeout("https://api.pushover.net/1/messages.json", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const text = await res.text().catch(() => "");
    if (!res.ok) {
      return { ok: false, error: `Pushover HTTP ${res.status}: ${trim(text)}` };
    }
    // Pushover returns { status: 1 } on success.
    let json = null;
    try { json = JSON.parse(text); } catch (_) { /* ignore */ }
    if (json && json.status === 1) return { ok: true };
    return { ok: false, error: `Pushover error: ${trim(text)}` };
  } catch (err) {
    return { ok: false, error: errMsg(err) };
  }
}

function trim(s) { return (s || "").slice(0, 240); }
function errMsg(err) { return (err && err.message) || String(err); }
