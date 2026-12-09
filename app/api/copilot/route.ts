import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getDataMode } from '@/lib/data';
import { checkRateLimit } from '@/lib/rateLimit';
import {
  generateDeterministicCopilotReply,
  generateFallbackRoadmapSteps,
  type SanitizedCopilotContext,
} from '@/lib/copilot/fallback';
import type { Json } from '@/types/database';
import type { RoadmapStep } from '@/types';

export const maxDuration = 45;

const requestSchema = z.object({
  mode: z.enum(['chat', 'generate-roadmap']).default('chat'),
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(3000),
      })
    )
    .max(12)
    .default([]),
  context: z.object({
    page: z.string().max(100),
    profile: z.object({
      name: z.string().max(100),
      headline: z.string().max(200),
      bio: z.string().max(500),
      location: z.string().max(120),
      yearsExperience: z.number().min(0).max(60),
      skills: z
        .array(
          z.object({
            name: z.string().max(60),
            level: z.string().max(30),
          })
        )
        .max(30),
      targetRoles: z.array(z.string().max(80)).max(10),
      preferredWorkMode: z.string().max(30),
    }),
    activeJob: z
      .object({
        id: z.string().max(120),
        title: z.string().max(160),
        company: z.string().max(120),
        location: z.string().max(120),
        workMode: z.string().max(30),
        experienceLevel: z.string().max(30),
        requiredSkills: z.array(z.string().max(60)).max(20),
        descriptionSnippet: z.string().max(1000),
      })
      .nullable()
      .optional(),
    matchResult: z
      .object({
        total: z.number().min(0).max(100),
        breakdown: z.object({
          skills: z.number(),
          experience: z.number(),
          location: z.number(),
          salary: z.number(),
          workMode: z.number(),
          roleFit: z.number().optional(),
        }),
        matchedSkills: z.array(z.string().max(60)).max(25),
        missingSkills: z.array(z.string().max(60)).max(25),
      })
      .nullable()
      .optional(),
    roadmapSummary: z.object({
      total: z.number().min(0).max(100),
      done: z.number().min(0).max(100),
      inProgress: z.number().min(0).max(100),
      nextSteps: z
        .array(
          z.object({
            title: z.string().max(160),
            relatedSkill: z.string().max(60),
            status: z.string().max(30),
          })
        )
        .max(10),
    }),
  }),
});

const generatedRoadmapSchema = z
  .array(
    z.object({
      title: z.string().trim().min(3).max(140),
      description: z.string().trim().min(5).max(500),
      category: z.enum([
        'skills',
        'project',
        'certification',
        'interview',
        'portfolio',
      ]),
      estimatedWeeks: z.number().int().min(1).max(16),
      relatedSkill: z.string().trim().min(1).max(60),
      resources: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(80),
            url: z
              .string()
              .trim()
              .refine(
                (u) => u.startsWith('https://') || u.startsWith('http://'),
                'Invalid resource URL'
              ),
          })
        )
        .max(3)
        .default([]),
    })
  )
  .min(3)
  .max(10);

