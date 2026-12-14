# MuseQuest: Low-fidelity wireframes

Milestone 1 deliverable. Layouts for all 18 pages: the 17 listed in `MuseQuest Master Document.md` section 7 (written "MD 7" below) and the Scan page added with the QR codes (section 18), each at desktop (1440 px) and mobile (375 px). Visitors answer by typing the statue's name; the QR code beside an artifact only opens its riddle.

These drawings follow the built interface: a white site header, dark bands for the curator and admin workspaces, an orange accent for trails and primary actions, and a cream footer. They show structure and content order, not final styling. Sample names and numbers are placeholders; `####` stands for a value that comes from the API.

At 768 px the header already uses the menu button (the navigation collapses below 1060 px), and page layouts sit between the two drawings: two-column areas stack where they no longer fit. All three widths are checked with Playwright and axe (MD 14).

## Legend

| Mark | Meaning |
|---|---|
| `┌─ name ─┐` | A section, card or panel. The name in the top border is a label for the reader, not on-screen text. |
| `╔═ name ═╗` | A section on a dark background (workspace bands, Top explorers, the visitor pass). |
| `[ Label ]` | A filled button. Orange for primary actions. |
| `( Label )` | An outlined or quiet button, or a link styled as a button. |
| `[ ____ ]`, `[ text ]` | A text input. |
| `[ Option ▾ ]` | A select. |
| `[x]` / `( )` | Checkbox / radio button. |
| `░` | A photo or image area. |
| `▓▓▓░░░` | A progress bar. |
| `‾‾‾‾` | Underline marking the active tab. |
| `(•) Live` | Updates over WebSocket without a reload. |
| `◯` / `≡` | Account menu icon / menu button on narrow screens. |
| UPPERCASE | A heading. |

## Shared parts

Every page uses the same frame (MD 7): a skip-to-content link (first Tab stop, hidden until focused), the site header, the page, and the footer.

The header is white and sticky. It slides away while the user scrolls down and comes back on the first scroll up. The orange outlined "Start a trail" button shows for signed-out users and visitors. The navigation changes with the role: visitors get My quests, curators get Dashboard, super admins get Museum tools and Platform.

```text
┌─ site header, white, signed out ─────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard                   Sign in  ( Start a trail ) │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

```text
┌─ signed in as a visitor ─────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  My quests         Mona ▾  ( Start a trail ) │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

On narrow screens the navigation, Sign in and Start a trail move into a sheet opened by the menu button. Escape closes it.

```text
┌─ header, mobile ─────────────────┐
│ (◆) MuseQuest                  ≡ │
└──────────────────────────────────┘
┌─ menu sheet (≡ open) ────────────┐
│ Museums                          │
│ How it works                     │
│ Leaderboard                      │
│ Sign in                          │
│ Create account                   │
│                                  │
│ [ Start a trail at the GEM ]     │
└──────────────────────────────────┘
```

The full footer is drawn once, on the Home page. Other pages show it as a one-line placeholder.

### States used on every page

| State | What the user sees |
|---|---|
| Loading | Grey skeleton blocks in the shape of the content (cards, table rows, chart areas). Buttons that start a request show a busy label such as "Checking..." or "Saving...". |
| Empty | A short title and one sentence explaining why the list is empty, with the next action when there is one (for example "Find it in Museums"). |
| Error | A message with a Retry button that repeats the request. Form errors appear under the field and are announced. |
| Slow first response | A banner "Waking up the server..." while the client retries (MD 16.3). |
| Toasts | Short confirmations ("Artifact saved") and live notifications ("Report ready", badge earned) in the corner. |

---

## 1. Home `/`

Public. Explains MuseQuest and gets people to a trail (MD 7, page 1).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard                   Sign in  ( Start a trail ) │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ┌─ hero: full-bleed GEM photo, dark scrim ─────────────────────────────────────────────────────┐ │
│ │                                                ┌─ riddle card ────────────────┐              │ │
│ │ READ THE RIDDLE.                               │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │              │ │
│ │ FIND THE STATUE.                               │ ░ Most of my kind stand on ░ │              │ │
│ │ DISCOVER THE MUSEUM.                           │ ░ the ground. I float ... ░  │              │ │
│ │                                                │ ░ it on four columns ...   ░ │              │ │
│ │ MuseQuest turns a museum visit into a trail    │ ░░░░ cover lifts up ↑ ░░░░░░ │              │ │
│ │ of riddles. Each answer is an object           │ ──────────────────────────── │              │ │
│ │ standing in front of you.                      │ Who is it?                   │              │ │
│ │                                                │ Head to: Entrance plaza      │              │ │
│ │ [ Start at the GEM → ]   ( How it works )      │ ▬▬▬▬ ──── ──── ──── ────     │              │ │
│ │                                                └──────────────────────────────┘              │ │
│ │                                                [‹] [❚❚] [›]  [ Show the answer ]             │ │
│ │                                                                                              │ │
│ │                                         Skip intro ↓                                         │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│ ┌─ how a visit works: scroll-driven 3D ────────────────────────────────────────────────────────┐ │
│ │ HOW A VISIT WORKS                                                               Skip intro ↓ │ │
│ │                                                                                              │ │
│ │ ┌─ caption card ────────────────┐                                                            │ │
│ │ │ 2  Read the riddle            │     ● Choose a museum                                      │ │
│ │ │ Each riddle describes one     │     ● Read the riddle       ← now                          │ │
│ │ │ object in the galleries and   │     ○ Find the statue, type its name                       │ │
│ │ │ names the zone to head for.   │     ○ Collect the badge                                    │ │
│ │ │ Nothing to scan.              │                                                            │ │
│ │ └───────────────────────────────┘     3D canvas behind: low-poly                             │ │
│ │                                       galleries, explorer walking                            │ │
│ │                                       the orange trail, statues                              │ │
│ │                                                                                              │ │
│ │ (sticky while the page scrolls; scroll position drives the scene)                            │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│ ╔═ top explorers ══════════════════════════════════════════════════════════════════════════════╗ │
│ ║ TOP EXPLORERS                                ┌─ Global leaderboard, top 10 ────┐             ║ │
│ ║                                              │ #   Explorer            Points  │             ║ │
│ ║ Points from every trail in every museum.     │ ─────────────────────────────   │             ║ │
│ ║ The list moves the moment someone solves     │ 1   Display name         ####   │             ║ │
│ ║ a step.                                      │ 2   Display name         ####   │             ║ │
│ ║                                              │ 3   Display name         ####   │             ║ │
│ ║ (•) Live                                     │ ..                              │             ║ │
│ ║                                              │ 10  Display name         ####   │             ║ │
│ ║                                              └─────────────────────────────────┘             ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│ ┌─ museums ────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ MUSEUMS ON MUSEQUEST                                                           All museums → │ │
│ │ Each museum writes its own trails from the objects in its galleries.                         │ │
│ │                                                                                              │ │
│ │ ┌──────────────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────┐   │ │
│ │ │ ░░░░░░░░░░░░░░░░░░░░░    │   │ ░░░░░░░░░░░░░░░░░░░░░    │   │ ░░░░░░░░░░░░░░░░░░░░░    │   │ │
│ │ │ ░░░ cover photo ░░░░░░   │   │ ░░░ cover photo ░░░░░░   │   │ ░░░ cover photo ░░░░░░   │   │ │
│ │ │ Grand Egyptian Museum    │   │ Egyptian Museum, Tahrir  │   │ Museum name              │   │ │
│ │ │ Giza                     │   │ Cairo                    │   │ City                     │   │ │
│ │ └──────────────────────────┘   └──────────────────────────┘   └──────────────────────────┘   │ │
│ │ (first 6 museums, two rows of three)                                                         │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│ ┌─ closing band, orange ───────────────────────────────────────────────────────────────────────┐ │
│ │ Start with five riddles between the                              [ Create a free account → ] │ │
│ │ plaza and the Grand Hall.                                                 I already have one │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│ ┌─ footer, cream background ───────────────────────────────────────────────────────────────────┐ │
│ │ (◆) MuseQuest                 Explore                  Visitors           Museum staff       │ │
│ │ Read the riddle. Find the     All museums              How a visit works  Curator dashboard  │ │
│ │ statue. Discover the museum.  Grand Egyptian Museum    Create an account  Platform admin     │ │
│ │                               Egyptian Museum, Tahrir  Sign in            Photo credits      │ │
│ │ Grand Egyptian Museum         Top explorers            My quests                             │ │
│ │ Open daily, 09:00 to 18:00                                                                   │ │
│ │ Check gem.eg before you go                                                                   │ │
│ │ ──────────────────────────────────────────────────────────────────────────────────────────── │ │
│ │ (c) MuseQuest, a university capstone project. Not affiliated with the GEM.                   │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest                  ≡ │
│ ──────────────────────────────── │
│ ┌─ hero photo ─────────────────┐ │
│ │ READ THE RIDDLE.             │ │
│ │ FIND THE STATUE.             │ │
│ │ DISCOVER THE MUSEUM.         │ │
│ │ MuseQuest turns a museum     │ │
│ │ visit into a trail of        │ │
│ │ riddles.                     │ │
│ │ [ Start at the GEM → ]       │ │
│ │ ( How it works )             │ │
│ │                              │ │
│ │ (riddle card below)          │ │
│ └──────────────────────────────┘ │
│ ┌─ riddle card ────────────────┐ │
│ │ ░ Most of my kind stand on ░ │ │
│ │ ░ the ground. I float ...  ░ │ │
│ │ ░░░░ cover lifts up ↑ ░░░░░░ │ │
│ │ ──────────────────────────   │ │
│ │ Who is it?                   │ │
│ │ Head to: Entrance plaza      │ │
│ │ [‹] [❚❚] [›]  [ Show ]       │ │
│ └──────────────────────────────┘ │
│           Skip intro ↓           │
│ ┌─ 3D intro ───────────────────┐ │
│ │ HOW A VISIT WORKS     Skip ↓ │ │
│ │                              │ │
│ │ 3D scene fills the screen    │ │
│ │                              │ │
│ │ ┌ caption ─────────────────┐ │ │
│ │ │ 2  Read the riddle       │ │ │
│ │ │ Each riddle names the    │ │ │
│ │ │ zone to head for.        │ │ │
│ │ └──────────────────────────┘ │ │
│ │ ● ● ○ ○  scene dots          │ │
│ └──────────────────────────────┘ │
│ ╔═ dark ═══════════════════════╗ │
│ ║ TOP EXPLORERS      (•) Live  ║ │
│ ║ 1   Display name      ####   ║ │
│ ║ 2   Display name      ####   ║ │
│ ║ ..                           ║ │
│ ║ 10  Display name      ####   ║ │
│ ╚══════════════════════════════╝ │
│ ┌──────────────────────────────┐ │
│ │ MUSEUMS ON MUSEQUEST         │ │
│ │ ┌──────────────────────────┐ │ │
│ │ │ ░░░░ cover ░░░░░░░░░░░░░ │ │ │
│ │ │ Grand Egyptian Museum    │ │ │
│ │ │ Giza                     │ │ │
│ │ └──────────────────────────┘ │ │
│ │ (tiles stack, one column)    │ │
│ │ All museums →                │ │
│ └──────────────────────────────┘ │
│ ┌─ orange band ────────────────┐ │
│ │ Start with five riddles      │ │
│ │ between the plaza and the    │ │
│ │ Grand Hall.                  │ │
│ │ [ Create a free account → ]  │ │
│ └──────────────────────────────┘ │
│ ┌─ footer, cream ──────────────┐ │
│ │ (◆) MuseQuest                │ │
│ │ Read the riddle. Find the    │ │
│ │ statue. Discover the museum. │ │
│ │ GEM: open daily, 09:00-18:00 │ │
│ │                              │ │
│ │ Explore       Visitors       │ │
│ │ Museum staff (stacked)       │ │
│ │ ──────────────────────────── │ │
│ │ (c) MuseQuest, capstone      │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. The hero sits on a full-bleed photo with the headline "Read the riddle. Find the statue. Discover the museum." The riddle card on the right shows a real GEM riddle under a cover; after a pause (or on "Show the answer") the cover lifts to reveal the statue's photo and name, then the card moves to the next riddle. Previous, Pause and Next control it, and hovering pauses it. Below, the "How a visit works" scene is a sticky react-three-fiber canvas: scrolling moves the camera along the trail and the caption card changes through Choose a museum, Read the riddle, Find the statue, type its name, and Collect the badge. "Skip intro" (in the hero and at the top of the scene) jumps to Top explorers. The dark Top explorers section holds the global top 10, updated live. Museum tiles link to each Museum page. The orange closing band offers account creation (or "Choose a trail" when signed in).

