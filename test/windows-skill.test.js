import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skill = '.github/skills/packaging-windows-store/SKILL.md';
const doc = 'packaging/windows/PROCEDURE-LOCALE.md';

describe('windows store packaging skill', () => {
  it('skill covers 100% local flow', () => {
    expect(existsSync(resolve(root, skill))).toBe(true);
    const md = readFileSync(resolve(root, skill), 'utf-8');
    for (const s of [
      'capture-store-screenshots',
      'sync-windows-packaging-version',
      'msbuild',
      'msstore submission publish',
      '9N7GCZKN4404',
      'PWABuilder',
      'MSSTORE_',
    ]) {
      expect(md).toContain(s);
    }
  });

  it('short local doc exists with checklist', () => {
    expect(existsSync(resolve(root, doc))).toBe(true);
    const md = readFileSync(resolve(root, doc), 'utf-8');
    for (const s of ['capture-store-screenshots', 'msbuild', 'msstore', 'Partner Center']) {
      expect(md).toContain(s);
    }
  });
});
