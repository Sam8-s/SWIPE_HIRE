"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bot,
  Check,
  Copy,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import type { CopilotMessage, RoadmapStep } from '@/types';
import { getDataService } from '@/lib/data';
import { useAppState } from '@/lib/store/AppStateContext';
import {
  sanitizeProfileForCopilot,
  type SanitizedCopilotContext,
} from '@/lib/copilot/fallback';
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { Badge, Button } from '@/components/ui';
import { SafeMarkdown } from './SafeMarkdown';

const HIDDEN_ROUTES = [
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/onboarding',
  '/privacy',
  '/terms',
  '/sources',
];

function getSuggestedPrompts(
  pathname: string,
  hasActiveJob: boolean
): string[] {
  if (pathname === '/swipe') {
    return hasActiveJob
      ? [
          'Why is this a good match?',
          'Draft a cover letter for this role',
          'Interview questions for this job',
        ]
      : [
          'What skills should I focus on?',
          'How do I raise my match scores?',
          'Interview practice questions',
        ];
  }
  if (pathname === '/dashboard') {
    return [
      'What should I learn next?',
      'How do I raise my readiness score?',
      'Practice interview questions for my target role',
    ];
  }
  if (pathname === '/profile') {
    return [
      'Improve my headline',
      'Rewrite my bio for target roles',
      'Which missing skills should I learn next?',
    ];
  }
  if (pathname === '/matches' || pathname === '/saved') {
    return hasActiveJob
      ? [
          'Why is this a good match?',
          'Draft a cover letter for this role',
          'Interview questions for this job',
        ]
      : [
          'What should I learn next?',
          'Draft a follow-up message for my application',
          'Give me 4 technical interview questions',
        ];
  }
  return [
    'What should I learn next?',
    'Improve my headline',
    'Give me interview practice questions',
  ];
}

