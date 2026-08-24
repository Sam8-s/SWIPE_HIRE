"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Github, Globe, Award, ChevronDown, ChevronUp } from 'lucide-react';
import confetti from 'canvas-confetti';
import { RoadmapItem } from '@/types/roadmap';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface RoadmapTimelineProps {
  items: RoadmapItem[];
  onToggle: (id: string, currentStatus: boolean) => void;
}

export function RoadmapTimeline({ items, onToggle }: RoadmapTimelineProps) {
  const [expandedFormId, setExpandedFormId] = useState<string | null>(null);

  const handleComplete = (item: RoadmapItem) => {
    const isCompleting = !item.completed;
    onToggle(item.id, item.completed);
    
    if (isCompleting) {
      // Fire confetti from the center of the screen
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366F1', '#10B981', '#8B5CF6'] // primary, green, purple
      });
      // Auto-expand the proof form so they can attach their links
      setExpandedFormId(item.id);
    } else {
      if (expandedFormId === item.id) setExpandedFormId(null);
    }
  };

  const getTypeConfig = (type: string) => {
    switch (type) {
      case 'project': return { icon: '🛠', label: 'Project', variant: 'purple' as const };
      case 'cert': return { icon: '🏅', label: 'Certification', variant: 'warning' as const };
      case 'skill': return { icon: '⚡', label: 'Skill', variant: 'success' as const };
      default: return { icon: '📌', label: 'Task', variant: 'default' as const };
    }
  };

  return (
    <div className="relative border-l-2 border-border ml-4 space-y-6 pb-6">
      <AnimatePresence>
        {items.map((item, index) => {
          const typeConfig = getTypeConfig(item.type);
          const isExpanded = expandedFormId === item.id;

          return (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative pl-6"
            >
              {/* Timeline Node */}
              <button 
                onClick={() => handleComplete(item)}
                className="absolute -left-[11px] top-1.5 bg-background rounded-full transition-transform active:scale-90"
              >
                {item.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-accent-green fill-accent-green/20" />
                ) : (
                  <Circle className="w-5 h-5 text-gray-500 hover:text-primary transition-colors" />
                )}
              </button>

              {/* Content Card */}
              <div className={`glass-card rounded-2xl p-4 border transition-colors ${item.completed ? 'border-accent-green/30 bg-accent-green/5' : 'border-border'}`}>
                <div className="flex justify-between items-start gap-3 mb-2">
                  <h4 className={`text-sm font-bold leading-tight ${item.completed ? 'text-gray-300 line-through' : 'text-white'}`}>
                    {item.title}
                  </h4>
                  <Badge variant={typeConfig.variant} className="shrink-0 text-[10px]">
                    <span className="mr-1">{typeConfig.icon}</span> {typeConfig.label}
                  </Badge>
                </div>
                
                <p className="text-xs text-gray-400 leading-relaxed mb-3">
                  {item.description}
                </p>

                {/* Proof of Skill Toggle (Only visible if completed) */}
                {item.completed && (
                  <button 
                    onClick={() => setExpandedFormId(isExpanded ? null : item.id)}
                    className="flex items-center text-xs font-medium text-primary hover:text-primary-hover transition-colors"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4 mr-1" /> : <ChevronDown className="w-4 h-4 mr-1" />}
                    {item.proof ? 'Edit Proof of Skill' : 'Attach Proof of Skill'}
                  </button>
                )}

                {/* Expandable Form */}
                <AnimatePresence>
                  {isExpanded && item.completed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-4 mt-3 border-t border-border space-y-3">
                        
                        {item.type === 'project' && (
                          <>
                            <div className="relative">
                              <Github className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                              <input 
                                type="url" 
                                placeholder="GitHub Repository URL" 
                                defaultValue={item.proof?.githubUrl}
                                className="w-full bg-surface border border-border rounded-lg py-2 pl-9 pr-3 text-xs text-white placeholder:text-gray-600 focus:ring-1 focus:ring-primary outline-none"
                              />
                            </div>
                            <div className="relative">
                              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                              <input 
                                type="url" 
                                placeholder="Live Deployment URL (Optional)" 
                                defaultValue={item.proof?.deployedUrl}
                                className="w-full bg-surface border border-border rounded-lg py-2 pl-9 pr-3 text-xs text-white placeholder:text-gray-600 focus:ring-1 focus:ring-primary outline-none"
                              />
                            </div>
                          </>
                        )}

                        {(item.type === 'cert' || item.type === 'skill') && (
                          <div className="relative">
                            <Award className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input 
                              type="url" 
                              placeholder="Credential or Badge URL" 
                              defaultValue={item.proof?.certBadgeUrl}
                              className="w-full bg-surface border border-border rounded-lg py-2 pl-9 pr-3 text-xs text-white placeholder:text-gray-600 focus:ring-1 focus:ring-primary outline-none"
                            />
                          </div>
                        )}

                        <Button size="sm" variant="secondary" fullWidth onClick={() => setExpandedFormId(null)}>
                          Save Links
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}