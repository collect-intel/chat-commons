#!/bin/bash
# Create source code submission package for Firefox AMO reviewers

set -e

echo "📦 Creating source code submission package..."

# Get version from manifest
VERSION=$(grep '"version"' extensions/firefox/manifest.json | head -1 | sed -E 's/.*"version": "([^"]+)".*/\1/')

# Create temp directory
TEMP_DIR=$(mktemp -d)
SOURCE_DIR="$TEMP_DIR/chat-commons-source-v$VERSION"

mkdir -p "$SOURCE_DIR"

# Copy essential source files and directories
cp -r extensions "$SOURCE_DIR/"
cp -r app "$SOURCE_DIR/"
cp -r prisma "$SOURCE_DIR/"
cp -r scripts "$SOURCE_DIR/"
cp -r public "$SOURCE_DIR/"

# Copy config files
cp package.json "$SOURCE_DIR/"
cp pnpm-lock.yaml "$SOURCE_DIR/"
cp tsconfig.json "$SOURCE_DIR/"
cp next.config.ts "$SOURCE_DIR/"
cp tailwind.config.ts "$SOURCE_DIR/"

# Copy documentation
cp README.md "$SOURCE_DIR/"
cp FIREFOX_BUILD_INSTRUCTIONS.md "$SOURCE_DIR/"
cp FIREFOX_REVIEW_NOTES.md "$SOURCE_DIR/"

# Create .env.example (don't include real .env)
cat > "$SOURCE_DIR/.env.example" << 'EOF'
# Example environment variables for building the extension
# Replace with your actual production values

APP_ORIGIN=https://chatcommons.org
INGRESS_SECRET=your-production-secret-here

# These are for the web app (not needed for extension build)
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...
OPENROUTER_API_KEY=sk-or-...
SCRAPINGBEE_API_KEY=...
WEVAL_API_BASE_URL=http://localhost:8888
WEVAL_API_KEY=...
ADMIN_KEY=...
OWNER_TOKEN_PEPPER=...
EOF

# Create reviewer instructions
cat > "$SOURCE_DIR/BUILD_FOR_REVIEWERS.txt" << 'EOF'
Firefox Extension - Source Code Submission
==========================================

This package contains the complete source code for the Chat Commons
Firefox extension (chat-commons@chatcommons.org).

QUICK BUILD
-----------

1. Install dependencies:
   pnpm install

2. Build the extension:
   APP_ORIGIN="https://chatcommons.org" \
   INGRESS_SECRET="ChatCommons101" \
   pnpm build:extension

3. Create ZIP:
   pnpm ext:zip

   Output: build/captures-firefox-v1.0.0.zip

DETAILED DOCUMENTATION
----------------------

See FIREFOX_BUILD_INSTRUCTIONS.md for complete build documentation.

WHAT THE BUILD DOES
-------------------

The build process:
1. Compiles TypeScript to JavaScript using esbuild
2. Injects production credentials (scripts/inject-secret.js)
3. Removes localhost permissions from manifest
4. Validates and packages the extension

All transformations are transparent and documented in the scripts/ directory.

REPRODUCIBILITY
---------------

The build is fully reproducible. Running the above commands should
produce a ZIP file identical to the submitted version.

CONTACT
-------

For questions about this submission: [your-email@domain.com]
EOF

# Create the ZIP
cd "$TEMP_DIR"
ZIP_NAME="chat-commons-source-v$VERSION.zip"
zip -r "$ZIP_NAME" "chat-commons-source-v$VERSION" > /dev/null

# Move to project root
mv "$ZIP_NAME" "$OLDPWD/"

# Cleanup
rm -rf "$TEMP_DIR"

echo "✅ Created: $ZIP_NAME"
echo ""
echo "This package contains:"
echo "  - All source code (extensions/, app/, scripts/)"
echo "  - Build scripts and configuration"
echo "  - Documentation for reviewers"
echo ""
echo "Upload this ZIP to Firefox AMO as your source code submission."
