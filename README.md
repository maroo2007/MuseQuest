# MuseQuest

Read the riddle. Find the statue. Discover the museum.

MuseQuest turns a museum visit into a trail of riddles. Each riddle describes one object in the galleries and names the zone to walk to. The visitor finds the statue, opens its riddle (by scanning the QR code printed beside it, or from the trail page) and types its name; a correct answer reveals a fact and the next zone, and the steps only open in order. Visitors earn points, badges, a place on a live leaderboard and a printable certificate. Curators build the trails from their own artifacts and read what visitors open, solve and give up on. A super admin runs the platform, its museums and its staff accounts. The launch content is the Grand Egyptian Museum: 26 artifacts on 3 trails, plus a smaller demo trail at the Egyptian Museum in Tahrir.

This is a university full-stack capstone project. The full plan is in [`MuseQuest Master Document.md`](MuseQuest%20Master%20Document.md); the M1 documents are in [`docs/`](docs).

## Live URLs

| Part | URL |
|---|---|
| Frontend (Vercel) | https://musequest-app.vercel.app |
| API (Render) | https://musequest-api.onrender.com |
| Swagger UI | https://musequest-api.onrender.com/api/docs |
| Health check | https://musequest-api.onrender.com/api/health |

The free API instance sleeps when idle; the first request after a pause can take up to a minute while it wakes. The steps are under [Deployment](#deployment).

## Test credentials

Created by `npm run seed`. Change them through the `SEED_*` variables before seeding a public deployment.

| Role | Email | Password |
|---|---|---|
| Super admin | admin@musequest.app | Admin12345! |
| Curator / staff (Grand Egyptian Museum) | curator@musequest.app | Curator12345! |
| Visitor / user | visitor@musequest.app | Visitor12345! |
| Second curator (Tahrir only) | tahrir.curator@musequest.app | Curator12345! |

The demo visitor has finished "Welcome to the GEM" (certificate included) and is 3 steps into "Kings on the Stairs". The 120 generated visitors share the password `DemoVisitor12345!`.

## Architecture

```mermaid
flowchart LR
  B["Browser<br/>visitor, curator, admin"] -->|HTTPS| V["React SPA<br/>Vercel"]
  V -->|"REST /api/v1"| A["Express API<br/>Render"]
  V <-->|"Socket.IO (wss)"| A
  A -->|"Prisma over TLS"| D[("PostgreSQL<br/>Supabase<br/>app tables + pg-boss")]
  A -->|"signed upload"| C["Cloudinary<br/>artifact, cover, badge images"]
  A --> J["pg-boss workers<br/>daily-report 07:00 Cairo<br/>report-generate"]
  J --> D
  G["GitHub"] -->|"push / PR"| CI["GitHub Actions<br/>typecheck, tests, build, audit, gitleaks"]
  CI -->|"main: deploy hook"| A
  G -->|"main"| V
```

- One Express process serves the REST API, the Socket.IO server and the pg-boss job workers.
- The database has 17 tables with 4 many-to-many relationships. The ERD, columns, indexes and delete rules are in [`docs/ERD.md`](docs/ERD.md); the Prisma schema and migration are in `server/prisma/`.
- The API contract is [`docs/openapi.yaml`](docs/openapi.yaml) (OpenAPI 3.1), served by Swagger UI at `/api/docs`.
- The requirements are in [`docs/SRS.md`](docs/SRS.md) and the low-fidelity wireframes for all 17 pages in [`docs/wireframes.md`](docs/wireframes.md).
- The final technical report is [`docs/MuseQuest-Technical-Report.pdf`](docs/MuseQuest-Technical-Report.pdf); rebuild it with `npm run report` after changing `docs/report/report.html`.

### Artifact QR codes

Every artifact has a printable QR code with its name underneath (curator Artifacts page → Edit → QR code → Download PNG or Print). The code opens `/scan/<artifactId>` on the site. A signed-out visitor signs in or creates an account first and comes straight back. The server (`GET /api/v1/me/scan/:artifactId`) finds the step that object is in the visitor's trails: the open step goes straight to its riddle; scanning any object of a trail the visitor hasn't started starts that trail (the first object opens its riddle, a later one says where the trail begins, since steps still open in order); a later object of a trail in progress says which zone comes next. Points are earned the same way as before, by answering the riddle.

### The three advanced workflows

1. **Real-time updates (Socket.IO).** Live global and per-museum leaderboards, the curator dashboard's live activity feed, badge and report notifications, and job status on the admin page. Clients join rooms after the server checks their role.
2. **Background jobs (pg-boss).** A cron job builds every museum's report for the previous day at 07:00 Cairo time. Curators can also request a report for any date range: the API answers 202, a worker builds the report, and a `report:ready` event arrives over the socket. Failed jobs retry 3 times and can be retried from the admin page.
3. **Cloud uploads (Cloudinary).** Artifact photos, museum covers and badge images go through the API (5 MB limit, type checked by file signature) to Cloudinary. In local development, without Cloudinary keys, files are stored in `server/uploads/` instead.

## Tech stack

React 18 + TypeScript (Vite), React Router, TanStack Query, Zustand, react-hook-form + Zod, Recharts, Framer Motion, three.js via react-three-fiber. Node 20+ with Express and TypeScript, Prisma, PostgreSQL, Socket.IO, pg-boss, Cloudinary, bcrypt, JSON Web Tokens with rotating refresh tokens, helmet, express-rate-limit, sanitize-html, pino. Jest + Supertest, React Testing Library and Playwright with axe for tests.

## Project layout

```
client/   React app (pages, components, 3D scene, Jest tests, Playwright e2e)
server/   Express API (modules, middleware, jobs, realtime, Prisma schema, seed, Jest tests)
shared/   Zod schemas used by both sides for validation
docs/     SRS, ERD, OpenAPI spec, wireframes
```

## Running it locally

You need Node 20 or newer. No Postgres install is needed: the `embedded-postgres` package downloads and runs a real PostgreSQL for development and tests.

```bash
npm install
```

```bash
cp server/.env.example server/.env
```

Set `JWT_ACCESS_SECRET` in `server/.env` to a long random string. Then, in three terminals:

```bash
npm run db:start --workspace server
```

```bash
npm run prisma:deploy --workspace server && npm run seed --workspace server && npm run dev --workspace server
```

```bash
npm run dev --workspace client
```

The site runs at http://localhost:5173 and the API at http://localhost:4000. The development server is noticeably slower than the real build; to judge speed and the 3D intro, build the client and serve it with `npm run build --workspace client && npm run preview --workspace client`, which runs at http://localhost:4173 with the same API proxy. Vite proxies `/api` and `/socket.io` to the API, so the client needs no environment variables in development.

## Tests

| Suite | Command | Count |
|---|---|---|
| Backend integration and unit (Jest + Supertest) | `npm test --workspace server` | 37 passing |
| Frontend components and flows (Jest + React Testing Library) | `npm test --workspace client` | 14 passing |
| End to end (Playwright + axe) | `npm run e2e --workspace client` | 5 tests, 7 runs passing |

The backend tests start their own throwaway Postgres (or use `DATABASE_URL_TEST`). The end-to-end tests need the database, API and client running, and run once at 1440 px plus the accessibility test again at 768 and 375 px. That test runs axe (WCAG 2.1 A and AA) on Home, Museums, a Riddle page and the curator Overview, and fails on any console error. The suite signs in more than 10 times, so set `AUTH_RATE_LIMIT_MAX=100` in `server/.env` for local runs; production keeps the limit at 10 per 15 minutes.

Install the Playwright browser once with `npx playwright install chromium`.

## Security

- Passwords are hashed with bcrypt (cost 12). Access tokens are 15-minute JWTs kept in memory. Refresh tokens are random, stored only as hashes, sent in an httpOnly cookie, rotated on every use; reusing an old one revokes the whole session family.
- Every protected route checks the role in middleware, and curator routes also check that the curator runs that museum.
- Prisma handles all queries (parameterised). Staff-written text is stripped of HTML before it is stored. Riddle answers are checked on the server and accepted answers never reach a visitor's browser.
- helmet headers, a CORS allowlist from `CORS_ORIGINS`, an Origin check on the refresh and logout endpoints, rate limits on auth, answers and uploads, and environment validation at startup. `.env` files are gitignored and CI runs a gitleaks scan.

## Deployment

The live setup is Vercel (client), Render (API) and a managed PostgreSQL database. Vercel forwards `/api/*` to Render (`client/vercel.json`), so the API and its refresh cookie are on the same site as the pages; the browser opens the Socket.IO connection to Render directly.

1. **Database.** Any managed PostgreSQL 16+ works. This deployment uses Supabase: in the project, open **Connect**, copy the **Session pooler** URI (it works over IPv4, which Render needs), put the database password in it, and add `?sslmode=require&schema=musequest` at the end. The `schema` part keeps MuseQuest's tables in their own schema.
2. **API (Render).** **New → Blueprint**, pick this repository, and Render reads `render.yaml`. It asks for four values: `DATABASE_URL` from step 1 and the three `CLOUDINARY_*` keys from the Cloudinary dashboard. Everything else is set in `render.yaml` or generated (`JWT_ACCESS_SECRET`, `REFRESH_TOKEN_PEPPER`). Each build runs the migrations and the idempotent seed, so the demo accounts above exist after the first deploy. Health check: `/api/health`.
3. **Client (Vercel).** Import the repository with `client` as the root directory and set `VITE_SOCKET_URL=https://musequest-api.onrender.com`. Leave `VITE_API_URL` empty so requests go through the `/api` rewrite.
4. **CI/CD (GitHub Actions).** `ci.yml` runs on every pull request and every push to `main`: install, migrations, typecheck, backend tests against a Postgres service, client tests, build, `npm audit` and gitleaks. When CI passes on `main`, Render deploys that commit (`autoDeployTrigger: checksPass`) and Vercel deploys the client; `deploy.yml` then waits for `/api/health` to answer 200. `keep-warm.yml` calls the health check every 10 minutes so the free Render instance stays awake, and the client shows a "waking up the server" notice and retries if it is asleep.

## Team

| Member | Area |
|---|---|
| Marwan | Frontend design and the React app, server structure (Express, routes, errors, validation), deployment and CI/CD |
| Sherif | Database design and queries, real-time (Socket.IO), background jobs (pg-boss), game rules |
| Salma | Authentication and security (JWT, roles, OWASP) and automated tests |
| Haneen | Documentation: SRS, wireframes, OpenAPI / Swagger, README, technical report |

## Credits

- **Photographs:** Wikimedia Commons, each under its own free licence. Author, licence and source for every file are in [`client/public/images/CREDITS.md`](client/public/images/CREDITS.md). Four artifact photos are stand-ins for the exact GEM object and are marked there.
- **3D statue:** a photogrammetry scan of the seated Thutmose III from Karnak by OmarElAtabany (CC BY-SA 4.0, Wikimedia Commons), converted and compressed for the web; see [`client/public/models/hq/CREDITS.md`](client/public/models/hq/CREDITS.md). The map, obelisk and badge are modelled in code.
- **Fonts:** Bricolage Grotesque and Atkinson Hyperlegible Next (SIL Open Font License), self-hosted through Fontsource.
- **GEM content:** the riddles, facts and zones were written from public sources listed in section 26 of the master document and in each stop's `sources` in `gem-riddles.json`. Stops marked `check` there still need confirming on a museum visit.
- **Visual reference:** the Grand Egyptian Museum's own website (gem.eg). MuseQuest is not affiliated with the museum.
