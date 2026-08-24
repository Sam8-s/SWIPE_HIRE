"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  Settings, 
  LogOut, 
  Briefcase, 
  GraduationCap, 
  MapPin, 
  DollarSign, 
  Edit3, 
  Check, 
  X,
  Camera
} from 'lucide-react';
import toast from 'react-hot-toast';
import { MOCK_USER } from '@/lib/mockData';
import { UserProfile } from '@/types/user';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile>(MOCK_USER);
  const [isEditing, setIsEditing] = useState(false);
  const [editedUser, setEditedUser] = useState<UserProfile>(MOCK_USER);

  const handleSave = () => {
    setUser(editedUser);
    setIsEditing(false);
    toast.success('Profile updated successfully!', {
      style: { background: '#1B1E2B', color: '#fff', border: '1px solid #2A2E3D' }
    });
  };

  const handleCancel = () => {
    setEditedUser(user);
    setIsEditing(false);
  };

  const handleLogout = () => {
    toast('Logging out...', { icon: '👋' });
    // In Phase 3, this will call supabase.auth.signOut() and redirect to /login
  };

  // Profile Strength SVG properties
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (user.profileStrength / 100) * circumference;

  return (
    <main className="flex flex-col h-screen max-w-3xl mx-auto pt-8 md:pt-12 md:pl-64 pb-24 overflow-hidden">
      
      {/* Top Bar */}
      <div className="px-6 mb-6 shrink-0 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white tracking-tight">Profile</h1>
        <div className="flex gap-2">
          {!isEditing && (
            <>
              <button onClick={() => setIsEditing(true)} className="p-2 text-gray-400 hover:text-white transition-colors bg-surface-elevated rounded-full">
                <Edit3 className="w-5 h-5" />
              </button>
              <button onClick={handleLogout} className="p-2 text-accent-red hover:bg-accent-red/10 transition-colors bg-surface-elevated rounded-full">
                <LogOut className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 space-y-6 pb-6">
        
        {/* Profile Header Card */}
        <div className="glass-card rounded-3xl p-6 border border-border relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10" />
          
          <div className="flex items-center gap-5 relative z-10">
            {/* Avatar & Strength Ring */}
            <div className="relative flex items-center justify-center w-20 h-20 shrink-0">
              <svg className="absolute inset-0 transform -rotate-90 w-full h-full">
                <circle cx="40" cy="40" r={radius} stroke="currentColor" strokeWidth="4" fill="transparent" className="text-surface" />
                <motion.circle
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  cx="40" cy="40" r={radius} stroke="currentColor" strokeWidth="4" fill="transparent"
                  strokeDasharray={circumference} className="text-primary" strokeLinecap="round"
                />
              </svg>
              <div className="w-14 h-14 bg-surface-elevated rounded-full flex items-center justify-center border border-border overflow-hidden group relative">
                <User className="w-6 h-6 text-gray-400" />
                {isEditing && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>
            </div>

            {/* Basic Info */}
            <div className="flex-1 min-w-0">
              {isEditing ? (
                <input 
                  type="text" 
                  value={editedUser.name}
                  onChange={(e) => setEditedUser({...editedUser, name: e.target.value})}
                  className="w-full bg-surface border border-border rounded text-lg font-bold text-white px-2 py-1 mb-1 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              ) : (
                <h2 className="text-xl font-bold text-white truncate">{user.name}</h2>
              )}
              <p className="text-sm text-primary mb-1 truncate">{user.currentRole}</p>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Strength</span>
                <span className="text-xs font-bold text-white">{user.profileStrength}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Form / View Area */}
        <AnimatePresence mode="wait">
          {!isEditing ? (
            /* VIEW MODE */
            <motion.div 
              key="view"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Details */}
              <div className="glass-card rounded-2xl p-5 border border-border space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-surface rounded-lg"><Briefcase className="w-4 h-4 text-primary" /></div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Experience</p>
                    <p className="text-sm text-white">{user.yearsExperience} Year{user.yearsExperience !== 1 ? 's' : ''} ({user.currentSituation})</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-surface rounded-lg"><GraduationCap className="w-4 h-4 text-primary" /></div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Education</p>
                    <p className="text-sm text-white">{user.education}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-surface rounded-lg"><MapPin className="w-4 h-4 text-primary" /></div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Location Preference</p>
                    <p className="text-sm text-white capitalize">{user.preferredLocation}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-surface rounded-lg"><DollarSign className="w-4 h-4 text-primary" /></div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Salary Expectation</p>
                    <p className="text-sm text-white">${(user.salaryMin / 1000).toFixed(0)}k - ${(user.salaryMax / 1000).toFixed(0)}k</p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 mb-8">

                {/* Skills */}
                <div className="mb-8">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">My Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {/* <span className="px-3 py-1 bg-slate-800 text-gray-300 rounded-lg text-sm border border-slate-700">JavaScript</span>
                    <span className="px-3 py-1 bg-slate-800 text-gray-300 rounded-lg text-sm border border-slate-700">React</span>
                    <span className="px-3 py-1 bg-slate-800 text-gray-300 rounded-lg text-sm border border-slate-700">Python</span> */}
                      {user.skills.map(skill => (
                    <Badge key={skill} variant="default">{skill}</Badge>
                  ))}
                  </div>
                </div>

                  {/* Target Roles */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Target Roles</h3>
                  <div className="flex flex-wrap gap-2">
                    {/* <span className="px-3 py-1 bg-transparent text-white rounded-full text-sm border border-slate-600">Full Stack Engineer</span>
                    <span className="px-3 py-1 bg-transparent text-white rounded-full text-sm border border-slate-600">AI/ML Engineer</span> */}
                      {user.targetRoles.map(role => (
                      <Badge key={role} variant="purple">{role}</Badge>
                    ))}
                  </div>
                </div>

              </div>

            </motion.div>
          ) : (
            /* EDIT MODE */
            <motion.div 
              key="edit"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="space-y-4 glass-card p-5 rounded-2xl border border-border">
                
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Current Role</label>
                  <input type="text" value={editedUser.currentRole} onChange={(e) => setEditedUser({...editedUser, currentRole: e.target.value})} className="w-full bg-surface border border-border rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Experience (Yrs)</label>
                    <input type="number" value={editedUser.yearsExperience} onChange={(e) => setEditedUser({...editedUser, yearsExperience: parseInt(e.target.value) || 0})} className="w-full bg-surface border border-border rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Location</label>
                    <select value={editedUser.preferredLocation} onChange={(e) => setEditedUser({...editedUser, preferredLocation: e.target.value as any})} className="w-full bg-surface border border-border rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary">
                      <option value="remote">Remote</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="onsite">Onsite</option>
                      <option value="any">Any</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Education</label>
                  <input type="text" value={editedUser.education} onChange={(e) => setEditedUser({...editedUser, education: e.target.value})} className="w-full bg-surface border border-border rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Skills (Comma separated)</label>
                  <textarea 
                    value={editedUser.skills.join(', ')} 
                    onChange={(e) => setEditedUser({...editedUser, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})}
                    className="w-full bg-surface border border-border rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary h-20 resize-none" 
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <Button variant="ghost" fullWidth onClick={handleCancel}>Cancel</Button>
                <Button variant="primary" fullWidth onClick={handleSave}>Save Changes</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}