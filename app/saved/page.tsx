"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Briefcase, 
  MapPin, 
  DollarSign, 
  Search, 
  HeartCrack,
  ChevronDown
} from 'lucide-react';
import toast from 'react-hot-toast';
import { MOCK_SAVED_JOBS } from '@/lib/mockData';
import { SavedJob, ApplicationStatus } from '@/types/job';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

// Tab configuration
const TABS: { label: string; value: ApplicationStatus | 'ALL' }[] = [
  { label: 'All Saved', value: 'ALL' },
  { label: 'Not Applied', value: 'NOT_APPLIED' },
  { label: 'Applied', value: 'APPLIED' },
  { label: 'Interviewing', value: 'INTERVIEWING' },
  { label: 'Offer', value: 'OFFER' },
  { label: 'Rejected', value: 'REJECTED' },
];

export default function SavedJobsPage() {
  const [jobs, setJobs] = useState<SavedJob[]>(MOCK_SAVED_JOBS);
  const [activeTab, setActiveTab] = useState<ApplicationStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter jobs based on active tab and search query
  const filteredJobs = jobs.filter(job => {
    const matchesTab = activeTab === 'ALL' || job.status === activeTab;
    const matchesSearch = 
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      job.company.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesTab && matchesSearch;
  });

  // Handle status update
  const handleStatusChange = (jobId: string, newStatus: ApplicationStatus) => {
    setJobs(prevJobs => 
      prevJobs.map(job => 
        job.id === jobId 
          ? { ...job, status: newStatus, updatedAt: new Date().toISOString() } 
          : job
      )
    );
    toast.success('Status updated', {
      style: { background: '#1B1E2B', color: '#fff', border: '1px solid #2A2E3D' }
    });
  };

  // Helper to color-code statuses
  const getStatusColor = (status: ApplicationStatus) => {
    switch (status) {
      case 'OFFER': return 'text-accent-green bg-accent-green/10 border-accent-green/20';
      case 'INTERVIEWING': return 'text-primary bg-primary/10 border-primary/20';
      case 'APPLIED': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
      case 'REJECTED': return 'text-accent-red bg-accent-red/10 border-accent-red/20';
      default: return 'text-gray-400 bg-surface border-border';
    }
  };

  return (
    <main className="flex flex-col h-screen max-w-md mx-auto pt-4 pb-24 overflow-hidden bg-background">
      
      {/* Header & Search */}
      <div className="px-6 mb-4 space-y-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Saved Jobs</h1>
          <p className="text-sm text-gray-400">Track your applications and progress</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input 
            type="text" 
            placeholder="Search company or role..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-elevated border border-border rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          />
        </div>
      </div>

      {/* Horizontally Scrollable Tabs */}
      <div className="px-6 mb-2 shrink-0 overflow-x-auto hide-scrollbar">
        <div className="flex gap-2 pb-2">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-medium transition-colors ${
                activeTab === tab.value 
                  ? 'bg-primary text-white' 
                  : 'bg-surface-elevated text-gray-400 hover:text-gray-200 border border-border'
              }`}
            >
              {tab.label}
              {tab.value === 'ALL' && (
                <span className="ml-2 bg-black/20 px-1.5 py-0.5 rounded-md text-[10px]">
                  {jobs.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Job List */}
      <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredJobs.length > 0 ? (
            filteredJobs.map((job) => (
              <motion.div
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                key={job.id}
                className="glass-card rounded-2xl p-4 border border-border flex flex-col gap-4"
              >
                {/* Card Header: Title & Status */}
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1">
                    <p className="text-xs font-medium text-primary mb-1">{job.company}</p>
                    <h3 className="text-base font-bold text-white leading-tight mb-2">{job.title}</h3>
                    
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className="text-[10px] py-0.5"><MapPin className="w-3 h-3 mr-1" /> {job.locationType}</Badge>
                      <Badge variant="outline" className="text-[10px] py-0.5"><DollarSign className="w-3 h-3 mr-1" /> {job.salaryRange.split(' - ')[0]}+</Badge>
                    </div>
                  </div>

                  {/* Status Dropdown */}
                  <div className="relative shrink-0">
                    <select
                      value={job.status}
                      onChange={(e) => handleStatusChange(job.id, e.target.value as ApplicationStatus)}
                      className={`appearance-none text-xs font-semibold px-3 py-1.5 pr-8 rounded-lg border focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer transition-colors ${getStatusColor(job.status)}`}
                    >
                      <option value="NOT_APPLIED">Not Applied</option>
                      <option value="APPLIED">Applied</option>
                      <option value="INTERVIEWING">Interviewing</option>
                      <option value="OFFER">Offer</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none opacity-70" />
                  </div>
                </div>

                {/* Divider */}
                <div className="h-px w-full bg-border" />

                {/* Readiness Score Bar */}
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-xs font-medium text-gray-400">Readiness Score</span>
                    <span className={`text-sm font-bold ${job.readinessScore >= 80 ? 'text-accent-green' : job.readinessScore >= 60 ? 'text-yellow-500' : 'text-accent-red'}`}>
                      {job.readinessScore}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-surface rounded-full overflow-hidden border border-border">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${job.readinessScore}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className={`h-full rounded-full ${
                        job.readinessScore >= 80 ? 'bg-accent-green' : 
                        job.readinessScore >= 60 ? 'bg-yellow-500' : 
                        'bg-accent-red'
                      }`}
                    />
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            /* Empty State */
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="flex flex-col items-center justify-center text-center py-16 px-4"
            >
              <div className="w-16 h-16 bg-surface-elevated rounded-full flex items-center justify-center mb-4">
                <HeartCrack className="w-8 h-8 text-gray-500" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">No jobs found</h3>
              <p className="text-sm text-gray-400 mb-6">
                {searchQuery 
                  ? "We couldn't find any saved jobs matching your search." 
                  : "You haven't swiped right on any jobs in this category yet."}
              </p>
              <Button 
                variant="outline" 
                onClick={() => { setActiveTab('ALL'); setSearchQuery(''); }}
              >
                Clear Filters
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}