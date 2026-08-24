"use client";

import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { X, Heart, Zap, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { Job } from '@/types/job';
import { SwipeCard } from './SwipeCard';
import { Button } from '@/components/ui/Button';

interface CardStackProps {
  jobs: Job[];
  onSwipeRight: (job: Job) => void;
  onSwipeUp: () => void;
}

export function CardStack({ jobs, onSwipeRight, onSwipeUp }: CardStackProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | 'up' | null>(null);

  // Take the next 3 cards to show the depth effect
  const visibleCards = jobs.slice(currentIndex, currentIndex + 3);
  const isFinished = currentIndex >= jobs.length;

  const handleSwipe = (direction: 'left' | 'right' | 'up') => {
    const currentJob = jobs[currentIndex];
    
    // Save history for undo (keep last 5)
    setHistory(prev => [...prev, currentIndex].slice(-5));
    setExitDirection(direction);

    // Process actions based on direction
    if (direction === 'right') {
      onSwipeRight(currentJob);
    } else if (direction === 'up') {
      onSwipeUp();
    } else {
      // Left swipe - just skip
    }

    // Move to next card (timeout allows exit animation to trigger)
    setTimeout(() => {
      setCurrentIndex(prev => prev + 1);
      setExitDirection(null);
    }, 50);
  };

  const handleUndo = () => {
    if (history.length === 0) {
      toast("Nothing to undo", { icon: 'ℹ️' });
      return;
    }
    const previousIndex = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setCurrentIndex(previousIndex);
  };

  if (isFinished) {
    return (
      <div className="flex flex-col items-center justify-center h-[540px] text-center px-6">
        <div className="w-20 h-20 bg-surface-elevated rounded-full flex items-center justify-center mb-6">
          <Heart className="w-10 h-10 text-gray-500" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">You're all caught up!</h2>
        <p className="text-gray-400 mb-8">You've swiped through all available jobs for now. Check back later for new matches.</p>
        <Button onClick={() => setCurrentIndex(0)} variant="outline">Start Over</Button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col h-full max-w-md mx-auto">
      
      {/* Top Progress Bar */}
      <div className="px-4 mb-4 flex justify-between items-center">
        <span className="text-xs font-semibold text-gray-500 tracking-wider">
          {currentIndex + 1} OF {jobs.length}
        </span>
        <div className="flex gap-1 h-1 flex-1 ml-4 bg-surface-elevated rounded-full overflow-hidden">
          <div 
            className="bg-primary h-full transition-all duration-300"
            style={{ width: `${(currentIndex / jobs.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Card Deck Area - FIXED: Added z-40 so it stays above the buttons */}
      <div className="relative z-40 flex-1 w-full flex items-center justify-center px-4">
        <AnimatePresence mode="popLayout">
          {visibleCards.map((job, idx) => {
            const isTop = idx === 0;
            // Provide a mock match score between 60 and 95 for frontend demo purposes
            const mockScore = 60 + (job.title.length % 35); 
            
            return (
              <SwipeCard
                key={job.id}
                job={job}
                index={idx}
                isTop={isTop}
                matchScore={mockScore}
                exitDirection={isTop ? exitDirection : null}
                onSwipe={handleSwipe}
              />
            );
          }).reverse() /* Reverse so index 0 is on top of the DOM */}
        </AnimatePresence>
      </div>

      {/* Action Buttons Bar - FIXED: Added relative z-0 so it stays behind the modal */}
      <div className="relative z-0 flex justify-evenly items-center py-6 px-4 pb-8">
        <button 
          onClick={handleUndo}
          disabled={history.length === 0}
          className="w-12 h-12 rounded-full bg-surface-elevated flex items-center justify-center text-yellow-500 shadow-lg active:scale-95 transition-transform disabled:opacity-30"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
        
        <button 
          onClick={() => handleSwipe('left')}
          className="w-16 h-16 rounded-full bg-surface-elevated flex items-center justify-center text-accent-red shadow-lg border border-accent-red/20 active:scale-95 transition-transform"
        >
          <X className="w-8 h-8 stroke-[3]" />
        </button>
        
        <button 
          onClick={() => handleSwipe('up')}
          className="w-12 h-12 rounded-full bg-surface-elevated flex items-center justify-center text-primary shadow-lg active:scale-95 transition-transform"
        >
          <Zap className="w-5 h-5 fill-current" />
        </button>
        
        <button 
          onClick={() => handleSwipe('right')}
          className="w-16 h-16 rounded-full bg-surface-elevated flex items-center justify-center text-accent-green shadow-lg border border-accent-green/20 active:scale-95 transition-transform"
        >
          <Heart className="w-8 h-8 fill-current" />
        </button>
      </div>
    </div>
  );
}