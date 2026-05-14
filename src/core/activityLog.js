// In-memory + persisted activity log. Capped at 50 entries on disk; UI shows
// the last 10. Each entry: { id, timestamp, comp, channels, status, error? }.

import { logger } from "./logger.js";

const ACTIVITY_FILE = "activity.json";
const MAX_ENTRIES = 50;
const SCHEMA_VERSION = 1;

let cache = { version: SCHEMA_VERSION, entries: [] };
let listeners = new Set();

function getStorage() {
  try {
    // eslint-disable-next-line no-undef
    const uxp = (typeof require === "function") ? require("uxp") : null;
    if (uxp && uxp.storage && uxp.storage.localFileSystem) {
      return uxp.storage.localFileSystem;
    }
  } catch (_) {
    // ignore
  }
  return null;
}

const memoryStore = new Map();

async function readDisk() {
  const fs = getStorage();
  if (!fs) {
    return memoryStore.get(ACTIVITY_FILE) || null;
  }
  try {
    const folder = await fs.getDataFolder();
    const entry = await folder.getEntry(ACTIVITY_FILE).catch(() => null);
    if (!entry) return null;
    const text = await entry.read();
    return JSON.parse(text);
  } catch (err) {
    logger.warn("activity.read failed", err);
    return null;
  }
}

async function writeDisk() {
  const fs = getStorage();
  const data = { version: SCHEMA_VERSION, entries: cache.entries.slice(0, MAX_ENTRIES) };
  if (!fs) {
    memoryStore.set(ACTIVITY_FILE, data);
    return;
  }
  try {
    const folder = await fs.getDataFolder();
    const tmpName = "activity.json.tmp";
    const tmp = await folder.createEntry(tmpName, { type: "file", overwrite: true });
    await tmp.write(JSON.stringify(data, null, 2));
    try {
      await tmp.moveTo(folder, { newName: ACTIVITY_FILE, overwrite: true });
    } catch (_) {
      const existing = await folder.getEntry(ACTIVITY_FILE).catch(() => null);
      if (existing) await existing.delete();
      await tmp.moveTo(folder, { newName: ACTIVITY_FILE });
    }
  } catch (err) {
    logger.warn("activity.write failed", err);
  }
}

export async function loadActivity() {
  const disk = await readDisk();
  if (disk && Array.isArray(disk.entries)) {
    cache = { version: SCHEMA_VERSION, entries: disk.entries.slice(0, MAX_ENTRIES) };
  } else {
    cache = { version: SCHEMA_VERSION, entries: [] };
  }
  return cache.entries.slice();
}

export function getActivity() {
  return cache.entries.slice();
}

export async function appendActivity(entry) {
  const full = {
    id: entry.id || `${Date.now()}-${Math.floor(Math.random() * 100000)}`,
    timestamp: entry.timestamp || Date.now(),
    comp: entry.comp || "Unknown",
    channels: Array.isArray(entry.channels) ? entry.channels : [],
    status: entry.status || "ok", // "ok" | "err" | "partial"
    error: entry.error || null,
  };
  cache.entries.unshift(full);
  if (cache.entries.length > MAX_ENTRIES) {
    cache.entries = cache.entries.slice(0, MAX_ENTRIES);
  }
  notify();
  await writeDisk();
  return full;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  for (const fn of listeners) {
    try { fn(cache.entries.slice()); } catch (e) { logger.warn("activity listener", e); }
  }
}

export function _resetForTest() {
  cache = { version: SCHEMA_VERSION, entries: [] };
  listeners = new Set();
  memoryStore.clear();
}
