#!/usr/bin/env node
/**
 * Zip build/chrome and build/firefox into versioned ZIP files under build/
 * using the manifest version. Output files:
 *   build/captures-chrome-vX.Y.Z.zip
 *   build/captures-firefox-vX.Y.Z.zip
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const buildRoot = path.join(__dirname, '..', 'build');

function readJSON(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function zipDir(srcDir, outZipPath) {
  // Use system zip for portability; ensure contents are zipped, not parent folder
  const prev = process.cwd();
  process.chdir(srcDir);
  try {
    execSync(`zip -qr ${outZipPath} .`);
  } finally {
    process.chdir(prev);
  }
}

function main() {
  const chromeManifest = readJSON(path.join(buildRoot, 'chrome', 'manifest.json'));
  const firefoxManifest = readJSON(path.join(buildRoot, 'firefox', 'manifest.json'));
  const version = chromeManifest.version || firefoxManifest.version || '0.0.0';

  const chromeZip = path.join(buildRoot, `captures-chrome-v${version}.zip`);
  const firefoxZip = path.join(buildRoot, `captures-firefox-v${version}.zip`);

  // Remove existing zips if any
  [chromeZip, firefoxZip].forEach(p => { if (fs.existsSync(p)) fs.rmSync(p); });

  zipDir(path.join(buildRoot, 'chrome'), chromeZip);
  zipDir(path.join(buildRoot, 'firefox'), firefoxZip);

  console.log('Created ZIPs:');
  console.log(chromeZip);
  console.log(firefoxZip);
}

main();


