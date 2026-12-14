# MuseQuest: Software Requirements Specification

Milestone 1 deliverable. Version 1.0.

Every requirement below traces to a section of `MuseQuest Master Document.md` (written "MD" plus the section number, for example MD 5). Where this document and the course PDF disagree, the PDF wins and both documents are corrected (MD "How to use this document").

## 1. Introduction

### 1.1 Purpose

This document states what MuseQuest must do and the conditions it must do it under. It is written for the four team members who build the system, for the instructor who grades Milestone 1, and as the checklist used before each later milestone. The companion Milestone 1 documents are `docs/ERD.md` (data model), `docs/openapi.yaml` (REST contract) and `docs/wireframes.md` (low-fidelity layouts of all 18 pages).

### 1.2 Scope

MuseQuest is a web platform that turns a museum visit into a trail of riddles. Each riddle describes one artifact in a named zone of the museum. The visitor walks to the zone, finds the statue the riddle describes and types its name. A correct answer unlocks the next step. Steps open only in order, so the visitor walks the galleries in sequence. Visitors earn points, badges, certificates and a place on live leaderboards (MD 1, MD 4).

Museum staff (curators) write the trails from their own artifacts, upload photos, manage the names that count as correct answers, and read engagement data: which riddles are opened most, where visitors get stuck, how many finish. They receive an engagement report every morning and can request one for any date range (MD 1).

One platform hosts many museums. A super admin creates museums and staff accounts and watches platform totals and background jobs. The launch content is the Grand Egyptian Museum (GEM) in Giza: 26 artifacts on 3 trails (MD 23).

The system has 18 pages (MD 7). Every artifact also has a printable QR code. The curator prints it from the Artifacts page and places it beside the object. A visitor who scans it with the phone camera lands on the Scan page, which opens that object's riddle in their trail. The QR code is a shortcut to the right riddle, not the answer: the visitor still types the statue's name to solve the step, and steps still open in order. An earlier plan dropped QR codes in favour of typed names only (MD 2); they were later added back as a second way to open a riddle, next to the button on the Trail page.

### 1.3 Definitions and glossary

| Term | Meaning |
|---|---|
| Museum | A tenant of the platform. It has its own curators, artifacts, trails and reports. Table `museums`. |
| Artifact | A statue or monument in a museum, placed in a zone. Table `artifacts`. |
| Zone | A free-text place inside the museum, for example "Grand Staircase, royal image section". Shown to the visitor so they know where to walk. |
| Trail / quest | An ordered list of steps. The interface says "trail"; the code and API say `quest`. Table `quests`. |
| Step | One artifact inside one trail, with its riddle, hint and the clue to the next zone. Table `quest_steps`. |
| Riddle | Text of 20 to 600 characters that describes one artifact. The answer is always the artifact's name. |
| Hint | Text of 5 to 200 characters. Revealing it removes the step's 50-point bonus. |
| Accepted answer | A name (English or Arabic) that counts as correct for an artifact. Table `artifact_answers`. Never sent to visitors. |
| Close answer | The right name with the wrong or missing ordinal, for example "Ramesses II" on the Ramesses III step. Not counted as wrong. |
| Progress | One visitor's run of one trail. Table `quest_progress`. |
| Badge | One per trail, awarded once when a visitor completes it. |
| Certificate | Issued once per visitor per completed trail, with a unique code such as `MQ-7F3K-9Q2D`. |
| Visitor | Role `VISITOR`. Anyone who signs up. The PDF's "Standard User". |
| Curator | Role `CURATOR`. Museum staff, scoped to the museums they are assigned to. The PDF's "Staff / Moderator". |
| Super admin | Role `SUPER_ADMIN`. The platform owner. The PDF's "Admin". |
| Activity event | One row in the append-only analytics log `activity_events` (riddle opened, hint used, wrong answer, close answer, step solved, quest completed). |
| Report | An engagement summary for one museum and one date range, built by a background job. Type `DAILY` or `CUSTOM`. |

Abbreviations: API (application programming interface), CSV (comma-separated values), JWT (JSON Web Token), RBAC (role-based access control), SPA (single-page application), WCAG (Web Content Accessibility Guidelines).

### 1.4 References

- Course PDF: "Full-Stack Web Programming Capstone Project: Technical Specification, Six-Month Milestone Schedule, and Assessment Rubric" (summarised in MD 17).
- `MuseQuest Master Document.md`, sections 1 to 23.
- `gem-riddles.json`, seed content for the GEM.
- `docs/openapi.yaml`, the REST contract (OpenAPI 3.1).

### 1.5 Conventions

Functional requirements are numbered FR-1 upward and grouped by page, then by backend workflow. Non-functional requirements are numbered NFR-1 upward. Each requirement is written so a tester can check it against the running system. The "Source" column names the master document section that the requirement comes from.

## 2. Overall description

### 2.1 Product perspective

MuseQuest is a new, self-contained system with three deployed parts (MD 9):

- a React single-page application on Vercel, served over HTTPS;
- an Express API on Render, which also runs the Socket.IO server and the pg-boss job worker in the same process;
- a PostgreSQL 16 database on Supabase, which holds the 17 application tables and pg-boss's own `pgboss` schema.

Images are stored on Cloudinary. GitHub Actions runs lint, type checks, tests and builds on every pull request and deploys on push to `main` (MD 16.2).

### 2.2 User roles and permissions

Sign-up always creates a visitor. Curators and super admins are created only by a super admin (MD 3).

| Capability | Signed out | Visitor | Curator | Super admin |
|---|---|---|---|---|
| View Home, Museums, Museum page, Not found | Yes | Yes | Yes | Yes |
| See live leaderboards | Yes | Yes | Yes | Yes |
| Create an account | Yes | No (redirected) | No (redirected) | No (redirected) |
| Start a trail, open riddles in order, use hints, answer | No | Yes | No | No |
| Scan an artifact QR code to open its riddle | Signs in first, then comes back | Yes | No | No |
| See own points, rank, badges, certificates | No | Yes | No | No |
| Appear on leaderboards | No | Yes | No | No |
| Manage artifacts, photos, accepted answers, print QR codes | No | No | Assigned museums only | All museums |
| Build, publish and unpublish trails | No | No | Assigned museums only | All museums |
| See Overview dashboard, Visitor activity, Reports | No | No | Assigned museums only | All museums |
| Request a custom report | No | No | Assigned museums only | All museums |
| See platform totals and background jobs, retry failed jobs | No | No | No | Yes |
| Search users, change roles, deactivate, create staff | No | No | No | Yes (not on own account) |
| Create and edit museums, assign curators | No | No | No | Yes |

