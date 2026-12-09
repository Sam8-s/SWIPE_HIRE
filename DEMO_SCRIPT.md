# SwipeHire — 2-Minute Live Demo Script

Use this walkthrough path when presenting SwipeHire in a live demo or pitch.

## Pre-Demo Setup
- Run `npm run dev` (in `mock` mode or seeded `supabase` mode with `npm run seed && npm run ingest`).
- Open `http://localhost:3000` in a browser (1280×800 desktop or 390×844 mobile viewport).

---

## 0:00 – 0:20 | Landing & Value Proposition (`/`)
1. Show the hero headline, animated job card preview cycling through scored roles, and **How It Works** / **Features** sections.
2. Click **Get started** to navigate to `/signup`.

## 0:20 – 0:45 | Sign Up & 6-Step Onboarding (`/signup` → `/onboarding`)
1. Create an account (or sign in via Email/Password, Magic Link, or Google/GitHub).
2. Walk through the onboarding wizard: pick target roles, add skills (`React`, `TypeScript`, `Python`), set experience/work mode/salary, optionally attach a PDF resume, and click **Start Swiping Jobs**.

## 0:45 – 1:15 | Scored Job Discovery (`/swipe` → `/matches` → `/saved`)
1. On `/swipe`, point out the **Match Score Ring** (`0–100%`) and **Matched vs Missing skill badges** ordered highest-fit first.
2. Expand a card to show the 5-category match breakdown and provider attribution + Apply link.
3. Swipe right (or press `→`) to trigger the **"It's a Match!"** celebration modal; click **Keep Swiping** and swipe up (`↑`) to save a role with the Undo toast.
4. Open `/matches` to open a **Match Detail Drawer** (update status to `Interview`), then glance at `/saved`.

## 1:15 – 1:45 | Career Readiness & AI Copilot (`/dashboard`)
1. Open `/dashboard` to show the **Overall Readiness Ring**, 5 category bars, **Next Best Action**, and the **Missing Skill Demand** chart derived from liked/saved roles.
2. Toggle a roadmap step to `Done` and watch the readiness score update live.
3. Open the **AI Copilot** floating button, click **"What should I learn next?"** (or **"Generate AI Roadmap"**), and watch Gemini stream its context-aware response.

## 1:45 – 2:00 | Live Score Sync & Sign Out (`/profile`)
1. Open `/profile`, add a missing skill (e.g., `PostgreSQL` or `Docker`), watch the **Live Profile Completeness** meter increase, and click **Save Profile**.
2. Return briefly to `/swipe` to show match scores recalculated immediately, then click **Sign out**.
