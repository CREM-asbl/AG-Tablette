import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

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

  it('manifest exposes an opaque 512 any icon (PWABuilder base image)', () => {
    const cfg = readFileSync(resolve(root, 'astro.config.mjs'), 'utf-8');
    expect(cfg).toContain('icon-512-any.png');
    expect(cfg).toContain("sizes: '512x512'");
    expect(cfg).toContain("purpose: 'any'");
    const file = resolve(root, 'public/images/manifest/icon-512-any.png');
    expect(existsSync(file), 'icon-512-any.png missing').toBe(true);
    const buf = readFileSync(file);
    expect(buf.subarray(0, 8).equals(PNG_SIG)).toBe(true);
    // IHDR: 512x512, color type 2 (truecolor RGB, no alpha channel)
    expect(buf.readUInt32BE(16)).toBe(512);
    expect(buf.readUInt32BE(20)).toBe(512);
    expect(buf[25]).toBe(2);
  });
});