States. Loading: leaderboard rows and museum tiles show skeletons. Empty: the leaderboard reads "Nobody has solved a riddle here yet. The first name on this wall could be yours." Error: each section has its own Retry, so a failed leaderboard does not blank the page. With `prefers-reduced-motion` or no WebGL, the scene is replaced by four static illustrated panels with the same captions.

---

## 2. Sign in `/signin`

Public, `PublicOnly` (MD 7, page 2).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard                   Sign in  ( Start a trail ) │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│                                                                                                  │
│ ┌─ art panel ────────────────────────┐    ┌─ form panel ───────────────────────────┐             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ SIGN IN                                │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ One sign-in for visitors, curators     │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ and administrators.                    │             │
│ │ ░░ museum photo, riddle quote ░░░░ │    │                                        │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ Email                                  │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ [______________________________]       │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │                                        │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ Password                               │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ [______________________________]       │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │                                        │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ [            Sign in           ]       │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │                                        │             │
│ └────────────────────────────────────┘    │ New here? Create a visitor account     │             │
│                                           └────────────────────────────────────────┘             │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest                  ≡ │
│ ──────────────────────────────── │
│ ┌─ photo banner, 240 px ───────┐ │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ SIGN IN                      │ │
│ │ One sign-in for visitors,    │ │
│ │ curators and administrators. │ │
│ │                              │ │
│ │ Email                        │ │
│ │ [__________________________] │ │
│ │ Password                     │ │
│ │ [__________________________] │ │
│ │                              │ │
│ │ [          Sign in         ] │ │
│ │                              │ │
│ │ Create a visitor account     │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. Email and password, validated as the user types. The Sign in button stays disabled until both are valid. On success the user goes to `?next=` or to their role's home.

States. Loading: the button reads "Signing in...". Error: one notice above the form, "Email or password is incorrect", "This account is deactivated" or "Too many attempts, try again in a few minutes". No empty state.

---

## 3. Create account `/signup`

Public, `PublicOnly`. Creates visitor accounts only (MD 7, page 3).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard                   Sign in  ( Start a trail ) │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│                                                                                                  │
│ ┌─ art panel ────────────────────────┐    ┌─ form panel ───────────────────────────┐             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ CREATE ACCOUNT                         │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ Free, for visitors. Your points,       │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ badges and certificates stay here.     │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │                                        │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ Display name                           │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ [______________________________]       │             │
│ │ ░░░ museum photo ░░░░░░░░░░░░░░░░░ │    │ Email                                  │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ [______________________________]       │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ Password                               │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ [______________________________]       │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │   ✓ at least 10 characters             │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │   ✗ a letter and a number              │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ Confirm password                       │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ [______________________________]       │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │                                        │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ [  Create account  ] (disabled         │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │                       until valid)     │             │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │    │ Already have an account? Sign in       │             │
│ └────────────────────────────────────┘    └────────────────────────────────────────┘             │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest                  ≡ │
│ ──────────────────────────────── │
│ ┌─ photo banner, 240 px ───────┐ │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ CREATE ACCOUNT               │ │
│ │ Display name                 │ │
│ │ [__________________________] │ │
│ │ Email                        │ │
│ │ [__________________________] │ │
│ │ Password                     │ │
│ │ [__________________________] │ │
│ │  ✓ 10+ characters            │ │
│ │  ✗ a letter and a number     │ │
│ │ Confirm password             │ │
│ │ [__________________________] │ │
│ │ Passwords do not match.      │ │
│ │                              │ │
│ │ [      Create account      ] │ │
│ │ Already have one? Sign in    │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. Display name (2 to 40 characters), email, password (at least 10 characters with a letter and a number) and confirm password. The password rules list ticks each rule as it is met. Create account is enabled only when every field is valid.

States. Loading: "Creating your account...". Error: "An account with this email already exists" under the email field (409), or a general notice with Retry for other failures. No empty state.

---

## 4. Museums `/museums`

