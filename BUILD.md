# BUILD.md — Axis Render Notifier (developer guide)

This is a UXP panel for After Effects 24.0+. Vanilla JavaScript, ES modules, no build step. Read this before touching the source.

---

## Build & load (development)

There is no build step. The repo can be loaded directly into AE via the Adobe UXP Developer Tool.

```
Adobe UXP Developer Tool → Add Plugin → choose this folder's manifest.json
                        → Load → switch to AE → Window → Extensions (UXP) → Axis Render Notifier
```

If you change a source file, click **Reload** in the UXP Developer Tool to push the new code into AE without restarting the host.

## Package as .ccx for distribution

The Adobe UXP Developer Tool has a built-in **Package** action that produces a signed `.ccx` from the same folder used for development. You can also use the `uxp` CLI:

```sh
# from anywhere
npx @adobe/uxp-tooling@latest package /path/to/axis-render-notifier
```

This emits `axis-render-notifier-<version>.ccx` next to the project. End users install the `.ccx` by double-clicking it (Creative Cloud desktop handles the install).

---

## Architecture (one page)

```
manifest.json                    UXP manifest v5; declares panel entrypoint,
                                 host (AEFT 24.0+), network domains.
icons/                           Placeholder axis-cross icons (24/48/96, 1× and 2×).
src/
  index.html                     Panel shell — single root <main id="root">.
  index.js                       Bootstrap: load settings + activity, mount UI,
                                 start render-queue watcher.
  styles.css                     Design tokens + components. Single source of
                                 truth for the brand — MXM-inspired: bold red
                                 lockup, monogram channel tiles, uppercase mono
                                 labels, panel rim-glow. Accent is exposed as
                                 the CSS variable --accent (see "Accent swap").
  ui/                            Pure render functions returning DOM nodes.
                                 App.js owns the in-memory state. Each child
                                 component takes a small ctx { state, actions }
                                 and is re-rendered on state change.
    App.js                         state container + render loop
    dom.js                         tiny el() helper, gear icon SVG path
    Header.js                      logo + wordmark + gear
    StatusStrip.js                 listening/idle/paused/unconfigured + queue count
    ModeSelector.js                radio: each / queue
    ChannelsList.js, ChannelCard.js  six channels with inline configure forms
    MessageOptions.js              three include-toggles
    TestButton.js                  primary CTA + per-channel result rows
    ActivityFeed.js                last 10 entries; empty state included
  core/
    logger.js                    info/warn/error wrapper; respects __AXIS_DEBUG__
    settings.js                  load/save settings.json with atomic write
    activityLog.js               in-memory + persisted log (cap 50)
    messageBuilder.js            buildItemMessage / buildQueueMessage / buildTestMessage
    renderQueueWatcher.js        2-second poll + pure reducer over RQ status
                                 transitions. ExtendScript bridge inside.
  channels/
    _http.js                     fetchWithTimeout (10s default, AbortController)
    index.js                     dispatcher; runs all enabled channels in
                                 parallel and never throws
    ntfy.js, pushover.js, discord.js, slack.js, telegram.js, email.js
                                 each exports `async send(message, config)`
test/
  watcher.test.mjs               Node test for the render-queue reducer
  test-ntfy-real.mjs             one-shot real ntfy.sh dispatch (uses topic
                                 from AXIS_NTFY_TEST_TOPIC env var)
```

### State flow

`index.js` → `mountApp()` builds the in-memory state and renders the tree once. User actions (toggling a channel, editing a credential, picking a mode, hitting *Send test*) call into `actions.*` on `App.js`, which mutates state, persists where needed, and triggers a full re-render. There is no virtual DOM — `replaceChildren()` swaps the panel contents on every change. At this complexity, that's faster to reason about than a diffing layer.

The render-queue watcher (`core/renderQueueWatcher.js`) polls AE every 2s. The fetch-and-parse step is in an `evalScript` IIFE; the *transition logic* is the pure `reduce(prev, items, mode)` function, which is unit-tested with synthesized snapshots.

### Why no framework?

UXP supports React, but the panel is small (~10 components, no async UI besides one button) and a build step would mean another moving part for users running this from the UXP Developer Tool. Vanilla ES modules + a 30-line `el()` helper keeps the surface area honest. If the panel grows past ~25 components or starts doing complex async UI, swapping to React is a one-evening migration.

---

## Accent color swap

The single brand color lives in `src/styles.css`:

```css
:root {
  --accent: #E5383B;        /* main brand red */
  --accent-deep: #B41F22;   /* hover/pressed shade for the CTA gradient */
  --accent-soft: rgba(229, 56, 59, 0.14);  /* subtle fill / pulse */
  --accent-glow: rgba(229, 56, 59, 0.22);  /* rim shadow + text glow */
}
```

The visual language is "precision tooling" with a single saturated red, modeled
on the MXM plugin lockup: bold uppercase wordmark, monogram glyph tiles for each
channel, soft red rim-glow on the panel container, and uppercase mono labels.

`--accent` is used everywhere the brand is meant to be felt:

- AXIS wordmark in the header (large, with text-shadow glow)
- Status dot when listening (with CSS pulse animation)
- Selected radio row (border + glow + filled inner dot)
- Channel card glow border + monogram glyph fill when the channel is enabled
- Active toggle track and thumb glow
- "Configure"/"close" links on each channel card
- Focus rings on configure-form inputs
- Primary CTA gradient (linear-gradient of `--accent` to `--accent-deep`)
- Panel container box-shadow rim

