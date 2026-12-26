# 🤖 AGENTS.md - Mémoire inter-session pour IA

> **Objectif** : Économiser les requêtes IA, éviter les régressions, maintenir la cohérence architecturale et respecter les conventions du projet AG-Tablette.

## 📋 Informations du projet

### Architecture générale
- **Type** : Application web éducative pour géométrie interactive sur tablettes
- **Framework principal** : Astro 7.x + Lit Elements (Web Components)
- **Pattern architectural** : Component-based avec système de controllers modulaires
- **Build system** : Vite (via Astro)
- **État** : Production active (CREM-asbl)

### Stack technique
```
Frontend: Astro + Lit Elements + TypeScript/JavaScript
Backend: Firebase (Auth, Firestore, Storage) + endpoint Astro SSR (`POST /api/report-bug`)
Testing: Vitest (unit) + Playwright (E2E)
Outils: @lit-labs/signals, ESLint, Prettier, Service Worker
```

## 🏗️ Structure architecturale

### Organisation des dossiers
```
src/
├── components/     # Web Components Lit réutilisables
├── controllers/    # Logique métier modulaire (1 outil = 1 controller)
├── firebase/       # Initialisation et requêtes Firebase (Firestore, Storage, Perf)
├── layouts/        # Layouts principaux Lit (ag-main, ag-menu)
├── pages/          # Routes Astro (prerendered + endpoint SSR /api/report-bug)
├── server/         # Logique serveur SSR (report-bug GitHub)
├── services/       # Services métier (sync, cache, export, aide)
├── store/          # Gestion d'état (Signals Lit)
└── utils/          # Fonctions utilitaires pures
```

### Pattern Controller
- **Principe** : 1 outil géométrique = 1 controller dédié
- **Structure** : `controllers/[NomOutil]/index.js`
- **Héritage** : Les outils héritent de `BaseGeometryTool` ou `BaseShapeCreationTool`.
- **État** : Utilisation exclusive de `appActions` pour modifier l'état réactif.

## 🎯 Conventions de développement

### État Global et Signaux (Avril 2026)
- **Architecture** : L'application utilise `@lit-labs/signals` pour une gestion d'état réactive.
- **Migration** : ✅ **TERMINÉE**. La fonction legacy `setState` a été supprimée.
- **Actions** : Toutes les modifications d'état passent par `appActions` défini dans `src/store/appState.js`.
- **Compatibilité** : L'objet global `window.app` est maintenu synchronisé par des écouteurs d'événements dans `App.js` pour la rétrocompatibilité.

### Code Style
- **Langue** : Français pour les noms de classes/méthodes métier.
- **Format** : Lit Elements pour les composants, classes ES6 pour la logique.
- **Imports** : Chemins absolus configurés dans `jsconfig.json`.
- **Performance** : Utiliser `PerformanceManager.js` (tracé Firebase Performance) pour wrapper les opérations lourdes.
- **Validation** : Gardes simples et explicites (pas de système générique) ; `safeUpdateStep(step)` dans les contrôleurs pour changer d'état de manière sécurisée.
- **Erreurs** : `reportError()` (`src/services/bug-report.service.ts`) aux points critiques → endpoint Astro `POST /api/report-bug` (issue GitHub uniquement). Pas d'enregistrement Firestore.

## 🔧 Systèmes centraux

### État (signaux Lit)
- **Rôle** : `src/store/appState.js` est la source de vérité unique. `app.settings`, `app.history`, `app.environment`, etc. (dans `src/controllers/Core/App.js`) sont des getters/setters déléguant aux signaux — ne pas réintroduire de champs dupliqués ni de listeners de copie.

### Performance
- **Rôle** : `src/utils/PerformanceManager.js` (throttle/debounce/memoize + Firebase Performance en production). L'ancien `src/core/` (ValidationSystem/PerformanceSystem) a été supprimé : ne pas le recréer.

### Canvas Architecture
- **Layers** : Système multi-couches (main, upper, background, grid/tangram, invisible).
- **Signal Sync** : `SignalSyncService.js` synchronise automatiquement le Workspace vers l'état réactif.

## ⚠️ Points d'attention critiques

### Historique (Undo/Redo)
- **Gestion** : Centralisée dans `HistoryManager.js`.
- **FullHistory** : Permet la relecture complète des actions.
- **Attention** : Toujours vérifier que les nouvelles actions sont correctement enregistrées dans l'historique.

### Tests
```bash
pnpm run test          # Vitest (unit tests) - Requis avant chaque commit
pnpm run test:playwright # E2E tests (Playwright)
```

