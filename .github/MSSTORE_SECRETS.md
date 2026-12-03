# Secrets MSSTORE_* — PWA Windows Store

Workflow : `.github/workflows/pwa-windows-store.yml` (`workflow_dispatch`, `product_id` défaut `9N7GCZKN4404`).

## Secrets requis (repo → Settings → Secrets → Actions)

| Secret | Où l'obtenir |
|---|---|
| `MSSTORE_TENANT_ID` | Entra ID → Overview → Tenant ID (locataire lié au compte Partner Center `MSSTORE_SELLER_ID`) |
| `MSSTORE_SELLER_ID` | Partner Center → Account settings → Organization profile → Seller ID |
| `MSSTORE_CLIENT_ID` | Entra ID → App registrations → application `MSStoreCLI` (ou dédiée) → Application (client) ID |
| `MSSTORE_CLIENT_SECRET` | Même app → Certificates & secrets → New client secret (copier la **Value**, pas le Secret ID) |

## Lier Entra app ↔ Partner Center

1. Partner Center → Account settings → Users → ajouter l'app Entra (par son Client ID) avec rôle **Manager** (ou **Developer** minimum pour `msstore submission publish`).
2. Entra app → API permissions → `https://manage.devcenter.microsoft.com` → `user_impersonation` (delegated) + grant admin consent si requis par le tenant.

## Vérification locale (sans secret)

```powershell
msstore reconfigure --tenantId <TENANT> --sellerId <SELLER> --clientId <CLIENT> --clientSecret <SECRET>
msstore submission status 9N7GCZKN4404
```

## Rotation

- Secret Entra expiré → régénérer dans Entra, mettre à jour `MSSTORE_CLIENT_SECRET`, relancer le workflow.
- Ne jamais commiter ces valeurs ; seuls les noms `MSSTORE_*` figurent dans le workflow.
