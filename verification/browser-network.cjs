const { createRequire } = require('node:module');
const { chromium } = createRequire(process.env.CALADOR_BROWSER_PACKAGE || __filename)('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CALADOR_BROWSER ? { executablePath: process.env.CALADOR_BROWSER } : {}),
  });
  const errors = [],
    warnings = [];
  async function client(name, job, rank) {
    const context = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    await context.grantPermissions(['local-network-access'], { origin: 'http://127.0.0.1:4173' });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    page.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) warnings.push(name + ': ' + m.text());
    });
    page.on('requestfailed', (r) =>
      warnings.push(name + ': request ' + r.url() + ' ' + r.failure()?.errorText),
    );
    await page.route('**/network-harness', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><html><body style="margin:0"><div style="position:relative;width:1000px;height:700px"><canvas id="world"></canvas><canvas id="labels" style="position:absolute;top:0;left:0"></canvas></div></body></html>',
      }),
    );
    await page.goto('http://127.0.0.1:4173/network-harness');
    await page.evaluate(
      async ({ name, job, rank }) => {
        const [{ GameEngine }, { FirebaseSync }, { PixelGenerator }] = await Promise.all([
          import('/src/core/GameEngine.js'),
          import('/src/network/FirebaseSync.js'),
          import('/src/graphics/PixelGenerator.js'),
        ]);
        let engine;
        const sync = new FirebaseSync(
          {
            onPlayer: (id, p) => engine.remote(id, p),
            onWorld: (w) => engine.applyWorld(w),
            onCommand: (c) => engine.command(c),
            onReward: (r) => engine.reward(r),
            getCharacter: () => engine.snapshot(),
          },
          {
            apiKey: 'demo-key',
            projectId: 'demo-calador-sync',
            databaseURL: 'https://demo-calador-sync.firebaseio.com',
            authDomain: 'demo-calador-sync.firebaseapp.com',
          },
          { emulators: true },
        );
        engine = new GameEngine(
          document.querySelector('#world'),
          document.querySelector('#labels'),
          new PixelGenerator(),
          sync,
          {
            hud() {},
            save() {},
            log() {},
            notice() {},
            auto() {},
            sound() {},
            inputBlocked: () => false,
            progressionPaused: () => false,
          },
        );
        engine.hostAI = () => {};
        window.engine = engine;
        await engine.enter(
          { name, job, east: false, partyId: '' },
          {
            level: 80,
            pots: [10, 10],
            progression: { rank, history: [rank], spiritType: 'water', spiritBond: 60 },
            combat: { rank, level: 80, statLevel: 40 },
          },
        );
      },
      { name, job, rank },
    );
    try {
      await page.waitForFunction(() => engine.ready && engine.sync.online, null, { timeout: 5000 });
    } catch (error) {
      console.log(
        JSON.stringify({
          name,
          errors,
          warnings,
          state: await page.evaluate(() => ({
            ready: engine.ready,
            online: engine.sync.online,
            host: engine.sync.isHost,
            roster: engine.sync.roster.size,
          })),
        }),
      );
      throw error;
    }
    return { page, context };
  }
  const a = await client('MageHost', 'mage', 'spirit'),
    b = await client('KnightPeer', 'knight', 'dullahan');
  await a.page.waitForFunction(
    () => engine.sync.roster.size === 2 && Object.keys(engine.networkCombat.states).length === 2,
  );
  await b.page.waitForFunction(
    () => engine.networkCombat.states[engine.sync.id]?.save?.combat?.rank === 'dullahan',
  );
  const peerId = await b.page.evaluate(() => engine.sync.id);
  await a.page.evaluate(() => {
    const p = engine.p;
    engine.monsters = [
      {
        id: 'm0',
        kind: 'slime',
        type: 'normal',
        hp: 1e6,
        maxHp: 1e6,
        x: p.x + 18,
        y: p.y,
        homeX: p.x + 18,
        homeY: p.y,
        def: 10,
        atk: 10,
        dir: 0,
      },
    ];
  });
  await b.page.waitForFunction(() => engine.monsters.length === 1 && engine.monsters[0].hp === 1e6);
  assert.equal(await b.page.evaluate(() => engine.use(1)), true);
  await b.page.waitForFunction(
    () => engine.monsters[0].hp < 1e6 && engine.knight.cooldowns.size > 0,
  );
  const combat = await b.page.evaluate(() => ({
    hp: engine.monsters[0].hp,
    resource: engine.knight.resource,
    cooldown: [...engine.knight.cooldowns],
  }));
  assert.ok(combat.hp < 1e6);
  assert.ok(combat.resource < 100);
  // A real network movement packet updates the host-owned body.
  const x = await b.page.evaluate(() => engine.p.x);
  await b.page.evaluate(() => engine.keys.add('d'));
  await b.page.waitForTimeout(220);
  await b.page.evaluate(() => engine.keys.delete('d'));
  await a.page.waitForFunction(({ id, x }) => engine.networkCombat.actors.get(id).body.x > x + 2, {
    id: peerId,
    x,
  });
  // Body/head state is issued by the host and mirrored to the player.
  await a.page.evaluate((id) => {
    engine.award(id, { hpLoss: 1e9, part: 'body' });
    engine.award(id, { hpLoss: 1e9, part: 'body' });
  }, peerId);
  await b.page.waitForFunction(() => engine.knight.phase === 3 && !!engine.knight.head);
  const windowBefore = await b.page.evaluate(() => engine.knight.noCooldown);
  assert.ok(windowBefore > 50 && windowBefore <= 60);
  // The host's summoned spirit appears in the peer's replicated state.
  await a.page.evaluate(() => engine.use(4));
  await b.page.waitForFunction(() =>
    Object.entries(engine.networkCombat.states).some(
      ([id, s]) => id !== engine.sync.id && s.save.combat.runtime.summons?.length,
    ),
  );
  assert.deepEqual(errors, []);
  fs.mkdirSync(path.join(__dirname, 'artifacts'), { recursive: true });
  await b.page.screenshot({ path: path.join(__dirname, 'artifacts/network.png') });
  const oldSession = await b.page.evaluate(() => engine.sync.roster.get(engine.sync.id).sessionId);
  await b.page.evaluate(() => engine.sync.session.sdk.goOffline(engine.sync.session.db));
  await b.page.waitForFunction(() => !engine.sync.online);
  await b.page.waitForTimeout(250);
  await b.page.evaluate(() => engine.sync.session.sdk.goOnline(engine.sync.session.db));
  await b.page.waitForFunction(
    (previous) =>
      engine.sync.online &&
      engine.sync.roster.get(engine.sync.id)?.sessionId !== previous &&
      engine.networkCombat.states[engine.sync.id]?.sessionId ===
        engine.sync.roster.get(engine.sync.id)?.sessionId,
    oldSession,
  );
  assert.equal(await b.page.evaluate(() => engine.knight.phase), 3);
  // Graceful departure elects the peer, preserving its head and remaining timer.
  await a.page.evaluate(() => {
    engine.ready = false;
    return engine.sync.leave();
  });
  await a.context.close();
  await b.page.waitForFunction(
    () => engine.sync.isHost && engine.networkCombat.actors.has(engine.sync.id),
    { timeout: 20000 },
  );
  const after = await b.page.evaluate(() => ({
    phase: engine.knight.phase,
    head: !!engine.knight.head,
    remaining: engine.knight.noCooldown,
    online: engine.sync.online,
  }));
  assert.equal(after.phase, 3);
  assert.equal(after.head, true);
  assert.ok(after.remaining > 0 && after.remaining <= windowBefore);
  await b.page.evaluate(() => {
    engine.ready = false;
    return engine.sync.leave();
  });
  await browser.close();
  assert.deepEqual(errors, []);
  assert.ok(
    !warnings.some((w) => /permission_denied|전송 실패|맵 저장 실패/.test(w)),
    warnings.join('\n'),
  );
  console.log(
    JSON.stringify({
      emulator: true,
      twoAnonymousSessions: true,
      peerSkillDamage: true,
      movement: true,
      summonReplication: true,
      reconnect: true,
      dullahanHead: true,
      hostHandoff: after,
      errors,
      warnings,
    }),
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
