# SWIPE\_HIRE – Step-by-Step Completion Prompt for Antigravity

Repo: https://github.com/Sam8-s/SWIPE\_HIRE.git

How to use this doc: paste everything below the line "BEGIN PROMPT" into Antigravity as the task. Give it one phase at a time if the agent loses context. Each phase ends with acceptance criteria, so you can tell when it is truly done.

## Setup you must do yourself (before you run the prompt)

Antigravity cannot create accounts or API keys for you. Do these once, then paste the values into a `.env.local` file in the project root. Never commit that file, and add the same values to your hosting provider's environment settings when you deploy.

| Item | Why it is needed | Where to get it | Env variables |
| --- | --- | --- | --- |
| Supabase project (free) | Database, login, file storage | supabase.com, New project | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| Gemini API key (free tier) | AI Copilot, roadmap generation | aistudio.google.com, Get API key | `GEMINI_API_KEY`, `GEMINI_MODEL` |
| Cron secret | Protects the job-refresh endpoint | Any long random string you make up | `CRON_SECRET` |

Arbeitnow, Remotive, Jobicy and The Muse need no key.

1. Create the Supabase project and copy the three values from the project's API settings. The service role key is a secret: it must only be used in server code.
2. Create the Gemini key in Google AI Studio and pick a current Flash model name there for `GEMINI_MODEL`.

3. Create `.env.local` with all values. Ask the agent to generate a matching `.env.example` with empty values.
4. When the agent writes the SQL migration (Phase 2A), run it in the Supabase SQL Editor, or with the Supabase CLI. The agent should tell you exactly when.
5. For automatic job refresh (Phase 2B), add `CRON_SECRET` to your GitHub repository secrets (free GitHub Actions) or to your Vercel environment settings.

Free-tier limits and terms change. Check each provider's page before you launch publicly.

---

## BEGIN PROMPT

## 0. Role and goal

You are a senior full-stack engineer and product designer. Your job is to take the existing SWIPE\_HIRE repository and complete it into a polished, working, demo-ready product. SWIPE\_HIRE is a Tinder-style job discovery app (swipe right to save or apply, swipe left to pass) combined with a career-readiness layer (readiness dashboard, roadmap timeline, profile editor, and an AI Copilot).

The architecture below is the target. Every box is a file or module that must exist, work, and be connected exactly as the arrows describe.

## 1. Target architecture (source of truth)

**Entry and Navigation**

- Landing Page – `page.tsx` (visitor lands here)
- Application Shell – `layout.tsx` (renders Navigation and the AI Copilot)
- Navigation – `Navigation.tsx`
- Onboarding – `page.tsx`
- Authentication Pages – sign in / sign up

**Career Readiness**

- AI Copilot – `AICopilot.tsx` (rendered by the Application Shell)
- Readiness Dashboard – `page.tsx` (renders Roadmap Timeline)
- Roadmap Timeline
- Profile Editor – `page.tsx`

**Job Discovery**

- Job Swipe – `page.tsx` (calculates with Match Scoring, renders Card Stack)
- Match Scoring – `matchScore.ts`
- Card Stack – `CardStack.tsx` (renders Swipe Card)
- Swipe Card – `SwipeCard.tsx`
- Matches Page – `page.tsx`
- Saved Jobs – `page.tsx`

**Shared UI and Data**

- Button – `Button.tsx`
- Badge – `Badge.tsx`
- Mock Data – `mockData.ts` (uses Domain Types)
- Domain Types – shared TypeScript types used by every page, component and the data layer

**Dependency rules (from the diagram)**

- Pages and components use Button and Badge.
- Pages read from Mock Data.
- Everything that handles jobs, profiles, matches or roadmaps uses Domain Types.
- Job Swipe calls Match Scoring and renders Card Stack; Card Stack renders Swipe Card.
- Readiness Dashboard renders Roadmap Timeline.
- Application Shell renders Navigation and AI Copilot.

## 2. Ground rules for the agent

1. Do not rewrite from scratch. Audit what exists, keep what works, and fill the gaps.
2. Use the stack already in the repo (expected: Next.js App Router, React, TypeScript, Tailwind CSS). Do not introduce a new framework. Check `package.json` first and state what you found.
3. TypeScript strict mode, no `any`, no unused code, no console errors or warnings.
4. Every page must be responsive (mobile-first, usable at 360px wide, fine on desktop) and keyboard accessible.
5. All data must come through one DataService interface (Supabase in production, Mock Data as seed and offline fallback). Components must never hard-code job data or call Supabase or job APIs directly. Read each external API's current documentation and terms before coding against it, because free tiers change.
6. Commit after each phase with a clear message. Run `npm run lint`, `npm run build` and fix everything before moving on.
7. At the end of each phase, report: what was done, files changed, what is still missing.