A curator who calls a route for a museum they are not assigned to gets 403 or 404 from the backend. A visitor who calls any staff or admin route gets 403 (MD 3, MD 13.2).

### 2.3 Operating environment

- Clients: current desktop and mobile browsers, tested at widths of 1440, 768 and 375 pixels (MD 14).
- Server: Node.js 20 with Express and TypeScript on Render (MD 8).
- Database: PostgreSQL 16 on Supabase, reached through Prisma over TLS (MD 8, MD 9).
- Times are stored in UTC and shown in Africa/Cairo time (MD 11.1).

### 2.4 Constraints

- The stack is fixed to tools named in the course PDF: React, Node.js/Express, PostgreSQL, Jest and Playwright, Vercel, Render, Supabase, Cloudinary, GitHub Actions (MD 8).
- Every API route sits under `/api/v1`, except the health check at exactly `/api/health` (MD 11.1).
- Database access goes through Prisma only. Aggregate SQL uses `Prisma.sql` tagged templates, never string concatenation (MD 13.3).
- No starter templates, cloned repositories or pre-built admin dashboards. Libraries come from npm (MD 17, section 5).
- Every team member must be able to explain any line in the oral defense, so features outside MD 7 are not built (MD 18).
- Secrets live only in environment variables. `.env.example` lists every variable with placeholder values (MD 13.5).
- The interface is in English. Arabic is accepted only as answer text (MD 18).

### 2.5 Assumptions and dependencies

- Presence at the object is not strictly enforced. The QR code beside each artifact opens its riddle, but the riddle can also be opened from the Trail page and a printed code can be photographed, so nothing proves the visitor is standing there. A visitor who already knows the answers can solve a trail from home. This is an accepted trade-off and is stated in the final report (MD 2, MD 19).
- The museum allows the printed QR labels to be placed beside the objects. Without them, the trail still works from the Trail page.
- The GEM content marked "check" in MD 23 is accurate enough for launch, and one museum visit will confirm or replace those stops before the defense (MD 21).
- Visitors have a phone with a browser and a data connection inside the museum.
- Supabase, Render, Vercel and Cloudinary stay available on the plans the team uses. On Render's free plan the service sleeps after inactivity (see NFR-21).
- Seed accounts for the three roles are configured through environment variables and documented in the README (MD 10.7).

## 3. Functional requirements

### 3.1 Common to every page

| ID | Requirement | Source |
|---|---|---|
| FR-1 | Every page renders inside a shared layout: a white site header with the MuseQuest logo, the main navigation, an account menu (or a Sign in link when signed out), a skip-to-content link as the first focusable element, and a footer. | MD 7 |
| FR-2 | The main navigation shows Museums, How it works and Leaderboard to everyone, plus My quests for a visitor, Dashboard for a curator, and Museum tools and Platform for a super admin. | MD 3, MD 7 |
| FR-3 | The header shows an orange outlined "Start a trail" button to signed-out users and visitors. Below 1060 px (so at both 768 and 375) the navigation collapses into a menu button that opens a full-width sheet and closes with Escape. | MD 7, MD 14 |
| FR-4 | Every page that fetches data shows a loading skeleton while waiting, an error state with a Retry button when the request fails, and an empty state with a short explanation when a list has no rows. | MD 7 |
| FR-5 | When the first API response is slow because the server is waking, the client retries automatically and shows "Waking up the server..." instead of an error. | MD 16.3 |
| FR-6 | The `PublicOnly` guard redirects a signed-in user away from Sign in and Create account to their home: My quests for a visitor, Overview for a curator, Platform for a super admin. | MD 7 |
| FR-7 | The `RequireAuth` guard redirects a signed-out user who opens any visitor, curator or admin page to Sign in, with `?next=` set to the requested URL. | MD 7 |
| FR-8 | The `RequireRole` guard sends a user with the wrong role to their own home and shows the toast "You don't have access to that page". Visitor pages accept `VISITOR`; curator pages accept `CURATOR` and `SUPER_ADMIN`; admin pages accept `SUPER_ADMIN`. | MD 7 |
| FR-9 | On page load the client calls `POST /auth/refresh` to restore the session from the refresh cookie. The access token is held in memory only, never in localStorage. | MD 13.1 |

### 3.2 Public pages

#### Page 1: Home `/`

| ID | Requirement | Source |
|---|---|---|
| FR-10 | The page opens with a full-bleed museum photo hero carrying the headline "Read the riddle. Find the statue. Discover the museum.", a one-line explanation, a "Start at the GEM" button and a "How it works" link to the next section. | MD 1, MD 7 |
| FR-11 | A riddle card on the right of the hero shows a sample GEM riddle with "Who is it?" and the zone. After a pause, or when "Show the answer" is pressed, the riddle cover lifts to reveal the statue's photo, name and zone, then the card moves to the next sample. Previous, Pause/Play and Next buttons control it, and hovering the card pauses it. The answer line is announced through a polite live region. | MD 7, MD 14 |
| FR-12 | A scroll-driven 3D scene titled "How a visit works", built with react-three-fiber, walks through four captions in order: Choose a museum; Read the riddle; Find the statue, type its name; Collect the badge. | MD 7 |
| FR-13 | A "Skip intro" link at the bottom of the hero and again at the top of the 3D scene jumps to the Top explorers section. It is reachable by keyboard before any part of the scene. The text of all four scenes is available to screen readers whatever the scroll position. | MD 7, MD 14 |
| FR-14 | With `prefers-reduced-motion`, or when WebGL is unavailable, a static illustrated version of the same four scenes is shown instead of the 3D scene. | MD 7, MD 14 |
| FR-15 | A dark "Top explorers" section shows the global leaderboard (top 10: rank, display name, points) from `GET /leaderboard?scope=global&limit=10`, and updates without reload when `leaderboard:update` arrives in room `leaderboard:global`. | MD 7, MD 12.1 |
| FR-16 | A museums section shows tiles for the first 6 active museums from `GET /museums?pageSize=6`, each linking to its Museum page, with a link to the full Museums directory. | MD 7 |
| FR-17 | An orange closing band invites the visitor to start a trail, followed by a cream footer with the tagline, museum opening hours and links grouped for visitors, museums and staff. | MD 7 |