Public (MD 7, page 4).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard                   Sign in  ( Start a trail ) │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│                                                                                                  │
│ MUSEUMS ON MUSEQUEST                                                                             │
│ Every museum on MuseQuest, with the trails it has published. Search by name or                   │
│ narrow it to one city.                                                                           │
│                                                                                                  │
│ [ Search by name           ]  [ All cities      ▾ ]  [ Name, A to Z   ▾ ]                        │
│                                                                                                  │
│ ┌──────────────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────┐       │
│ │ ░░░░░░░░░░░░░░░░░░░░░    │   │ ░░░░░░░░░░░░░░░░░░░░░    │   │ ░░░░░░░░░░░░░░░░░░░░░    │       │
│ │ ░░░ cover photo ░░░░░░   │   │ ░░░ cover photo ░░░░░░   │   │ ░░░ cover photo ░░░░░░   │       │
│ │ Grand Egyptian Museum    │   │ Egyptian Museum, Tahrir  │   │ Museum name              │       │
│ │ Giza                     │   │ Cairo                    │   │ City                     │       │
│ └──────────────────────────┘   └──────────────────────────┘   └──────────────────────────┘       │
│ ┌──────────────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────┐       │
│ │ ░░░░░░░░░░░░░░░░░░░░░    │   │ ░░░░░░░░░░░░░░░░░░░░░    │   │ ░░░░░░░░░░░░░░░░░░░░░    │       │
│ │ ░░░ cover photo ░░░░░░   │   │ ░░░ cover photo ░░░░░░   │   │ ░░░ cover photo ░░░░░░   │       │
│ │ Grand Egyptian Museum    │   │ Egyptian Museum, Tahrir  │   │ Museum name              │       │
│ │ Giza                     │   │ Cairo                    │   │ City                     │       │
│ └──────────────────────────┘   └──────────────────────────┘   └──────────────────────────┘       │
│ (12 per page, four rows of three)                                                                │
│                                                                                                  │
│                                 ‹ Previous   [1]  2  3   Next ›                                  │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest                  ≡ │
│ ──────────────────────────────── │
│ MUSEUMS ON MUSEQUEST             │
│ [ Search by name           ]     │
│ [ All cities ▾ ] [ A to Z ▾ ]    │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ ░░░░░░░ cover ░░░░░░░░░░     │ │
│ │ Grand Egyptian Museum        │ │
│ │ Giza                         │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ ░░░░░░░ cover ░░░░░░░░░░     │ │
│ │ Egyptian Museum, Tahrir      │ │
│ │ Cairo                        │ │
│ └──────────────────────────────┘ │
│ (one column, 12 per page)        │
│          ‹  [1] 2 3  ›           │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. Search by name, filter by city and sort (Name A to Z, Newest first). All three and the page number live in the URL, so Back and shared links restore the view. Server-side pagination, 12 tiles per page.

States. Loading: 12 tile skeletons. Empty: "No museums match" with a button to clear the filters. Error: message with Retry in place of the grid.

---

## 5. Museum page `/museums/:slug`

Public; the trail buttons depend on the role (MD 7, page 5).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  My quests         Mona ▾  ( Start a trail ) │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ┌─ banner: cover photo ────────────────────────────────────────────────────────────────────────┐ │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░             │ │
│ │ ░  Museums / Grand Egyptian Museum                                             ░             │ │
│ │ ░                                                                              ░             │ │
│ │ ░  GRAND EGYPTIAN MUSEUM                                                       ░             │ │
│ │ ░  Giza  ·  3 trails                                                           ░             │ │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░             │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│                                                                                                  │
│ The museum's description from the database, a few     ┌─ Top explorers here ───────┐             │
│ short paragraphs about the building and its           │ #   Explorer        Points │             │
│ collection.                                           │ ────────────────────────   │             │
│                                                       │ 1   Display name     ####  │             │
│ TRAILS                                                │ 2   Display name     ####  │             │
│ ┌────────────────────────────────────────────────┐    │ ..                         │             │
│ │ Welcome to the GEM                             │    │ 10  Display name     ####  │             │
│ │ 5 steps · badge: Welcome to the GEM            │    │                            │             │
│ │ ▓▓▓▓▓░░░░░ 2 of 5        [ Continue ]          │    │ Points earned on this      │             │
│ └────────────────────────────────────────────────┘    │ museum's trails.           │             │
│ ┌────────────────────────────────────────────────┐    │ Updates live.              │             │
│ │ Kings on the Stairs                            │    └────────────────────────────┘             │
│ │ 15 steps · badge: Kings on the Stairs          │                                               │
│ │                          [ Start trail ]       │                                               │
│ └────────────────────────────────────────────────┘                                               │
│ ┌────────────────────────────────────────────────┐                                               │
│ │ Galleries and the Boy King                     │                                               │
│ │ 6 steps                                        │                                               │
│ │ signed out:          [ Sign in to start ]      │                                               │
│ └────────────────────────────────────────────────┘                                               │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ┌─ banner ─────────────────────┐ │
│ │ ░░░░░░░░░░░░░░░░░░░░░░░░░░   │ │
│ │ Museums / GEM                │ │
│ │ GRAND EGYPTIAN MUSEUM        │ │
│ │ Giza · 3 trails              │ │
│ └──────────────────────────────┘ │
│ Description text ...             │
│                                  │
│ TRAILS                           │
│ ┌──────────────────────────────┐ │
│ │ Welcome to the GEM           │ │
│ │ 5 steps · badge              │ │
│ │ ▓▓▓▓░░░░ 2 of 5              │ │
│ │ [        Continue        ]   │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Kings on the Stairs          │ │
│ │ 15 steps · badge             │ │
│ │ [       Start trail      ]   │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ TOP EXPLORERS HERE           │ │
│ │ 1  Display name       ####   │ │
│ │ ..                           │ │
│ │ 10 Display name       ####   │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. A banner with the cover photo, breadcrumb, name and city. The trail list shows each published trail with its steps count and badge. A visitor sees "Start trail" or, with progress, a progress bar and "Continue". A signed-out user sees "Sign in to start", which returns here after sign-in. Staff accounts see "Visitor accounts play trails" instead of a button. "Top explorers here" is the museum's top 10, live.

States. Loading: banner and list skeletons. Empty: "This museum has not published a trail yet. Check back soon." Error: an unknown or inactive slug shows the not-found message with a link to Museums; other failures show Retry. Starting a trail shows "Starting..." on the button and "Could not start this trail" if it fails.

---

## 6. My quests `/me`

Visitor only (MD 7, page 6).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  My quests         Mona ▾  ( Start a trail ) │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark head ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ MY QUESTS                      ┌─ visitor pass ─────────────────────────────────────┐        ║ │
│ ║ Your points, trails, badges    │ MONA                              ║ MQ             │        ║ │
│ ║ and certificates.              │ Points     Rank     Badges        ║ ticket         │        ║ │
│ ║                                │  ####      ##       2             ║ stub           │        ║ │
│ ║                                └────────────────────────────────────────────────────┘        ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│ IN PROGRESS                                             ┌─ sidebar ────────────────┐             │
│ ┌──────────────────────────────────────────────────┐    │ BADGES                   │             │
│ │ ░░░  Kings on the Stairs                         │    │ (◎) Welcome to the GEM   │             │
│ │ ░░░  Grand Egyptian Museum                       │    │                          │             │
│ │      ▓▓▓▓▓░░░░░░░ 4 of 15     [ Continue ]       │    │ CERTIFICATES             │             │
│ └──────────────────────────────────────────────────┘    │ MQ-7F3K-9Q2D             │             │
│ ┌──────────────────────────────────────────────────┐    │ Welcome to the GEM       │             │
│ │ ░░░  Galleries and the Boy King                  │    │ <date>     ( Print )     │             │
│ │ ░░░  Grand Egyptian Museum                       │    └──────────────────────────┘             │
│ │      ▓▓░░░░░░░░░░ 1 of 6      [ Continue ]       │                                             │
│ └──────────────────────────────────────────────────┘                                             │
│                                                                                                  │
│ COMPLETED                                                                                        │
│ ┌──────────────────────────────────────────────────┐                                             │
│ │ ✓ Welcome to the GEM                             │                                             │
│ │   Grand Egyptian Museum · finished <date>        │                                             │
│ │                       ( Open your certificate )  │                                             │
│ └──────────────────────────────────────────────────┘                                             │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark ═══════════════════════╗ │
│ ║ MY QUESTS                    ║ │
│ ║ ┌ visitor pass ────────────┐ ║ │
│ ║ │ MONA                     │ ║ │
│ ║ │ Points  Rank  Badges     │ ║ │
│ ║ │ ####    ##    2          │ ║ │
│ ║ └──────────────────────────┘ ║ │
│ ╚══════════════════════════════╝ │
│ IN PROGRESS                      │
│ ┌──────────────────────────────┐ │
│ │ Kings on the Stairs          │ │
│ │ ▓▓▓▓░░░░░░ 4 of 15           │ │
│ │ [        Continue        ]   │ │
│ └──────────────────────────────┘ │
│ COMPLETED                        │
│ ┌──────────────────────────────┐ │
│ │ ✓ Welcome to the GEM         │ │
│ │ ( Open your certificate )    │ │
│ └──────────────────────────────┘ │
│ BADGES  (◎)                      │
│ CERTIFICATES  MQ-7F3K-9Q2D       │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. The dark visitor pass shows the display name, total points, global rank and badge count, styled as a ticket with a stub. "In progress" lists started trails with a progress bar and Continue. "Completed" lists finished trails with "Open your certificate", which opens the trail's last Riddle page where the certificate is printed. The sidebar holds the badges and certificates.

States. Loading: pass and list skeletons. Empty: "No trail on the go" with "Find it in Museums"; empty badges and certificates say "Each finished trail gives you its badge" and "Your certificates will be listed here, ready to print". Error: Retry in place of the lists.

---

## 7. Trail `/me/quests/:questId`

