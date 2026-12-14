# MuseQuest: master project document

Read the riddle. Find the statue. Discover the museum.

This is the main reference for the MuseQuest semester project. It holds the idea, every decision we made, all 17 pages, the data model, the API, the three advanced workflows, security, testing, deployment, the 24-week plan, and the full riddle content for the Grand Egyptian Museum (GEM). Every requirement in the course PDF ("Full-Stack Web Programming Capstone Project: Technical Specification, Six-Month Milestone Schedule, and Assessment Rubric") is mapped to the part of the system that satisfies it in section 17.

Two companion files sit in the same folder: `gem-riddles.json` (the seed data for the riddles, loaded by the seed script) and `GEM riddles report.md` (the first research report). This document contains everything in both of them, so it can be read on its own.

## How to use this document (for the team and for Claude Code)

1. Build exactly what is described here. The course PDF says the system must satisfy its requirements; it does not reward extra features, and every extra feature is more code each member must be able to explain in the oral defense (PDF section 5). Section 18 lists what is deliberately out of scope.
2. When something here conflicts with the course PDF, the PDF wins. Fix this document, then the code.
3. Before closing any milestone, walk through section 17 (traceability matrix) and section 21 (review checklist) and tick every line against the running code, not against this document.
4. Words used consistently below: **museum** (a tenant of the platform), **artifact** (a statue or monument), **quest** or **trail** (an ordered list of steps; the UI says "trail", the code says `quest`), **step** (one artifact inside one quest, with its riddle), **visitor**, **curator** (museum staff), **super admin**.

## Table of contents

1. The idea
2. Decision record: replacing the QR code
3. Users and roles
4. How a visit works (end-to-end flow)
5. Game rules: points, hints, order, badges, certificates
6. Answer matching rules
7. Pages (17) with full specification
8. Technology stack and why each piece was chosen
9. Architecture
10. Database design (17 tables, ERD, Prisma schema, indexes, migrations, seeds)
11. REST API specification (`/api/v1`)
12. Advanced workflows (WebSockets, background jobs, cloud file uploads)
13. Security (OWASP Top 10 mapping)
14. Accessibility and responsive design
15. Automated testing plan (31 tests)
16. Deployment and DevOps
17. Requirements traceability matrix (every line of the course PDF)
18. Scope guard: what we will not build
19. 24-week plan and milestone deliverables
20. Git workflow and balanced contributions
21. Review checklist (run before every milestone)
22. Final submission package
23. GEM content: trails, 26 stops, riddles, answers, facts, sources
24. Appendix A: GEM Hackathon application answers
25. Appendix B: other replacements for the QR code we considered
26. Appendix C: research sources

---

## 1. The idea

MuseQuest is a full-stack web platform that turns a museum visit into a quest.

Many visitors walk through a museum, glance at the objects and leave without really looking at any of them. MuseQuest gives them a reason to stop and look. Each museum builds trails of riddles across its galleries. Every riddle is about one artifact, and the answer is that artifact's name. The visitor reads the riddle, finds the statue it describes, and types its name. A correct answer reveals where to go next and unlocks the next step. Steps only open in order, so the visitor walks from one artifact to the next.

Along the way visitors earn points, badges and a place on a live leaderboard. Finishing a trail earns a badge and a certificate they can keep.

Museum staff (curators) write the trails from their own artifacts, upload artifact photos, and see from real data which exhibits draw people in, which riddles stop them, and how engagement changes over time. They get an engagement report every morning and can request one for any date range.

One platform hosts many museums, each with its own staff, artifacts and trails. The launch content is the Grand Egyptian Museum in Giza, which opened officially on 1 November 2025 (section 23 has its full content).

Category: original idea, a gamified museum engagement and analytics platform (EdTech / cultural heritage). The course PDF allows an original problem statement as long as it is a realistic multi-user domain and not a toy CRUD app. MuseQuest qualifies because it has three roles with different permissions, multi-tenant data (museums), ordered game state per user, real-time features, scheduled background processing, cloud media and an analytics dashboard.

### Who it is for

- **Visitors:** families, students and tourists who want a visit that feels like an adventure rather than a walk past glass cases.
- **Curators (museum staff):** they write trails from their own artifacts and read real engagement data.
- **The super admin (platform owner):** runs the platform, creates museums and staff accounts, and watches platform-wide numbers and background jobs.

### What makes it different

- **The trail is physical.** Every riddle describes a real object in a named zone of the museum, and the next step only opens after the current one is solved, so the player has to walk the galleries in order.
- **Learning is the game.** Every riddle is built from real history about the object, so playing means learning about it.
- **Museums get answers, not just visits.** Curators see which artifacts get opened most, where visitors give up, and which riddles are too hard, and they get a report every morning.
- **One platform, many museums.** Any museum can be added and build its own trails.

---

## 2. Decision record: replacing the QR code

**Original design.** Each artifact had a printed QR code beside it. The visitor scanned it to open the riddle. The QR proved the visitor was standing at the object.

**Problem.** Printing and placing QR codes needs permission and physical work inside the museum. We cannot put stickers next to statues in the GEM.

**Options considered.** Answer-is-in-the-object riddles, GPS check-in, photo matching, rotating codes on screens, staff confirmation, NFC, Bluetooth beacons, Wi-Fi detection. Details and reasons for rejecting each are in Appendix B.

**Decision.** The visitor answers each riddle by typing the name of the statue it describes. No scanning, no hardware, nothing to install in the museum.

**What changes because of this decision.**

| Area | Before (QR) | After (typed statue name) |
|---|---|---|
| Visitor pages | 4 pages, including **Scan** | 3 pages. The Scan page is removed. The riddle opens from the Trail page. Total pages go from 18 to 17. |
| Curator Artifacts page | Add/edit artifacts, upload photos, **print QR codes** | Add/edit artifacts, upload photos, **manage accepted answer names** (aliases) |
| Analytics wording | "Most scanned artifacts", "scans" | "Most opened riddles", "riddle opens" |
| Proof of presence | QR code at the object | The riddle and the next-location clue send the visitor to a named zone. Presence is not technically enforced. This is an accepted trade-off, stated in the report. |
| Step order | Enforced | Still enforced on the server |

**Update: QR codes added back.** Later in the project the team added the QR codes back, as a second way to open a riddle rather than a replacement for typing. Each artifact has a printable QR code (curator Artifacts page → Edit → QR code). Scanning it opens the new **Scan** page (`/scan/:artifactId`), which opens that object's riddle in the visitor's trail, or starts the trail if it isn't started yet. The visitor still types the statue's name to solve the step, steps still open in order, and the riddle can still be opened from the Trail page. The site now has 18 pages. Presence is still not strictly enforced, because the riddle can be opened without scanning.

---

## 3. Users and roles

The course PDF requires at least three distinct roles with strictly enforced backend middleware permissions (PDF 2.2) and demo credentials for Admin, Staff and User (PDF 5).

| Role in code | PDF name | Who | Can do | Cannot do |
|---|---|---|---|---|
| `SUPER_ADMIN` | Admin / Super Admin | Platform owner | Everything a curator can do, for every museum. Manage users (search, change role, deactivate, create staff). Manage museums and assign curators. See platform stats and background job status. | Play trails as a visitor (the admin account is not on leaderboards). |
| `CURATOR` | Staff / Moderator | Museum staff | For the museums they are assigned to only: manage artifacts, photos, accepted answers, quests and steps; publish/unpublish quests; see dashboard, visitor activity and reports. | Touch any museum they are not assigned to (backend returns 403). Manage users or museums. |
| `VISITOR` | Standard User | Anyone who signs up | Browse museums, start trails, open riddles in order, use hints, answer, earn points, badges and certificates, see their own progress. | Any staff or admin route (backend returns 403). See other visitors' data except leaderboard names and points. |

Rules:

