import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson, synthesizeArchive, type ArchivePayload } from '../_lib/gemini.js';

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const archive = await readJsonBody<ArchivePayload>(req);
    const result = await synthesizeArchive(archive);
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Failed to synthesize archive with Gemini',
    });
  }
}
