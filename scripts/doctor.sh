#!/usr/bin/env bash
# Pre-flight check: verify the environment is set up for installing or
# packaging the plugin. Prints a tidy report and exits non-zero on any
# missing requirement.
#
# Run: npm run doctor   (or: bash scripts/doctor.sh)
set -uo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

ok()   { echo "  ✓ $1"; }
fail() { echo "  ✗ $1"; FAILED=1; }
warn() { echo "  ! $1"; }

FAILED=0

echo "Axis Render Notifier — doctor"
echo

echo "Build prerequisites"
if command -v node >/dev/null 2>&1; then
  ok "node       $(node --version)"
else
  fail "node not found (need >= 18 for tests + scripts)"
fi
if command -v python3 >/dev/null 2>&1; then
  ok "python3    $(python3 --version | awk '{print $2}')"
else
  fail "python3 not found (used to read manifest.json fields)"
fi
if command -v zip >/dev/null 2>&1; then
  ZIP_V=$(zip -v 2>&1 | grep -Eo "Zip [0-9]+\.[0-9]+(\.[0-9]+)?" | head -1)
  ok "zip        ${ZIP_V:-installed}"
else
  fail "zip not found (used by scripts/package.sh)"
fi
echo

echo "Project files"
[[ -f manifest.json ]]      && ok "manifest.json"     || fail "manifest.json missing"
[[ -f src/index.html ]]     && ok "src/index.html"    || fail "src/index.html missing"
[[ -f src/index.js ]]       && ok "src/index.js"      || fail "src/index.js missing"
[[ -f src/styles.css ]]     && ok "src/styles.css"    || fail "src/styles.css missing"
[[ -f icons/icon-24.png ]]  && ok "icons/icon-24.png" || fail "icons/icon-24.png missing"
[[ -f icons/icon-48.png ]]  && ok "icons/icon-48.png" || fail "icons/icon-48.png missing"
[[ -f icons/icon-96.png ]]  && ok "icons/icon-96.png" || fail "icons/icon-96.png missing"
echo

echo "Static checks"
if node test/watcher.test.mjs >/dev/null 2>&1; then
  ok "watcher unit tests pass"
else
  fail "watcher unit tests failed (run: npm test)"
fi
JS_BAD=0
while IFS= read -r f; do
  node --check "$f" >/dev/null 2>&1 || JS_BAD=$((JS_BAD+1))
done < <(find src -name "*.js")
if [[ "$JS_BAD" -eq 0 ]]; then
  ok "all source files parse cleanly"
else
  fail "${JS_BAD} source file(s) failed to parse"
fi
echo

echo "Install state"
if [[ "$(uname)" == "Darwin" ]]; then
  PLUGIN_ID=$(python3 -c "import json; print(json.load(open('manifest.json'))['id'])")
  EXT="$HOME/Library/Application Support/Adobe/UXP/Plugins/External/${PLUGIN_ID}"
  if [[ -L "${EXT}" ]]; then
    ok "dev install symlink → $(readlink "${EXT}")"
  elif [[ -e "${EXT}" ]]; then
    warn "${EXT} exists but is not a symlink"
  else
    warn "not dev-installed (run: npm run install-dev)"
  fi
else
  warn "non-macOS — see INSTALL.md for Windows steps"
fi
echo

if [[ "$FAILED" -ne 0 ]]; then
  echo "✗ doctor found problems (see above)"
  exit 1
fi

echo "✓ doctor: all clear"
