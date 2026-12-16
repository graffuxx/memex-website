import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile, readdir} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';

const migrations = new URL('../supabase/migrations/', import.meta.url);

test('a valid new signup receives ten welcome packs and three bonus packs after confirmation, exactly once', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth;
      create table auth.users(
        id uuid primary key,
        email text,
        email_confirmed_at timestamptz,
        is_anonymous boolean default false,
        raw_user_meta_data jsonb default '{}'::jsonb
      );
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
      $$;
      grant usage on schema auth to anon,authenticated;
      grant execute on function auth.uid() to anon,authenticated;
    `);
    for (const file of (await readdir(migrations)).filter(f => f.endsWith('.sql')).sort()) {
      await db.exec(await readFile(new URL(file, migrations), 'utf8'));
    }

    async function issue(session = randomUUID()) {
      await db.exec('reset role; set role service_role');
      const {rows} = await db.query('select public.issue_first_flip_signup($1) as ticket', [session]);
      await db.exec('reset role');
      return rows[0].ticket;
    }

    async function account(email, ticket, confirmed = false) {
      const id = randomUUID();
      await db.query(`insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
        values ($1,$2,$3,$4)`, [id, email, confirmed ? new Date() : null,
        JSON.stringify(ticket ? {duelverse_first_flip_ticket: ticket} : {})]);
      return id;
    }

    async function initialize(id) {
      await db.exec('reset role; set role authenticated');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
      await db.query('select public.dv_initialize_account()');
      const {rows} = await db.query(`select currency, count(*)::int as packs
        from public.dv_booster_purchases36 group by currency order by currency`);
      await db.exec('reset role');
      return rows;
    }

    const session = randomUUID();
    const ticket = await issue(session);
    assert.equal(await issue(session), ticket, 'repeating the request returns the same unbound ticket');
    await db.exec('set role authenticated');
    await assert.rejects(db.query('select public.issue_first_flip_signup($1)', [randomUUID()]), /permission denied/);
    await assert.rejects(db.query('select * from dv_private.first_flip_signup_tickets'), /permission denied/);
    await db.exec('reset role');

    const first = await account('first-flip@example.test', ticket);
    assert.deepEqual(await initialize(first), []);
    const reused = await account('second@example.test', ticket, true);
    assert.deepEqual(await initialize(reused), [{currency: 'starter', packs: 10}]);
    assert.equal(await issue(session), null, 'a consumed session cannot issue a second ticket');

    await db.query('update auth.users set email_confirmed_at = now() where id = $1', [first]);
    const expected = [{currency: 'quest', packs: 3}, {currency: 'starter', packs: 10}];
    assert.deepEqual(await initialize(first), expected);
    assert.deepEqual(await initialize(first), expected);

    const existing = await account('previous@example.test', null, true);
    await db.query('update auth.users set raw_user_meta_data = $1 where id = $2',
      [JSON.stringify({duelverse_first_flip_ticket: await issue()}), existing]);
    assert.deepEqual(await initialize(existing), [{currency: 'starter', packs: 10}]);

    const expired = await issue();
    await db.query(`update dv_private.first_flip_signup_tickets
      set expires_at = now() - interval '1 minute' where ticket = $1`, [expired]);
    assert.deepEqual(await initialize(await account('expired@example.test', expired, true)), [{currency: 'starter', packs: 10}]);

    await db.query('delete from auth.users where id = $1', [first]);
    const recreated = await account('FIRST-FLIP@example.test', await issue(), true);
    assert.deepEqual(await initialize(recreated), []);
  } finally {
    await db.close();
  }
});
