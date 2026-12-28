# Publication Windows 100% locale — checklist

`product_id` : `9N7GCZKN4404`. Détail : `packaging/windows/README.md`.

- [ ] `pnpm run dev:e2e` puis `node scripts/capture-store-screenshots.mjs` → 2 PNG conformes (1920x1080 + 1366x768, vraie UI FR).
- [ ] `node scripts/bump-version.mjs` (ou vérifier la version déjà alignée sur `package.json` ; synchronise aussi `packaging/windows/pwabuilder-manifest.json`).
- [ ] wapproj présent ? Sinon PWABuilder classic package → extraire dans `packaging/windows/MyApp.Store/`.
- [ ] `msbuild packaging/windows/MyApp.Store/MyApp.Store.wapproj /p:Configuration=Release /p:UapAppxPackageBuildMode=StoreUpload /p:AppxBundle=Always`.
- [ ] `msstore reconfigure` (variables d'environnement locales `MSSTORE_*`) → `msstore submission status 9N7GCZKN4404` → `msstore submission publish 9N7GCZKN4404`.
- [ ] Rejet 10.1.1.3 ? Remplacer visuels listing FR (Partner Center) par les 2 PNG, resoumettre. Package seulement si binaire changé.
