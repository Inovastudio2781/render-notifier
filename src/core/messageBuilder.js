// Assembles the title + body for a notification based on a render-queue
// event and the user's "include in message" toggles.

export function formatDuration(seconds) {
  if (seconds == null || !isFinite(seconds) || seconds < 0) return "—";
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return [h, m, r].map((v) => String(v).padStart(2, "0")).join(":");
}

export function formatBytes(bytes) {
  if (bytes == null || !isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v < 10 ? 2 : 1)} ${units[i]}`;
}

export function buildItemMessage(event, options) {
  const ok = event.status === "DONE";
  const title = ok
    ? `Render finished: ${event.comp}`
    : `Render error: ${event.comp}`;
  const lines = [];
  if (options.includeDuration && event.durationSec != null) {
    lines.push(`Duration: ${formatDuration(event.durationSec)}`);
  }
  if (options.includeFilePath && event.outputPath) {
    lines.push(`Output: ${event.outputPath}`);
  }
  if (options.includeFileSize && event.fileSizeBytes != null) {
    lines.push(`Size: ${formatBytes(event.fileSizeBytes)}`);
  }
  if (!ok && event.errorMessage) {
    lines.push(`Error: ${event.errorMessage}`);
  }
  return {
    title,
    body: lines.join("\n") || (ok ? "Render complete." : "Render stopped with an error."),
    metadata: {
      comp: event.comp,
      duration: formatDuration(event.durationSec || 0),
      ok,
    },
  };
}

export function buildQueueMessage(events, options) {
  const total = events.length;
  const errors = events.filter((e) => e.status !== "DONE").length;
  const ok = errors === 0;
  const title = ok
    ? `Render queue finished (${total} ${total === 1 ? "item" : "items"})`
    : `Render queue finished with ${errors} ${errors === 1 ? "error" : "errors"}`;

  const lines = [];
  const totalDuration = events.reduce(
    (acc, e) => acc + (e.durationSec || 0),
    0,
  );
  if (options.includeDuration) {
    lines.push(`Total duration: ${formatDuration(totalDuration)}`);
  }
  for (const e of events) {
    const marker = e.status === "DONE" ? "✓" : "✗";
    let line = `${marker} ${e.comp}`;
    if (options.includeDuration && e.durationSec != null) {
      line += ` (${formatDuration(e.durationSec)})`;
    }
    lines.push(line);
  }
  if (options.includeFilePath) {
    const paths = events.map((e) => e.outputPath).filter(Boolean);
    if (paths.length === 1) lines.push(`Output: ${paths[0]}`);
    else if (paths.length > 1) lines.push(`Outputs: ${paths.length} files`);
  }
  if (options.includeFileSize) {
    const totalBytes = events.reduce((a, e) => a + (e.fileSizeBytes || 0), 0);
    if (totalBytes > 0) lines.push(`Total size: ${formatBytes(totalBytes)}`);
  }
  return {
    title,
    body: lines.join("\n"),
    metadata: {
      comp: events.length === 1 ? events[0].comp : `${total} items`,
      duration: formatDuration(totalDuration),
      ok,
    },
  };
}

export function buildTestMessage() {
  return {
    title: "Axis test notification",
    body: "This is a test from Render Notifier. If you can read this, your channel is working.",
    metadata: {
      comp: "Test_Comp",
      duration: "00:00:00",
      ok: true,
    },
  };
}
