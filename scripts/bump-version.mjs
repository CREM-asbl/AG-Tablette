import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageJsonPath = resolve(rootDir, 'package.json');
const twaManifestPath = resolve(rootDir, 'android/twa/twa-manifest.json');
const pwabuilderManifestPath = resolve(rootDir, 'packaging/windows/pwabuilder-manifest.json');

export function parseVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  if (!match) throw new Error(`Version invalide: "${version}" (attendu: X.Y.Z)`);
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

export function bumpPatch(version) {
  const { major, minor, patch } = parseVersion(version);
  return `${major}.${minor}.${patch + 1}`;
}

export function bumpMinor(version) {
  const { major, minor } = parseVersion(version);
  return `${major}.${minor + 1}.0`;
}

export function bumpMajor(version) {
  const { major } = parseVersion(version);
  return `${major + 1}.0.0`;
}

export function bumpVersion(version, type = 'patch') {
  switch (type) {
    case 'major': return bumpMajor(version);
    case 'minor': return bumpMinor(version);
    case 'patch':
    default: return bumpPatch(version);
  }
}

export function versionCodeFor(version, currentCode = 0) {
  const { major, minor, patch } = parseVersion(version);
  const computed = major * 10000 + minor * 100 + patch;
  return Math.max(computed, Number(currentCode || 0) + 1);
}

function isDocsOnlyFile(file) {
  return file.startsWith('docs/') || /\.md$/i.test(file);
}

/**
 * Décide quoi faire au merge d'une PR (ou en déclenchement manuel) :
 * - label `no-version-bump`          -> skip
 * - version déjà changée par la PR   -> tag (on ne bump pas une 2e fois)
 * - PR docs uniquement               -> skip
 * - sinon                            -> bump, du type donné par les labels
 *   `version:major` > `version:minor` > patch, ou `manualType` si fourni.
 * `previousVersion` est la version de package.json avant le merge (null en dispatch).
 *
 * Phase `pre-merge` (bump poussé sur la branche PR avant le merge, pour que
 * le merge soit le seul push master = un seul rollout App Hosting) :
 * le cas « déjà bumpé » devient un skip (« rien à pousser, le tag se fera
 * après le merge ») au lieu d'un tag. Dans ce cas, `previousVersion` est la
 * version au merge-base de la branche (pas la pointe de master, qui peut
 * avoir avancé depuis le fork de la branche).
 */
export function planVersionBump({ labels = [], files = [], currentVersion, previousVersion = null, manualType = null, phase = 'post-merge' } = {}) {
  if (labels.includes('no-version-bump')) {
    return { action: 'skip', reason: 'label no-version-bump' };
  }
  if (!manualType && previousVersion && currentVersion !== previousVersion) {
    if (phase === 'pre-merge') {
      return { action: 'skip', reason: 'version déjà bumpée sur la branche PR' };
    }
    return { action: 'tag', version: currentVersion };
  }
  if (!manualType && files.length > 0 && files.every(isDocsOnlyFile)) {
    return { action: 'skip', reason: 'PR docs uniquement' };
  }
  const validTypes = ['patch', 'minor', 'major'];
  let type = 'patch';
  if (manualType && validTypes.includes(manualType)) type = manualType;
  else if (labels.includes('version:major')) type = 'major';
  else if (labels.includes('version:minor')) type = 'minor';
  return { action: 'bump', type };
}

function syncTwaManifest(version) {
  const manifest = JSON.parse(readFileSync(twaManifestPath, 'utf-8'));
  manifest.appVersionName = version;
  manifest.appVersion = version;
  manifest.appVersionCode = versionCodeFor(version, manifest.appVersionCode);
  writeFileSync(twaManifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest.appVersionCode;
}

function syncPwabuilderManifest(version) {
  if (!existsSync(pwabuilderManifestPath)) return;
  const manifest = JSON.parse(readFileSync(pwabuilderManifestPath, 'utf-8'));
  if (manifest.version === version) return;
  manifest.version = version;
  writeFileSync(pwabuilderManifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

function main() {
  const args = process.argv.slice(2);
  const typeArg = args.find(a => a.startsWith('--type='));
  const type = typeArg ? typeArg.split('=')[1] : 'patch';
  const validTypes = ['patch', 'minor', 'major'];
  if (!validTypes.includes(type)) {
    console.error(`Type invalide: ${type}. Attendu: patch, minor, major`);
    process.exit(1);
  }
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node scripts/bump-version.mjs [--type=patch|minor|major] [--check|--dry-run] [--plan]');
    return;
  }
  const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
  if (args.includes('--plan')) {
    // Utilisé par .github/workflows/bump-version.yml : lit le contexte
    // (labels PR, fichiers changés, version avant merge) depuis l'env et
    // affiche le plan au format clé=valeur (action/type/version/reason).
    const plan = planVersionBump({
      labels: JSON.parse(process.env.BUMP_LABELS || '[]'),
      files: JSON.parse(process.env.BUMP_FILES || '[]'),
      currentVersion: pkg.version,
      previousVersion: process.env.BUMP_PREVIOUS_VERSION || null,
      manualType: process.env.BUMP_MANUAL_TYPE || null,
      phase: process.env.BUMP_PHASE || 'post-merge',
    });
    console.log(`action=${plan.action}`);
    if (plan.type) console.log(`type=${plan.type}`);
    if (plan.version) console.log(`version=${plan.version}`);
    if (plan.reason) console.log(`reason=${plan.reason}`);
    return;
  }
  const next = bumpVersion(pkg.version, type);
  if (args.includes('--check') || args.includes('--dry-run')) {
    console.log(`would bump (${type}): ${pkg.version} -> ${next}`);
    return;
  }
  pkg.version = next;
  writeFileSync(packageJsonPath, `${JSON.stringify(pkg, null, 2)}\n`);
  const versionCode = syncTwaManifest(next);
  syncPwabuilderManifest(next);
  console.log(`version: ${next} (versionCode: ${versionCode})`);
}

const invokedDirectly =
  process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (invokedDirectly) main();
