#!/usr/bin/env node
/**
 * Bump extension manifest versions in Chrome and Firefox to a specific semver
 * or by a bump type (major|minor|patch).
 *
 * Usage:
 *   node scripts/ext-bump-version.js 1.2.3
 *   node scripts/ext-bump-version.js --type patch
 */

const fs = require('fs');
const path = require('path');

const chromeManifestPath = path.join(__dirname, '..', 'extensions', 'chrome', 'manifest.json').replace('/scripts/..', '');
const firefoxManifestPath = path.join(__dirname, '..', 'extensions', 'firefox', 'manifest.json').replace('/scripts/..', '');

function readJSON(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(content);
}

function writeJSON(filePath, data) {
  const json = JSON.stringify(data, null, 2) + '\n';
  fs.writeFileSync(filePath, json, 'utf8');
}

function normalizeSemver(v) {
  // Ensure three-part semver for Chrome
  const parts = String(v).split('.').map(n => String(parseInt(n, 10)));
  while (parts.length < 3) parts.push('0');
  return parts.slice(0, 3).join('.');
}

function bump(v, type) {
  const [maj, min, pat] = normalizeSemver(v).split('.').map(n => parseInt(n, 10));
  if (type === 'major') return `${maj + 1}.0.0`;
  if (type === 'minor') return `${maj}.${min + 1}.0`;
  return `${maj}.${min}.${pat + 1}`;
}

function parseArgs() {
  const args = process.argv.slice(2);
  if (args[0] && !args[0].startsWith('--')) {
    return { version: args[0] };
  }
  const typeFlagIndex = args.findIndex(a => a === '--type');
  if (typeFlagIndex !== -1 && args[typeFlagIndex + 1]) {
    const type = args[typeFlagIndex + 1];
    if (!['major', 'minor', 'patch'].includes(type)) {
      console.error('Invalid --type. Use major|minor|patch');
      process.exit(1);
    }
    return { type };
  }
  console.error('Provide a version (e.g., 1.2.3) or --type major|minor|patch');
  process.exit(1);
}

function main() {
  const { version, type } = parseArgs();

  const chrome = readJSON(chromeManifestPath);
  const firefox = readJSON(firefoxManifestPath);

  let targetVersion = version ? normalizeSemver(version) : bump(firefox.version || chrome.version || '0.0.0', type);

  // Update manifests
  chrome.version = targetVersion; // Chrome accepts 3-part semver
  firefox.version = targetVersion;

  writeJSON(chromeManifestPath, chrome);
  writeJSON(firefoxManifestPath, firefox);

  console.log(`Updated manifest versions to ${targetVersion}`);
}

main();


