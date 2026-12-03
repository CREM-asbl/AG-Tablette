import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('windows packaging versioning', () => {
  it('pwabuilder manifest version matches package.json', () => {
    const file = resolve(root, 'packaging/windows/pwabuilder-manifest.json');
    expect(existsSync(file)).toBe(true);
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf-8'));
    const manifest = JSON.parse(readFileSync(file, 'utf-8'));
    expect(manifest.version).toBe(pkg.version);
    expect(manifest.packageId).toBe('9N7GCZKN4404');
    expect(manifest.manifestUrl).toBe('https://ag.crem.be/manifest.json');
  });

  it('packaging README documents wapproj path and product id', () => {
    const readme = readFileSync(resolve(root, 'packaging/windows/README.md'), 'utf-8');
    expect(readme).toContain('MyApp.Store.wapproj');
    expect(readme).toContain('9N7GCZKN4404');
  });
});
