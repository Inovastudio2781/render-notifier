// Persistent settings — stored as JSON in the plugin's data folder via UXP's
// localFileSystem API. Writes are atomic (write to temp, rename) to avoid
// corruption on crash. Schema is versioned for future migration.

import { logger } from "./logger.js";

const SETTINGS_FILE = "settings.json";
const TEMP_FILE = "settings.json.tmp";
const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS = Object.freeze({
  version: SCHEMA_VERSION,
  notificationMode: "each", // "each" | "queue"
  channels: {
    ntfy:     { enabled: false, topic: "" },
    pushover: { enabled: false, token: "", user: "" },
    discord:  { enabled: false, webhook: "" },
    slack:    { enabled: false, webhook: "" },
    telegram: { enabled: false, botToken: "", chatId: "" },
    email:    { enabled: false }, // v1.1 — see BUILD.md
  },
  message: {
    includeDuration: true,
    includeFilePath: true,
    includeFileSize: false,
  },
});

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function getStorage() {
  // UXP exposes storage via require("uxp"). In non-UXP environments (tests,
  // preview), we fall back to in-memory.
  try {
    // eslint-disable-next-line no-undef
    const uxp = (typeof require === "function") ? require("uxp") : null;
    if (uxp && uxp.storage && uxp.storage.localFileSystem) {
      return uxp.storage.localFileSystem;
    }
  } catch (_) {
    // fall through
  }
  return null;
}

const memoryStore = new Map();

async function readJsonFile(filename) {
  const fs = getStorage();
  if (!fs) {
    return memoryStore.has(filename) ? clone(memoryStore.get(filename)) : null;
  }
  try {
    const folder = await fs.getDataFolder();
    const entry = await folder.getEntry(filename).catch(() => null);
    if (!entry) return null;
    const text = await entry.read();
    return JSON.parse(text);
  } catch (err) {
    logger.warn("settings.read failed", err);
    return null;
  }
}

async function writeJsonFileAtomic(filename, data) {
  const fs = getStorage();
  if (!fs) {
    memoryStore.set(filename, clone(data));
    return;
  }
  const folder = await fs.getDataFolder();
  // 1) Write the new content into a temp file. If anything fails before the
  //    rename, the previous settings.json is untouched.
  const tmp = await folder.createEntry(TEMP_FILE, {
    type: "file",
    overwrite: true,
  });
  await tmp.write(JSON.stringify(data, null, 2));
  // 2) Atomically replace the destination. moveTo with overwrite:true maps
  //    to POSIX rename(2), which is atomic on the same filesystem. If
  //    overwrite isn't supported by the host, fall back to delete+rename
  //    (slightly less atomic but functionally correct).
  try {
    await tmp.moveTo(folder, { newName: filename, overwrite: true });
  } catch (_) {
    const existing = await folder.getEntry(filename).catch(() => null);
    if (existing) await existing.delete();
    await tmp.moveTo(folder, { newName: filename });
  }
}

function migrate(raw) {
  // No prior versions yet — but anchor the migration site for future bumps.
  if (!raw || typeof raw !== "object") return clone(DEFAULT_SETTINGS);
  if (raw.version === SCHEMA_VERSION) return mergeWithDefaults(raw);
  // Unknown version: trust defaults, keep what we recognize.
  return mergeWithDefaults(raw);
}

function mergeWithDefaults(stored) {
  const base = clone(DEFAULT_SETTINGS);
  if (stored.notificationMode === "each" || stored.notificationMode === "queue") {
    base.notificationMode = stored.notificationMode;
  }
  if (stored.channels && typeof stored.channels === "object") {
    for (const key of Object.keys(base.channels)) {
      if (stored.channels[key] && typeof stored.channels[key] === "object") {
        base.channels[key] = { ...base.channels[key], ...stored.channels[key] };
      }
    }
  }
  if (stored.message && typeof stored.message === "object") {
    base.message = { ...base.message, ...stored.message };
  }
  return base;
}

export async function loadSettings() {
  const raw = await readJsonFile(SETTINGS_FILE);
  return migrate(raw);
}

export async function saveSettings(settings) {
  const out = mergeWithDefaults(settings);
  out.version = SCHEMA_VERSION;
  await writeJsonFileAtomic(SETTINGS_FILE, out);
  return out;
}

export function maskCredential(value, keepStart = 4, keepEnd = 0) {
  if (!value) return "";
  const v = String(value);
  if (v.length <= keepStart + keepEnd) return "•".repeat(v.length);
  return v.slice(0, keepStart) + "•".repeat(Math.max(4, v.length - keepStart - keepEnd)) + (keepEnd > 0 ? v.slice(-keepEnd) : "");
}