Visitor only (MD 7, page 7).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  My quests         Mona ▾  ( Start a trail ) │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark head ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ My quests / Welcome to the GEM                                                               ║ │
│ ║ WELCOME TO THE GEM                                                  Solved 2/5    Points 250 ║ │
│ ║ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░                  ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│   vertical orange trail line (┃) through the step nodes                                          │
│                                                                                                  │
│       ┌─ 1 · Solved ✓ ───────────────────────────────────────────────┐                           │
│   ●━━ │ ░░  The Hanging Obelisk                                      │                           │
│   ┃   │     Entrance plaza                         +150 points       │                           │
│   ┃   └──────────────────────────────────────────────────────────────┘                           │
│   ┃   ┌─ 2 · Solved ✓ ───────────────────────────────────────────────┐                           │
│   ●━━ │ ░░  Ramesses II                                              │                           │
│   ┃   │     Grand Hall                             +100 points       │                           │
│   ┃   └──────────────────────────────────────────────────────────────┘                           │
│   ┃   ┌─ 3 · Open ───────────────────────────────────────────────────┐                           │
│   ◉━━ │ Head to: Grand Hall                                          │                           │
│   ┃   │ Walk to this zone, then open the riddle.                     │                           │
│   ┃   │                                        [ Open riddle → ]     │                           │
│   ┃   └──────────────────────────────────────────────────────────────┘                           │
│   ┃   ┌─ 4 · Locked ─────────────────────────────────────────────────┐                           │
│   ○   │ Locked until the step before it is solved.                   │                           │
│   ┃   └──────────────────────────────────────────────────────────────┘                           │
│   ┃   ┌─ 5 · Locked ─────────────────────────────────────────────────┐                           │
│   ○   │ Locked until the step before it is solved.                   │                           │
│       └──────────────────────────────────────────────────────────────┘                           │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark ═══════════════════════╗ │
│ ║ My quests / Welcome to ...   ║ │
│ ║ WELCOME TO THE GEM           ║ │
│ ║ Solved 2/5  Points 250       ║ │
│ ║ ▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░    ║ │
│ ╚══════════════════════════════╝ │
│ ┃   ┌─ 1 Solved ✓ ─────────────┐ │
│ ●━━ │ Hanging Obelisk          │ │
│ ┃   │ +150 points              │ │
│ ┃   └──────────────────────────┘ │
│ ┃   ┌─ 2 Solved ✓ ─────────────┐ │
│ ●━━ │ Ramesses II  +100        │ │
│ ┃   └──────────────────────────┘ │
│ ┃   ┌─ 3 Open ─────────────────┐ │
│ ◉━━ │ Head to: Grand Hall      │ │
│ ┃   │ [  Open riddle →  ]      │ │
│ ┃   └──────────────────────────┘ │
│     ┌─ 4 Locked ───────────────┐ │
│ ○   │ Locked                   │ │
│     └──────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. A dark head with breadcrumb, trail title, steps solved, points and a progress bar. The steps hang on a vertical orange trail line. Solved nodes are filled and show a check, the word "Solved", the artifact name and points. The one open node shows "Head to: <zone>" and "Open riddle". Locked nodes are hollow and show only their number and "Locked until the step before it is solved"; the API sends nothing else about them. When the trail is complete, a notice links to the certificate.

States. Loading: node skeletons. Empty: "You haven't started this trail" with Start trail. Error: Retry. Paused trail (unpublished): a warning notice "The museum has paused this trail. Your points are safe; new steps open again when it is back."

---

## 8. Riddle `/me/quests/:questId/steps/:stepId`