#### Page 2: Sign in `/signin`

| ID | Requirement | Source |
|---|---|---|
| FR-18 | One form signs in visitors, curators and super admins with email and password. | MD 7 |
| FR-19 | Fields validate on change: email must be a valid address and password is required. Errors are linked to the field and announced. | MD 7, MD 14 |
| FR-20 | On success the user is sent to the `next` URL if present, otherwise to their role's home. | MD 7 |
| FR-21 | Wrong credentials show one message, "Email or password is incorrect", whether or not the email exists. A deactivated account shows "This account is deactivated". A 429 response shows "Too many attempts, try again in a few minutes". | MD 7, MD 13.3 |

#### Page 3: Create account `/signup`

| ID | Requirement | Source |
|---|---|---|
| FR-22 | The form has display name, email, password and confirm password. It always creates a `VISITOR`. | MD 3, MD 7 |
| FR-23 | Fields validate on change: display name 2 to 40 characters; valid email; password at least 10 characters with at least one letter and one number; confirm password matches. Submit is enabled only when every field is valid. The same Zod schema validates the request on the server. | MD 7, MD 8 |
| FR-24 | If the email is already registered the server returns 409 and the form shows "An account with this email already exists". | MD 7 |
| FR-25 | On success the visitor is signed in and taken to My quests or the `next` URL. | MD 7, MD 11.3 |

#### Page 4: Museums `/museums`

| ID | Requirement | Source |
|---|---|---|
| FR-26 | The page lists every active museum as a tile with name, city and cover photo. | MD 7 |
| FR-27 | A search box filters by name, a select filters by city (values from `GET /museums/cities`), and a sort control orders by name or newest. Filters combine. | MD 7 |
| FR-28 | Results are paginated on the server, 12 per page, with page numbers and previous/next. Previous is disabled on page 1. | MD 7 |
| FR-29 | Search, city, sort and page are kept in the URL query string, so the back button and shared links restore the same view. | MD 7 |
| FR-30 | When nothing matches, an empty state says so and offers to clear the filters. | MD 7 |

#### Page 5: Museum page `/museums/:slug`

| ID | Requirement | Source |
|---|---|---|
| FR-31 | The page shows the museum's cover photo, name, city and description. An unknown or inactive slug shows the not-found state. | MD 7, MD 11.4 |
| FR-32 | The page lists the museum's published trails with title, description, number of steps and badge. Draft trails are never listed. | MD 7 |
| FR-33 | Each trail shows "Start trail" to a visitor who has not started it, "Continue" to a visitor with progress, and "Sign in to start" to a signed-out user. Staff accounts see the trails without a start button. | MD 7 |
| FR-34 | Pressing Start trail calls `POST /quests/:questId/start` and opens the Trail page. | MD 4, MD 5 |
| FR-35 | A "Top explorers here" panel shows the museum leaderboard (top 10) and updates live from room `leaderboard:museum:<id>`. | MD 7, MD 12.1 |

### 3.3 Visitor pages

#### Page 6: My quests `/me`

| ID | Requirement | Source |
|---|---|---|
| FR-36 | A dark "visitor pass" at the top shows the visitor's display name, total points, global rank and number of badges. | MD 5, MD 7 |
| FR-37 | An "In progress" list shows each started trail with museum, a progress bar ("n of m steps solved") and a Continue button that opens the Trail page. | MD 7 |
| FR-38 | A "Completed" list shows finished trails with completion date and a link to the certificate. | MD 7 |
| FR-39 | A sidebar shows the badges earned and the certificates issued. Each certificate opens on the Riddle page of the trail's last step, where it can be printed. | MD 7 |
| FR-40 | With no trails started, the page shows "No trail on the go" and a link to Museums. | MD 7 |
| FR-41 | All data comes from `GET /me/progress`, which returns only the signed-in visitor's own data. | MD 7, MD 13.2 |

#### Page 7: Trail `/me/quests/:questId`

| ID | Requirement | Source |
|---|---|---|
| FR-42 | Steps are drawn in order along a vertical orange trail line, one node per step. | MD 7 |
| FR-43 | A solved step shows a check icon, the word "Solved", the artifact name and the points earned. State is never shown by color alone. | MD 7, MD 14 |
| FR-44 | The one open step shows its zone ("Head to: ...") and a button to open the riddle. | MD 4, MD 7 |
| FR-45 | Locked steps show only their position and "Locked until the step before it is solved". The API does not send their titles, zones or riddles. | MD 7, MD 11.5 |
| FR-46 | A progress bar and the points earned so far sit above the steps. | MD 7 |
| FR-47 | If the visitor has not started the trail, the page says so and offers Start trail. If the trail has been unpublished, the page says "This trail is paused" and that progress is kept. | MD 5, MD 11.5 |

#### Page 8: Riddle `/me/quests/:questId/steps/:stepId`

| ID | Requirement | Source |
|---|---|---|
| FR-48 | The page shows a zone chip, the step number, and the riddle text in large type. Opening it logs `RIDDLE_OPENED` (at most once per visitor per step per day). | MD 7, MD 11.5 |
| FR-49 | An answer box with a Check button accepts 1 to 80 characters, validated on change. | MD 7 |
| FR-50 | A "Show hint (costs the 50-point bonus)" link asks for confirmation ("Use the hint? This step will be worth 100 points instead of 150.") before calling `POST .../hint`. After use, the hint stays visible on later visits. | MD 5, MD 7 |
| FR-51 | The result area is an `aria-live="polite"` region. Correct shows the points earned, a short fact about the artifact, the clue to the next zone and a button to the next step. Close shows "Close, which one?". Wrong shows that the answer is not right and lets the visitor try again. | MD 6, MD 7 |
| FR-52 | When the last step is solved, the page shows the certificate: visitor name, trail, museum, date, certificate code and badge, with a Print button that uses a print stylesheet. | MD 5, MD 7 |
| FR-53 | Opening a locked step shows "This riddle is still locked" with a link back to the Trail page, and no riddle text. | MD 5, MD 11.5 |

