// ntfy.sh adapter
// API reference (re-read 2026-05): https://docs.ntfy.sh/publish/
//
// Endpoint: POST https://ntfy.sh/{topic}
// Body: plain text message
// Headers: Title, Priority, Tags (comma-separated)
// Auth: none for the public service; a topic name acts as the secret. Users
// can host their own ntfy server and point the topic at it.

import { fetchWithTimeout } from "./_http.js";

export async function sendNtfy(message, config) {
  const topic = (config && config.topic) ? String(config.topic).trim() : "";
  if (!topic) {
    return { ok: false, error: "ntfy topic is empty" };
  }
  const isError = message.metadata && message.metadata.ok === false;
  const url = `https://ntfy.sh/${encodeURIComponent(topic)}`;
  try {
    const res = await fetchWithTimeout(url, {
      method: "POST",
      headers: {
        "Title": asciiHeader(message.title),
        "Priority": isError ? "high" : "default",
        "Tags": isError ? "x" : "white_check_mark",
      },
      body: message.body || "",
    });
    if (!res.ok) {
      return { ok: false, error: `ntfy HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errMsg(err) };
  }
}

function asciiHeader(s) {
  // ntfy parses headers as latin-1; strip non-printable to avoid 400s.
  return String(s || "").replace(/[^\x20-\x7E]/g, "?").slice(0, 200);
}
function errMsg(err) { return (err && err.message) || String(err); }
