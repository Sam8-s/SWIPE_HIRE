"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Layers, Target, Bookmark, User } from 'lucide-react';

export function Navigation() {
  const pathname = usePathname();

  // Don't show navigation on auth or onboarding screens
  if (pathname === '/login' || pathname === '/signup' || pathname === '/onboarding' || pathname === '/') {
    return null;
  }

  const navItems = [
    { name: 'Swipe', href: '/swipe', icon: Layers },
    { name: 'Matches', href: '/matches', icon: Bookmark },
    { name: 'Roadmap', href: '/dashboard', icon: Target },
    { name: 'Profile', href: '/profile', icon: User },
  ];

  return (
    <>
      {/* MOBILE BOTTOM NAVIGATION (Hidden on Medium+ screens) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0c0e14]/90 backdrop-blur-lg border-t border-slate-800 pb-safe">
        <div className="flex justify-around items-center h-16">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            
            return (
              <Link 
                key={item.name} 
                href={item.href}
                className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${
                  isActive ? 'text-primary' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'fill-primary/20' : ''}`} />
                <span className="text-[10px] font-medium tracking-wide">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* DESKTOP SIDEBAR NAVIGATION (Hidden on Small screens) */}
      <nav className="hidden md:flex flex-col fixed left-0 top-0 bottom-0 w-64 bg-black border-r border-slate-700 z-50 p-6 shadow-2xl">
        <div className="mb-10">
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Swipe<span className="text-primary">Hire</span>
          </h1>
        </div>

        <div className="flex flex-col gap-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            
            return (
              <Link 
                key={item.name} 
                href={item.href}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${
                  isActive 
                    ? 'bg-primary/10 text-primary font-semibold border border-primary/20' 
                    : 'text-gray-400 hover:bg-slate-800/50 hover:text-white border border-transparent'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'fill-primary/20' : ''}`} />
                <span className="text-sm">{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Optional: Add a user mini-profile at the bottom of the sidebar */}
        <div className="mt-auto pt-6 border-t border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center text-gray-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white leading-tight">Student</p>
              <p className="text-xs text-gray-500">View Profile</p>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}