#### Page 18: Scan `/scan/:artifactId`

The page a printed artifact QR code opens. Visitors only; a signed-out visitor signs in or creates an account and comes straight back.

| ID | Requirement | Source |
|---|---|---|
| FR-144 | The page calls `GET /me/scan/:artifactId`, which finds the step that object is in the visitor's published trails. If that step is open or already solved, the page goes straight to its Riddle page. | QR addition |
| FR-145 | Scanning any object of a trail the visitor has not started starts that trail. If the object is the first step, its riddle opens. If it is a later step, the page says "Trail started" and names the zone of the first stop, because steps still open in order. | QR addition |
| FR-146 | Scanning a later object of a trail in progress shows "Not this one yet" with the zone of the next unsolved step and a link to the Trail page. No riddle text is sent for a locked step. | QR addition, MD 11.5 |
| FR-147 | When the object is on several trails, the server prefers the trail where it is the open step, then a trail not started where it is the first step, then a solved step, then a locked one. | QR addition |
| FR-148 | An object on no published trail, or an unknown code, returns 404 `ARTIFACT_NOT_ON_TRAIL` and the page says "This code isn't on a trail" with a link back to My quests. | QR addition |
| FR-149 | Points, hints and logging are unchanged: the scan only opens the riddle, and the step is solved by typing the answer on the Riddle page. | QR addition |

### 3.4 Curator pages

All curator pages sit under `/staff/:museumId/...` inside a dark band that holds a museum selector and five tabs: Overview, Visitor activity, Artifacts, Trails, Reports. Changing the museum keeps the current tab (MD 7).

| ID | Requirement | Source |
|---|---|---|
| FR-54 | `/staff` redirects to the first museum the curator runs. A curator with no museum sees "No museum assigned yet". A museum id the curator does not run shows "You don't run this museum". | MD 3, MD 7 |
| FR-55 | The museum selector lists the museums from `GET /staff/museums`: the curator's assigned museums, or every museum for a super admin. | MD 7, MD 11.6 |

#### Page 9: Overview `/staff/:museumId`

| ID | Requirement | Source |
|---|---|---|
| FR-56 | Filters: date range (last 7, 30 or 90 days, or custom dates) and trail. | MD 7 |
| FR-57 | Stat cards: riddle opens, correct answers, active visitors, trails completed, average completion rate, all for the filtered range. | MD 7 |
| FR-58 | Charts (Recharts): a line chart of riddle opens and solved steps per day; a bar chart of the 10 most opened artifacts; a "where visitors get stuck" chart per step showing wrong answers, hint usage rate and drop-off (visitors who opened the step and never solved it); a completion funnel of started, halfway and completed. | MD 7, MD 11.8 |
| FR-59 | Each chart has a title, axis labels and a "view as table" toggle that shows the same numbers. | MD 14 |
| FR-60 | A live activity feed lists the latest 20 events (riddle opened, hint used, wrong answer, step solved, trail completed) with visitor name, artifact and time. New events arrive from room `museum:<id>:staff` and appear without refresh. | MD 7, MD 12.1 |

#### Page 10: Visitor activity `/staff/:museumId/activity`

| ID | Requirement | Source |
|---|---|---|
| FR-61 | A table shows every visitor's progress in this museum: display name, trail, status (in progress or completed), steps solved, points, hints used, started, last activity. | MD 7 |
| FR-62 | Filters: trail, status, date range of last activity, search by visitor name. Every column can be sorted. | MD 7 |
| FR-63 | The table is paginated on the server, 20 rows per page. | MD 7 |

#### Page 11: Artifacts `/staff/:museumId/artifacts`

| ID | Requirement | Source |
|---|---|---|
| FR-64 | A paginated list of the museum's artifacts with search by name and a zone filter. | MD 7 |
| FR-65 | A create and edit form with name, zone, short description, facts, period/dynasty, material and an optional sources note. A name already used in the same museum returns 409. | MD 7, MD 11.6 |
| FR-66 | Photos: upload one or more JPEG, PNG or WebP images up to 5 MB each, with required alt text. One photo can be set as the cover. Photos can be deleted, which also deletes them from Cloudinary. | MD 7, MD 12.3 |
| FR-67 | Accepted answers: a list of names in English and Arabic (1 to 20 items) that can be added to and removed. Two entries that normalize to the same value are rejected with 409. Arabic entries display right to left. | MD 6, MD 7, MD 11.6 |
| FR-68 | A "test an answer" box sends text to `POST /staff/artifacts/:id/answers/test` and shows Correct, Close or Wrong, using the same matcher as gameplay. | MD 7 |
| FR-69 | Deleting an artifact that is used in any trail step is blocked with 409 `ARTIFACT_IN_USE` and the message "It is used in a trail. Remove it from every trail first." | MD 7, MD 11.6 |
| FR-150 | A "QR code" tab in the edit dialog draws the artifact's QR code (it opens `/scan/<artifactId>` on the site) with the artifact's name under it, sharp enough to print at about 8 cm. Download PNG and Print buttons are provided. If the artifact is not on any trail yet, a notice says scanning it will report that. | QR addition |

#### Page 12: Trails `/staff/:museumId/quests`

