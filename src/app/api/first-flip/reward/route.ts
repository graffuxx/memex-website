import {firstFlipBonusConfig} from '@/lib/firstFlipBonus';
import {playFirstFlipChoice} from '../../../../../public/game/platform/first-flip-challenge.mjs';

export const runtime = 'nodejs';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') {
    return new Response(null, {status: 403});
  }
  const config = firstFlipBonusConfig();
  if (!config) return new Response(null, {status: 503});

  // The fixed-size tuple keeps this public request small without blocking on arbitrary input.
  const length = Number(request.headers.get('content-length'));
  if (!Number.isInteger(length) || length < 1 || length > 160) return new Response(null, {status: 400});

  let sessionId: string;
  try {
    const input = await request.json();
    if (typeof input.sessionId !== 'string' || !uuid.test(input.sessionId) ||
        typeof input.cell !== 'string') return new Response(null, {status: 400});
    playFirstFlipChoice(input.cell);
    sessionId = input.sessionId;
  } catch {
    return new Response(null, {status: 400});
  }

  try {
    const response = await fetch(config.ticketUrl, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', apikey: config.key, Authorization: `Bearer ${config.key}`},
      body: JSON.stringify({p_session: sessionId}),
      signal: AbortSignal.timeout(3500),
    });
    if (response.ok) {
      const ticket = await response.json();
      if (typeof ticket === 'string' && uuid.test(ticket)) {
        return Response.json({ticket}, {headers: {'Cache-Control': 'no-store'}});
      }
    }
  } catch {
    // Registration and the guest duel are still available while the reward store is offline.
  }
  return new Response(null, {status: 503});
}
