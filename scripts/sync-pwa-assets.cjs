const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const files = ['swPolicy.mjs', 'viteServiceWorkerPlugin.mjs', 'pwaRuntime.js', 'pushBinding.mjs', 'PushPreferences.jsx', 'PushPreferences.css'];
const targets = [
  'apps/frontend-user/src/shared/pwa',
  'apps/frontend-admin/src/shared/pwa',
];

const checkOnly = process.argv.includes('--check');

for (const file of files) {
  const sourcePath = path.join(root, 'scripts/pwa', file);
  const source = fs.readFileSync(sourcePath, 'utf8').replace(/\r\n/g, '\n');
  const header = `/* Synced from scripts/pwa/${file}. Run node scripts/sync-pwa-assets.cjs to update. */\n`;
  const expected = header + source;

  for (const targetDir of targets) {
    const dest = path.join(root, targetDir, file);
    if (checkOnly) {
      if (!fs.existsSync(dest) || fs.readFileSync(dest, 'utf8').replace(/\r\n/g, '\n') !== expected) {
        throw new Error(`PWA helper drifted: ${targetDir}/${file}. Run node scripts/sync-pwa-assets.cjs.`);
      }
    } else {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, expected, 'utf8');
    }
  }
}

console.log(`${checkOnly ? 'Verified' : 'Synced'} ${files.length * targets.length} PWA build helper files.`);
