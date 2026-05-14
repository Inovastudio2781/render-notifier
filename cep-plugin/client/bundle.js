(() => {
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });

  // cep-plugin/client/ui/dom.js
  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
      else if (k === "dataset" && typeof v === "object") Object.assign(node.dataset, v);
      else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (k === "html") node.innerHTML = v;
      else if (k in node) {
        try {
          node[k] = v;
        } catch (_) {
          node.setAttribute(k, v);
        }
      } else node.setAttribute(k, v);
    }
    const list = Array.isArray(children) ? children : [children];
    for (const c of list) {
      if (c == null || c === false) continue;
      if (typeof c === "string" || typeof c === "number") {
        node.appendChild(document.createTextNode(String(c)));
      } else if (c instanceof Node) {
        node.appendChild(c);
      }
    }
    return node;
  }

  // cep-plugin/client/ui/Header.js
  function Header(_ctx) {
    return el("header", { class: "header" }, [
      el("div", { class: "header-tag-row" }, [
        el("span", { class: "dot" }),
        el("span", { class: "header-tag" }, "axis \xB7 01")
      ]),
      el("button", {
        class: "header-menu",
        title: "Settings",
        "aria-label": "Settings",
        onClick: () => {
          const channels = document.querySelector('[data-section="channels"]');
          if (channels) channels.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, [hamburgerIcon()]),
      el("div", { class: "header-brand" }, [
        el("div", { class: "header-wordmark" }, "AXIS"),
        el("div", { class: "header-meta" }, "render notifier")
      ])
    ]);
  }
  function hamburgerIcon() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.6");
    svg.setAttribute("stroke-linecap", "round");
    for (const y of [7, 12, 17]) {
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", "4");
      line.setAttribute("x2", "20");
      line.setAttribute("y1", String(y));
      line.setAttribute("y2", String(y));
      svg.appendChild(line);
    }
    return svg;
  }

  // cep-plugin/client/ui/StatusStrip.js
  function StatusStrip({ state }) {
    const { rendering, queueCount } = state.live;
    const configured = Object.values(state.settings.channels || {}).some(
      (c) => c && c.enabled === true
    );
    let dotClass, label;
    if (!configured) {
      dotClass = "unconfigured";
      label = "Not configured";
    } else if (rendering) {
      dotClass = "listening";
      label = "Listening";
    } else if (queueCount > 0) {
      dotClass = "listening";
      label = "Listening";
    } else {
      dotClass = "idle";
      label = "Idle";
    }
    const meta = queueCount > 0 ? `${queueCount} ${queueCount === 1 ? "item" : "items"}` : "queue empty";
    return el("section", { class: "status-strip", "aria-live": "polite" }, [
      el("span", { class: `status-dot ${dotClass}` }),
      el("span", { class: "status-text" }, label),
      el("span", { class: "status-meta" }, meta)
    ]);
  }

  // cep-plugin/client/ui/ModeSelector.js
  function ModeSelector({ state, actions }) {
    const mode = state.settings.notificationMode;
    const opts = [
      { key: "each", label: "Each render finishes" },
      { key: "queue", label: "Entire queue finishes" }
    ];
    return el("section", { class: "section" }, [
      el("div", { class: "section-label" }, "notify when"),
      el(
        "div",
        { class: "radio-group", role: "radiogroup" },
        opts.map((o) => el("button", {
          class: `radio-row ${mode === o.key ? "selected" : ""}`,
          role: "radio",
          "aria-checked": mode === o.key ? "true" : "false",
          onClick: () => actions.setMode(o.key)
        }, [
          el("span", { class: "radio-circle", "aria-hidden": "true" }),
          el("span", { class: "radio-label" }, o.label)
        ]))
      )
    ]);
  }

  // cep-plugin/client/core/cepBridge.js
  var _csi = null;
  function getCSI() {
    if (!_csi && typeof CSInterface !== "undefined") {
      try {
        _csi = new CSInterface();
      } catch (_) {
        _csi = null;
      }
    }
    return _csi;
  }
  function evalScript(script) {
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
  function nodeRequire(name) {
    const r = typeof window !== "undefined" && typeof window.require === "function" ? window.require : typeof __require !== "undefined" ? __require : null;
    if (!r) return null;
    try {
      return r(name);
    } catch (_) {
      return null;
    }
  }
  var _cachedFs = null;
  function getDataFolder() {
    if (_cachedFs) return _cachedFs;
    const os = nodeRequire("os");
    const path = nodeRequire("path");
    const fs = nodeRequire("fs");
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
    try {
      fs.mkdirSync(folder, { recursive: true });
    } catch (_) {
    }
    _cachedFs = { fs, path, folder };
    return _cachedFs;
  }

  // cep-plugin/client/core/logger.js
  var DEBUG = typeof globalThis !== "undefined" && globalThis.__AXIS_DEBUG__ === true;
  var logger = {
    info(...args) {
      if (DEBUG) console.log("[axis]", ...args);
    },
    warn(...args) {
      console.warn("[axis]", ...args);
    },
    error(...args) {
      console.error("[axis]", ...args);
    }
  };

  // cep-plugin/client/core/settings.js
  var SETTINGS_FILE = "settings.json";
  var SCHEMA_VERSION = 1;
  var DEFAULT_SETTINGS = Object.freeze({
    version: SCHEMA_VERSION,
    notificationMode: "each",
    // "each" | "queue"
    channels: {
      ntfy: { enabled: false, topic: "" },
      pushover: { enabled: false, token: "", user: "" },
      discord: { enabled: false, webhook: "" },
      slack: { enabled: false, webhook: "" },
      telegram: { enabled: false, botToken: "", chatId: "" },
      email: { enabled: false }
      // v1.1 — see BUILD.md
    },
    message: {
      includeDuration: true,
      includeFilePath: true,
      includeFileSize: false
    }
  });
  var memoryStore = /* @__PURE__ */ new Map();
  var clone = (o) => JSON.parse(JSON.stringify(o));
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
    return mergeWithDefaults(raw);
  }
  async function loadSettings() {
    const raw = readDisk(SETTINGS_FILE);
    return migrate(raw);
  }
  async function saveSettings(settings) {
    const out = mergeWithDefaults(settings);
    out.version = SCHEMA_VERSION;
    writeDiskAtomic(SETTINGS_FILE, out);
    return out;
  }
  function maskCredential(value, keepStart = 4, keepEnd = 0) {
    if (!value) return "";
    const v = String(value);
    if (v.length <= keepStart + keepEnd) return "\u2022".repeat(v.length);
    return v.slice(0, keepStart) + "\u2022".repeat(Math.max(4, v.length - keepStart - keepEnd)) + (keepEnd > 0 ? v.slice(-keepEnd) : "");
  }

  // cep-plugin/client/ui/ChannelCard.js
  var GLYPHS = {
    ntfy: "n",
    pushover: "p",
    discord: "d",
    slack: "s",
    telegram: "t",
    email: "@"
  };
  function ChannelCard(ctx, channel) {
    const { state, actions } = ctx;
    const cfg = state.settings.channels[channel.key] || {};
    const expanded = !!state.expanded[channel.key];
    const isEmail = channel.key === "email";
    const enabled = !!cfg.enabled;
    return el("div", {
      class: `channel-card ${enabled ? "enabled" : ""}`,
      dataset: { channel: channel.key }
    }, [
      el("div", { class: "channel-row" }, [
        el("div", { class: "channel-glyph", "aria-hidden": "true" }, GLYPHS[channel.key] || "?"),
        el("div", { class: "channel-info" }, [
          el("div", { class: "channel-name" }, channel.label),
          el(
            "div",
            { class: `channel-status ${isEmail ? "disabled-tag" : ""}` },
            isEmail ? "v1.1 \xB7 soon" : describe(channel.key, cfg)
          )
        ]),
        isEmail ? null : el("button", {
          class: "configure-link",
          onClick: () => actions.toggleConfigure(channel.key)
        }, expanded ? "close" : "configure"),
        el("div", {
          class: `toggle ${enabled ? "on" : ""} ${isEmail ? "disabled" : ""}`,
          role: "switch",
          "aria-checked": enabled ? "true" : "false",
          "aria-disabled": isEmail ? "true" : "false",
          tabindex: "0",
          onClick: () => !isEmail && actions.setChannelEnabled(channel.key, !enabled),
          onKeydown: (e) => {
            if (isEmail) return;
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              actions.setChannelEnabled(channel.key, !enabled);
            }
          }
        })
      ]),
      expanded && !isEmail ? configureForm(channel.key, cfg, actions) : null
    ]);
  }
  function describe(key, cfg) {
    if (!cfg) return "Not configured";
    switch (key) {
      case "ntfy":
        return cfg.topic ? `topic \xB7 ${cfg.topic}` : "Not configured";
      case "pushover":
        return cfg.token && cfg.user ? `token ${maskCredential(cfg.token)} \xB7 user ${maskCredential(cfg.user)}` : "Not configured";
      case "discord":
        return cfg.webhook ? `webhook \xB7 ${shortUrl(cfg.webhook)}` : "Not configured";
      case "slack":
        return cfg.webhook ? `webhook \xB7 ${shortUrl(cfg.webhook)}` : "Not configured";
      case "telegram":
        return cfg.botToken && cfg.chatId ? `bot ${maskCredential(cfg.botToken)} \xB7 chat ${cfg.chatId}` : "Not configured";
      default:
        return "Not configured";
    }
  }
  function shortUrl(url) {
    try {
      const u = new URL(url);
      const tail = u.pathname.split("/").filter(Boolean).slice(-1)[0] || "";
      return `${u.host}/\u2026/${tail.slice(0, 6)}\u2026`;
    } catch (_) {
      return "(set)";
    }
  }
  function configureForm(key, cfg, actions) {
    switch (key) {
      case "ntfy":
        return form([
          field("topic", "axis-renders-abc123", cfg.topic || "", (v) => actions.setChannelConfig(key, { topic: v.trim() }), {
            hint: "Pick any unguessable string. The topic is your secret \u2014 anyone who knows it can publish to your phone. Default server: ntfy.sh."
          })
        ]);
      case "pushover":
        return form([
          field("application token", "azGDORePK8gMaC0QOYAMyEEuzJnyUi", cfg.token || "", (v) => actions.setChannelConfig(key, { token: v.trim() }), {
            hint: "From pushover.net \u2192 Create New Application.",
            password: true
          }),
          field("user key", "uQiRzpo4DXghDmr9QzzfQu27cmVRsG", cfg.user || "", (v) => actions.setChannelConfig(key, { user: v.trim() }), {
            hint: "Shown at the top of your Pushover dashboard.",
            password: true
          })
        ]);
      case "discord":
        return form([
          field("webhook url", "https://discord.com/api/webhooks/\u2026", cfg.webhook || "", (v) => actions.setChannelConfig(key, { webhook: v.trim() }), {
            hint: "Server settings \u2192 Integrations \u2192 Webhooks \u2192 New webhook \u2192 Copy URL.",
            password: true
          })
        ]);
      case "slack":
        return form([
          field("webhook url", "https://hooks.slack.com/services/\u2026", cfg.webhook || "", (v) => actions.setChannelConfig(key, { webhook: v.trim() }), {
            hint: "Slack \u2192 Apps \u2192 Incoming Webhooks \u2192 Add to a channel \u2192 Copy URL.",
            password: true
          })
        ]);
      case "telegram":
        return form([
          field("bot token", "1234567890:ABCdef-\u2026", cfg.botToken || "", (v) => actions.setChannelConfig(key, { botToken: v.trim() }), {
            hint: "Talk to @BotFather \u2192 /newbot \u2192 copy the token.",
            password: true
          }),
          field("chat id", "123456789", cfg.chatId || "", (v) => actions.setChannelConfig(key, { chatId: v.trim() }), {
            hint: "Send your bot a message, then visit api.telegram.org/bot<token>/getUpdates to find your chat id."
          })
        ]);
      default:
        return el("div");
    }
  }
  function form(children) {
    return el("div", { class: "configure-form" }, children);
  }
  function field(label, placeholder, value, onChange, opts = {}) {
    let timer = null;
    return el("label", { class: "field" }, [
      el("span", { class: "field-label" }, label),
      el("input", {
        type: opts.password ? "password" : "text",
        placeholder,
        value,
        autocomplete: "off",
        spellcheck: "false",
        onInput: (e) => {
          const v = e.target.value;
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => onChange(v), 250);
        }
      }),
      opts.hint ? el("span", { class: "field-hint" }, opts.hint) : null
    ]);
  }

  // cep-plugin/client/ui/ChannelsList.js
  function ChannelsList(ctx) {
    return el("section", { class: "section", dataset: { section: "channels" } }, [
      el("div", { class: "section-label" }, "channels"),
      el(
        "div",
        { class: "channels-list" },
        ctx.channels.map((c) => ChannelCard(ctx, c))
      )
    ]);
  }

  // cep-plugin/client/ui/MessageOptions.js
  function MessageOptions({ state, actions }) {
    const m = state.settings.message;
    const opts = [
      { key: "includeDuration", label: "Render duration" },
      { key: "includeFilePath", label: "File path" },
      { key: "includeFileSize", label: "File size" }
    ];
    return el("section", { class: "section" }, [
      el("div", { class: "section-label" }, "include in message"),
      ...opts.map((o) => el("div", { class: "option-row" }, [
        el("span", { class: "option-label" }, o.label),
        el("div", {
          class: `toggle ${m[o.key] ? "on" : ""}`,
          role: "switch",
          "aria-checked": m[o.key] ? "true" : "false",
          tabindex: "0",
          onClick: () => actions.setMessageOption(o.key, !m[o.key]),
          onKeydown: (e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              actions.setMessageOption(o.key, !m[o.key]);
            }
          }
        })
      ]))
    ]);
  }

  // cep-plugin/client/ui/TestButton.js
  function TestButton({ state, actions }) {
    const anyEnabled = Object.values(state.settings.channels || {}).some(
      (c) => c && c.enabled === true
    );
    const tr = state.testResults;
    const running = tr && tr.running;
    const button = el("button", {
      class: "btn-primary",
      disabled: !anyEnabled || running,
      "aria-disabled": !anyEnabled || running ? "true" : "false",
      onClick: () => actions.runTest()
    }, running ? "Sending\u2026" : "Send test notification");
    const results = tr && !tr.running && Array.isArray(tr.results) && tr.results.length > 0 ? el(
      "div",
      { class: "test-results", role: "status" },
      tr.results.map(
        (r) => el("div", { class: `test-result-row ${r.ok ? "ok" : "err"}` }, [
          el("span", { class: "icon" }, r.ok ? "\u2713" : "\u2715"),
          el("span", { class: "label" }, r.label || r.key),
          el("span", { class: "detail" }, r.ok ? "sent" : r.error || "failed")
        ])
      )
    ) : null;
    return el("section", { class: "section" }, [button, results].filter(Boolean));
  }

  // cep-plugin/client/ui/ActivityFeed.js
  function ActivityFeed({ state }) {
    const entries = (state.activity || []).slice(0, 10);
    return el("section", { class: "section" }, [
      el("div", { class: "section-label" }, "recent"),
      entries.length === 0 ? el("div", { class: "activity-list" }, [
        el("div", { class: "activity-empty" }, "no recent activity")
      ]) : el("div", { class: "activity-list" }, entries.map(row))
    ]);
  }
  function row(entry) {
    const dotClass = entry.status === "ok" ? "ok" : entry.status === "partial" ? "paused" : "err";
    return el("div", { class: "activity-row" }, [
      el("span", { class: `status-dot ${dotClass}` }),
      el("span", { class: "activity-comp", title: entry.comp }, entry.comp),
      el("span", { class: "activity-time" }, formatElapsed(entry.timestamp))
    ]);
  }
  function formatElapsed(ts) {
    if (!ts) return "\u2014";
    const diff = Math.max(0, Date.now() - ts);
    const sec = Math.floor(diff / 1e3);
    if (sec < 60) return `${sec}s`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h`;
    const day = Math.floor(hr / 24);
    return `${day}d`;
  }

  // cep-plugin/client/core/activityLog.js
  var ACTIVITY_FILE = "activity.json";
  var MAX_ENTRIES = 50;
  var SCHEMA_VERSION2 = 1;
  var cache = { version: SCHEMA_VERSION2, entries: [] };
  var listeners = /* @__PURE__ */ new Set();
  var memoryStore2 = /* @__PURE__ */ new Map();
  function readDisk2() {
    const ds = getDataFolder();
    if (!ds) return memoryStore2.get(ACTIVITY_FILE) || null;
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
    const data = { version: SCHEMA_VERSION2, entries: cache.entries.slice(0, MAX_ENTRIES) };
    const ds = getDataFolder();
    if (!ds) {
      memoryStore2.set(ACTIVITY_FILE, data);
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
  async function loadActivity() {
    const disk = readDisk2();
    if (disk && Array.isArray(disk.entries)) {
      cache = { version: SCHEMA_VERSION2, entries: disk.entries.slice(0, MAX_ENTRIES) };
    } else {
      cache = { version: SCHEMA_VERSION2, entries: [] };
    }
    return cache.entries.slice();
  }
  async function appendActivity(entry) {
    const full = {
      id: entry.id || `${Date.now()}-${Math.floor(Math.random() * 1e5)}`,
      timestamp: entry.timestamp || Date.now(),
      comp: entry.comp || "Unknown",
      channels: Array.isArray(entry.channels) ? entry.channels : [],
      status: entry.status || "ok",
      error: entry.error || null
    };
    cache.entries.unshift(full);
    if (cache.entries.length > MAX_ENTRIES) {
      cache.entries = cache.entries.slice(0, MAX_ENTRIES);
    }
    notify();
    writeDisk();
    return full;
  }
  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
  function notify() {
    for (const fn of listeners) {
      try {
        fn(cache.entries.slice());
      } catch (e) {
        logger.warn("activity listener", e);
      }
    }
  }

  // cep-plugin/client/channels/_http.js
  var DEFAULT_TIMEOUT_MS = 1e4;
  async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      return res;
    } finally {
      clearTimeout(t);
    }
  }

  // cep-plugin/client/channels/ntfy.js
  async function sendNtfy(message, config) {
    const topic = config && config.topic ? String(config.topic).trim() : "";
    if (!topic) {
      return { ok: false, error: "ntfy topic is empty" };
    }
    const isError = message.metadata && message.metadata.ok === false;
    const url = `https://ntfy.sh/${encodeURIComponent(topic)}`;
    try {
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: {
          "Title": asciiHeader(message.title),
          "Priority": isError ? "high" : "default",
          "Tags": isError ? "x" : "white_check_mark"
        },
        body: message.body || ""
      });
      if (!res.ok) {
        return { ok: false, error: `ntfy HTTP ${res.status}` };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg(err) };
    }
  }
  function asciiHeader(s) {
    return String(s || "").replace(/[^\x20-\x7E]/g, "?").slice(0, 200);
  }
  function errMsg(err) {
    return err && err.message || String(err);
  }

  // cep-plugin/client/channels/pushover.js
  async function sendPushover(message, config) {
    const token = config && config.token ? String(config.token).trim() : "";
    const user = config && config.user ? String(config.user).trim() : "";
    if (!token || !user) {
      return { ok: false, error: "Pushover token and user key are required" };
    }
    const params = new URLSearchParams();
    params.set("token", token);
    params.set("user", user);
    params.set("title", message.title || "Axis Render Notifier");
    params.set("message", message.body || "");
    if (message.metadata && message.metadata.ok === false) {
      params.set("priority", "1");
    }
    try {
      const res = await fetchWithTimeout("https://api.pushover.net/1/messages.json", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString()
      });
      const text = await res.text().catch(() => "");
      if (!res.ok) {
        return { ok: false, error: `Pushover HTTP ${res.status}: ${trim(text)}` };
      }
      let json = null;
      try {
        json = JSON.parse(text);
      } catch (_) {
      }
      if (json && json.status === 1) return { ok: true };
      return { ok: false, error: `Pushover error: ${trim(text)}` };
    } catch (err) {
      return { ok: false, error: errMsg2(err) };
    }
  }
  function trim(s) {
    return (s || "").slice(0, 240);
  }
  function errMsg2(err) {
    return err && err.message || String(err);
  }

  // cep-plugin/client/channels/discord.js
  var DISCORD_OK_COLOR = 4906624;
  var DISCORD_ERR_COLOR = 16281969;
  async function sendDiscord(message, config) {
    const webhook = config && config.webhook ? String(config.webhook).trim() : "";
    if (!webhook) {
      return { ok: false, error: "Discord webhook URL is empty" };
    }
    if (!/^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\//.test(webhook)) {
      return { ok: false, error: "Webhook URL does not look like a Discord webhook" };
    }
    const isError = message.metadata && message.metadata.ok === false;
    const payload = {
      username: "Axis Render Notifier",
      embeds: [
        {
          title: trunc(message.title, 256),
          description: trunc(message.body, 4e3),
          color: isError ? DISCORD_ERR_COLOR : DISCORD_OK_COLOR,
          timestamp: (/* @__PURE__ */ new Date()).toISOString(),
          footer: { text: "axis \xB7 render notifier" }
        }
      ]
    };
    try {
      const res = await fetchWithTimeout(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        return { ok: false, error: `Discord HTTP ${res.status}: ${trunc(text, 200)}` };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg3(err) };
    }
  }
  function trunc(s, n) {
    s = String(s || "");
    return s.length > n ? s.slice(0, n - 1) + "\u2026" : s;
  }
  function errMsg3(err) {
    return err && err.message || String(err);
  }

  // cep-plugin/client/channels/slack.js
  async function sendSlack(message, config) {
    const webhook = config && config.webhook ? String(config.webhook).trim() : "";
    if (!webhook) {
      return { ok: false, error: "Slack webhook URL is empty" };
    }
    if (!/^https:\/\/hooks\.slack\.com\//.test(webhook)) {
      return { ok: false, error: "Webhook URL does not look like a Slack webhook" };
    }
    const text = `*${escape(message.title || "")}*
${escape(message.body || "")}`;
    const payload = {
      text,
      blocks: [
        {
          type: "section",
          text: { type: "mrkdwn", text: `*${escape(message.title || "")}*` }
        },
        {
          type: "section",
          text: { type: "mrkdwn", text: trunc2(escape(message.body || ""), 2900) || " " }
        },
        {
          type: "context",
          elements: [{ type: "mrkdwn", text: "axis \xB7 render notifier" }]
        }
      ]
    };
    try {
      const res = await fetchWithTimeout(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const responseText = await res.text().catch(() => "");
      if (!res.ok) {
        return { ok: false, error: `Slack HTTP ${res.status}: ${trunc2(responseText, 200)}` };
      }
      if (responseText.trim() !== "ok") {
        return { ok: false, error: `Slack response: ${trunc2(responseText, 200)}` };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errMsg4(err) };
    }
  }
  function escape(s) {
    return String(s || "").replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]);
  }
  function trunc2(s, n) {
    return s.length > n ? s.slice(0, n - 1) + "\u2026" : s;
  }
  function errMsg4(err) {
    return err && err.message || String(err);
  }

  // cep-plugin/client/channels/telegram.js
  async function sendTelegram(message, config) {
    const token = config && config.botToken ? String(config.botToken).trim() : "";
    const chatId = config && config.chatId ? String(config.chatId).trim() : "";
    if (!token || !chatId) {
      return { ok: false, error: "Telegram bot token and chat ID are required" };
    }
    if (!/^\d+:[A-Za-z0-9_-]+$/.test(token)) {
      return { ok: false, error: "Bot token format looks invalid" };
    }
    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    const messageText = `*${mdEscape(message.title || "")}*

${mdEscape(message.body || "")}`;
    const payload = {
      chat_id: chatId,
      text: messageText,
      parse_mode: "Markdown",
      disable_web_page_preview: true
    };
    try {
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const responseText = await res.text().catch(() => "");
      if (!res.ok) {
        return { ok: false, error: `Telegram HTTP ${res.status}: ${trunc3(responseText, 200)}` };
      }
      let json = null;
      try {
        json = JSON.parse(responseText);
      } catch (_) {
      }
      if (json && json.ok === true) return { ok: true };
      return { ok: false, error: `Telegram error: ${trunc3(responseText, 200)}` };
    } catch (err) {
      return { ok: false, error: errMsg5(err) };
    }
  }
  function mdEscape(s) {
    return String(s || "").replace(/[`_*[\]]/g, "");
  }
  function trunc3(s, n) {
    return s.length > n ? s.slice(0, n - 1) + "\u2026" : s;
  }
  function errMsg5(err) {
    return err && err.message || String(err);
  }

  // cep-plugin/client/channels/email.js
  async function sendEmail(_message, _config) {
    return {
      ok: false,
      error: "Email is not available in v1 (planned for v1.1 \u2014 see BUILD.md)."
    };
  }

  // cep-plugin/client/channels/index.js
  var CHANNELS = [
    { key: "ntfy", label: "ntfy.sh", send: sendNtfy },
    { key: "pushover", label: "Pushover", send: sendPushover },
    { key: "discord", label: "Discord", send: sendDiscord },
    { key: "slack", label: "Slack", send: sendSlack },
    { key: "telegram", label: "Telegram", send: sendTelegram },
    { key: "email", label: "Email", send: sendEmail }
  ];
  async function dispatchAll(message, settings) {
    const enabled = CHANNELS.filter(
      (c) => {
        var _a, _b;
        return ((_b = (_a = settings.channels) == null ? void 0 : _a[c.key]) == null ? void 0 : _b.enabled) === true;
      }
    );
    const results = await Promise.all(
      enabled.map(async (c) => {
        try {
          const r = await c.send(message, settings.channels[c.key]);
          return { key: c.key, label: c.label, ok: !!r.ok, error: r.error || null };
        } catch (err) {
          return {
            key: c.key,
            label: c.label,
            ok: false,
            error: err && err.message || String(err)
          };
        }
      })
    );
    return {
      results,
      allOk: results.length > 0 && results.every((r) => r.ok),
      anyOk: results.some((r) => r.ok)
    };
  }
  async function dispatchTest(testMessage, settings) {
    return dispatchAll(testMessage, settings);
  }

  // cep-plugin/client/core/messageBuilder.js
  function formatDuration(seconds) {
    if (seconds == null || !isFinite(seconds) || seconds < 0) return "\u2014";
    const s = Math.floor(seconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor(s % 3600 / 60);
    const r = s % 60;
    return [h, m, r].map((v) => String(v).padStart(2, "0")).join(":");
  }
  function formatBytes(bytes) {
    if (bytes == null || !isFinite(bytes) || bytes < 0) return "\u2014";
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
  function buildItemMessage(event, options) {
    const ok = event.status === "DONE";
    const title = ok ? `Render finished: ${event.comp}` : `Render error: ${event.comp}`;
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
        ok
      }
    };
  }
  function buildQueueMessage(events, options) {
    const total = events.length;
    const errors = events.filter((e) => e.status !== "DONE").length;
    const ok = errors === 0;
    const title = ok ? `Render queue finished (${total} ${total === 1 ? "item" : "items"})` : `Render queue finished with ${errors} ${errors === 1 ? "error" : "errors"}`;
    const lines = [];
    const totalDuration = events.reduce(
      (acc, e) => acc + (e.durationSec || 0),
      0
    );
    if (options.includeDuration) {
      lines.push(`Total duration: ${formatDuration(totalDuration)}`);
    }
    for (const e of events) {
      const marker = e.status === "DONE" ? "\u2713" : "\u2717";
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
        ok
      }
    };
  }
  function buildTestMessage() {
    return {
      title: "Axis test notification",
      body: "This is a test from Render Notifier. If you can read this, your channel is working.",
      metadata: {
        comp: "Test_Comp",
        duration: "00:00:00",
        ok: true
      }
    };
  }

  // cep-plugin/client/ui/App.js
  function mountApp(root, { settings, activity }) {
    const state = {
      settings,
      activity: activity.slice(),
      live: {
        rendering: false,
        queueCount: 0
      },
      testResults: null,
      expanded: {}
    };
    function hasAnyChannelEnabled() {
      return Object.values(state.settings.channels || {}).some(
        (c) => c && c.enabled === true
      );
    }
    const actions = {
      async setMode(mode) {
        state.settings.notificationMode = mode;
        state.settings = await saveSettings(state.settings);
        render();
      },
      async setChannelEnabled(key, enabled) {
        if (key === "email" && enabled) return;
        const ch = state.settings.channels[key] || {};
        state.settings.channels[key] = { ...ch, enabled };
        state.settings = await saveSettings(state.settings);
        render();
      },
      async setChannelConfig(key, partial) {
        const ch = state.settings.channels[key] || {};
        state.settings.channels[key] = { ...ch, ...partial };
        state.settings = await saveSettings(state.settings);
        render();
      },
      async setMessageOption(key, value) {
        state.settings.message[key] = !!value;
        state.settings = await saveSettings(state.settings);
        render();
      },
      toggleConfigure(key) {
        state.expanded[key] = !state.expanded[key];
        render();
      },
      async runTest() {
        var _a;
        if (!hasAnyChannelEnabled()) return;
        state.testResults = { running: true, results: [], at: Date.now() };
        render();
        try {
          const msg = buildTestMessage();
          const out = await dispatchTest(msg, state.settings);
          state.testResults = { running: false, results: out.results, at: Date.now() };
          await appendActivity({
            comp: "Test_Comp",
            channels: out.results,
            status: out.allOk ? "ok" : out.anyOk ? "partial" : "err",
            error: out.allOk ? null : (_a = out.results.find((r) => !r.ok)) == null ? void 0 : _a.error
          });
        } catch (err) {
          logger.error("test dispatch failed", err);
          state.testResults = {
            running: false,
            results: [{ key: "_global", label: "Dispatch", ok: false, error: err && err.message || String(err) }],
            at: Date.now()
          };
          render();
        }
      }
    };
    subscribe((entries) => {
      state.activity = entries;
      render();
    });
    function render() {
      root.replaceChildren();
      const ctx = { state, actions, channels: CHANNELS };
      root.appendChild(Header(ctx));
      root.appendChild(StatusStrip(ctx));
      root.appendChild(ModeSelector(ctx));
      root.appendChild(ChannelsList(ctx));
      root.appendChild(MessageOptions(ctx));
      root.appendChild(TestButton(ctx));
      root.appendChild(ActivityFeed(ctx));
    }
    render();
    return {
      getSettings: () => state.settings,
      hasAnyChannelEnabled,
      setLiveState(next) {
        const before = state.live;
        const merged = { ...before, ...next };
        if (merged.rendering === before.rendering && merged.queueCount === before.queueCount) {
          return;
        }
        state.live = merged;
        render();
      },
      rerender: render
    };
  }

  // cep-plugin/client/core/renderQueueWatcher.js
  var POLL_INTERVAL_MS = 2e3;
  var RQ_STATUS = Object.freeze({
    WILL_CONTINUE: "WILL_CONTINUE",
    NEEDS_OUTPUT: "NEEDS_OUTPUT",
    UNQUEUED: "UNQUEUED",
    QUEUED: "QUEUED",
    RENDERING: "RENDERING",
    USER_STOPPED: "USER_STOPPED",
    ERR_STOPPED: "ERR_STOPPED",
    DONE: "DONE"
  });
  function reduce(prev, items, mode) {
    const prevItems = prev.items || {};
    const nextItems = {};
    const transitions = [];
    for (const it of items) {
      nextItems[it.id] = { ...it };
      const before = prevItems[it.id];
      if (!before) continue;
      if (before.status !== it.status) {
        transitions.push({ from: before.status, to: it.status, item: it });
      }
    }
    const finishedTransitions = transitions.filter((t) => {
      const fromActive = t.from === RQ_STATUS.QUEUED || t.from === RQ_STATUS.RENDERING;
      const toFinished = t.to === RQ_STATUS.DONE || t.to === RQ_STATUS.ERR_STOPPED;
      return fromActive && toFinished;
    });
    const anyRenderingNow = items.some(
      (i) => i.status === RQ_STATUS.QUEUED || i.status === RQ_STATUS.RENDERING
    );
    let sessionEvents = prev.sessionEvents ? prev.sessionEvents.slice() : [];
    let sessionActive = prev.sessionActive === true;
    if (!sessionActive && items.some((i) => i.status === RQ_STATUS.RENDERING)) {
      sessionActive = true;
      sessionEvents = [];
    }
    for (const t of finishedTransitions) {
      sessionEvents.push({
        id: t.item.id,
        comp: t.item.comp,
        status: t.to,
        outputPath: t.item.outputPath,
        durationSec: t.item.durationSec,
        fileSizeBytes: t.item.fileSizeBytes,
        errorMessage: t.item.errorMessage
      });
    }
    let fire = null;
    if (mode === "each") {
      if (finishedTransitions.length > 0) {
        fire = {
          type: "item",
          payload: finishedTransitions.map((t) => ({
            id: t.item.id,
            comp: t.item.comp,
            status: t.to,
            outputPath: t.item.outputPath,
            durationSec: t.item.durationSec,
            fileSizeBytes: t.item.fileSizeBytes,
            errorMessage: t.item.errorMessage
          }))
        };
      }
    } else if (mode === "queue") {
      if (sessionActive && !anyRenderingNow && sessionEvents.length > 0) {
        fire = { type: "queue", payload: sessionEvents.slice() };
        sessionEvents = [];
        sessionActive = false;
      }
    }
    return {
      next: { items: nextItems, sessionEvents, sessionActive },
      fire
    };
  }
  var EXTENDSCRIPT_QUERY_RQ = `
(function () {
  function safeFile(om) {
    try { return om && om.file ? om.file.fsName : ""; } catch (e) { return ""; }
  }
  function safeSize(om) {
    try { if (om && om.file && om.file.exists) return om.file.length; } catch (e) {}
    return -1;
  }
  function statusName(s) {
    if (s === RQItemStatus.WILL_CONTINUE) return "WILL_CONTINUE";
    if (s === RQItemStatus.NEEDS_OUTPUT) return "NEEDS_OUTPUT";
    if (s === RQItemStatus.UNQUEUED) return "UNQUEUED";
    if (s === RQItemStatus.QUEUED) return "QUEUED";
    if (s === RQItemStatus.RENDERING) return "RENDERING";
    if (s === RQItemStatus.USER_STOPPED) return "USER_STOPPED";
    if (s === RQItemStatus.ERR_STOPPED) return "ERR_STOPPED";
    if (s === RQItemStatus.DONE) return "DONE";
    return "UNKNOWN";
  }
  var rq = (typeof app !== "undefined" && app.project) ? app.project.renderQueue : null;
  if (!rq) return JSON.stringify({ items: [] });
  var out = [];
  for (var i = 1; i <= rq.numItems; i++) {
    var item = null;
    try { item = rq.item(i); } catch (e) { continue; }
    if (!item) continue;
    var compName = "";
    try { compName = (item.comp && item.comp.name) ? item.comp.name : ""; } catch (e) {}
    var outPath = "";
    var fileSize = -1;
    try {
      if (item.numOutputModules && item.numOutputModules >= 1) {
        var om = item.outputModule(1);
        outPath = safeFile(om);
        fileSize = safeSize(om);
      }
    } catch (e) {}
    var dur = -1;
    try {
      if (typeof item.elapsedSeconds === "number" && item.elapsedSeconds >= 0) {
        dur = item.elapsedSeconds;
      }
    } catch (e) {}
    var st = "UNKNOWN";
    try { st = statusName(item.status); } catch (e) {}
    out.push({
      id: "rq-" + i,
      index: i,
      comp: compName,
      status: st,
      outputPath: outPath,
      fileSizeBytes: fileSize >= 0 ? fileSize : null,
      durationSec: dur >= 0 ? dur : null
    });
  }
  return JSON.stringify({ items: out });
})()
`;
  async function queryRenderQueue() {
    try {
      const raw = await evalScript(EXTENDSCRIPT_QUERY_RQ);
      let parsed = null;
      try {
        parsed = JSON.parse(raw || '{"items":[]}');
      } catch (_) {
        parsed = null;
      }
      return parsed && Array.isArray(parsed.items) ? parsed.items : [];
    } catch (err) {
      logger.warn("renderQueue.query failed", err);
      return [];
    }
  }
  function startWatcher(app) {
    let state = { items: {}, sessionEvents: [], sessionActive: false };
    let timer = null;
    let firstTick = true;
    async function tick() {
      var _a, _b;
      try {
        const items = await queryRenderQueue();
        const settings = app.getSettings();
        const mode = settings.notificationMode === "queue" ? "queue" : "each";
        app.setLiveState({
          rendering: items.some((i) => i.status === RQ_STATUS.RENDERING),
          queueCount: items.filter(
            (i) => i.status === RQ_STATUS.QUEUED || i.status === RQ_STATUS.RENDERING
          ).length
        });
        if (firstTick) {
          const seed = {};
          for (const it of items) seed[it.id] = { ...it };
          state = { items: seed, sessionEvents: [], sessionActive: false };
          firstTick = false;
          return;
        }
        const { next, fire } = reduce(state, items, mode);
        state = next;
        if (fire && app.hasAnyChannelEnabled()) {
          const opts = settings.message;
          if (fire.type === "item") {
            for (const ev of fire.payload) {
              const msg = buildItemMessage(ev, opts);
              const result = await dispatchAll(msg, settings);
              await appendActivity({
                comp: ev.comp,
                channels: result.results,
                status: result.allOk ? "ok" : result.anyOk ? "partial" : "err",
                error: result.allOk ? null : (_a = result.results.find((r) => !r.ok)) == null ? void 0 : _a.error
              });
            }
          } else if (fire.type === "queue") {
            const msg = buildQueueMessage(fire.payload, opts);
            const result = await dispatchAll(msg, settings);
            await appendActivity({
              comp: fire.payload.length === 1 ? fire.payload[0].comp : `Queue (${fire.payload.length} items)`,
              channels: result.results,
              status: result.allOk ? "ok" : result.anyOk ? "partial" : "err",
              error: result.allOk ? null : (_b = result.results.find((r) => !r.ok)) == null ? void 0 : _b.error
            });
          }
        }
      } catch (err) {
        logger.warn("watcher tick failed", err);
      }
    }
    timer = setInterval(tick, POLL_INTERVAL_MS);
    setTimeout(tick, 250);
    return {
      stop() {
        if (timer) clearInterval(timer);
        timer = null;
      }
    };
  }

  // cep-plugin/client/index.js
  async function bootstrap() {
    const root = document.getElementById("root");
    try {
      const settings = await loadSettings();
      const activity = await loadActivity();
      const app = mountApp(root, { settings, activity });
      startWatcher(app);
      logger.info("axis: cep render notifier mounted");
    } catch (err) {
      logger.error("axis: bootstrap failed", err);
      root.textContent = "Failed to start Axis Render Notifier. See console.";
    }
  }
  bootstrap();
})();