Swap `--accent` (and the three derived rgba variants) and the entire panel
re-themes consistently. The four derived tokens kept together preserve the
glow/pulse depth — if you only swap the hex string, you should also update
the rgba components in `--accent-soft` and `--accent-glow` so the soft
washes match.

---

## Render queue watcher — how it knows what changed

`reduce(prev, items, mode)` is the heart of the watcher. It compares the previous snapshot of items keyed by `id` against the latest, classifies each transition, and emits an event:

| Transition | Emit |
| --- | --- |
| `QUEUED`/`RENDERING` → `DONE` | item-finish (success) |
| `QUEUED`/`RENDERING` → `ERR_STOPPED` | item-finish (error) |
| anything → `USER_STOPPED` | nothing (user cancelled) |
| no items rendering & session has finished events | queue-finish (queue mode only) |

A "session" tracks contiguous render activity for queue-mode notifications. It begins when at least one item enters `RENDERING` and ends when no items are `QUEUED` or `RENDERING`. The reducer accumulates finish events during the session, then emits one queue-finish event at the end.

The first poll on startup is a *seed* — it captures the current state without firing events, so re-opening the panel in the middle of a render doesn't re-notify on items that already finished.

---

## Visual language — "precision tooling, single accent"

The panel is dark + monochrome with one saturated red used liberally for brand
presence (wordmark, monogram tiles, glow rims) and *exclusively* for action
states (active toggle, primary CTA, configure links, listening pulse). All
labels are uppercase mono with wide letter-spacing; body text is system-ui;
the wordmark is the heaviest weight available in the display stack.

If you grow the panel beyond v1 (more sections, more controls), keep these
rules to stay coherent:

- Section labels: `font-mono`, 10px, `letter-spacing: 0.18em`, uppercase,
  color `--text-secondary`.
- Section content: padded `0 16px`, no extra background.
- Cards: `--surface-1` background, `0.5px solid --rule` border, `--radius-card`.
- Active states: a `0.5px solid --accent` border + a soft `--accent-glow`
  outer shadow. Don't fill cards with accent color — keep accent for accents.
- Buttons: primary uses the gradient + glow; secondary is a pill with a
  thin `--rule-strong` border and `--text-secondary` label.

## Intentional v1 omissions

### Email channel

UXP's network sandbox exposes `fetch` over HTTPS to whitelisted hosts only. Raw SMTP needs a TCP socket and Node's `net` module — neither is available in UXP. The clean alternatives:

1. **Transactional HTTP API** (Resend, Postmark, Mailgun). Each requires the user to hold an API key in another service. That's substantively a new channel adapter, not "email".
2. **Local relay outside the plugin**. Adds an install step and breaks the "credentials never leave the panel folder" privacy promise.

Neither shortcut is worth shipping in v1. The toggle is locked off in the UI and the card displays "v1.1 — coming soon". `email.js` returns a clear error so the dispatcher records the reason.

### Render thumbnails

The spec called this out as deliberately omitted. Reasons:

- AE outputs span PNG sequences, ProRes/H.264 movies, EXR, layered TIFFs. Reliably extracting "the last frame" needs codec-aware tooling that isn't in the panel.
- Color management would surprise users — embedded ICC profiles, color spaces beyond sRGB.
- Large outputs (4K ProRes 4444, RAW EXR sequences) are slow to read and turn the panel into an I/O bottleneck.

A v1.1 implementation would target a narrow path (only fire when output is a single sRGB still ≤ 25 MB) rather than try to handle the full surface.

---

## v1.1 ideas (off the spec)

These are noted to keep them out of v1, not as commitments:

- **Email** via a transactional HTTP API (Resend default, with an "advanced" panel for custom SMTP relays once UXP adds raw socket support).
- **Single-still thumbnail** attached to Discord/Slack/Telegram messages (size-gated).
- **Custom message templates** per channel using a small handlebars-like syntax.
- **Per-channel routing** — e.g. fire ntfy on each item, fire Slack only on errors, fire Discord only on queue completion.
- **Sound packs** for Pushover (custom alert sounds per render outcome).
- **Quiet hours** — suppress notifications during a configurable window.

---

## Static checks

```sh
node --experimental-vm-modules test/watcher.test.mjs
```

The watcher reducer is the only logic with non-trivial behavior; the rest is small enough to be obviously correct. If you add new state to `reduce()`, add a test next to it.

There is also a one-shot real-network test:

```sh
AXIS_NTFY_TEST_TOPIC="axis-test-XXXX" node test/test-ntfy-real.mjs
```

This sends a single notification through the actual ntfy.sh public service. Useful for verifying the `_http.js` + `ntfy.js` stack works against a real endpoint outside the AE host.

---

## File-system layout for settings & activity

Both files live in the plugin's data folder, the path of which UXP exposes through `localFileSystem.getDataFolder()`. The folder is automatically scoped per-host, per-plugin, so settings won't leak across hosts.

- `settings.json` — current user settings; schema versioned.
- `activity.json` — last 50 dispatches; oldest dropped.

Both are written *atomically*: the new content is written to a `.tmp` file in the same folder, the old file is deleted, then the temp file is renamed to the target. A power loss mid-write leaves the previous file intact rather than corrupting it.

---

## License & attribution

Code copyright Axis. Channel APIs are owned by their respective services; URLs are cited at the top of each adapter file.
