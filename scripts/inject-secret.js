#!/usr/bin/env node

require('dotenv').config();

/**
 * @description Injects a secret from an environment variable into the extension's background scripts.
 * This script is intended for production builds to avoid hardcoding secrets in the source code.
 * It replaces a placeholder string in the build output files with the real secret.
 *
 * @usage INGRESS_SECRET="your-real-secret" node scripts/inject-secret.js
 */

const fs = require('fs');
const path = require('path');

// 1. Get the secret from the environment variable.
const secret = process.env.INGRESS_SECRET;
const appOrigin = process.env.APP_ORIGIN;

const secretPlaceholder = 'SUPER_SECRET_VALUE';
const originPlaceholder = 'http://localhost:8886';

// 2. Define the path to the build directory where the extension files are copied.
const buildDir = path.join(__dirname, '..', 'build');

// 3. Validate that the secrets are provided for production.
if (!secret || !appOrigin) {
  console.error('Error: INGRESS_SECRET and APP_ORIGIN environment variables must be set for a production build.');
  console.error('Usage: INGRESS_SECRET="your-secret" APP_ORIGIN="https://your-app.com" node scripts/inject-secret.js');
  process.exit(1);
}

// 4. Specify the files that need secrets injected.
// We target content.js because all modules are bundled there.
const filesToUpdate = [
  path.join(buildDir, 'chrome', 'background.js'),
  path.join(buildDir, 'firefox', 'background.js'),
  path.join(buildDir, 'chrome', 'content.js'),
  path.join(buildDir, 'firefox', 'content.js'),
  path.join(buildDir, 'chrome', 'popup', 'popup.js'),
  path.join(buildDir, 'firefox', 'popup', 'popup.js'),
  path.join(buildDir, 'chrome', 'config', 'origin.js'),
  path.join(buildDir, 'firefox', 'config', 'origin.js'),
];

// 5. Iterate over each file, read its content, replace the placeholder, and write it back.
filesToUpdate.forEach(filePath => {
  if (!fs.existsSync(filePath)) {
    console.warn(`Warning: File not found, skipping: ${filePath}`);
    return;
  }

  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;

    if (content.includes(secretPlaceholder)) {
      content = content.replace(new RegExp(secretPlaceholder, 'g'), secret);
      console.log(`Successfully injected INGRESS_SECRET into ${filePath}`);
      modified = true;
    }

    if (content.includes(originPlaceholder)) {
      content = content.replace(new RegExp(originPlaceholder, 'g'), appOrigin);
      console.log(`Successfully injected APP_ORIGIN into ${filePath}`);
      modified = true;
    }

    if (modified) {
      fs.writeFileSync(filePath, content, 'utf8');
    } else {
      console.warn(`Warning: No placeholders found in ${filePath}.`);
    }

  } catch (error) {
    console.error(`Error processing file ${filePath}:`, error);
    process.exit(1);
  }
});

// 6. Clean up manifest.json files (remove localhost permissions for production)
const manifestFiles = [
  path.join(buildDir, 'chrome', 'manifest.json'),
  path.join(buildDir, 'firefox', 'manifest.json'),
];

manifestFiles.forEach(manifestPath => {
  if (!fs.existsSync(manifestPath)) {
    console.warn(`Warning: Manifest not found, skipping: ${manifestPath}`);
    return;
  }

  try {
    const manifestContent = fs.readFileSync(manifestPath, 'utf8');
    const manifest = JSON.parse(manifestContent);

    // Remove localhost entries from host_permissions
    if (Array.isArray(manifest.host_permissions)) {
      const originalLength = manifest.host_permissions.length;
      manifest.host_permissions = manifest.host_permissions.filter(
        permission => !permission.includes('localhost')
      );

      const removedCount = originalLength - manifest.host_permissions.length;
      if (removedCount > 0) {
        // Write back the cleaned manifest
        fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
        console.log(`Successfully removed ${removedCount} localhost permission(s) from ${manifestPath}`);
      }
    }
  } catch (error) {
    console.error(`Error processing manifest ${manifestPath}:`, error);
    process.exit(1);
  }
});

console.log('Production build preparation complete.');