export function AICopilot() {
  const pathname = usePathname();
  const { profile, roadmap, activeJobContext, replaceRoadmap } = useAppState();
  const prefersReducedMotion = useReducedMotion();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useFocusTrap(isOpen, panelRef);

  const isHidden = HIDDEN_ROUTES.includes(pathname);

  const buildContextPayload = useCallback((): SanitizedCopilotContext => {
    const done = roadmap.filter((s) => s.status === 'done').length;
    const inProgress = roadmap.filter(
      (s) => s.status === 'in-progress'
    ).length;

    return {
      page: pathname,
      profile: sanitizeProfileForCopilot(profile),
      activeJob: activeJobContext
        ? {
            id: activeJobContext.job.id,
            title: activeJobContext.job.title,
            company: activeJobContext.job.company,
            location: activeJobContext.job.location,
            workMode: activeJobContext.job.workMode,
            experienceLevel: activeJobContext.job.experienceLevel,
            requiredSkills: activeJobContext.job.requiredSkills.slice(0, 15),
            descriptionSnippet: activeJobContext.job.description.slice(0, 600),
          }
        : null,
      matchResult: activeJobContext?.matchResult ?? null,
      roadmapSummary: {
        total: roadmap.length,
        done,
        inProgress,
        nextSteps: roadmap
          .filter((s) => s.status !== 'done')
          .slice(0, 6)
          .map((s) => ({
            title: s.title,
            relatedSkill: s.relatedSkill,
            status: s.status,
          })),
      },
    };
  }, [pathname, profile, roadmap, activeJobContext]);

  // Reload persisted chat history when panel opens
  useEffect(() => {
    if (!isOpen || isHidden) return;
    let active = true;
    setLoadingHistory(true);
    void getDataService()
      .getCopilotMessages()
      .then((history) => {
        if (!active) return;
        if (history.length > 0) {
          setMessages(history);
        } else {
          setMessages([
            {
              id: 'welcome',
              role: 'assistant',
              content:
                'Hi! I am your **SwipeHire AI Copilot**. Ask me why a role fits, how to close skill gaps, or have me generate your personalized roadmap.',
              createdAt: new Date().toISOString(),
            },
          ]);
        }
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      active = false;
    };
  }, [isOpen, isHidden]);

  // Escape closes panel
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming]);

  const suggestedPrompts = useMemo(
    () => getSuggestedPrompts(pathname, Boolean(activeJobContext)),
    [pathname, activeJobContext]
  );

  if (isHidden) {
    return null;
  }

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || streaming || generatingRoadmap) return;

    const service = getDataService();
    const userMsg: CopilotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: clean,
      createdAt: new Date().toISOString(),
      context: {
        page: pathname,
        jobId: activeJobContext?.job.id,
        jobTitle: activeJobContext?.job.title,
      },
    };

    const assistantId = `a-${Date.now() + 1}`;
    const placeholderAssistant: CopilotMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
    };

    const recentHistory = messages
      .filter((m) => m.id !== 'welcome' && m.content.trim().length > 0)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg, placeholderAssistant]);
    setInput('');
    setStreaming(true);

    void service.saveCopilotMessage({
      role: 'user',
      content: clean,
      context: userMsg.context,
    });

    try {
      const response = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'chat',
          message: clean,
          history: recentHistory,
          context: buildContextPayload(),
        }),
      });

      const modeHeader = response.headers.get('X-Copilot-Mode');
      if (modeHeader === 'demo') {
        setDemoMode(true);
      } else if (modeHeader === 'live') {
        setDemoMode(false);
      }

      if (!response.ok || !response.body) {
        const errPayload = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errPayload.error || 'Copilot request failed.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          accumulated += decoder.decode(value, { stream: true });
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: accumulated } : m
            )
          );
        }
      }

      if (accumulated.trim()) {
        void service.saveCopilotMessage({
          role: 'assistant',
          content: accumulated,
          context: userMsg.context,
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to reach AI Copilot.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: `Sorry, I ran into an issue: ${msg}` }
            : m
        )
      );
      toast.error(msg);
    } finally {
      setStreaming(false);
    }
  };

  const handleGenerateRoadmap = async () => {
    if (streaming || generatingRoadmap) return;
    setGeneratingRoadmap(true);

    try {
      const response = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate-roadmap',
          message: `Create a personalized roadmap for ${profile.targetRoles[0] || 'my target roles'}.`,
          history: [],
          context: buildContextPayload(),
        }),
      });

      const data = (await response.json()) as {
        steps?: RoadmapStep[];
        mode?: 'live' | 'demo';
        error?: string;
      };

      if (!response.ok || !data.steps) {
        throw new Error(data.error || 'Could not generate roadmap.');
      }

      if (data.mode === 'demo') setDemoMode(true);
      else setDemoMode(false);

      await replaceRoadmap(data.steps);
      toast.success(`Saved ${data.steps.length} roadmap steps to your Dashboard!`);

      const summaryText = `I generated and saved **${data.steps.length} personalized roadmap steps** for you:\n\n${data.steps
        .map((s, idx) => `${idx + 1}. **${s.title}** (~${s.estimatedWeeks}w · ${s.relatedSkill})`)
        .join('\n')}`;

      setMessages((prev) => [
        ...prev,
        {
          id: `roadmap-${Date.now()}`,
          role: 'assistant',
          content: summaryText,
          createdAt: new Date().toISOString(),
        },
      ]);

      void getDataService().saveCopilotMessage({
        role: 'assistant',
        content: summaryText,
        context: { page: pathname },
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to generate roadmap.';
      toast.error(msg);
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  const handleClearChat = async () => {
    await getDataService().clearCopilotMessages();
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content:
          'Chat cleared! Ask me anything about your matches, profile, or roadmap.',
        createdAt: new Date().toISOString(),
      },
    ]);
    toast('Copilot history cleared');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast.error('Copy failed');
    }
  };

  return (
    <>
      {/* Floating Copilot Trigger */}
      {!isOpen && (
        <Button
          variant="primary"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Copilot"
          className="fixed bottom-20 right-4 md:bottom-8 md:right-8 z-[140] w-14 h-14 rounded-full px-0 shadow-glow"
          icon={<Sparkles className="w-6 h-6" />}
        />
      )}

      {/* Drawer / Side Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[190] md:hidden"
            />

            <motion.aside
              ref={panelRef}
              initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              role="dialog"
              aria-modal="true"
              aria-label="SwipeHire AI Copilot"
              className="fixed top-0 right-0 bottom-0 w-full md:w-[420px] bg-background border-l border-border shadow-2xl z-[200] flex flex-col"
            >
              {/* Header */}
              <div className="flex justify-between items-center p-4 border-b border-border bg-surface">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-text-primary truncate">
                        SwipeHire Copilot
                      </h3>
                      {demoMode && (
                        <Badge variant="warning" size="sm">
                          Demo mode
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-text-muted truncate">
                      {activeJobContext
                        ? `Context: ${activeJobContext.job.title}`
                        : `Page: ${pathname}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleClearChat()}
                    aria-label="Clear chat history"
                    title="Clear chat"
                    className="rounded-full w-8 h-8 px-0"
                    icon={<Trash2 className="w-4 h-4 text-text-muted" />}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close AI Copilot"
                    className="rounded-full w-8 h-8 px-0"
                    icon={<X className="w-5 h-5" />}
                  />
                </div>
              </div>

              {/* Suggested Prompts & Generate Roadmap Action */}
              <div className="px-4 py-3 border-b border-border/60 bg-surface/40 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {suggestedPrompts.map((prompt) => (
                    <Button
                      key={prompt}
                      variant="outline"
                      size="sm"
                      disabled={streaming || generatingRoadmap}
                      onClick={() => void sendPrompt(prompt)}
                      className="h-7 px-2.5 text-[11px] rounded-full"
                    >
                      {prompt}
                    </Button>
                  ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    isLoading={generatingRoadmap}
                    disabled={streaming}
                    onClick={() => void handleGenerateRoadmap()}
                    icon={<Wand2 className="w-3 h-3 text-indigo-400" />}
                    className="h-7 px-2.5 text-[11px] rounded-full"
                  >
                    Generate AI Roadmap
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loadingHistory ? (
                  <p className="text-xs text-text-muted text-center py-8">
                    Loading conversation...
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    const isEmptyStreaming =
                      !isUser && streaming && msg.content.length === 0;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className="flex gap-2 max-w-[88%]">
                          {!isUser && (
                            <div className="w-6 h-6 rounded-full bg-surface-elevated flex items-center justify-center shrink-0 mt-1">
                              <Sparkles className="w-3 h-3 text-indigo-400" />
                            </div>
                          )}

                          <div
                            className={`group relative p-3 rounded-2xl text-sm ${
                              isUser
                                ? 'bg-primary text-white rounded-tr-sm'
                                : 'bg-surface border border-border text-text-secondary rounded-tl-sm'
                            }`}
                          >
                            {isEmptyStreaming ? (
                              <span
                                className="inline-flex items-center gap-1 text-xs text-text-muted animate-pulse"
                                aria-live="polite"
                              >
                                Thinking...
                              </span>
                            ) : isUser ? (
                              <p className="leading-relaxed whitespace-pre-wrap">
                                {msg.content}
                              </p>
                            ) : (
                              <>
                                <SafeMarkdown content={msg.content} />
                                {msg.content.trim() && (
                                  <div className="mt-2 pt-1.5 border-t border-border/50 flex justify-end">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleCopy(msg.id, msg.content)
                                      }
                                      aria-label="Copy reply"
                                      className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-text-primary transition-colors"
                                    >
                                      {copiedId === msg.id ? (
                                        <>
                                          <Check className="w-3 h-3 text-emerald-400" />
                                          Copied
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3" />
                                          Copy
                                        </>
                                      )}
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-border bg-background">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendPrompt(input);
                  }}
                  className="relative flex items-center"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about a match, cover letter, or skill..."
                    aria-label="Ask SwipeHire AI Copilot"
                    disabled={streaming}
                    className="w-full bg-surface border border-border text-text-primary text-sm rounded-full pl-4 pr-12 py-3 focus:outline-none focus:border-primary transition-colors"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={!input.trim() || streaming}
                    isLoading={streaming}
                    aria-label="Send message"
                    className="absolute right-1.5 rounded-full w-9 h-9 px-0"
                    icon={<Send className="w-4 h-4 -ml-0.5" />}
                  />
                </form>
                <p className="text-center text-[10px] text-text-muted mt-2">
                  Press Esc to close. Private contact info is never sent to AI.
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
