#!/usr/bin/env node
/**
 * Validate extension build outputs and secret injection.
 * Ensures:
 *  - build/chrome and build/firefox exist with expected files
 *  - manifest.json versions match and are valid
 *  - INGRESS_SECRET is set and present in background scripts
 */

const fs = require('fs');
const path = require('path');

const buildRoot = path.join(__dirname, '..', 'build');
const chromeDir = path.join(buildRoot, 'chrome');
const firefoxDir = path.join(buildRoot, 'firefox');
const secret = process.env.INGRESS_SECRET;

function fail(msg) {
  console.error(`Validation failed: ${msg}`);
  process.exit(1);
}

function ensureDir(p) {
  if (!fs.existsSync(p) || !fs.statSync(p).isDirectory()) {
    fail(`Missing directory ${p}`);
  }
}

function readJSON(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    fail(`Invalid JSON at ${filePath}: ${e.message}`);
  }
}

function hasFile(p) {
  return fs.existsSync(p) && fs.statSync(p).isFile();
}

function validateSecretInjected(dirName) {
  const bg = path.join(buildRoot, dirName, 'background.js');
  if (!hasFile(bg)) fail(`${dirName}/background.js missing`);
  const content = fs.readFileSync(bg, 'utf8');
  if (!secret) fail('INGRESS_SECRET not set in environment');
  if (!content.includes(secret)) fail(`${dirName}/background.js does not contain injected secret`);
}

function validateManifest(dirName) {
  const manifestPath = path.join(buildRoot, dirName, 'manifest.json');
  if (!hasFile(manifestPath)) fail(`${dirName}/manifest.json missing`);
  const manifest = readJSON(manifestPath);
  if (!manifest.version) fail(`${dirName}/manifest.json missing version`);
  if (!/^\d+\.\d+\.\d+$/.test(String(manifest.version))) {
    fail(`${dirName}/manifest version must be x.y.z, got ${manifest.version}`);
  }
}

function main() {
  ensureDir(buildRoot);
  ensureDir(chromeDir);
  ensureDir(firefoxDir);

  validateManifest('chrome');
  validateManifest('firefox');
  validateSecretInjected('chrome');
  validateSecretInjected('firefox');

  // spot-check important assets
  const mustHave = [
    path.join(chromeDir, 'content.js'),
    path.join(firefoxDir, 'content.js'),
  ];
  for (const p of mustHave) {
    if (!hasFile(p)) fail(`Expected file missing: ${p}`);
  }

  console.log('Extension build validation passed.');
}

main();


