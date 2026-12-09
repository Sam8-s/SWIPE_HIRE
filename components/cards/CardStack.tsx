"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Bookmark, Heart, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { Job, MatchScoreResult, SwipeAction } from '@/types';
import { Button, EmptyState, ProgressBar } from '@/components/ui';
import { SwipeCard } from './SwipeCard';

export interface ScoredDeckItem {
  job: Job;
  matchResult: MatchScoreResult;
}

export interface CardStackProps {
  items: ScoredDeckItem[];
  totalCount: number;
  swipedCount: number;
  canUndo: boolean;
  keyboardDisabled?: boolean;
  onSwipe: (
    job: Job,
    action: SwipeAction,
    matchResult: MatchScoreResult
  ) => void;
  onUndo: () => void;
  onReset: () => void;
  onAdjustFilters?: () => void;
}

export function CardStack({
  items,
  totalCount,
  swipedCount,
  canUndo,
  keyboardDisabled = false,
  onSwipe,
  onUndo,
  onReset,
  onAdjustFilters,
}: CardStackProps) {
  const [exitDirection, setExitDirection] = useState<
    'left' | 'right' | 'up' | null
  >(null);

  const visibleCards = items.slice(0, 3);
  const topItem = items[0];

  const triggerSwipe = useCallback(
    (direction: 'left' | 'right' | 'up') => {
      if (!topItem || exitDirection) return;
      setExitDirection(direction);
      const action: SwipeAction =
        direction === 'right' ? 'like' : direction === 'up' ? 'save' : 'pass';
      setTimeout(() => {
        onSwipe(topItem.job, action, topItem.matchResult);
        setExitDirection(null);
      }, 160);
    },
    [topItem, exitDirection, onSwipe]
  );

  // Keyboard support: Left=Pass, Right=Like, Up=Save, Backspace/Z=Undo
  useEffect(() => {
    if (keyboardDisabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerSwipe('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSwipe('right');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        triggerSwipe('up');
      } else if (
        e.key === 'Backspace' ||
        e.key.toLowerCase() === 'z'
      ) {
        if (canUndo) {
          e.preventDefault();
          onUndo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [keyboardDisabled, triggerSwipe, canUndo, onUndo]);

  if (items.length === 0) {
    return (
      <div className="w-full max-w-md mx-auto py-8">
        <EmptyState
          icon={<Heart className="w-8 h-8 text-indigo-400" />}
          title="You're all caught up!"
          description="You've reviewed every matching role in your current deck. Reset your swipes or adjust filters to explore more."
          actionLabel="Reset Deck"
          onAction={onReset}
        />
        {onAdjustFilters && (
          <div className="mt-4 flex justify-center">
            <Button
              variant="secondary"
              size="sm"
              onClick={onAdjustFilters}
              icon={<SlidersHorizontal className="w-4 h-4" />}
            >
              Adjust Filters
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col max-w-md mx-auto">
      {/* Progress indicator */}
      <div className="mb-3 flex items-center gap-3 px-1">
        <span className="text-xs font-semibold text-text-muted tracking-wider shrink-0">
          {items.length} LEFT
        </span>
        <ProgressBar
          value={swipedCount}
          max={Math.max(totalCount, 1)}
          variant="primary"
          className="flex-1"
        />
      </div>

      {/* Fixed-height Card Deck (no layout shift) */}
      <div className="relative z-30 w-full h-[500px] sm:h-[540px]">
        <AnimatePresence mode="popLayout">
          {visibleCards
            .map((item, idx) => {
              const isTop = idx === 0;
              return (
                <SwipeCard
                  key={item.job.id}
                  job={item.job}
                  matchResult={item.matchResult}
                  index={idx}
                  isTop={isTop}
                  exitDirection={isTop ? exitDirection : null}
                  onSwipe={(dir) => {
                    const action: SwipeAction =
                      dir === 'right'
                        ? 'like'
                        : dir === 'up'
                          ? 'save'
                          : 'pass';
                    onSwipe(item.job, action, item.matchResult);
                  }}
                />
              );
            })
            .reverse()}
        </AnimatePresence>
      </div>

      {/* Action Buttons Bar */}
      <div className="relative z-10 flex justify-evenly items-center pt-5 pb-2">
        <Button
          variant="secondary"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo last swipe (Z)"
          title="Undo (Z)"
          className="w-12 h-12 rounded-full px-0 text-amber-400"
          icon={<RotateCcw className="w-5 h-5" />}
        />

        <Button
          variant="danger"
          onClick={() => triggerSwipe('left')}
          aria-label="Pass job (Left Arrow)"
          title="Pass (Left Arrow)"
          className="w-15 h-15 w-14 h-14 rounded-full px-0"
          icon={<X className="w-7 h-7 stroke-[2.5]" />}
        />

        <Button
          variant="secondary"
          onClick={() => triggerSwipe('up')}
          aria-label="Save job (Up Arrow)"
          title="Save (Up Arrow)"
          className="w-12 h-12 rounded-full px-0 text-indigo-400"
          icon={<Bookmark className="w-5 h-5" />}
        />

        <Button
          variant="primary"
          onClick={() => triggerSwipe('right')}
          aria-label="Like job (Right Arrow)"
          title="Like (Right Arrow)"
          className="w-14 h-14 rounded-full px-0 bg-emerald-600 hover:bg-emerald-500"
          icon={<Heart className="w-7 h-7 fill-current" />}
        />
      </div>

      <p className="text-center text-[11px] text-text-muted mt-1 hidden sm:block">
        Shortcuts: ← Pass · ↑ Save · → Like · Z Undo
      </p>
    </div>
  );
}
