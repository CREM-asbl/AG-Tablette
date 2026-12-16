import { describe, it, expect } from 'vitest';
import { bumpPatch, bumpMinor, bumpMajor, bumpVersion, parseVersion, versionCodeFor, planVersionBump } from '../../scripts/bump-version.mjs';

describe('bump-version', () => {
  it('parse la version semver', () => {
    expect(parseVersion('1.5.2')).toEqual({ major: 1, minor: 5, patch: 2 });
  });

  it('rejette une version invalide', () => {
    expect(() => parseVersion('1.5')).toThrow();
    expect(() => parseVersion('abc')).toThrow();
  });

  it('incremente le patch', () => {
    expect(bumpPatch('1.5.2')).toBe('1.5.3');
    expect(bumpPatch('1.5.9')).toBe('1.5.10');
  });

  it('incremente le minor', () => {
    expect(bumpMinor('1.5.2')).toBe('1.6.0');
    expect(bumpMinor('1.9.5')).toBe('1.10.0');
  });

  it('incremente le major', () => {
    expect(bumpMajor('1.5.2')).toBe('2.0.0');
    expect(bumpMajor('9.9.9')).toBe('10.0.0');
  });

  it('bumpVersion dispatch correctement', () => {
    expect(bumpVersion('1.5.2', 'patch')).toBe('1.5.3');
    expect(bumpVersion('1.5.2', 'minor')).toBe('1.6.0');
    expect(bumpVersion('1.5.2', 'major')).toBe('2.0.0');
    expect(bumpVersion('1.5.2')).toBe('1.5.3'); // default patch
  });

  it('calcule un versionCode monotone croissant', () => {
    expect(versionCodeFor('1.5.3', 151)).toBe(10503);
    expect(versionCodeFor('1.5.3', 10502)).toBe(10503);
    expect(versionCodeFor('1.5.3', 99999)).toBe(100000);
  });
});

describe('planVersionBump (bump au merge de PR)', () => {
  it('bump patch par défaut au merge d\'une PR sans label', () => {
    const plan = planVersionBump({
      labels: [],
      files: ['src/components/Foo.js'],
      currentVersion: '1.5.29',
      previousVersion: '1.5.29',
    });
    expect(plan).toMatchObject({ action: 'bump', type: 'patch' });
  });

  it('respecte les labels version:minor et version:major (major prioritaire)', () => {
    expect(planVersionBump({
      labels: ['version:minor'],
      files: ['src/a.js'],
      currentVersion: '1.5.29',
      previousVersion: '1.5.29',
    }).type).toBe('minor');
    expect(planVersionBump({
      labels: ['version:minor', 'version:major'],
      files: ['src/a.js'],
      currentVersion: '1.5.29',
      previousVersion: '1.5.29',
    }).type).toBe('major');
  });

  it('ne bump pas une PR docs uniquement', () => {
    const plan = planVersionBump({
      labels: [],
      files: ['docs/versioning-ci.md', 'README.md'],
      currentVersion: '1.5.29',
      previousVersion: '1.5.29',
    });
    expect(plan.action).toBe('skip');
  });

  it('le label no-version-bump désactive le bump, même avec version:minor', () => {
    const plan = planVersionBump({
      labels: ['version:minor', 'no-version-bump'],
      files: ['src/a.js'],
      currentVersion: '1.5.29',
      previousVersion: '1.5.29',
    });
    expect(plan.action).toBe('skip');
  });

  it('tague seulement si la PR a déjà bumpé la version elle-même', () => {
    const plan = planVersionBump({
      labels: [],
      files: ['package.json', 'scripts/bump-version.mjs'],
      currentVersion: '1.5.31',
      previousVersion: '1.5.29',
    });
    expect(plan).toMatchObject({ action: 'tag', version: '1.5.31' });
  });

  it('le déclenchement manuel (dispatch) bump du type demandé', () => {
    const plan = planVersionBump({
      labels: [],
      files: [],
      currentVersion: '1.5.29',
      previousVersion: null,
      manualType: 'minor',
    });
    expect(plan).toMatchObject({ action: 'bump', type: 'minor' });
  });
});

describe('planVersionBump phase pre-merge (bump sur la branche PR)', () => {
  it('bump le type du label version:* sur la branche, avant le merge', () => {
    const plan = planVersionBump({
      labels: ['version:minor'],
      files: ['src/a.js'],
      currentVersion: '1.5.29',
      previousVersion: '1.5.29',
      phase: 'pre-merge',
    });
    expect(plan).toMatchObject({ action: 'bump', type: 'minor' });
  });

  it('ne re-bumpe pas si la branche a déjà bumpé (label ré-appliqué ou bump manuel)', () => {
    const plan = planVersionBump({
      labels: ['version:patch'],
      files: ['src/a.js', 'package.json'],
      currentVersion: '1.5.30',
      previousVersion: '1.5.29',
      phase: 'pre-merge',
    });
    expect(plan.action).toBe('skip');
    expect(plan.reason).toMatch(/déjà bumpée/);
  });

  it('skip aussi en pre-merge pour une PR docs uniquement', () => {
    const plan = planVersionBump({
      labels: ['version:patch'],
      files: ['docs/versioning-ci.md'],
      currentVersion: '1.5.29',
      previousVersion: '1.5.29',
      phase: 'pre-merge',
    });
    expect(plan.action).toBe('skip');
  });
});
