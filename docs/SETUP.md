# Setup guide

This guide prepares your local environment. It does not deploy anything and
does not require activating paid plans.

## 1. Firebase project (free Spark plan)

1. Go to https://console.firebase.google.com and create a project.
2. Add a **Web app** to the project and copy its configuration values.
3. Paste those values into `public/js/config.js`, replacing the placeholders.
4. Enable **Authentication, Email/Password** provider.
5. Create a **Realtime Database** instance (choose the region closest to your users).
6. Create the file `firebase/.firebaserc` yourself (do not commit it if you prefer):

```json
{ "projects": { "default": "YOUR_FIREBASE_PROJECT_ID" } }
```

## 2. Create the admin account

1. In Authentication, add a user with email and password (use a strong password
   and keep it in a password manager).
2. Grant the admin custom claim using the script in `scripts/`:

```bash
npm install firebase-admin
export GOOGLE_APPLICATION_CREDENTIALS="/secure/path/service-account.json"
node scripts/set-admin-claim.mjs admin@example.com
```

The service account JSON is downloaded from Firebase project settings. Keep it
outside the repository. Users must sign out and back in for the claim to apply.

## 3. Deploy database rules (when you are ready)

```bash
npm install -g firebase-tools
firebase login
cd firebase
firebase deploy --only database
```

This step is for later; the rules are not deployed by this foundation.

## 4. Cloudflare account and R2 (free tier)

1. Create a Cloudflare account and enable R2 (R2 has a free tier; check current
   pricing and limits before adding a payment method).
2. Create a bucket named by you, for example `lectures-media-dev`.
3. Put that name in `cloudflare/worker/wrangler.toml`.

## 5. Worker configuration

1. Set `FIREBASE_PROJECT_ID`, `ALLOWED_ORIGINS`, and `MAX_UPLOAD_BYTES` in
   `cloudflare/worker/wrangler.toml`.
2. Run locally:

```bash
cd cloudflare/worker
npm install
npx wrangler dev
```

Local secrets, if you ever need them, belong in `.dev.vars` (git-ignored), not
in `wrangler.toml`.

## 6. Connect the frontend to the Worker

Set `UPLOAD_API_BASE` in `public/js/config.js` to the local or future Worker URL.

## 7. Serve the frontend

```bash
npm run dev:web
```

Open http://localhost:8080. Test the responsive layout with browser developer
tools, including a narrow Android-sized viewport.
