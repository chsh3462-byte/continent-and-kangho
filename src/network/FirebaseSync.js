import { firebaseConfig } from './firebase-config.js?v=online-1';
import { validCommand, NETWORK_VERSION } from './CombatState.js';

const sdkBase = 'https://www.gstatic.com/firebasejs/11.10.0/';
const safeKey = (value) => typeof value === 'string' && /^[\p{L}\p{N}_-]{1,80}$/u.test(value);
const uid = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
const position = ({ x, y, dir, state }) => ({
  x: Math.round(Number(x) || 0),
  y: Math.round(Number(y) || 0),
  dir: Number(dir) || 0,
  state: String(state || 'idle').slice(0, 16),
});
const samePosition = (a, b) =>
  a && a.x === b.x && a.y === b.y && a.dir === b.dir && a.state === b.state;
const sleepLimit = (promise, ms) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Firebase connection timeout')), ms);
    }),
  ]).finally(() => clearTimeout(timer));
};

// Keyed entities let RTDB transmit only changed monsters and drops.
function encodeWorld(world) {
  const packed = JSON.parse(JSON.stringify({ ...world, version: NETWORK_VERSION }));
  for (const group of ['monsters', 'drops']) {
    packed[group] = Object.fromEntries(
      (packed[group] || []).map((v, index) => [
        safeKey(String(v.id)) ? String(v.id) : String(index),
        v,
      ]),
    );
  }
  return packed;
}

function worldPatch(previous, next) {
  const patch = {};
  function compare(path, before, after) {
    if (JSON.stringify(before) !== JSON.stringify(after)) patch[path] = after ?? null;
  }
  for (const key of new Set([...Object.keys(previous), ...Object.keys(next)])) {
    if (key === 'monsters' || key === 'drops' || key === 'characters') {
      const old = previous[key] || {},
        current = next[key] || {};
      for (const id of new Set([...Object.keys(old), ...Object.keys(current)])) {
        compare(key + '/' + id, old[id], current[id]);
      }
    } else compare(key, previous[key], next[key]);
  }
  return patch;
}

export class FirebaseSync {
  constructor(handlers = {}, config = firebaseConfig, options = {}) {
    this.events = handlers;
    this.config = config;
    this.options = options;
    this.localId = uid();
    this.id = this.localId;
    this.online = false;
    this.isHost = true;
    this.roster = new Map();
    this.generation = 0;
  }

  status(reason) {
    this.events.onStatus?.({
      online: this.online,
      host: this.isHost,
      id: this.id,
      count: this.online ? Math.max(1, this.roster.size) : 1,
      reason,
    });
  }

  async join(mapId, profile) {
    if (!safeKey(mapId)) throw new TypeError('잘못된 맵 ID입니다.');
    const generation = ++this.generation;
    await this.closeSession();
    if (generation !== this.generation) return;
    this.mapId = mapId;
    this.profile = {
      name: String(profile.name || '여행자').slice(0, 24),
      job: String(profile.job || 'knight'),
      east: Boolean(profile.east),
      ...position(profile),
    };
    this.partyCode = safeKey(profile.partyId) ? profile.partyId : '';
    if (!this.config?.databaseURL || !this.config?.apiKey || !this.config?.projectId) {
      this.status('offline');
      return;
    }
    this.isHost = false;
    this.status('connecting');
    const session = { stops: [], connected: false, epoch: 0, seenChat: new Set() };
    this.session = session;
    try {
      await sleepLimit(this.connect(session), 15000);
    } catch (error) {
      if (this.session !== session) return;
      console.warn('Firebase 접속 실패', error?.code || error?.message);
      await this.closeSession();
      if (generation === this.generation) this.status('unavailable');
    }
  }

