"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Layers, Heart, LayoutDashboard, User } from 'lucide-react';

export function BottomNav() {
  const pathname = usePathname();

  // Define the tabs based on your routing structure
  const tabs = [
    { name: 'Swipe', path: '/swipe', icon: Layers },
    { name: 'Saved', path: '/saved', icon: Heart },
    { name: 'Roadmap', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  // Don't render the nav on onboarding or auth screens
  const hiddenRoutes = ['/', '/login', '/signup', '/onboarding'];
  if (hiddenRoutes.includes(pathname)) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 w-full glass border-t border-white/10 pb-safe">
      <div className="flex h-16 items-center justify-around px-2 max-w-md mx-auto">
        {tabs.map((tab) => {
          const isActive = pathname === tab.path;
          const Icon = tab.icon;

          return (
            <Link 
              key={tab.path} 
              href={tab.path}
              className="relative flex h-full flex-1 flex-col items-center justify-center gap-1"
            >
              {isActive && (
                <motion.div
                  layoutId="bottom-nav-pill"
                  className="absolute inset-y-1 inset-x-2 rounded-2xl bg-primary/15"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              
              <Icon 
                className={`relative z-10 h-5 w-5 transition-colors duration-200 ${
                  isActive ? 'text-primary' : 'text-gray-500'
                }`} 
              />
              <span 
                className={`relative z-10 text-[10px] font-medium transition-colors duration-200 ${
                  isActive ? 'text-primary' : 'text-gray-500'
                }`}
              >
                {tab.name}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}