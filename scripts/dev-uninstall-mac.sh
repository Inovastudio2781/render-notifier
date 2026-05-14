#!/usr/bin/env bash
# Remove the dev-install symlink. Safe — only removes a symlink, never a
# real folder.
#
# Run: npm run uninstall-dev   (or: bash scripts/dev-uninstall-mac.sh)
set -euo pipefail

if [[ "$(uname)" != "Darwin" ]]; then
  echo "This script is for macOS."
  exit 1
fi

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PLUGIN_ID=$(python3 -c "import json; print(json.load(open('${PROJECT_DIR}/manifest.json'))['id'])")
TARGET="$HOME/Library/Application Support/Adobe/UXP/Plugins/External/${PLUGIN_ID}"

if [[ -L "${TARGET}" ]]; then
  rm "${TARGET}"
  echo "✓ Removed symlink:"
  echo "    ${TARGET}"
elif [[ -e "${TARGET}" ]]; then
  echo "✗ ${TARGET} is not a symlink. Refusing to remove it."
  echo "  Move or delete it manually if you want to fully uninstall."
  exit 1
else
  echo "Nothing installed at:"
  echo "  ${TARGET}"
fi

echo
echo "If the panel was loaded in the UXP Developer Tool, click  Unload  there"
echo "to remove it from the running After Effects session."
