import { aiStatus, handleAiRequest } from '@/lib/server/ai/http';

export const runtime = 'nodejs';

export function GET() {
  return aiStatus();
}

export function POST(request: Request) {
  return handleAiRequest(request, 'analysis');
}
