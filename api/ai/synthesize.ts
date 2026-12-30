import type { IncomingMessage, ServerResponse } from 'node:http';
import { synthesizeArchive, type ArchivePayload } from '../_lib/gemini';

type VercelReq = IncomingMessage & { method?: string; body?: ArchivePayload };
type VercelRes = ServerResponse & {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const result = await synthesizeArchive(req.body as ArchivePayload);
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to synthesize archive with Gemini',
    });
  }
}
