# Axis Render Notifier

A small, focused After Effects panel that watches your render queue and pings you on the channel of your choice when a render finishes — so you can leave the machine alone and trust that you'll hear back.

The plugin can notify you per render queue item, or once when the entire queue finishes. It supports five channels out of the box: ntfy.sh, Pushover, Discord, Slack, and Telegram. Email is planned for v1.1.

---

## Install

You need **After Effects 24.0 or newer**. Full guide: [INSTALL.md](./INSTALL.md).

**Recommended (end users):** double-click the macOS installer.

```sh
npm run installer        # builds dist/AxisRenderNotifier-1.0.0.pkg
open dist/AxisRenderNotifier-*.pkg
# Welcome → License → Install → Done. No admin password.
# Then in AE: Window → Extensions (UXP) → Axis Render Notifier
```

**For developers:**

```sh
npm run install-dev      # symlinks repo into Adobe's UXP plugins folder
# then: open UDT → Add Plugin → manifest.json → Load
```

Health check anytime: `npm run doctor`.

---

## Setup walkthrough — channel by channel

You only need to configure the channels you want to use. Tap **configure** on any channel card to expand its settings.

### ntfy.sh (no account needed)

1. Pick any unguessable string for your topic — for example `axis-renders-7f9a2c1d3b`. Keep it private; anyone who knows the topic can publish to it.
2. Install the [ntfy app](https://ntfy.sh/) on your phone.
3. In the app, tap **Subscribe to topic** and enter the same string.
4. In Axis Render Notifier, paste the topic into the ntfy card and toggle the channel on.

> Default server is `ntfy.sh`. If you self-host, the topic field accepts a full URL like `https://ntfy.example.com/axis-renders`.

### Pushover

1. Go to [pushover.net](https://pushover.net/) and sign in.
2. Your **user key** is shown at the top right of the dashboard.
3. Scroll to **Your Applications** → **Create an Application/API Token**. Give it a name like "Axis Render Notifier" and grab the **API token**.
4. Paste both values into the Pushover card and toggle on.

### Discord webhook

1. Open the Discord server you want notifications in.
2. Right-click the channel → **Edit Channel** → **Integrations** → **Webhooks** → **New Webhook**.
3. Set a name, optionally an avatar, and **Copy Webhook URL**.
4. Paste the URL into the Discord card and toggle on.

### Slack incoming webhook

1. Visit [api.slack.com/apps](https://api.slack.com/apps) and click **Create New App** → **From scratch**.
2. Pick a workspace.
3. From the app's settings, click **Incoming Webhooks** and turn the toggle on.
4. Click **Add New Webhook to Workspace**, pick a channel, and copy the URL.
5. Paste the URL into the Slack card and toggle on.

### Telegram bot

1. In Telegram, message [@BotFather](https://t.me/BotFather).
2. Send `/newbot`, follow the prompts, and copy the **HTTP API token** at the end (looks like `1234567890:ABCdef-GhIjKl…`).
3. Send your new bot a quick message ("hi") so it knows about you.
4. In a browser, open `https://api.telegram.org/bot<TOKEN>/getUpdates` (replace `<TOKEN>`). In the JSON response, find `"chat":{"id":...}` — that number is your **chat id**.
5. Paste the bot token and chat id into the Telegram card and toggle on.

### Email

Email is currently locked off in the panel and tagged **v1.1**. See `BUILD.md` for the technical reason and roadmap.

---

## Notification mode

- **Each render finishes** — fires immediately when an individual render queue item flips to *DONE* or to *ERR_STOPPED*. User-cancelled items (*USER_STOPPED*) are silently ignored.
- **Entire queue finishes** — fires once when the whole queue has stopped rendering, summarizing every item that finished or errored during that session.

Pick the mode that suits the way you batch — the choice persists across sessions.

## Include in message

Toggle what's attached to each notification:
- **Render duration** — total time from when the item entered RENDERING.
- **File path** — the absolute output path on disk.
- **File size** — size of the output file (off by default to avoid stat'ing huge files).

## Send test notification

The big primary button below the message options runs a fake notification through every channel you've enabled. Each channel gets its own line in the result — green for sent, red for failed with the error reason. Use this any time you change credentials.

## Recent activity

The bottom of the panel shows the last 10 dispatches. Green dot = all enabled channels accepted; yellow = some accepted, some failed; red = none accepted.

The full log keeps the last 50 entries on disk and is cleared on uninstall.

---

## Privacy

Your credentials never leave your machine. The plugin only contacts the notification services you configure, and only with the messages it sends. There is no telemetry, no analytics, and no third-party tracking. The complete list of network domains the plugin is allowed to reach is in `manifest.json` under `requiredPermissions.network.domains`.

---

## Troubleshooting

**The panel says "Not configured" even though I enabled a channel.**
You enabled a channel but haven't filled in its credentials. Open the **configure** form on that channel card and complete the required fields.

**Test notification: ntfy says "sent" but nothing on my phone.**
Make sure you're subscribed to the *exact* same topic on the phone. The topic is case-sensitive and ntfy doesn't tell you when no one is listening.

**Pushover returns `Pushover error: status: 0`.**
Either the application token or the user key is wrong, or the application has been disabled in your Pushover dashboard. Double-check both values.

**Discord webhook returns HTTP 401 / 404.**
The webhook was deleted, or you copied the wrong URL. In Discord, go back to the integration settings and copy a fresh URL.

**Telegram says "Forbidden: bot was blocked by the user".**
You need to send your bot a message before it can message you. Open Telegram, find your bot by username, and send it any text.

**Slack returns `invalid_payload` or HTTP 403.**
The most common cause is a webhook URL that has been disabled. Visit your Slack app's *Incoming Webhooks* page and re-enable or recreate the webhook.

**Renders finish but I never get a notification.**
Check three things in order: (1) the panel says "Listening" while AE is rendering — if it says "Idle", the plugin can't see the render queue (an AE permissions issue, see BUILD.md); (2) at least one channel is enabled (toggle is bright orange when on); (3) the **Send test notification** button works for that channel.

**The panel doesn't open.**
After Effects must be 24.0 or newer. Open `Help → System Info` and check the version. Older versions don't support UXP panels.

---

## Changelog

### v1.0.0
- Initial release. ntfy.sh, Pushover, Discord, Slack, Telegram channels.
- Each-item and entire-queue notification modes.
- Persistent settings, last-50 activity log.
- Test-notification button.

### v1.1 (planned)
- Email channel.
- Custom rich payloads per channel.
- Optional thumbnail attachment for renders that produce a single still.
