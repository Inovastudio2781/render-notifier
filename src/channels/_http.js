// Shared HTTP helper. All channel adapters use fetchWithTimeout so they
// share consistent timeout and error-shape semantics. The dispatcher
// expects { ok, error? } — adapters convert their own errors to that shape.

const DEFAULT_TIMEOUT_MS = 10000;

export async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(t);
  }
}
