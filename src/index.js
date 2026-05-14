// Entry point. Loads settings + activity log from disk, mounts the App,
// and starts the render queue watcher. ES modules — no build step.

import { mountApp } from "./ui/App.js";
import { loadSettings } from "./core/settings.js";
import { loadActivity } from "./core/activityLog.js";
import { startWatcher } from "./core/renderQueueWatcher.js";
import { logger } from "./core/logger.js";

async function bootstrap() {
  const root = document.getElementById("root");
  try {
    const settings = await loadSettings();
    const activity = await loadActivity();
    const app = mountApp(root, { settings, activity });
    startWatcher(app);
    logger.info("axis: render notifier mounted");
  } catch (err) {
    logger.error("axis: bootstrap failed", err);
    root.textContent = "Failed to start Axis Render Notifier. See console.";
  }
}

bootstrap();