Visitor only (MD 7, page 8).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  My quests         Mona ▾  ( Start a trail ) │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ┌─ progress bar ───────────────────────────────────────────────────────────────────────────────┐ │
│ │ ← Welcome to the GEM                                                 Step 3 of 5   ■ ■ ◆ □ □ │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│                                                                                                  │
│          ┌─ riddle ───────────────────────────────────────────────────┐                          │
│          │ [ Grand Hall ]  zone chip                                  │                          │
│          │                                                            │                          │
│          │ MY FATHER RULED FOR 66 YEARS AND HAD SO MANY               │                          │
│          │ SONS THAT I WAS ONLY NUMBER THIRTEEN, YET I'M              │                          │
│          │ THE ONE WHO BECAME KING. THIS PINK GRANITE                 │                          │
│          │ COLUMN FROM HELIOPOLIS CELEBRATES MY WIN OVER              │                          │
│          │ THE LIBYANS. WHO AM I?                                     │                          │
│          │                                                            │                          │
│          │ Your answer                                                │                          │
│          │ [ ⌕ Type the statue's name ......... ]  [ Check ]          │                          │
│          │ 1 to 80 characters                                         │                          │
│          │                                                            │                          │
│          │ Show hint (costs the 50-point bonus)                       │                          │
│          │                                                            │                          │
│          │ ┌ result area, aria-live ──────────────────────┐           │                          │
│          │ │ (empty until an answer is checked)           │           │                          │
│          │ └──────────────────────────────────────────────┘           │                          │
│          └────────────────────────────────────────────────────────────┘                          │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ← Trail        Step 3 of 5 ■■◆□□ │
│ ──────────────────────────────── │
│ [ Grand Hall ]                   │
│                                  │
│ MY FATHER RULED FOR 66 YEARS     │
│ AND HAD SO MANY SONS THAT I      │
│ WAS ONLY NUMBER THIRTEEN ...     │
│ WHO AM I?                        │
│                                  │
│ Your answer                      │
│ [ Type the statue's name    ]    │
│ [          Check           ]     │
│                                  │
│ Show hint (-50 bonus)            │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ result area (aria-live)      │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

### Hint, result and certificate states

```text
┌─ hint confirm, then hint shown ──────────────┐  ┌─ result: CLOSE ──────────────────────────────┐
│ Use the hint? This step will be worth        │  │ Close, which one?                            │
│ 100 points instead of 150.                   │  │ Right name, wrong number. Check the label    │
│ [ Yes, show the hint ]  ( Keep trying )      │  │ for the king's number.                       │
│ ──────────────────────────────────────────── │  └──────────────────────────────────────────────┘
│ Hint: My father is the giant standing in     │
│ this hall. My name starts with Mer-.         │
└──────────────────────────────────────────────┘

┌─ result: WRONG ──────────────────────────────┐  ┌─ result: CORRECT ────────────────────────────────────┐
│ Not this one                                 │  │ ░░░░░░░░░  Correct                                   │
│ Look again at the object and try another     │  │ ░ photo ░  MERNEPTAH                 +150            │
│ name.                                        │  │ ░░░░░░░░░  Victory column of Merneptah,              │
└──────────────────────────────────────────────┘  │            pink granite, from Heliopolis ...         │
                                                  │            Head to: Grand Hall                       │
                                                  │            [ Next riddle → ]  ( Back to the trail )  │
                                                  └──────────────────────────────────────────────────────┘

┌─ trail complete: certificate ────────────────────────────┐
│           MUSEQUEST CERTIFICATE OF COMPLETION            │
│                                                          │
│                           Mona                           │
│                   completed the trail                    │
│                    WELCOME TO THE GEM                    │
│          at the Grand Egyptian Museum on <date>          │
│                                                          │
│ (◎) badge: Welcome to the GEM               MQ-7F3K-9Q2D │
│                                                          │
│        [ Print certificate ]  (print stylesheet)         │
└──────────────────────────────────────────────────────────┘
```

Main interaction. The zone chip tells the visitor where to walk, and the riddle is set in large type. The visitor types the statue's name (1 to 80 characters) and presses Check. "Show hint (costs the 50-point bonus)" opens a confirm step; after "Yes, show the hint" the hint stays on the page. The result area is an `aria-live="polite"` region:

- Correct: the artifact photo, its name, points earned (150, or 100 after a hint), the fact, "Head to: <next zone>", and Next riddle.
- Close: "Close, which one?" for the right name with the wrong ordinal. It costs nothing.
- Wrong: "Not this one" and "Look again at the object and try another name."
- Last step solved: the certificate with visitor name, trail, museum, date, code and badge, and a Print certificate button that uses the print stylesheet.

States. Loading: riddle skeleton; the button reads "Checking..." while the answer is checked. Locked step: "This riddle is still locked" with a link back to the trail, and no riddle text. Paused trail: "This trail is paused". Error: Retry; too many answers in a minute (429) shows "Too many attempts, try again in a few minutes." No empty state.

---

## 9. Overview `/staff/:museumId`

Curator (own museums) and super admin. First tab of the curator workspace (MD 7, page 9).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  Dashboard                            Sara ▾ │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark band ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ CURATOR WORKSPACE                                                                            ║ │
│ ║ [ Grand Egyptian Museum        ▾ ]   museum selector                                         ║ │
│ ║                                                                                              ║ │
│ ║ Overview   Visitor activity   Artifacts   Trails   Reports                                   ║ │
│ ║ ‾‾‾‾‾‾‾‾                                                                                     ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│ OVERVIEW                                                                                         │
│ What visitors opened, solved and struggled with in this museum.                                  │
│                                                                                                  │
│ (Last 7 days) (Last 30 days) (Last 90 days) (Custom dates)   [ All trails     ▾ ]                │
│                                                                                                  │
│ ┌───────────────┐  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐    │
│ │ Riddle        │  │ Correct       │  │ Active        │  │ Trails        │  │ Completion    │    │
│ │ opens         │  │ answers       │  │ visitors      │  │ completed     │  │ rate          │    │
│ │ ####          │  │ ####          │  │ ####          │  │ ####          │  │ ####          │    │
│ └───────────────┘  └───────────────┘  └───────────────┘  └───────────────┘  └───────────────┘    │
│                                                                                                  │
│ ┌─ Opens and solved steps per day ──────┐  ┌─ Most opened riddles (top 10) ────────┐             │
│ │   ╭─╮    ╭──╮      ╭─                 │  │ Ramesses II      ██████████           │             │
│ │ ─╯  ╰──╯   ╰──╮ ╭─╯  opens            │  │ Hanging Obelisk  ████████             │             │
│ │  ....:....:...╰─╯.... solved          │  │ Tutankhamun      ██████               │             │
│ │ x: day   y: count                     │  │ ...              ███                  │             │
│ │                                       │  │                                       │             │
│ │ ( View as table )                     │  │ ( View as table )                     │             │
│ └───────────────────────────────────────┘  └───────────────────────────────────────┘             │
│ ┌─ Where visitors get stuck ────────────┐  ┌─ Completion funnel ───────────────────┐             │
│ │ step  wrong   hint rate  drop-off     │  │ Started   ████████████████ ###        │             │
│ │   3   ████    ██         ███          │  │ Halfway   ██████████       ###        │             │
│ │   7   ██████  ████       ████         │  │ Completed ██████           ###        │             │
│ │   9   ██      █          █            │  │                                       │             │
│ │                                       │  │ ( View as table )                     │             │
│ │ ( View as table )                     │  └───────────────────────────────────────┘             │
│ └───────────────────────────────────────┘                                                        │
│ ┌─ Live activity  (•) live ─────────────┐                                                        │
│ │ • Mona solved Ramesses II    09:41    │                                                        │
│ │ • Omar used a hint, Seti I   09:40    │                                                        │
│ │ • Laila opened Ptah          09:38    │                                                        │
│ │ • Omar finished Welcome ...  09:35    │                                                        │
│ │   (latest 20, new rows slide in)      │                                                        │
│ └───────────────────────────────────────┘                                                        │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark band ══════════════════╗ │
│ ║ CURATOR WORKSPACE            ║ │
│ ║ [ Grand Egyptian Museum  ▾ ] ║ │
│ ║ ‹Overview›  more →           ║ │
│ ╚══════════════════════════════╝ │
│ OVERVIEW                         │
│ [ 30 days ▾ ] [ All trails ▾ ]   │
│                                  │
│ ┌─────────────┐  ┌─────────────┐ │
│ │ Opens       │  │ Correct     │ │
│ │ ####        │  │ ####        │ │
│ └─────────────┘  └─────────────┘ │
│ ┌─────────────┐  ┌─────────────┐ │
│ │ Active      │  │ Trails done │ │
│ │ ####        │  │ ####        │ │
│ └─────────────┘  └─────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Completion rate  ##%         │ │
│ └──────────────────────────────┘ │
│ ┌─ opens / solved per day ─────┐ │
│ │   ╭─╮  ╭──╮   ╭─             │ │
│ │ ─╯  ╰─╯  ╰─╮╭╯               │ │
│ │ ( View as table )            │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ (stacked: top artifacts,     │ │
│ │  stuck steps, funnel)        │ │
│ └──────────────────────────────┘ │
│ ┌─ Live activity ──────────────┐ │
│ │ • Mona solved Ramesses II    │ │
│ │ • Omar used a hint, Seti I   │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. The dark band holds the museum selector and the five tabs; changing the museum keeps the current tab. Date range presets (7, 30, 90 days or custom dates) and a trail filter drive every number on the page. Five stat cards, then four charts: opens and solved steps per day, the 10 most opened riddles, where visitors get stuck (wrong answers, hint rate and drop-off per step) and the completion funnel. Each chart has "View as table". The live activity feed shows the latest 20 events and adds new ones as visitors play.

States. Loading: card and chart skeletons. Empty: each chart shows "No data for this range yet." and the feed says "No activity yet. Events appear here as visitors play." Error: Retry per section. A museum the curator does not run shows "You don't run this museum"; a curator with no museum sees "No museum assigned yet".

---

## 10. Visitor activity `/staff/:museumId/activity`

Curator and super admin (MD 7, page 10).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  Dashboard                            Sara ▾ │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark band ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ CURATOR WORKSPACE                                                                            ║ │
│ ║ [ Grand Egyptian Museum        ▾ ]   museum selector                                         ║ │
│ ║                                                                                              ║ │
│ ║ Overview   Visitor activity   Artifacts   Trails   Reports                                   ║ │
│ ║            ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾                                                                  ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│ VISITOR ACTIVITY                                                                                 │
│ Every visitor's progress on this museum's trails.                                                │
│                                                                                                  │
│ [ Search visitor   ] [ All trails ▾ ] [ Any status ▾ ] From [ date ] To [ date ]                 │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ Visitor ▲     Trail               Status       Steps  Points  Hints  Started  Last           │ │
│ │ ──────────────────────────────────────────────────────────────────────────────────────────── │ │
│ │ Mona          Welcome to the GEM  Completed    5/5      650    1    <date>   <date>          │ │
│ │ Omar          Kings on the Stairs In progress  4/15     550    2    <date>   <date>          │ │
│ │ Laila         Kings on the Stairs In progress  1/15     150    0    <date>   <date>          │ │
│ │ ...           (20 rows per page)                                                             │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│ Showing 1-20 of ###                                             ‹ Previous  [1]  2  3 ... Next › │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark band ══════════════════╗ │
│ ║ CURATOR WORKSPACE            ║ │
│ ║ [ Grand Egyptian Museum  ▾ ] ║ │
│ ║ ‹Visitor activity›  more →   ║ │
│ ╚══════════════════════════════╝ │
│ VISITOR ACTIVITY                 │
│ [ Search visitor             ]   │
│ [ All trails ▾ ][ Any status ▾ ] │
│ From [ date ]   To [ date ]      │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ Mona · Completed             │ │
│ │ Welcome to the GEM           │ │
│ │ 5/5 steps · 650 pts · 1 hint │ │
│ │ Last activity <date>         │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Omar · In progress           │ │
│ │ Kings on the Stairs          │ │
│ │ 4/15 · 550 pts · 2 hints     │ │
│ └──────────────────────────────┘ │
│ (table becomes cards)            │
│          ‹  [1] 2 3  ›           │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. A table of every visitor's progress on this museum's trails. Filters: visitor name search, trail, status, and a date range on last activity. Every column header sorts (arrow shows the direction). Server-side pagination, 20 rows per page. On mobile each row becomes a card.

States. Loading: table row skeletons. Empty: "No visitors yet" (no data at all) or "No visitors match these filters" with "Widen the dates or clear a filter". Error: Retry.

---

## 11. Artifacts `/staff/:museumId/artifacts`

Curator and super admin (MD 7, page 11).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  Dashboard                            Sara ▾ │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark band ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ CURATOR WORKSPACE                                                                            ║ │
│ ║ [ Grand Egyptian Museum        ▾ ]   museum selector                                         ║ │
│ ║                                                                                              ║ │
│ ║ Overview   Visitor activity   Artifacts   Trails   Reports                                   ║ │
│ ║                               ‾‾‾‾‾‾‾‾‾                                                      ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│ ARTIFACTS                                                                     [ + Add artifact ] │
│ The objects your riddles point to: where they stand, their photos, and the names                 │
│ that count as correct.                                                                           │
│                                                                                                  │
│ [ Search by name          ]  [ All zones        ▾ ]                                              │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │      Name ▲             Zone                       Used in      Answers                      │ │
│ │ ──────────────────────────────────────────────────────────────────────────────────────────── │ │
│ │ ░░   Akhenaten          Grand Staircase, royal...  1 trail      6      [ Edit ]              │ │
│ │ ░░   Anat               Grand Staircase, king ...  1 trail      3      [ Edit ]              │ │
│ │ ░░   Caracalla          Grand Staircase, royal...  1 trail      4      [ Edit ]              │ │
│ │ ░░   New artifact       Main galleries             Not used     0      [ Edit ]              │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│                                    ‹ Previous  [1]  2  Next ›                                    │
│                                                                                                  │
│               ┌─ modal: Edit artifact ───────────────────────────────┐                           │
│               │  Details   Photos (2)   Accepted answers (6)  QR code│                           │
│               │                         ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾         │                           │
│               │ EN  akhenaten                          [ × ]         │                           │
│               │ EN  akhenaton                          [ × ]         │                           │
│               │ EN  amenhotep iv                       [ × ]         │                           │
│               │ AR  (Arabic name, shown right to left) [ × ]         │                           │
│               │ [ new answer         ] [ English ▾ ] [ + Add ]       │                           │
│               │                                 [ Save answers ]     │                           │
│               │ ──────────────────────────────────────────────────── │                           │
│               │ Test an answer                                       │                           │
│               │ [ Akhenaton          ]  [ Test ]   → Correct         │                           │
│               │ (same rules as the game, saved answers only)         │                           │
│               └──────────────────────────────────────────────────────┘                           │
│                                                                                                  │
│               ┌─ Photos tab ─────────────────────────────────────────┐                           │
│               │ ░░░░  ░░░░  ┌ ─ ─ ─ ─ ─ ─ ─ ┐                        │                           │
│               │ cover  ×    │ Choose a photo │  JPEG, PNG or         │                           │
│               │              └ ─ ─ ─ ─ ─ ─ ─ ┘  WebP, up to 5 MB     │                           │
│               │ Alt text [ Describe the photo in a few words ]       │                           │
│               │                                 [ Upload photo ]     │                           │
│               └──────────────────────────────────────────────────────┘                           │
│                                                                                                  │
│               ┌─ QR code tab ────────────────────────────────────────┐                           │
│               │ Print this and place it beside the object.           │                           │
│               │ ┌──────────┐                                         │                           │
│               │ │ ▓▓ ░ ▓▓  │   Visitors scan it with the phone       │                           │
│               │ │ ░ ▓▓ ░ ▓ │   camera to open this object's          │                           │
│               │ │ ▓▓ ░ ▓▓  │   riddle on their trail.                │                           │
│               │ └──────────┘                                         │                           │
│               │   Akhenaten          (name under the code)           │                           │
│               │ Opens https://.../scan/<artifactId>                  │                           │
│               │              [ Download PNG ]  ( Print )             │                           │
│               └──────────────────────────────────────────────────────┘                           │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark band ══════════════════╗ │
│ ║ CURATOR WORKSPACE            ║ │
│ ║ [ Grand Egyptian Museum  ▾ ] ║ │
│ ║ ‹Artifacts›  more →          ║ │
│ ╚══════════════════════════════╝ │
│ ARTIFACTS              [ + Add ] │
│ [ Search by name             ]   │
│ [ All zones              ▾ ]     │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ ░░ Akhenaten                 │ │
│ │    Grand Staircase, royal    │ │
│ │    1 trail · 6 answers       │ │
│ │    [ Edit ]                  │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ ░░ Anat                      │ │
│ │    Grand Staircase, king     │ │
│ │    1 trail · 3 answers       │ │
│ │    [ Edit ]                  │ │
│ └──────────────────────────────┘ │
│ Edit opens a full-screen sheet   │
│ with the same three tabs.        │
│           ‹  [1] 2  ›            │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. A paginated list with name search and a zone filter. "Add artifact" and "Edit" open a dialog with three tabs:

- Details: name, zone, period or dynasty, material, short description, facts shown after a correct answer, sources.
- Photos: upload JPEG, PNG or WebP up to 5 MB with required alt text, set the cover, delete (which also removes the file from Cloudinary).
- Accepted answers: English and Arabic names (Arabic shown right to left), add and remove, Save answers, and a "Test an answer" box that returns Correct, Close or Wrong from the server.

States. Loading: row skeletons; "Uploading..." and "Saving..." on buttons. Empty: "No artifacts yet" with "Add the first one", or "No artifacts match" with "Try another name or zone". No photos: "No photos yet. The cover photo appears on the trail and after a correct answer." Error: field errors under inputs; upload errors "That photo is larger than 5 MB" or "That file is not a JPEG, PNG or WebP image"; delete of an artifact in use shows "It is used in a trail. Remove it from every trail first."

---

## 12. Trails `/staff/:museumId/quests`

Curator and super admin. The tab says "Trails"; the route keeps the code name `quests` (MD 7, page 12).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  Dashboard                            Sara ▾ │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark band ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ CURATOR WORKSPACE                                                                            ║ │
│ ║ [ Grand Egyptian Museum        ▾ ]   museum selector                                         ║ │
│ ║                                                                                              ║ │
│ ║ Overview   Visitor activity   Artifacts   Trails   Reports                                   ║ │
│ ║                                           ‾‾‾‾‾‾                                             ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│ TRAILS                                                                      [ + Create a trail ] │
│ Build a trail from your artifacts, write a riddle for each stop, set the walking                 │
│ order and publish it.                                                                            │
│                                                                                                  │
│ (All) (Published) (Draft)                                                                        │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ Trail                        Status       Steps   Started   Updated   Actions                │ │
│ │ ──────────────────────────────────────────────────────────────────────────────────────────── │ │
│ │ Welcome to the GEM           Published    5       ###       <date>    [ Edit ]               │ │
│ │ Kings on the Stairs          Published    15      ###       <date>    [ Edit ]               │ │
│ │ Galleries and the Boy King   Published    6       ###       <date>    [ Edit ]               │ │
│ │ New trail                    Draft        2       0         <date>    [ Edit ] [ Delete ]    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│ Drafts that no visitor has started can be deleted.                                               │
│                                                                                                  │
│          ┌─ modal: Trail builder ─────────────────────────────────────────┐                      │
│          │ DETAILS AND BADGE                                              │                      │
│          │ Title [ New trail                                 ]            │                      │
│          │ Description [ ...                                 ]            │                      │
│          │ Badge name [ ........ ]  (◎) [ Upload image ]                  │                      │
│          │                                [ Save details ]                │                      │
│          │ ────────────────────────────────────────────────────────────── │                      │
│          │ STEPS, IN WALKING ORDER                                        │                      │
│          │ ┌───────────────────────────────────────────────────────┐      │                      │
│          │ │ ⠿ 1  [ The Hanging Obelisk          ▾ ]  [↑][↓][×]  │        │                      │
│          │ │ Riddle (20-600)  [ Most of my kind stand on ...    ]  │      │                      │
│          │ │ Hint (5-200)     [ I'm a tall, pointed stone ...   ]  │      │                      │
│          │ │ Next-location clue [ (empty: next step's zone)     ]  │      │                      │
│          │ └───────────────────────────────────────────────────────┘      │                      │
│          │ ┌───────────────────────────────────────────────────────┐      │                      │
│          │ │ ⠿ 2  [ Ramesses II                  ▾ ]  [↑][↓][×]  │        │                      │
│          │ │ ...                                                   │      │                      │
│          │ └───────────────────────────────────────────────────────┘      │                      │
│          │ [ + Add step ]                             [ Save steps ]      │                      │
│          │ ────────────────────────────────────────────────────────────── │                      │
│          │ Not ready to publish yet:                                      │                      │
│          │  - A trail needs at least 3 steps.                             │                      │
│          │  - (one line per missing item)                                 │                      │
│          │                        [ Publish ] (disabled)  ( Unpublish )   │                      │
│          └────────────────────────────────────────────────────────────────┘                      │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark band ══════════════════╗ │
│ ║ CURATOR WORKSPACE            ║ │
│ ║ [ Grand Egyptian Museum  ▾ ] ║ │
│ ║ ‹Trails›  more →             ║ │
│ ╚══════════════════════════════╝ │
│ TRAILS              [ + Create ] │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ Welcome to the GEM           │ │
│ │ Published · 5 steps · ###    │ │
│ │ [ Edit ]                     │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ New trail                    │ │
│ │ Draft · 2 steps              │ │
│ │ [ Edit ] [ Delete ]          │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Builder: full-screen sheet   │ │
│ │ ⠿ 1 [ Hanging Obelisk ▾ ]    │ │
│ │    [↑] [↓] [×]               │ │
│ │    Riddle [ ...          ]   │ │
│ │    Hint   [ ...          ]   │ │
│ │ [ + Add step ] [ Save ]      │ │
│ │ [ Publish ]                  │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. A list of trails with status, steps and how many visitors started each. "Create a trail" makes a draft with title, description and badge name; the builder then edits details and badge image, and the steps in walking order. Each step picks an artifact and has a riddle (20 to 600 characters), a hint (5 to 200) and an optional next-location clue. Steps reorder by dragging the handle or with the Move up and Move down buttons, which also work from the keyboard. Publish checks the rules (at least 3 steps, riddle and hint on every step, accepted answers on every artifact) and lists what is missing under "Not ready to publish yet". Unpublish is always available.

States. Loading: row skeletons, "Saving..." on buttons. Empty: "No trails here" with Create a trail; a trail with no steps says "No steps yet. A trail needs at least 3 to be published." Error: if visitors are part-way through a published trail, saving a reordered or shortened step list shows "Visitors are part-way through this trail, so its steps can't be reordered or removed. You can still edit riddles and hints." Delete is offered only for drafts no visitor has started.

---

## 13. Reports `/staff/:museumId/reports`

Curator and super admin (MD 7, page 13).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  Dashboard                            Sara ▾ │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark band ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ CURATOR WORKSPACE                                                                            ║ │
│ ║ [ Grand Egyptian Museum        ▾ ]   museum selector                                         ║ │
│ ║                                                                                              ║ │
│ ║ Overview   Visitor activity   Artifacts   Trails   Reports                                   ║ │
│ ║                                                    ‾‾‾‾‾‾‾                                   ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│ REPORTS                                                                                          │
│ Engagement for any date range: the dashboard numbers, top artifacts, hardest                     │
│ steps and completion rate.                                                                       │
│                                                                                                  │
│ ┌────────────────────────────────┐    ┌──────────────────────────────────────────────┐           │
│ │ REQUEST A REPORT               │    │ ALL REPORTS   (All) (Daily) (Requested)      │           │
│ │ From  [ 2026-11-01 ]           │    │ ──────────────────────────────────────────── │           │
│ │ To    [ 2026-11-30 ]           │    │ <from> to <to>   Requested  ● Ready          │           │
│ │ Up to 366 days. A daily report │    │                     [ Open ] [ CSV ]         │           │
│ │ for yesterday is also built    │    │ <date>           Daily      ● Ready          │           │
│ │ every morning at 07:00 Cairo   │    │                     [ Open ] [ CSV ]         │           │
│ │ time.                          │    │ <from> to <to>   Requested  ◌ Building       │           │
│ │                                │    │ <from> to <to>   Requested  ✕ Failed         │           │
│ │ [       Build report       ]   │    │                                              │           │
│ └────────────────────────────────┘    │         ‹ Previous [1] 2 Next ›              │           │
│                                       └──────────────────────────────────────────────┘           │
│                                                                                                  │
│        ┌─ modal: report view ───────────────────────────────────────────────┐                    │
│        │ ENGAGEMENT REPORT · Grand Egyptian Museum · <from> to <to>         │                    │
│        │ Riddle opens ###  Correct ###  Active visitors ###  Completion ##% │                    │
│        │ Top artifacts: 1. ... 2. ... 3. ...                                │                    │
│        │ Hardest steps: step, wrong answers, hint rate, drop-off            │                    │
│        │                                     [ Download CSV ]  [ Close ]    │                    │
│        └────────────────────────────────────────────────────────────────────┘                    │
│                                                                                                  │
│ toast when the job finishes: "Report ready" (or "A report failed")                               │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark band ══════════════════╗ │
│ ║ CURATOR WORKSPACE            ║ │
│ ║ [ Grand Egyptian Museum  ▾ ] ║ │
│ ║ ‹Reports›  more →            ║ │
│ ╚══════════════════════════════╝ │
│ REPORTS                          │
│ ┌─ Request a report ───────────┐ │
│ │ From [ date ]  To [ date ]   │ │
│ │ [      Build report      ]   │ │
│ └──────────────────────────────┘ │
│ (All) (Daily) (Requested)        │
│ ┌──────────────────────────────┐ │
│ │ <from> to <to> · Requested   │ │
│ │ ● Ready    [ Open ] [ CSV ]  │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ <date> · Daily               │ │
│ │ ◌ Building                   │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. "Request a report" takes From and To dates, validated as they change (both required, From not after To, at most 366 days). Build report returns at once and the new row shows "Queued", then "Building". When the background job finishes, a "Report ready" toast arrives over WebSocket and the row turns Ready. The list mixes daily (07:00 Cairo) and requested reports, filters by type and pages on the server. Open shows the report view; CSV downloads it.

States. Loading: row skeletons, "Requesting..." on the button. Empty: "No reports yet. Request one on the left, or wait for tomorrow morning's daily report." Error: a failed job shows the Failed status and a "A report failed" toast; CSV is only offered for Ready reports.

---

## 14. Platform `/admin`

Super admin only. First tab of the admin workspace (MD 7, page 14).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  Museum tools  Platform              Admin ▾ │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark band ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ SUPER ADMIN                                                                                  ║ │
│ ║ MuseQuest platform                                                                           ║ │
│ ║                                                                                              ║ │
│ ║ Platform   Users   Museums                                                                   ║ │
│ ║ ‾‾‾‾‾‾‾‾                                                                                     ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│ PLATFORM                                                                                         │
│ Totals across every museum, sign-ups, solved steps and the job queue.                            │
│                                                                                                  │
│ ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐         │
│ │ Museums   │  │ Visitors  │  │ Curators  │  │ Published │  │ Solved    │  │ Completed │         │
│ │ ####      │  │ ####      │  │ ####      │  │ ####      │  │ ####      │  │ ####      │         │
│ └───────────┘  └───────────┘  └───────────┘  └───────────┘  └───────────┘  └───────────┘         │
│                                                                                                  │
│ ┌─ New sign-ups per day (30 days) ──────┐  ┌─ Steps solved per day ────────────────┐             │
│ │ ▁▂▂▃▅▃▂▄▆▅▃▂▃▅▇▅▃▂▄▅                  │  │ ▂▃▅▃▂▄▆▅▃▂▃▅▇▅▃▂▄▅▆▄                  │             │
│ │ x: day  y: sign-ups                   │  │ x: day  y: steps                      │             │
│ │                                       │  │                                       │             │
│ │ ( View as table )                     │  │ ( View as table )                     │             │
│ └───────────────────────────────────────┘  └───────────────────────────────────────┘             │
│                                                                                                  │
│ ┌─ Background jobs  (•) live ──────────────────────────────────────────────────────────────────┐ │
│ │ Jobs per queue and state                                                                     │ │
│ │ Queue             Waiting  Running  Retrying  Done  Failed                                   │ │
│ │ daily-report         0        0        0       ##     0                                      │ │
│ │ report-generate      0        1        0       ##     1                                      │ │
│ │                                                                                              │ │
│ │ Last 10 jobs                                                                                 │ │
│ │ Queue            State      Created   Duration  Actions                                      │ │
│ │ report-generate  Failed     <time>    1.2 s     [ Retry ]                                    │ │
│ │ daily-report     Done       07:00     0.8 s                                                  │ │
│ │ ...                                                                                          │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark band ══════════════════╗ │
│ ║ SUPER ADMIN                  ║ │
│ ║ MuseQuest platform           ║ │
│ ║ ‹Platform›  Users  Museums   ║ │
│ ╚══════════════════════════════╝ │
│ PLATFORM                         │
│ ┌─────────────┐  ┌─────────────┐ │
│ │ Museums ##  │  │ Visitors ## │ │
│ └─────────────┘  └─────────────┘ │
│ (six stat cards, two per row)    │
│ ┌─ Sign-ups per day ───────────┐ │
│ │ ▁▂▃▅▃▂▄▆▅▃▂▃▅▇               │ │
│ │ ( View as table )            │ │
│ └──────────────────────────────┘ │
│ ┌─ Background jobs ────────────┐ │
│ │ report-generate  Failed      │ │
│ │ <time> · 1.2 s  [ Retry ]    │ │
│ │ daily-report     Done        │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. Six totals across all museums, two charts (sign-ups per day over 30 days, steps solved per day), and the background jobs panel: counts per queue and state for `daily-report` and `report-generate`, and the last 10 jobs with state, created time and duration. Failed jobs have Retry. The panel updates live from the `admin` room.

States. Loading: card, chart and table skeletons. Empty: "No jobs have run yet." Error: Retry per section; a failed retry shows "Retry failed".

---

## 15. Users `/admin/users`

Super admin only (MD 7, page 15).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  Museum tools  Platform              Admin ▾ │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark band ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ SUPER ADMIN                                                                                  ║ │
│ ║ MuseQuest platform                                                                           ║ │
│ ║                                                                                              ║ │
│ ║ Platform   Users   Museums                                                                   ║ │
│ ║            ‾‾‾‾‾                                                                             ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│ USERS                                                                 [ + Create staff account ] │
│ Everyone with an account. Change roles, deactivate accounts and create staff.                    │
│                                                                                                  │
│ [ Search name or email      ]  [ Any role      ▾ ]  [ Any status    ▾ ]                          │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ Name ▲     Email               Role         Status       Joined   Actions                    │ │
│ │ ──────────────────────────────────────────────────────────────────────────────────────────── │ │
│ │ Mona       mona@example.com    [Visitor ▾]  Active       <date>   [ Deactivate ]             │ │
│ │ Sara       sara@example.com    [Curator ▾]  Active       <date>   [ Deactivate ]             │ │
│ │ Omar       omar@example.com    [Visitor ▾]  Deactivated  <date>   [ Reactivate ]             │ │
│ │ You        admin@example.com   Super admin  Active       <date>   (own row locked)           │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│ Showing 1-20 of ###                                                ‹ Previous  [1]  2  3  Next › │
│                                                                                                  │
│ ┌─ confirm dialog ─────────────────────────┐  ┌─ modal ────────────────────────────┐             │
│ │ CHANGE ROLE?                             │  │ CREATE A STAFF ACCOUNT             │             │
│ │ Sara becomes a Super admin. Their open   │  │ Display name [ ............. ]     │             │
│ │ sessions are signed out.                 │  │ Email [ .................... ]     │             │
│ │                ( Cancel )  [ Confirm ]   │  │ Temporary password [ ....... ]     │             │
│ └──────────────────────────────────────────┘  │ Role ( ) Curator  ( ) Super admin  │             │
│                                               │ Museums this curator runs          │             │
│                                               │ [x] Grand Egyptian Museum          │             │
│                                               │ [ ] Egyptian Museum, Tahrir        │             │
│                                               │               [ Create account ]   │             │
│                                               └────────────────────────────────────┘             │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark band ══════════════════╗ │
│ ║ SUPER ADMIN                  ║ │
│ ║ MuseQuest platform           ║ │
│ ║ Platform  ‹Users›  Museums   ║ │
│ ╚══════════════════════════════╝ │
│ USERS                [ + Staff ] │
│ [ Search name or email       ]   │
│ [ Any role ▾ ][ Any status ▾ ]   │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ Sara · Curator · Active      │ │
│ │ sara@example.com             │ │
│ │ [ Role ▾ ]  [ Deactivate ]   │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Omar · Visitor · Deactivated │ │
│ │ [ Role ▾ ]  [ Reactivate ]   │ │
│ └──────────────────────────────┘ │
│          ‹  [1] 2 3  ›           │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. Search by name or email, filter by role and status, 20 per page. Changing a role or deactivating opens a confirm dialog; both sign the user out of open sessions. "Create staff account" opens a form with display name, email, temporary password, role (curator or super admin) and the museums a curator runs. The signed-in admin's own row cannot change role or be deactivated.

States. Loading: row skeletons. Empty: "No users match" with "Try another name or clear the filters". Error: "An account with this email already exists" in the create form; "Change failed" or "Could not change the status" toasts on other failures.

---

## 16. Museums management `/admin/museums`

Super admin only. The tab says "Museums" (MD 7, page 16).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  Museum tools  Platform              Admin ▾ │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│ ╔═ dark band ══════════════════════════════════════════════════════════════════════════════════╗ │
│ ║ SUPER ADMIN                                                                                  ║ │
│ ║ MuseQuest platform                                                                           ║ │
│ ║                                                                                              ║ │
│ ║ Platform   Users   Museums                                                                   ║ │
│ ║                    ‾‾‾‾‾‾‾                                                                   ║ │
│ ╚══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│                                                                                                  │
│ MUSEUMS                                                                         [ + Add museum ] │
│ Add museums, edit their details and cover photo, and choose who curates each                     │
│ one. Inactive museums are hidden from visitors.                                                  │
│                                                                                                  │
│ [ Search by name            ]  [ All cities     ▾ ]                                              │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ Museum                     City     Curators        Trails   Status     Actions              │ │
│ │ ──────────────────────────────────────────────────────────────────────────────────────────── │ │
│ │ Grand Egyptian Museum      Giza     Sara            3        Active     [ Edit ]             │ │
│ │ Egyptian Museum, Tahrir    Cairo    Sara            1        Active     [ Edit ]             │ │
│ │ Museum name                City     None            0        Inactive   [ Edit ]             │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│                                     ‹ Previous  [1]  Next ›                                      │
│                                                                                                  │
│             ┌─ modal: Edit museum ─────────────────────────────────────┐                         │
│             │ Name [ Grand Egyptian Museum            ]                │                         │
│             │ Slug [ grand-egyptian-museum            ] (from name)    │                         │
│             │ City [ Giza          ]   [x] Active                      │                         │
│             │ Description [ ...                                   ]    │                         │
│             │                                     [ Save museum ]      │                         │
│             │ ──────────────────────────────────────────────────────── │                         │
│             │ Cover photo   ░░░░░░░░   [ Upload cover ]                │                         │
│             │ ──────────────────────────────────────────────────────── │                         │
│             │ Curators who run this museum                             │                         │
│             │ [x] Sara    [ ] Karim    [ ] Hana                        │                         │
│             │                                   [ Save curators ]      │                         │
│             └──────────────────────────────────────────────────────────┘                         │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│ ╔═ dark band ══════════════════╗ │
│ ║ SUPER ADMIN                  ║ │
│ ║ MuseQuest platform           ║ │
│ ║ Platform  Users  ‹Museums›   ║ │
│ ╚══════════════════════════════╝ │
│ MUSEUMS                [ + Add ] │
│ [ Search by name             ]   │
│ [ All cities              ▾ ]    │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ Grand Egyptian Museum        │ │
│ │ Giza · Sara · 3 trails       │ │
│ │ Active            [ Edit ]   │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Museum name                  │ │
│ │ City · None · 0 trails       │ │
│ │ Inactive          [ Edit ]   │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. All museums, including inactive ones, with search, city filter and pagination. "Add museum" and "Edit" open a dialog: name, slug (filled from the name, editable), city, description, active flag, cover photo upload, and the curators who run the museum (only curator accounts are listed). Inactive museums disappear from the public directory.

States. Loading: row skeletons, "Uploading..." on the cover button. Empty: "No museums match" with "Clear the filters or add a museum"; "No cover yet"; "No curator accounts yet. Create one on the Users page." Error: "Another museum already uses this slug." under the slug field; upload errors as on the Artifacts page.

---

## 17. Not found `*`

Any URL that matches no route (MD 7, page 17).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard                   Sign in  ( Start a trail ) │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│                                                                                                  │
│                                                                                                  │
│                                               404                                                │
│                                                                                                  │
│                                  THIS ROOM ISN'T ON ANY TRAIL.                                   │
│                                                                                                  │
│                    The link is old or mistyped, or the page has moved. Start                     │
│                            again from the home page or pick a museum.                            │
│                                                                                                  │
│                               [ Go to Home ]   ( Browse museums )                                │
│                                                                                                  │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest                  ≡ │
│ ──────────────────────────────── │
│                                  │
│               404                │
│ THIS ROOM ISN'T ON ANY TRAIL.    │
│                                  │
│ The link is old or mistyped, or  │
│ the page has moved.              │
│                                  │
│ [        Go to Home        ]     │
│ (      Browse museums      )     │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. A short message and two ways out: Home and Museums. The browser title is "Page not found".

States. This page loads no data, so it has no loading, empty or error state.

## 18. Scan `/scan/:artifactId`

Visitors only. The page a printed artifact QR code opens (added with the QR codes; SRS page 18).

### Desktop

```text
┌─ desktop 1440 ───────────────────────────────────────────────────────────────────────────────────┐
│ (◆) MuseQuest    Museums  How it works  Leaderboard  My quests                            Omar ▾ │
│ ──────────────────────────────────────────────────────────────────────────────────────────────── │
│                                                                                                  │
│                                                                                                  │
│                                        ┌──────────┐                                              │
│                                        │   lock   │   icon (QR, flag or lock)                    │
│                                        └──────────┘                                              │
│                                                                                                  │
│                                        NOT THIS ONE YET                                          │
│                                                                                                  │
│                This object comes later in "Faces of the First Kings". Solve the                  │
│                        steps before it first. Your next stop: Grand Staircase.                   │
│                                                                                                  │
│                                        [ Open the trail ]                                        │
│                                                                                                  │
│                                                                                                  │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ footer, cream background, same as on Home                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─ mobile 375 ─────────────────────┐
│ (◆) MuseQuest               ◯  ≡ │
│ ──────────────────────────────── │
│                                  │
│           ┌────────┐             │
│           │  lock  │             │
│           └────────┘             │
│ NOT THIS ONE YET                 │
│                                  │
│ This object comes later in       │
│ "Faces of the First Kings".       │
│ Solve the steps before it        │
│ first. Your next stop: Grand     │
│ Staircase.                       │
│                                  │
│ [      Open the trail      ]     │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ cream footer, as on Home     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Main interaction. The visitor scans the QR code beside an object with the phone's own camera, and the link opens this page. If that object is the open step of their trail (or the first step of a trail not started, which the scan starts), the page goes straight to the Riddle page without showing anything. Otherwise it explains where to go:

- "Not this one yet": a later object of a trail in progress, with the zone of the next stop.
- "Trail started": a later object of a trail the scan just started, with the zone of the first stop.
- "This code isn't on a trail": the object is on no published trail, with a link back to My quests.

States. Loading shows "Opening the riddle" placeholders. A signed-out visitor is sent to Sign in and comes back here afterwards. Other errors show the standard error block with Retry.