## 3. Phase 0 – Audit and setup

1. Clone the repo, install dependencies, run `npm run dev`, and open every route.
2. Produce a checklist table: each box in the architecture above, with columns Exists (yes/no), Works (yes/no), Problems.
3. List broken imports, missing files, dead code, type errors and lint errors.
4. Make sure these exist: `README.md`, `.env.example`, `.gitignore` (with `node_modules`, `.next`, `.env*`), and a clean folder structure such as:

```
app/
  layout.tsx            (Application Shell)
  page.tsx              (Landing)
  onboarding/page.tsx
  (auth)/login/page.tsx
  (auth)/signup/page.tsx
  swipe/page.tsx        (Job Swipe)
  matches/page.tsx
  saved/page.tsx
  dashboard/page.tsx    (Readiness Dashboard)
  profile/page.tsx      (Profile Editor)
components/
  Navigation.tsx
  AICopilot.tsx
  CardStack.tsx
  SwipeCard.tsx
  RoadmapTimeline.tsx
  ui/Button.tsx
  ui/Badge.tsx
lib/
  matchScore.ts
  mockData.ts
types/
  index.ts              (Domain Types)
```

Adjust to what already exists; do not move files without a reason.

Acceptance: audit table delivered, project builds, no unresolved blockers.

## 4. Phase 1 – Domain Types (foundation)

Create or complete `types/index.ts` so every other file depends on it. Define at least:

- `Job`: id, title, company, logoUrl, location, workMode (remote / hybrid / onsite), employmentType, salaryMin, salaryMax, currency, description, requirements, requiredSkills (string array), niceToHaveSkills, experienceLevel, postedAt, tags.
- `UserProfile`: id, name, email, avatarUrl, headline, bio, location, education (array), experience (array), skills (array of skill + level), targetRoles, preferredWorkMode, expectedSalary, resumeUrl, links.
- `Skill`, `Education`, `Experience`.
- `SwipeAction`: 'like' | 'pass' | 'save'.
- `SwipeRecord`: jobId, action, timestamp.
- `Match`: id, job, score, status (matched / applied / interview / offer / rejected), matchedAt.
- `MatchScoreResult`: total score 0–100, breakdown (skills, experience, location, salary, workMode), matchedSkills, missingSkills.
- `ReadinessReport`: overall score, per-category scores, strengths, gaps.
- `RoadmapStep`: id, title, description, category, status (todo / in-progress / done), estimatedWeeks, resources (links), relatedSkill.
- `CopilotMessage`: id, role ('user' | 'assistant'), content, createdAt.

Acceptance: all types exported from one place; no component or page defines its own ad-hoc job or profile shape.

## 5. Phase 2 – Mock Data layer

Complete `lib/mockData.ts`:

1. At least 30 realistic jobs across varied roles (frontend, backend, data, design, product, DevOps, ML), levels (intern to senior), locations and work modes, with real-looking skill lists and salary ranges.
2. One default `UserProfile` plus 2 alternate demo profiles.
3. Seed `Match` records, saved jobs, a sample `ReadinessReport`, and a sample roadmap of 8–12 `RoadmapStep` items.
4. Export typed getter functions (`getJobs`, `getJobById`, `getProfile`, `getMatches`, `getSavedJobs`, `getRoadmap`, `getReadiness`) instead of raw arrays, so swapping to a real API later only touches this file.
5. Add a small state layer (React Context or Zustand, whichever the repo already uses; otherwise Context) that stores swipe history, saved jobs, matches and profile, persisted to `localStorage` with safe SSR handling.

Acceptance: every page reads data only through these functions; all data is typed with Domain Types.

## 5A. Phase 2A – Database and authentication (Supabase)

