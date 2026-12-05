import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
const require = createRequire(process.env.CALADOR_QA_PACKAGE || import.meta.url);
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');
const stamp = { '.sv': 'timestamp' };

test('Firebase rules enforce presence, host authority, command ownership and immutable join state', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-calador-sync',
    database: {
      host: '127.0.0.1',
      port: 9000,
      rules: await readFile(new URL('../database.rules.json', import.meta.url), 'utf8'),
    },
  });
  try {
    await env.clearDatabase();
    const a = env.authenticatedContext('first').database(),
      b = env.authenticatedContext('second').database(),
      stranger = env.unauthenticatedContext().database();
    const member = (name) => ({
      name,
      job: 'mage',
      east: false,
      partyId: 'party',
      joinedAt: stamp,
      x: 100,
      y: 100,
      dir: 0,
      state: 'idle',
      protocol: 3,
      sessionId: name,
      character: '{}',
    });
    const root = 'maps/rules-v3';
    await assertFails(stranger.ref(root + '/players/first').set(member('first')));
    await assertSucceeds(a.ref(root + '/players/first').set(member('first')));
    await assertSucceeds(b.ref(root + '/players/second').set(member('second')));
    await assertSucceeds(a.ref(root + '/hostId').set('first'));
    await assertFails(b.ref(root + '/hostId').set('second'));
    await assertSucceeds(
      a.ref(root + '/world').set({ version: 3, characters: { first: { hp: 42 } } }),
    );
    await assertFails(b.ref(root + '/world/characters/second').set({ hp: 999999 }));
    await assertFails(b.ref(root + '/players/second/character').set('{"level":150}'));
    await assertFails(b.ref(root + '/players/second/x').set(10000));
    await assertSucceeds(b.ref(root + '/players/second/x').set(101));
    const cmd = { actorId: 'second', at: stamp, type: 'skill', slot: 1, targetId: 'm1' };
    await assertSucceeds(b.ref(root + '/commands/valid').set(cmd));
    await assertSucceeds(
      b
        .ref(root + '/commands/promote')
        .set({ actorId: 'second', at: stamp, type: 'promote', choice: 'spirit' }),
    );
    await assertFails(b.ref(root + '/commands/forged').set({ ...cmd, actorId: 'first' }));
    await assertFails(b.ref(root + '/commands/invalid-slot').set({ ...cmd, slot: 99 }));
    await assertFails(b.ref(root + '/commands/fraction-slot').set({ ...cmd, slot: 1.5 }));
    await assertFails(b.ref(root + '/commands/damage').set({ ...cmd, damage: 99999 }));
    await assertFails(b.ref(root + '/commands/fake-clock').set({ ...cmd, at: 1 }));
    await assertFails(b.ref(root + '/rewards/second/cheat').set({ xp: 99999 }));
    await assertSucceeds(a.ref(root + '/commands/valid').remove());
    await assertSucceeds(a.ref(root + '/players/first').remove());
    await assertSucceeds(b.ref(root + '/hostId').set('second'));
    await assertSucceeds(b.ref(root + '/world').set({ version: 3 }));
  } finally {
    await env.cleanup();
  }
});
