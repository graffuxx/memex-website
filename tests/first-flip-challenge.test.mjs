import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {FIRST_FLIP_CHOICES, playFirstFlipChoice, startFirstFlipChallenge} from '../public/game/platform/first-flip-challenge.mjs';
import {firstFlipSource} from '../public/game/platform/first-flip-telemetry.mjs';
import {scores} from '../public/game/src/rules.mjs';

test('both suggested fields apply real game rules from the same 5–6 board', () => {
  const opening = startFirstFlipChallenge();
  assert.deepEqual(scores(opening), [5, 6]);
  assert.equal(opening.players[0].hand.length, 1);
  assert.throws(() => playFirstFlipChoice('2,-1'), RangeError);

  const first = playFirstFlipChoice(FIRST_FLIP_CHOICES[0].cell);
  assert.deepEqual(first.score, [7, 5]);
  assert.deepEqual(first.plan.flips, ['2,-2']);
  assert.equal(first.game.board['2,-2'].controller, 0);
  assert.deepEqual(first.plan.comparisons.map(c => [c.attack.total, c.defend.total]), [[4, 3]]);

  const second = playFirstFlipChoice(FIRST_FLIP_CHOICES[1].cell);
  assert.deepEqual(second.score, [6, 6]);
  assert.deepEqual(second.plan.flips, []);
  assert.equal(second.game.board['2,0'].controller, 1);
  assert.deepEqual(second.plan.comparisons.map(c => [c.attack.total, c.defend.total]), [[4, 4]]);
  assert.deepEqual(scores(startFirstFlipChallenge()), [5, 6]);
});

test('source labels are bounded and internal QA remains identifiable', () => {
  assert.equal(firstFlipSource(''), 'direct');
  assert.equal(firstFlipSource('?utm_source=Instagram'), 'instagram');
  assert.equal(firstFlipSource('?utm_source=test'), 'test');
  assert.equal(firstFlipSource('?utm_source=unexpected-private-label'), 'other');
});

test('Postgres counts each session once, preserves attribution, and restricts writes', async () => {
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    await db.exec(await readFile(new URL('../supabase/migrations/202612160001_first_flip_campaign.sql', import.meta.url), 'utf8'));
    const session = '084c6b59-627a-4b0d-9891-ba36d233b217';
    await db.exec('set role anon');
    await assert.rejects(db.query('select public.record_first_flip_campaign($1, $2, $3)', [session, 'reddit', 1]), /permission denied/);
    await db.exec('reset role; set role service_role');
    const write = (source, stage) =>
      db.query('select public.record_first_flip_campaign($1, $2, $3)', [session, source, stage]);
    await write('reddit', 1);
    await write('reddit', 2);
    await write('tiktok', 3);
    await write('reddit', 1);
    await write('reddit', 3);
    const result = await db.query('select source, stage from public.first_flip_campaign_visits');
    assert.deepEqual(result.rows, [{source: 'reddit', stage: 3}]);
  } finally {
    await db.close();
  }
});
