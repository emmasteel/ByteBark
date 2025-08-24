#!/usr/bin/env node
/**
 * Cross-platform asset copy script.
 * Copies client css directory into dist/public/css after build.
 */
const fs = require('fs');
const path = require('path');

const sourceDir = path.join(__dirname, '..', 'src', 'client', 'css');
const destDir = path.join(__dirname, '..', 'dist', 'public', 'css');

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

try {
  copyRecursive(sourceDir, destDir);
  console.log(`[copy-assets] Copied CSS from ${sourceDir} to ${destDir}`);
} catch (err) {
  console.error('[copy-assets] Failed to copy assets:', err);
  process.exit(1);
}
