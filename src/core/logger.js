// Tiny logger that respects a debug flag. Production code calls logger.info /
// logger.warn / logger.error instead of console.log directly so we can flip
// verbosity in one place. Set window.__AXIS_DEBUG__ = true at runtime to see
// info-level messages in the UXP devtools console.

const DEBUG = (typeof globalThis !== "undefined" && globalThis.__AXIS_DEBUG__ === true);

export const logger = {
  info(...args) {
    if (DEBUG) console.log("[axis]", ...args);
  },
  warn(...args) {
    console.warn("[axis]", ...args);
  },
  error(...args) {
    console.error("[axis]", ...args);
  },
};