  async connect(s) {
    const [appSDK, authSDK, dbSDK] = await Promise.all(
      ['app', 'auth', 'database'].map((name) =>
        this.options.loadSDK
          ? this.options.loadSDK(name)
          : import(sdkBase + 'firebase-' + name + '.js'),
      ),
    );
    if (this.session !== s) return;
    s.app = appSDK.initializeApp(this.config, 'kangho-' + uid());
    s.disposeApp = () => appSDK.deleteApp(s.app);
    const auth = authSDK.initializeAuth(s.app, { persistence: authSDK.inMemoryPersistence });
    if (this.options.emulators)
      authSDK.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    const { user } = await authSDK.signInAnonymously(auth);
    if (this.session !== s) return;
    this.id = user.uid;
    s.sdk = dbSDK;
    s.db = dbSDK.getDatabase(s.app);
    if (this.options.emulators) dbSDK.connectDatabaseEmulator(s.db, '127.0.0.1', 9000);
    s.map = 'maps/' + this.mapId;
    s.path = (path) => dbSDK.ref(s.db, path);
    s.member = s.path(s.map + '/players/' + this.id);
    await new Promise((resolve, reject) => {
      s.stopConnection = dbSDK.onValue(
        s.path('.info/connected'),
        (snap) => {
          if (s !== this.session) return;
          const epoch = ++s.epoch;
          if (!snap.val()) {
            if (s.connected) {
              s.connected = false;
              this.clearMap(s);
              this.isHost = true;
              this.status('disconnected');
            }
            return;
          }
          s.connected = true;
          this.isHost = false;
          if (s.ready) this.status('connecting');
          this.attachMap(s, epoch).then(resolve, (error) => {
            if (!this.live(s, epoch)) return;
            reject(error);
            if (s.ready) {
              const generation = this.generation;
              this.closeSession().then(() => {
                if (generation === this.generation) this.status('unavailable');
              });
            }
          });
        },
        reject,
      );
    });
    s.ready = true;
  }

  live(s, epoch) {
    return this.session === s && s.connected && s.epoch === epoch;
  }

  async attachMap(s, epoch) {
    const d = s.sdk,
      live = () => this.live(s, epoch);
    const member = {
      ...this.profile,
      partyId: this.partyCode || this.id,
      joinedAt: d.serverTimestamp(),
      protocol: NETWORK_VERSION,
      sessionId: uid(),
      character: JSON.stringify(this.events.getCharacter?.() || {}),
    };
    const onDrop = d.onDisconnect(s.member);
    await onDrop.remove();
    if (!live()) return;
    // A reconnect has a new immutable session seed, even if stale presence survived.
    await d.remove(s.member);
    if (!live()) return;
    await d.set(s.member, member);
    if (!live()) return;
    const players = s.path(s.map + '/players'),
      host = s.path(s.map + '/hostId');
    const world = s.path(s.map + '/world');
    const [members, owner, initialWorld] = await Promise.all([
      d.get(players),
      d.get(host),
      d.get(world),
    ]);
    if (!live()) return;
    members.forEach((p) => this.readPlayer(p.key, p.val()));
    this.applyWorld(initialWorld.val());
    s.owner = owner.val();
    s.lastMove = position(member);
    s.moveTime = 0;
    s.worldTime = 0;
    s.baseline = initialWorld.val() || {};
    s.worldBusy = false;
    this.online = true;
    this.status('connected');
    const elect = () => this.elect(s, epoch);
    const listen = (subscribe, ref, fn) =>
      s.stops.push(
        subscribe(ref, (snap) => {
          if (live()) fn(snap);
        }),
      );
    listen(d.onChildAdded, players, (snap) => {
      const changed = !this.roster.has(snap.key);
      this.readPlayer(snap.key, snap.val());
      if (changed) {
        this.status('connected');
        elect();
      }
    });
    listen(d.onChildChanged, players, (snap) => this.readPlayer(snap.key, snap.val()));
    listen(d.onChildRemoved, players, (snap) => {
      this.readPlayer(snap.key, null);
      this.status('connected');
      elect();
    });
    listen(d.onValue, host, (snap) => {
      s.owner = snap.val();
      elect();
    });
    listen(d.onValue, world, (snap) => {
      if (!this.isHost) {
        s.baseline = snap.val() || {};
        this.applyWorld(snap.val());
      }
    });
    for (const channel of ['all', 'local', 'party']) {
      const query = d.query(this.chatRef(channel), d.limitToLast(30));
      listen(d.onChildAdded, query, (snap) => {
        if (s.seenChat.has(snap.key)) return;
        s.seenChat.add(snap.key);
        if (s.seenChat.size > 500) s.seenChat.delete(s.seenChat.values().next().value);
        const msg = snap.val();
        this.events.onChat?.({ ...msg, id: snap.key, channel });
      });
    }
    listen(d.onChildAdded, s.path(s.map + '/rewards/' + this.id), (snap) => {
      if (!s.seenRewards) s.seenRewards = new Set();
      if (!s.seenRewards.has(snap.key)) {
        s.seenRewards.add(snap.key);
        this.events.onReward?.(snap.val());
      }
      this.write(d.remove(snap.ref));
    });
    await elect();
    // A synchronous child event may already have started election.
    if (s.election) await s.election;
  }

