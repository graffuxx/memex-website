const storageKey = 'memex.first-flip.signup.v1';
const ticketPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ticketLifetime = 45 * 60 * 1000;

export function readFirstFlipSignup() {
  try {
    const entry = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    return entry && typeof entry.ticket === 'string' && ticketPattern.test(entry.ticket) &&
      Number.isFinite(entry.since) && Date.now() - entry.since < ticketLifetime
      ? entry as {sessionId: string; ticket: string; since: number}
      : null;
  } catch {
    return null;
  }
}

export async function prepareFirstFlipSignup(cell: string, sessionId: string) {
  const entry = readFirstFlipSignup();
  if (entry?.sessionId === sessionId) return true;

  const response = await fetch('/api/first-flip/reward', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({sessionId, cell}),
  });
  if (!response.ok) return false;

  const data = await response.json();
  if (typeof data.ticket !== 'string' || !ticketPattern.test(data.ticket)) return false;
  sessionStorage.setItem(storageKey, JSON.stringify({sessionId, ticket: data.ticket, since: Date.now()}));
  return true;
}
