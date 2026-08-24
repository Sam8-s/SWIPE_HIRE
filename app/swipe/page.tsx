"use client";

import React, { useState } from 'react';
import { SlidersHorizontal, Sparkles, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { CardStack } from '@/components/cards/CardStack';
import { MOCK_JOBS, MOCK_USER, MOCK_ANALYSIS } from '@/lib/mockData';
import { calculateMatchScore } from '@/lib/matchScore';
import { Job, LocationType } from '@/types/job';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function SwipePage() {
  const [rightSwipeCount, setRightSwipeCount] = useState(0);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LocationType | 'all'>('all');
  const [minMatchThreshold, setMinMatchThreshold] = useState(50);
  const [showFilters, setShowFilters] = useState(false);

  // Calculate match scores for all mock jobs and filter them dynamically
  const processedJobs: Job[] = MOCK_JOBS.map(job => ({
    ...job,
    matchScore: calculateMatchScore(
      {
        skills: MOCK_USER.skills,
        yearsExperience: MOCK_USER.yearsExperience,
        preferredLocation: MOCK_USER.preferredLocation
      },
      job
    )
  }));

  const filteredJobs = processedJobs.filter(job => {
    const matchesLocation = selectedLocation === 'all' || job.locationType === selectedLocation;
    const matchesThreshold = (job.matchScore ?? 0) >= minMatchThreshold;
    return matchesLocation && matchesThreshold;
  });

  const handleSwipeRight = (job: Job) => {
    toast.success(`Saved ${job.title} at ${job.company}! ❤️`, {
      position: 'top-center',
      style: { background: '#1B1E2B', color: '#fff', border: '1px solid #2A2E3D' }
    });
    
    const newCount = rightSwipeCount + 1;
    setRightSwipeCount(newCount);

    // Trigger AI skill gap panel automatically every 10 right swipes
    if (newCount > 0 && newCount % 10 === 0) {
      setIsPanelOpen(true);
      toast('AI Skill Gap Analysis unlocked!', { icon: '✨' });
    }
  };

  const handleSwipeUp = () => {
    setIsPanelOpen(true);
  };

 return (
    <main className="h-screen md:pl-64 overflow-hidden bg-[#0c0e14] flex justify-center">
      
      <div className="flex flex-col h-full max-w-md w-full pt-4 pb-20 relative">
        
        {/* Action Buttons (Cleaned up header) */}
        <div className="flex justify-end items-center px-4 mb-2 gap-2">
          <button 
            onClick={() => setIsPanelOpen(true)}
            className="relative p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-primary hover:bg-slate-800 transition-colors"
            title="AI Skill Gap Analysis"
          >
            <Sparkles className="w-5 h-5" />
            {rightSwipeCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {rightSwipeCount}
              </span>
            )}
          </button>
          
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-gray-400 hover:text-white transition-colors"
            title="Filter Jobs"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Drawer / Dropdown */}
        {showFilters && (
          <div className="mx-4 mb-4 p-4 bg-slate-900 z-10 relative rounded-2xl border border-slate-800 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-white">Match & Location Filters</h3>
              <button onClick={() => setShowFilters(false)} className="text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs text-gray-400 block mb-2">Location Type</label>
              <div className="flex gap-2 flex-wrap">
                {(['all', 'remote', 'hybrid', 'onsite'] as const).map(loc => (
                  <button
                    key={loc}
                    onClick={() => setSelectedLocation(loc)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                      selectedLocation === loc 
                        ? 'bg-primary text-white' 
                        : 'bg-slate-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Minimum Match Score</span>
                <span className="text-primary font-semibold">{minMatchThreshold}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="90" 
                step="10"
                value={minMatchThreshold}
                onChange={(e) => setMinMatchThreshold(Number(e.target.value))}
                className="w-full accent-primary bg-slate-800 rounded-lg appearance-none cursor-pointer h-2"
              />
            </div>
          </div>
        )}

        {/* Card Stack Area */}
        <div className="flex-1 flex items-center justify-center w-full relative z-0">
          {filteredJobs.length > 0 ? (
            <CardStack 
              jobs={filteredJobs} 
              onSwipeRight={handleSwipeRight} 
              onSwipeUp={handleSwipeUp} 
            />
          ) : (
            <div className="text-center px-6">
              <p className="text-gray-400 mb-4">No jobs match your current filter criteria.</p>
              <Button onClick={() => { setSelectedLocation('all'); setMinMatchThreshold(0); }} variant="outline">
                Reset Filters
              </Button>
            </div>
          )}
        </div>

        {/* AI Skill Gap Responsive Modal */}
        {isPanelOpen && (
          <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 md:p-6">
            
            {/* 
              Responsive changes: 
              - max-w-2xl (Wider on desktop)
              - md:rounded-3xl (Rounds all corners on desktop)
              - md:h-auto (Allows it to center perfectly instead of sticking to the bottom)
            */}
            <div className="w-full max-w-md md:max-w-2xl bg-[#0c0e14] border-t md:border border-slate-800 rounded-t-3xl md:rounded-3xl h-[85vh] md:h-auto md:max-h-[85vh] flex flex-col overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] animate-in slide-in-from-bottom md:zoom-in-95 duration-300">
              
              <div className="flex justify-between items-center p-6 border-b border-slate-800 bg-slate-900/80 shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-bold text-white tracking-tight">AI Skill Gap Analysis</h2>
                </div>
                <button 
                  onClick={() => setIsPanelOpen(false)}
                  className="p-2 bg-slate-800 rounded-full text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto flex-1 space-y-8">
                
                <div className="bg-primary/10 border border-primary/20 rounded-2xl p-5">
                  <p className="text-sm text-primary font-bold mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />  AI Insight
                  </p>
                  <p className="text-sm text-gray-300 leading-relaxed">
                    Based on your recent swipes, recruiters for these roles are prioritizing <span className="text-white font-bold">TypeScript</span> and <span className="text-white font-bold">PostgreSQL</span>. Mastering these will increase your interview callback rate by an estimated 45%.
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Top Missing Skills</h3>
                  {/* Grid layout adapts from 1 column on mobile to 2 on desktop */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {MOCK_ANALYSIS.missingSkills.map((item, idx) => (
                      <div key={idx} className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 flex justify-between items-center">
                        <div>
                          <span className="font-bold text-white text-sm">{item.missingSkill}</span>
                          <p className="text-[11px] text-gray-400 mt-0.5">Found in {item.frequency} saved jobs</p>
                        </div>
                        <Badge variant="default" className="bg-primary/20 text-primary border-0">High Priority</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Recommended Action Plan</h3>
                  <div className="space-y-4">
                    {MOCK_ANALYSIS.projects.map((proj) => (
                      <div key={proj.id} className="bg-slate-900/30 p-5 md:p-6 rounded-2xl border border-slate-800 space-y-4">
                        
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h4 className="font-bold text-white text-base mb-1">{proj.title}</h4>
                            <p className="text-sm text-gray-400 leading-relaxed">{proj.description}</p>
                          </div>
                        </div>

                        {/* Detailed Explanation Block */}
                        <div className="bg-black/40 rounded-xl p-4 border border-slate-800/50">
                          <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Why build this?</p>
                          <ul className="list-disc list-inside text-sm text-gray-300 space-y-1.5">
                            <li>Demonstrates production-ready architecture to recruiters.</li>
                            <li>Bridges your current knowledge gap in <span className="text-white font-medium">{proj.techStack[0]}</span>.</li>
                            <li>Gives you a tangible link to add to your SwipeHire "Proof of Skill" dashboard.</li>
                          </ul>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          {proj.techStack.map(t => (
                            <Badge key={t} variant="outline" className="bg-slate-800/50 border-slate-700 text-gray-300">
                              {t}
                            </Badge>
                          ))}
                        </div>

                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}
        
      </div>
    </main>
  );

}