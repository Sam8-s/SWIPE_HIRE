"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Target } from 'lucide-react';
import toast from 'react-hot-toast';
import { MOCK_ROADMAP_ITEMS, MOCK_USER } from '@/lib/mockData';
import { RoadmapItem } from '@/types/roadmap';
import { RoadmapTimeline } from '@/components/dashboard/RoadmapTimeline';

export default function DashboardPage() {
  const [items, setItems] = useState<RoadmapItem[]>(MOCK_ROADMAP_ITEMS);

  const handleToggle = (id: string, currentStatus: boolean) => {
    setItems(prev => prev.map(item => 
      item.id === id ? { ...item, completed: !currentStatus } : item
    ));
    if (currentStatus) {
      toast('Item marked as incomplete', { icon: 'ℹ️', style: { background: '#1B1E2B', color: '#fff' } });
    } else {
      toast.success('Great job! Keep the momentum going.', {
        style: { background: '#1B1E2B', color: '#fff', border: '1px solid #10B981' }
      });
    }
  };

  // Group items by milestone
  const days30 = items.filter(i => i.dueDay === 30).sort((a, b) => a.position - b.position);
  const days60 = items.filter(i => i.dueDay === 60).sort((a, b) => a.position - b.position);
  const days90 = items.filter(i => i.dueDay === 90).sort((a, b) => a.position - b.position);

  // Calculate dynamic readiness score
  const totalItems = items.length;
  const completedItems = items.filter(i => i.completed).length;
  const baseProfileStrength = MOCK_USER.profileStrength; // 85%
  // Formula: Base strength + (up to 15% bonus for completing roadmap)
  const currentReadiness = Math.min(100, Math.round(baseProfileStrength + (completedItems / totalItems) * 15));

  // Circle properties for SVG Gauge
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (currentReadiness / 100) * circumference;

  return (
    <main className="flex flex-col h-screen max-w-3xl mx-auto pt-8 md:pt-12 md:pl-64 pb-24 overflow-hidden bg-background">
      
      {/* Header */}
      <div className="px-6 mb-6 shrink-0">
        <h1 className="text-2xl font-bold text-white tracking-tight mb-1">Your Roadmap</h1>
        <p className="text-sm text-gray-400">Target: {MOCK_USER.targetRoles[0]}</p>
      </div>

      {/* Readiness Gauge Dashboard */}
      <div className="px-6 mb-8 shrink-0">
        <div className="glass-card rounded-3xl p-6 border border-border flex items-center justify-between shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Target className="w-5 h-5 text-primary" />
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Hireability</h2>
            </div>
            <p className="text-3xl font-bold text-white mb-2">{currentReadiness}%</p>
            <p className="text-xs text-gray-400 max-w-[150px] leading-relaxed">
              Complete your roadmap to reach 100% and unlock top-tier matches.
            </p>
          </div>
          
          {/* Animated SVG Circle */}
          <div className="relative flex items-center justify-center w-24 h-24">
            <svg className="transform -rotate-90 w-24 h-24">
              <circle
                cx="48"
                cy="48"
                r={radius}
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                className="text-surface-elevated"
              />
              <motion.circle
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                cx="48"
                cy="48"
                r={radius}
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                strokeDasharray={circumference}
                className="text-primary drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-lg font-bold text-white">{completedItems}/{totalItems}</span>
              <span className="text-[9px] text-gray-400 uppercase tracking-wider">Done</span>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Timeline Sprints */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        
        {/* 30 Day Sprint */}
        {days30.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-primary/20 text-primary font-bold px-3 py-1 rounded-lg text-sm border border-primary/20">30 Days</div>
              <div className="h-px bg-border flex-1" />
            </div>
            <RoadmapTimeline items={days30} onToggle={handleToggle} />
          </div>
        )}

        {/* 60 Day Sprint */}
        {days60.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-purple-500/20 text-purple-400 font-bold px-3 py-1 rounded-lg text-sm border border-purple-500/20">60 Days</div>
              <div className="h-px bg-border flex-1" />
            </div>
            <RoadmapTimeline items={days60} onToggle={handleToggle} />
          </div>
        )}

        {/* 90 Day Sprint */}
        {days90.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-accent-blue/20 text-accent-blue font-bold px-3 py-1 rounded-lg text-sm border border-accent-blue/20">90 Days</div>
              <div className="h-px bg-border flex-1" />
            </div>
            <RoadmapTimeline items={days90} onToggle={handleToggle} />
          </div>
        )}

      </div>
    </main>
  );
}