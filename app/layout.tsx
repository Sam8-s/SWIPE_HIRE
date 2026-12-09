import type { Metadata } from 'next';
import localFont from 'next/font/local';
import dynamic from 'next/dynamic';
import './globals.css';
import { AppToaster, OfflineBanner } from '@/components/ui';
import { Navigation } from '@/components/layout/Navigation';
import { AppStateProvider } from '@/lib/store/AppStateContext';
import { ThemeProvider } from '@/lib/store/ThemeContext';
import { MotionWrapper } from '@/components/providers/MotionWrapper';

const AICopilot = dynamic(
  () => import('@/components/chat/AICopilot').then((m) => m.AICopilot),
  { ssr: false }
);

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-inter',
  weight: '100 900',
});

export const metadata: Metadata = {
  title: {
    default: 'SwipeHire — Swipe Smart, Close Skill Gaps, Get Hired',
    template: '%s | SwipeHire',
  },
  description:
    'Tinder-style job discovery paired with transparent match scoring, a career-readiness roadmap, and an AI Career Copilot.',
  openGraph: {
    title: 'SwipeHire — Swipe Your Next Career Move',
    description:
      'Discover scored tech roles, track skill gaps across saved jobs, and build a custom career roadmap.',
    type: 'website',
    siteName: 'SwipeHire',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SwipeHire — Swipe Your Next Career Move',
    description:
      'Tinder-style job discovery paired with transparent match scoring and AI career readiness.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.className} ${geistSans.variable} bg-background text-foreground antialiased min-h-screen overflow-x-hidden`}
      >
        <MotionWrapper>
          <ThemeProvider>
            <AppStateProvider>
              <OfflineBanner />
              <AppToaster />
              <Navigation />
              <AICopilot />
              <main className="min-h-screen">{children}</main>
            </AppStateProvider>
          </ThemeProvider>
        </MotionWrapper>
      </body>
    </html>
  );
}
