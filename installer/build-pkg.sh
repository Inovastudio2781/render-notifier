#!/usr/bin/env bash
# build-pkg.sh — builds the macOS .pkg installer for Axis Render Notifier.
#
# Distribution model: CEP extension installed via PlayerDebugMode=1.
# Plugin auto-loads on next AE launch, no UDT or signing required.
#
# Output:
#   dist/AxisRenderNotifier-<version>.pkg
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INSTALLER_DIR="$PROJECT_DIR/installer"
CEP_DIR="$PROJECT_DIR/cep-plugin"
cd "$PROJECT_DIR"

VERSION=$(/usr/bin/python3 -c "import xml.etree.ElementTree as ET; print(ET.parse('cep-plugin/CSXS/manifest.xml').getroot().get('ExtensionBundleVersion'))")
BUNDLE_ID=$(/usr/bin/python3 -c "import xml.etree.ElementTree as ET; print(ET.parse('cep-plugin/CSXS/manifest.xml').getroot().get('ExtensionBundleId'))")
NAME="AxisRenderNotifier-${VERSION}"
OUT_DIR="$PROJECT_DIR/dist"
BUILD_DIR="$PROJECT_DIR/.build-installer"

echo "→ Building installer for ${BUNDLE_ID} ${VERSION}"
echo "  framework: CEP (auto-loads with PlayerDebugMode=1)"
echo

# Re-bundle JS so the shipped plugin uses the latest source.
if [[ -x "$PROJECT_DIR/node_modules/.bin/esbuild" ]]; then
  echo "→ Re-bundling JS with esbuild"
  "$PROJECT_DIR/node_modules/.bin/esbuild" \
    "$CEP_DIR/client/index.js" \
    --bundle --format=iife --target=chrome90 \
    --outfile="$CEP_DIR/client/bundle.js" \
    --log-level=warning
  echo "  ok"
else
  echo "  WARNING: esbuild not installed — run 'npm install' first."
  echo "  Falling back to whatever cep-plugin/client/bundle.js currently is."
fi

rm -rf "$BUILD_DIR" "$OUT_DIR/$NAME.pkg" "$OUT_DIR/component.pkg"
mkdir -p "$BUILD_DIR/payload/usr/local/share/axis-render-notifier"
mkdir -p "$BUILD_DIR/scripts"
mkdir -p "$BUILD_DIR/resources"
mkdir -p "$OUT_DIR"

# 1. Stage the CEP plugin payload. Everything under cep-plugin/ goes into
#    /usr/local/share/axis-render-notifier/, and the postinstall script
#    moves it to ~/Library/Application Support/Adobe/CEP/extensions/.
echo "→ Staging CEP plugin payload"
cp -R "$CEP_DIR/." "$BUILD_DIR/payload/usr/local/share/axis-render-notifier/"
cp "$PROJECT_DIR/README.md" "$BUILD_DIR/payload/usr/local/share/axis-render-notifier/" 2>/dev/null || true
cp "$PROJECT_DIR/LICENSE"   "$BUILD_DIR/payload/usr/local/share/axis-render-notifier/" 2>/dev/null || true

# Strip OS detritus + dev artifacts that shouldn't ship
find "$BUILD_DIR/payload" -name ".DS_Store"  -delete
find "$BUILD_DIR/payload" -name "*.tmp"      -delete
find "$BUILD_DIR/payload" -name "_generate*.py" -delete

# 2. Stage scripts (postinstall)
echo "→ Staging scripts"
cp "$INSTALLER_DIR/scripts/postinstall" "$BUILD_DIR/scripts/"
chmod +x "$BUILD_DIR/scripts/postinstall"

# 3. Stage installer UI resources
echo "→ Staging UI resources"
cp "$INSTALLER_DIR/resources/welcome.html"    "$BUILD_DIR/resources/"
cp "$INSTALLER_DIR/resources/conclusion.html" "$BUILD_DIR/resources/"
cp "$INSTALLER_DIR/resources/background.png"  "$BUILD_DIR/resources/" 2>/dev/null || true
cp "$PROJECT_DIR/LICENSE" "$BUILD_DIR/resources/LICENSE.txt"

# 4. Validate the CEP manifest
echo "→ Validating manifest.xml"
/usr/bin/xmllint --noout "$CEP_DIR/CSXS/manifest.xml"
/usr/bin/xmllint --noout "$CEP_DIR/.debug"
echo "  ok"

# 5. Sanity-check every JS file under client/
echo "→ Syntax-checking sources"
while IFS= read -r f; do
  node --check "$f" >/dev/null
done < <(find "$BUILD_DIR/payload/usr/local/share/axis-render-notifier/client" -name "*.js")
echo "  ok"

# 6. Build the component pkg
echo "→ pkgbuild → component.pkg"
pkgbuild \
  --root             "$BUILD_DIR/payload" \
  --identifier       "${BUNDLE_ID}.installer" \
  --version          "$VERSION" \
  --install-location "/" \
  --scripts          "$BUILD_DIR/scripts" \
  "$BUILD_DIR/component.pkg" >/dev/null

# 7. Wrap with productbuild for Welcome / License / Install / Done UI
echo "→ productbuild → ${NAME}.pkg"
PRODUCT_ARGS=(
  --distribution "$INSTALLER_DIR/distribution.xml"
  --resources    "$BUILD_DIR/resources"
  --package-path "$BUILD_DIR"
  "$OUT_DIR/${NAME}.pkg"
)
if [[ -n "${DEVELOPER_ID_INSTALLER:-}" ]]; then
  echo "→ Signing with: ${DEVELOPER_ID_INSTALLER}"
  productbuild "${PRODUCT_ARGS[@]}" --sign "$DEVELOPER_ID_INSTALLER" >/dev/null
else
  productbuild "${PRODUCT_ARGS[@]}" >/dev/null
fi

# 8. Verify
echo "→ Verifying"
pkgutil --check-signature "$OUT_DIR/${NAME}.pkg" 2>&1 | head -3 || true
echo
SIZE=$(du -h "$OUT_DIR/${NAME}.pkg" | awk '{print $1}')
echo "✓ ${OUT_DIR}/${NAME}.pkg  (${SIZE})"
echo
echo "What this installer does:"
echo "  1. Copies the CEP plugin to:"
echo "       ~/Library/Application Support/Adobe/CEP/extensions/AxisRenderNotifier/"
echo "  2. Sets PlayerDebugMode=1 in com.adobe.CSXS.{9,10,11,12}.plist"
echo "     (enables unsigned CEP extensions to load — official Adobe affordance)"
echo "  3. Plugin auto-appears in AE:"
echo "       Window → Extensions → Axis Render Notifier"
echo "     on the next AE launch. No UDT, no signing, no admin tooling."
echo

if [[ -z "${DEVELOPER_ID_INSTALLER:-}" ]]; then
  echo "Note: this build is UNSIGNED. macOS Gatekeeper will warn on first run."
  echo "      Right-click the .pkg → Open the first time to bypass."
  echo "      For a fully clean install (no Gatekeeper warning), sign with:"
  echo "        DEVELOPER_ID_INSTALLER=\"Developer ID Installer: Your Name (TEAMID)\" \\"
  echo "          npm run installer"
fi

# Clean intermediate build dir
rm -rf "$BUILD_DIR"
