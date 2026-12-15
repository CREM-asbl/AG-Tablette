# Firebase App Hosting — AG Tablette

Déploiement du site (domaine `ag.crem.be`) via **Firebase App Hosting**,
backend `ag-tablette` dans le projet `apprenti-geometre` (plan Blaze,
déjà actif : le backend `site-agm` y tourne déjà avec le même pattern).

## Pourquoi ce changement

L'ancien pipeline (Firebase Hosting classique + expérimentation CLI
`webframeworks`, job `deploy-production` en OIDC) a cassé le 15/12/2026 :
`firebase-tools` ne supporte l'intégration Astro que pour Astro 2–4
(mentionné dans ses propres logs), le projet est en Astro 7. Le CLI stagait
`dist/client` et `dist/server` sous `.firebase/…/hosting/client|server/` et
uploadait la racine du staging : la prod répondait 404 sur `/`, servait
l'app sous `/client/` et exposait `/server/entry.mjs`, pendant que le CI
restait vert. La migration SSR du 15/12 (`997e3665`, endpoint
`POST /api/report-bug`) avait en outre retiré le rewrite SPA sans jamais
créer de backend ni le secret `GITHUB_BUG_TOKEN`.

App Hosting est le produit qui remplace l'expérimentation `webframeworks`.
Config reprise du backend `site-agm` (Astro 7, `@apphosting/astro-adapter`
0.0.2, peer `astro ^5||^6||^7` / `@astrojs/node ^9||^10||^11`) :

- `astro.config.mjs` : `output: 'server'`, adapter `@apphosting/astro-adapter`
  (`mode: 'standalone'`). Toutes les pages portent `prerender = true` :
  elles restent générées en statique ; seul `/api/report-bug`
  (`prerender = false`) est rendu par le serveur.
- `apphosting.yaml` : `buildCommand: pnpm run build`,
  `runCommand: node ./dist/server/entry.mjs`, `minInstances: 0`,
  `maxInstances: 2`, variable `GITHUB_BUG_TOKEN` en secret Secret Manager.
- `firebase.json` : bloc `apphosting` (`backendId: ag-tablette`) à la place
  du bloc `hosting`. Les blocs `firestore` / `storage` (rules) sont inchangés.
- `.github/workflows/ci.yml` : plus aucun déploiement. Le job CI lance
  tests unitaires + build (gate avant merge). **Le déploiement se fait au
  push sur `master` via la connexion GitHub d'App Hosting** : aucun test
  n'est rejoué entre le merge et la prod — protéger la branche `master`
  (check CI requis) est la vraie gate.

## Installation (une seule fois, dans cet ordre)

> Ordre important : créer le backend et le secret **avant** de connecter
> GitHub, et ne connecter GitHub qu'après le merge de la PR de migration.
> Sinon App Hosting builderait l'ancien `master` cassé.

### 1. Créer le backend

```bash
pnpm exec firebase apphosting:backends:create \
  --backend ag-tablette \
  --primary-region europe-west4 \
  --root-dir / \
  --runtime nodejs22 \
  --project apprenti-geometre
```

(`europe-west4`, comme `site-agm` : backend proche des utilisateurs BE.)

### 2. Créer le secret `GITHUB_BUG_TOKEN`

Token GitHub du backend de signalement : accès minimal aux issues de
`CREM-asbl/AG-Tablette` (voir `.env.example`). Depuis PowerShell :

```powershell
$token = '<token>'
$token | pnpm exec firebase apphosting:secrets:set GITHUB_BUG_TOKEN --data-file - --force --project apprenti-geometre
pnpm exec firebase apphosting:secrets:grantaccess GITHUB_BUG_TOKEN --backend ag-tablette --project apprenti-geometre
```

Attention : `--force` peut ajouter l'entrée `env` dans `apphosting.yaml`.
Vérifier qu'il n'y a pas de doublon avec l'entrée déjà committée
(variable `GITHUB_BUG_TOKEN`, `secret: GITHUB_BUG_TOKEN`).

### 3. Merger la PR de migration

Le merge supprime le job `deploy-production` : à partir de là, plus aucun
push `master` ne touche le site Hosting classique (qui continue de servir
la release restaurée par rollback le 15/12/2026 tant que le DNS n'a pas
bascule). Les règles Firestore/Storage se deployent toujours via
`pnpm run deploy:rules`.

