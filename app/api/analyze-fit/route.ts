import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { userProfile, jobDetails } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const modelName = process.env.GEMINI_MODEL?.trim();

    if (!apiKey || !modelName) {
      return NextResponse.json({
        analysis:
          'SCORE: 78\nPROS: Strong alignment with core engineering skills.\nCONS: Review any missing technologies listed on the job card.',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
      You are an expert tech recruiter. Analyze this candidate's fit for this job role.
      
      Candidate Profile: ${JSON.stringify(userProfile)}
      Job Details: ${JSON.stringify(jobDetails)}
      
      Respond exactly in this format with no extra text:
      SCORE: [A number from 1 to 100]
      PROS: [1 short, punchy sentence on why they fit]
      CONS: [1 short, punchy sentence on what skill they might be missing]
    `;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
    });

    return NextResponse.json({ analysis: response.text ?? '' });
  } catch (error) {
    console.error('AI Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate analysis' },
      { status: 500 }
    );
  }
}
