import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || apiKey === 'your_google_gemini_api_key_here') return null;
  return new GoogleGenAI({ apiKey });
}

interface ArchivePayload {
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

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(getGeminiClient()),
  });
});

app.post('/api/ai/synthesize', async (req, res) => {
  const archive = req.body as ArchivePayload;
  const ai = getGeminiClient();

  if (!ai) {
    res.json({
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
    });
    return;
  }

  try {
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
    res.json({ source: 'gemini-3.5-flash-lite', ...parsed });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to synthesize archive with Gemini',
    });
  }
});

app.post('/api/ai/ask', async (req, res) => {
  const { question, archive } = req.body as { question: string; archive: ArchivePayload };
  const ai = getGeminiClient();

  if (!ai) {
    res.json({
      source: 'local-preview',
      answer: `Based on your 2026 archive (${archive.stats.projectsShipped} projects, ${archive.milestones.length} recorded milestones), your biggest momentum came from ${archive.milestones[0]?.title ?? 'shipping full-stack TypeScript apps'}. Add a GEMINI_API_KEY in .env to unlock live Gemini Q&A over every detail.`,
    });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `Archive Context:\n${JSON.stringify(archive)}\n\nQuestion: ${question}`,
      config: {
        systemInstruction:
          'Answer questions about this developer’s 2026 archive concisely, referencing their actual milestones, languages, and projects. Format with short paragraphs and newline-separated `- ` bullet points when listing multiple items.',
      },
    });
    res.json({ source: 'gemini-3.5-flash-lite', answer: response.text ?? 'No response generated.' });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gemini Q&A failed',
    });
  }
});

const distDir = path.resolve(process.cwd(), 'dist');
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`2026 Archive API listening on http://localhost:${PORT}`);
});
