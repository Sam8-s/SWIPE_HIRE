"use client";

import React, { useState } from 'react';
import { motion, useMotionValue, useTransform, useAnimation, PanInfo, AnimatePresence } from 'framer-motion';
import { MapPin, Briefcase, DollarSign, X, Heart, Zap } from 'lucide-react';
import { Job } from '@/types/job';
import { Badge } from '@/components/ui/Badge';

interface SwipeCardProps {
  job: Job;
  isTop: boolean;
  matchScore: number;
  index: number;
  exitDirection: 'left' | 'right' | 'up' | null;
  onSwipe: (direction: 'left' | 'right' | 'up') => void;
}

export function SwipeCard({ job, isTop, matchScore, index, exitDirection, onSwipe }: SwipeCardProps) {
  const [expanded, setExpanded] = useState(false);
  const controls = useAnimation();

  // Drag Physics setup
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotate = useTransform(x, [-300, 300], [-15, 15]);
  const rightOpacity = useTransform(x, [0, 150], [0, 1]);
  const leftOpacity = useTransform(x, [0, -150], [0, 1]);
  const upOpacity = useTransform(y, [0, -150], [0, 1]); 

  const scale = isTop ? 1 : 1 - index * 0.05;
  const yOffset = isTop ? 0 : index * 12;

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-accent-green';
    if (score >= 60) return 'text-yellow-500';
    return 'text-accent-red';
  };

  const handleDragEnd = async (e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const threshold = 100;
    const velocity = info.velocity;

    if (info.offset.x > threshold || velocity.x > 800) {
      await controls.start({ x: 500, transition: { duration: 0.2 } });
      onSwipe('right');
    } else if (info.offset.x < -threshold || velocity.x < -800) {
      await controls.start({ x: -500, transition: { duration: 0.2 } });
      onSwipe('left');
    } else if (info.offset.y < -threshold || velocity.y < -800) {
      await controls.start({ y: -500, transition: { duration: 0.2 } });
      onSwipe('up');
    } else {
      controls.start({ x: 0, y: 0, transition: { type: 'spring', stiffness: 300, damping: 20 } });
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (Math.abs(x.get()) < 5 && Math.abs(y.get()) < 5) {
      setExpanded(true);
    }
  };

  const exitAnimation = {
    x: exitDirection === 'left' ? -500 : exitDirection === 'right' ? 500 : 0,
    y: exitDirection === 'up' ? -500 : 0,
    opacity: 0,
    transition: { duration: 0.2 }
  };

  return (
    <motion.div
      className="absolute w-[calc(100%-2rem)] h-[calc(100%-1rem)] max-h-[540px] will-change-transform"
      style={{ x, y, rotate, scale, y: yOffset, zIndex: 10 - index }}
      // Disable drag when expanded so you can scroll down the job details!
      drag={isTop && !expanded ? true : false}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.6}
      onDragEnd={handleDragEnd}
      animate={controls}
      exit={exitAnimation}
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale, opacity: 1, y: yOffset }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <div 
          className="relative w-full h-full bg-slate-900 rounded-3xl overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-slate-700"
          onClick={!expanded ? handleClick : undefined}
          style={{ cursor: expanded ? 'default' : (isTop ? 'grab' : 'auto') }}
      >
        {/* Drag Overlays */}
        <motion.div style={{ opacity: rightOpacity }} className="absolute inset-0 z-20 bg-accent-green/20 pointer-events-none flex items-center justify-center">
          <div className="border-4 border-accent-green rounded-full p-4 transform rotate-12">
            <Heart className="w-16 h-16 text-accent-green" fill="currentColor" />
          </div>
        </motion.div>
        <motion.div style={{ opacity: leftOpacity }} className="absolute inset-0 z-20 bg-accent-red/20 pointer-events-none flex items-center justify-center">
          <div className="border-4 border-accent-red rounded-full p-4 transform -rotate-12">
            <X className="w-16 h-16 text-accent-red stroke-[3]" />
          </div>
        </motion.div>
        <motion.div style={{ opacity: upOpacity }} className="absolute inset-0 z-20 bg-primary/20 pointer-events-none flex flex-col items-center justify-center">
          <div className="border-4 border-primary rounded-full p-4 mb-2">
            <Zap className="w-16 h-16 text-primary" fill="currentColor" />
          </div>
          <span className="text-primary font-bold tracking-wider uppercase bg-slate-800/90 px-4 py-1 rounded-full">Analyze Gap</span>
        </motion.div>

        {/* Standard Card Content (Front side) */}
        <div className="flex flex-col h-full p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-400 mb-1">{job.company}</p>
              <h2 className="text-2xl font-bold text-white leading-tight">{job.title}</h2>
            </div>
            <div className="flex flex-col items-center bg-slate-950 p-2 rounded-xl border border-slate-700 shrink-0">
              <span className={`text-lg font-bold ${getScoreColor(matchScore)}`}>{matchScore}%</span>
              <span className="text-[10px] text-gray-400 uppercase tracking-wider">Match</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            <Badge variant="outline"><MapPin className="w-3 h-3 mr-1 inline" /> {job.locationType}</Badge>
            <Badge variant="outline"><Briefcase className="w-3 h-3 mr-1 inline" /> {job.experienceLevel}</Badge>
            <Badge variant="outline"><DollarSign className="w-3 h-3 mr-1 inline" /> {job.salaryRange}</Badge>
          </div>

          <div className="flex-1 overflow-hidden">
            <h3 className="text-sm font-semibold text-gray-300 mb-2 uppercase tracking-wide">Required Skills</h3>
            <div className="flex flex-wrap gap-2 mb-4">
              {job.requiredSkills.slice(0, 5).map(skill => (
                <Badge key={skill} variant="default">{skill}</Badge>
              ))}
              {job.requiredSkills.length > 5 && (
                <Badge variant="default">+{job.requiredSkills.length - 5} more</Badge>
              )}
            </div>
            
            <h3 className="text-sm font-semibold text-gray-300 mb-2 uppercase tracking-wide">About the Role</h3>
            <p className="text-gray-400 text-sm line-clamp-4 leading-relaxed">
              {job.description}
            </p>
          </div>

          <div className="mt-auto pt-4 flex justify-center w-full">
            <div className="w-12 h-1.5 bg-gray-600 rounded-full opacity-50" />
          </div>
        </div>

        {/* EXPANDED MODAL (Now perfectly trapped INSIDE the card) */}
        <AnimatePresence>
          {expanded && (
            <motion.div 
              initial={{ y: "100%" }} 
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="absolute inset-0 z-50 bg-[#0c0e14] flex flex-col h-full w-full"
            >
              {/* Modal Header */}
              <div className="flex justify-between items-center p-4 border-b border-slate-800 bg-slate-900/80 shrink-0">
                <h3 className="font-bold text-white text-sm">Job Details</h3>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpanded(false);
                  }} 
                  className="p-2 bg-slate-800 rounded-full text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Scrollable Content */}
              <div className="p-6 overflow-y-auto flex-1 space-y-6">
                <div>
                  <h1 className="text-xl font-bold text-white mb-1">{job.title}</h1>
                  <p className="text-primary font-medium text-xs">{job.company} • {job.locationType}</p>
                </div>
                
                <div className="space-y-5 text-sm">
                  <div>
                    <h4 className="font-semibold text-gray-400 uppercase tracking-wider mb-2 text-xs">Description</h4>
                    <p className="text-gray-300 leading-relaxed">{job.description}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-gray-400 uppercase tracking-wider mb-2 text-xs">Responsibilities</h4>
                    <ul className="list-disc pl-5 space-y-2 text-gray-300">
                      {job.responsibilities.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-gray-400 uppercase tracking-wider mb-2 text-xs">Requirements</h4>
                    <ul className="list-disc pl-5 space-y-2 text-gray-300">
                      {job.requirements.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </motion.div>
  );
}