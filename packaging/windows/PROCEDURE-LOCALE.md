# Publication Windows 100% locale — checklist

`product_id` : `9N7GCZKN4404`. Détail : `packaging/windows/README.md` + `.github/MSSTORE_SECRETS.md`.

- [ ] `pnpm dev:e2e` puis `node scripts/capture-store-screenshots.mjs` → 2 PNG conformes (1920x1080 + 1366x768, vraie UI FR).
- [ ] `node scripts/sync-windows-packaging-version.mjs` → version alignée sur `package.json`.
- [ ] wapproj présent ? Sinon PWABuilder classic package → extraire dans `packaging/windows/MyApp.Store/`.
- [ ] `msbuild packaging/windows/MyApp.Store/MyApp.Store.wapproj /p:Configuration=Release /p:UapAppxPackageBuildMode=StoreUpload /p:AppxBundle=Always`.
- [ ] `msstore reconfigure` (secrets `MSSTORE_*`, voir `.github/MSSTORE_SECRETS.md`) → `msstore submission status 9N7GCZKN4404` → `msstore submission publish 9N7GCZKN4404`.
- [ ] Rejet 10.1.1.3 ? Remplacer visuels listing FR (Partner Center) par les 2 PNG, resoumettre. Package seulement si binaire changé.
