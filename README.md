# SwipeHire

**SwipeHire** is a Tinder-style job discovery platform paired with a career-readiness engine. Job seekers swipe right to match, up to save, and left to pass on scored roles—while tracking skill gaps across saved roles, completing a personalized 30/60/90-day roadmap, and chatting with a context-aware Gemini AI Copilot.

- **Live Demo URL**: _Add your deployed Vercel URL here after deploying (e.g. `https://swipe-hire.vercel.app`)_
- **Walkthrough**: See [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) for a 2-minute presentation path.

---

## Screenshots / Preview

_Add screenshots or a screen-recording GIF of `/`, `/swipe`, `/dashboard`, and the AI Copilot here after running `npm run dev`._

---

## Tech Stack

- **Framework**: Next.js 14 (App Router), React 18, TypeScript (`strict: true`)
- **Styling & Motion**: Tailwind CSS, CSS design tokens (dark/light mode), Framer Motion, Lucide Icons
- **Forms & Validation**: `react-hook-form`, `zod`, `@hookform/resolvers`
- **Backend & Auth**: Supabase (PostgreSQL, Row Level Security, Supabase Auth, Private Storage) + offline Mock Data mode
- **Live Job Feeds**: Key-free public APIs — Arbeitnow, Remotive, Jobicy, and The Muse
- **AI**: Google Gemini via `@google/genai` (streaming responses + structured roadmap JSON)
- **Testing & CI**: Vitest, React Testing Library, Playwright, GitHub Actions

---

## Architecture Diagram

```mermaid
flowchart TD
  subgraph Entry["Entry & Navigation"]
    Landing["Landing Page (app/page.tsx)"]
    Shell["Application Shell (app/layout.tsx)"]
    Nav["Navigation (components/layout/Navigation.tsx)"]
    Onboarding["Onboarding (app/onboarding/page.tsx)"]
    Auth["Auth Pages (login, signup, forgot-password)"]
  end

  subgraph Readiness["Career Readiness"]
    Copilot["AI Copilot (components/chat/AICopilot.tsx)"]
    Dashboard["Readiness Dashboard (app/dashboard/page.tsx)"]
    Roadmap["Roadmap Timeline (components/dashboard/RoadmapTimeline.tsx)"]
    Profile["Profile Editor (app/profile/page.tsx)"]
  end

  subgraph Discovery["Job Discovery"]
    Swipe["Job Swipe (app/swipe/page.tsx)"]
    MatchScore["Match Scoring (lib/matchScore.ts)"]
    CardStack["Card Stack (components/cards/CardStack.tsx)"]
    SwipeCard["Swipe Card (components/cards/SwipeCard.tsx)"]
    Matches["Matches Page (app/matches/page.tsx)"]
    Saved["Saved Jobs (app/saved/page.tsx)"]
  end

  subgraph Shared["Shared UI & Data Layer"]
    UI["Button, Badge & UI Primitives (components/ui/)"]
    DataLayer["DataService & AppStateContext (lib/data/, lib/store/)"]
    MockData["Mock Data & Seeders (lib/mockData.ts)"]
    Types["Domain Types (types/index.ts)"]
  end

  Shell --> Nav
  Shell --> Copilot
  Swipe --> MatchScore
  Swipe --> CardStack
  CardStack --> SwipeCard
  Dashboard --> Roadmap
  Landing --> UI
  Auth --> UI
  Onboarding --> DataLayer
  Swipe --> DataLayer
  Matches --> DataLayer
  Saved --> DataLayer
  Dashboard --> DataLayer
  Profile --> DataLayer
  DataLayer --> MockData
  MockData --> Types
  MatchScore --> Types
```

---

## Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/Sam8-s/SWIPE_HIRE.git
cd SWIPE_HIRE
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_DATA_MODE` | Optional | `"supabase"` or `"mock"` (defaults to `"supabase"` when Supabase keys are set, else `"mock"`). |
| `NEXT_PUBLIC_SUPABASE_URL` | For Supabase | Supabase Project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For Supabase | Supabase public anon key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Supabase service role key (used only in API routes, ingestion, and seed scripts). |
| `GEMINI_API_KEY` | Optional | Google AI Studio API key. Without it, Copilot runs cleanly in **Demo mode**. |
| `GEMINI_MODEL` | Optional | Flash model name configured in Google AI Studio (not hardcoded in source). |
| `CRON_SECRET` | For Ingest API | Bearer token protecting `/api/cron/ingest`. |
| `ADMIN_EMAIL` | Optional | Owner email allowed to view `/admin/ingestion`. |

### 3. Setup Supabase Schema (for `supabase` mode)

1. Open your Supabase Dashboard → **SQL Editor** and run:
   - [supabase/migrations/0001_init.sql](./supabase/migrations/0001_init.sql)
   - [supabase/migrations/0002_hardening.sql](./supabase/migrations/0002_hardening.sql)
2. Under **Authentication → URL Configuration**, add `http://localhost:3000/auth/callback` (and your production callback URL) to **Redirect URLs**.
3. Seed sample jobs and a demo account:
   ```bash
   npm run seed
   ```
