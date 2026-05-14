#!/usr/bin/env bash
# Dev install on macOS — symlinks the plugin folder into the standard UXP
# external-plugins location, then prints the next-step instructions.
#
# This makes the plugin live-editable: change a source file → reload the
# plugin in the UXP Developer Tool (or relaunch AE) and your edits are live.
#
# Run: npm run install-dev   (or: bash scripts/dev-install-mac.sh)
set -euo pipefail

if [[ "$(uname)" != "Darwin" ]]; then
  echo "This script is for macOS. On Windows, see INSTALL.md."
  exit 1
fi

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PLUGIN_ID=$(python3 -c "import json; print(json.load(open('${PROJECT_DIR}/manifest.json'))['id'])")
EXT_DIR="$HOME/Library/Application Support/Adobe/UXP/Plugins/External"
TARGET="${EXT_DIR}/${PLUGIN_ID}"

echo "→ Axis Render Notifier — dev install"
echo "  source : ${PROJECT_DIR}"
echo "  target : ${TARGET}"
echo

mkdir -p "${EXT_DIR}"

if [[ -L "${TARGET}" ]]; then
  EXISTING=$(readlink "${TARGET}")
  if [[ "${EXISTING}" == "${PROJECT_DIR}" ]]; then
    echo "✓ Already installed (symlink points to this project)."
  else
    echo "→ Replacing existing symlink (was: ${EXISTING})"
    rm "${TARGET}"
    ln -s "${PROJECT_DIR}" "${TARGET}"
    echo "✓ Re-symlinked."
  fi
elif [[ -e "${TARGET}" ]]; then
  echo "✗ ${TARGET} exists and is not a symlink."
  echo "  Move it aside or remove it before re-running:"
  echo "    rm -rf \"${TARGET}\""
  exit 1
else
  ln -s "${PROJECT_DIR}" "${TARGET}"
  echo "✓ Symlinked."
fi

echo
echo "Next steps"
echo "  1. Install the Adobe UXP Developer Tool (UDT) if you don't have it:"
echo "       https://developer.adobe.com/creative-cloud/uxp/devtool/"
echo "  2. Open UDT and click  Add Plugin  → choose:"
echo "       ${PROJECT_DIR}/manifest.json"
echo "  3. Click  Load  on the Axis Render Notifier row."
echo "  4. In After Effects 24.0+:  Window → Extensions (UXP) → Axis Render Notifier"
echo
echo "(The symlink lets UDT and AE resolve the plugin from a stable path"
echo " regardless of where you cloned this repo.)"