The owner has created a Supabase project and put `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.

1. Install `@supabase/supabase-js` and `@supabase/ssr`. Create browser, server and middleware clients in `lib/supabase/`. The service role key may only be used in server code (route handlers, cron, scripts).
2. Write `supabase/migrations/0001_init.sql` with these tables:
   - `profiles`: id (references auth.users), name, headline, bio, location, skills (jsonb), education (jsonb), experience (jsonb), target\_roles (text array), preferred\_work\_mode, expected\_salary, resume\_url, onboarding\_complete, created\_at, updated\_at.
   - `jobs`: id, source, source\_id (unique together), title, company, company\_logo\_url, location, country, work\_mode, employment\_type, salary\_min, salary\_max, currency, description, required\_skills (text array), tags (text array), experience\_level, apply\_url, posted\_at, fetched\_at, last\_seen\_at, is\_active, raw (jsonb).
   - `swipes`: user\_id, job\_id, action, created\_at (unique on user\_id + job\_id).
   - `matches`: id, user\_id, job\_id, score, score\_breakdown (jsonb), status, matched\_at (unique on user\_id + job\_id).
   - `saved_jobs`: user\_id, job\_id, created\_at.
   - `roadmap_steps`: id, user\_id, title, description, category, status, estimated\_weeks, resources (jsonb), related\_skill, sort\_order.
   - `copilot_messages`: id, user\_id, role, content, context (jsonb), created\_at.
   - `ingestion_runs`: id, provider, started\_at, finished\_at, fetched, inserted, updated, error.
3. Row Level Security: enable it on every table. User-owned tables allow select, insert, update and delete only where `auth.uid() = user_id` (or `id` for profiles). `jobs` is readable by signed-in users and writable only by the service role.
4. Add a database trigger that creates a `profiles` row when a user signs up.
5. Replace the mock auth with Supabase Auth: email and password, magic link, and Google sign-in (the owner enables Google in the Supabase dashboard). Keep the existing Authentication Pages UI. Protect app routes in `middleware.ts`.
6. Create a `DataService` interface in `lib/data/` with two implementations, `SupabaseDataService` and `MockDataService`, selected by `NEXT_PUBLIC_DATA_MODE` (`supabase` or `mock`). Every page and component uses only this interface. `mockData.ts` stays as seed data and an offline fallback.
7. Add `scripts/seed.ts` that loads the mock jobs and a demo profile into Supabase.
8. Generate TypeScript types from the schema and map them to the Domain Types in one mapper file, so the rest of the app never sees raw database rows.
9. Optional: a private Supabase Storage bucket `resumes` for the Profile Editor's resume upload, with a policy that lets users read and write only their own folder.

Acceptance: a new user can sign up, finish onboarding, swipe, save, match and edit the profile, then sign in on another device and see the same data. Another user's data is never visible (test this with two accounts).

## 5B. Phase 2B – Live job ingestion (free APIs)

Goal: keep the `jobs` table fresh with real listings, with no paid service. Jobs are fetched on the server on a schedule and stored in Supabase. The browser never calls the job APIs directly.

| Provider | Key needed | Notes |
| --- | --- | --- |
| Arbeitnow | No | Free public job board API, paginated, refreshed hourly. Strong on tech and Europe, includes remote roles. Link back to the listing. |
| Remotive | No | Remote tech jobs. Data is delayed about 24 hours and only a few calls a day are advised, so cache it. Credit and link back are required, and listings must not be reposted to other job boards. |
| Jobicy | No | Remote jobs, with salary on many listings. |
| The Muse | No | Mostly US companies and jobs. |


Build the following:

1. One provider adapter per source in `lib/jobs/providers/` (`arbeitnow.ts`, `remotive.ts`, `jobicy.ts`, `muse.ts`). All four are key-free public APIs; do not add Adzuna or Jooble. Each exports a function that returns normalized jobs. Verify each endpoint, parameters and terms in the provider's current documentation first.
2. A normalizer that maps every provider's response to the `Job` Domain Type: strip HTML from descriptions, parse salary and currency, detect work mode (remote, hybrid, onsite), map experience level, and extract skills (a keyword dictionary built from provider tags and description text; optionally Gemini in batches, with a hard daily call cap).
3. De-duplication: unique on (source, source\_id), plus a hash of normalized title, company and location to catch the same job from two providers.
4. Upsert into `jobs`, set `last_seen_at`, and mark jobs `is_active = false` when not seen for 30 days. Never delete jobs that users have swiped, saved or matched.
5. Log every run in `ingestion_runs` (provider, counts, error). One failing provider must not stop the others. Back off on HTTP 429 and on errors.
6. A route `app/api/cron/ingest/route.ts` that requires the header `Authorization: Bearer <CRON_SECRET>`, plus an `npm run ingest` script for manual runs.
7. A schedule: a GitHub Actions workflow (`.github/workflows/ingest.yml`) that calls the route every 6 hours, and a note on how to use Vercel Cron instead. Respect each provider's limits (for example, Remotive only a few times a day).
8. Personalized filtering: when a profile's target roles or location change, re-query and re-score the ingested `jobs` table in Supabase on the server so the deck updates immediately.
```[cite: 1]

