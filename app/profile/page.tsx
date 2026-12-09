"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Briefcase,
  FileText,
  GraduationCap,
  Link2,
  LogOut,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { SkillLevel, UserProfile } from '@/types';
import { getDemoProfiles } from '@/lib/mockData';
import { getDataService } from '@/lib/data';
import { useAppState } from '@/lib/store/AppStateContext';
import { calculateProfileCompleteness } from '@/lib/readiness';
import { Avatar, Badge, Button, Card, ProgressBar } from '@/components/ui';

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === '' || val.startsWith('http://') || val.startsWith('https://'),
    { message: 'URL must start with http:// or https://' }
  );

const profileFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    location: z.string().trim().max(120),
    headline: z
      .string()
      .trim()
      .min(3, 'Headline must be at least 3 characters')
      .max(140),
    bio: z.string().trim().max(600, 'Bio must be 600 characters or less'),
    currentSituation: z.enum([
      'Student',
      'Employed',
      'Freelancing',
      'Job Seeking',
    ]),
    yearsExperience: z
      .number({ message: 'Enter a valid number' })
      .min(0, 'Must be 0 or more')
      .max(60, 'Must be 60 or less'),
    preferredWorkMode: z.enum(['remote', 'hybrid', 'onsite', 'any']),
    expectedSalaryMin: z
      .number({ message: 'Enter a valid number' })
      .min(0, 'Minimum salary must be >= 0'),
    expectedSalaryMax: z
      .number({ message: 'Enter a valid number' })
      .min(0, 'Maximum salary must be >= 0'),
    expectedSalaryCurrency: z.string().trim().min(3).max(5),
    skills: z.array(
      z.object({
        name: z.string().trim().min(1, 'Skill name required'),
        level: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
      })
    ),
    education: z.array(
      z.object({
        id: z.string(),
        institution: z.string().trim().min(1, 'Institution is required'),
        degree: z.string().trim().min(1, 'Degree is required'),
        field: z.string().optional(),
        startYear: z.string().optional(),
        endYear: z.string().optional(),
      })
    ),
    experience: z.array(
      z.object({
        id: z.string(),
        company: z.string().trim().min(1, 'Company is required'),
        title: z.string().trim().min(1, 'Role title is required'),
        location: z.string().optional(),
        startDate: z.string().trim().min(1, 'Start date is required'),
        endDate: z.string().optional(),
        description: z.string().optional(),
      })
    ),
    targetRoles: z.array(z.string().trim().min(1)),
    links: z.object({
      github: optionalUrlSchema,
      linkedin: optionalUrlSchema,
      portfolio: optionalUrlSchema,
      website: optionalUrlSchema,
    }),
    resumeFileName: z.string().optional(),
    resumeUrl: z.string().optional(),
  })
  .refine((data) => data.expectedSalaryMax >= data.expectedSalaryMin, {
    message: 'Maximum salary must be greater than or equal to minimum salary',
    path: ['expectedSalaryMax'],
  });

type ProfileFormValues = z.infer<typeof profileFormSchema>;

function toFormValues(user: UserProfile): ProfileFormValues {
  return {
    name: user.name || '',
    email: user.email || '',
    location: user.location || '',
    headline: user.headline || '',
    bio: user.bio || '',
    currentSituation: user.currentSituation ?? 'Job Seeking',
    yearsExperience: user.yearsExperience ?? 0,
    preferredWorkMode: user.preferredWorkMode ?? 'any',
    expectedSalaryMin: user.expectedSalary?.min ?? 60000,
    expectedSalaryMax: user.expectedSalary?.max ?? 120000,
    expectedSalaryCurrency: user.expectedSalary?.currency ?? 'USD',
    skills: user.skills ?? [],
    education: user.education ?? [],
    experience: user.experience ?? [],
    targetRoles: user.targetRoles ?? [],
    links: {
      github: user.links?.github ?? '',
      linkedin: user.links?.linkedin ?? '',
      portfolio: user.links?.portfolio ?? '',
      website: user.links?.website ?? '',
    },
    resumeFileName: user.resumeFileName ?? '',
    resumeUrl: user.resumeUrl ?? '',
  };
}

