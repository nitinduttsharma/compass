// scripts/update-version.js
// ES Module version - Auto-updates version from package.json (source of truth)
// Falls back to git tag if package.json is unavailable.
// Updates: .env, tauri.conf.json
//
// FIX: previously read version from `git describe --tags` which meant manually
// bumping package.json had no effect — the last git tag always won.
// Now package.json is the single source of truth. Tag the repo after bumping.

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

try {
  // ✅ Read version from package.json (source of truth)
  let version = 'dev';
  if (existsSync('package.json')) {
    const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));
    version = pkg.version || 'dev';
  }

  // Fallback to git tag only if package.json had no version
  if (!version || version === 'dev') {
    try {
      const gitTag = execSync('git describe --tags --abbrev=0', { encoding: 'utf-8' }).trim();
      version = gitTag.replace(/^v/, '');
    } catch {
      version = 'dev';
    }
  }

  // Get commit hash
  let commitHash = 'local';
  try {
    commitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();
  } catch { /* not a git repo */ }

  // Build timestamp
  const buildTime = new Date().toISOString();

  console.log('🏷️  Version:', version);
  console.log('');

  // Update .env
  writeFileSync('.env', `VITE_APP_VERSION=${version}\nVITE_GIT_COMMIT=${commitHash}\nVITE_BUILD_TIME=${buildTime}\n`);
  console.log('✅ .env');

  // Update tauri.conf.json
  const tauriPath = join('src-tauri', 'tauri.conf.json');
  if (existsSync(tauriPath)) {
    const config = JSON.parse(readFileSync(tauriPath, 'utf-8'));
    config.version = version;
    writeFileSync(tauriPath, JSON.stringify(config, null, 2) + '\n');
    console.log('✅ tauri.conf.json');
  }

  console.log('');
  console.log('🎉 Version synced:', version);

} catch (error) {
  console.warn('⚠️  Could not determine version, using dev');
  writeFileSync('.env', `VITE_APP_VERSION=dev\nVITE_GIT_COMMIT=local\nVITE_BUILD_TIME=${new Date().toISOString()}\n`);
}