### 4. Connecter le repo GitHub (console Firebase)

Console Firebase → **App Hosting** → backend `ag-tablette` →
**Connect repository** → autoriser l'app GitHub Firebase sur l'organisation
`CREM-asbl` pour le seul repo `CREM-asbl/AG-Tablette` → branche de production
`master`.

Si aucun rollout ne démarre tout seul après la connexion :

```bash
pnpm exec firebase apphosting:rollouts:create ag-tablette --git-branch master --force --project apprenti-geometre
```

### 5. Smoke tests sur l'URL App Hosting

URL fournie par la console (`https://ag-tablette--apprenti-geometre.europe-west4.hosted.app`)
et/ou les logs du rollout :

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://<url-hosted.app>/                                  # 200
curl -s -o /dev/null -w '%{http_code}\n' https://<url-hosted.app>/manifest.json                     # 200
curl -s -o /dev/null -w '%{http_code}\n' https://<url-hosted.app>/service-worker.js                 # 200
curl -s -o /dev/null -w '%{http_code}\n' https://<url-hosted.app>/sw.js                             # 200
curl -s -o /dev/null -w '%{http_code}\n' https://<url-hosted.app>/.well-known/assetlinks.json       # 200 (TWA Android)
curl -s -o /dev/null -w '%{http_code}\n' https://<url-hosted.app>/server/entry.mjs                  # 404 (code serveur non exposé)
curl -s -X POST https://<url-hosted.app>/api/report-bug -H 'Content-Type: application/json' -d '{}' # 400 JSON de validation
```

Puis un vrai envoi de rapport de bug depuis l'app servie par App Hosting,
pour vérifier de bout en bout : création de l'issue GitHub **et** écriture
du document Firestore `bugs` par le service account runtime (Admin SDK).
Si l'écriture Firestore échoue en permission, accorder au service account
du backend le rôle d'écriture Firestore dans la console IAM du projet.

### 6. Basculer le domaine `ag.crem.be`

Console Firebase → App Hosting → `ag-tablette` → **Custom domains** →
ajouter `ag.crem.be` → appliquer les enregistrements DNS affichés par la
console (TXT de vérification + enregistrement de routage) chez le
registrar/host DNS de `crem.be`. Tant que le DNS n'est pas basculé,
`ag.crem.be` continue de pointer sur l'ancien site Hosting classique
(la release restaurée du 14/12), qui sert de filet de sécurité.

Après bascule validée (smoke tests ci-dessus sur `https://ag.crem.be`) :

- l'ancien site Hosting `apprenti-geometre` peut être conservé tel quel
  sans déploiement (aucun pipeline ne l'écrit plus) ou supprimé du projet —
  le domaine personnalisé doit alors être retiré côté Hosting classique ;
- les secrets GitHub `GCP_WORKLOAD_IDENTITY_PROVIDER` /
  `GCP_SERVICE_ACCOUNT` et le service account `github-actions-deploy`
  sont devenus inutiles et peuvent être supprimés.

## Rollback

- **App Hosting** : console App Hosting → historique des rollouts →
  *Promote* / rollback vers le rollout précédent (ou
  `firebase apphosting:rollouts:create` sur un commit antérieur).
- **Avant bascule DNS** : l'ancien site Hosting classique n'a pas bougé ;
  un simple retour DNS restaure la release du 14/12/2026.
- **Règles Firestore/Storage** : inchangées, via `pnpm run deploy:rules`.

## Notes

- Cold start possible sur `/api/report-bug` (`minInstances: 0`, trafic
  faible) : la page app elle-même est servie depuis le CDN/les assets
  prerendered. Si la latence du premier appel gène, passer
  `minInstances` à 1 (coût continu, à arbitrer).
- Preview : App Hosting déploie des canaux de preview par PR/branche.
  L'ancien site `ag-beta` et le script `deploy:beta` sont abandonnés.
- Le répertoire `.apphosting/` est généré par l'adapter au build
  (bundle Cloud Run) : il est gitignore, ne pas le committer.
- Déploiement manuel depuis le poste (secours uniquement) :
  `pnpm run deploy` (= `firebase deploy --only apphosting`, déploiement
  depuis les sources locales). Pour un backend connecté à GitHub,
  préférer toujours le rollout déclenché par push/CLI `rollouts:create`.
