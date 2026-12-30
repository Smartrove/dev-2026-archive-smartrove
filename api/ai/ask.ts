import type { IncomingMessage, ServerResponse } from 'node:http';
import { askArchive, readJsonBody, sendJson, type ArchivePayload } from '../_lib/gemini.js';

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const { question, archive } = await readJsonBody<{ question: string; archive: ArchivePayload }>(req);
    const result = await askArchive(question, archive);
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Gemini Q&A failed',
    });
  }
}
