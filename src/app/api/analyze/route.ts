import { aiStatus, handleAiRequest } from '@/lib/server/ai/http';

export const runtime = 'nodejs';
// Allow the SDK's 30-second deadline to return an application error before the function times out.
export const maxDuration = 60;

export function GET() {
  return aiStatus();
}

export function POST(request: Request) {
  return handleAiRequest(request, 'analysis');
}
