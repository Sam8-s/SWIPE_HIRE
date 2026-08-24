// ─── app/onboarding/page.tsx ──────────────────────────────────────
// 5-step onboarding flow that collects user's profile.
// Each step slides in from the right (or left when going back).
// On Step 5 → saves data to Supabase → redirects to /swipe.

'use client'

import { useState, KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, X, Upload, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'

// ── Form state shape ──────────────────────────────────────────────
interface OnboardingForm {
  situation:         string
  currentRole:       string
  yearsExp:          string
  education:         string
  skills:            string[]
  targetRoles:       string[]
  preferredLocation: string
  salaryMin:         number
  salaryMax:         number
}

const INITIAL_FORM: OnboardingForm = {
  situation: '', currentRole: '', yearsExp: '', education: '',
  skills: [], targetRoles: [], preferredLocation: '',
  salaryMin: 60000, salaryMax: 120000,
}

// ── Slide animation variants ──────────────────────────────────────
// 'dir' is injected via custom prop: 1 = forward, -1 = backward
const variants = {
  enter:  (dir: number) => ({ x: dir > 0 ? '100%' : '-100%', opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit:   (dir: number) => ({ x: dir > 0 ? '-100%' : '100%', opacity: 0 }),
}

// ── Suggested skills shown in Step 3 ────────────────────────────
const SUGGESTED_SKILLS = [
  'JavaScript','TypeScript','Python','React','Node.js',
  'SQL','AWS','Docker','Go','Java','Swift','Kotlin',
  'GraphQL','PostgreSQL','MongoDB','Redis','Git','Linux',
  'Figma','Tailwind CSS','Next.js','Express.js','FastAPI',
]

// ── Target role options ───────────────────────────────────────────
const ROLE_OPTIONS = [
  'Software Engineer', 'Frontend Engineer', 'Backend Engineer',
  'Full Stack Engineer', 'Data Scientist', 'ML Engineer',
  'Product Manager', 'UX Designer', 'DevOps Engineer', 'Data Analyst',
]

// ── Education options ─────────────────────────────────────────────
const EDUCATION_OPTIONS = [
  'High School', 'Some College', 'Associate\'s Degree',
  'Bachelor\'s Degree (B.Tech / B.E / B.Sc)', 'Master\'s Degree',
  'PhD', 'Bootcamp Graduate', 'Self-Taught',
]

// ════════════════════════════════════════════════════════════════
export default function OnboardingPage() {
  const router  = useRouter()
  const [step,  setStep]  = useState(0)   // 0–4
  const [dir,   setDir]   = useState(1)   // animation direction
  const [form,  setForm]  = useState<OnboardingForm>(INITIAL_FORM)
  const [skillInput, setSkillInput] = useState('')
  const [saving, setSaving] = useState(false)

  // ── Navigation helpers ────────────────────────────────────────
  function goNext() { setDir(1);  setStep(s => Math.min(s + 1, 4)) }
  function goBack() { setDir(-1); setStep(s => Math.max(s - 1, 0)) }

  // ── Skill tag input ───────────────────────────────────────────
  function addSkill(skill: string) {
    const clean = skill.trim()
    if (!clean || form.skills.includes(clean)) return
    setForm(f => ({ ...f, skills: [...f.skills, clean] }))
    setSkillInput('')
  }

  function removeSkill(skill: string) {
    setForm(f => ({ ...f, skills: f.skills.filter(s => s !== skill) }))
  }

  function handleSkillKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addSkill(skillInput)
    }
  }

  // ── Target role toggle ────────────────────────────────────────
  function toggleRole(role: string) {
    setForm(f => ({
      ...f,
      targetRoles: f.targetRoles.includes(role)
        ? f.targetRoles.filter(r => r !== role)
        : [...f.targetRoles, role],
    }))
  }

  // ── Final save ────────────────────────────────────────────────
  async function handleComplete() {
    setSaving(true)
    try {
      // INTEGRATION POINT ────────────────────────────────────────
      // const { data: { user } } = await supabase.auth.getUser()
      // await supabase.from('profiles').upsert({
      //   id:                   user.id,
      //   current_role:         form.currentRole,
      //   years_experience:     parseInt(form.yearsExp) || 0,
      //   skills:               form.skills,
      //   education:            form.education,
      //   target_roles:         form.targetRoles,
      //   preferred_location:   form.preferredLocation,
      //   salary_min:           form.salaryMin,
      //   salary_max:           form.salaryMax,
      // })
      // ──────────────────────────────────────────────────────────
      await new Promise(r => setTimeout(r, 1200))
      toast.success('Profile saved! Let\'s start swiping 🚀')
      router.push('/swipe')
    } catch {
      toast.error('Failed to save profile. Try again.')
    } finally {
      setSaving(false)
    }
  }

  // ── Progress bar ─────────────────────────────────────────────
  const progress = ((step + 1) / 5) * 100

  // ════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Top bar: progress + back button ─────────────────── */}
      <div className="px-4 pt-safe pt-4 pb-2">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          {step > 0 && (
            <button onClick={goBack}
              className="w-8 h-8 flex items-center justify-center rounded-full
                bg-white/8 text-white/60 hover:bg-white/15 hover:text-white
                transition-colors flex-shrink-0">
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          {/* Progress bar */}
          <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-brand-600 rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
          <span className="text-white/35 text-xs flex-shrink-0">{step + 1}/5</span>
        </div>
      </div>

      {/* ── Animated step content ─────────────────────────────── */}
      <div className="flex-1 overflow-hidden px-4 pt-4 max-w-lg mx-auto w-full">
        <AnimatePresence initial={false} custom={dir} mode="wait">
          <motion.div
            key={step}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            className="h-full"
          >
            {/* ── STEP 0: Current situation ─────────────────── */}
            {step === 0 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-white font-bold text-2xl">
                    Where are you right now? 👋
                  </h2>
                  <p className="text-white/45 text-sm mt-2">
                    This helps us personalise your job matches.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {['Student', 'Employed', 'Freelancing', 'Job Seeking'].map(s => (
                    <button
                      key={s}
                      onClick={() => setForm(f => ({ ...f, situation: s }))}
                      className={[
                        'p-4 rounded-2xl border text-left transition-all',
                        form.situation === s
                          ? 'bg-brand-700/30 border-brand-500 text-white'
                          : 'bg-white/4 border-white/10 text-white/70 hover:border-white/25',
                      ].join(' ')}
                    >
                      <div className="text-2xl mb-2">
                        {s === 'Student' ? '🎓' : s === 'Employed' ? '💼' : s === 'Freelancing' ? '💻' : '🔍'}
                      </div>
                      <p className="font-medium text-sm">{s}</p>
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-white/50 text-xs uppercase tracking-wider block mb-2">
                    Your current title / role (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. B.Tech Student, Junior Developer…"
                    value={form.currentRole}
                    onChange={e => setForm(f => ({ ...f, currentRole: e.target.value }))}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10
                      focus:border-brand-500 rounded-2xl text-white text-sm
                      placeholder-white/25 outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {/* ── STEP 1: Experience ───────────────────────── */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-white font-bold text-2xl">
                    How much experience do you have? ⏱
                  </h2>
                  <p className="text-white/45 text-sm mt-2">
                    We'll filter jobs to your level.
                  </p>
                </div>

                <div className="space-y-2">
                  {[
                    { label: '< 1 year', value: '0', emoji: '🌱', desc: 'Fresher / student' },
                    { label: '1–3 years', value: '2', emoji: '🚀', desc: 'Junior professional' },
                    { label: '3–5 years', value: '4', emoji: '⚡', desc: 'Mid-level' },
                    { label: '5–10 years', value: '7', emoji: '🎯', desc: 'Senior' },
                    { label: '10+ years', value: '12', emoji: '👑', desc: 'Principal / Staff' },
                  ].map(({ label, value, emoji, desc }) => (
                    <button
                      key={value}
                      onClick={() => setForm(f => ({ ...f, yearsExp: value }))}
                      className={[
                        'w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all',
                        form.yearsExp === value
                          ? 'bg-brand-700/30 border-brand-500'
                          : 'bg-white/4 border-white/10 hover:border-white/25',
                      ].join(' ')}
                    >
                      <span className="text-2xl">{emoji}</span>
                      <div>
                        <p className={`font-medium text-sm ${form.yearsExp === value ? 'text-white' : 'text-white/80'}`}>
                          {label}
                        </p>
                        <p className="text-white/40 text-xs">{desc}</p>
                      </div>
                      {form.yearsExp === value && (
                        <CheckCircle2 className="w-5 h-5 text-brand-400 ml-auto flex-shrink-0" />
                      )}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-white/50 text-xs uppercase tracking-wider block mb-2">
                    Education level
                  </label>
                  <select
                    value={form.education}
                    onChange={e => setForm(f => ({ ...f, education: e.target.value }))}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10
                      focus:border-brand-500 rounded-2xl text-white text-sm outline-none
                      transition-colors appearance-none"
                  >
                    <option value="" disabled className="bg-surface-card">Select education…</option>
                    {EDUCATION_OPTIONS.map(e => (
                      <option key={e} value={e} className="bg-surface-card">{e}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* ── STEP 2: Skills ───────────────────────────── */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-white font-bold text-2xl">
                    What are your skills? 🛠
                  </h2>
                  <p className="text-white/45 text-sm mt-2">
                    Type a skill and press Enter. Add as many as you like.
                  </p>
                </div>

                {/* Tag input */}
                <div className="bg-white/5 border border-white/10 focus-within:border-brand-500
                  rounded-2xl p-3 transition-colors min-h-[80px]">
                  <div className="flex flex-wrap gap-2 mb-2">
                    {form.skills.map(s => (
                      <span key={s}
                        className="flex items-center gap-1.5 px-3 py-1.5
                          bg-brand-700/30 border border-brand-600/40 text-brand-300
                          rounded-full text-sm">
                        {s}
                        <button onClick={() => removeSkill(s)}
                          className="text-brand-400/60 hover:text-brand-300 transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder={form.skills.length === 0 ? 'e.g. React, Python, SQL…' : 'Add more…'}
                    value={skillInput}
                    onChange={e => setSkillInput(e.target.value)}
                    onKeyDown={handleSkillKeyDown}
                    className="w-full bg-transparent text-white text-sm
                      placeholder-white/25 outline-none"
                  />
                </div>

                {/* Suggestions */}
                <div>
                  <p className="text-white/40 text-xs mb-2">Tap to add quickly</p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED_SKILLS.filter(s => !form.skills.includes(s)).slice(0, 12).map(s => (
                      <button
                        key={s}
                        onClick={() => addSkill(s)}
                        className="px-3 py-1.5 bg-white/5 border border-white/10
                          text-white/60 hover:text-white/90 hover:border-brand-500/50
                          hover:bg-brand-700/15 rounded-full text-xs transition-all"
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                </div>

                {form.skills.length > 0 && (
                  <p className="text-white/30 text-xs text-center">
                    {form.skills.length} skill{form.skills.length !== 1 ? 's' : ''} added ✓
                  </p>
                )}
              </div>
            )}

            {/* ── STEP 3: Target roles + location ─────────── */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-white font-bold text-2xl">
                    What roles are you targeting? 🎯
                  </h2>
                  <p className="text-white/45 text-sm mt-2">Pick all that interest you.</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map(role => {
                    const active = form.targetRoles.includes(role)
                    return (
                      <button
                        key={role}
                        onClick={() => toggleRole(role)}
                        className={[
                          'px-4 py-2 rounded-2xl border text-sm font-medium transition-all',
                          active
                            ? 'bg-brand-700/40 border-brand-500 text-white'
                            : 'bg-white/4 border-white/12 text-white/65 hover:border-white/25',
                        ].join(' ')}
                      >
                        {role}
                      </button>
                    )
                  })}
                </div>

                <div>
                  <label className="text-white/50 text-xs uppercase tracking-wider block mb-3">
                    Preferred work location
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: 'remote', label: 'Remote', emoji: '🌍' },
                      { value: 'hybrid', label: 'Hybrid', emoji: '🏢' },
                      { value: 'onsite', label: 'On-site', emoji: '📍' },
                      { value: 'any',    label: 'Any',     emoji: '✨' },
                    ].map(({ value, label, emoji }) => (
                      <button
                        key={value}
                        onClick={() => setForm(f => ({ ...f, preferredLocation: value }))}
                        className={[
                          'flex items-center gap-2 p-3 rounded-2xl border text-sm transition-all',
                          form.preferredLocation === value
                            ? 'bg-brand-700/30 border-brand-500 text-white'
                            : 'bg-white/4 border-white/10 text-white/65 hover:border-white/25',
                        ].join(' ')}
                      >
                        <span>{emoji}</span> {label}
                        {form.preferredLocation === value && (
                          <CheckCircle2 className="w-4 h-4 text-brand-400 ml-auto" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── STEP 4: Salary + resume ──────────────────── */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-white font-bold text-2xl">
                    Almost done! 🎉
                  </h2>
                  <p className="text-white/45 text-sm mt-2">
                    Set your salary expectations and optionally upload your resume.
                  </p>
                </div>

                {/* Salary range */}
                <div className="bg-white/4 border border-white/10 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-white/70 text-sm font-medium">Salary expectation</p>
                    <p className="text-brand-400 font-semibold text-sm">
                      ${(form.salaryMin / 1000).toFixed(0)}k – ${(form.salaryMax / 1000).toFixed(0)}k / yr
                    </p>
                  </div>

                  {/* Min slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-white/35">
                      <span>Minimum</span><span>${(form.salaryMin / 1000).toFixed(0)}k</span>
                    </div>
                    <input
                      type="range" min={30000} max={300000} step={5000}
                      value={form.salaryMin}
                      onChange={e => setForm(f => ({
                        ...f,
                        salaryMin: Math.min(Number(e.target.value), f.salaryMax - 10000),
                      }))}
                      className="w-full accent-brand-600 h-1.5 rounded-full"
                    />
                  </div>

                  {/* Max slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-white/35">
                      <span>Maximum</span><span>${(form.salaryMax / 1000).toFixed(0)}k</span>
                    </div>
                    <input
                      type="range" min={30000} max={300000} step={5000}
                      value={form.salaryMax}
                      onChange={e => setForm(f => ({
                        ...f,
                        salaryMax: Math.max(Number(e.target.value), f.salaryMin + 10000),
                      }))}
                      className="w-full accent-brand-600 h-1.5 rounded-full"
                    />
                  </div>
                </div>

                {/* Resume upload */}
                <div>
                  <label className="text-white/50 text-xs uppercase tracking-wider block mb-2">
                    Resume (optional — PDF)
                  </label>
                  <label className="flex flex-col items-center gap-3 p-6 border border-dashed
                    border-white/15 rounded-2xl cursor-pointer hover:border-brand-500/50
                    hover:bg-brand-700/8 transition-all">
                    <Upload className="w-8 h-8 text-white/25" />
                    <div className="text-center">
                      <p className="text-white/60 text-sm">Click to upload your resume</p>
                      <p className="text-white/30 text-xs mt-1">PDF · max 5MB</p>
                    </div>
                    <input type="file" accept=".pdf" className="hidden" />
                  </label>
                </div>

                {/* Complete button */}
                <button
                  onClick={handleComplete}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 py-4
                    bg-brand-700 hover:bg-brand-600 active:bg-brand-800
                    text-white font-semibold rounded-2xl transition-all
                    shadow-glow-purple/50 hover:shadow-glow-purple
                    disabled:opacity-50 disabled:cursor-not-allowed text-base"
                >
                  {saving
                    ? <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                    : <> 🚀 Start swiping jobs! </>
                  }
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── Next button (steps 0–3 only) ──────────────────────── */}
      {step < 4 && (
        <div className="px-4 pb-safe pb-8 pt-4 max-w-lg mx-auto w-full">
          <button
            onClick={goNext}
            className="w-full flex items-center justify-center gap-2 py-3.5
              bg-brand-700 hover:bg-brand-600 text-white font-semibold
              rounded-2xl transition-all shadow-glow-purple/40 hover:shadow-glow-purple"
          >
            Continue <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
