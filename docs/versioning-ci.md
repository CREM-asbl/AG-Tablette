# Versionnage automatique (au merge de PR, bump avant merge)

## Principe

- `package.json` est la source de vérité.
- Le bump se fait **sur la branche de la PR, avant le merge**
  (`.github/workflows/bump-version.yml`, job `bump-pr-branch`) : le merge
  devient le seul push sur `master`, donc **un seul rollout App Hosting, avec
  la bonne version dès la première diffusion**. La logique de décision est
  dans `planVersionBump()` (`scripts/bump-version.mjs`, testée dans
  `test/scripts/bump-version.test.js`), appelée via
  `node scripts/bump-version.mjs --plan` avec une phase explicite
  (`pre-merge` ou `post-merge`).

## Parcours normal

1. Ouvrir la PR, attendre CI + review.
2. Quand la PR est prête à merger, appliquer **un** label de bump :
   `version:patch`, `version:minor` ou `version:major`.
   Le workflow bump la version sur la branche et y pousse un commit
   `chore(release): bump version to X.Y.Z [skip ci]`.
3. Attendre que la CI repasse sur ce commit (et ré-approuver si
   l'approbation a été invalidée par le nouveau commit).
4. Merger normalement. Après le merge, le job `bump-post-merge` détecte que
   la version a déjà été bumpée par la PR et pose seulement le tag `vX.Y.Z` —
   **aucun commit supplémentaire sur `master`, aucun rollout en plus**.

## Labels

| Label | Effet |
|---|---|
| `version:patch` | Au moment où le label est appliqué : bump patch **sur la branche PR** |
| `version:minor` | Idem, minor (`1.5.29` → `1.6.0`) |
| `version:major` | Idem, major (`1.5.29` → `2.0.0`) |
| `no-version-bump` | Aucun bump au merge (à poser avant tout label `version:*`) |

Limites connues :

- **Changer de type après coup** (ex. `version:patch` puis `version:minor`) :
  le 2e label est ignoré, la branche est déjà bumpée. Revenir en arrière
  demande de revert le commit de bump sur la branche, puis ré-appliquer le
  label voulu. Retirer un label ne défait pas un bump déjà poussé.
- **Branche ancienne** (forkée avant le dernier bump de `master`) : bumper
  peut créer un conflit à la fusion sur `package.json`. Rebaser la branche
  sur `master`, puis retirer/ré-appliquer le label pour re-déclencher le bump
  (la détection « déjà bumpé » compare au merge-base de la branche).
- **PR de fork externe** : le workflow ne peut pas pousser sur la branche
  (job ignoré) → fallback post-merge ci-dessous.

## Fallback post-merge

Le job `bump-post-merge` couvre les cas où rien n'a été bumpé avant merge
(fork, label oublié, push direct sur `master`) : il bump, committe, taggue
et pousse. **Ce commit supplémentaire peut déclencher un second rollout
App Hosting** — App Hosting se déclenche via Developer Connect à chaque push
sur la branche live, et `[skip ci]` (convention GitHub Actions) ne l'arrête
pas. Le 1er rollout (celui du merge) porte alors l'ancienne version.
C'est un dépannage, pas le parcours normal.

Secours manuel complémentaire : Actions → **Bump version** → *Run workflow*
depuis `master`, type `patch` / `minor` / `major` (même fallback post-merge).

## Fichiers synchronisés par `scripts/bump-version.mjs`

- `package.json` → `version`
- `android/twa/twa-manifest.json` → `appVersionName`, `appVersion`, `appVersionCode`
  (monotone : `major*10000 + minor*100 + patch`, jamais décroissant)
- `packaging/windows/pwabuilder-manifest.json` → `version`
- Le `manifest.json` PWA est généré au build depuis `package.json`
  (`astro.config.mjs`), donc à jour au déploiement suivant.

## Déploiement App Hosting

Le déploiement est assuré par la connexion GitHub d'App Hosting au push sur
`master` (voir `docs/app-hosting.md`), pas par la CI. Parcours normal : le
merge est le seul push → un seul rollout, déjà à la bonne version.
Après un fallback post-merge (ou un push direct), forcer la diffusion de la
version à jour :

```bash
pnpm exec firebase apphosting:rollouts:create ag-tablette --git-branch master --force
```

## Piège : tag orphelin `v1.5.30`

Le 23/11/2026, le bot a créé le tag `v1.5.30` sur un commit jamais entré dans
`master` (push combiné branche+tag partiellement appliqué), puis la PR #119
(24/11) a supprimé les jobs de bump — d'où une version figée à `1.5.29`.
Rattrapage : la version est passée à `1.5.31` (le tag orphelin `v1.5.30` reste
inutilisé sur le distant). Le workflow refuse désormais de créer un tag déjà
existant et pousse la branche avant le tag.

## Usage local

```bash
node scripts/bump-version.mjs                    # patch
node scripts/bump-version.mjs --type=minor
node scripts/bump-version.mjs --type=major
pnpm version:bump                                # idem patch
```

## Tests

```bash
pnpm run test -- test/scripts/bump-version.test.js
```

## Historique

- Avant PR #119 : bump patch automatique à chaque push `master` après CI
  verte, dans le job de déploiement CI (supprimé avec le déploiement tag-only).
- 15/12/2026 : migration Firebase App Hosting, la CI ne déploie plus
  (voir `docs/app-hosting.md`) — le bump a suivi le même chemin.
