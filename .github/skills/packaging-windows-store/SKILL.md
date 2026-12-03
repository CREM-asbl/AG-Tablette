---
name: packaging-windows-store
description: Publier AG-Tablette sur le Microsoft Store en 100% local (captures, version, build, publish, resubmit).
---

# Packaging Windows Store (100% local)

Procédure locale complète pour publier AG-Tablette (`product_id` `9N7GCZKN4404`) sans dépendre de la CI.
Références : `packaging/windows/PROCEDURE-LOCALE.md` (checklist courte), `packaging/windows/README.md` (PWABuilder), `.github/MSSTORE_SECRETS.md` (secrets).

## 1. Captures screenshots conformes (vraie UI FR)

```powershell
pnpm dev:e2e
node scripts/capture-store-screenshots.mjs
```

- Génère `public/images/manifest/screenshot-1920x1080.png` (wide, accueil FR) + `screenshot-1366x768.png` (narrow, Géométrie + segment).
- Exigences Store : tailles exactes, PNG/JPEG (pas webp seul), vraie UI lisible, sans letterboxing.
- Manifest : `astro.config.mjs` → `manifest.screenshots` (wide + narrow `form_factor`).

## 2. Sync version packaging

```powershell
node scripts/sync-windows-packaging-version.mjs
```

- Aligne `packaging/windows/pwabuilder-manifest.json` sur `package.json`.
- Aligner aussi la version dans PWABuilder / `Package.appxmanifest` à chaque release.

## 3. Générer le wapproj (PWABuilder, manuel, une fois par app)

Limite : PWABuilder n'a pas de CLI — génération manuelle obligatoire.
`https://www.pwabuilder.com` → URL `https://ag.crem.be` → Windows → **Classic package** (wapproj + `.sln`, pas Studio seul).
Extraire dans `packaging/windows/` : `MyApp.Store/MyApp.Store.wapproj` + `.sln` + `Package.appxmanifest`.
Renseigner : Package ID lié à `9N7GCZKN4404`, publisher `CREM asbl`, CN du certificat Partner Center, version courante.

## 4. Build local (msbuild)

```powershell
msbuild packaging/windows/MyApp.Store/MyApp.Store.wapproj /p:Configuration=Release /p:UapAppxPackageBuildMode=StoreUpload /p:AppxBundle=Always
```

- Artefacts : `.msixupload` / `.appxupload` (uploadés en CI, publiés en local via `msstore`).
- Nécessite Visual Studio + workload UWP / Windows SDK.

## 5. Publish local (msstore CLI + secrets MSSTORE_*)

```powershell
msstore reconfigure --tenantId $env:MSSTORE_TENANT_ID --sellerId $env:MSSTORE_SELLER_ID --clientId $env:MSSTORE_CLIENT_ID --clientSecret $env:MSSTORE_CLIENT_SECRET
msstore submission status 9N7GCZKN4404
msstore submission publish 9N7GCZKN4404
```

- Secrets : voir `.github/MSSTORE_SECRETS.md` (Entra ID + Partner Center rôle Manager, jamais commités).
- `status` d'abord (dry-run), `publish` seulement quand prêt.

## 6. Resubmit après rejet 10.1.1.3 (Inaccurate Representation)

1. Remplacer les visuels du listing FR par les 2 PNG ci-dessus, enregistrer, resoumettre.
2. Ne resoumettre le package que si le binaire change.
