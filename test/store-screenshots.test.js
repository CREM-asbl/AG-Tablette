import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function pngSize(file) {
  const buf = readFileSync(file);
  if (!buf.subarray(0, 8).equals(PNG_SIG)) throw new Error(`${file}: not a PNG`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe('store screenshots (Microsoft 10.1.1.3)', () => {
  it('exist at manifest sizes, no letterboxing placeholders', () => {
    for (const [name, w, h] of [
      ['screenshot-1920x1080.png', 1920, 1080],
      ['screenshot-1366x768.png', 1366, 768],
    ]) {
      const file = resolve(root, 'public/images/manifest', name);
      expect(existsSync(file), `${name} missing`).toBe(true);
      expect(pngSize(file)).toEqual({ width: w, height: h });
      // vraies UI pesent lourd ; les anciens placeholders webp faisaient ~25-30 Ko
      expect(readFileSync(file).length).toBeGreaterThan(40000);
    }
  });

  it('astro manifest references conforming screenshots', () => {
    const cfg = readFileSync(resolve(root, 'astro.config.mjs'), 'utf-8');
    expect(cfg).toContain('screenshot-1920x1080.png');
    expect(cfg).toContain('screenshot-1366x768.png');
    expect(cfg).toContain("form_factor: 'wide'");
    expect(cfg).toContain("form_factor: 'narrow'");
    expect(cfg).not.toContain('screenshot1.webp');
    expect(cfg).not.toContain('screenshot2.webp');
  });
});