const ALLOWED_RESUME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export default function ProfilePage() {
  const router = useRouter();
  const { profile, updateProfile, switchDemoProfile, signOut } = useAppState();
  const demoProfiles = getDemoProfiles();

  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] =
    useState<SkillLevel>('intermediate');
  const [newRoleInput, setNewRoleInput] = useState('');
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: toFormValues(profile),
    mode: 'onBlur',
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = form;

  const {
    fields: skillFields,
    append: appendSkill,
    remove: removeSkill,
  } = useFieldArray({ control, name: 'skills' });

  const {
    fields: eduFields,
    append: appendEdu,
    remove: removeEdu,
  } = useFieldArray({ control, name: 'education' });

  const {
    fields: expFields,
    append: appendExp,
    remove: removeExp,
  } = useFieldArray({ control, name: 'experience' });

  useEffect(() => {
    reset(toFormValues(profile));
  }, [profile, reset]);

  // Warn user before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const watched = watch();

  const liveCompleteness = useMemo(() => {
    return calculateProfileCompleteness({
      name: watched.name,
      email: watched.email,
      headline: watched.headline,
      bio: watched.bio,
      location: watched.location,
      skills: watched.skills,
      education: watched.education,
      experience: watched.experience,
      yearsExperience: watched.yearsExperience,
      targetRoles: watched.targetRoles,
      links: watched.links,
      resumeFileName: watched.resumeFileName,
      resumeUrl: watched.resumeUrl,
    });
  }, [watched]);

  const handleAddSkill = () => {
    const clean = newSkillName.trim();
    if (!clean) return;
    if (
      watched.skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())
    ) {
      toast.error('Skill already added');
      return;
    }
    appendSkill({ name: clean, level: newSkillLevel });
    setNewSkillName('');
  };

  const handleAddRole = () => {
    const clean = newRoleInput.trim();
    if (!clean) return;
    if (
      watched.targetRoles.some((r) => r.toLowerCase() === clean.toLowerCase())
    ) {
      toast.error('Target role already added');
      return;
    }
    setValue('targetRoles', [...watched.targetRoles, clean], {
      shouldDirty: true,
    });
    setNewRoleInput('');
  };

  const handleRemoveRole = (role: string) => {
    setValue(
      'targetRoles',
      watched.targetRoles.filter((r) => r !== role),
      { shouldDirty: true }
    );
  };

  const handleResumeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setResumeError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const extOk = /\.(pdf|doc|docx)$/i.test(file.name);
    if (!ALLOWED_RESUME_TYPES.includes(file.type) && !extOk) {
      setResumeError('Only PDF, DOC, or DOCX files are supported.');
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      setResumeError('Resume must be 5 MB or smaller.');
      return;
    }

    setUploadingResume(true);
    try {
      const service = getDataService();
      if (service.mode === 'supabase' && service.uploadResume) {
        const uploaded = await service.uploadResume(file);
        setValue('resumeFileName', uploaded.fileName, { shouldDirty: true });
        setValue('resumeUrl', uploaded.url, { shouldDirty: true });
      } else {
        setValue('resumeFileName', file.name, { shouldDirty: true });
        setValue(
          'resumeUrl',
          `local://resumes/${encodeURIComponent(file.name)}`,
          { shouldDirty: true }
        );
      }
      toast.success(`Attached ${file.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Resume upload failed';
      setResumeError(msg);
      toast.error(msg);
    } finally {
      setUploadingResume(false);
    }
  };

  const onSubmit = async (values: ProfileFormValues) => {
    const completeness = calculateProfileCompleteness({
      ...profile,
      ...values,
      expectedSalary: {
        min: values.expectedSalaryMin,
        max: values.expectedSalaryMax,
        currency: values.expectedSalaryCurrency,
      },
    });

    const nextProfile: UserProfile = {
      ...profile,
      name: values.name,
      email: values.email,
      location: values.location,
      headline: values.headline,
      bio: values.bio,
      currentSituation: values.currentSituation,
      yearsExperience: values.yearsExperience,
      preferredWorkMode: values.preferredWorkMode,
      expectedSalary: {
        min: values.expectedSalaryMin,
        max: values.expectedSalaryMax,
        currency: values.expectedSalaryCurrency,
      },
      skills: values.skills,
      education: values.education,
      experience: values.experience,
      targetRoles: values.targetRoles,
      links: {
        github: values.links.github || undefined,
        linkedin: values.links.linkedin || undefined,
        portfolio: values.links.portfolio || undefined,
        website: values.links.website || undefined,
      },
      resumeFileName: values.resumeFileName || undefined,
      resumeUrl: values.resumeUrl || undefined,
      profileStrength: completeness,
      onboardingComplete: true,
    };

    await updateProfile(nextProfile);
    reset(toFormValues(nextProfile));
    toast.success('Profile saved! Match scores and readiness updated.');
  };

  const handleLogout = async () => {
    await signOut();
    toast.success('Signed out');
    router.push('/login');
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      const res = await fetch('/api/account', { method: 'DELETE' });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not delete account');
      }
      await signOut();
      try {
        window.localStorage.clear();
      } catch {
        // ignore storage errors
      }
      toast.success('Account and personal data deleted.');
      router.push('/');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Account deletion failed.'
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const inputClass =
    'w-full bg-background border border-border rounded-xl py-2.5 px-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary';

  return (
    <main className="min-h-screen bg-background text-foreground p-6 pb-28 md:p-10 md:pl-72">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-4xl mx-auto space-y-6"
        noValidate
      >
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-text-primary tracking-tight">
              Profile Editor
            </h1>
            {isDirty && (
              <Badge variant="warning" size="sm">
                Unsaved changes
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Switch demo profile"
              value={profile.id}
              onChange={(e) => {
                void switchDemoProfile(e.target.value);
                toast.success('Demo profile switched');
              }}
              className="bg-surface border border-border text-xs text-text-primary rounded-xl px-3 py-2 focus:outline-none focus:border-primary"
            >
              {demoProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  Demo: {p.name}
                </option>
              ))}
            </select>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              icon={<Save className="w-4 h-4" />}
            >
              Save Profile
            </Button>

            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => void handleLogout()}
              aria-label="Sign out"
              icon={<LogOut className="w-4 h-4" />}
            >
              Sign out
            </Button>
          </div>
        </div>

        {/* Live Profile Completeness Header */}
        <Card elevated className="p-6 flex flex-col sm:flex-row sm:items-center gap-5">
          <Avatar src={profile.avatarUrl} name={watched.name} size="xl" />
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-text-primary">
                  {watched.name || 'Your Name'}
                </h2>
                <p className="text-xs text-indigo-400">
                  {watched.headline || 'Add a headline'}
                </p>
              </div>
              <Badge
                variant={liveCompleteness >= 80 ? 'success' : 'warning'}
                size="md"
              >
                {liveCompleteness}% Complete
              </Badge>
            </div>
            <ProgressBar
              value={liveCompleteness}
              variant={liveCompleteness >= 80 ? 'success' : 'primary'}
              label="Live Profile Completeness"
            />
          </div>
        </Card>

        {/* Section 1: Basics + Headline & Bio */}
        <Card className="p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-text-muted">
            Basics &amp; Bio
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className="text-xs text-text-muted block mb-1">
                Full Name *
              </label>
              <input id="profile-name" {...register('name')} className={inputClass} />
              {errors.name && (
                <p className="text-xs text-red-400 mt-1">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="profile-email" className="text-xs text-text-muted block mb-1">
                Email *
              </label>
              <input id="profile-email" type="email" {...register('email')} className={inputClass} />
              {errors.email && (
                <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="profile-location" className="text-xs text-text-muted block mb-1">
                Location
              </label>
              <input
                id="profile-location"
                placeholder="e.g. San Francisco, CA or Remote"
                {...register('location')}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-situation" className="text-xs text-text-muted block mb-1">
                Current Situation
              </label>
              <select
                id="profile-situation"
                {...register('currentSituation')}
                className={inputClass}
              >
                <option value="Student">Student</option>
                <option value="Employed">Employed</option>
                <option value="Freelancing">Freelancing</option>
                <option value="Job Seeking">Job Seeking</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="profile-headline" className="text-xs text-text-muted block mb-1">
              Headline *
            </label>
            <input
              id="profile-headline"
              placeholder="e.g. Full Stack Engineer · React & Python"
              {...register('headline')}
              className={inputClass}
            />
            {errors.headline && (
              <p className="text-xs text-red-400 mt-1">
                {errors.headline.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="profile-bio" className="text-xs text-text-muted block mb-1">
              Bio
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              placeholder="Tell employers and the AI Copilot about your focus..."
              {...register('bio')}
              className={inputClass}
            />
            {errors.bio && (
              <p className="text-xs text-red-400 mt-1">{errors.bio.message}</p>
            )}
          </div>
        </Card>

        {/* Section 2: Skills with Levels */}
        <Card className="p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-text-muted">
            Skills &amp; Proficiency
          </h3>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Add skill (e.g. TypeScript, Docker)..."
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              aria-label="New skill name"
              className={`${inputClass} flex-1`}
            />
            <select
              aria-label="New skill level"
              value={newSkillLevel}
              onChange={(e) => setNewSkillLevel(e.target.value as SkillLevel)}
              className={`${inputClass} sm:w-44`}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="expert">Expert</option>
            </select>
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddSkill}
              icon={<Plus className="w-4 h-4" />}
            >
              Add Skill
            </Button>
          </div>

          <div className="space-y-2">
            {skillFields.map((field, index) => (
              <div
                key={field.id}
                className="flex flex-wrap items-center gap-2 bg-surface/60 border border-border rounded-xl px-3 py-2"
              >
                <span className="text-sm font-semibold text-text-primary flex-1">
                  {watched.skills[index]?.name}
                </span>
                <select
                  aria-label={`Proficiency for ${watched.skills[index]?.name}`}
                  {...register(`skills.${index}.level`)}
                  className="bg-background border border-border rounded-lg px-2.5 py-1 text-xs text-text-primary"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </select>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeSkill(index)}
                  aria-label={`Remove ${watched.skills[index]?.name}`}
                  icon={<Trash2 className="w-3.5 h-3.5 text-red-400" />}
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Section 3: Target Roles & Preferences */}
        <Card className="p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-text-muted">
            Target Roles &amp; Preferences
          </h3>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add target role (e.g. Backend Engineer)..."
              value={newRoleInput}
              onChange={(e) => setNewRoleInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddRole();
                }
              }}
              aria-label="Add target role"
              className={`${inputClass} flex-1`}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddRole}
              icon={<Plus className="w-4 h-4" />}
            >
              Add Role
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {watched.targetRoles.map((role) => (
              <Badge key={role} variant="skill" size="md">
                {role}
                <button
                  type="button"
                  onClick={() => handleRemoveRole(role)}
                  aria-label={`Remove ${role}`}
                  className="ml-1.5 text-indigo-300 hover:text-white"
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
            <div>
              <label className="text-xs text-text-muted block mb-1">
                Years Experience
              </label>
              <input
                type="number"
                min={0}
                max={60}
                {...register('yearsExperience', { valueAsNumber: true })}
                className={inputClass}
              />
              {errors.yearsExperience && (
                <p className="text-xs text-red-400 mt-1">
                  {errors.yearsExperience.message}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs text-text-muted block mb-1">
                Preferred Work Mode
              </label>
              <select {...register('preferredWorkMode')} className={inputClass}>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
                <option value="any">Any</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-text-muted block mb-1">
                Min Salary (USD)
              </label>
              <input
                type="number"
                step={5000}
                {...register('expectedSalaryMin', { valueAsNumber: true })}
                className={inputClass}
              />
              {errors.expectedSalaryMin && (
                <p className="text-xs text-red-400 mt-1">
                  {errors.expectedSalaryMin.message}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs text-text-muted block mb-1">
                Max Salary (USD)
              </label>
              <input
                type="number"
                step={5000}
                {...register('expectedSalaryMax', { valueAsNumber: true })}
                className={inputClass}
              />
              {errors.expectedSalaryMax && (
                <p className="text-xs text-red-400 mt-1">
                  {errors.expectedSalaryMax.message}
                </p>
              )}
            </div>
          </div>
        </Card>

        {/* Section 4: Experience */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-text-muted">
                Experience
              </h3>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() =>
                appendExp({
                  id: `exp-${Date.now()}`,
                  company: '',
                  title: '',
                  location: '',
                  startDate: '',
                  endDate: '',
                  description: '',
                })
              }
            >
              Add Experience
            </Button>
          </div>

          {expFields.map((field, index) => (
            <div
              key={field.id}
              className="p-4 rounded-2xl bg-surface/60 border border-border space-y-3"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-text-muted">
                  Role #{index + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeExp(index)}
                  icon={<Trash2 className="w-3.5 h-3.5 text-red-400" />}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <input
                    placeholder="Title (e.g. Software Intern)"
                    {...register(`experience.${index}.title`)}
                    className={inputClass}
                  />
                  {errors.experience?.[index]?.title && (
                    <p className="text-xs text-red-400 mt-1">
                      {errors.experience[index]?.title?.message}
                    </p>
                  )}
                </div>
                <div>
                  <input
                    placeholder="Company"
                    {...register(`experience.${index}.company`)}
                    className={inputClass}
                  />
                  {errors.experience?.[index]?.company && (
                    <p className="text-xs text-red-400 mt-1">
                      {errors.experience[index]?.company?.message}
                    </p>
                  )}
                </div>
                <div>
                  <input
                    placeholder="Start Date (e.g. 2025-05)"
                    {...register(`experience.${index}.startDate`)}
                    className={inputClass}
                  />
                  {errors.experience?.[index]?.startDate && (
                    <p className="text-xs text-red-400 mt-1">
                      {errors.experience[index]?.startDate?.message}
                    </p>
                  )}
                </div>
                <input
                  placeholder="End Date (or Present)"
                  {...register(`experience.${index}.endDate`)}
                  className={inputClass}
                />
              </div>

              <textarea
                rows={2}
                placeholder="Key impact or technologies used..."
                {...register(`experience.${index}.description`)}
                className={inputClass}
              />
            </div>
          ))}
        </Card>

        {/* Section 5: Education */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-text-muted">
                Education
              </h3>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() =>
                appendEdu({
                  id: `edu-${Date.now()}`,
                  institution: '',
                  degree: '',
                  field: '',
                  startYear: '',
                  endYear: '',
                })
              }
            >
              Add Education
            </Button>
          </div>

          {eduFields.map((field, index) => (
            <div
              key={field.id}
              className="p-4 rounded-2xl bg-surface/60 border border-border space-y-3"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-text-muted">
                  Education #{index + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeEdu(index)}
                  icon={<Trash2 className="w-3.5 h-3.5 text-red-400" />}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <input
                    placeholder="Institution"
                    {...register(`education.${index}.institution`)}
                    className={inputClass}
                  />
                  {errors.education?.[index]?.institution && (
                    <p className="text-xs text-red-400 mt-1">
                      {errors.education[index]?.institution?.message}
                    </p>
                  )}
                </div>
                <div>
                  <input
                    placeholder="Degree (e.g. B.Tech CSE)"
                    {...register(`education.${index}.degree`)}
                    className={inputClass}
                  />
                  {errors.education?.[index]?.degree && (
                    <p className="text-xs text-red-400 mt-1">
                      {errors.education[index]?.degree?.message}
                    </p>
                  )}
                </div>
                <input
                  placeholder="Start Year"
                  {...register(`education.${index}.startYear`)}
                  className={inputClass}
                />
                <input
                  placeholder="End Year"
                  {...register(`education.${index}.endYear`)}
                  className={inputClass}
                />
              </div>
            </div>
          ))}
        </Card>

        {/* Section 6: Links & Resume Upload */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-text-muted">
              Links &amp; Resume
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-text-muted block mb-1">
                GitHub URL
              </label>
              <input
                placeholder="https://github.com/username"
                {...register('links.github')}
                className={inputClass}
              />
              {errors.links?.github && (
                <p className="text-xs text-red-400 mt-1">
                  {errors.links.github.message}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs text-text-muted block mb-1">
                LinkedIn URL
              </label>
              <input
                placeholder="https://linkedin.com/in/username"
                {...register('links.linkedin')}
                className={inputClass}
              />
              {errors.links?.linkedin && (
                <p className="text-xs text-red-400 mt-1">
                  {errors.links.linkedin.message}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs text-text-muted block mb-1">
                Portfolio URL
              </label>
              <input
                placeholder="https://yourportfolio.dev"
                {...register('links.portfolio')}
                className={inputClass}
              />
              {errors.links?.portfolio && (
                <p className="text-xs text-red-400 mt-1">
                  {errors.links.portfolio.message}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs text-text-muted block mb-1">
                Personal Website
              </label>
              <input
                placeholder="https://example.com"
                {...register('links.website')}
                className={inputClass}
              />
              {errors.links?.website && (
                <p className="text-xs text-red-400 mt-1">
                  {errors.links.website.message}
                </p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-border space-y-2">
            <label
              htmlFor="resume-upload"
              className="text-xs text-text-muted block"
            >
              Resume (PDF, DOC, DOCX · max 5 MB)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="resume-upload"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-elevated border border-border hover:border-primary text-xs font-semibold text-text-primary cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 text-indigo-400" />
                {uploadingResume ? 'Uploading...' : 'Choose Resume File'}
              </label>
              <input
                id="resume-upload"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleResumeChange}
                className="sr-only"
              />
              {watched.resumeFileName && (
                <Badge
                  variant="success"
                  size="md"
                  icon={<FileText className="w-3.5 h-3.5" />}
                >
                  {watched.resumeFileName}
                </Badge>
              )}
            </div>
            {resumeError && (
              <p className="text-xs text-red-400">{resumeError}</p>
            )}
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            disabled={!isDirty}
            onClick={() => reset(toFormValues(profile))}
          >
            Discard Changes
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            icon={<Save className="w-4 h-4" />}
          >
            Save Profile Changes
          </Button>
        </div>

        {/* Danger Zone: Account Deletion */}
        <Card className="p-6 border-red-500/30 bg-red-500/5 space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-red-300">
            Danger Zone
          </h3>
          <p className="text-xs text-text-secondary">
            Permanently delete your SwipeHire account, uploaded resumes, swipes,
            matches, roadmap steps, and Copilot chat history.
          </p>
          {!confirmDelete ? (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setConfirmDelete(true)}
              icon={<Trash2 className="w-4 h-4" />}
            >
              Delete Account
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="button"
                variant="danger"
                size="sm"
                isLoading={deletingAccount}
                onClick={() => void handleDeleteAccount()}
              >
                Confirm Permanent Deletion
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={deletingAccount}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            </div>
          )}
        </Card>
      </form>
    </main>
  );
}
