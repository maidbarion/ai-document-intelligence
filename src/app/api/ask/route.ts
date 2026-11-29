import { handleAiRequest } from '@/lib/server/ai/http';

export const runtime = 'nodejs';

export function POST(request: Request) {
  return handleAiRequest(request, 'question');
}
