import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';

export async function readJsonBody<T>(req: IncomingMessage & { body?: unknown }): Promise<T> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') return JSON.parse(req.body) as T;
    return req.body as T;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as T) : ({} as T);
}

export function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export interface ArchivePayload {
  ownerName: string;
  githubUsername?: string;
  devtoUsername?: string;
  stats: {
    projectsShipped: number;
    articlesPublished: number;
    totalStars: number;
    topLanguages: Array<{ name: string; count: number }>;
  };
  milestones: Array<{ month: string; title: string; category: string; summary: string }>;
  capsuleLetter?: string;
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || apiKey === 'your_google_gemini_api_key_here') return null;
  return new GoogleGenAI({ apiKey });
}

export async function synthesizeArchive(archive: ArchivePayload) {
  const ai = getGeminiClient();

  if (!ai) {
    return {
      source: 'local-preview',
      narrative: `In 2026, ${archive.ownerName} shipped ${archive.stats.projectsShipped} projects and published ${archive.stats.articlesPublished} technical articles, anchored by ${archive.stats.topLanguages
        .slice(0, 3)
        .map((l) => l.name)
        .join(', ')}. From building real-time collaboration systems to refining production architectures, 2026 was a year of turning ambitious ideas into shipped software.`,
      themes: [
        'End-to-End Full-Stack Ownership: Shipping production TypeScript frontends paired with resilient backend services.',
        'Real-Time & AI-First Engineering: Integrating WebRTC, WebSockets, and LLM workflows into practical user experiences.',
        'Continuous Craft & Documentation: Turning hard-won debugging lessons into reusable patterns and public writing.',
      ],
      roadmap2027: [
        'Deepen distributed systems & observability skills across production workloads.',
        'Publish 12 technical deep-dives on DEV.to sharing real architecture trade-offs.',
        'Launch and grow a flagship open-source or SaaS product with recurring users.',
      ],
    };
  }

  const prompt = `Analyze this developer's 2026 archive and return ONLY valid JSON with keys:
- "narrative": a warm, authentic, specific 3-4 sentence 2026 Year-in-Review reflection written in second person ("You...") or third person matching the data.
- "themes": an array of exactly 3 concise growth themes discovered from their 2026 milestones.
- "roadmap2027": an array of exactly 3 concrete, actionable 2027 goals tailored to their stack and capsule letter.

Archive Data:
${JSON.stringify(archive, null, 2)}`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an insightful developer career archivist. Always respond with raw JSON only (no markdown fences).',
    },
  });

  const raw = (response.text ?? '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(raw);
  return { source: 'gemini-3.5-flash-lite', ...parsed };
}

export async function askArchive(question: string, archive: ArchivePayload) {
  const ai = getGeminiClient();

  if (!ai) {
    return {
      source: 'local-preview',
      answer: `Based on your 2026 archive (${archive.stats.projectsShipped} projects, ${archive.milestones.length} recorded milestones), your biggest momentum came from ${archive.milestones[0]?.title ?? 'shipping full-stack TypeScript apps'}. Add a GEMINI_API_KEY in environment variables to unlock live Gemini Q&A over every detail.`,
    };
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: `Archive Context:\n${JSON.stringify(archive)}\n\nQuestion: ${question}`,
    config: {
      systemInstruction:
        'Answer questions about this developer’s 2026 archive concisely, referencing their actual milestones, languages, and projects. Format with short paragraphs and newline-separated `- ` bullet points when listing multiple items.',
    },
  });

  return { source: 'gemini-3.5-flash-lite', answer: response.text ?? 'No response generated.' };
}