### Version (checklist agent, avant d'ouvrir une PR)
- **PR releasable** (changement de code runtime/utilisateur) : bumper **sur la branche, avant l'ouverture de la PR**, pour que le merge soit le seul push `master` (un seul rollout App Hosting, le tag est posé après merge par le workflow — voir `docs/versioning-ci.md`).
  ```bash
  node scripts/bump-version.mjs            # patch (défaut)
  node scripts/bump-version.mjs --type=minor  # feature conséquente
  node scripts/bump-version.mjs --type=major  # breaking (format .agg/.agt, suppression de route…)
  ```
- Le script synchronise `package.json`, `android/twa/twa-manifest.json` et `packaging/windows/pwabuilder-manifest.json`. Vérifier aussi les mentions de version dans `packaging/windows/README.md` (non automatisées) ; ne pas toucher aux exemples historiques de `docs/versioning-ci.md`.
- **Ne pas bumper** si la PR est docs uniquement (`docs/**`, `*.md`) ou tests uniquement, ni si la branche a déjà bumpé par rapport à `master` (comparer la version au merge-base) — le workflow pré-merge détecte ce cas et ne re-bumpe pas.
- Si la review demande un autre type de bump que celui déjà poussé : revert le commit de bump sur la branche, puis relancer le script avec le type voulu (un label `version:*` seul n'écrase pas un bump existant).
- **PR créée sans agent** : appliquer le label `version:patch|minor|major` quand la PR est prête à merger (le workflow bump alors la branche) ; `no-version-bump` désactive tout bump. Oubli du label → filet post-merge automatique, mais risque de second rollout.
- Mentionner dans la description de la PR la décision prise (ex. « Version : patch bumpée » / « docs only, aucun bump »).
- Ne **jamais** créer de tag manuellement : le workflow post-merge tague `vX.Y.Z` (et échoue bruyamment si le tag existe déjà).

## 🚫 Anti-patterns à éviter

### ❌ À ne pas faire
- **`setState`** : Tenter d'utiliser la fonction `setState` (elle n'existe plus).
- **Mutation directe** : Modifier directement `app.settings` ou `app.tool` sans passer par `appActions`.
- **Import direct** : Importer un controller dans un autre (utiliser les événements).

### ✅ À faire
- **Signals** : Utiliser `SignalWatcher` dans les composants Lit pour réagir aux changements d'état.
- **appActions** : Utiliser `appActions.updateSettings()`, `appActions.setCurrentStep()`, etc.
- **TDD** : Écrire un test unitaire dans `test/controllers/` pour chaque nouvelle fonctionnalité.

---

## 🔄 Historique des décisions importantes

### Dernières modifications majeures
- **Finalisation Migration Signals (avril 2026)** : Suppression définitive de `setState` et du signal `changes`. Refactorisation de `Environment.js`, `App.js` et des outils Tangram. Renommage de `safeSetState` en `safeUpdateStep`.
- **Stabilisation Historique (mars 2026)** : Correction du système Undo/Redo et de la relecture. Suppression des dépendances circulaires.
- **Migration Signals (mars 2026)** : Migration progressive des outils (Rotate, Duplicate, CreateCircle, Zoom, Delete, Color, Move).

---

## 📝 Métadonnées
**Dernière mise à jour** : 7 Avril 2026
**Version** : 1.1.0
**Mainteneur** : équipe CREM-asbl

<!-- pane-agent-context:start -->
## Pane

The developer is using Pane for this repository. Pane can manage saved repositories and create user-visible panes with terminal-backed tools for planning, discussion, and implementation work.

Use `runpane agent-context` for a brief Pane command schema. Use `runpane agent-context --command "panes create"` or another command name for the detailed schema only when needed.

After creating panes or sending terminal input, validate with bounded panel output before reporting success.

Common commands:
- `runpane repos list --json`
- `runpane repos add --path <repo> --yes --json`
- `runpane panes create --repo active --name <name> --agent codex --prompt "<task>" --yes`
- `runpane panels list --pane <pane-id> --json`
- `runpane panels output --panel <panel-id> --limit 200 --json`
- `runpane panels input --panel <panel-id> --text "<input>" --yes`

WSL note: if `runpane repos list` cannot find `/tmp/pane-daemon.../daemon.sock`, Pane may be running on Windows. Try `powershell.exe -NoProfile -Command 'Set-Location $env:TEMP; runpane repos list --json'`, then create panes through the same PowerShell form using the saved WSL repo name or id.
<!-- pane-agent-context:end -->
