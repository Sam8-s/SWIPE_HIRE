import React from 'react';
import Link from 'next/link';
import { ArrowRight, Layers, Sparkles, Target } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[#0c0e14] text-white overflow-x-hidden">
      
      {/* Top Navigation Bar */}
      <nav className="flex justify-between items-center px-6 md:px-12 py-6">
        <div className="text-2xl font-bold tracking-tight">
          Swipe<span className="text-primary">Hire</span>
        </div>
        <div className="flex gap-4">
          <Link href="/login" className="px-5 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors">
            Log in
          </Link>
          <Link href="/signup" className="px-5 py-2 text-sm font-medium bg-primary text-white rounded-xl hover:bg-primary/80 transition-colors">
            Sign up
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 pt-20 pb-32">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 border border-slate-800 mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-xs font-medium text-gray-300">Powered by Gemini AI</span>
        </div>

        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 max-w-4xl animate-in fade-in slide-in-from-bottom-6 duration-700">
          Stop scrolling job boards. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-400">
            Start swiping your future.
          </span>
        </h1>

        <p className="text-lg md:text-xl text-gray-400 mb-10 max-w-2xl leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-700 delay-150">
          SwipeHire learns your skills, matches you with perfect roles, and builds a custom AI roadmap to help you land your dream tech job.
        </p>

        <Link 
          href="/signup" 
          className="group flex items-center gap-2 px-8 py-4 bg-primary text-white rounded-2xl font-semibold text-lg hover:bg-primary/80 transition-all hover:scale-105 active:scale-95 animate-in fade-in slide-in-from-bottom-10 duration-700 delay-300"
        >
          Start Swiping Now
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </Link>
      </main>

      {/* Features Section */}
      <section className="bg-slate-950 border-t border-slate-900 py-24 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Feature 1 */}
          <div className="p-8 rounded-3xl bg-slate-900/50 border border-slate-800">
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
              <Layers className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-3">Tinder for Jobs</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              No more endless scrolling. Swipe right to save roles, left to pass. Our algorithm learns your preferences to show you better matches.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="p-8 rounded-3xl bg-slate-900/50 border border-slate-800">
            <div className="w-12 h-12 bg-purple-500/10 rounded-2xl flex items-center justify-center mb-6">
              <Sparkles className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-xl font-bold mb-3">AI Skill Gap Analysis</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Gemini AI analyzes the jobs you save and tells you exactly what technologies you are missing to get past the resume screen.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="p-8 rounded-3xl bg-slate-900/50 border border-slate-800">
            <div className="w-12 h-12 bg-accent-green/10 rounded-2xl flex items-center justify-center mb-6">
              <Target className="w-6 h-6 text-accent-green" />
            </div>
            <h3 className="text-xl font-bold mb-3">Custom Roadmaps</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Get a 30/60/90 day action plan with specific projects to build, raising your "Hireability Score" so you can apply with confidence.
            </p>
          </div>

        </div>
      </section>

      {/* Simple Footer */}
      <footer className="border-t border-slate-900 py-8 text-center text-gray-500 text-sm">
        <p>© 2026 SwipeHire. Built for the modern developer.</p>
      </footer>
    </div>
  );
}