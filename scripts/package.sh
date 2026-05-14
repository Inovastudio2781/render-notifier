#!/usr/bin/env bash
# Build a clean release: dist/<name>-<ver>/  +  .zip  +  .ccx
# Run: npm run package   (or: bash scripts/package.sh)
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

VERSION=$(python3 -c "import json; print(json.load(open('manifest.json'))['version'])")
PLUGIN_ID=$(python3 -c "import json; print(json.load(open('manifest.json'))['id'])")
NAME="axis-render-notifier-${VERSION}"
DIST="dist"
STAGE="${DIST}/${NAME}"

echo "→ Packaging ${NAME}"
rm -rf "${STAGE}" "${DIST}/${NAME}.zip" "${DIST}/${NAME}.ccx"
mkdir -p "${STAGE}"

# Copy only files needed at runtime. Anything dev-only (tests, generators,
# scripts, node_modules) stays out of the release.
cp manifest.json "${STAGE}/"
cp -R src        "${STAGE}/src"
mkdir -p "${STAGE}/icons"
cp icons/icon-*.png "${STAGE}/icons/"
cp README.md     "${STAGE}/" 2>/dev/null || true
cp LICENSE       "${STAGE}/" 2>/dev/null || true

# Strip OS detritus
find "${STAGE}" -name ".DS_Store" -delete
find "${STAGE}" -name "*.tmp"     -delete

# Sanity-check: every JS file under src parses cleanly.
echo "→ Syntax-checking sources"
while IFS= read -r f; do
  node --check "$f" >/dev/null
done < <(find "${STAGE}/src" -name "*.js")
echo "  ok"

# ZIP for distribution
( cd "${DIST}" && zip -rq "${NAME}.zip" "${NAME}" )
# .ccx is a ZIP with a different extension. Adobe Creative Cloud may install
# it on double-click; for unsigned packages, prefer the UDT install path.
cp "${DIST}/${NAME}.zip" "${DIST}/${NAME}.ccx"

SIZE=$(du -h "${DIST}/${NAME}.zip" | awk '{print $1}')
echo
echo "✓ ${DIST}/${NAME}/         (${PLUGIN_ID} ${VERSION}, unpacked)"
echo "✓ ${DIST}/${NAME}.zip      (${SIZE})"
echo "✓ ${DIST}/${NAME}.ccx      (${SIZE})"
echo
echo "Distribution checklist:"
echo "  • ZIP for users who'll side-load via the Adobe UXP Developer Tool."
echo "  • CCX for users who'll try a Creative Cloud install (may require"
echo "    Adobe signing for marketplace-grade install — unsigned is best-effort)."