- Sign-up (`POST /api/v1/auth/register`) always creates a `VISITOR`. Curators and admins are created only by a super admin.
- A deactivated user cannot log in or refresh a token, and their existing refresh tokens are revoked.
- Role checks run in backend middleware on every protected route. The frontend also hides links and guards routes, but that is only for user experience; the PDF rubric (criterion 5) penalises role enforcement that relies only on frontend hiding.
- Curator access is scoped per museum through the `museum_curators` table. A middleware (`requireMuseumAccess`) checks it on every curator route, which also prevents insecure direct object references (a curator guessing another museum's artifact id gets 403 or 404).

---

## 4. How a visit works (end-to-end flow)

1. The visitor opens MuseQuest, signs up or signs in.
2. They open **Museums**, search or filter by city, and open a museum.
3. On the **Museum page** they pick a trail and press **Start trail**.
4. The **Trail page** lists the steps. Solved steps show a check, the next step is open and shows the zone to go to (for example "Grand Staircase, royal image section"), and later steps stay hidden as locked cards.
5. They press the open step. The **Riddle page** shows the riddle and an answer box.
6. They walk to the zone, find the statue the riddle describes, and type its name.
   - Wrong: the page says it's wrong and they can try again. Wrong answers are logged for analytics.
   - Right name, wrong number (for example "Ramesses II" on the Ramesses III step): the page says "Close, which one?" and it does not count as a wrong answer for scoring.
   - They can reveal a **hint**. It costs the step's no-hint bonus.
7. A correct answer shows the points earned, a short fact about the artifact, and the clue to the next zone. The next step unlocks.
8. After the last step the trail is complete. The visitor gets the trail's badge and a certificate, shown on the Riddle page and kept in **My quests**.
9. Throughout, the museum's live leaderboard updates for everyone viewing it, and the curators' dashboard live feed shows the events as they happen.

---

## 5. Game rules: points, hints, order, badges, certificates

These rules are enforced on the server. The frontend only displays them.

- **Order.** A step can be opened and answered only if every earlier step in the same quest is solved by this visitor. Otherwise the API returns `403 STEP_LOCKED`.
- **Starting.** A visitor must start a quest (`POST /quests/:id/start`) before opening its steps. Starting twice returns the existing progress (idempotent, 200).
- **Points per step.** 100 points for a correct answer, plus a 50-point bonus if the hint was not used. Wrong answers cost nothing.
- **Hint.** Revealing the hint is recorded once per step. After that the bonus for that step is 0. Revealing it again returns the same hint without another charge.
- **Already solved.** Answering a solved step returns `409 STEP_ALREADY_SOLVED` and awards nothing.
- **Completion.** When the last step is solved, the progress status becomes `COMPLETED`, the quest's badge is awarded (once), and a certificate is issued (once) with a unique code such as `MQ-7F3K-9Q2D`.
- **Leaderboard.** A visitor's total points are the sum of `points_awarded` across their step completions. Museum leaderboard: points earned in that museum's quests. Global leaderboard on the Home page: all points. Ties are broken by who reached the score first.
- **Rank.** A visitor's rank on My quests is their position on the global leaderboard.
- **Unpublished quests.** If a curator unpublishes a quest, visitors who already started it keep their progress and points but cannot open new steps until it is published again. New visitors cannot see or start it.
- **Editing a published quest.** Steps of a published quest cannot be reordered or removed while any visitor has it in progress (API returns `409 QUEST_IN_PROGRESS`). Riddle text and hints can still be edited. This keeps everyone's progress valid.

---

## 6. Answer matching rules

The answer to every riddle is the artifact's name. Each artifact has a list of accepted answers (`artifact_answers`), in English and Arabic, entered by the curator. Matching is done on the server only. The accepted answers are never sent to the browser.

Normalization (applied to both the stored answers, when saved, and the visitor's input):

1. Trim, collapse spaces, lowercase.
2. Remove punctuation and these words: `the, king, queen, god, goddess, statue, of, pharaoh, الملك, الملكة, تمثال, الإله, الإلهة`.
3. Arabic: remove diacritics (tashkeel) and tatweel; treat `أ إ آ ا` as `ا`; `ى` as `ي`; `ة` as `ه`.
4. Ordinals: treat `i / 1 / first / الأول`, `ii / 2 / second / الثاني`, `iii / 3 / third / الثالث`, `iv / 4 / fourth / الرابع` as the same token.
5. Spelling families: `ramses / ramesses / rameses` are the same token. (Other spellings are covered by the alias list.)

Result:

- **Correct** if the normalized input equals any normalized accepted answer.
- **Close** if the input matches an accepted answer after removing the ordinal token from both, but the ordinals differ or one is missing. Response says `"result": "CLOSE"`, message "Close, which one?". Not logged as wrong.
- **Wrong** otherwise.

The normalized form is stored in `artifact_answers.normalized` (unique per artifact) so matching is a simple indexed lookup.

---

## 7. Pages (17) with full specification

Common to every page: shared layout with header (logo, nav for the current role, account menu), skip-to-content link, footer; loading skeletons while data loads; a clear error state with a retry button when a request fails; an empty state when a list has no rows; no console errors; works at 1440px, 768px and 375px; full keyboard navigation and visible focus (section 14).

Route guards (client side, mirroring the backend):

| Guard | Applies to | Behaviour |
|---|---|---|
| `PublicOnly` | Sign in, Create account | Signed-in users are redirected to their home (visitor: My quests, curator: Overview, admin: Platform) |
| `RequireAuth` | All visitor, curator and admin pages | Not signed in: redirect to Sign in with `?next=` the requested URL |
| `RequireRole(roles)` | Visitor pages: `VISITOR`. Curator pages: `CURATOR`, `SUPER_ADMIN`. Admin pages: `SUPER_ADMIN` | Wrong role: redirect to the user's own home with a "You don't have access to that page" toast |

### Public pages (5)

**1. Home** `/`
- Purpose: explain MuseQuest and pull people in.
- Content: a 3D journey that explains MuseQuest in four scenes (choose a museum, read the riddle, find the statue and type its name, collect badges), built with react-three-fiber. A "Skip intro" button sits at the top. With `prefers-reduced-motion`, or if WebGL is unavailable, a static illustrated version of the same four scenes is shown instead. Below it: the **live global leaderboard** (top 10, updates over WebSocket), and the **museums on the platform** (cards, first 6, link to Museums).
- Data: `GET /api/v1/leaderboard?scope=global&limit=10`, `GET /api/v1/museums?pageSize=6`, socket room `leaderboard:global`.

**2. Sign in** `/signin`
- One sign-in page for visitors, curators and admins. Email and password.
- Real-time validation (on change): email format, password required.
- On success the access token is kept in memory, the refresh token is set by the server as an httpOnly cookie, and the user is sent to `next` or their role's home.
- Errors: wrong credentials shows one generic message ("Email or password is incorrect") so the form does not reveal which emails exist; deactivated account shows "This account is deactivated"; 429 shows "Too many attempts, try again in a few minutes".

**3. Create account** `/signup`
- For new visitors only. Fields: display name, email, password, confirm password.
- Real-time validation: name 2 to 40 characters; email format; password at least 10 characters with a letter and a number; confirm matches. The same Zod schema is used on the server.
- 409 if the email exists ("An account with this email already exists").

**4. Museums** `/museums`
- Directory of every active museum.
- Search box (name), city filter (select, values from the API), sort (name, newest). These are the multi-criteria filters.
- **Server-side pagination**: 12 per page, page numbers and next/previous. Filters and page are kept in the URL query string so the back button and shared links work.
- Data: `GET /api/v1/museums?q=&city=&sort=&page=&pageSize=12`, `GET /api/v1/museums/cities`.

**5. Museum page** `/museums/:slug`
- The museum's description, city, cover photo, its published trails (title, description, number of steps, badge), and its **top explorers** (museum leaderboard, top 10, live over WebSocket).
- A visitor sees "Start trail" or "Continue" on each trail. A signed-out user sees "Sign in to start".
- Data: `GET /api/v1/museums/:slug`, `GET /api/v1/museums/:slug/quests`, `GET /api/v1/museums/:slug/leaderboard`, socket room `leaderboard:museum:<id>`.

### Visitor pages (3)

**6. My quests** `/me`
- The visitor's total points, global rank, trails in progress (with progress bars and a Continue button), completed trails, badges earned, and certificates (each opens on the Riddle page of the trail's last step, or prints).
- Data: `GET /api/v1/me/progress`.

**7. Trail** `/me/quests/:questId`
- The steps of one trail in order. Solved steps show a check, the artifact name and points earned. The next step is open and shows its zone. Later steps are locked cards with no details (titles of locked steps are not sent by the API).
- A progress bar and points so far.
- Data: `GET /api/v1/me/quests/:questId`.

**8. Riddle** `/me/quests/:questId/steps/:stepId`
- The riddle for one artifact, its zone, an answer form, a "Show hint (costs 50 bonus points)" button with a confirm step, and the result area.
- The result area is an `aria-live="polite"` region: Correct (points, fact, next zone, button to the next step), Close ("Close, which one?"), or Wrong.
- When the trail is finished it shows the certificate (visitor name, trail, museum, date, certificate code, badge) with a Print button that uses a print stylesheet.
- Answer field validation in real time: required, 1 to 80 characters.
- Data: `GET /api/v1/me/quests/:questId/steps/:stepId`, `POST .../hint`, `POST .../answer`.

### Curator pages (5)

A curator assigned to several museums picks the museum from a selector in the curator header. The selected museum id is part of every curator URL: `/staff/:museumId/...`.

**9. Overview dashboard** `/staff/:museumId`
- Date range filter (last 7, 30, 90 days, or custom) and trail filter.
- Stat cards: riddle opens, correct answers, active visitors, trails completed, average completion rate.
- Charts (Recharts): line chart of riddle opens and solved steps per day; bar chart of the 10 most opened artifacts; "where visitors get stuck" bar chart per step (wrong answers, hint usage rate, drop-off: visitors who opened the step and never solved it); completion funnel (started, halfway, completed).
- **Live activity feed**: the latest 20 events (riddle opened, hint used, wrong answer, step solved, trail completed), new events arrive over WebSocket without a refresh.
- Data: `GET /api/v1/staff/museums/:museumId/overview?from&to&questId`, `GET .../activity-feed?limit=20`, socket room `museum:<id>:staff`.

**10. Visitor activity** `/staff/:museumId/activity`
- A table of every visitor's progress in this museum: visitor display name, trail, status (in progress / completed), steps solved, points, hints used, started, last activity.
- Filters: trail, status, date range of last activity, search by visitor name. Sort by any column.
- **Server-side pagination**, 20 rows per page.
- Data: `GET /api/v1/staff/museums/:museumId/visitors?questId&status&from&to&q&sort&page&pageSize`.

**11. Artifacts** `/staff/:museumId/artifacts`
- Paginated list with search (name) and zone filter.
- Create and edit form: name, zone (free text, for example "Grand Staircase"), short description, facts, period/dynasty, material, published facts sources (optional text).
- **Photos**: upload one or more images (JPEG, PNG or WebP, max 5 MB each), stored in Cloudinary. Set one as the cover. Delete.
- **Accepted answers**: list of names that count as correct (English and Arabic), add and remove, with a live "test an answer" box that calls the server and shows Correct / Close / Wrong.
- Delete an artifact: blocked with 409 if it is used in any quest step.
- Data: section 11.6.

**12. Quests** `/staff/:museumId/quests`
- List of trails with status (draft / published), steps, visitors started.
- Builder: title, description, badge name and badge image (Cloudinary), then steps. Add a step by choosing an artifact, write its riddle (20 to 600 characters) and hint (5 to 200 characters), and the next-location clue shown after solving (defaults to the next step's zone). Reorder steps with drag and drop and with keyboard (move up / move down buttons). Remove a step.
- Publish requires at least 3 steps and every step to have a riddle and hint, and every artifact in it to have at least one accepted answer. Unpublish is allowed at any time.
- Data: section 11.7.

**13. Reports** `/staff/:museumId/reports`
- Request an engagement report for any date range (form with real-time validation: both dates required, from is not after to, range at most 366 days). The request returns immediately, a background job builds the report, and a "Report ready" notification arrives over WebSocket.
- List of reports (daily automatic ones and requested ones), paginated, filter by type (daily / custom). Each report opens in a readable view (the same metrics as the dashboard for that range, plus top artifacts, hardest steps and completion rate) and can be downloaded as CSV.
- Data: section 11.8.

### Super admin pages (3)

**14. Platform** `/admin`
- Totals across all museums: museums, visitors, curators, trails published, steps solved, trails completed.
- Chart of new sign-ups per day (last 30 days) and chart of steps solved per day across the platform.
- **Background jobs**: counts per queue and state (created, active, completed, failed) for the `daily-report` and `report-generate` queues, the last 10 jobs with status and duration, and a Retry button on failed jobs. Updates live over WebSocket.
- Data: `GET /api/v1/admin/stats`, `GET /api/v1/admin/jobs`, `POST /api/v1/admin/jobs/:id/retry`, socket room `admin`.

**15. Users** `/admin/users`
- Search by name or email, filter by role and status, server-side pagination (20 per page).
- Change a user's role (with a confirmation). Deactivate / reactivate. Create a staff account (curator or super admin) with name, email and a temporary password, and optionally assign museums.
- A super admin cannot change their own role or deactivate themselves (409).
- Data: section 11.9.

**16. Museums management** `/admin/museums`
- List with search and city filter, server-side pagination.
- Add and edit museums: name, slug (auto from name, editable, unique), city, description, cover photo (Cloudinary), active flag.
- Choose which curators run each museum (multi-select of users with the `CURATOR` role).
- Data: section 11.9.

### Other (1)

**17. Not found** `*`
- Shown for any link that does not exist, with links to Home and Museums.

---

## 8. Technology stack and why each piece was chosen

Every choice below is named in the course PDF's own examples, so nothing needs extra justification to the instructor.

| Layer | Choice | PDF reference | Why |
|---|---|---|---|
| Frontend framework | React 18 + TypeScript, built with Vite | 2.1 lists React | Component-based, the team knows it |
| Routing | React Router 6 | 2.1 client-side routing with protected route guards | `RequireAuth`, `RequireRole`, `PublicOnly` wrappers |
| Server state | TanStack Query | 2.1 modular state management | Caching, loading/error states, pagination |
| Client state | Zustand, one store per module (`authStore`, `uiStore`) | 2.1 modular state management | Small, modular |
| Forms | react-hook-form + Zod (`mode: "onChange"`) | 2.1 real-time form validation | Same Zod schemas as the server, shared package |
| Charts | Recharts | 2.1 charts/graphs | Simple, accessible with labels and tables |
| 3D intro | three.js via react-three-fiber | Part of the original idea (Home page) | Has a reduced-motion fallback |
| Real time (client) | socket.io-client | 2.2 WebSockets | Matches the server |
| Backend | Node.js 20 + Express + TypeScript | 2.2 lists Node.js/Express | REST API |
| ORM | Prisma | 2.3 migrations, 2.4 parameterized queries via ORM | Migrations, typed queries, no raw SQL string building |
| Database | PostgreSQL 16 on Neon | 2.3 PostgreSQL, 2.5 Neon | Managed cloud DB |
| Validation | Zod | 2.3 schema validation | Shared with frontend |
| Auth | bcrypt (cost 12), JWT access token + rotating refresh token in httpOnly cookie | 2.2 bcrypt, JWT with refresh token rotation | Section 13 |
| Real time (server) | Socket.IO | 2.2 WebSockets | Rooms per museum and per role |
| Background jobs | pg-boss (job queue stored in PostgreSQL) | 2.2 background job queues, scheduled report generation | No extra service; cron schedule supported |
| File storage | Cloudinary | 2.2 lists Cloudinary | Artifact photos, museum covers, badge images |
| Security middleware | helmet, cors, express-rate-limit, sanitize-html | 2.4 | Section 13 |
| Tests | Jest + Supertest (backend), Jest + React Testing Library (frontend), Playwright (end to end) | 2.4 lists Jest and Playwright | 31 tests, section 15 |
| Hosting | Frontend on Vercel, backend on Render, DB on Neon | 2.5 lists all three | HTTPS by default |
| CI/CD | GitHub Actions | 2.5 automated CI/CD on push to main | Section 16 |
| API docs | OpenAPI 3.1 (`docs/openapi.yaml`), served with Swagger UI at `/api/docs` | M1 deliverable | Contract first |

Note: the PDF lists Jest, Pytest, JUnit, Cypress or Playwright for tests. We use Jest (not Vitest) for unit and integration tests to match that list exactly.

---

## 9. Architecture

```
                 ┌──────────────────────────────┐
  Browser  ──►   │  React SPA on Vercel (HTTPS) │
 (visitor,       └──────────────┬───────────────┘
  curator,          REST /api/v1 │  WebSocket (Socket.IO, wss)
  admin)                         ▼
                 ┌──────────────────────────────┐        ┌──────────────┐
                 │ Express API on Render (HTTPS)│ ─────► │  Cloudinary  │
                 │  - auth, RBAC middleware      │ upload │  (images)    │
                 │  - REST controllers           │        └──────────────┘
                 │  - Socket.IO server           │
                 │  - pg-boss workers + cron     │
                 └──────────────┬───────────────┘
                                │ Prisma (TLS)
                                ▼
                 ┌──────────────────────────────┐
                 │ PostgreSQL on Neon            │
                 │  app tables + pg-boss schema  │
                 └──────────────────────────────┘

GitHub ── push/PR ──► GitHub Actions (lint, typecheck, tests, build)
                         └── on push to main: migrate + deploy Render, Vercel deploys from main
```

This diagram (redrawn as an image for the README and the PDF report, for example with draw.io or Mermaid) is the architecture diagram the PDF requires in README.md.

### Repository layout (monorepo)

```
musequest/
  client/                 React app
    src/
      app/                router, providers, guards
      components/         reusable UI (Button, DataTable, Pagination, FilterBar, StatCard, ChartCard, Modal, Toast, FormField...)
      features/           auth, museums, quests, riddle, staff-dashboard, staff-artifacts, staff-quests, reports, admin
      stores/             zustand stores
      lib/                api client, socket client
    tests/                Jest + RTL tests
  server/
    src/
      config/             env loading and validation (Zod), cors, rate limits
      middleware/         auth, requireRole, requireMuseumAccess, validate, errorHandler, notFound
      modules/            auth, users, museums, artifacts, quests, gameplay, analytics, reports, admin, uploads
      jobs/               pg-boss setup, daily-report, report-generate
      realtime/           socket.io setup, rooms, emit helpers
      lib/                answer matching, sanitize, pagination, errors
    prisma/
      schema.prisma
      migrations/
      seed.ts             loads gem-riddles.json + demo users + demo activity
    tests/                Jest + Supertest integration tests
  shared/                 Zod schemas and TypeScript types used by both
  e2e/                    Playwright tests
  docs/                   SRS, ERD, openapi.yaml, wireframes, report sources
  .github/workflows/      ci.yml, deploy.yml, keep-warm.yml
  .env.example            every variable, no real values
  README.md
```

### Backend request pipeline

`helmet` → `cors` (allowlist) → `express.json({ limit: "100kb" })` → cookie parser → global rate limiter → router `/api/v1` → per-route: `authenticate` → `requireRole` → `requireMuseumAccess` (staff routes) → `validate(zodSchema)` → controller → service (Prisma) → response. Errors thrown anywhere reach one `errorHandler` (centralized error handling, PDF 2.2) which maps them to the error format in 11.1. Unknown routes go to `notFound` (404).

---

## 10. Database design

PostgreSQL, normalized to third normal form, 17 tables (PDF requires at least 6 to 8 interrelated entities with one-to-many and many-to-many relationships). pg-boss keeps its own tables in a separate `pgboss` schema; they are not counted.

### 10.1 Entities and relationships

| # | Table | What it holds | Key relationships |
|---|---|---|---|
| 1 | `users` | Everyone: name, email, password hash, role, active flag | 1-N refresh_tokens, quest_progress, certificates, user_badges |
| 2 | `refresh_tokens` | Hashed refresh tokens, token family, expiry, revoked flag | N-1 users |
| 3 | `museums` | Name, slug, city, description, cover, active | 1-N artifacts, quests, reports |
| 4 | `museum_curators` | Which curator runs which museum | **Join table: users N-M museums** |
| 5 | `artifacts` | Statue/monument: name, zone, description, facts, period, material | N-1 museums; 1-N artifact_photos, artifact_answers |
| 6 | `artifact_photos` | Cloudinary URL, public id, alt text, cover flag | N-1 artifacts |
| 7 | `artifact_answers` | Accepted answer text, normalized form, language | N-1 artifacts |
| 8 | `quests` | Trail: title, description, status, publish date | N-1 museums; 1-1 badges; 1-N quest_steps |
| 9 | `quest_steps` | One artifact in one quest, with position, riddle, hint, next clue | **Join entity: quests N-M artifacts** (with extra columns) |
| 10 | `quest_progress` | A visitor's run of one quest: status, points, start/finish | **Join entity: users N-M quests** |
| 11 | `step_completions` | A solved step: hint used, points, time | N-1 quest_progress, N-1 quest_steps |
| 12 | `hint_uses` | Which steps a visitor revealed the hint for (charged once) | N-1 quest_progress, N-1 quest_steps |
| 13 | `activity_events` | Analytics log: riddle opened, hint used, wrong answer, close answer, step solved, quest completed | N-1 museums, users, quest_steps |
| 14 | `badges` | Badge per quest: name, image | 1-1 quests; 1-N user_badges |
| 15 | `user_badges` | Badges earned | **Join table: users N-M badges** |
| 16 | `certificates` | Certificate per completed quest: code, issue date | N-1 users, N-1 quests (unique pair) |
| 17 | `reports` | Engagement reports: type, range, status, result JSON, job id | N-1 museums, N-1 users (requested_by, nullable for daily) |

Many-to-many relationships (four): users↔museums (curators), quests↔artifacts (steps), users↔quests (progress), users↔badges.

### 10.2 ERD (Mermaid source; render it for M1 and the report)

```mermaid
erDiagram
  USERS ||--o{ REFRESH_TOKENS : has
  USERS ||--o{ MUSEUM_CURATORS : "curates via"
  MUSEUMS ||--o{ MUSEUM_CURATORS : "is run by"
  MUSEUMS ||--o{ ARTIFACTS : owns
  MUSEUMS ||--o{ QUESTS : owns
  MUSEUMS ||--o{ REPORTS : has
  MUSEUMS ||--o{ ACTIVITY_EVENTS : logs
  ARTIFACTS ||--o{ ARTIFACT_PHOTOS : has
  ARTIFACTS ||--o{ ARTIFACT_ANSWERS : accepts
  ARTIFACTS ||--o{ QUEST_STEPS : "used in"
  QUESTS ||--o{ QUEST_STEPS : contains
  QUESTS ||--|| BADGES : awards
  QUESTS ||--o{ QUEST_PROGRESS : "played as"
  QUESTS ||--o{ CERTIFICATES : certifies
  USERS ||--o{ QUEST_PROGRESS : plays
  QUEST_PROGRESS ||--o{ STEP_COMPLETIONS : records
  QUEST_PROGRESS ||--o{ HINT_USES : records
  QUEST_STEPS ||--o{ HINT_USES : "hint for"
  QUEST_STEPS ||--o{ STEP_COMPLETIONS : "solved in"
  QUEST_STEPS ||--o{ ACTIVITY_EVENTS : about
  USERS ||--o{ ACTIVITY_EVENTS : performs
  USERS ||--o{ USER_BADGES : earns
  BADGES ||--o{ USER_BADGES : "given as"
  USERS ||--o{ CERTIFICATES : receives
  USERS ||--o{ REPORTS : requests
```

### 10.3 Prisma schema

This is the target schema. Field names in the database are snake_case through `@map`.

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Role { SUPER_ADMIN CURATOR VISITOR }
enum QuestStatus { DRAFT PUBLISHED }
enum ProgressStatus { IN_PROGRESS COMPLETED }
enum EventType { RIDDLE_OPENED HINT_USED ANSWER_WRONG ANSWER_CLOSE STEP_SOLVED QUEST_COMPLETED }
enum ReportType { DAILY CUSTOM }
enum ReportStatus { QUEUED RUNNING READY FAILED }
enum Lang { EN AR }

model User {
  id            String   @id @default(uuid())
  displayName   String   @map("display_name") @db.VarChar(40)
  email         String   @unique @db.VarChar(254)
  passwordHash  String   @map("password_hash")
  role          Role     @default(VISITOR)
  isActive      Boolean  @default(true) @map("is_active")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")
  refreshTokens RefreshToken[]
  curatedMuseums MuseumCurator[]
  progress      QuestProgress[]
  badges        UserBadge[]
  certificates  Certificate[]
  events        ActivityEvent[]
  reports       Report[]
  @@index([role, isActive])
  @@index([createdAt])
  @@map("users")
}

model RefreshToken {
  id         String    @id @default(uuid())
  userId     String    @map("user_id")
  tokenHash  String    @unique @map("token_hash")
  familyId   String    @map("family_id")
  expiresAt  DateTime  @map("expires_at")
  revokedAt  DateTime? @map("revoked_at")
  replacedBy String?   @map("replaced_by")
  createdAt  DateTime  @default(now()) @map("created_at")
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
  @@index([familyId])
  @@map("refresh_tokens")
}

model Museum {
  id          String   @id @default(uuid())
  name        String   @db.VarChar(120)
  slug        String   @unique @db.VarChar(120)
  city        String   @db.VarChar(80)
  description String   @db.VarChar(2000)
  coverUrl    String?  @map("cover_url")
  coverPublicId String? @map("cover_public_id")
  isActive    Boolean  @default(true) @map("is_active")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")
  curators    MuseumCurator[]
  artifacts   Artifact[]
  quests      Quest[]
  reports     Report[]
  events      ActivityEvent[]
  @@index([city])
  @@index([isActive, name])
  @@map("museums")
}

model MuseumCurator {
  museumId  String   @map("museum_id")
  userId    String   @map("user_id")
  assignedAt DateTime @default(now()) @map("assigned_at")
  museum    Museum   @relation(fields: [museumId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@id([museumId, userId])
  @@index([userId])
  @@map("museum_curators")
}

model Artifact {
  id          String   @id @default(uuid())
  museumId    String   @map("museum_id")
  name        String   @db.VarChar(120)
  zone        String   @db.VarChar(120)
  description String?  @db.VarChar(2000)
  facts       String?  @db.VarChar(2000)
  period      String?  @db.VarChar(120)
  material    String?  @db.VarChar(120)
  sourcesNote String?  @map("sources_note") @db.VarChar(2000)
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")
  museum      Museum   @relation(fields: [museumId], references: [id], onDelete: Restrict)
  photos      ArtifactPhoto[]
  answers     ArtifactAnswer[]
  steps       QuestStep[]
  @@unique([museumId, name])
  @@index([museumId, zone])
  @@map("artifacts")
}

model ArtifactPhoto {
  id         String   @id @default(uuid())
  artifactId String   @map("artifact_id")
  url        String
  publicId   String   @unique @map("public_id")
  altText    String   @map("alt_text") @db.VarChar(200)
  isCover    Boolean  @default(false) @map("is_cover")
  createdAt  DateTime @default(now()) @map("created_at")
  artifact   Artifact @relation(fields: [artifactId], references: [id], onDelete: Cascade)
  @@index([artifactId])
  @@map("artifact_photos")
}

model ArtifactAnswer {
  id         String   @id @default(uuid())
  artifactId String   @map("artifact_id")
  text       String   @db.VarChar(80)
  normalized String   @db.VarChar(80)
  lang       Lang
  artifact   Artifact @relation(fields: [artifactId], references: [id], onDelete: Cascade)
  @@unique([artifactId, normalized])
  @@map("artifact_answers")
}

model Quest {
  id          String      @id @default(uuid())
  museumId    String      @map("museum_id")
  title       String      @db.VarChar(120)
  description String      @db.VarChar(1000)
  status      QuestStatus @default(DRAFT)
  publishedAt DateTime?   @map("published_at")
  createdAt   DateTime    @default(now()) @map("created_at")
  updatedAt   DateTime    @updatedAt @map("updated_at")
  museum      Museum      @relation(fields: [museumId], references: [id], onDelete: Restrict)
  steps       QuestStep[]
  badge       Badge?
  progress    QuestProgress[]
  certificates Certificate[]
  @@index([museumId, status])
  @@map("quests")
}

model QuestStep {
  id          String  @id @default(uuid())
  questId     String  @map("quest_id")
  artifactId  String  @map("artifact_id")
  position    Int
  riddle      String  @db.VarChar(600)
  hint        String  @db.VarChar(200)
  nextClue    String? @map("next_clue") @db.VarChar(300)
  quest       Quest    @relation(fields: [questId], references: [id], onDelete: Cascade)
  artifact    Artifact @relation(fields: [artifactId], references: [id], onDelete: Restrict)
  completions StepCompletion[]
  hintUses    HintUse[]
  events      ActivityEvent[]
  @@unique([questId, position])
  @@unique([questId, artifactId])
  @@index([artifactId])
  @@map("quest_steps")
}

model QuestProgress {
  id          String         @id @default(uuid())
  userId      String         @map("user_id")
  questId     String         @map("quest_id")
  status      ProgressStatus @default(IN_PROGRESS)
  points      Int            @default(0)
  startedAt   DateTime       @default(now()) @map("started_at")
  completedAt DateTime?      @map("completed_at")
  lastActivityAt DateTime    @default(now()) @map("last_activity_at")
  user        User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  quest       Quest          @relation(fields: [questId], references: [id], onDelete: Restrict)
  completions StepCompletion[]
  hintsUsed   HintUse[]
  @@unique([userId, questId])
  @@index([questId, status])
  @@index([lastActivityAt])
  @@map("quest_progress")
}

model StepCompletion {
  id            String        @id @default(uuid())
  progressId    String        @map("progress_id")
  stepId        String        @map("step_id")
  usedHint      Boolean       @map("used_hint")
  pointsAwarded Int           @map("points_awarded")
  completedAt   DateTime      @default(now()) @map("completed_at")
  progress      QuestProgress @relation(fields: [progressId], references: [id], onDelete: Cascade)
  step          QuestStep     @relation(fields: [stepId], references: [id], onDelete: Restrict)
  @@unique([progressId, stepId])
  @@index([stepId])
  @@index([completedAt])
  @@map("step_completions")
}

model HintUse {
  progressId String        @map("progress_id")
  stepId     String        @map("step_id")
  usedAt     DateTime      @default(now()) @map("used_at")
  progress   QuestProgress @relation(fields: [progressId], references: [id], onDelete: Cascade)
  step       QuestStep     @relation(fields: [stepId], references: [id], onDelete: Restrict)
  @@id([progressId, stepId])
  @@index([stepId])
  @@map("hint_uses")
}

model ActivityEvent {
  id        BigInt    @id @default(autoincrement())
  museumId  String    @map("museum_id")
  userId    String    @map("user_id")
  stepId    String?   @map("step_id")
  type      EventType
  createdAt DateTime  @default(now()) @map("created_at")
  museum    Museum    @relation(fields: [museumId], references: [id], onDelete: Cascade)
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  step      QuestStep? @relation(fields: [stepId], references: [id], onDelete: SetNull)
  @@index([museumId, createdAt])
  @@index([stepId, type])
  @@map("activity_events")
}

model Badge {
  id       String @id @default(uuid())
  questId  String @unique @map("quest_id")
  name     String @db.VarChar(80)
  imageUrl String? @map("image_url")
  imagePublicId String? @map("image_public_id")
  quest    Quest  @relation(fields: [questId], references: [id], onDelete: Cascade)
  holders  UserBadge[]
  @@map("badges")
}

model UserBadge {
  userId    String   @map("user_id")
  badgeId   String   @map("badge_id")
  awardedAt DateTime @default(now()) @map("awarded_at")
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  badge     Badge    @relation(fields: [badgeId], references: [id], onDelete: Cascade)
  @@id([userId, badgeId])
  @@map("user_badges")
}

model Certificate {
  id       String   @id @default(uuid())
  code     String   @unique @db.VarChar(16)
  userId   String   @map("user_id")
  questId  String   @map("quest_id")
  issuedAt DateTime @default(now()) @map("issued_at")
  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  quest    Quest    @relation(fields: [questId], references: [id], onDelete: Restrict)
  @@unique([userId, questId])
  @@map("certificates")
}

model Report {
  id          String       @id @default(uuid())
  museumId    String       @map("museum_id")
  requestedBy String?      @map("requested_by")
  type        ReportType
  rangeFrom   DateTime     @map("range_from")
  rangeTo     DateTime     @map("range_to")
  status      ReportStatus @default(QUEUED)
  result      Json?
  jobId       String?      @map("job_id")
  error       String?
  createdAt   DateTime     @default(now()) @map("created_at")
  finishedAt  DateTime?    @map("finished_at")
  museum      Museum       @relation(fields: [museumId], references: [id], onDelete: Cascade)
  requester   User?        @relation(fields: [requestedBy], references: [id], onDelete: SetNull)
  @@index([museumId, createdAt])
  @@index([museumId, type])
  @@map("reports")
}
```

### 10.4 Data integrity

- Every relation above is a real foreign key constraint created by the Prisma migration. `onDelete` choices are deliberate: `Restrict` where deleting would destroy history (a museum with quests, an artifact used in a step, a step with completions), `Cascade` for owned children (photos, answers, tokens), `SetNull` for optional links.
- Unique constraints protect the game rules: one progress per user per quest, one completion per step per progress, one hint use per step per progress, one certificate per user per quest, one badge per quest, step positions unique per quest.
- Gameplay writes (solve step, award badge, issue certificate, update points) run in one Prisma transaction (`$transaction`) so a crash cannot leave half a completion.
- Schema validation: every request body, query string and path parameter is validated with Zod before it reaches the service. Database column lengths match the Zod limits.

### 10.5 Indexes (and the query each one serves)

| Index | Serves |
|---|---|
| `users(email)` unique | Login |
| `users(role, is_active)` | Admin user list filters |
| `users(created_at)` | Sign-ups per day chart |
| `refresh_tokens(token_hash)` unique, `(family_id)` | Refresh and reuse detection |
| `museums(slug)` unique, `(city)`, `(is_active, name)` | Museum page, directory filters and sort |
| `museum_curators(user_id)` | "Which museums does this curator run" on every staff request |
| `artifacts(museum_id, zone)`, unique `(museum_id, name)` | Artifact list and zone filter |
| `artifact_answers(artifact_id, normalized)` unique | Answer check |
| `quests(museum_id, status)` | Published trails of a museum |
| `quest_steps(quest_id, position)` unique, `(artifact_id)` | Trail view, "most opened artifacts" |
| `quest_progress(user_id, quest_id)` unique, `(quest_id, status)`, `(last_activity_at)` | My quests, visitor activity table, completion funnel |
| `step_completions(progress_id, step_id)` unique, `(step_id)`, `(completed_at)` | Leaderboards, solved-per-day chart |
| `hint_uses(progress_id, step_id)` primary key, `(step_id)` | Hint charged once, hint-rate per step |
| `activity_events(museum_id, created_at)`, `(step_id, type)` | Dashboard charts, live feed, stuck-step chart, reports |
| `reports(museum_id, created_at)`, `(museum_id, type)` | Reports list |

### 10.6 Migrations

- `prisma migrate dev` locally creates versioned SQL migrations in `server/prisma/migrations/`, committed to Git.
- Production and staging run `prisma migrate deploy` in the Render build step, before the server starts.
- No manual changes to the production database.

### 10.7 Seed script (realistic demo data)

`npm run seed` (server) does, idempotently (upsert by slug, email, name):

1. Three demo accounts, one per role (PDF 2.5 and 5): super admin, curator (assigned to the GEM), visitor. Emails and passwords come from environment variables `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and so on, with the values documented in the README test credentials section. Real secrets are never committed.
2. The **Grand Egyptian Museum** with all 26 artifacts, their accepted answers, zones and facts, and the 3 published quests with their badges, loaded from `gem-riddles.json` (content in section 23).
3. One more small museum (for example the Egyptian Museum in Tahrir, or the Alexandria National Museum) with 6 artifacts and 1 trail, so the directory, city filter and multi-museum curator assignment have real data to show. Its content should be researched the same way before seeding; until then it can be marked as demo content in its description.
4. Around 120 demo visitors with generated names, spread progress over the last 90 days (some completed trails, some stuck at hard steps, hints used on some steps, wrong answers logged), so the dashboard charts, leaderboard, visitor activity table and reports show realistic numbers.
5. A few past daily reports.

---

## 11. REST API specification (`/api/v1`)

The full contract lives in `docs/openapi.yaml` (M1 deliverable) and is served by Swagger UI at `/api/docs`. This section is the source for it.

### 11.1 Conventions

- Base path `/api/v1` for every endpoint except the health check, which is exactly `/api/health` as the PDF names it.
- JSON in and out. Dates in ISO 8601 UTC; the UI shows Africa/Cairo time.
- Auth header: `Authorization: Bearer <accessToken>`. The refresh token is only in an httpOnly cookie.
- Pagination: query `page` (from 1) and `pageSize` (default 20, max 50). Response:
  ```json
  { "data": [ ... ], "meta": { "page": 1, "pageSize": 20, "total": 143, "totalPages": 8 } }
  ```
- Sorting: `sort=field` or `sort=-field` (descending), only from an allowlist per endpoint.
- Error format (from the central error handler):
  ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "Invalid request", "details": [ { "path": "email", "message": "Invalid email" } ] } }
  ```
- Status codes used: `200` OK, `201` Created, `202` Accepted (report queued), `204` No Content, `400` validation error, `401` not authenticated or token expired, `403` authenticated but not allowed (wrong role, other museum, locked step), `404` not found, `409` conflict (duplicate, already solved, quest in progress, delete blocked), `413` file too large, `415` unsupported file type, `429` rate limited, `500` unexpected error (no stack trace in production responses), `503` health check failing.

### 11.2 Health

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | none | `200 { status: "ok", db: "ok", jobs: "ok", uptimeSeconds, version, time }`. Runs `SELECT 1` and checks pg-boss is started. Returns `503` with the failing part if not. Used by Render's health check, the keep-warm workflow and the CI smoke test. |

### 11.3 Auth

| Method | Path | Auth | Body | Responses |
|---|---|---|---|---|
| POST | `/auth/register` | none | displayName, email, password | 201 `{ user, accessToken }` + refresh cookie; 400; 409 email exists; 429 |
| POST | `/auth/login` | none | email, password | 200 `{ user, accessToken }` + refresh cookie; 401 generic; 403 deactivated; 429 |
| POST | `/auth/refresh` | refresh cookie | none | 200 `{ accessToken }` + new refresh cookie (rotation); 401 missing/expired/revoked; reuse of an old token revokes the whole family and returns 401 |
| POST | `/auth/logout` | refresh cookie | none | 204, token revoked, cookie cleared |
| GET | `/auth/me` | any role | none | 200 `{ user }` (id, displayName, email, role, museums for curators) |

### 11.4 Public museums, quests, leaderboards

| Method | Path | Auth | Query | Description |
|---|---|---|---|---|
| GET | `/museums` | none | q, city, sort (`name`, `-createdAt`), page, pageSize | Active museums, paginated |
| GET | `/museums/cities` | none | | Distinct cities of active museums |
| GET | `/museums/:slug` | none | | Museum details; 404 if missing or inactive |
| GET | `/museums/:slug/quests` | optional | | Published quests with step count and badge; if a visitor token is sent, each includes the visitor's status |
| GET | `/museums/:slug/leaderboard` | none | limit (max 50) | Top explorers in this museum: display name, points |
| GET | `/leaderboard` | none | scope=global, limit | Global leaderboard |

### 11.5 Visitor gameplay (role `VISITOR`)

| Method | Path | Description | Errors |
|---|---|---|---|
| POST | `/quests/:questId/start` | Creates progress (201) or returns the existing one (200) | 404 quest not published |
| GET | `/me/progress` | Points, rank, in-progress and completed quests, badges, certificates | |
| GET | `/me/quests/:questId` | Trail view: steps with state `SOLVED` (artifact name, points), `OPEN` (zone), `LOCKED` (position only) | 404 not started |
| GET | `/me/quests/:questId/steps/:stepId` | Riddle, zone, hint if already used, solved state; logs `RIDDLE_OPENED` (once per visitor per step per day, to keep analytics honest) | 403 `STEP_LOCKED`; 403 `QUEST_UNPUBLISHED` |
| POST | `/me/quests/:questId/steps/:stepId/hint` | Returns hint, records `hint_uses`, logs `HINT_USED` (only the first time) | 403 locked; 409 already solved |
| POST | `/me/quests/:questId/steps/:stepId/answer` | Body `{ answer }`. Returns `{ result: "CORRECT" | "CLOSE" | "WRONG" }`; when correct also `pointsAwarded, totalPoints, fact, nextClue, nextStepId, questCompleted, badge?, certificate?` | 400; 403 locked; 409 already solved; 429 (20 answers per minute per user) |
| GET | `/me/certificates/:code` | Certificate details for printing (own certificates only) | 404 |

Side effects of a correct answer (one transaction, then events): step completion row, progress points and `last_activity_at`, `STEP_SOLVED` event; if last step: status `COMPLETED`, `completed_at`, user badge, certificate, `QUEST_COMPLETED` event. After the transaction: Socket.IO emits `leaderboard:update` to the museum and global rooms, `activity:new` to the museum staff room, and `notification` (badge earned) to the visitor's own room.

### 11.6 Staff: artifacts (roles `CURATOR` with access to the museum, or `SUPER_ADMIN`)

| Method | Path | Description |
|---|---|---|
| GET | `/staff/museums` | Museums the current curator runs (all museums for super admin) |
| GET | `/staff/museums/:museumId/artifacts` | q, zone, page, pageSize, sort |
| POST | `/staff/museums/:museumId/artifacts` | Create (201); 409 duplicate name in this museum |
| GET | `/staff/artifacts/:artifactId` | Details with photos and answers |
| PATCH | `/staff/artifacts/:artifactId` | Update |
| DELETE | `/staff/artifacts/:artifactId` | 204; 409 `ARTIFACT_IN_USE` if used in a step; also deletes its Cloudinary images |
| POST | `/staff/artifacts/:artifactId/photos` | multipart `file` + `altText`; validates type (JPEG/PNG/WebP by magic bytes, not only extension) and size (5 MB); uploads to Cloudinary folder `musequest/<museumId>/artifacts`; 201 photo; 413; 415 |
| PATCH | `/staff/artifacts/:artifactId/photos/:photoId` | Set cover, edit alt text |
| DELETE | `/staff/artifacts/:artifactId/photos/:photoId` | 204, also deletes from Cloudinary |
| PUT | `/staff/artifacts/:artifactId/answers` | Replace accepted answers list `[{ text, lang }]` (1 to 20 items); stores normalized forms; 409 if two normalize to the same value |
| POST | `/staff/artifacts/:artifactId/answers/test` | `{ answer }` → `{ result }` using the same matcher as gameplay |

For artifact routes the middleware loads the artifact, finds its `museumId`, and checks the curator's access to that museum.

### 11.7 Staff: quests

| Method | Path | Description |
|---|---|---|
| GET | `/staff/museums/:museumId/quests` | status filter, page |
| POST | `/staff/museums/:museumId/quests` | Create draft with title, description, badge name (201) |
| GET | `/staff/quests/:questId` | Details with steps (including artifact names) |
| PATCH | `/staff/quests/:questId` | Title, description, badge name |
| POST | `/staff/quests/:questId/badge-image` | multipart image to Cloudinary |
| PUT | `/staff/quests/:questId/steps` | Replace the ordered steps `[{ artifactId, riddle, hint, nextClue? }]`; positions come from array order; 409 `QUEST_IN_PROGRESS` if published and any visitor is in progress and the artifact list or order changes |
| POST | `/staff/quests/:questId/publish` | 200; 400 `PUBLISH_REQUIREMENTS` listing what is missing |
| POST | `/staff/quests/:questId/unpublish` | 200 |
| DELETE | `/staff/quests/:questId` | 204 only for drafts that no visitor has started; else 409 |

### 11.8 Staff: analytics and reports

| Method | Path | Description |
|---|---|---|
| GET | `/staff/museums/:museumId/overview` | from, to, questId. Returns stat cards, `opensAndSolvesPerDay[]`, `topArtifacts[]`, `stuckSteps[]` (wrong count, hint rate, drop-off), `funnel{started, halfway, completed}`. Built with grouped aggregate queries (`GROUP BY date_trunc('day', created_at)`, joins across events, steps and artifacts) |
| GET | `/staff/museums/:museumId/activity-feed` | limit (max 50): latest events with visitor display name, artifact, type, time |
| GET | `/staff/museums/:museumId/visitors` | questId, status, from, to, q, sort, page, pageSize: visitor activity table |
| POST | `/staff/museums/:museumId/reports` | `{ from, to }` → 202 `{ reportId, status: "QUEUED" }`; enqueues `report-generate` |
| GET | `/staff/museums/:museumId/reports` | type, page, pageSize |
| GET | `/staff/reports/:reportId` | Report with result |
| GET | `/staff/reports/:reportId/download` | `text/csv` attachment; 409 if not READY |

### 11.9 Admin (role `SUPER_ADMIN`)

| Method | Path | Description |
|---|---|---|
| GET | `/admin/stats` | Platform totals, sign-ups per day (30 days), steps solved per day |
| GET | `/admin/jobs` | Queue counts by state for `daily-report` and `report-generate`, last 10 jobs |
| POST | `/admin/jobs/:jobId/retry` | Retry a failed job |
| GET | `/admin/users` | q, role, status, page, pageSize, sort |
| POST | `/admin/users` | Create staff `{ displayName, email, password, role: CURATOR|SUPER_ADMIN, museumIds? }` (201) |
| PATCH | `/admin/users/:userId/role` | `{ role }`; revokes the user's refresh tokens so the new role applies at next login; 409 on self |
| PATCH | `/admin/users/:userId/status` | `{ isActive }`; deactivation revokes refresh tokens; 409 on self |
| GET | `/admin/museums` | q, city, page, pageSize (includes inactive) |
| POST | `/admin/museums` | Create (201); 409 slug taken |
| PATCH | `/admin/museums/:museumId` | Update, including `isActive` |
| POST | `/admin/museums/:museumId/cover` | multipart image to Cloudinary |
| PUT | `/admin/museums/:museumId/curators` | `{ userIds: [] }` (each must be a `CURATOR`), replaces assignments |

### 11.10 WebSocket events (Socket.IO, namespace `/`)

Connection: the client passes the access token in `auth.token` during the handshake; the server verifies it and joins rooms. Anonymous connections are allowed only for public leaderboard rooms. On token expiry the client refreshes and reconnects.

| Room | Who can join | Event | Payload |
|---|---|---|---|
| `leaderboard:global` | anyone | `leaderboard:update` | top 10 |
| `leaderboard:museum:<museumId>` | anyone | `leaderboard:update` | top 10 for that museum |
| `museum:<museumId>:staff` | curators of that museum, super admins | `activity:new` | one event (type, visitor display name, artifact, time) |
| `museum:<museumId>:staff` | same | `report:ready` / `report:failed` | report id, range |
| `user:<userId>` | that user | `notification` | `{ kind: "BADGE_EARNED" | "QUEST_COMPLETED", ... }` |
| `admin` | super admins | `job:update` | job id, queue, state |

Room joins requested by the client are checked on the server with the same rules as the REST middleware.

---

## 12. Advanced workflows (PDF 2.2: at least three non-trivial workflows beyond CRUD)

We implement exactly three, each fully, because rubric criterion 4 rewards "seamless execution of 3+ advanced features".

### 12.1 Real-time updates over WebSockets (Socket.IO)

- Live leaderboards on Home and on each Museum page.
- Live activity feed on the curator Overview dashboard.
- Notifications: badge earned (visitor), report ready or failed (curator), job state changes (admin Platform page).
- Edge cases to handle: reconnect with backoff; refresh the access token and rejoin rooms after expiry; ignore duplicate events by id; when the socket is down, the pages still work through normal REST fetches (TanStack Query refetch on focus).

### 12.2 Background job queue with scheduled and on-demand report generation (pg-boss)

- Queue `daily-report`: scheduled with cron `0 7 * * *` in time zone `Africa/Cairo`. For every active museum it builds the report for the previous day, stores it in `reports` (type `DAILY`), and emits `report:ready` to that museum's staff room. This is "they receive a report every morning".
- Queue `report-generate`: on-demand custom range reports requested from the Reports page. The API returns 202 immediately. The worker sets status `RUNNING`, runs the aggregate queries, stores the result, sets `READY` (or `FAILED` with the error message), and emits the event.
- Retries: 3 attempts with exponential backoff. Failed jobs are visible and retryable from the admin Platform page.
- The worker runs in the same Render service as the API (one process), started after the database connection is up.
- The CSV download is produced from the stored result on request.

### 12.3 Cloud file uploads (Cloudinary)

- Artifact photos (curator), museum cover photos (admin), badge images (curator).
- Upload goes through our backend (multer memory storage, 5 MB limit), which validates type by file signature, then uploads to Cloudinary with the server-side API secret. The browser never sees the Cloudinary secret.
- Store `url` and `public_id`; delete from Cloudinary when the photo, artifact, badge or cover is deleted or replaced.
- Images are delivered with Cloudinary transformations (`f_auto,q_auto,w_<size>`) for responsive sizes.
- Alt text is required on every artifact photo (accessibility).

---

## 13. Security (PDF 2.4 and rubric criterion 5)

### 13.1 Authentication

- Passwords hashed with bcrypt, cost 12 (bcrypt salts automatically).
- Access token: JWT, signed with HS256 using `JWT_ACCESS_SECRET`, 15 minutes, payload `{ sub, role }`. Kept in memory on the client (not in localStorage).
- Refresh token: random 256-bit value, stored only as a SHA-256 hash in `refresh_tokens`, sent as cookie `mq_refresh` with `HttpOnly; Secure; SameSite=None; Path=/api/v1/auth` (SameSite=None because frontend and backend are on different domains in production), 7 days.
- **Rotation**: every refresh revokes the used token and issues a new one in the same family. If a revoked token is used again (theft), the whole family is revoked and the user must log in again.
- On page load the client calls `/auth/refresh` to restore the session.
- Because the refresh cookie is cross-site, the refresh and logout endpoints also check the `Origin` header against the CORS allowlist (CSRF protection).

### 13.2 Authorization (RBAC)

- `authenticate` verifies the JWT, loads the user, rejects inactive users.
- `requireRole(...roles)` on every protected router.
- `requireMuseumAccess` on every staff route, resolving the museum from `:museumId`, `:artifactId`, `:questId` or `:reportId`.
- Visitors can only read and change their own progress (queries always filter by `req.user.id`, never by an id from the client).

### 13.3 OWASP Top 10 (2021) mapping

| OWASP risk | What we do |
|---|---|
| A01 Broken access control | Backend RBAC middleware on every route, museum scoping, ownership filters, integration tests for 403 cases |
| A02 Cryptographic failures | HTTPS everywhere (Vercel, Render, Neon with TLS), bcrypt, hashed refresh tokens, secrets only in env |
| A03 Injection | Prisma parameterized queries only; any aggregate SQL uses `Prisma.sql` tagged templates, never string concatenation; Zod validation of all input. XSS: React escapes output, no `dangerouslySetInnerHTML`; free text written by staff (riddles, descriptions, facts) is sanitized with `sanitize-html` (all tags stripped) before storing |
| A04 Insecure design | Game rules and answer checking on the server; answers never sent to the client; locked steps return no riddle text |
| A05 Security misconfiguration | `helmet` headers, strict CORS allowlist from `CORS_ORIGINS` env (no `*`, credentials true), no stack traces in production, Swagger UI disabled in production or protected |
| A06 Vulnerable components | `npm audit` step in CI, Dependabot alerts on the repo |
| A07 Identification and authentication failures | Rate-limited login and register, generic login errors, token rotation and reuse detection, password policy |
| A08 Software and data integrity failures | Lockfiles committed, CI builds from lockfile (`npm ci`), branch protection on main |
| A09 Logging and monitoring failures | Structured request logs (pino) without passwords or tokens, failed logins logged, job failures visible on admin page, health check monitored |
| A10 SSRF | The server never fetches user-supplied URLs; uploads are file bodies, not URLs |

### 13.4 Rate limiting (express-rate-limit)

| Scope | Limit |
|---|---|
| Global per IP | 300 requests / 15 minutes |
| `/auth/login`, `/auth/register` per IP | 10 / 15 minutes |
| `/auth/refresh` per IP | 30 / 15 minutes |
| Answer endpoint per user | 20 / minute |
| Upload endpoints per user | 30 / hour |

Render sits behind a proxy, so `app.set("trust proxy", 1)` is required for correct client IPs.

### 13.5 Secrets and environment variables

- `.env` is in `.gitignore`. `.env.example` lists every variable with placeholder values.
- Server: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `REFRESH_TOKEN_PEPPER` (optional), `CORS_ORIGINS`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NODE_ENV`, `PORT`, `APP_VERSION`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_CURATOR_EMAIL`, `SEED_CURATOR_PASSWORD`, `SEED_VISITOR_EMAIL`, `SEED_VISITOR_PASSWORD`.
- Client: `VITE_API_URL`, `VITE_SOCKET_URL`.
- The server validates env at startup with Zod and refuses to start if anything is missing.
- CI runs a secret scan (gitleaks action) so a leaked key fails the build. Rubric criterion 5 asks for "zero leaked keys".

---

## 14. Accessibility and responsive design (PDF 2.1)

- Breakpoints tested at exactly **1440px**, **768px** and **375px** wide (Playwright runs the main flows in three viewport projects).
- **WCAG 2.1 AA**: text contrast at least 4.5:1 (3:1 for large text and UI components), checked with axe in Playwright (`@axe-core/playwright`) on every page; color is never the only way to show state (solved steps have a check icon and text, not just green).
- **Keyboard**: every action reachable with Tab, Enter, Space and Escape; visible focus ring; skip-to-content link; modals trap focus and return it on close; quest step reordering has keyboard buttons, not only drag and drop; the 3D intro has a Skip button reachable first.
- Forms: every input has a label; errors are linked with `aria-describedby` and announced; required fields marked in text.
- Riddle result announced with `aria-live`.
- Charts: each chart has a title, axis labels and a "view as table" toggle with the same numbers.
- Images: alt text required for artifact photos; decorative images have empty alt.
- `prefers-reduced-motion` disables the 3D animation and transitions.
- Language attribute `lang="en"`; Arabic accepted answers display with `dir="rtl"` where shown.
- Zero console errors: a Playwright check fails the test if any `console.error` appears during the main flows.

---

## 15. Automated testing plan (PDF 2.4: minimum 15; we plan 31)

All tests run in CI on every pull request and on push to main. Backend integration tests run against a real PostgreSQL service container with migrations applied and a small test seed.

### Backend integration and unit tests (Jest + Supertest): 18

1. `GET /api/health` returns 200 with `db: "ok"`.
2. Register creates a `VISITOR`, returns an access token and sets an httpOnly refresh cookie.
3. Register with an existing email returns 409.
4. Login with a wrong password returns 401 with the generic message.
5. Refresh rotates the token; reusing the old token returns 401 and revokes the family.
6. A deactivated user cannot log in (403).
7. A visitor calling a staff route gets 403.
8. A curator calling another museum's artifact gets 403.
9. A curator calling an admin route gets 403.
10. `GET /museums` paginates and filters by city and search (meta totals correct).
11. Opening a locked step returns 403 `STEP_LOCKED` and no riddle text.
12. A wrong answer returns `WRONG` and logs `ANSWER_WRONG`.
13. Right name with the wrong ordinal returns `CLOSE`.
14. Using the hint then answering correctly awards 100 (no bonus); answering without hint awards 150.
15. Solving the last step completes the quest, awards the badge and issues one certificate.
16. Requesting a report returns 202, and running the job sets the report to `READY` with results.
17. Uploading a non-image to the artifact photo endpoint returns 415 (Cloudinary mocked).
18. Answer normalizer unit test: Arabic forms, ordinals and spelling families (`Ramses II`, `رمسيس الثاني`, `ramesses 2`).

### Frontend component tests (Jest + React Testing Library): 8

19. `RequireAuth` redirects a signed-out user to Sign in with `next`.
20. `RequireRole` sends a visitor away from a curator page.
21. Sign-up form shows validation errors in real time and enables submit only when valid.
22. Riddle page shows "Close, which one?" for a `CLOSE` response and announces it in the live region.
23. Riddle page shows the certificate when the quest is completed.
24. `Pagination` component calls back with the right page and disables previous on page 1.
25. Museums page sends search and city filters to the API and keeps them in the URL.
26. Overview dashboard renders stat cards and chart sections from a mocked API response, including the empty state.

### End-to-end tests (Playwright, against a running stack): 5

27. Visitor: sign up, start the GEM "Welcome to the GEM" trail, answer the first step correctly, see the next step unlock and points update.
28. Curator: create an artifact, add accepted answers, test an answer, create a 3-step quest and publish it.
29. Admin: change a user's role and deactivate a user; the deactivated user cannot sign in.
30. Live leaderboard: in two browser contexts, solving a step in one updates the leaderboard in the other without reload.
31. Accessibility and responsiveness: axe finds no WCAG AA violations on Home, Museums, Riddle and Overview at 1440, 768 and 375 widths, with no console errors.

---

## 16. Deployment and DevOps (PDF 2.5 and rubric criterion 6)

### 16.1 Environments

| Part | Service | URL (fill in) |
|---|---|---|
| Frontend | Vercel (from `client/`, `main` branch = production, PRs get preview URLs) | `https://musequest.vercel.app` (placeholder) |
| Backend | Render web service (Node), health check path `/api/health` | `https://musequest-api.onrender.com` (placeholder) |
| Database | Neon PostgreSQL, separate branches for production and staging/CI | managed |
| Media | Cloudinary | managed |

A staging backend (Render, from a `develop` branch or a staging service) is needed for M2 ("initial staging deployment of the backend API").

All three are HTTPS with valid certificates by default. The SPA uses a Vercel rewrite so deep links like `/me/quests/x` load `index.html` instead of 404.

### 16.2 CI/CD (GitHub Actions)

- `ci.yml` on every pull request and push to `main`: checkout → `npm ci` → lint (ESLint) → typecheck (`tsc --noEmit`) → backend tests with a Postgres service container (`prisma migrate deploy` first) → frontend tests → build client and server → `npm audit --audit-level=high` → gitleaks secret scan.
- `deploy.yml` on push to `main`, after `ci` passes: trigger the Render deploy hook (Render's build runs `npm ci && npx prisma migrate deploy && npm run build`); Vercel deploys `main` automatically through its Git integration; then a smoke test calls `https://<api>/api/health` and fails the workflow if it is not 200. Playwright e2e runs against the deployed URLs.
- Branch protection on `main`: pull request required, CI must pass, at least one approving review.

### 16.3 Cold starts

The rubric asks for "zero cold-start crashes". On Render's free plan the service sleeps after inactivity, which also stops the 07:00 daily report job. Choose one:
- Use a paid Render instance that does not sleep (recommended for the defense period), or
- Add `keep-warm.yml`, a scheduled GitHub Action that calls `/api/health` every 10 minutes.
Either way, the frontend handles a slow first response: requests have a timeout with automatic retry and a "Waking up the server..." message instead of an error.

### 16.4 README.md (required contents)

1. Project name, one-paragraph description, screenshots.
2. **Live URLs**: frontend, backend, Swagger docs, health check.
3. **Architecture diagram** (section 9) and ERD image (section 10.2).
4. **Test credentials for all three roles** (Super Admin, Curator/Staff, Visitor/User).
5. Tech stack.
6. Local setup: prerequisites, `.env` from `.env.example`, `npm ci`, `prisma migrate dev`, `npm run seed`, `npm run dev`.
7. How to run tests (unit, integration, e2e) and the current count of passing tests.
8. CI/CD description and deployment steps.
9. Team members and what each owns.
10. Data sources and credits for the GEM content (section 26).

---

## 17. Requirements traceability matrix (every line of the course PDF)

Status column is for the team to fill in during development: Planned / Done / Verified.

### Section 1: Project overview and scope

| PDF requirement | How MuseQuest meets it | Where | Verify by |
|---|---|---|---|
| Production-grade full-stack app, realistic multi-user domain | Multi-museum engagement platform with three roles | Sections 1, 3 | Demo |
| Complex relational data modeling | 17 tables, 4 many-to-many relationships | 10 | ERD, migrations |
| Role-based access control | 3 roles, backend middleware | 3, 13.2 | Tests 7 to 9 |
| Asynchronous processing | pg-boss daily and on-demand report jobs | 12.2 | Test 16, admin jobs page |
| Automated testing | 31 tests | 15 | CI log |
| Live cloud hosting | Vercel, Render, Neon | 16 | Live URLs |
| Not a toy CRUD app | Game logic, analytics, real time, jobs, media | 5, 12 | Demo |
| Frontend, backend and managed DB public over HTTPS at defense (localhost = zero for DevOps and 25% penalty) | All deployed, HTTPS by default | 16.1 | Open live URLs during defense |

### Section 2.1: Frontend

| PDF requirement | How | Where | Verify |
|---|---|---|---|
| Modern framework | React + TypeScript | 8 | Repo |
| Reusable UI components | `components/` library used across features | 9 | Code review |
| Modular state management | TanStack Query + per-module Zustand stores | 8 | Code review |
| Client-side routing | React Router | 7 | Navigate without reloads |
| Protected route guards | `RequireAuth`, `RequireRole`, `PublicOnly` | 7 | Tests 19, 20 |
| Responsive at 1440, 768, 375 | Layouts tested at exactly those widths | 14 | Test 31 |
| WCAG 2.1 AA contrast | Color tokens checked, axe | 14 | Test 31 |
| Keyboard navigation | Full keyboard support | 14 | Manual check + axe |
| Interactive admin or analytical dashboard with aggregated metrics (charts) | Curator Overview (and admin Platform) | 7 pages 9, 14 | Test 26, demo |
| Server-side pagination | Museums, Visitor activity, Artifacts, Reports, Users, Museums management | 7, 11.1 | Test 10, 24 |
| Multi-criteria filtering | Museums (search + city + sort), Visitor activity (trail + status + dates + search), Users (search + role + status) | 7 | Tests 10, 25 |
| Real-time form validation | react-hook-form + Zod `onChange` on every form | 7 | Test 21 |

### Section 2.2: Backend

| PDF requirement | How | Where | Verify |
|---|---|---|---|
| RESTful API, cleanly structured | Express, modules per domain | 9, 11 | Swagger |
| Proper HTTP status codes | Defined list | 11.1 | Integration tests |
| Versioning `/api/v1/...` | All routes under `/api/v1` | 11 | Swagger |
| Centralized error handling | One `errorHandler`, one error format | 9, 11.1 | Code review |
| Secure registration and login | Zod validation, rate limits, generic errors | 11.3, 13 | Tests 2 to 6 |
| Salted hashing bcrypt/Argon2 | bcrypt cost 12 | 13.1 | Code review |
| Stateless JWT with refresh token rotation (or httpOnly cookies) | JWT access + rotating refresh in httpOnly cookie | 13.1 | Test 5 |
| At least three roles | `SUPER_ADMIN`, `CURATOR`, `VISITOR` | 3 | Seed accounts |
| Strictly enforced backend middleware permissions | `requireRole`, `requireMuseumAccess` | 13.2 | Tests 7 to 9 |
| At least three non-trivial workflows beyond CRUD | WebSockets, background job queue with scheduled reports, Cloudinary uploads | 12 | Tests 16, 17, 30 |

### Section 2.3: Database

| PDF requirement | How | Where | Verify |
|---|---|---|---|
| Normalized relational DB (PostgreSQL) | PostgreSQL on Neon, 3NF | 10 | ERD |
| Minimum 6 to 8 interrelated entities | 17 tables | 10.1 | Migration |
| One-to-many and many-to-many | Both, 4 many-to-many | 10.1 | ERD |
| Enforced foreign keys | All relations are FKs | 10.4 | Migration SQL |
| Schema validation | Zod on input + DB constraints | 10.4 | Tests |
| Database migrations | Prisma migrate | 10.6 | `migrations/` folder |
| Seed scripts with realistic demo data | GEM content + demo visitors over 90 days | 10.7 | `npm run seed` |
| Strategic indexing | Index list with the query each serves | 10.5 | Schema |

### Section 2.4: Security, testing, code quality

| PDF requirement | How | Where | Verify |
|---|---|---|---|
| OWASP Top 10 protection | Mapping table | 13.3 | Review |
| SQL/NoSQL injection prevention via ORM | Prisma only, `Prisma.sql` for aggregates | 13.3 | Code review |
| XSS sanitization | sanitize-html on stored text, React escaping | 13.3 | Code review |
| Strict CORS | Allowlist from env | 13.3 | Request from another origin fails |
| Env variable management, no secrets in Git | `.env.example`, env validation, gitleaks | 13.5 | CI |
| API rate limiting | Limits table | 13.4 | Manual 429 check |
| At least 15 automated tests, backend integration + critical frontend components/flows, using Jest/Pytest/JUnit/Cypress/Playwright | 31 tests with Jest and Playwright | 15 | CI |
| GitHub, meaningful commits, feature branches, pull requests, balanced contributions | Workflow in section 20 | 20 | GitHub insights |

### Section 2.5: Deployment and DevOps

| PDF requirement | How | Where | Verify |
|---|---|---|---|
| Cloud hosting | Vercel + Render | 16.1 | URLs |
| Managed cloud DB | Neon | 16.1 | Console |
| Valid SSL/TLS (HTTPS) | Default on all three | 16.1 | Browser lock |
| Automated CI/CD on push to main | `ci.yml`, `deploy.yml` | 16.2 | Actions tab |
| Health-check endpoint `/api/health` | Exactly that path | 11.2 | curl |
| README with live URLs, architecture diagrams, test credentials for all three roles | README contents list | 16.4 | README |

### Section 3: Milestones

| Milestone | Deliverables required by PDF | Our plan | Section |
|---|---|---|---|
| M1 (weeks 1 to 4, 10 marks) | SRS, ERD, OpenAPI/Swagger spec, low-fidelity wireframes | All four in `docs/` | 19 |
| M2 (weeks 5 to 10, 15 marks) | Working Git repo, migrations and seeders, RBAC auth endpoints, core API routes, initial staging deployment of the backend API | Yes | 19 |
| M3 (weeks 11 to 18, 15 marks) | Complete frontend integrated with live APIs, advanced workflows (WebSockets, file storage, dashboards), preliminary live deployment | Yes | 19 |
| M4 (weeks 19 to 24, 60 marks) | Hardened HTTPS deployment, automated test suite, final technical report, 20-minute live demo + individual code defense | Yes | 19 |
| Missing a checkpoint deadline costs 10% of that milestone's marks | Internal deadlines one week before each checkpoint | | 19 |

### Section 4: Rubric

| Criterion (marks) | Exemplary means | Our evidence |
|---|---|---|
| 1 System design and documentation (10) | Normalized ERD (6+ entities), complete API contract, clear wireframes, well-structured final report and README | 17-table ERD, full OpenAPI, wireframes for all 17 pages, report outline (19), README (16.4) |
| 2 Frontend engineering and UI/UX (15) | Polished, responsive on all viewports, accessible, zero console errors, clean component hierarchy, rich data dashboards, loading and error states | Sections 7, 14; tests 26, 31 |
| 3 Backend API and database depth (20) | Clean REST, complex relational queries, proper pagination/filtering, data validation, seed scripts | Sections 10, 11; aggregate queries in 11.8 |
| 4 Advanced features (15) | 3+ advanced features executed seamlessly | Section 12 |
| 5 Security and role-based auth (10) | Strict RBAC across 3+ roles, secure JWT/session, OWASP (CORS, rate limiting, sanitization), zero leaked keys | Section 13 |
| 6 Online deployment and DevOps (15) | Stable live HTTPS FE + BE + cloud DB, CI/CD, zero cold-start crashes, active health checks | Section 16 |
| 7 Testing, Git and oral defense (15) | 15+ passing tests, balanced Git PR history, confident defense explaining trade-offs | Sections 15, 20; trade-offs list in 19 |
| Individual adjustment ±20% from Git analytics and oral questions | Balanced ownership, everyone can explain everything | 20 |

### Section 5: Academic integrity and submission

| PDF requirement | Our plan |
|---|---|
| AI assistants allowed for boilerplate if every member can explain and modify any line | Every PR reviewed by another member; weekly walkthrough of each other's code; section 19 defense prep |
| No cloned repositories or pre-built templates | Repo built from scratch; only libraries from npm; no starter templates or admin dashboard templates |
| Submission: repo link with instructor as collaborator, live HTTPS URL, demo credentials for Admin/Staff/User, final PDF architectural report | Section 22 |

---

## 18. Scope guard: what we will not build

These are not required by the PDF and not part of the agreed idea. Adding them costs time and defense risk.

- NFC, GPS, beacons or photo recognition (see section 2). QR codes were added back as a shortcut to the riddle, not as proof of presence.
- Email sending of any kind (password reset by email, emailed reports). Reports are delivered in the app.
- Payments.
- Chat between users.
- A mobile app (the site is responsive instead).
- Social login (Google, Facebook).
- Public certificate verification page.
- Multiple languages in the interface (riddles are in English; Arabic is accepted only as answers).
- Fuzzy typo matching beyond the normalization rules in section 6.
- Extra roles beyond the three.
- Comments, reviews or ratings on museums.

If the team later decides one of these is needed, update this document first.

---

## 19. 24-week plan and milestone deliverables

Internal deadline: one week before each official checkpoint, so a late item never costs the 10% penalty.

### M1, weeks 1 to 4: proposal and system architecture (10 marks)

- Week 1: agree on this document; set up the GitHub repo, branch protection, project board; assign ownership (section 20).
- Week 2: **SRS** in `docs/SRS.md` (and PDF): purpose, scope, roles, functional requirements per page (from section 7), non-functional requirements (security, accessibility, performance, availability), constraints, assumptions (no physical presence check), glossary.
- Week 3: **ERD** (section 10.2 rendered as an image) and **OpenAPI 3.1 spec** (`docs/openapi.yaml`, every endpoint in section 11 with request/response schemas and error codes).
- Week 4: **low-fidelity wireframes** for all 17 pages at desktop and mobile (Figma or paper scanned to `docs/wireframes/`). Submit M1.

### M2, weeks 5 to 10: core backend and database alpha (15 marks)

- Week 5: server skeleton (Express, TypeScript, env validation, helmet, CORS, error handler, logger), Prisma schema, first migration, `/api/health`.
- Week 6: auth (register, login, refresh rotation, logout, me), bcrypt, RBAC middleware, rate limits.
- Week 7: museums, artifacts, answers, quests, steps endpoints with validation and pagination; answer normalizer with unit tests.
- Week 8: gameplay endpoints (start, trail, riddle, hint, answer) with transactions.
- Week 9: seed script (GEM data from `gem-riddles.json`, demo users, demo activity); backend integration tests running in CI.
- Week 10: **staging deployment** of the backend on Render with Neon; Swagger UI live. Submit M2.

### M3, weeks 11 to 18: full-stack beta and integrations (15 marks)

- Weeks 11 to 12: client skeleton, design tokens with AA contrast, component library, router with guards, auth pages, session refresh.
- Weeks 13 to 14: public pages (Home with 3D intro and fallback, Museums, Museum page), visitor pages (My quests, Trail, Riddle with certificate).
- Week 15: Cloudinary uploads; curator Artifacts and Quests pages.
- Week 16: Socket.IO (leaderboards, activity feed, notifications); curator Overview dashboard with charts; Visitor activity table.
- Week 17: pg-boss jobs (daily and on-demand reports), Reports page; admin Platform, Users, Museums management pages.
- Week 18: **preliminary live deployment** of frontend and backend, CI/CD pipeline active. Submit M3.

### M4, weeks 19 to 24: production launch and final defense (60 marks)

- Week 19: hardening: security review against section 13, rate limits verified, CORS verified, secret scan, error and loading states on every page.
- Week 20: complete the test suite to 31, accessibility pass with axe at the three widths, zero console errors.
- Week 21: cold-start handling, performance check of dashboard queries with seeded data, README complete.
- Week 22: **final technical report** (PDF): introduction and problem, requirements summary, architecture diagram, ERD, API overview, the three advanced workflows, security design, testing strategy and results, deployment and CI/CD, trade-offs, limitations (no physical presence check), future work, team contributions, sources.
- Week 23: rehearse the **20-minute demo** (script below) and the individual code defense.
- Week 24: final submission (section 22) and defense.

### 20-minute demo script

1. (2 min) The problem and the idea, Home page with the 3D intro.
2. (5 min) Visitor: sign up, open the GEM, start "Welcome to the GEM", solve a step, show a Close answer, use a hint, watch the leaderboard update live in a second window, finish a short trail and show the certificate.
3. (5 min) Curator: Overview dashboard with charts and live feed, Visitor activity filters and pagination, add an artifact with a photo upload and answers, build and publish a trail, request a report and receive the ready notification.
4. (3 min) Admin: platform stats, background jobs, change a role, deactivate a user.
5. (3 min) Engineering: architecture diagram, ERD, CI/CD run, health check, tests passing, security measures.
6. (2 min) Questions buffer.

### Trade-offs every member should be able to explain

- Typed answers, with the QR code as a shortcut to the riddle: no special hardware needed, but presence is not strictly enforced.
- JWT access token in memory + rotating refresh token in httpOnly cookie, instead of localStorage tokens: XSS cannot read the refresh token; rotation limits stolen tokens.
- pg-boss instead of BullMQ with Redis: one fewer managed service; Postgres is enough at this scale.
- Prisma instead of raw SQL: safe parameterized queries and migrations; complex aggregates use `Prisma.sql`.
- Monolith API with Socket.IO and the job worker in one process: simple to deploy on one Render service; would be split if load grew.
- `activity_events` as an append-only log: makes dashboard and report queries simple and fast, at the cost of some duplication with `step_completions`.

---

## 20. Git workflow and balanced contributions

The PDF adjusts individual grades by ±20% based on Git commit analytics and oral questions, so ownership must be visibly balanced.

- Branches: `main` (production), short-lived `feature/<area>-<short-name>`, `fix/...`. A `develop` or staging deploy is optional but M2 needs a staging backend.
- Every change through a pull request with a clear description and at least one reviewer from another member.
- Commit messages in Conventional Commits style (`feat(gameplay): award badge on quest completion`).
- Issues on a GitHub Project board, linked from PRs.

Suggested ownership for a team of four. Each member owns both backend and frontend for their area, so commits are balanced and everyone can defend a full slice:

| Member | Area | Backend | Frontend |
|---|---|---|---|
| A | Auth, security, admin | auth, RBAC, rate limits, admin users and museums endpoints | Sign in, Create account, guards, Users, Museums management |
| B | Gameplay | quests start, trail, riddle, hint, answer, matcher, badges, certificates | My quests, Trail, Riddle, certificate |
| C | Curator content and media | artifacts, answers, photos, quests builder, Cloudinary | Artifacts, Quests pages |
| D | Analytics, real time, jobs, DevOps | overview and activity queries, Socket.IO, pg-boss, reports, CI/CD, deployment | Home (3D + leaderboard), Museums, Museum page, Overview, Visitor activity, Reports, Platform |

For a team of 2 or 3, merge areas (2 members: A+B and C+D).

---

## 21. Review checklist (run before every milestone and before the defense)

Tick each against the running system and the repository.

**Pages and features**
- [ ] All 17 pages exist at the routes in section 7 and nothing else (no Scan page).
- [ ] Every page has loading, error and empty states.
- [ ] Riddle answers are checked only on the server; accepted answers never appear in any API response to visitors.
- [ ] Steps open strictly in order; locked steps return 403 with no riddle text.
- [ ] Points: 100 per step + 50 if no hint; hint charged once; badge and certificate issued once.
- [ ] "Close, which one?" works for ordinal mismatches.
- [ ] Curator scoping: a curator sees and edits only their museums.

**Frontend (2.1)**
- [ ] React components reused across features; modular stores.
- [ ] Route guards for signed-out users and wrong roles.
- [ ] Layout checked at 1440, 768, 375.
- [ ] axe: no AA violations; full keyboard use; visible focus.
- [ ] Dashboard with charts of aggregated metrics.
- [ ] Server-side pagination and multi-criteria filters on the listed pages.
- [ ] Real-time validation on every form.
- [ ] Zero console errors.

**Backend (2.2)**
- [ ] Every route under `/api/v1`, plus `/api/health`.
- [ ] Status codes as in 11.1; one error format; central error handler.
- [ ] bcrypt; JWT access + rotating refresh in httpOnly cookie; reuse detection.
- [ ] Three roles enforced in middleware.
- [ ] WebSockets, background jobs (daily cron + on-demand), Cloudinary uploads all working end to end.

**Database (2.3)**
- [ ] 17 tables, FKs, uniques and indexes as in section 10.
- [ ] Migrations committed; `migrate deploy` in the build.
- [ ] Seed loads all 26 GEM stops and realistic demo activity.

**Security and quality (2.4)**
- [ ] Helmet, CORS allowlist, rate limits, sanitization, Prisma only.
- [ ] No secrets in Git; `.env.example` complete; gitleaks passing.
- [ ] 31 tests passing in CI (minimum 15).
- [ ] Feature branches, PRs, balanced commits.

**Deployment (2.5)**
- [ ] Frontend, backend and DB live over HTTPS.
- [ ] CI/CD deploys on push to main.
- [ ] `/api/health` returns 200 in production.
- [ ] No cold-start failures (paid instance or keep-warm, plus client retry).
- [ ] README has live URLs, architecture diagram, test credentials for the three roles.

**Content**
- [ ] Every stop marked **check** in section 23 confirmed on a museum visit (zone and that it is on display), or replaced.

---

## 22. Final submission package (PDF section 5)

One archive or portal link containing:

1. Git repository link, with the instructor added as a collaborator.
2. Live production HTTPS URL (frontend; backend and Swagger URLs in the README too).
3. Demo credentials for **Admin** (super admin), **Staff** (curator) and **User** (visitor).
4. Final PDF architectural report (outline in section 19, week 22).

---

## 23. GEM content: trails, 26 stops, riddles, answers, facts, sources

This is the seed content for the Grand Egyptian Museum. The same data is in `gem-riddles.json`, which the seed script loads. Every riddle's answer is the name of the statue or monument.

### 23.1 Research notes and caveats

- The GEM opened officially on 1 November 2025 after a trial opening in October 2024.
- The Grand Staircase holds around 60 large pieces. The most detailed public list of them is a visitor review from March 2024 (Hannah Pethen). The museum may have moved some pieces since the full opening.
- **high** = location at the GEM confirmed by several sources. **check** = at least one source places it at the GEM, but the exact spot, or whether it is still on display, must be confirmed in person before launch. One visit taking photos of each label settles all of them.
- Extra care: the **Anubis Shrine** was in the Tahrir museum until the Tutankhamun collection moved, and no source found names it in the GEM rooms. The **Amun and Mut dyad** details come from a catalogue entry for a Tahrir piece; Wikipedia lists a Karnak dyad of the pair at the GEM, probably the same one.
- Pieces left out on purpose: some travel sites mention a colossal Khufu statue, the diorite Khafre and the Green Head at the GEM. None could be confirmed there, and the only known statue of Khufu is a tiny ivory figure. The Senusret I Osiride statue, the Ramesses II naos from Tanis and the sphinx of Ramesses II and Merneptah are on the staircase too, but their answers would repeat kings already used; they can be added as extra stops for longer trails.

### 23.2 Trails

**Trail 1: Welcome to the GEM.** Start outside under the floating obelisk and meet the giants of the Grand Hall. Badge: "Welcome to the GEM". Stops in order: 1. The Hanging Obelisk, 2. Ramesses II, 3. Merneptah, 4. Ptolemy II, 5. Arsinoe II.

**Trail 2: Kings on the Stairs.** Climb the Grand Staircase from the Middle Kingdom to Rome, then meet the gods on the upper landings. Badge: "Kings on the Stairs". Stops in order: 1. Senusret I, 2. Senusret III, 3. Hatshepsut, 4. Thutmose III, 5. Akhenaten, 6. Amenhotep III, 7. Seti I, 8. Ramesses III, 9. Seti II, 10. Caracalla, 11. Sekhmet, 12. Ptah, 13. Re-Horakhty, 14. Anat, 15. Amenemhat III.

**Trail 3: Galleries and the Boy King.** From the pyramid builders to Tutankhamun's tomb. Badge: "Galleries and the Boy King". Stops in order: 1. Khafre, 2. Nefer, 3. Mut, 4. Tutankhamun, 5. Selket, 6. Anubis.


### 23.3 All stops

#### Trail 1: Welcome to the GEM

##### Stop 1 (trail 1, step 1): The Hanging Obelisk

- **id:** `hanging-obelisk`
- **Zone:** Entrance plaza (outside)
- **Confidence:** high
- **Riddle:** Most of my kind stand on the ground. I float above it on four columns, and you can walk right underneath me. Look down through the glass at my base and you'll see a king's name that stayed hidden for thousands of years. What am I?
- **Hint (costs the 50-point bonus):** I'm a tall, pointed stone pillar that came here from Tanis in the Delta.
- **Answer:** The Hanging Obelisk
- **Accepted answers:** hanging obelisk, obelisk, obelisk of ramesses ii, obelisk of ramses ii, المسلة المعلقة, المسلة, مسلة
- **Next clue after solving:** Head to: Grand Hall (atrium).
- **About the piece (shown after a correct answer and stored as artifact facts):** Pink granite, about 16 m tall and about 87 tons. Made for Ramesses II and brought from Tanis (San el-Hagar, Sharqia), where it lay broken in two. His cartouche on the base is shown under a glass floor.
- **Sources:** [Scientific Reports (2023), the world's first elevated obelisk](https://www.nature.com/articles/s41598-023-29092-z); [My Egypt Travel, top artifacts beyond Tutankhamun](https://www.myegypttravel.com/egypt-travel-tips-expert-advice-essential-guides/top-10-must-see-artifacts-at-the-grand-egyptian-museum-beyond-tutankhamun/); [The Past, visiting the GEM main galleries](https://the-past.com/review/travel/the-grand-egyptian-museum-visiting-the-main-galleries/)

##### Stop 2 (trail 1, step 2): Ramesses II

- **id:** `ramesses-ii-colossus`
- **Zone:** Grand Hall (atrium)
- **Confidence:** high
- **Riddle:** I was found in six pieces at Memphis in 1820. In 1955 they put me back together and stood me in front of Cairo's main train station, and that square still carries my name. In 2006 I crossed the city standing up on two trucks, and this museum was built around me. Who am I?
- **Hint (costs the 50-point bonus):** The square in front of Ramses railway station is named after me.
- **Answer:** Ramesses II
- **Accepted answers:** ramesses ii, ramses ii, rameses ii, ramesses, ramses, ramses the great, ramesses the great, رمسيس الثاني, رمسيس
- **Next clue after solving:** Head to: Grand Hall.
- **About the piece (shown after a correct answer and stored as artifact facts):** Red granite, about 11 m tall, about 83 tons, around 3,200 years old. Found at Mit Rahina (ancient Memphis), moved to Bab al-Hadid / Ramses Square, then to Giza in 2006, then into the GEM atrium in January 2018.
- **Sources:** [National Geographic, moving the Ramses colossus](https://www.nationalgeographic.com/history/article/colossus-ramses-statue-move-cairo-egypt-museum); [Wikipedia, Statue of Ramesses II](https://en.wikipedia.org/wiki/Statue_of_Ramesses_II); [Wikipedia, Grand Egyptian Museum](https://en.wikipedia.org/wiki/Grand_Egyptian_Museum)

##### Stop 3 (trail 1, step 3): Merneptah

- **id:** `merneptah-column`
- **Zone:** Grand Hall
- **Confidence:** check
- **Riddle:** My father ruled for 66 years and had so many sons that I was only number thirteen, yet I'm the one who became king. This pink granite column from Heliopolis celebrates my win over the Libyans. Who am I?
- **Hint (costs the 50-point bonus):** My father is the giant standing in this hall. My name starts with Mer-.
- **Answer:** Merneptah
- **Accepted answers:** merneptah, merenptah, mernptah, مرنبتاح, مرنپتاح
- **Next clue after solving:** Head to: Grand Hall.
- **About the piece (shown after a correct answer and stored as artifact facts):** Victory column of Merneptah, pink granite, 5.6 m tall, from Heliopolis. It stood at the Cairo Citadel before moving to the GEM.
- **Sources:** [Egyptian Gazette, GEM's epic journey part 3](https://egyptian-gazette.com/egypt/gems-epic-journey-part-3-of-6-majestic-welcome-from-king-ramses-ii/)

##### Stop 4 (trail 1, step 4): Ptolemy II

- **id:** `heracleion-king`
- **Zone:** Grand Hall
- **Confidence:** check
- **Riddle:** I spent more than a thousand years under the sea off Abu Qir, until divers pulled me out of the sunken city of Thonis-Heracleion in 2000. Nothing carved on me says who I am, but the experts' best guess is the Greek-blooded king of Egypt who married his own sister. Who am I?
- **Hint (costs the 50-point bonus):** My family came to power after Alexander the Great died. My name starts with Ptol-.
- **Answer:** Ptolemy II
- **Accepted answers:** ptolemy ii, ptolemy, ptolemy philadelphus, ptolemy ii philadelphus, بطليموس الثاني, بطليموس
- **Next clue after solving:** Head to: Grand Hall.
- **About the piece (shown after a correct answer and stored as artifact facts):** Granite, about 5 m tall, no inscription. Found in Abu Qir Bay about 6.5 km off Alexandria by Franck Goddio's team (IEASM) with the Egyptian ministry. Toured Europe and the US from 2016. Probably Ptolemy II Philadelphus.
- **Sources:** [Egypt Today, two royal statues placed at the GEM](https://www.egypttoday.com/Article/4/91289/Two-royal-statues-placed-in-GEM's-Great-Staircase); [Hilti Foundation, Thonis-Heracleion statues at the GEM](https://hiltifoundation.org/stories/goddios-finds-on-display-gem); [Egyptian Gazette, GEM's epic journey part 3](https://egyptian-gazette.com/egypt/gems-epic-journey-part-3-of-6-majestic-welcome-from-king-ramses-ii/)

##### Stop 5 (trail 1, step 5): Arsinoe II

- **id:** `heracleion-queen`
- **Zone:** Grand Hall
- **Confidence:** check
- **Riddle:** I came out of the sea next to my husband, who was also my brother. On my head: a sun disk, two feathers and two cow horns, the crown of the goddess Isis. My left foot steps forward under a dress so thin you can see through it. Who am I?
- **Hint (costs the 50-point bonus):** Look at the queen next to Ptolemy II. My name starts with Ars-.
- **Answer:** Arsinoe II
- **Accepted answers:** arsinoe ii, arsinoe, arsinoë, arsinoe ii philadelphus, أرسينوي الثانية, أرسينوي, ارسينوي
- **Next clue after solving:** This is the last stop of the trail. The certificate appears now.
- **About the piece (shown after a correct answer and stored as artifact facts):** Granite, about 4.9 m tall, from Thonis-Heracleion. Shown dressed as Isis. Probably Arsinoe II, who was worshipped as a protector of sailors.
- **Sources:** [Egypt Today, two royal statues placed at the GEM](https://www.egypttoday.com/Article/4/91289/Two-royal-statues-placed-in-GEM's-Great-Staircase); [Egyptian Gazette, GEM's epic journey part 3](https://egyptian-gazette.com/egypt/gems-epic-journey-part-3-of-6-majestic-welcome-from-king-ramses-ii/)

#### Trail 2: Kings on the Stairs

##### Stop 6 (trail 2, step 1): Senusret I

- **id:** `senusret-i-ten`
- **Zone:** Grand Staircase, royal image section
- **Confidence:** high
- **Riddle:** Count me: there are ten of me here, all seated, all the same young king, set out in a triangle of four, three, two and one. Diggers found all ten together in a pit by my pyramid temple at Lisht in 1894. Who am I?
- **Hint (costs the 50-point bonus):** Middle Kingdom, and I'm the first king with this name.
- **Answer:** Senusret I
- **Accepted answers:** senusret i, senwosret i, sesostris i, senusert i, سنوسرت الأول, سنوسرت
- **Next clue after solving:** Head to: Grand Staircase, royal image section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Ten seated limestone statues, each a little different. Found at Lisht in 1894, moved to the Tahrir museum in 1895 and to the GEM in May 2020.
- **Sources:** [Egypt Today, GEM receives 10 statues of Senusret I](https://www.egypttoday.com/Article/4/87891/Grand-Egyptian-Museum-receives-346-artefacts-including-10-statues-of); [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/); [My Egypt Travel, top artifacts beyond Tutankhamun](https://www.myegypttravel.com/egypt-travel-tips-expert-advice-essential-guides/top-10-must-see-artifacts-at-the-grand-egyptian-museum-beyond-tutankhamun/)

##### Stop 7 (trail 2, step 2): Senusret III

- **id:** `senusret-iii`
- **Zone:** Grand Staircase, royal image section
- **Confidence:** check
- **Riddle:** Find the king standing between two giants who sit. My portraits are famous for a tired face with heavy eyelids, and I pushed Egypt's border far south into Nubia. Who am I?
- **Hint (costs the 50-point bonus):** Same family name as the ten statues near me, but I'm number three.
- **Answer:** Senusret III
- **Accepted answers:** senusret iii, senwosret iii, sesostris iii, senusert iii, سنوسرت الثالث
- **Next clue after solving:** Head to: Grand Staircase, royal image section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Standing statue of Senusret III placed between a colossal seated pair of a late Middle Kingdom king (Senusret III or Amenemhat IV). Ramesses II later took that pair for himself, and Merneptah's cartouches are on it.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/); [Egyptian Gazette, GEM's epic journey part 3](https://egyptian-gazette.com/egypt/gems-epic-journey-part-3-of-6-majestic-welcome-from-king-ramses-ii/)

##### Stop 8 (trail 2, step 3): Hatshepsut

- **id:** `hatshepsut`
- **Zone:** Grand Staircase, royal image section
- **Confidence:** high
- **Riddle:** I was a woman who ruled Egypt as king, so my sculptors gave me a king's kilt and a false beard. After I died someone tried to wipe me out of history, and one of my statues on these stairs now carries his name. Who am I?
- **Hint (costs the 50-point bonus):** My temple is cut into the cliffs at Deir el-Bahari in Luxor.
- **Answer:** Hatshepsut
- **Accepted answers:** hatshepsut, hatshepset, hatchepsut, حتشبسوت
- **Next clue after solving:** Head to: Grand Staircase, royal image section.
- **About the piece (shown after a correct answer and stored as artifact facts):** 18th Dynasty, ruled around 1470 BCE. Her statue stands on a tall plinth so its headdress rises above Thutmose III's. A statue next to it was carved for her and later reinscribed for Thutmose III.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/); [National Geographic, 5 highlights of the GEM](https://www.nationalgeographic.com/travel/article/highlights-of-egypts-new-grand-egyptian-museum); [My Egypt Travel, top artifacts beyond Tutankhamun](https://www.myegypttravel.com/egypt-travel-tips-expert-advice-essential-guides/top-10-must-see-artifacts-at-the-grand-egyptian-museum-beyond-tutankhamun/)

##### Stop 9 (trail 2, step 4): Thutmose III

- **id:** `thutmose-iii`
- **Zone:** Grand Staircase, royal image section
- **Confidence:** check
- **Riddle:** I was a little boy when I became king, so my stepmother ruled beside me for about twenty years. Then I became Egypt's greatest general. You'll find me seated here, and also on a statue that was first made for her. Who am I?
- **Hint (costs the 50-point bonus):** My stepmother is Hatshepsut. My name starts with Thut-.
- **Answer:** Thutmose III
- **Accepted answers:** thutmose iii, tuthmosis iii, thutmosis iii, thutmose, تحتمس الثالث, تحتمس
- **Next clue after solving:** Head to: Grand Staircase, royal image section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Seated statue on the right side of the staircase, plus a statue first carved for Hatshepsut and reinscribed for him.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/)

##### Stop 10 (trail 2, step 5): Akhenaten

- **id:** `akhenaten-head`
- **Zone:** Grand Staircase, royal image section
- **Confidence:** high
- **Riddle:** Long face, long chin, full lips. I pushed aside Egypt's many gods for a single sun disk and moved the capital to a brand-new city in the desert. Only my giant head is here, lit from below. Who am I?
- **Hint (costs the 50-point bonus):** My city was Amarna, and my wife was Nefertiti.
- **Answer:** Akhenaten
- **Accepted answers:** akhenaten, akhenaton, amenhotep iv, ikhnaton, إخناتون, اخناتون
- **Next clue after solving:** Head to: Grand Staircase, royal image section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Colossal head of Akhenaten, set apart from the other royal statues on the staircase and lit by LEDs from below.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/); [The Past, visiting the GEM main galleries](https://the-past.com/review/travel/the-grand-egyptian-museum-visiting-the-main-galleries/); [Cairo 360, the GEM staircase](https://www.cairo360.com/article/arts-culture/aligning-with-royal-demands-a-voyage-through-the-grand-egyptian-museums-staircase/)

##### Stop 11 (trail 2, step 6): Amenhotep III

- **id:** `amenhotep-iii`
- **Zone:** Grand Staircase, royal image section
- **Confidence:** check
- **Riddle:** I sit here in black granite. I was Akhenaten's father, and the two huge seated giants that tourists in Luxor call the Colossi of Memnon are really me, guarding what's left of my temple. Who am I?
- **Hint (costs the 50-point bonus):** Amen-something, the third. My wife was Queen Tiye.
- **Answer:** Amenhotep III
- **Accepted answers:** amenhotep iii, amenophis iii, amenhotep, أمنحتب الثالث, امنحتب الثالث
- **Next clue after solving:** Head to: Grand Staircase.
- **About the piece (shown after a correct answer and stored as artifact facts):** Black granite seated statue on the staircase. His mortuary temple was at Kom el-Hetan on Luxor's west bank.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/); [Cairo 360, the GEM staircase](https://www.cairo360.com/article/arts-culture/aligning-with-royal-demands-a-voyage-through-the-grand-egyptian-museums-staircase/)

##### Stop 12 (trail 2, step 7): Seti I

- **id:** `seti-i`
- **Zone:** Grand Staircase
- **Confidence:** check
- **Riddle:** I'm carved in pink granite here. My tomb is the longest in the Valley of the Kings and one of the most beautifully painted, and my son grew up to be the giant waiting for you in the Grand Hall. Who am I?
- **Hint (costs the 50-point bonus):** My son is Ramesses II.
- **Answer:** Seti I
- **Accepted answers:** seti i, sethi i, seti, sethos i, سيتي الأول, سيتي
- **Next clue after solving:** Head to: Grand Staircase, royal image section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Pink granite statue of Seti I in the staircase's royal section.
- **Sources:** [Egyptian Gazette, GEM's epic journey part 3](https://egyptian-gazette.com/egypt/gems-epic-journey-part-3-of-6-majestic-welcome-from-king-ramses-ii/); [Cairo 360, the GEM staircase](https://www.cairo360.com/article/arts-culture/aligning-with-royal-demands-a-voyage-through-the-grand-egyptian-museums-staircase/)

##### Stop 13 (trail 2, step 8): Ramesses III

- **id:** `ramesses-iii-standard`
- **Zone:** Grand Staircase, royal image section
- **Confidence:** check
- **Riddle:** I'm holding a tall pole topped with a god's emblem. In my reign I beat back the Sea Peoples, and later some of the women and officials of my own palace plotted to kill me. Who am I?
- **Hint (costs the 50-point bonus):** Same name as the giant in the Grand Hall, but I'm number three.
- **Answer:** Ramesses III
- **Accepted answers:** ramesses iii, ramses iii, rameses iii, رمسيس الثالث
- **Next clue after solving:** Head to: Grand Staircase, royal image section.
- **About the piece (shown after a correct answer and stored as artifact facts):** One of three Ramesside standard-bearer statues on the staircase (with Merneptah and Seti II).
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/)

##### Stop 14 (trail 2, step 9): Seti II

- **id:** `seti-ii-standard`
- **Zone:** Grand Staircase, royal image section
- **Confidence:** check
- **Riddle:** I'm a standard bearer too, but this statue was first made for a rival called Amenmesse. I had my name carved on it afterwards. My father was Merneptah and my grandfather was Ramesses II. Who am I?
- **Hint (costs the 50-point bonus):** I share my name with Ramesses II's father, but I'm number two.
- **Answer:** Seti II
- **Accepted answers:** seti ii, sethi ii, sethos ii, سيتي الثاني
- **Next clue after solving:** Head to: Grand Staircase, royal image section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Standard-bearer statue at the front of the group, usurped from Amenmesse.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/)

##### Stop 15 (trail 2, step 10): Caracalla

- **id:** `caracalla`
- **Zone:** Grand Staircase, royal image section
- **Confidence:** check
- **Riddle:** I wasn't Egyptian, and I never wore this crown in real life. I was a Roman emperor, but here they carved me as a pharaoh. In Rome you can still visit the huge public baths with my name on them. Who am I?
- **Hint (costs the 50-point bonus):** The latest king on the staircase. My name starts with Car-.
- **Answer:** Caracalla
- **Accepted answers:** caracalla, emperor caracalla, كاراكلا, كركلا
- **Next clue after solving:** Head to: Grand Staircase, king and the gods section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Statue of the Roman emperor Caracalla (ruled 198 to 217 CE) shown as a pharaoh.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/)

##### Stop 16 (trail 2, step 11): Sekhmet

- **id:** `sekhmet`
- **Zone:** Grand Staircase, king and the gods section
- **Confidence:** check
- **Riddle:** Woman's body, lioness's head. When Ra got angry with people he sent me to punish them, and the only way to stop me was to get me drunk on beer dyed red like blood. Here I sit between two statues of my husband. Who am I?
- **Hint (costs the 50-point bonus):** Goddess of war and of healing, wife of Ptah.
- **Answer:** Sekhmet
- **Accepted answers:** sekhmet, sakhmet, sachmet, سخمت
- **Next clue after solving:** Head to: Grand Staircase, king and the gods section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Seated granite Sekhmet between two colossal Ptah statues. A second seated Sekhmet from Kom el-Hetan stands behind the second landing.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/); [Cairo 360, the GEM staircase](https://www.cairo360.com/article/arts-culture/aligning-with-royal-demands-a-voyage-through-the-grand-egyptian-museums-staircase/)

##### Stop 17 (trail 2, step 12): Ptah

- **id:** `ptah`
- **Zone:** Grand Staircase, king and the gods section
- **Confidence:** check
- **Riddle:** I'm the god of Memphis and the patron of builders and craftsmen. I wear a tight skullcap and hold a staff, and there are two of me here with my lioness wife sitting between us. Who am I?
- **Hint (costs the 50-point bonus):** Four letters, starts with P.
- **Answer:** Ptah
- **Accepted answers:** ptah, بتاح
- **Next clue after solving:** Head to: Grand Staircase, king and the gods section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Two colossal Ptah statues from Memphis (Mit Rahina). The Egyptian Gazette also mentions a sandstone Ptah.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/); [Egyptian Gazette, GEM's epic journey part 3](https://egyptian-gazette.com/egypt/gems-epic-journey-part-3-of-6-majestic-welcome-from-king-ramses-ii/); [Cairo 360, the GEM staircase](https://www.cairo360.com/article/arts-culture/aligning-with-royal-demands-a-voyage-through-the-grand-egyptian-museums-staircase/)

##### Stop 18 (trail 2, step 13): Re-Horakhty

- **id:** `re-horakhty`
- **Zone:** Grand Staircase, king and the gods section
- **Confidence:** check
- **Riddle:** I'm the sun god in falcon form, and my name means 'Ra, Horus of the two horizons'. In this pair statue from Kom el-Hetan I share the stone with Amenhotep III. Who am I?
- **Hint (costs the 50-point bonus):** My name joins Ra and Horus.
- **Answer:** Re-Horakhty
- **Accepted answers:** re-horakhty, ra-horakhty, re horakhty, ra horakhty, rehorakhty, raharakhty, horakhty, رع حور آختي, رع حور اختي
- **Next clue after solving:** Head to: Grand Staircase, king and the gods section.
- **About the piece (shown after a correct answer and stored as artifact facts):** Pair statue of Amenhotep III and Re-Horakhty from Kom el-Hetan.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/); [Cairo 360, the GEM staircase](https://www.cairo360.com/article/arts-culture/aligning-with-royal-demands-a-voyage-through-the-grand-egyptian-museums-staircase/)

##### Stop 19 (trail 2, step 14): Anat

- **id:** `anat`
- **Zone:** Grand Staircase, king and the gods section
- **Confidence:** check
- **Riddle:** I'm a warrior goddess who came to Egypt from Canaan and Syria. Ramesses II liked me so much that he named one of his daughters 'daughter of me'. Here I sit beside him in a pair statue from Tanis. Who am I?
- **Hint (costs the 50-point bonus):** His daughter was called Bint-...
- **Answer:** Anat
- **Accepted answers:** anat, anath, عنات
- **Next clue after solving:** Head to: Grand Staircase.
- **About the piece (shown after a correct answer and stored as artifact facts):** Pair statue of Ramesses II and the goddess Anat from Tanis. His daughter Bintanat's name means 'daughter of Anat'.
- **Sources:** [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/)

##### Stop 20 (trail 2, step 15): Amenemhat III

- **id:** `amenemhat-iii-sphinx`
- **Zone:** Grand Staircase
- **Confidence:** high
- **Riddle:** Lion's body, king's face, all cut from one block of black granite. My pyramid temple at Hawara had so many rooms that Greek visitors called it the Labyrinth. Who am I?
- **Hint (costs the 50-point bonus):** Middle Kingdom, Amen-em-something, the third.
- **Answer:** Amenemhat III
- **Accepted answers:** amenemhat iii, amenemhet iii, amenemes iii, أمنمحات الثالث, امنمحات الثالث
- **Next clue after solving:** This is the last stop of the trail. The certificate appears now.
- **About the piece (shown after a correct answer and stored as artifact facts):** Black granite sphinx of Amenemhat III, carved from a single block.
- **Sources:** [My Egypt Travel, top artifacts beyond Tutankhamun](https://www.myegypttravel.com/egypt-travel-tips-expert-advice-essential-guides/top-10-must-see-artifacts-at-the-grand-egyptian-museum-beyond-tutankhamun/); [Egyptian Gazette, GEM's epic journey part 3](https://egyptian-gazette.com/egypt/gems-epic-journey-part-3-of-6-majestic-welcome-from-king-ramses-ii/); [Wikipedia, Grand Egyptian Museum](https://en.wikipedia.org/wiki/Grand_Egyptian_Museum)

#### Trail 3: Galleries and the Boy King

##### Stop 21 (trail 3, step 1): Khafre

- **id:** `khafre`
- **Zone:** Main galleries, Old Kingdom
- **Confidence:** check
- **Riddle:** My statues here have lost their heads. They came from the valley temple next to my pyramid, the second biggest at Giza, and a lot of people think the Great Sphinx was given my face. Who am I?
- **Hint (costs the 50-point bonus):** My father was Khufu.
- **Answer:** Khafre
- **Accepted answers:** khafre, khafra, chephren, khephren, خفرع
- **Next clue after solving:** Head to: Main galleries, Old Kingdom.
- **About the piece (shown after a correct answer and stored as artifact facts):** Headless statues of Khafre from his valley temple at Giza.
- **Sources:** [Wikipedia, Grand Egyptian Museum](https://en.wikipedia.org/wiki/Grand_Egyptian_Museum)

##### Stop 22 (trail 3, step 2): Nefer

- **id:** `nefer-scribe`
- **Zone:** Main galleries, Old Kingdom
- **Confidence:** check
- **Riddle:** I'm no king, just a scribe from Abusir in the 5th Dynasty. I sit cross-legged with a papyrus open on my lap and my eyes wide open. My name means 'good' or 'beautiful'. Who am I?
- **Hint (costs the 50-point bonus):** A short name, five letters, starts with N.
- **Answer:** Nefer
- **Accepted answers:** nefer, scribe nefer, the scribe nefer, نفر
- **Next clue after solving:** Head to: Main galleries, New Kingdom.
- **About the piece (shown after a correct answer and stored as artifact facts):** Small painted limestone seated scribe from Abusir, 5th Dynasty (around 2450 to 2325 BCE).
- **Sources:** [Al Majalla, the GEM: ancient answers](https://en.majalla.com/node/328065/culture-social-affairs/grand-egyptian-museum-ancient-answers-contemporary-questions)

##### Stop 23 (trail 3, step 3): Mut

- **id:** `mut`
- **Zone:** Main galleries, New Kingdom
- **Confidence:** check
- **Riddle:** I sit on a big throne beside my husband Amun, one hand on my knee and the other resting on him. We were found smashed at Karnak and pieced back together. Who am I?
- **Hint (costs the 50-point bonus):** Three letters. My name means 'mother'.
- **Answer:** Mut
- **Accepted answers:** mut, goddess mut, amun and mut, موت
- **Next clue after solving:** Head to: Tutankhamun galleries.
- **About the piece (shown after a correct answer and stored as artifact facts):** Monumental dyad of Amun and Mut from Karnak. A dyad of the pair inscribed for Horemheb was rebuilt from 79 fragments; check that this is the same piece before quoting the number.
- **Sources:** [Wikipedia, Grand Egyptian Museum](https://en.wikipedia.org/wiki/Grand_Egyptian_Museum); [Egypt Museum, statues of Amun and Mut](https://egypt-museum.com/statues-of-amun-and-mut/)

##### Stop 24 (trail 3, step 4): Tutankhamun

- **id:** `tut-guardians`
- **Zone:** Tutankhamun galleries
- **Confidence:** high
- **Riddle:** Two of me stood guard face to face at the door of my burial chamber, each as tall as a man, with black skin and gold clothes. The black isn't my real skin, it's the color of the Nile's soil and of being reborn. Howard Carter found us in 1922. Who am I?
- **Hint (costs the 50-point bonus):** The boy king with the golden mask.
- **Answer:** Tutankhamun
- **Accepted answers:** tutankhamun, tutankhamen, tutankhamon, king tut, tut, توت عنخ آمون, توت عنخ امون, توت
- **Next clue after solving:** Head to: Tutankhamun galleries.
- **About the piece (shown after a correct answer and stored as artifact facts):** Two life-size guardian (ka) statues, wood coated in black resin and gilded, about 1.92 m tall. One wears the nemes headcloth and one the khat. They hold a mace and a staff and were found wrapped in linen.
- **Sources:** [Egyptian Museum Cairo, Ka statue of Tutankhamun](https://egyptianmuseumcairo.eg/artefacts/statue-of-the-ka-of-tutankhamun); [Egypt Day Tours, Tutankhamun collection at the GEM](https://egyptdaytours.com/tutankhamun-collection-gem/); [Wikipedia, Grand Egyptian Museum](https://en.wikipedia.org/wiki/Grand_Egyptian_Museum)

##### Stop 25 (trail 3, step 5): Selket

- **id:** `selket`
- **Zone:** Tutankhamun galleries
- **Confidence:** high
- **Riddle:** Four golden goddesses stand around the young king's canopic shrine with their arms spread out to protect his organs. I'm the one with a scorpion on my head. Who am I?
- **Hint (costs the 50-point bonus):** My sisters here are Isis, Nephthys and Neith.
- **Answer:** Selket
- **Accepted answers:** selket, serket, selqet, serqet, سرقت, سلكت
- **Next clue after solving:** Head to: Tutankhamun galleries.
- **About the piece (shown after a correct answer and stored as artifact facts):** Four gilded goddesses (Isis, Nephthys, Neith and Selket) around Tutankhamun's canopic shrine.
- **Sources:** [Egypt Day Tours, Tutankhamun collection at the GEM](https://egyptdaytours.com/tutankhamun-collection-gem/)

##### Stop 26 (trail 3, step 6): Anubis

- **id:** `anubis`
- **Zone:** Tutankhamun galleries
- **Confidence:** check
- **Riddle:** I'm a black jackal lying on top of a gilded chest, ears up, eyes made of calcite and obsidian, claws of silver. I guarded the treasury of a boy king's tomb. Who am I?
- **Hint (costs the 50-point bonus):** God of embalming and of the dead, with a dog's head.
- **Answer:** Anubis
- **Accepted answers:** anubis, inpu, anpu, أنوبيس, انوبيس
- **Next clue after solving:** This is the last stop of the trail. The certificate appears now.
- **About the piece (shown after a correct answer and stored as artifact facts):** The Anubis Shrine from KV62, wood with gold leaf, the jackal about 60 cm high, carried on poles like a sledge. It was in the Tahrir museum (JE 61444) before the Tutankhamun move, so confirm it is on show at the GEM.
- **Sources:** [Wikipedia, Anubis Shrine](https://en.wikipedia.org/wiki/Anubis_Shrine); [Wikipedia, Grand Egyptian Museum](https://en.wikipedia.org/wiki/Grand_Egyptian_Museum)


### 23.4 Matching notes for this content

Several kings share a name (Ramesses II and III, Senusret I and III, Seti I and II, Amenhotep III, Amenemhat III, Thutmose III), so the ordinal must match; the "Close" rule in section 6 helps players who forget the number. Two stops answer with a single short name (Ptah, Mut), so their accepted lists are short on purpose.

---

## 24. Appendix A: GEM Hackathon application answers

Written earlier for the team's GEM Hackathon application. Kept here for reference; MuseQuest grew out of the same motivation.

**What motivates your team to participate in the GEM Hackathon?**
Honestly, the GEM is something we've been proud of long before it opened. Growing up in Egypt, you hear about these artifacts your whole life, but you rarely get to experience them in a way that feels personal. When we saw this hackathon, it felt like a real chance to contribute something to a place that means a lot to us, not just another competition. We also love the pressure of building something real in a short time, learning from each other, and getting feedback from people who actually work in heritage and museums.

**What interests your team about using technology and creativity to enhance the GEM visitor experience?**
We think the best museum experiences are the ones where you leave remembering a story, not just a list of objects. A lot of visitors walk past incredible pieces without knowing why they matter. That's the gap we're excited about: using things like interactive guides, AR, or storytelling to make each piece feel alive, and making the visit work for everyone, whether it's a kid, a tourist who doesn't speak Arabic, or someone who wants to go deep into the history. Tech for us is a tool to help people connect with the history, not a distraction from it.

**Have any team members previously participated in other hackathons?**
Yes, all of us have taken part in hackathons before, including NASA Space Apps Challenge and the GRC Global Robotics Challenge. Those experiences taught us a lot about working under time pressure, dividing roles based on each person's strengths, and turning a rough idea into something we can actually present and demo. We each had our own role, from development and technical work to design and presenting the final idea, and that's pretty much how we still work together as a team today.

**What technical and creative skills does your team bring?** (fill in the brackets)
Our team has a good balance between technical and creative skills. On the technical side, we have experience in [e.g. web and mobile development, Python, React]. Some of us focus more on design, like UI/UX and prototyping, while others are more into [e.g. 3D, AR, or game design]. We also care a lot about storytelling and presentation, which we think matters a lot in a museum project. We're comfortable taking an idea and turning it into a working prototype in a short time.

(Possible addition for the hackathon: a sentence about MuseQuest itself as the team's project.)

---

## 25. Appendix B: other replacements for the QR code we considered

| Option | How it works | Why not chosen |
|---|---|---|
| Answer is in the object (chosen, in the form of typing the statue's name) | The riddle can only be solved by looking at the object or its label | Chosen: no hardware, no permission |
| GPS check-in | Browser Geolocation API; curator sets a point and radius per station | Indoor accuracy of 20 to 30 m cannot tell galleries or floors apart |
| Photo of the object | Visitor photographs the object; server compares with a reference image | Hard to build reliably; lighting and angle errors |
| Rotating code on a screen | A 4-digit code that changes every minute on existing museum screens | Needs screens and museum cooperation |
| Staff confirmation | A volunteer at each station confirms on their phone | Needs people at every station |
| NFC | Tags beside objects | Web NFC works only in Chrome on Android, and still needs tags |
| Bluetooth beacons | Proximity beacons | Not available to normal web pages; needs hardware |
| Wi-Fi network detection | Detect the gallery's network | Browsers cannot read the Wi-Fi network name |

---

## 26. Appendix C: research sources

- [Scientific Reports (2023), the world's first elevated obelisk](https://www.nature.com/articles/s41598-023-29092-z)
- [My Egypt Travel, top artifacts beyond Tutankhamun](https://www.myegypttravel.com/egypt-travel-tips-expert-advice-essential-guides/top-10-must-see-artifacts-at-the-grand-egyptian-museum-beyond-tutankhamun/)
- [The Past, visiting the GEM main galleries](https://the-past.com/review/travel/the-grand-egyptian-museum-visiting-the-main-galleries/)
- [National Geographic, moving the Ramses colossus](https://www.nationalgeographic.com/history/article/colossus-ramses-statue-move-cairo-egypt-museum)
- [Wikipedia, Statue of Ramesses II](https://en.wikipedia.org/wiki/Statue_of_Ramesses_II)
- [Wikipedia, Grand Egyptian Museum](https://en.wikipedia.org/wiki/Grand_Egyptian_Museum)
- [Egyptian Gazette, GEM's epic journey part 3](https://egyptian-gazette.com/egypt/gems-epic-journey-part-3-of-6-majestic-welcome-from-king-ramses-ii/)
- [Egypt Today, two royal statues placed at the GEM](https://www.egypttoday.com/Article/4/91289/Two-royal-statues-placed-in-GEM's-Great-Staircase)
- [Hilti Foundation, Thonis-Heracleion statues at the GEM](https://hiltifoundation.org/stories/goddios-finds-on-display-gem)
- [Egypt Today, GEM receives 10 statues of Senusret I](https://www.egypttoday.com/Article/4/87891/Grand-Egyptian-Museum-receives-346-artefacts-including-10-statues-of)
- [Hannah Pethen, Grand Staircase review (2024)](https://hannahpethen.com/2024/03/28/grand-egyptian-museum-grand-staircase-review/)
- [National Geographic, 5 highlights of the GEM](https://www.nationalgeographic.com/travel/article/highlights-of-egypts-new-grand-egyptian-museum)
- [Cairo 360, the GEM staircase](https://www.cairo360.com/article/arts-culture/aligning-with-royal-demands-a-voyage-through-the-grand-egyptian-museums-staircase/)
- [Al Majalla, the GEM: ancient answers](https://en.majalla.com/node/328065/culture-social-affairs/grand-egyptian-museum-ancient-answers-contemporary-questions)
- [Egypt Museum, statues of Amun and Mut](https://egypt-museum.com/statues-of-amun-and-mut/)
- [Egyptian Museum Cairo, Ka statue of Tutankhamun](https://egyptianmuseumcairo.eg/artefacts/statue-of-the-ka-of-tutankhamun)
- [Egypt Day Tours, Tutankhamun collection at the GEM](https://egyptdaytours.com/tutankhamun-collection-gem/)
- [Wikipedia, Anubis Shrine](https://en.wikipedia.org/wiki/Anubis_Shrine)
- [Egypt Day Tours, GEM floor-by-floor guide](https://egyptdaytours.com/gem-floor-by-floor-guide/)
- [The Collector, King Tut galleries at the GEM](https://www.thecollector.com/king-tut-galleries-grand-egyptian-museum/)
- [The National, review of the Tutankhamun galleries](https://www.thenationalnews.com/arts-culture/2025/11/07/review-king-tut-tutankhamun-gallery-gem-egypt)
- [The New Arab, Tutankhamun shrine moved to the GEM](https://www.newarab.com/news/king-tuts-shrine-moved-grand-egyptian-museum)
- [Humanizer skill (writing style used for all English text)](https://github.com/blader/humanizer)
