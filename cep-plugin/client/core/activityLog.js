// In-memory + persisted activity log. Capped at 50 entries on disk; UI shows
// the last 10. Uses the same atomic-rename pattern as settings.js.

import { getDataFolder } from "./cepBridge.js";
import { logger } from "./logger.js";

const ACTIVITY_FILE = "activity.json";
const MAX_ENTRIES = 50;
const SCHEMA_VERSION = 1;

let cache = { version: SCHEMA_VERSION, entries: [] };
let listeners = new Set();
const memoryStore = new Map();

function readDisk() {
  const ds = getDataFolder();
  if (!ds) return memoryStore.get(ACTIVITY_FILE) || null;
  const target = ds.path.join(ds.folder, ACTIVITY_FILE);
  try {
    if (!ds.fs.existsSync(target)) return null;
    return JSON.parse(ds.fs.readFileSync(target, "utf8"));
  } catch (err) {
    logger.warn("activity.read failed", err);
    return null;
  }
}

function writeDisk() {
  const data = { version: SCHEMA_VERSION, entries: cache.entries.slice(0, MAX_ENTRIES) };
  const ds = getDataFolder();
  if (!ds) {
    memoryStore.set(ACTIVITY_FILE, data);
    return;
  }
  try {
    const target = ds.path.join(ds.folder, ACTIVITY_FILE);
    const tmp = target + ".tmp";
    ds.fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
    ds.fs.renameSync(tmp, target);
  } catch (err) {
    logger.warn("activity.write failed", err);
  }
}

export async function loadActivity() {
  const disk = readDisk();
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
    status: entry.status || "ok",
    error: entry.error || null,
  };
  cache.entries.unshift(full);
  if (cache.entries.length > MAX_ENTRIES) {
    cache.entries = cache.entries.slice(0, MAX_ENTRIES);
  }
  notify();
  writeDisk();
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
