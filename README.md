# WALSA Female Forum. Website & Admin Studio

The official website of the **West Africa Law Students' Association (WALSA) Female Forum**, with a built-in **Admin Studio** that edits every word and image on the site, shows a live preview of the real website beside the editor, and publishes changes instantly, no Cloudflare rebuild needed.

Layout and structure are modelled on the Commonwealth Students' Association site; all code and wording are original and written for WALSA Female Forum.

## Repository layout

| Path | What it is |
| --- | --- |
| `packages/shared` | Content model, page registry, admin field schema and the authoritative WALSA wording/seed content (`src/seed.ts`). Used by every app. |
| `apps/api` | Node + TypeScript (Express 5) backend: content API, publishing, media uploads, forms, auth, SSE live-update stream. Also serves the built site. |
| `apps/web` | Public website. React + TypeScript + Tailwind CSS v4, 12 pages. |
| `apps/admin` | Admin Studio. React + TypeScript + Tailwind, schema-driven editors, image upload/delete, live preview, Publish. Served at `/admin/`. |
| `scripts/build-site.mjs` | Combines the two front-ends into `dist/site` (website at `/`, admin at `/admin/`, SPA fallback `_redirects`). |
| `apps/api/static/seed/` | Placeholder images (replace them through the Admin Studio). |

## Quick start (development)

```bash
npm install
npm run build          # builds web + admin into dist/site (needed once; the API serves it)
npm run dev:api        # API on http://localhost:3000 (creates data/ with SQLite on first run)
npm run dev:web        # optional: website dev server on :5173 (proxies /api to :3000)
npm run dev:admin      # optional: admin dev server on :5174 (proxies /api to :3000)
```

Or run the production-style server (website + admin + API on one port):

```bash
npm start              # http://localhost:3000  (admin at http://localhost:3000/admin/)
```

### Admin Studio sign-in

- URL: `/admin/`
- Email: `admin@walsa.org`
- Password: `ChangeMe!2024`

**Change this password immediately** (Admin Studio → Users & password). Add team accounts there too.

## How editing and publishing work

1. Edits in the Admin Studio autosave to the **draft** (you see "Saved as draft").
2. The **live preview** panel on the right renders the real website with your draft, including unpublished changes (marked "Draft preview").
3. Press **Publish**. The draft becomes the published version, a static copy is written (`data/export/published.json`), and every open browser of the website receives a live update event and refreshes its content. Visitors see the change immediately, there is no rebuild step.

Images: every image slot has **Upload new**, **Choose from library**, and **Delete image** buttons. The Media library lets you upload, describe and delete files.

Anything on the site is editable: page headings and paragraphs, the welcome address, objectives and values, programmes, awards categories, contact details, social links, the navigation menu, the footer, and the lists of posts, events and people (Executive Committee, Country Directors, Deputy Country Directors, Presidential Taskforce).

Form submissions (membership registration, contact messages, newsletter sign-ups) appear in **Form submissions** in the Admin Studio.

## Member accounts

Visitors sign up and log in at `/account/signup` and `/account/login`, with email and password or with Google. Sign-in runs on Firebase (project `walsf-4aff0`). The website sends the Firebase token to `POST /api/members/firebase`, the server verifies it, and it returns a WALSA session. The account page lets members update their details, change their password, and log out.

**One-time Firebase console setup** (Authentication, then Sign-in method):

1. Enable **Email/Password**.
2. Enable **Google**, choose a support email.
3. Under Settings, Authorized domains: add `localhost`, your production domain, and the preview host for this sandbox.

Other notes:

- Member accounts are separate from Admin Studio users. A member cannot open the admin or see unpublished content.
- Admins see and remove member accounts under Users in the Admin Studio.
- Set `FIREBASE_PROJECT_ID` on the server if the project changes. It defaults to `walsf-4aff0`.
- Accounts created before Firebase sign-in was added are matched by email the first time that person signs in with Firebase.

## Configuration

Copy `.env.example` to `.env` and adjust:

| Variable | Purpose |
| --- | --- |
| `PORT`, `HOST` | Server port (default 3000) and bind address (default 0.0.0.0). |
| `DATABASE_URL` | Empty → local SQLite (`data/walsa.db`). Set to a Supabase Postgres URI for production. |
| `JWT_SECRET` | Long random string for admin sessions. If unset, one is generated into `data/.jwt-secret`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only when the first administrator account is created. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL` | Cloudflare R2 for uploaded images. If unset, uploads are stored on local disk (`data/media`). |
| `SITE_DIR` | Folder with the built website (default `dist/site`). |
| `VITE_API_URL` | Only when the website/admin are hosted on a different domain from the API. |
| `VITE_PREVIEW_URL` | Only for the admin dev server when the live preview should load from another origin. |

## Production deployment (Cloudflare)

The website, Admin Studio, API and media all run as one Cloudflare Worker (`wrangler.jsonc` at the repository root). Data lives in D1 and images in R2; live updates use a Durable Object.

One-time setup:

1. `npx wrangler login`
2. `npx wrangler d1 create walsa-female-forum` and paste the `database_id` into `wrangler.jsonc`.
3. `npx wrangler r2 bucket create walsa-media`
4. Set secrets: `npx wrangler secret put JWT_SECRET` (required). Optional: `ADMIN_EMAIL`, `ADMIN_PASSWORD` (used only when the admin account is first created), `FIREBASE_PROJECT_ID`.

Deploy (from the repository root): `npm run deploy`. This builds `dist/site` and runs `wrangler deploy`.

Local development: `npm run build`, then `npx wrangler dev`. Put local secrets in `.dev.vars` (ignored by Git).

- Because publishing updates the live data directly, changes reach visitors without redeploying.

## Content still to be inserted

The WALSA wording marks these as "to be inserted". They are ready to fill from the Admin Studio:

- Events list and Activities & Achievements photos (Events and Programmes).
- Names and portraits of the International Executive Committee (chairperson, deputy and secretary are featured).
- Sierra Leone Deputy Country Director; Country Director portraits and flags.
- Presidential Taskforce names and photos (Chief of Staff, Executive Assistant, Liaison Officer).
- Awardees; News and updates; Telephone and website address on the Contact page.
- Official logo and all placeholder photographs (use Media library → Upload, then the image slots' **Choose from library**).

## Scripts

| Script | Action |
| --- | --- |
| `npm run build` | Build website + admin into `dist/site`. |
| `npm start` | Run the API, serving the built site and admin. |
| `npm run typecheck` | Type-check shared, API, website and admin. |