| ID | Requirement | Source |
|---|---|---|
| FR-70 | A list of the museum's trails with status (draft or published), number of steps and number of visitors who started it. | MD 7 |
| FR-71 | A builder edits title, description, badge name and badge image (uploaded to Cloudinary). | MD 7 |
| FR-72 | A step is added by choosing an artifact and writing its riddle (20 to 600 characters), hint (5 to 200 characters) and next-location clue (optional; defaults to the next step's zone). Each artifact appears at most once per trail. | MD 7, MD 10.3 |
| FR-73 | Steps can be reordered by drag and drop and by Move up / Move down buttons, and removed. | MD 7, MD 14 |
| FR-74 | Publish requires at least 3 steps, a riddle and hint on every step, and at least one accepted answer on every artifact used. Otherwise the API returns 400 `PUBLISH_REQUIREMENTS` and the page lists what is missing. | MD 7, MD 11.7 |
| FR-75 | Unpublish is allowed at any time. | MD 7 |
| FR-76 | While any visitor has a published trail in progress, its steps cannot be reordered or removed (409 `QUEST_IN_PROGRESS`), but riddle and hint text can still be edited. The page explains this when it happens. | MD 5, MD 11.7 |
| FR-77 | A draft that no visitor has started can be deleted. Any other delete returns 409. | MD 11.7 |

#### Page 13: Reports `/staff/:museumId/reports`

| ID | Requirement | Source |
|---|---|---|
| FR-78 | A form requests a report for a date range. Validation on change: both dates required, "from" not after "to", range at most 366 days. | MD 7 |
| FR-79 | Submitting returns 202 at once with the report in status `QUEUED`. When the job finishes, a "Report ready" (or "A report failed") notification arrives over WebSocket and the list updates. | MD 7, MD 12.2 |
| FR-80 | A paginated list shows daily and custom reports with range, type, status and created time, with a filter by type. | MD 7 |
| FR-81 | A ready report opens in a readable view with the dashboard metrics for its range plus top artifacts, hardest steps and completion rate, and can be downloaded as CSV. Downloading a report that is not ready returns 409. | MD 7, MD 11.8 |

### 3.5 Super admin pages

All admin pages sit inside a dark band titled "MuseQuest platform" with three tabs: Platform, Users, Museums (MD 7).

#### Page 14: Platform `/admin`

| ID | Requirement | Source |
|---|---|---|
| FR-82 | Totals across all museums: museums, visitors, curators, trails published, steps solved, trails completed. | MD 7 |
| FR-83 | Charts of new sign-ups per day for the last 30 days and steps solved per day across the platform. | MD 7 |
| FR-84 | A background jobs panel shows counts per queue and state (created, active, completed, failed) for `daily-report` and `report-generate`, and the last 10 jobs with status and duration. | MD 7, MD 12.2 |
| FR-85 | A failed job has a Retry button that calls `POST /admin/jobs/:jobId/retry`. Job state changes arrive live from room `admin`. | MD 7, MD 12.1 |

#### Page 15: Users `/admin/users`

| ID | Requirement | Source |
|---|---|---|
| FR-86 | Search by name or email, filter by role and by status, server-side pagination at 20 per page. | MD 7 |
| FR-87 | Changing a user's role asks for confirmation. The change revokes that user's refresh tokens, so the new role applies at their next sign-in. | MD 7, MD 11.9 |
| FR-88 | Deactivate and reactivate ask for confirmation. Deactivation revokes the user's refresh tokens and blocks sign-in and refresh. | MD 3, MD 11.9 |
| FR-89 | A super admin can create a staff account (curator or super admin) with name, email and temporary password, and optionally assign museums. | MD 7 |
| FR-90 | A super admin cannot change their own role or deactivate themselves (409). | MD 7 |

#### Page 16: Museums management `/admin/museums`

| ID | Requirement | Source |
|---|---|---|
| FR-91 | A list of all museums, including inactive ones, with search and city filter and server-side pagination. | MD 7 |
| FR-92 | Add and edit museums: name, slug (generated from the name, editable, unique; a taken slug returns 409), city, description, cover photo uploaded to Cloudinary, and an active flag. Inactive museums are hidden from visitors. | MD 7, MD 11.9 |
| FR-93 | A multi-select chooses which curators run the museum. Only users with role `CURATOR` can be chosen. | MD 7, MD 11.9 |

### 3.6 Other

#### Page 17: Not found `*`

| ID | Requirement | Source |
|---|---|---|
| FR-94 | Any URL that matches no route shows the heading "This room isn't on any trail." (browser title "Page not found") with links to Home and Museums. Deep links to real client routes load the app, not a host 404. | MD 7, MD 16.1 |

### 3.7 Backend workflows

#### Authentication

| ID | Requirement | Source |
|---|---|---|
| FR-95 | `POST /auth/register` creates a `VISITOR`, hashes the password with bcrypt at cost 12, returns the user and an access token, and sets the refresh cookie. | MD 11.3, MD 13.1 |
| FR-96 | `POST /auth/login` returns 401 with a generic message for a wrong email or password and 403 for a deactivated account. | MD 11.3 |
| FR-97 | The access token is a JWT signed with HS256, valid for 15 minutes, with payload `{ sub, role }`. | MD 13.1 |
| FR-98 | The refresh token is a random 256-bit value stored only as a SHA-256 hash, sent as cookie `mq_refresh` (HttpOnly, Secure, SameSite=None, Path=/api/v1/auth), valid for 7 days. | MD 13.1 |
| FR-99 | Every refresh revokes the used token and issues a new one in the same family. Reuse of a revoked token revokes the whole family and returns 401. | MD 13.1 |
| FR-100 | `POST /auth/logout` revokes the token and clears the cookie (204). Refresh and logout reject requests whose `Origin` is not in the CORS allowlist. | MD 11.3, MD 13.1 |
| FR-101 | `GET /auth/me` returns id, display name, email, role and, for curators, their museums. | MD 11.3 |

#### Authorization

| ID | Requirement | Source |
|---|---|---|
| FR-102 | `authenticate` verifies the JWT, loads the user and rejects inactive users on every protected route. | MD 13.2 |
| FR-103 | `requireRole` runs on every protected router. Role checks never rely on the frontend alone. | MD 3, MD 13.2 |
| FR-104 | `requireMuseumAccess` runs on every staff route and resolves the museum from `:museumId`, `:artifactId`, `:questId` or `:reportId`, then checks `museum_curators` (super admins pass). | MD 3, MD 13.2 |
| FR-105 | Visitor queries always filter by the signed-in user's id, never by a user id sent by the client. | MD 13.2 |

#### Gameplay rules

| ID | Requirement | Source |
|---|---|---|
| FR-106 | A visitor must start a trail before opening its steps. Starting a published trail creates progress (201); starting it again returns the existing progress (200). An unpublished trail returns 404. | MD 5, MD 11.5 |
| FR-107 | A step can be opened, hinted or answered only when every earlier step in the trail is solved by this visitor. Otherwise the API returns 403 `STEP_LOCKED` and no riddle text. | MD 5 |
| FR-108 | A correct answer awards 100 points, plus 50 if the hint was not revealed for that step. Wrong and close answers cost nothing. | MD 5 |
| FR-109 | Revealing a hint is recorded once per step per progress. Revealing it again returns the same hint without another charge. Hinting a solved step returns 409. | MD 5, MD 11.5 |
| FR-110 | Answering a solved step returns 409 `STEP_ALREADY_SOLVED` and awards nothing. | MD 5 |
| FR-111 | Solving the last step sets progress to `COMPLETED`, awards the trail's badge once, and issues one certificate with a unique code such as `MQ-7F3K-9Q2D`. | MD 5 |
| FR-112 | The step completion, points update, badge award, certificate and events of one correct answer are written in a single database transaction. | MD 10.4, MD 11.5 |
| FR-113 | After the transaction the server emits `leaderboard:update` to the museum and global leaderboard rooms, `activity:new` to the museum staff room, and `notification` to the visitor's own room. | MD 11.5 |
| FR-114 | A visitor's total points are the sum of `points_awarded` across their step completions. The museum leaderboard counts only that museum's trails. Ties go to whoever reached the score first. Rank on My quests is the position on the global leaderboard. Super admins do not appear on leaderboards. | MD 3, MD 5 |
| FR-115 | When a trail is unpublished, visitors who started it keep progress and points but cannot open new steps (403 `QUEST_UNPUBLISHED`). New visitors cannot see or start it. | MD 5, MD 11.5 |
| FR-116 | The answer endpoint is limited to 20 requests per minute per user (429). | MD 11.5, MD 13.4 |
| FR-117 | Visitors can fetch only their own certificates through `GET /me/certificates/:code`; any other code returns 404. | MD 11.5 |

#### Answer matching

| ID | Requirement | Source |
|---|---|---|
| FR-118 | Matching runs on the server only. Accepted answers never appear in any response sent to a visitor. | MD 6, MD 13.3 |
| FR-119 | Normalization, applied to stored answers when saved and to visitor input: trim, collapse spaces, lowercase; remove punctuation and the words "the, king, queen, god, goddess, statue, of, pharaoh" and their Arabic equivalents listed in MD 6; remove Arabic diacritics and tatweel; treat أ إ آ ا as ا, ى as ي, ة as ه. | MD 6 |
| FR-120 | Ordinals i/1/first/الأول through iv/4/fourth/الرابع are treated as the same token, and ramses/ramesses/rameses as one spelling family. | MD 6 |
| FR-121 | The result is `CORRECT` if the normalized input equals a normalized accepted answer; `CLOSE` if it matches only after removing the ordinal from both and the ordinals differ or one is missing; `WRONG` otherwise. | MD 6 |
| FR-122 | A wrong answer logs `ANSWER_WRONG`. A close answer logs `ANSWER_CLOSE` and is not counted as wrong. | MD 4, MD 6 |
| FR-123 | The normalized form is stored in `artifact_answers.normalized`, unique per artifact. | MD 6, MD 10.3 |

#### Real-time updates (advanced workflow 1)

| ID | Requirement | Source |
|---|---|---|
| FR-124 | The client sends the access token in `auth.token` during the Socket.IO handshake. Anonymous connections may join only the public leaderboard rooms. | MD 11.10 |
| FR-125 | The server checks every room join with the same rules as the REST middleware: `museum:<id>:staff` for curators of that museum and super admins, `user:<id>` for that user, `admin` for super admins. | MD 11.10 |
| FR-126 | Events: `leaderboard:update` (top 10), `activity:new` (type, visitor name, artifact, time), `report:ready` and `report:failed` (report id, range), `notification` (`BADGE_EARNED` or `QUEST_COMPLETED`), `job:update` (job id, queue, state). | MD 11.10 |
| FR-127 | The client reconnects with backoff, refreshes the access token and rejoins rooms after expiry, and ignores duplicate events by id. When the socket is down, pages still work through REST and refetch on focus. | MD 12.1 |

#### Background jobs and reports (advanced workflow 2)

| ID | Requirement | Source |
|---|---|---|
| FR-128 | Queue `daily-report` runs on cron `0 7 * * *` in time zone Africa/Cairo. For every active museum it builds the previous day's report, stores it as type `DAILY`, and emits `report:ready` to that museum's staff room. | MD 12.2 |
| FR-129 | `POST /staff/museums/:museumId/reports` with `{ from, to }` returns 202 with the report id and status `QUEUED`, and enqueues `report-generate`. | MD 11.8, MD 12.2 |
| FR-130 | The worker sets status `RUNNING`, runs the aggregate queries, stores the result, then sets `READY`, or `FAILED` with the error message, and emits the matching event. | MD 12.2 |
| FR-131 | Jobs retry 3 times with exponential backoff. Failed jobs stay visible and retryable on the Platform page. | MD 12.2 |
| FR-132 | The CSV download is produced from the stored result on request (`text/csv` attachment). | MD 12.2 |

#### Cloud file uploads (advanced workflow 3)

| ID | Requirement | Source |
|---|---|---|
| FR-133 | Artifact photos (curator), badge images (curator) and museum covers (super admin) upload through the backend, never directly from the browser. The Cloudinary secret stays on the server. | MD 12.3 |
| FR-134 | The backend accepts files up to 5 MB (413 above) and checks the type by file signature, accepting only JPEG, PNG and WebP (415 otherwise). | MD 11.6, MD 12.3 |
| FR-135 | Artifact photos are stored in folder `musequest/<museumId>/artifacts`. The `url` and `public_id` are saved; the Cloudinary asset is deleted when the photo, artifact, badge image or cover is deleted or replaced. | MD 11.6, MD 12.3 |
| FR-136 | Images are delivered with Cloudinary transformations `f_auto,q_auto,w_<size>`. | MD 12.3 |
| FR-137 | Upload endpoints are limited to 30 requests per hour per user. | MD 13.4 |

#### Analytics, health, API conventions and seed data

| ID | Requirement | Source |
|---|---|---|
| FR-138 | Overview metrics are computed with grouped aggregate queries over `activity_events`, `quest_steps` and `artifacts` (`GROUP BY date_trunc('day', created_at)`). | MD 11.8 |
| FR-139 | `GET /api/health` returns 200 with `status`, `db`, `jobs`, `uptimeSeconds`, `version` and `time` after running `SELECT 1` and checking pg-boss is started, or 503 naming the failing part. | MD 11.2 |
| FR-140 | List endpoints accept `page` (from 1) and `pageSize` (default 20, max 50) and return `{ data, meta: { page, pageSize, total, totalPages } }`. Sorting uses `sort=field` or `sort=-field` from an allowlist per endpoint. | MD 11.1 |
| FR-141 | All errors pass through one central error handler and use the format `{ error: { code, message, details? } }`. Production responses never include stack traces. Unknown routes return 404. | MD 9, MD 11.1 |
| FR-142 | Every request body, query string and path parameter is validated with Zod before it reaches the service layer. Invalid input returns 400 `VALIDATION_ERROR` with per-field details. | MD 10.4 |
| FR-143 | `npm run seed` loads, idempotently: one demo account per role from environment variables; the GEM with 26 artifacts, accepted answers and 3 published trails from `gem-riddles.json`; a second smaller museum with 6 artifacts and 1 trail; around 120 demo visitors with progress spread over the last 90 days; and a few past daily reports. | MD 10.7 |

## 4. Non-functional requirements

### 4.1 Security

| ID | Requirement | Source |
|---|---|---|
| NFR-1 | All traffic uses HTTPS (Vercel, Render) and TLS to the database (Supabase). | MD 13.3, MD 16.1 |
| NFR-2 | Passwords are hashed with bcrypt at cost 12. Refresh tokens are stored only as hashes. Secrets exist only in environment variables, and the server refuses to start if a required variable is missing (validated with Zod at startup). | MD 13.1, MD 13.5 |
| NFR-3 | `helmet` sets security headers. CORS allows only origins listed in `CORS_ORIGINS`, never `*`, with credentials enabled. | MD 13.3 |
| NFR-4 | Rate limits: 300 requests per 15 minutes per IP globally; 10 per 15 minutes per IP on login and register; 30 per 15 minutes per IP on refresh; 20 per minute per user on answers; 30 per hour per user on uploads. `trust proxy` is set to 1 so client IPs are correct behind Render's proxy. | MD 13.4 |
| NFR-5 | Injection: Prisma parameterized queries only. XSS: React escapes all output, `dangerouslySetInnerHTML` is not used, and staff free text (riddles, descriptions, facts) is stripped of all tags with `sanitize-html` before storing. | MD 13.3 |
| NFR-6 | JSON request bodies are limited to 100 kb. | MD 9 |
| NFR-7 | Request logs (pino) never contain passwords or tokens. Failed logins are logged. | MD 13.3 |
| NFR-8 | The server never fetches user-supplied URLs. | MD 13.3 |
| NFR-9 | CI runs `npm audit --audit-level=high` and a gitleaks secret scan; either failing fails the build. `.env` is git-ignored and `.env.example` holds placeholders only. | MD 13.5, MD 16.2 |
| NFR-10 | Swagger UI is disabled or protected in production. | MD 13.3 |

### 4.2 Accessibility and responsive design

| ID | Requirement | Source |
|---|---|---|
| NFR-11 | Every page meets WCAG 2.1 AA: text contrast at least 4.5:1, and 3:1 for large text and UI components. axe (`@axe-core/playwright`) reports no AA violations. | MD 14 |
| NFR-12 | Layouts work without horizontal scrolling at exactly 1440, 768 and 375 px. Playwright runs the main flows in three viewport projects. | MD 14 |
| NFR-13 | Every action is reachable with Tab, Enter, Space and Escape, with a visible focus ring. Modals trap focus and return it on close. | MD 14 |
| NFR-14 | Every input has a label; required fields are marked in text; errors are linked with `aria-describedby` and announced. | MD 14 |
| NFR-15 | Color is never the only signal of state. Solved steps carry an icon and text. | MD 14 |
| NFR-16 | Artifact photos require alt text; decorative images have empty alt. | MD 12.3, MD 14 |
| NFR-17 | `prefers-reduced-motion` turns off the 3D animation and page transitions. | MD 14 |
| NFR-18 | The document language is `lang="en"`; Arabic answer text is shown with `dir="rtl"`. | MD 14 |
| NFR-19 | No `console.error` appears during the main flows; a Playwright check fails the run if one does. | MD 14 |

### 4.3 Performance

| ID | Requirement | Source |
|---|---|---|
| NFR-20 | Every list and dashboard query is served by an index listed in `docs/ERD.md` (MD 10.5). Lists are paginated on the server with a maximum page size of 50. Dashboard query speed is checked against the full seeded data set before the final milestone. | MD 10.5, MD 11.1, MD 19 |

Report building runs in a background job, so a long date range never blocks an HTTP request (MD 12.2). Images are resized and compressed by Cloudinary per request (FR-136). The master document sets no numeric response-time targets, so none are stated here.

### 4.4 Availability and cold starts

| ID | Requirement | Source |
|---|---|---|
| NFR-21 | The deployed system has zero cold-start crashes. Either a paid Render instance that does not sleep is used for the defense period, or a scheduled GitHub Action (`keep-warm.yml`) calls `/api/health` every 10 minutes. | MD 16.3 |
| NFR-22 | Render's health check uses `/api/health`. The deploy workflow fails if the health check does not return 200 after deployment. | MD 16.2 |
| NFR-23 | The daily report job depends on the server being awake at 07:00 Cairo time, which NFR-21 ensures. | MD 16.3 |
| NFR-24 | Database migrations run with `prisma migrate deploy` in the Render build step before the server starts. The production database is never changed by hand. | MD 10.6 |

### 4.5 Maintainability and quality

| ID | Requirement | Source |
|---|---|---|
| NFR-25 | The code is a monorepo with `client/`, `server/`, `shared/` (Zod schemas and types used by both sides) and `e2e/`. The server is split into modules per domain. | MD 9 |
| NFR-26 | TypeScript throughout. CI runs ESLint, `tsc --noEmit`, tests and builds on every pull request and push to `main`. | MD 16.2 |
| NFR-27 | At least 15 automated tests pass in CI. There are 68: 43 backend (Jest + Supertest against a real PostgreSQL container), 20 frontend (Jest + React Testing Library), 5 end-to-end (Playwright). | MD 15 |
| NFR-28 | Work goes through feature branches and pull requests with at least one reviewer from another member. Commits follow Conventional Commits. `main` is protected. | MD 16.2, MD 20 |
| NFR-29 | Database column lengths match the Zod limits used for validation. | MD 10.4 |
| NFR-30 | The API contract in `docs/openapi.yaml` is kept in step with the code and served by Swagger UI at `/api/docs` outside production. | MD 8, MD 11 |

## 5. External interfaces

### 5.1 User interface

A responsive React SPA. Page layouts at desktop and mobile widths are in `docs/wireframes.md`. Shared components include Button, DataTable, Pagination, FilterBar, StatCard, ChartCard, Modal, Toast and FormField (MD 9).

### 5.2 REST API

- Base path `/api/v1`; health check at `/api/health` (MD 11.1).
- JSON in and out. Dates in ISO 8601 UTC.
- Authentication with `Authorization: Bearer <accessToken>`; the refresh token travels only in the `mq_refresh` httpOnly cookie.
- Status codes: 200, 201, 202 (report queued), 204, 400, 401, 403, 404, 409, 413, 415, 429, 500, 503 (MD 11.1).
- Resource groups: auth, public museums and leaderboards, visitor gameplay, staff artifacts, staff quests, staff analytics and reports, admin (MD 11.3 to 11.9).
- The full contract with request and response schemas and error codes is `docs/openapi.yaml`.

### 5.3 Socket.IO

Namespace `/`, on the same origin as the API, over `wss` in production (MD 11.10).

| Room | Who may join | Events |
|---|---|---|
| `leaderboard:global` | anyone | `leaderboard:update` |
| `leaderboard:museum:<museumId>` | anyone | `leaderboard:update` |
| `museum:<museumId>:staff` | curators of that museum, super admins | `activity:new`, `report:ready`, `report:failed` |
| `user:<userId>` | that user | `notification` |
| `admin` | super admins | `job:update` |

### 5.4 Cloudinary

Used through its Node SDK from the server only, with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. The server uploads image buffers (from multer memory storage), stores the returned `secure_url` and `public_id`, and deletes by `public_id`. The browser loads images from Cloudinary's delivery URLs with `f_auto,q_auto,w_<size>` (MD 12.3).

### 5.5 PostgreSQL

PostgreSQL 16 on Supabase, reached with `DATABASE_URL` over TLS through Prisma. The application schema has 17 tables (see `docs/ERD.md`). pg-boss keeps its queue tables in a separate `pgboss` schema in the same database. Production and staging/CI use separate Supabase branches (MD 10, MD 16.1).

### 5.6 Hosting and CI

Frontend on Vercel (deploys `main`; pull requests get preview URLs; a rewrite sends deep links to `index.html`). Backend on Render (deploy hook triggered by `deploy.yml` after CI passes). GitHub Actions workflows `ci.yml`, `deploy.yml` and `keep-warm.yml` (MD 16).

## 6. Out of scope

The following are not built (MD 18):

- NFC, GPS, Bluetooth beacons or photo recognition to prove presence. The QR codes open riddles but do not prove presence (section 2.5).
- Scanning inside the site with the camera. Visitors scan with the phone's own camera app, which opens the link.
- Email of any kind, including password reset and emailed reports. Reports are delivered in the app.
- Payments.
- Chat between users.
- A native mobile app. The site is responsive instead.
- Social login.
- A public certificate verification page.
- A multilingual interface. Riddles are in English; Arabic is accepted only as answer text.
- Fuzzy typo matching beyond the normalization rules in FR-119 to FR-121.
- Roles beyond the three.
- Comments, reviews or ratings on museums.

## 7. Traceability to the course PDF

| PDF section | Covered by |
|---|---|
| 2.1 Frontend: framework, components, state, routing, guards | FR-1 to FR-9, NFR-25 |
| 2.1 Responsive at 1440, 768, 375 and WCAG 2.1 AA | NFR-11 to NFR-19 |
| 2.1 Dashboard with aggregated metrics | FR-56 to FR-60, FR-82 to FR-85 |
| 2.1 Server-side pagination and multi-criteria filtering | FR-27 to FR-29, FR-62, FR-63, FR-64, FR-80, FR-86, FR-91 |
| 2.1 Real-time form validation | FR-19, FR-23, FR-49, FR-65, FR-72, FR-78 |
| 2.2 REST API, versioning, status codes, central errors | FR-139 to FR-142 |
| 2.2 Secure auth, bcrypt, JWT with refresh rotation | FR-95 to FR-101 |
| 2.2 Three roles enforced in middleware | Section 2.2, FR-102 to FR-105 |
| 2.2 Three advanced workflows | FR-124 to FR-137 |
| 2.3 Database, migrations, seeds, indexes | `docs/ERD.md`, FR-143, NFR-20, NFR-24 |
| 2.4 OWASP, CORS, rate limits, secrets, tests | NFR-1 to NFR-10, NFR-27 |
| 2.5 Hosting, HTTPS, CI/CD, health check | NFR-1, NFR-21 to NFR-24, FR-139, section 5.6 |
| 3 Milestone 1: SRS, ERD, OpenAPI, wireframes | This document, `docs/ERD.md`, `docs/openapi.yaml`, `docs/wireframes.md` |