---

### Change 3: `## 11. Phase 8 – AI Copilot (AICopilot.tsx)` *(Only if you picked Option 2 above)*

**Find Item 5:**
```markdown
Read `GEMINI_API_KEY` and `GEMINI_MODEL` from environment variables (do not hard-code a model name).
9. Attribution: every card and detail view shows the source name and links to the original posting. The Apply button opens `apply_url`.
10. Fallback: if ingestion fails or the table is empty, the deck falls back to Mock Data so the app never shows an empty swipe screen.

Acceptance: running `npm run ingest` fills `jobs` with at least 200 real, de-duplicated listings from at least three providers. Running it twice creates no duplicates. New jobs appear in Job Swipe for a user without a redeploy.

## 6. Phase 3 – Shared UI (Button, Badge, design system)

1. `Button.tsx`: variants (primary, secondary, ghost, danger), sizes (sm, md, lg), loading state, disabled state, icon support, `asChild` or `href` support, focus ring.
2. `Badge.tsx`: variants (neutral, success, warning, info, skill), sizes, optional icon.
3. Define design tokens in Tailwind config / CSS variables: colors (brand, surface, text, success, danger), spacing, radii, shadows, typography scale, dark mode support.
4. Add small shared pieces if missing: `Card`, `Avatar`, `ProgressBar`, `EmptyState`, `Skeleton`, `Toast`. Keep them in `components/ui`.

Acceptance: no page uses raw styled buttons or badges; all interactive elements have hover, focus and disabled states; passes basic contrast checks.

## 7. Phase 4 – Match Scoring (`matchScore.ts`)

Implement a pure, unit-testable function:

```
calculateMatchScore(profile: UserProfile, job: Job): MatchScoreResult
```

1. Weighted score out of 100, for example skills 45%, experience level 20%, role fit 15%, location / work mode 10%, salary 10%. Make the weights a named constant.
2. Skill matching must be case-insensitive and handle aliases (for example "JS" and "JavaScript", "React.js" and "React").
3. Return `matchedSkills`, `missingSkills` and a per-category breakdown for display on cards.
4. Handle missing data (no salary, no skills) without NaN or crashes.
5. Add unit tests (Vitest or Jest) with at least 10 cases: perfect match, zero match, partial match, missing salary, remote vs onsite mismatch, alias handling, empty profile.
6. Add `sortJobsByScore(profile, jobs)` helper.

Acceptance: tests pass; Job Swipe uses this function to order the deck and display a score badge.

## 8. Phase 5 – Job Discovery (the core feature)

**SwipeCard.tsx**

- Shows logo, title, company, location, work mode, salary range, top skills as Badges, match score ring, and a short description.
- Expandable details (full description, requirements, matched vs missing skills).
- "LIKE" and "PASS" overlay stamps that fade in as the card is dragged.

**CardStack.tsx**

- Renders the top 3 cards stacked with scale/offset.
- Drag gestures (use `framer-motion` or the existing gesture library): swipe right = like, left = pass, up = save. Rotation and velocity-based throw animation.
- Action buttons under the stack (Pass, Save, Like, Undo) that trigger the same logic as gestures.
- Keyboard support: Left arrow = pass, Right arrow = like, Up arrow = save, Backspace/Z = undo.
- Undo last swipe; empty state when the deck ends ("You're all caught up" with a Reset / Adjust filters button).
- Preload next cards; no layout shift.

**Job Swipe `page.tsx`**

- Loads jobs, computes scores with `calculateMatchScore`, sorts the deck, hides already-swiped jobs.
- Filter bar: role, location, work mode, salary range, experience level (opens as a sheet on mobile).
- On like: create a `Match` (simulate employer response with a small delay and a "It's a match!" modal that shows score and a CTA to view Matches).
- On save: add to Saved Jobs with a toast and Undo.
- Persist swipe history so a refresh does not reset the deck.

**Matches Page**

- List of matches with company, role, score, status badge, matched date.
- Status filter tabs (All, Applied, Interview, Offer, Rejected), search, sort by score or date.
- Detail drawer or page with job details, match breakdown, and actions (withdraw, update status, remove).
- Empty state with a link to Job Swipe.

**Saved Jobs Page**

- Grid or list of saved jobs; Apply, Remove and "Move to matches" actions; search and sort; empty state.

Acceptance: full loop works end to end (swipe → match / save → appear in Matches / Saved → persist after refresh) on mobile and desktop with no console errors.

## 9. Phase 6 – Career Readiness

**Readiness Dashboard `page.tsx`**

- Overall readiness score (ring chart) and category scores: skills, experience, profile completeness, resume strength, interview readiness.
- Strengths and gaps lists derived from the profile versus the jobs the user liked or saved (for example, skills most often missing across saved jobs).
- Skill gap chart (use a lightweight chart library or SVG).
- Renders the Roadmap Timeline and a "Next best action" card.

**RoadmapTimeline**

- Vertical timeline of `RoadmapStep` items with status icons, estimated weeks, resource links, and a way to mark a step in-progress or done.
- Progress bar at the top; completing steps raises the readiness score and persists.
- Generate steps from skill gaps (rule-based now; AI-generated in Phase 8).

**Profile Editor `page.tsx`**

- Sections: basics, headline and bio, skills (add / remove / level), education, experience, target roles, preferences (work mode, location, salary), links, resume upload (client-side file validation, store file name and URL placeholder).
- Form validation with clear inline errors (use `react-hook-form` + `zod` if already in the repo, otherwise add them), unsaved-changes warning, save success toast.
- Profile completeness meter that updates live; saving the profile must immediately change match scores and readiness.

Acceptance: editing the profile changes scores in Job Swipe and the Dashboard; roadmap progress persists.

## 10. Phase 7 – Entry, Navigation and Application Shell

**Landing Page `page.tsx`**

- Hero with headline, subheadline, primary CTA (Get started) and secondary CTA (See how it works); an animated swipe-card preview.
- Sections: how it works (3 steps), features (swipe, match score, readiness, AI Copilot), social proof or stats (placeholder), FAQ, footer.
- SEO metadata, Open Graph tags, favicon, fast loading (optimized images, `next/image`).

**Authentication Pages**

- Sign up, log in, forgot password, with validation and error states.
- Implement mock auth now (session in localStorage or cookie) behind an `auth` service interface so a real provider (NextAuth, Clerk or Supabase) can replace it later.
- Route protection: a middleware or layout guard redirects unauthenticated users from app pages to login, and logged-in users from login to the app.
- Optional: Google / GitHub sign-in buttons wired to the same interface.

**Onboarding `page.tsx`**

- Multi-step wizard with progress indicator: (1) goal and target roles, (2) skills, (3) experience and education, (4) preferences, (5) optional resume upload, (6) finish.
- Saves to the profile in the data layer and redirects to Job Swipe with a first deck already scored.
- Skippable and resumable; back button works; first-time users are forced here once after sign-up.

**Application Shell `layout.tsx`**

- Global providers (state, theme, toast), font loading, metadata.
- Renders `Navigation` and `AICopilot` on authenticated pages only (not on landing / auth).
- Error boundary (`error.tsx`), `loading.tsx` skeletons, and `not-found.tsx` for every route group.

**Navigation.tsx**

- Desktop: top bar or sidebar. Mobile: bottom tab bar (Swipe, Matches, Saved, Readiness, Profile).
- Active link highlight, badges for new matches and saved count, user menu with Sign out, theme toggle.

Acceptance: the full visitor journey works: Landing → Sign up → Onboarding → Swipe → Matches / Saved → Dashboard → Profile → Sign out.

## 11. Phase 8 – AI Copilot (`AICopilot.tsx`)

1. Floating button that opens a chat panel (drawer on mobile, side panel on desktop), available on every authenticated page via the Application Shell.
2. Context-aware: the Copilot receives the current profile, the current page, the job being viewed, the match score breakdown and the roadmap state.
3. Suggested prompts that change by page, for example on Swipe: "Why is this a good match?"; on Dashboard: "What should I learn next?"; on Profile: "Improve my headline".
4. Core abilities: explain a match score, suggest skill gaps and learning steps, rewrite profile sections, draft a cover letter for a job, generate interview practice questions, and create or adjust roadmap steps.
5. Provider: Google Gemini through the official `@google/genai` SDK, called only from a server route `app/api/copilot/route.ts`. Read `GEMINI_API_KEY` and `GEMINI_MODEL` from environment variables (do not hard-code a model name). Never expose the key to the browser.
6. The route requires a signed-in Supabase session, validates input with zod, caps message and context length, applies a per-user rate limit, streams the response, and returns clear error messages. Use a system prompt that describes the app and the user's context.
7. Structured output: for roadmap generation, ask Gemini for JSON that matches a schema, validate it with zod, and insert the result into `roadmap_steps`.
8. Persistence: save messages to `copilot_messages` and reload the history when the panel opens. Add a clear-chat option.
9. Fallback: with no key, or when the free tier returns a rate-limit error (HTTP 429), return deterministic mock replies and show a small "Demo mode" label. Do not send resume files or private contact details to the model.
10. UX: typing indicator, copy button, markdown rendering, and the Escape key closes the panel.

Acceptance: Copilot answers differently depending on the page and profile, streams responses, and degrades gracefully without an API key.

## 12. Phase 9 – Quality, accessibility, performance

1. Accessibility: semantic HTML, labels for every input, focus trapping in modals and drawers, `aria-live` for toasts and match announcements, color contrast of at least 4.5:1, swipe has full keyboard and button alternatives, respects `prefers-reduced-motion`.
2. Performance: Lighthouse of at least 90 for Performance, Accessibility and Best Practices on landing and swipe; lazy-load heavy components (Copilot, charts); optimized images.
3. Testing: unit tests for `matchScore.ts` and data helpers; component tests for SwipeCard, CardStack and forms; at least one end-to-end test (Playwright) covering sign up → onboarding → swipe → match → saved.
4. Error and edge states: offline, empty data, slow loading skeletons, invalid form input, corrupted localStorage (reset safely).
5. Security basics: sanitize rendered markdown, validate API input, no secrets in the client bundle, security headers in `next.config`.

## 13. Phase 10 – Production hardening for live data

1. Security: test Row Level Security with two different accounts; keep the service role key in server code only; sanitize any HTML or markdown that comes from job APIs or from the model before rendering it.
2. Performance: add indexes on `jobs(posted_at desc)`, `jobs(source, source_id)` and a GIN index on `jobs(required_skills)`. Load the deck in pages of about 50 jobs, excluding jobs the user has already swiped, using a query rather than filtering in the browser.
3. Matching: store the score and breakdown on `matches` so they are not recomputed on every visit.
4. Monitoring: a simple owner-only page or log view of `ingestion_runs`, with alerts in the logs when a provider fails several runs in a row.
5. Privacy: an account deletion route that removes all of a user's rows and files, a privacy policy page, a terms page, and a sources page that credits Arbeitnow, Remotive and every other provider used.

## 14. Phase 11 – Documentation and deployment

1. README: what the app is, screenshots or GIF, tech stack, architecture diagram (Mermaid, matching section 1), setup steps, environment variables, scripts, folder structure, and roadmap.
2. `.env.example` with every variable and comments.
3. CI: GitHub Actions workflow that runs install, lint, type check, tests and build on every pull request.
4. Deploy to Vercel (or similar), set environment variables, confirm production build works, and add the live URL to the README.
5. Add `CONTRIBUTING.md` and a short demo script (a 2-minute walkthrough path) for presentations.

## 15. Final definition of done

- Every component and file in the architecture exists, is typed, and matches the dependency arrows.
- `npm run lint`, `npm run build` and all tests pass with zero errors.
- Full user journey works on mobile and desktop with no console errors.
- Profile changes affect scores, readiness and roadmap in real time.
- Data is stored in Supabase with Row Level Security; users only see their own data; the app also runs in `mock` mode.
- Live jobs are ingested on a schedule from free APIs, de-duplicated, attributed, and shown in Job Swipe.
- AI Copilot uses Gemini on the server, streams answers, and degrades gracefully without a key or when rate-limited.
- README, `.env.example` (every variable listed, no real values) and deployment are complete.

## 16. Output format required from the agent

After each phase reply with: (1) summary of changes, (2) list of files created or modified, (3) how to test it manually, (4) known issues or decisions that need my input. Then wait for me to say "continue" before starting the next phase, unless I say "run all phases".

## END PROMPT

---

## Notes for you (not part of the prompt)

- I could not open your GitHub repo from here, so this prompt is built from your architecture diagram and an assumed stack: Next.js (App Router), TypeScript, Tailwind CSS, Supabase and Gemini. That is why Phase 0 tells Antigravity to audit the repo first and adapt to what already exists.
- If your repo uses a different stack (for example Vite, or plain CSS), tell Antigravity at the top: "Stack: ...".
- The free job APIs listed in Phase 2B were checked in December 2026. Free tiers, rate limits and terms change, so the agent is told to read each provider's current documentation first.
- If you paste the repo's file tree or `package.json` here, I can tighten the prompt to match exactly what is missing.
