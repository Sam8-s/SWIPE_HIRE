"use client";

import React, { KeyboardEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getDataService } from '@/lib/data';
import { useAppState } from '@/lib/store/AppStateContext';
import { calculateProfileCompleteness } from '@/lib/readiness';
import { Badge, Button, Card, ProgressBar } from '@/components/ui';
import type {
  EmploymentSituation,
  OnboardingFormData,
  PreferredWorkMode,
  UserProfile,
} from '@/types';

interface ExtendedOnboardingForm extends OnboardingFormData {
  cityLocation: string;
  institution: string;
  resumeFileName: string;
  resumeUrl: string;
}

const DRAFT_KEY = 'swipehire_onboarding_draft_v1';

const INITIAL_FORM: ExtendedOnboardingForm = {
  situation: '',
  currentRole: '',
  yearsExp: '',
  education: '',
  institution: '',
  skills: [],
  targetRoles: [],
  preferredLocation: 'remote',
  cityLocation: '',
  salaryMin: 60000,
  salaryMax: 120000,
  resumeFileName: '',
  resumeUrl: '',
};

const SUGGESTED_SKILLS = [
  'JavaScript',
  'TypeScript',
  'Python',
  'React',
  'Next.js',
  'Node.js',
  'SQL',
  'PostgreSQL',
  'AWS',
  'Docker',
  'Go',
  'Tailwind CSS',
  'FastAPI',
  'Figma',
  'Git',
];

const ROLE_OPTIONS = [
  'Software Engineer',
  'Frontend Engineer',
  'Backend Engineer',
  'Full Stack Engineer',
  'Data Scientist',
  'ML Engineer',
  'Product Manager',
  'UX Designer',
  'DevOps Engineer',
  'Data Analyst',
];

const EDUCATION_OPTIONS = [
  'High School',
  'Associate Degree',
  'Bachelor Degree (B.Tech / B.E / B.Sc)',
  'Master Degree',
  'PhD',
  'Bootcamp Graduate',
  'Self-Taught',
];

