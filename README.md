# Sheikh Abdul Rahman Sahih Akinade (Al-gbagewiy) Lectures

A lightweight, responsive website for publishing and organising lectures.
This repository is the **initial project foundation**. The complete media
system (playback, catalogue management, search, and so on) is not built yet.

## Technology

| Area            | Technology                                   |
|-----------------|----------------------------------------------|
| Frontend        | HTML, CSS, Vanilla JavaScript (ES modules)   |
| Database        | Firebase Realtime Database                   |
| Authentication  | Firebase Authentication (email and password) |
| File storage    | Cloudflare R2                                |
| API             | Cloudflare Workers                           |
| Hosting (later) | Cloudflare Pages or any static host          |

No paid services are required to build or run this foundation.

## Folder structure

```
sheikh-abdul-rahman-lectures/
├── README.md                  Project overview and setup summary
├── package.json               Convenience scripts
├── .gitignore                 Keeps secrets and build output out of git
│
├── public/                    Static frontend (deploy this folder)
│   ├── index.html             Home page
│   ├── lectures.html          Lecture listing (reads published lectures)
│   ├── admin.html             Admin sign-in and multipart upload page
│   ├── css/
│   │   ├── base.css           Design tokens, reset, typography, focus styles
│   │   ├── layout.css         Header, navigation, containers, footer, grid
│   │   ├── components.css     Buttons, cards, forms, progress, toasts, notices
│   │   └── responsive.css     Breakpoints for Android phones and desktop
│   ├── js/
│   │   ├── app.js             Entry point: boots navigation, auth, and the current page
│   │   ├── config.js          Public client configuration (placeholders only)
│   │   ├── modules/
│   │   │   ├── firebase/
│   │   │   │   ├── firebase-init.js  Initialises Firebase app, Auth, Database
│   │   │   │   ├── auth.js           Sign in, sign out, admin-claim detection
│   │   │   │   └── database.js       Lecture subscriptions and draft writes
│   │   │   ├── upload/
│   │   │   │   └── multipart-uploader.js  Chunked, retrying, cancellable uploads
│   │   │   └── ui/
│   │   │       ├── nav.js            Mobile menu toggle and current-page marking
│   │   │       ├── auth-controls.js  Header sign-in button and admin link visibility
│   │   │       └── toast.js          Non-blocking status messages
│   │   └── pages/
│   │       ├── home.js        Home page logic
│   │       ├── lectures.js    Lecture list rendering
│   │       └── admin.js       Admin page: login gate and upload flow
│   └── assets/
│       └── images/            Static images (logo, icons) go here
│
├── firebase/                  Firebase configuration
│   ├── firebase.json          Tells the Firebase CLI which rules to deploy
│   └── database.rules.json    Realtime Database security rules
│
├── cloudflare/
│   ├── r2/
│   │   └── cors.json          R2 CORS template (for future direct playback)
│   └── worker/                Cloudflare Worker API (multipart upload gateway)
│       ├── package.json
│       ├── wrangler.toml      Worker configuration with placeholder bindings
│       └── src/
│           ├── index.js       Router, CORS, upload endpoints
│           ├── auth.js        Firebase ID token verification (no SDK needed)
│           ├── validation.js  Input and key validation rules
│           └── responses.js   JSON and CORS response helpers
│
├── scripts/
│   └── set-admin-claim.mjs    One-off script to grant the admin custom claim
│
└── docs/
    ├── SETUP.md               Step-by-step setup (no deployment performed)
    ├── ARCHITECTURE.md        Components, data model, upload flow
    └── SECURITY.md            Security decisions and open items
```

## Quick start (local, no deployment)

1. Read `docs/SETUP.md` and create your own Firebase project and Cloudflare account.
2. Replace every `REPLACE_WITH_...` placeholder in `public/js/config.js`,
   `cloudflare/worker/wrangler.toml`, `firebase/.firebaserc` (created by you
   during setup), and `cloudflare/r2/cors.json`.
3. Serve the frontend locally: `npm run dev:web`, then open http://localhost:8080.
4. Optional, for the upload API: `npm install` then `npm run dev:api`.

## What is implemented

- Clean folder structure separated into frontend, Firebase, Cloudflare, scripts, and docs.
- Responsive, mobile-first CSS split into base, layout, components, and responsive modules.
- Vanilla JavaScript ES modules with a single entry point and per-page modules loaded on demand.
- Firebase initialisation that stays inert until real configuration is supplied.
- Email and password sign-in, with admin detection from a custom claim (`admin: true`).
- Realtime Database rules: public read of published lectures, admin-only writes, admin-only drafts.
- A client multipart uploader: file slicing, bounded concurrency, retries with backoff, cancellation, and abort on failure.
- A Cloudflare Worker gateway with Firebase ID token verification, admin-only upload routes, key generation on the server, size and type checks, and CORS allow-listing.
- Documentation for setup, architecture, and security.

## What is not implemented yet

- Media playback, lecture pages with audio or video players, search, categories, and series.
- Resumable uploads across browser restarts (the design is noted in `docs/ARCHITECTURE.md`).
- Draft-to-publish workflow and editing or deleting lectures.
- Upload session tracking in the database and cleanup of abandoned uploads.
- Automated tests and a CI pipeline.
- Any deployment. Nothing has been deployed, and no billing has been activated.

## Important notes

- No credentials, keys, or secrets are included. All identifiers are placeholders.
- Firebase client configuration is public by design, but it should still be filled in only with your own values.
- Service account keys and Worker secrets must never be committed. See `docs/SECURITY.md`.
- Check the current Cloudflare R2 and Workers limits before relying on the default part size.

## Documentation

- `docs/SETUP.md`: setup from scratch.
- `docs/ARCHITECTURE.md`: how the pieces fit together and how uploads flow.
- `docs/SECURITY.md`: rules, tokens, CORS, and open items.