4. Ingest live jobs from Arbeitnow, Remotive, Jobicy, and The Muse:
   ```bash
   npm run ingest
   ```

### 4. Run Locally

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `npm test` | Run Vitest unit & component tests |
| `npm run test:e2e` | Run Playwright end-to-end user journey test |
| `npm run seed` | Seed Supabase `jobs` and demo user profile |
| `npm run ingest` | Run live job ingestion from the 4 public APIs |

---

## Folder Structure

```text
app/
  layout.tsx                  # Application shell (Theme, AppState, Nav, lazy AICopilot)
  page.tsx                    # Landing page
  (auth)/                     # login, signup, forgot-password, error/loading boundaries
  onboarding/page.tsx         # 6-step resumable onboarding wizard
  swipe/page.tsx              # Scored job deck, filters, match celebration modal
  matches/page.tsx            # Matches list, status tabs, detail drawer
  saved/page.tsx              # Saved jobs list, sort, move-to-matches
  dashboard/page.tsx          # Readiness ring, skill gap chart, roadmap timeline
  profile/page.tsx            # React Hook Form + Zod profile editor & account deletion
  admin/ingestion/page.tsx    # Owner-only ingestion run monitor
  privacy/page.tsx            # Privacy policy
  terms/page.tsx              # Terms of service
  sources/page.tsx            # Job provider attribution
  api/
    copilot/route.ts          # Server-only Gemini streaming & structured roadmap endpoint
    jobs/route.ts             # Personalized SQL-paginated job scoring endpoint
    cron/ingest/route.ts      # CRON_SECRET-protected live ingestion endpoint
    account/route.ts          # Self-serve account & data deletion endpoint
    admin/ingestion/route.ts  # Ingestion runs & failure alerts API
components/
  cards/                      # CardStack, SwipeCard
  chat/                       # AICopilot, SafeMarkdown
  dashboard/                  # RoadmapTimeline, lazy SkillGapChart
  landing/                    # AnimatedSwipePreview
  layout/                     # Navigation
  ui/                         # Button, Badge, Card, Avatar, ProgressBar, EmptyState, Skeleton, Toast, OfflineBanner
lib/
  data/                       # DataService interface, MockDataService, SupabaseDataService, mappers
  jobs/                       # Normalizer, orchestrator, and 4 key-free providers
  supabase/                   # Browser, server/admin, and middleware clients
  store/                      # AppStateContext, ThemeContext
  matchScore.ts               # Pure weighted match calculator & alias normalizer
  readiness.ts                # Profile completeness, readiness report, gap roadmap generator
  mockData.ts                 # 32 mock jobs, 3 demo profiles, typed getters
types/
  index.ts                    # Unified Domain Types
  database.ts                 # Supabase schema types
supabase/migrations/          # SQL schema, RLS policies, storage bucket, and RPC
e2e/                          # Playwright E2E specs
```

---

## Deployment (Vercel)

1. Push this repository to GitHub.
2. Import the project in **Vercel** and configure all environment variables from `.env.example`.
3. Add `APP_URL` and `CRON_SECRET` to your GitHub repository Secrets so [.github/workflows/ingest.yml](./.github/workflows/ingest.yml) refreshes jobs every 6 hours (or configure Vercel Cron on `/api/cron/ingest`).
4. Add your deployed `https://<your-domain>/auth/callback` URL in Supabase Auth Redirect URLs, then update the **Live Demo URL** at the top of this README.

---

## Roadmap

- Resume PDF text parsing to auto-populate skills during onboarding
- Interview flashcard practice mode powered by AI Copilot
- Email digest notifications for high-scoring newly ingested roles

---

## Job Data Attribution

Live job listings are sourced from **Arbeitnow**, **Remotive**, **Jobicy**, and **The Muse**. Every card and detail view credits the source provider and links directly to the original posting. See `/sources` for full details.