  readPlayer(id, value) {
    if (value) this.roster.set(id, value);
    else this.roster.delete(id);
    if (id !== this.id) this.events.onPlayer?.(id, value);
  }

  applyWorld(raw) {
    if (raw && raw.version === NETWORK_VERSION)
      this.events.onWorld?.({
        ...raw,
        monsters: Object.values(raw.monsters || {}),
        drops: Object.values(raw.drops || {}),
      });
  }

  async elect(s, epoch) {
    if (!this.live(s, epoch) || !this.online) return;
    const first = [...this.roster.keys()].sort(
      (a, b) => this.roster.get(a).joinedAt - this.roster.get(b).joinedAt || (a < b ? -1 : 1),
    )[0];
    if (this.isHost && (s.owner !== this.id || first !== this.id)) {
      s.stopCommands?.();
      s.stopCommands = null;
      this.isHost = false;
      this.status('connected');
    }
    if (first !== this.id || this.isHost || s.election) return s.election;
    s.election = (async () => {
      const d = s.sdk;
      if (s.owner !== this.id) {
        const result = await d.runTransaction(s.path(s.map + '/hostId'), () => this.id, {
          applyLocally: false,
        });
        if (!result.committed) return;
        s.owner = result.snapshot.val();
      }
      const snapshot = await d.get(s.path(s.map + '/world'));
      if (!this.live(s, epoch) || s.owner !== this.id) return;
      this.applyWorld(snapshot.val());
      s.baseline = snapshot.val() || {};
      this.isHost = true;
      this.status('connected');
      s.stopCommands = d.onChildAdded(s.path(s.map + '/commands'), async (snap) => {
        if (!this.live(s, epoch) || !this.isHost) return;
        const cmd = snap.val();
        try {
          // A committed claim consumes an input once, including across host changes.
          const claim = await d.runTransaction(
            snap.ref,
            (current) => (current ? null : undefined),
            {
              applyLocally: false,
            },
          );
          if (
            claim.committed &&
            this.live(s, epoch) &&
            this.isHost &&
            this.roster.has(cmd.actorId)
          ) {
            this.events.onCommand?.({ ...cmd, id: snap.key });
          }
        } catch (error) {
          if (this.isHost) console.warn('전투 입력 수신 실패', error.code);
        }
      });
    })()
      .catch((error) => {
        // Presence updates can briefly race a prior holder's departure.
        if (this.live(s, epoch)) {
          console.warn('맵 호스트 선출 재시도', error.code || error.message);
          clearTimeout(s.electTimer);
          s.electTimer = setTimeout(() => this.elect(s, epoch), 900);
        }
      })
      .finally(() => {
        if (s.epoch === epoch) s.election = null;
      });
    return s.election;
  }

