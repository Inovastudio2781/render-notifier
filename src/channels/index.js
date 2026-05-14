// Channel dispatcher. Calls each enabled channel in parallel, collects
// per-channel results, and never throws — failures from one channel must
// not prevent others from being attempted.

import { sendNtfy } from "./ntfy.js";
import { sendPushover } from "./pushover.js";
import { sendDiscord } from "./discord.js";
import { sendSlack } from "./slack.js";
import { sendTelegram } from "./telegram.js";
import { sendEmail } from "./email.js";

export const CHANNELS = [
  { key: "ntfy",     label: "ntfy.sh",  send: sendNtfy },
  { key: "pushover", label: "Pushover", send: sendPushover },
  { key: "discord",  label: "Discord",  send: sendDiscord },
  { key: "slack",    label: "Slack",    send: sendSlack },
  { key: "telegram", label: "Telegram", send: sendTelegram },
  { key: "email",    label: "Email",    send: sendEmail },
];

export async function dispatchAll(message, settings) {
  const enabled = CHANNELS.filter(
    (c) => settings.channels?.[c.key]?.enabled === true,
  );

  const results = await Promise.all(
    enabled.map(async (c) => {
      try {
        const r = await c.send(message, settings.channels[c.key]);
        return { key: c.key, label: c.label, ok: !!r.ok, error: r.error || null };
      } catch (err) {
        return {
          key: c.key,
          label: c.label,
          ok: false,
          error: (err && err.message) || String(err),
        };
      }
    }),
  );

  return {
    results,
    allOk: results.length > 0 && results.every((r) => r.ok),
    anyOk: results.some((r) => r.ok),
  };
}

// Test dispatch — same shape as a real one, but always runs against ALL
// enabled channels so the user can verify each setup.
export async function dispatchTest(testMessage, settings) {
  return dispatchAll(testMessage, settings);
}