const STEP_LABELS = [
  'Goals & Roles',
  'Skills',
  'Experience & Education',
  'Preferences',
  'Resume (Optional)',
  'Finish',
];

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, updateProfile } = useAppState();
  const [step, setStep] = useState(0); // 0..5 (6 steps)
  const [dir, setDir] = useState(1);
  const [form, setForm] = useState<ExtendedOnboardingForm>(INITIAL_FORM);
  const [skillInput, setSkillInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  // Resume draft if interrupted mid-wizard
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          step?: number;
          form?: Partial<ExtendedOnboardingForm>;
        };
        if (parsed.form) {
          setForm({ ...INITIAL_FORM, ...parsed.form });
        }
        if (
          typeof parsed.step === 'number' &&
          parsed.step >= 0 &&
          parsed.step <= 5
        ) {
          setStep(parsed.step);
        }
      }
    } catch {
      // ignore corrupted draft
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ step, form }));
    } catch {
      // ignore storage errors
    }
  }, [step, form]);

  function goNext() {
    setDir(1);
    setStep((s) => Math.min(s + 1, 5));
  }

  function goBack() {
    setDir(-1);
    setStep((s) => Math.max(s - 1, 0));
  }

  function addSkill(skill: string) {
    const clean = skill.trim();
    if (!clean || form.skills.includes(clean)) return;
    setForm((f) => ({ ...f, skills: [...f.skills, clean] }));
    setSkillInput('');
  }

  function removeSkill(skill: string) {
    setForm((f) => ({ ...f, skills: f.skills.filter((s) => s !== skill) }));
  }

  function handleSkillKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(skillInput);
    }
  }

  function toggleRole(role: string) {
    setForm((f) => ({
      ...f,
      targetRoles: f.targetRoles.includes(role)
        ? f.targetRoles.filter((r) => r !== role)
        : [...f.targetRoles, role],
    }));
  }

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setResumeError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!/\.(pdf|doc|docx)$/i.test(file.name)) {
      setResumeError('Only PDF, DOC, or DOCX files are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setResumeError('File size must be 5 MB or smaller.');
      return;
    }

    setUploadingResume(true);
    try {
      const service = getDataService();
      if (service.mode === 'supabase' && service.uploadResume) {
        const res = await service.uploadResume(file);
        setForm((f) => ({
          ...f,
          resumeFileName: res.fileName,
          resumeUrl: res.url,
        }));
      } else {
        setForm((f) => ({
          ...f,
          resumeFileName: file.name,
          resumeUrl: `local://resumes/${encodeURIComponent(file.name)}`,
        }));
      }
      toast.success(`Attached ${file.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Resume upload failed.';
      setResumeError(msg);
    } finally {
      setUploadingResume(false);
    }
  }

  async function saveAndFinish(skip = false) {
    setSaving(true);
    try {
      const nextProfile: UserProfile = {
        ...profile,
        headline:
          form.currentRole.trim() ||
          profile.headline ||
          (form.targetRoles[0] ? `Aspiring ${form.targetRoles[0]}` : 'Tech Builder'),
        location: form.cityLocation.trim() || profile.location,
        currentSituation:
          (form.situation as EmploymentSituation) || profile.currentSituation,
        yearsExperience: parseInt(form.yearsExp, 10) || profile.yearsExperience || 0,
        education: form.education
          ? [
              {
                id: profile.education[0]?.id ?? 'edu-onboarding',
                institution:
                  form.institution.trim() ||
                  profile.education[0]?.institution ||
                  'University / Self-Taught',
                degree: form.education,
              },
            ]
          : profile.education,
        skills:
          form.skills.length > 0
            ? form.skills.map((name) => ({
                name,
                level: 'intermediate' as const,
              }))
            : profile.skills,
        targetRoles:
          form.targetRoles.length > 0 ? form.targetRoles : profile.targetRoles,
        preferredWorkMode:
          (form.preferredLocation as PreferredWorkMode) ||
          profile.preferredWorkMode ||
          'any',
        expectedSalary: {
          min: form.salaryMin,
          max: form.salaryMax,
          currency: profile.expectedSalary.currency || 'USD',
        },
        resumeFileName: form.resumeFileName || profile.resumeFileName,
        resumeUrl: form.resumeUrl || profile.resumeUrl,
        onboardingComplete: true,
      };

      nextProfile.profileStrength = calculateProfileCompleteness(nextProfile);
      await updateProfile(nextProfile);

      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }

      toast.success(
        skip
          ? 'Skipped for now — your starter deck is ready!'
          : 'Profile saved! Your deck is scored and ready.'
      );
      router.push('/swipe');
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to save profile.';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const progress = ((step + 1) / 6) * 100;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Progress + Back + Skip */}
      <div className="px-4 pt-safe pt-5 pb-3 border-b border-border/50">
        <div className="flex items-center gap-3 max-w-xl mx-auto">
          {step > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={goBack}
              aria-label="Previous step"
              className="w-8 h-8 px-0 rounded-full flex-shrink-0"
              icon={<ArrowLeft className="w-4 h-4" />}
            />
          )}

          <div className="flex-1 space-y-1">
            <div className="flex justify-between text-[11px] text-text-muted font-medium">
              <span>{STEP_LABELS[step]}</span>
              <span>Step {step + 1} of 6</span>
            </div>
            <ProgressBar value={progress} variant="primary" />
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => void saveAndFinish(true)}
            disabled={saving}
            className="text-xs text-text-muted shrink-0"
          >
            Skip
          </Button>
        </div>
      </div>

      {/* Animated Wizard Body */}
      <div className="flex-1 overflow-x-hidden px-4 py-6 max-w-xl mx-auto w-full">
        <AnimatePresence initial={false} custom={dir} mode="wait">
          <motion.div
            key={step}
            custom={dir}
            initial={{ x: dir > 0 ? 40 : -40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir > 0 ? -40 : 40, opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            {/* Step 1: Goal & Target Roles */}
            {step === 0 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-text-primary">
                    What are your career goals?
                  </h1>
                  <p className="text-text-secondary text-sm mt-1">
                    Tell us your current stage and target roles to personalize
                    your job deck.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {['Student', 'Employed', 'Freelancing', 'Job Seeking'].map(
                    (s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => setForm((f) => ({ ...f, situation: s }))}
                        className={`p-4 rounded-2xl border text-left transition-all focus-visible:ring-2 focus-visible:ring-primary ${
                          form.situation === s
                            ? 'bg-primary/20 border-primary text-text-primary'
                            : 'bg-surface border-border text-text-secondary hover:border-slate-500'
                        }`}
                      >
                        <p className="font-semibold text-sm">{s}</p>
                      </button>
                    )
                  )}
                </div>

                <div>
                  <label
                    htmlFor="onb-headline"
                    className="text-xs uppercase tracking-wider text-text-muted block mb-2"
                  >
                    Current Title / Headline
                  </label>
                  <input
                    id="onb-headline"
                    type="text"
                    placeholder="e.g. CS Undergraduate, Frontend Developer..."
                    value={form.currentRole}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, currentRole: e.target.value }))
                    }
                    className="w-full px-4 py-3 bg-surface border border-border focus:border-primary rounded-xl text-sm text-text-primary outline-none"
                  />
                </div>

                <div>
                  <span className="text-xs uppercase tracking-wider text-text-muted block mb-2">
                    Target Roles
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ROLE_OPTIONS.map((role) => {
                      const active = form.targetRoles.includes(role);
                      return (
                        <Button
                          key={role}
                          size="sm"
                          variant={active ? 'primary' : 'outline'}
                          onClick={() => toggleRole(role)}
                          className="rounded-full h-8 text-xs"
                        >
                          {role}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Skills */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-text-primary">
                    What are your core skills?
                  </h1>
                  <p className="text-text-secondary text-sm mt-1">
                    Type a skill and press Enter, or tap suggestions below.
                  </p>
                </div>

                <div className="bg-surface border border-border focus-within:border-primary rounded-2xl p-3 min-h-[96px]">
                  <div className="flex flex-wrap gap-2 mb-2">
                    {form.skills.map((s) => (
                      <Badge key={s} variant="skill" size="md">
                        {s}
                        <button
                          type="button"
                          onClick={() => removeSkill(s)}
                          aria-label={`Remove ${s}`}
                          className="ml-1 text-indigo-300 hover:text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. React, TypeScript, Python..."
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={handleSkillKeyDown}
                    aria-label="Add a skill"
                    className="w-full bg-transparent text-text-primary text-sm placeholder:text-text-muted outline-none"
                  />
                </div>

                <div>
                  <p className="text-xs text-text-muted mb-2">Quick add</p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED_SKILLS.filter((s) => !form.skills.includes(s)).map(
                      (s) => (
                        <Button
                          key={s}
                          variant="outline"
                          size="sm"
                          onClick={() => addSkill(s)}
                          className="rounded-full h-8 px-3 text-xs"
                        >
                          + {s}
                        </Button>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Experience & Education */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-text-primary">
                    Experience &amp; Education
                  </h1>
                  <p className="text-text-secondary text-sm mt-1">
                    We&apos;ll align role seniority and match breakdowns to your
                    background.
                  </p>
                </div>

                <div className="space-y-2">
                  {[
                    { label: '< 1 year', value: '0', desc: 'Student / fresher' },
                    { label: '1–3 years', value: '2', desc: 'Junior professional' },
                    { label: '3–5 years', value: '4', desc: 'Mid-level' },
                    { label: '5+ years', value: '7', desc: 'Senior / Lead' },
                  ].map(({ label, value, desc }) => (
                    <button
                      type="button"
                      key={value}
                      onClick={() => setForm((f) => ({ ...f, yearsExp: value }))}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl border text-left transition-all focus-visible:ring-2 focus-visible:ring-primary ${
                        form.yearsExp === value
                          ? 'bg-primary/20 border-primary'
                          : 'bg-surface border-border hover:border-slate-500'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-sm text-text-primary">
                          {label}
                        </p>
                        <p className="text-xs text-text-muted">{desc}</p>
                      </div>
                      {form.yearsExp === value && (
                        <CheckCircle2 className="w-5 h-5 text-indigo-400" />
                      )}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="onb-edu"
                      className="text-xs uppercase tracking-wider text-text-muted block mb-1.5"
                    >
                      Education Level
                    </label>
                    <select
                      id="onb-edu"
                      value={form.education}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, education: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                    >
                      <option value="">Select education...</option>
                      {EDUCATION_OPTIONS.map((e) => (
                        <option key={e} value={e}>
                          {e}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="onb-inst"
                      className="text-xs uppercase tracking-wider text-text-muted block mb-1.5"
                    >
                      School / University (Optional)
                    </label>
                    <input
                      id="onb-inst"
                      type="text"
                      placeholder="e.g. JNTUH, MIT..."
                      value={form.institution}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, institution: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Preferences */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-text-primary">
                    Work &amp; Salary Preferences
                  </h1>
                  <p className="text-text-secondary text-sm mt-1">
                    Set your preferred work mode, location, and compensation
                    range.
                  </p>
                </div>

                <div>
                  <span className="text-xs uppercase tracking-wider text-text-muted block mb-2">
                    Preferred Work Mode
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: 'remote', label: 'Remote' },
                      { value: 'hybrid', label: 'Hybrid' },
                      { value: 'onsite', label: 'On-site' },
                      { value: 'any', label: 'Any' },
                    ].map(({ value, label }) => (
                      <button
                        type="button"
                        key={value}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            preferredLocation: value as PreferredWorkMode,
                          }))
                        }
                        className={`flex items-center justify-between p-3.5 rounded-xl border text-sm font-medium transition-all focus-visible:ring-2 focus-visible:ring-primary ${
                          form.preferredLocation === value
                            ? 'bg-primary/20 border-primary text-text-primary'
                            : 'bg-surface border-border text-text-secondary hover:border-slate-500'
                        }`}
                      >
                        {label}
                        {form.preferredLocation === value && (
                          <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="onb-city"
                    className="text-xs uppercase tracking-wider text-text-muted block mb-1.5"
                  >
                    Preferred City / Country
                  </label>
                  <input
                    id="onb-city"
                    type="text"
                    placeholder="e.g. San Francisco, London, Hyderabad..."
                    value={form.cityLocation}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, cityLocation: e.target.value }))
                    }
                    className="w-full px-4 py-3 bg-surface border border-border focus:border-primary rounded-xl text-sm text-text-primary outline-none"
                  />
                </div>

                <Card className="p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-text-primary">
                      Expected Salary Range
                    </span>
                    <Badge variant="success" size="sm">
                      ${(form.salaryMin / 1000).toFixed(0)}k – $
                      {(form.salaryMax / 1000).toFixed(0)}k / yr
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-text-muted">
                      <span>Minimum</span>
                      <span>${(form.salaryMin / 1000).toFixed(0)}k</span>
                    </div>
                    <input
                      type="range"
                      min={30000}
                      max={250000}
                      step={5000}
                      value={form.salaryMin}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          salaryMin: Math.min(
                            Number(e.target.value),
                            f.salaryMax - 10000
                          ),
                        }))
                      }
                      aria-label="Minimum salary"
                      className="w-full accent-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-text-muted">
                      <span>Maximum</span>
                      <span>${(form.salaryMax / 1000).toFixed(0)}k</span>
                    </div>
                    <input
                      type="range"
                      min={40000}
                      max={300000}
                      step={5000}
                      value={form.salaryMax}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          salaryMax: Math.max(
                            Number(e.target.value),
                            f.salaryMin + 10000
                          ),
                        }))
                      }
                      aria-label="Maximum salary"
                      className="w-full accent-indigo-500"
                    />
                  </div>
                </Card>
              </div>
            )}

            {/* Step 5: Optional Resume Upload */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-text-primary">
                    Upload your resume (optional)
                  </h1>
                  <p className="text-text-secondary text-sm mt-1">
                    Boost your Resume Strength score or continue without one and
                    add it later in Profile.
                  </p>
                </div>

                <Card className="p-8 text-center border-dashed border-2 border-border space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary/15 text-indigo-400 flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      PDF, DOC, or DOCX up to 5 MB
                    </p>
                    <p className="text-xs text-text-muted mt-1">
                      Stored securely in your private folder.
                    </p>
                  </div>
                  <label
                    htmlFor="onb-resume"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {uploadingResume ? 'Uploading...' : 'Select Resume File'}
                  </label>
                  <input
                    id="onb-resume"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleResumeUpload}
                    className="sr-only"
                  />

                  {form.resumeFileName && (
                    <div className="pt-2 flex justify-center">
                      <Badge
                        variant="success"
                        size="md"
                        icon={<FileText className="w-3.5 h-3.5" />}
                      >
                        {form.resumeFileName}
                      </Badge>
                    </div>
                  )}
                  {resumeError && (
                    <p className="text-xs text-red-400">{resumeError}</p>
                  )}
                </Card>
              </div>
            )}

            {/* Step 6: Finish */}
            {step === 5 && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <Badge
                    variant="success"
                    size="md"
                    icon={<Sparkles className="w-3.5 h-3.5" />}
                  >
                    All Set!
                  </Badge>
                  <h1 className="text-2xl font-bold text-text-primary">
                    Your personalized job deck is ready
                  </h1>
                  <p className="text-sm text-text-secondary">
                    Review your quick summary below and start swiping scored
                    matches.
                  </p>
                </div>

                <Card elevated className="p-5 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-text-muted">Headline</span>
                    <span className="font-semibold text-text-primary">
                      {form.currentRole || 'Tech Builder'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Target Roles</span>
                    <span className="font-semibold text-text-primary">
                      {form.targetRoles.join(', ') || 'General Tech'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Skills</span>
                    <span className="font-semibold text-text-primary">
                      {form.skills.length} selected
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Work Mode</span>
                    <span className="font-semibold text-text-primary capitalize">
                      {form.preferredLocation || 'Any'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Salary Target</span>
                    <span className="font-semibold text-emerald-400">
                      ${(form.salaryMin / 1000).toFixed(0)}k – $
                      {(form.salaryMax / 1000).toFixed(0)}k
                    </span>
                  </div>
                </Card>

                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={saving}
                  onClick={() => void saveAndFinish(false)}
                  iconRight={<ArrowRight className="w-5 h-5" />}
                >
                  {saving ? 'Saving Profile...' : 'Start Swiping Jobs'}
                </Button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Continue Button (Steps 0..4) */}
      {step < 5 && (
        <div className="px-4 pb-safe pb-8 pt-4 max-w-xl mx-auto w-full">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={goNext}
            iconRight={<ArrowRight className="w-4 h-4" />}
          >
            {step === 4 && !form.resumeFileName
              ? 'Continue without resume'
              : 'Continue'}
          </Button>
        </div>
      )}
    </div>
  );
}
