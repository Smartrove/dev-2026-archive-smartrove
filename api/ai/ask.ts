import type { IncomingMessage, ServerResponse } from 'node:http';
import { askArchive, type ArchivePayload } from '../_lib/gemini';

type VercelReq = IncomingMessage & {
  method?: string;
  body?: { question: string; archive: ArchivePayload };
};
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
    const { question, archive } = req.body ?? ({} as { question: string; archive: ArchivePayload });
    const result = await askArchive(question, archive);
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Gemini Q&A failed',
    });
  }
}
