import type { IncomingMessage, ServerResponse } from 'node:http';
import { getGeminiClient, sendJson } from './_lib/gemini.js';

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  sendJson(res, 200, {
    ok: true,
    geminiConfigured: Boolean(getGeminiClient()),
  });
}
