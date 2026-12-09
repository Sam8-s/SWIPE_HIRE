"use client";

import React from 'react';
import type { SkillGap } from '@/types';

export function SkillGapChart({ gaps }: { gaps: SkillGap[] }) {
  const maxGapFreq = Math.max(1, ...gaps.map((g) => g.frequency));

  if (gaps.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs text-text-muted py-12">
        Like or save more roles to visualize missing skill demand.
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 420 220"
      className="w-full h-52"
      role="img"
      aria-label="Skill gap frequency bar chart"
    >
      {gaps.slice(0, 6).map((gap, i) => {
        const barWidth = Math.max(
          24,
          Math.round((gap.frequency / maxGapFreq) * 230)
        );
        const y = 14 + i * 34;
        return (
          <g key={gap.skill}>
            <text
              x="0"
              y={y + 16}
              fill="currentColor"
              className="text-[11px] fill-slate-300 font-medium"
            >
              {gap.skill.slice(0, 14)}
            </text>
            <rect
              x="115"
              y={y + 3}
              width={250}
              height="18"
              rx="6"
              className="fill-slate-800/80"
            />
            <rect
              x="115"
              y={y + 3}
              width={barWidth}
              height="18"
              rx="6"
              className="fill-indigo-500"
            />
            <text
              x={125 + barWidth}
              y={y + 16}
              className="text-[11px] fill-slate-200 font-bold"
            >
              {gap.frequency}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
