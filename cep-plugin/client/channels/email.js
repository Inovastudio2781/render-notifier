// Email adapter — DEFERRED to v1.1.
//
// Why deferred (decision documented in BUILD.md):
//   UXP's network layer exposes only `fetch` over HTTPS to whitelisted
//   domains in manifest.json. Raw SMTP requires a TCP socket, which UXP
//   doesn't provide; nodemailer cannot run because Node's `net` module is
//   not bundled. The clean alternatives are:
//     - Send via a transactional HTTP API (Resend, Postmark, Mailgun) —
//       requires the user to hold an API key in another service.
//     - Run a tiny local relay outside the plugin.
//   Both of these effectively reduce to "another HTTP channel" and are
//   better implemented as their own adapter in v1.1 with clear opt-in.
//
// For v1, the toggle is locked OFF in the UI and tagged "v1.1". Calling
// this function returns a clear error so the dispatcher records the
// reason in the activity log.

export async function sendEmail(_message, _config) {
  return {
    ok: false,
    error: "Email is not available in v1 (planned for v1.1 — see BUILD.md).",
  };
}
