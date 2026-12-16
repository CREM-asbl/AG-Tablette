# Packaging Windows (Microsoft Store)

- `product_id` Partner Center : `9N7GCZKN4404`
- URL PWA : `https://ag.crem.be/` — manifest : `https://ag.crem.be/manifest.json`
- Version alignée sur `package.json` (`1.5.31`).

## Générer le package PWABuilder (classic package)

1. Aller sur https://www.pwabuilder.com → entrer `https://ag.crem.be`.
2. Choisir **Windows** → **Classic package** (wapproj + `.sln`, pas le package PWABuilder-Studio seul).
3. Renseigner :
   - Package ID : réservé Partner Center lié à `9N7GCZKN4404`.
   - Publisher display name : `CREM asbl`, Common Name : le `CN=` du certificat Partner Center.
   - Version : `1.5.31` (aligner à chaque release ; `pwabuilder-manifest.json` est synchronisé par `scripts/bump-version.mjs`).
   - Icônes : générées depuis `https://ag.crem.be/images/manifest/maskable_icon.png`.
4. Télécharger, extraire dans `packaging/windows/` :
   - `MyApp.Store/MyApp.Store.wapproj` + `.sln` + `Package.appxmanifest`.
5. Mettre à jour `pwabuilder-manifest.json` (version + publisher CN réel).
6. Vérifier : `msbuild packaging/windows/MyApp.Store/MyApp.Store.wapproj /p:Configuration=Release /p:UapAppxPackageBuildMode=StoreUpload /p:AppxBundle=Always`.

## Publication locale (msstore CLI)

```powershell
msstore reconfigure --tenantId $env:MSSTORE_TENANT_ID --sellerId $env:MSSTORE_SELLER_ID --clientId $env:MSSTORE_CLIENT_ID --clientSecret $env:MSSTORE_CLIENT_SECRET
msstore submission status 9N7GCZKN4404
msstore submission publish 9N7GCZKN4404
```

- Identifiants : Entra ID (tenant + app + secret) liée à Partner Center (rôle Manager), jamais commités.
- `status` d'abord (contrôle), `publish` quand prêt.

## Resubmit après rejet 10.1.1.3 (Inaccurate Representation)

1. Mettre à jour les screenshots du listing FR avec les fichiers conformes :
   - `public/images/manifest/screenshot-1920x1080.png` (vraie UI accueil FR).
   - `public/images/manifest/screenshot-1366x768.png` (vraie UI Géométrie FR).
2. Dans Partner Center → listing FR, remplacer les visuels, enregistrer, resoumettre.
3. Ne resoumettre le package que si le binaire change ; sinon seule la mise à jour du listing suffit.
