# Install Axis Render Notifier

You need **After Effects 24.0 or newer**. UXP support landed cleanly in 24.0; older builds won't see the panel.

There are three ways to install. Most users want path A.

---

## A — Double-click the `.pkg` (recommended for end users)

The `dist/AxisRenderNotifier-1.0.0.pkg` is a standard macOS installer. Welcome → License → Install → Done. No terminal, no Adobe tooling. macOS will ask for your password once during install (standard for any `.pkg`).

### Steps

1. **Build it once** (or grab it from a release):
   ```sh
   npm run installer
   ```
   Output: `dist/AxisRenderNotifier-1.0.0.pkg`

2. **Double-click** the `.pkg` in Finder.

3. Walk through the installer:
   - **Introduction** — the welcome screen explains what gets installed.
   - **License** — MIT, click Agree.
   - **Installation type** — single component, click Install.
   - **macOS asks for your password** — standard authorization for any `.pkg`.
   - **Installation** — takes about a second; the postinstall script copies the plugin from staging to your home Library.
   - **Summary** — shows the next steps for opening the panel in AE.

4. **Launch After Effects** (24.0 or newer).

5. **Window → Extensions (UXP) → Axis Render Notifier**.

The plugin docks like any other AE panel. Drag it where you want.

### Where it installs

The installer places the plugin at:
```
~/Library/Application Support/Adobe/UXP/Plugins/External/com.axis.render-notifier
```

A marker file `.installed` records the install timestamp and version inside that folder. You can verify the install succeeded by browsing there in Finder (use `⌘⇧G` and paste the path).

### Gatekeeper warning on first open

If you built the `.pkg` yourself (and didn't sign it with a Developer ID), macOS will warn that it's from an unidentified developer the first time you try to open it. Right-click the `.pkg` in Finder → **Open** → confirm. Subsequent runs install without warning.

To produce a signed installer that opens cleanly:
```sh
DEVELOPER_ID_INSTALLER="Developer ID Installer: Your Name (TEAMID)" \
  npm run installer
```
And to notarize it for distribution:
```sh
xcrun notarytool submit dist/AxisRenderNotifier-1.0.0.pkg \
  --apple-id you@example.com --team-id TEAMID \
  --password APP-SPECIFIC-PWD --wait
xcrun stapler staple dist/AxisRenderNotifier-1.0.0.pkg
```

### Uninstall

There's no `.pkg` uninstaller on macOS by design, but uninstall is one Finder operation:
```sh
rm -rf ~/Library/Application\ Support/Adobe/UXP/Plugins/External/com.axis.render-notifier
```

Or just drag that folder to the Trash.

---

## B — UXP Developer Tool side-load (for development)

For developers actively editing the plugin source.

1. Install the **Adobe UXP Developer Tool** (UDT):
   <https://developer.adobe.com/creative-cloud/uxp/devtool/>

2. From the cloned repo:
   ```sh
   npm run install-dev   # creates a stable symlink so UDT can find the plugin
   ```

3. In UDT:
   - **Add Plugin** → pick the project's `manifest.json`
   - Click **Load**
   - Edit code → click **Reload** to push changes into the running AE panel without restarting AE.

To remove the symlink:
```sh
npm run uninstall-dev
```

The script never deletes anything that isn't a symlink it created.

---

## C — UXP Developer Tool with the release ZIP (for testers)

When you want to test the exact bundle that ships, without the dev symlink:

1. Install UDT (see path B).
2. `npm run package` (or download the release ZIP).
3. Unzip `dist/axis-render-notifier-1.0.0.zip` somewhere stable.
4. UDT → **Add Plugin** → pick the unzipped folder's `manifest.json` → **Load**.

This is the same install UDT users get — it just skips the .pkg ceremony.

---

## Verify the install worked

After any of A/B/C, in After Effects 24.0+:

1. **Window → Extensions (UXP)** — you should see "Axis Render Notifier" in the menu.
2. Click it; the panel docks.
3. The header reads **AXIS** in red. The status row says **Not configured · QUEUE EMPTY**.

Smoke test (takes 30 seconds):

1. Tap **CONFIGURE** on the **ntfy.sh** card.
2. Enter any unguessable string as a topic, e.g. `axis-yourname-7f9a2c`.
3. Subscribe to that *exact* topic in the [ntfy app](https://ntfy.sh/) on your phone.
4. Toggle the channel on.
5. Hit **SEND TEST NOTIFICATION**.

Within a couple seconds: green check next to "ntfy.sh · sent" in the panel, plus a notification on your phone. If both happen, you're set.

---

## Health check

```sh
npm run doctor
```

Verifies your environment is sane (Node, Python, zip), that source files parse, that the unit tests pass, and tells you whether the dev-install symlink is in place.

---

## Build all distribution artifacts

```sh
npm run package      # builds dist/ unpacked + .zip + .ccx
npm run installer    # builds dist/AxisRenderNotifier-1.0.0.pkg
```

Output:
```
dist/
  axis-render-notifier-1.0.0/        # unpacked plugin (UDT-ready)
  axis-render-notifier-1.0.0.zip     # ~44 KB, for UDT distribution
  axis-render-notifier-1.0.0.ccx     # same archive, .ccx extension
  AxisRenderNotifier-1.0.0.pkg       # ~39 KB, double-click installer
```

---

## Troubleshooting install

**Gatekeeper says "AxisRenderNotifier-1.0.0.pkg cannot be opened because Apple cannot check it for malicious software."**
Right-click the `.pkg` in Finder → **Open** → confirm. (See "Gatekeeper warning" above for how to sign for production distribution.)

**Installer succeeds but the panel doesn't appear in AE.**
The plugin is on disk at `~/Library/Application Support/Adobe/UXP/Plugins/External/com.axis.render-notifier`, but UXP discovery sometimes needs UDT to register it. Install UDT, **Add Plugin** → that folder's `manifest.json`, **Load**. Future AE launches should pick it up.

**"Window → Extensions (UXP)" doesn't exist in the menu.**
Your AE version is older than 24.0. UXP panel support starts there. Update AE.

**Postinstall script left a log.**
Check `/tmp/axis-render-notifier-install.log` for the install transcript if anything looked off.

**The install completed, but `~/Library/...` doesn't show the plugin folder.**
That folder is hidden by default in Finder. Use `⌘⇧G` and paste:
`~/Library/Application Support/Adobe/UXP/Plugins/External`

For runtime troubleshooting (channels failing, panel not detecting renders), see [README.md → Troubleshooting](./README.md#troubleshooting).
