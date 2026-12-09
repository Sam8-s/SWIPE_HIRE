import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  Gauge,
  Layers,
  MessageSquareText,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { AnimatedSwipePreview } from '@/components/landing/AnimatedSwipePreview';

const STATS = [
  { label: 'Live Job Sources', value: '4 APIs' },
  { label: 'Match Factors', value: '5 Weights' },
  { label: 'Roadmap Sprints', value: '30/60/90d' },
  { label: 'AI Career Mentor', value: 'Gemini' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Set Your Goals & Skills',
    description:
      'Complete a quick 6-step onboarding with your target roles, skills, work mode, and optional resume.',
    icon: UserCheck,
  },
  {
    step: '02',
    title: 'Swipe Scored Matches',
    description:
      'Every role is ranked 0–100 against your profile. Swipe right to match, up to save, or left to pass.',
    icon: Layers,
  },
  {
    step: '03',
    title: 'Close Gaps with AI',
    description:
      'Track missing skills across your saved roles, follow your roadmap, and chat with the AI Copilot.',
    icon: Compass,
  },
];

const FEATURES = [
  {
    title: 'Tinder-Style Job Swiping',
    description:
      'Keyboard and gesture-driven card stack with instant filters, match celebrations, and undo support.',
    icon: Layers,
    color: 'text-indigo-400 bg-indigo-500/15',
  },
  {
    title: 'Transparent Match Scoring',
    description:
      'Deterministic 100-point breakdown across skills, experience, role fit, work mode, and salary.',
    icon: Gauge,
    color: 'text-emerald-400 bg-emerald-500/15',
  },
  {
    title: 'Readiness & Action Roadmap',
    description:
      'See your hireability ring chart, skill-gap demand bars, and step-by-step projects to close gaps.',
    icon: Target,
    color: 'text-amber-400 bg-amber-500/15',
  },
  {
    title: 'Context-Aware AI Copilot',
    description:
      'Ask Gemini to explain a match, draft cover letters, rewrite your headline, or generate interview drills.',
    icon: MessageSquareText,
    color: 'text-purple-400 bg-purple-500/15',
  },
];

const FAQS = [
  {
    q: 'Where do the job listings come from?',
    a: 'SwipeHire ingests live listings from key-free public feeds (Arbeitnow, Remotive, Jobicy, and The Muse) and links directly to the original postings.',
  },
  {
    q: 'How is my match score calculated?',
    a: 'Scores combine skill overlap with alias handling (45%), experience level (20%), role fit (15%), work mode & location (10%), and salary alignment (10%).',
  },
  {
    q: 'Can I try the app without creating external API accounts?',
    a: 'Yes! SwipeHire supports both Supabase production mode and an offline Mock mode with 32 curated roles and 3 demo profiles.',
  },
  {
    q: 'Does editing my profile update my scores right away?',
    a: 'Yes. Saving your skills, target roles, or work mode immediately re-orders your swipe deck and updates your Career Readiness dashboard.',
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Top Navigation */}
      <header className="border-b border-border/60 backdrop-blur-md sticky top-0 z-40 bg-background/80">
        <nav
          aria-label="Landing navigation"
          className="max-w-6xl mx-auto flex justify-between items-center px-6 py-4"
        >
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/icon.svg"
              alt="SwipeHire logo"
              width={32}
              height={32}
              priority
              className="rounded-lg"
            />
            <span className="text-xl font-bold tracking-tight">
              Swipe<span className="text-indigo-400">Hire</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" href="/login">
              Log in
            </Button>
            <Button variant="primary" size="sm" href="/signup">
              Get started
            </Button>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto w-full px-6 pt-16 pb-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 text-center lg:text-left">
          <Badge
            variant="skill"
            size="md"
            icon={<Sparkles className="w-3.5 h-3.5" />}
            className="mb-6"
          >
            Swipe Smart · Close Skill Gaps · Get Hired
          </Badge>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-6 leading-[1.08]">
            Stop scrolling job boards.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">
              Swipe your next career move.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-text-secondary mb-8 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
            SwipeHire pairs Tinder-style job discovery with transparent match
            scoring, a skill-gap readiness dashboard, and a context-aware Gemini
            Copilot.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
            <Button
              href="/signup"
              variant="primary"
              size="lg"
              iconRight={<ArrowRight className="w-5 h-5" />}
            >
              Get started
            </Button>
            <Button href="#how-it-works" variant="secondary" size="lg">
              See how it works
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <AnimatedSwipePreview />
        </div>
      </section>

      {/* Stats / Social Proof Strip */}
      <section className="border-y border-border bg-surface/50 py-10 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {STATS.map((item) => (
            <div key={item.label}>
              <p className="text-2xl sm:text-3xl font-extrabold text-indigo-400">
                {item.value}
              </p>
              <p className="text-xs text-text-muted uppercase tracking-wider mt-1">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-6xl mx-auto w-full px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="info" size="sm" className="mb-3">
            How It Works
          </Badge>
          <h2 className="text-3xl font-bold text-text-primary">
            From onboarding to offer in three steps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} elevated className="p-7 rounded-3xl">
                <div className="flex items-center justify-between mb-5">
                  <div className="w-11 h-11 rounded-2xl bg-primary/15 text-indigo-400 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-extrabold tracking-widest text-text-muted">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {item.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Features */}
      <section className="bg-surface/40 border-y border-border py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="success" size="sm" className="mb-3">
              Features
            </Badge>
            <h2 className="text-3xl font-bold text-text-primary">
              Everything you need to land your target role
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <Card key={feat.title} className="p-7 rounded-3xl flex gap-5">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${feat.color}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold mb-1.5">{feat.title}</h3>
                    <p className="text-sm text-text-secondary leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto w-full px-6 py-20">
        <div className="text-center mb-10">
          <Badge variant="neutral" size="sm" className="mb-3">
            FAQ
          </Badge>
          <h2 className="text-3xl font-bold text-text-primary">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.q}
              className="group rounded-2xl border border-border bg-surface/60 px-5 py-4"
            >
              <summary className="cursor-pointer list-none font-semibold text-sm text-text-primary flex items-center justify-between gap-4">
                {faq.q}
                <span className="text-indigo-400 text-lg group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-text-secondary leading-relaxed">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10 px-6 text-sm text-text-muted mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 SwipeHire. Built for modern builders.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/login" className="hover:text-text-primary">
              Log in
            </Link>
            <Link href="/signup" className="hover:text-text-primary">
              Sign up
            </Link>
            <Link href="/sources" className="hover:text-text-primary">
              Job Sources
            </Link>
            <Link href="/privacy" className="hover:text-text-primary">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-text-primary">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
