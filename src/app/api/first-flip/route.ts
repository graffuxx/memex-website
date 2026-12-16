import {FIRST_FLIP_SOURCES} from '../../../../public/game/platform/first-flip-telemetry.mjs';

export const runtime = 'nodejs';
const requestLimit = 256;
const sessionPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function readEvent(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Empty event');
  const bytes = new Uint8Array(requestLimit);
  let length = 0;
  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      if (length + value.byteLength > requestLimit) {
        void reader.cancel().catch(() => {});
        throw new Error('Event exceeds size limit');
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  const value = JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
  if (!value || Array.isArray(value) || Object.keys(value).length !== 3 ||
      typeof value.sessionId !== 'string' || !sessionPattern.test(value.sessionId) ||
      !FIRST_FLIP_SOURCES.includes(value.source) || ![1, 2, 3].includes(value.stage)) {
    throw new Error('Invalid challenge event');
  }
  return value as {sessionId: string; source: string; stage: number};
}

export async function POST(request: Request) {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') return new Response(null, {status: 403});

  const origin = request.headers.get('origin');
  if (!fetchSite && origin) {
    const url = new URL(request.url);
    const host = request.headers.get('host') ?? url.host;
    if (origin !== url.origin && origin !== `${url.protocol}//${host}`) {
      return new Response(null, {status: 403});
    }
  }
  if (request.headers.get('sec-gpc') === '1') return new Response(null, {status: 204});

  let event: Awaited<ReturnType<typeof readEvent>>;
  try {
    event = await readEvent(request);
  } catch {
    return new Response(null, {status: 400});
  }

  const baseUrl = process.env.FIRST_FLIP_METRICS_URL;
  const key = process.env.FIRST_FLIP_METRICS_KEY;
  if (!baseUrl || !key) return new Response(null, {status: 503});

  try {
    const target = new URL('/rest/v1/rpc/record_first_flip_campaign', baseUrl);
    const result = await fetch(target, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}`},
      body: JSON.stringify({p_session: event.sessionId, p_source: event.source, p_stage: event.stage}),
      signal: AbortSignal.timeout(3500),
    });
    if (result.ok) return new Response(null, {status: 204});
  } catch {
    // Counts resume when the backing service responds. Play stays available.
  }
  return new Response(null, {status: 503});
}
