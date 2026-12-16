export const FIRST_FLIP_SOURCES = [
  'direct', 'instagram', 'tiktok', 'reddit', 'discord', 'telegram',
  'youtube', 'foundplay', 'creator', 'test', 'other',
];

export const firstFlipStage = Object.freeze({visit: 1, move: 2, duel: 3});
const storageKey = 'memex.first-flip.v1';
const sessionLifetime = 2 * 60 * 60 * 1000;

export function firstFlipSource(search) {
  const source = new URLSearchParams(search).get('utm_source')?.trim().toLowerCase();
  if (!source) return 'direct';
  return FIRST_FLIP_SOURCES.includes(source) ? source : 'other';
}

function currentVisit() {
  try {
    if (navigator.globalPrivacyControl === true) return null;
    const visit = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    return visit && Date.now() - visit.since <= sessionLifetime ? visit : null;
  } catch {
    return null;
  }
}

function saveVisit(visit) {
  try { sessionStorage.setItem(storageKey, JSON.stringify(visit)); } catch {}
}

async function sendStage(visit, stage) {
  if (visit.synced >= stage) return;
  try {
    const response = await fetch('/api/first-flip', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      keepalive: true,
      body: JSON.stringify({sessionId: visit.id, source: visit.source, stage}),
    });
    if (!response.ok) return;
    const latest = currentVisit();
    if (latest?.id === visit.id) {
      saveVisit({...latest, synced: Math.max(latest.synced, stage)});
    }
  } catch {
    // A disconnected counter must never interrupt the game.
  }
}

export function openFirstFlip() {
  if (navigator.globalPrivacyControl === true) return;
  const source = firstFlipSource(location.search);
  let visit = currentVisit();
  if (!visit || (source !== 'direct' && source !== visit.source)) {
    if (typeof crypto.randomUUID !== 'function') return;
    visit = {id: crypto.randomUUID(), since: Date.now(), source, synced: 0, moved: false, leaving: false};
    saveVisit(visit);
  }
  void sendStage(visit, firstFlipStage.visit);
}

export function recordFirstFlipMove() {
  const visit = currentVisit();
  if (!visit) return;
  saveVisit({...visit, moved: true});
  void sendStage(visit, firstFlipStage.move);
}

export function prepareFirstFlipDuel() {
  const visit = currentVisit();
  if (visit?.moved) saveVisit({...visit, leaving: true});
}

export function recordFirstFlipDuelReady() {
  const visit = currentVisit();
  if (!visit?.moved || !visit.leaving) return;
  void sendStage(visit, firstFlipStage.duel);
}
