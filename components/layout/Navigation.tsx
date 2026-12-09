"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bookmark,
  Heart,
  Layers,
  LogOut,
  Moon,
  Sun,
  Target,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppState } from '@/lib/store/AppStateContext';
import { useTheme } from '@/lib/store/ThemeContext';
import { Avatar, Badge, Button } from '@/components/ui';

const HIDDEN_ROUTES = [
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/onboarding',
  '/privacy',
  '/terms',
  '/sources',
];

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, matches, savedJobs, signOut } = useAppState();
  const { theme, toggleTheme } = useTheme();

  if (HIDDEN_ROUTES.includes(pathname)) {
    return null;
  }

  const navItems = [
    { name: 'Swipe', mobileName: 'Swipe', href: '/swipe', icon: Layers, count: 0 },
    {
      name: 'Matches',
      mobileName: 'Matches',
      href: '/matches',
      icon: Heart,
      count: matches.length,
    },
    {
      name: 'Saved',
      mobileName: 'Saved',
      href: '/saved',
      icon: Bookmark,
      count: savedJobs.length,
    },
    {
      name: 'Readiness',
      mobileName: 'Readiness',
      href: '/dashboard',
      icon: Target,
      count: 0,
    },
    { name: 'Profile', mobileName: 'Profile', href: '/profile', icon: User, count: 0 },
  ];

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out');
    router.push('/login');
  };

  return (
    <>
      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-lg border-t border-border pb-safe"
      >
        <div className="flex justify-around items-center h-16">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`relative flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isActive
                    ? 'text-indigo-400'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <div className="relative">
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'fill-indigo-500/20' : ''}`}
                  />
                  {item.count > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                      {item.count > 99 ? '99+' : item.count}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium tracking-wide">
                  {item.mobileName}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Desktop Left Sidebar */}
      <nav
        aria-label="Main navigation"
        className="hidden md:flex flex-col fixed left-0 top-0 bottom-0 w-64 bg-surface border-r border-border z-50 p-5 shadow-card"
      >
        <div className="flex items-center justify-between mb-8">
          <Link href="/swipe" className="text-2xl font-bold text-text-primary tracking-tight">
            Swipe<span className="text-indigo-400">Hire</span>
          </Link>

          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title="Toggle theme"
            className="w-8 h-8 px-0 rounded-full"
            icon={
              theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-400" />
              )
            }
          />
        </div>

        <div className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isActive
                    ? 'bg-primary/15 text-indigo-400 font-semibold border border-primary/30'
                    : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'fill-indigo-500/20' : ''}`}
                  />
                  <span className="text-sm">{item.name}</span>
                </span>
                {item.count > 0 && (
                  <Badge variant={isActive ? 'skill' : 'neutral'} size="sm">
                    {item.count}
                  </Badge>
                )}
              </Link>
            );
          })}
        </div>

        {/* User Menu & Sign Out */}
        <div className="mt-auto pt-5 border-t border-border space-y-3">
          <Link
            href="/profile"
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-surface-elevated transition-colors"
          >
            <Avatar src={profile.avatarUrl} name={profile.name} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-text-primary truncate">
                {profile.name || 'Candidate'}
              </p>
              <p className="text-xs text-text-muted truncate">
                {profile.headline || 'View Profile'}
              </p>
            </div>
          </Link>

          <Button
            variant="ghost"
            size="sm"
            fullWidth
            onClick={() => void handleSignOut()}
            icon={<LogOut className="w-4 h-4 text-red-400" />}
            className="justify-start text-text-secondary hover:text-red-300"
          >
            Sign out
          </Button>
        </div>
      </nav>
    </>
  );
}
