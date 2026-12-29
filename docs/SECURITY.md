# Security

## Principles

- No secrets in the repository. Placeholders only.
- Least privilege: public read for published lectures only; everything else is
  admin-gated.
- Defence in depth: the browser hides admin UI, but the Worker and database
  rules enforce access.
- Validate on the server. Client-side checks are for user experience only.

## Firebase Realtime Database rules

See `firebase/database.rules.json`. Key points:

- Everything is denied by default.
- `lectures` is readable by anyone and writable only with `auth.token.admin === true`.
- `drafts` is readable and writable only by admins.
- Field validation limits title length and requires the key fields.

## Worker authentication

- Every `/api/uploads/*` route requires `Authorization: Bearer <Firebase ID token>`.
- The token's signature is verified against Google's published JWKs
  (`securetoken@system.gserviceaccount.com`).
- The Worker checks `alg`, `iss`, `aud`, `exp`, `iat`, and `sub`, and requires
  the `admin` claim.
- Keys are cached for one hour.

## Upload safety

- The Worker generates object keys. Clients cannot choose arbitrary paths.
- File names are sanitised to a safe character set.
- Content types must be on an allow-list.
- Total size, part size, and part count are capped.
- Part numbers are range-checked.
- Abort is available so incomplete uploads can be cleaned up.

## CORS

- Only origins listed in `ALLOWED_ORIGINS` receive CORS headers.
- Do not use `*` for origins on authenticated routes.

## Open items before production

- Rate limiting on the Worker (Cloudflare rate-limiting rules or a Durable Object).
- Stale upload session cleanup.
- Content scanning for uploaded media, if required.
- A dedicated admin account protected with multi-factor authentication
  (Firebase Auth supports this; enable it when your plan allows).
- Review of the Firebase Authentication password policy and account recovery.
- Security headers (CSP, HSTS, Referrer-Policy) set at the hosting layer.
- Logging and monitoring of admin actions.
