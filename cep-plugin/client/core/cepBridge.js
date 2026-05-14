// CEP bridge — wraps CSInterface (Adobe's panel-to-host bridge) and exposes
// Node.js APIs available in the CEP CEF runtime. Used by everything that
// needs to talk to After Effects (evalScript) or persist files to disk.
//
// CSInterface is loaded as a global by client/lib/CSInterface.js (loaded in
// index.html before this module). Node APIs are exposed via window.require
// when the panel is launched with --enable-nodejs in the manifest's
// CEFCommandLine.

let _csi = null;

function getCSI() {
  if (!_csi && typeof CSInterface !== "undefined") {
    try { _csi = new CSInterface(); } catch (_) { _csi = null; }
  }
  return _csi;
}

// Promise wrapper around csi.evalScript. Returns a string (always — falls
// back to "" on any failure so callers can JSON.parse safely).
export function evalScript(script) {
  return new Promise((resolve) => {
    const csi = getCSI();
    if (!csi || typeof csi.evalScript !== "function") {
      resolve("");
      return;
    }
    try {
      csi.evalScript(script, (raw) => {
        resolve(typeof raw === "string" ? raw : "");
      });
    } catch (_) {
      resolve("");
    }
  });
}

// Detect the host application. AE returns "AEFT".
export function getHostName() {
  const csi = getCSI();
  if (!csi || typeof csi.getApplicationID !== "function") return "";
  try { return csi.getApplicationID(); } catch (_) { return ""; }
}

// Open a URL in the user's default browser (used for the configure-help
// links to ntfy / pushover docs, etc.). Only fires when the host supports
// the openURLInDefaultBrowser API.
export function openInBrowser(url) {
  const csi = getCSI();
  if (csi && typeof csi.openURLInDefaultBrowser === "function") {
    try { csi.openURLInDefaultBrowser(url); return true; } catch (_) {}
  }
  return false;
}

// Resolve Node modules safely. CEP exposes `require` globally when the
// extension manifest declares --enable-nodejs. We never assume require is
// present — every caller handles a null return cleanly.
function nodeRequire(name) {
  const r =
    (typeof window !== "undefined" && typeof window.require === "function") ? window.require :
    (typeof require !== "undefined" ? require : null);
  if (!r) return null;
  try { return r(name); } catch (_) { return null; }
}

// Return the canonical data folder for this plugin. Mirrors the UXP
// localFileSystem.getDataFolder() contract: a stable per-user folder we
// can read/write from. macOS: ~/Library/Application Support/Axis/Render Notifier.
// Windows: %APPDATA%\Axis\Render Notifier.
//
// Returns { fs, path, folder } or null if Node isn't available.
let _cachedFs = null;

export function getDataFolder() {
  if (_cachedFs) return _cachedFs;
  const os   = nodeRequire("os");
  const path = nodeRequire("path");
  const fs   = nodeRequire("fs");
  if (!os || !path || !fs) return null;
  let base;
  if (os.platform() === "darwin") {
    base = path.join(os.homedir(), "Library", "Application Support");
  } else if (os.platform() === "win32") {
    base = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
  } else {
    base = path.join(os.homedir(), ".config");
  }
  const folder = path.join(base, "Axis", "Render Notifier");
  try { fs.mkdirSync(folder, { recursive: true }); } catch (_) {}
  _cachedFs = { fs, path, folder };
  return _cachedFs;
}