function buildSystemInstruction(ctx: SanitizedCopilotContext): string {
  return [
    'You are the SwipeHire AI Copilot, a practical career coach inside a job-discovery and career-readiness app.',
    'Help the user understand match scores, close skill gaps, refine profile headlines/bios, draft concise cover letters, prepare interview questions, and build actionable learning roadmaps.',
    'Be concise, specific, encouraging, and use clean Markdown formatting. Never ask for or expose private contact details.',
    `Current page: ${ctx.page}`,
    `Candidate context: ${JSON.stringify(ctx.profile)}`,
    ctx.activeJob
      ? `Currently viewed job: ${JSON.stringify(ctx.activeJob)}`
      : 'No single job selected right now.',
    ctx.matchResult
      ? `Match score breakdown: ${JSON.stringify(ctx.matchResult)}`
      : '',
    `Roadmap state: ${JSON.stringify(ctx.roadmapSummary)}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function isRateLimitOrQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted')
  );
}

function streamTextResponse(text: string, modeHeader: 'live' | 'demo') {
  const encoder = new TextEncoder();
  const words = text.split(/(\s+)/);
  const stream = new ReadableStream({
    async start(controller) {
      for (let i = 0; i < words.length; i += 4) {
        const chunk = words.slice(i, i + 4).join('');
        controller.enqueue(encoder.encode(chunk));
        await new Promise((r) => setTimeout(r, 15));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Copilot-Mode': modeHeader,
    },
  });
}

export async function POST(request: Request) {
  let userId: string | null = null;
  let supabaseClient: ReturnType<typeof createClient> | null = null;

  if (getDataMode() === 'supabase') {
    supabaseClient = createClient();
    const {
      data: { user },
      error,
    } = await supabaseClient.auth.getUser();
    if (error || !user) {
      return NextResponse.json(
        { error: 'Please sign in to use the AI Copilot.' },
        { status: 401 }
      );
    }
    userId = user.id;
  }

  const rateKey =
    userId ??
    request.headers.get('x-forwarded-for') ??
    'anonymous-local-user';
  const limit = checkRateLimit(`copilot:${rateKey}`, 20, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit reached. Please wait ${limit.retryAfterSeconds}s and try again.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = requestSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid request payload.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { mode, message, history, context } = parsed.data;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const modelName = process.env.GEMINI_MODEL?.trim();

  // Mode 1: Structured Roadmap Generation
  if (mode === 'generate-roadmap') {
    let steps: RoadmapStep[] = [];
    let copilotMode: 'live' | 'demo' = 'demo';

    if (apiKey && modelName) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = [
          buildSystemInstruction(context),
          `Generate a 6-step personalized learning & project roadmap for this candidate based on their skill gaps and target roles. User request: "${message}"`,
        ].join('\n\n');

        const result = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  category: {
                    type: Type.STRING,
                    enum: [
                      'skills',
                      'project',
                      'certification',
                      'interview',
                      'portfolio',
                    ],
                  },
                  estimatedWeeks: { type: Type.INTEGER },
                  relatedSkill: { type: Type.STRING },
                  resources: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        label: { type: Type.STRING },
                        url: { type: Type.STRING },
                      },
                      required: ['label', 'url'],
                    },
                  },
                },
                required: [
                  'title',
                  'description',
                  'category',
                  'estimatedWeeks',
                  'relatedSkill',
                ],
              },
            },
          },
        });

        const rawJson = JSON.parse(result.text ?? '[]');
        const validated = generatedRoadmapSchema.parse(rawJson);
        steps = validated.map((item, idx) => ({
          id: `ai-${Date.now()}-${idx}`,
          title: item.title,
          description: item.description,
          category: item.category,
          status: idx === 0 ? 'in-progress' : 'todo',
          estimatedWeeks: item.estimatedWeeks,
          relatedSkill: item.relatedSkill,
          resources: item.resources,
          sortOrder: idx,
          createdAt: new Date().toISOString(),
        }));
        copilotMode = 'live';
      } catch (err) {
        if (!isRateLimitOrQuotaError(err)) {
          console.error('Gemini roadmap generation error:', err);
        }
        steps = generateFallbackRoadmapSteps(context);
        copilotMode = 'demo';
      }
    } else {
      steps = generateFallbackRoadmapSteps(context);
      copilotMode = 'demo';
    }

    // Persist generated steps to Supabase roadmap_steps when signed in
    if (supabaseClient && userId && steps.length > 0) {
      await supabaseClient
        .from('roadmap_steps')
        .delete()
        .eq('user_id', userId);

      const rows = steps.map((step, index) => ({
        id: `${userId.slice(0, 8)}-${step.id}`,
        user_id: userId,
        title: step.title,
        description: step.description,
        category: step.category,
        status: step.status,
        estimated_weeks: step.estimatedWeeks,
        resources: step.resources as unknown as Json,
        related_skill: step.relatedSkill,
        sort_order: index,
        proof: null,
      }));

      const { error: insertError } = await supabaseClient
        .from('roadmap_steps')
        .upsert(rows, { onConflict: 'id' });

      if (!insertError) {
        steps = steps.map((s) => ({
          ...s,
          id: `${userId.slice(0, 8)}-${s.id}`,
        }));
      }
    }

    return NextResponse.json({ steps, mode: copilotMode });
  }

  // Mode 2: Streaming Chat
  if (!apiKey || !modelName) {
    const reply = generateDeterministicCopilotReply(message, context);
    return streamTextResponse(reply, 'demo');
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const contents = [
      ...history.map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.content }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const streamResult = await ai.models.generateContentStream({
      model: modelName,
      contents,
      config: {
        systemInstruction: buildSystemInstruction(context),
      },
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        let emitted = false;
        try {
          for await (const chunk of streamResult) {
            const text = chunk.text;
            if (text) {
              emitted = true;
              controller.enqueue(encoder.encode(text));
            }
          }
          if (!emitted) {
            controller.enqueue(
              encoder.encode(
                generateDeterministicCopilotReply(message, context)
              )
            );
          }
          controller.close();
        } catch (streamErr) {
          if (!emitted) {
            controller.enqueue(
              encoder.encode(
                generateDeterministicCopilotReply(message, context)
              )
            );
            controller.close();
          } else {
            controller.error(streamErr);
          }
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Copilot-Mode': 'live',
      },
    });
  } catch (err) {
    if (!isRateLimitOrQuotaError(err)) {
      console.error('Gemini copilot error:', err);
    }
    const fallback = generateDeterministicCopilotReply(message, context);
    return streamTextResponse(fallback, 'demo');
  }
}
