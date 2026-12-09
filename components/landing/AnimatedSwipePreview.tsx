"use client";

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Briefcase, Check, Heart, MapPin, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui';

const PREVIEW_CARDS = [
  {
    company: 'Vercel',
    title: 'Junior Full Stack Engineer',
    location: 'Remote · Full-time',
    salary: '$80k – $110k',
    score: 92,
    skills: ['Next.js', 'React', 'TypeScript', 'PostgreSQL'],
  },
  {
    company: 'Cohere',
    title: 'Associate ML Engineer',
    location: 'Toronto · Hybrid',
    salary: '$95k – $125k',
    score: 86,
    skills: ['Python', 'PyTorch', 'FastAPI', 'Docker'],
  },
  {
    company: 'Linear',
    title: 'Frontend Product Engineer',
    location: 'Remote · Full-time',
    salary: '$90k – $130k',
    score: 89,
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'GraphQL'],
  },
];

export function AnimatedSwipePreview() {
  const [index, setIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % PREVIEW_CARDS.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [prefersReducedMotion]);

  const card = PREVIEW_CARDS[index];

  return (
    <div
      className="relative w-full max-w-sm mx-auto h-[320px] select-none"
      aria-label="Interactive SwipeHire job card preview"
    >
      {/* Back stack card */}
      <div className="absolute inset-x-4 top-4 bottom-0 rounded-3xl bg-surface/50 border border-border scale-95 opacity-60" />

      <AnimatePresence mode="wait">
        <motion.div
          key={card.company}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -24, rotate: -3 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 80, rotate: 8 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="absolute inset-0"
        >
          <Card elevated className="h-full p-6 rounded-3xl flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <p className="text-xs font-semibold text-indigo-400">
                    {card.company}
                  </p>
                  <h3 className="text-lg font-bold text-text-primary leading-snug">
                    {card.title}
                  </h3>
                </div>
                <Badge variant="success" size="md" icon={<Sparkles className="w-3 h-3" />}>
                  {card.score}% Match
                </Badge>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <Badge variant="outline" size="sm" icon={<MapPin className="w-3 h-3" />}>
                  {card.location}
                </Badge>
                <Badge variant="outline" size="sm" icon={<Briefcase className="w-3 h-3" />}>
                  {card.salary}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {card.skills.map((skill) => (
                  <Badge
                    key={skill}
                    variant="skill"
                    size="sm"
                    icon={<Check className="w-3 h-3" />}
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-border flex items-center justify-between text-xs text-text-muted">
              <span>← Pass</span>
              <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                <Heart className="w-3.5 h-3.5 fill-current" /> Swipe Right to Match
              </span>
            </div>
          </Card>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