  move(player) {
    if (!this.profile) return;
    const next = position(player);
    Object.assign(this.profile, next);
    const s = this.session;
    if (!this.online || s.moveTimer || samePosition(next, s.lastMove)) return;
    const send = () => {
      s.moveTimer = null;
      if (this.session !== s || !this.online) return;
      const current = position(this.profile);
      if (samePosition(current, s.lastMove)) return;
      s.lastMove = current;
      s.moveTime = performance.now();
      this.write(s.sdk.update(s.member, current));
    };
    const wait = s.moveTime + 150 - performance.now();
    if (wait > 0) s.moveTimer = setTimeout(send, wait);
    else send();
  }

  publishWorld(world) {
    const s = this.session;
    if (!this.online || !this.isHost || s.worldBusy || performance.now() - s.worldTime < 240)
      return;
    s.worldTime = performance.now();
    const next = encodeWorld(world),
      patch = worldPatch(s.baseline, next);
    if (!Object.keys(patch).length) return;
    const epoch = s.epoch;
    s.worldBusy = true;
    s.sdk
      .update(s.path(s.map + '/world'), patch)
      .then(() => {
        if (this.live(s, epoch)) s.baseline = next;
      })
      .catch((error) => console.warn('맵 저장 실패', error.code))
      .finally(() => {
        if (this.live(s, epoch)) s.worldBusy = false;
      });
  }

  chatRef(channel) {
    const s = this.session;
    if (channel === 'all') return s.path('chat/global');
    if (channel === 'party')
      return s.path(s.map + '/parties/' + (this.partyCode || this.id) + '/chat');
    return s.path(s.map + '/chat');
  }

  sendChat(channel, text) {
    text = String(text || '')
      .trim()
      .slice(0, 180);
    if (!this.profile || !text || !['all', 'local', 'party'].includes(channel)) return false;
    const msg = { actorId: this.id, mapId: this.mapId, name: this.profile.name, text, channel };
    if (this.online) {
      const s = this.session;
      this.write(s.sdk.push(this.chatRef(channel), { ...msg, at: s.sdk.serverTimestamp() }));
    } else this.events.onChat?.({ ...msg, id: uid(), at: Date.now() });
    return true;
  }

  command(input) {
    if (!this.profile || !validCommand(input)) return;
    const cmd = { ...input, actorId: this.id };
    if (this.isHost) this.events.onCommand?.({ ...cmd, id: uid() });
    else if (this.online) {
      const s = this.session;
      this.write(s.sdk.push(s.path(s.map + '/commands'), { ...cmd, at: s.sdk.serverTimestamp() }));
    }
  }

  reward(actorId, reward) {
    if (!this.isHost) return;
    if (actorId === this.id) this.events.onReward?.(reward);
    else if (this.online && this.roster.has(actorId)) {
      const s = this.session;
      this.write(s.sdk.push(s.path(s.map + '/rewards/' + actorId), reward));
    }
  }

  write(promise) {
    Promise.resolve(promise).catch((error) =>
      console.warn('Firebase 전송 실패', error.code || error.message),
    );
  }

  clearMap(s) {
    for (const stop of s.stops.splice(0)) stop();
    s.stopCommands?.();
    s.stopCommands = null;
    clearTimeout(s.moveTimer);
    s.moveTimer = null;
    clearTimeout(s.electTimer);
    s.election = null;
    this.online = false;
    for (const id of [...this.roster.keys()]) this.readPlayer(id, null);
  }

  async closeSession() {
    const s = this.session;
    this.session = null;
    if (s) {
      s.stopConnection?.();
      this.clearMap(s);
    }
    this.id = this.localId;
    this.isHost = true;
    if (s) {
      if (s.connected && s.member) {
        try {
          await sleepLimit(s.sdk.remove(s.member), 1000);
        } catch {
          /* onDisconnect removes a lost session. */
        }
      }
      if (s.db) s.sdk.goOffline(s.db);
      if (s.app) await s.disposeApp();
    }
  }

  async leave() {
    const generation = ++this.generation;
    await this.closeSession();
    if (generation === this.generation) this.profile = null;
  }
}
