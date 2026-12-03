// Aligne la version du packaging Windows sur package.json.
// Usage: node scripts/sync-windows-packaging-version.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf-8'));
const file = new URL('../packaging/windows/pwabuilder-manifest.json', import.meta.url);
const manifest = JSON.parse(readFileSync(file, 'utf-8'));
manifest.version = pkg.version;
writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
console.log(`packaging/windows version -> ${pkg.version}`);
