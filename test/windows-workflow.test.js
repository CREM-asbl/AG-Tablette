import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('windows store workflow', () => {
  it('references versioned packaging project and MSSTORE secrets', () => {
    const yml = readFileSync(resolve(root, '.github/workflows/pwa-windows-store.yml'), 'utf-8');
    expect(yml).toContain('packaging/windows/MyApp.Store/MyApp.Store.wapproj');
    expect(yml).toContain('9N7GCZKN4404');
    for (const s of [
      'MSSTORE_TENANT_ID',
      'MSSTORE_SELLER_ID',
      'MSSTORE_CLIENT_ID',
      'MSSTORE_CLIENT_SECRET',
    ]) {
      expect(yml).toContain(s);
    }
    expect(yml).toContain('msstore submission publish');
  });

  it('documents secrets outside versioned workflow', () => {
    const doc = readFileSync(resolve(root, '.github/MSSTORE_SECRETS.md'), 'utf-8');
    expect(doc).toContain('MSSTORE_TENANT_ID');
    expect(doc).toContain('Partner Center');
  });
});
