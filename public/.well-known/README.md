# Universal Link / App Link verification

These files prove app ownership of the host so shared `/play/*` links open the
app instead of the browser. They are served verbatim from the web root by EAS
Hosting (`eas deploy`) at:

- `https://<host>/.well-known/apple-app-site-association`
- `https://<host>/.well-known/assetlinks.json`

The host is `LINK_HOST` in `src/domain/shareLink.ts` (and must match
`associatedDomains` / `intentFilters` in `app.json`).

## Values

- **`apple-app-site-association`** holds the Apple Developer Team ID. It must be
  served as `application/json` with **no** `.json` extension and over HTTPS with
  no redirects (EAS Hosting does this for files in `public/.well-known/`).
- **`assetlinks.json`** holds the SHA-256 of the Google Play _app signing key_
  (Play Console > Protected with Play > Manage Play app signing), not the EAS
  upload key.

## Verify after deploy

```
curl https://<host>/.well-known/apple-app-site-association
curl https://<host>/.well-known/assetlinks.json
```
