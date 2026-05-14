// Persistent settings — stored as JSON in the plugin's CEP data folder.
// Writes are atomic via Node fs.renameSync (POSIX rename), so the previous
// file remains intact on crash. Schema is versioned for future migrations.

import { getDataFolder } from "./cepBridge.js";
import { logger } from "./logger.js";

const SETTINGS_FILE = "settings.json";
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

const memoryStore = new Map();
const clone = (o) => JSON.parse(JSON.stringify(o));

function readDisk(filename) {
  const ds = getDataFolder();
  if (!ds) {
    return memoryStore.has(filename) ? clone(memoryStore.get(filename)) : null;
  }
  const target = ds.path.join(ds.folder, filename);
  try {
    if (!ds.fs.existsSync(target)) return null;
    const raw = ds.fs.readFileSync(target, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    logger.warn("settings.read failed", err);
    return null;
  }
}

function writeDiskAtomic(filename, data) {
  const ds = getDataFolder();
  if (!ds) {
    memoryStore.set(filename, clone(data));
    return;
  }
  const target = ds.path.join(ds.folder, filename);
  const tmp = target + ".tmp";
  const payload = JSON.stringify(data, null, 2);
  // Write tmp file, then atomically rename. rename(2) is atomic on the
  // same filesystem; if the rename succeeds, readers see the new file;
  // if it fails, the previous file is untouched.
  ds.fs.writeFileSync(tmp, payload, { encoding: "utf8" });
  ds.fs.renameSync(tmp, target);
}

function mergeWithDefaults(stored) {
  const base = clone(DEFAULT_SETTINGS);
  if (!stored || typeof stored !== "object") return base;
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

function migrate(raw) {
  if (!raw || typeof raw !== "object") return clone(DEFAULT_SETTINGS);
  // No prior versions yet — but anchor the migration site for future bumps.
  return mergeWithDefaults(raw);
}

export async function loadSettings() {
  const raw = readDisk(SETTINGS_FILE);
  return migrate(raw);
}

export async function saveSettings(settings) {
  const out = mergeWithDefaults(settings);
  out.version = SCHEMA_VERSION;
  writeDiskAtomic(SETTINGS_FILE, out);
  return out;
}

export function maskCredential(value, keepStart = 4, keepEnd = 0) {
  if (!value) return "";
  const v = String(value);
  if (v.length <= keepStart + keepEnd) return "•".repeat(v.length);
  return v.slice(0, keepStart) + "•".repeat(Math.max(4, v.length - keepStart - keepEnd)) + (keepEnd > 0 ? v.slice(-keepEnd) : "");
}
