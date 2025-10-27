#!/bin/bash
# Production readiness verification script for Firefox extension

set -e

echo "🔍 Verifying Firefox extension production build..."
echo ""

BUILD_DIR="build/firefox"
ERRORS=0

# Check 1: Build directory exists
if [ ! -d "$BUILD_DIR" ]; then
  echo "❌ Build directory not found: $BUILD_DIR"
  echo "   Run: pnpm release:ext first"
  exit 1
fi

# Check 2: Manifest exists
if [ ! -f "$BUILD_DIR/manifest.json" ]; then
  echo "❌ manifest.json not found"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ manifest.json found"
fi

# Check 3: No localhost in manifest (should be auto-stripped by inject-secret.js)
if grep -q "localhost" "$BUILD_DIR/manifest.json"; then
  echo "❌ localhost URLs found in manifest.json (inject-secret.js should have removed these)"
  grep -n "localhost" "$BUILD_DIR/manifest.json"
  echo "   Note: Source manifests CAN have localhost (for dev), but builds should not"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ No localhost URLs in manifest (auto-stripped during build)"
fi

# Check 4: Secret is injected
if grep -q "SUPER_SECRET_VALUE" "$BUILD_DIR/background.js"; then
  echo "❌ SUPER_SECRET_VALUE placeholder found (secret not injected)"
  echo "   Set INGRESS_SECRET env var and rebuild"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ Production secret injected"
fi

# Check 5: APP_ORIGIN is production
if grep -q "http://localhost:8886" "$BUILD_DIR/background.js"; then
  echo "❌ Development APP_ORIGIN found (should be production URL)"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ Production APP_ORIGIN configured"
fi

# Check 6: Required files exist
REQUIRED_FILES=(
  "background.js"
  "content.js"
  "content.css"
  "popup/popup.html"
  "popup/popup.js"
  "options.html"
  "options.js"
  "icons/icon16.png"
  "icons/icon48.png"
  "icons/icon96.png"
)

for file in "${REQUIRED_FILES[@]}"; do
  if [ ! -f "$BUILD_DIR/$file" ]; then
    echo "❌ Missing required file: $file"
    ERRORS=$((ERRORS + 1))
  fi
done

if [ $ERRORS -eq 0 ]; then
  echo "✅ All required files present"
fi

# Check 7: Manifest version
VERSION=$(grep '"version"' "$BUILD_DIR/manifest.json" | head -1 | sed -E 's/.*"version": "([^"]+)".*/\1/')
echo ""
echo "📦 Extension version: $VERSION"

# Check 8: ZIP file exists
ZIPFILE="build/captures-firefox-v${VERSION}.zip"
if [ -f "$ZIPFILE" ]; then
  echo "✅ ZIP file created: $ZIPFILE"
  echo "   Size: $(du -h "$ZIPFILE" | cut -f1)"
else
  echo "⚠️  ZIP file not found: $ZIPFILE"
  echo "   (This is OK if you just ran build:ext:release without ext:zip)"
fi

# Summary
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ $ERRORS -eq 0 ]; then
  echo "✅ Firefox extension is READY for production!"
  echo ""
  echo "Next steps:"
  echo "  1. Test locally: Load build/firefox/ as temporary add-on"
  echo "  2. Verify all features work with production API"
  echo "  3. Submit $ZIPFILE to Firefox Add-ons (addons.mozilla.org)"
else
  echo "❌ Found $ERRORS issue(s). Fix before shipping."
  exit 1
fi
