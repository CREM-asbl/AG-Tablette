# AG-Tablette

Apprenti Géomètre - Application web éducative pour géométrie interactive sur tablettes.

## 🚀 Installation

```bash
pnpm install
```

## 💻 Développement

```bash
# Démarrer le serveur de développement
pnpm run dev

# Démarrer les émulateurs Firebase
pnpm run start-emulators
```

## 🏗️ Build & Déploiement

```bash
# Créer le build de production (serveur Node + assets prerendered)
pnpm run build

# Lancer le serveur de production en local (même entrée qu'App Hosting)
pnpm run start

# Déployer les règles uniquement (le site est déployé par App Hosting, voir ci-dessous)
pnpm run deploy:rules
```

### Déploiement Firebase App Hosting (auto au push)

Le site est hébergé par **Firebase App Hosting** (backend `ag-tablette`, projet
`apprenti-geometre`) : un push sur `master` déclenche automatiquement le build
(Cloud Build, `pnpm run build`) et le rollout du service Cloud Run. Les pages
Astro sont prerendered (`export const prerender = true`) ; seul l'endpoint
`POST /api/report-bug` est rendu côté serveur (adapter
`@apphosting/astro-adapter`, même pattern que le backend `site-agm`).

GitHub Actions ne déploie plus rien : le workflow **CI** lance les tests
unitaires et le build sur les PR (gate avant merge), App Hosting déploie après
merge. Les canaux de preview App Hosting (par PR/branche) remplacent l'ancien
site `ag-beta` / `deploy:beta`.

Procédure complète d'installation du backend, secret `GITHUB_BUG_TOKEN`,
domaine `ag.crem.be`, smoke tests et rollbacks : **[docs/app-hosting.md](docs/app-hosting.md)**.

> Historique : jusqu'en décembre 2026, le déploiement passait par Firebase
> Hosting classique + l'expérimentation CLI `webframeworks` (job
> `deploy-production` en OIDC). Ce pipeline a cassé le 15/12/2026 (prod en 404,
> fichiers sous `/client/` + `/server/`) et a été remplacé par App Hosting.
> Les secrets GitHub `GCP_WORKLOAD_IDENTITY_PROVIDER` / `GCP_SERVICE_ACCOUNT`
> et le service account `github-actions-deploy` ne sont plus utilisés.

## 🧪 Tests

```bash
# Tests unitaires (Vitest)
pnpm run test
pnpm run test:watch
pnpm run test:coverage

# Tests E2E (Playwright)
pnpm run test:playwright

# Tous les tests
pnpm run test:all
```

## 🔍 Qualité du code

```bash
# Linter
pnpm run lint
pnpm run lint:fix
```

## 📚 Stack technique

- **Framework** : Astro 5.x + Lit Elements (Web Components)
- **Backend** : Firebase (Auth, Firestore, Storage) + endpoint Astro SSR (`POST /api/report-bug`)
- **Testing** : Vitest (unit) + Playwright (E2E)
- **Build** : Vite (via Astro)
- **Langue** : TypeScript/JavaScript

## 📖 Documentation

Consultez le fichier `AGENTS.md` pour la documentation complète de l'architecture et des conventions du projet.

Le dossier `docs/` contient la documentation technique détaillée.
