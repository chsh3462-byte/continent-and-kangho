import { knightVisualSpecs } from './knightVisualSpecs.js';
import { KnightSprite } from './KnightSprite.js';
import { pixelKnightSprites, samplePixelMotion } from './pixelKnightSprites.js';
import { box, poly, oval, line, diamond, sparkle } from './PixelGenerator.js';

export { knightVisualSpecs, AnimState } from './knightVisualSpecs.js';
export { pixelKnightSprites } from './pixelKnightSprites.js';
const tau = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const config = (state, pose, duration, effects = []) => ({
  state,
  pose,
  duration,
  effects,
  anticipation: 0.27,
  active: 0.54,
  hitStop: 0,
});
const basic = {
  idle: config('idle', 'idle', 1200),
  walk: config('walk', 'walk', 640),
  run: config('run', 'run', 420, ['dust']),
  attack: { ...config('attack', 'sweep', 620, ['arc']), hitStop: 42 },
  skill: { ...config('skill', 'overhead', 840, ['arc', 'sparks']), hitStop: 48 },
  hurt: config('hurt', 'hurt', 330, ['sparks']),
  guard: config('guard', 'brace', 900, ['guardRing']),
  pray: config('pray', 'kneel', 1250, ['rune', 'ascend']),
  channel: config('channel', 'point', 1000, ['rune']),
  stealth: config('stealth', 'float', 900, ['smoke']),
  summon: config('summon', 'plant', 1100, ['summonCircle']),
  revive: config('revive', 'revive', 1350, ['pillar', 'rune', 'flame']),
  phaseShift: config('phaseShift', 'revive', 1350, ['ripple', 'skySeal', 'flame']),
  ultimate: { ...config('ultimate', 'salute', 1500, ['rune', 'pillar', 'ascend']), hitStop: 50 },
};
const aliases = { move: 'walk', hit: 'hurt', damage: 'hurt', phase: 'phaseShift', cast: 'channel' };
const skillLookup = new Map(
  Object.values(knightVisualSpecs).flatMap((spec) => Object.entries(spec.motionSet)),
);
function ring(c, x, y, rx, ry, color, rotation = 0, start = 0, end = tau) {
  // Rasterized arcs avoid anti-aliased fringes around the character's pixel VFX.
  const steps = Math.max(8, Math.ceil(Math.abs(end - start) * Math.max(rx, ry)));
  const cos = Math.cos(rotation),
    sin = Math.sin(rotation);
  for (let i = 0; i <= steps; i++) {
    const a = start + ((end - start) * i) / steps;
    const px = Math.cos(a) * rx,
      py = Math.sin(a) * ry;
    box(c, color, x + px * cos - py * sin, y + px * sin + py * cos, 1, 1);
  }
}
function rune(c, x, y, r, col, theta) {
  ring(c, x, y, r, r * 0.37, col);
  for (let i = 0; i < 8; i++) {
    const a = theta + (i * tau) / 8;
    const px = x + Math.cos(a) * r,
      py = y + Math.sin(a) * r * 0.37;
    line(
      c,
      col,
      px,
      py,
      x + Math.cos(a + 0.075) * (r - 3),
      y + Math.sin(a + 0.075) * (r - 3) * 0.37,
    );
    if (i % 2 === 0) diamond(c, col, px, py, 1);
  }
}
function dots(c, x, y, r, speed, t, color, mode = 'burst', count = 14) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963 + Math.sin(i * 7) * 0.24;
    const progress = (t * speed + i * 0.618033) % 1;
    const distance = mode === 'in' ? r * (1 - progress) : r * progress;
    const px = x + Math.cos(a) * (mode === 'up' ? r : distance);
    const py =
      mode === 'up'
        ? y - progress * 40 + (i % 3) * 2
        : y + Math.sin(a) * distance * 0.58 - progress * 3;
    if (i % 4 === 0) sparkle(c, px, py, color);
    else box(c, color, px, py, 2, 1 + (i % 2));
  }
}
function dragonOutline(c, x, y, s, col, trim) {
  const silhouette = [
    [-37, -2],
    [-28, -7],
    [-19, -5],
    [-12, -12],
    [-19, -21],
    [-24, -28],
    [-12, -24],
    [-1, -15],
    [3, -17],
    [2, -31],
    [10, -25],
    [14, -14],
    [19, -17],
    [22, -24],
    [23, -18],
    [28, -22],
    [27, -16],
    [36, -12],
    [31, -8],
    [23, -9],
    [18, -3],
    [9, 1],
    [3, 0],
    [-7, 5],
    [-17, 7],
    [-27, 6],
    [-18, 3],
    [-9, 1],
    [-4, -3],
    [-14, -2],
    [-25, -3],
  ];
  poly(
    c,
    col,
    silhouette.map(([a, b]) => [x + a * s, y + b * s]),
  );
  line(c, trim, x - 17 * s, y - 22 * s, x - 2 * s, y - 12 * s);
  line(c, trim, x + 5 * s, y - 26 * s, x + 12 * s, y - 13 * s);
  box(c, trim, x + 26 * s, y - 14 * s, 2, 2);
}
function drawEffect(c, kind, f) {
  const { x, y, tx, ty, time: t, u, readable, accent, warm, sprite, aim, a, ultimate } = f;
  const progress = clamp((u - 0.19) / 0.74),
    radius = 9 + progress * (ultimate ? 45 : 29);
  const theta = t * 0.001,
    spin = theta * 2,
    fade = clamp(Math.min(u * 7 + 0.2, (1 - u) * 4));
  c.save();
  c.globalAlpha *= fade;
  switch (kind) {
    case 'arc':
    case 'multiArc': {
      const count = kind === 'arc' ? 1 : 3;
      for (let i = 0; i < count; i++) {
        const trail = clamp((u - 0.17 - i * 0.115) / 0.38);
        if (trail <= 0 || trail >= 1) continue;
        const dir = aim + (i % 2 ? -0.3 : 0.3),
          angle = dir - 1.2 + trail * 2;
        ring(
          c,
          x,
          y - 17,
          20 + i * 3,
          14 + i * 3,
          accent,
          dir,
          angle - dir - 0.9,
          angle - dir + 0.45,
        );
        ring(
          c,
          x,
          y - 17,
          23 + i * 3,
          15 + i * 3,
          readable,
          dir,
          angle - dir - 0.5,
          angle - dir + 0.4,
        );
        sparkle(
          c,
          x + Math.cos(angle) * (22 + i * 3),
          y - 17 + Math.sin(angle) * (15 + i * 3),
          readable,
        );
      }
      break;
    }
    case 'guardRing':
      ring(c, x + a * 8, y - 16, 9 + progress * 6, 15, accent);
      ring(c, x + a * 8, y - 16, 7 + progress * 6, 13, readable, 0, -1.1, 0.5);
      break;
    case 'rune':
    case 'summonCircle':
    case 'skySeal': {
      const sky = kind === 'skySeal',
        cx = kind === 'summonCircle' ? tx : x,
        cy = sky ? y - 48 : kind === 'summonCircle' ? ty : y;
      const r = (sky ? 26 : kind === 'summonCircle' ? 21 : 28) * (0.45 + 0.55 * clamp(u * 3));
      rune(c, cx, cy, r, accent, spin);
      rune(c, cx, cy, r * 0.72, readable, -spin);
      for (let i = 0; i < 3; i++) {
        const q = spin + (i * tau) / 3,
          q2 = q + tau / 3;
        line(
          c,
          accent,
          cx + r * 0.78 * Math.cos(q),
          cy + r * 0.29 * Math.sin(q),
          cx + r * 0.78 * Math.cos(q2),
          cy + r * 0.29 * Math.sin(q2),
        );
      }
      break;
    }
    case 'ascend':
      dots(c, x, y, 13, 1.2, theta, readable, 'up');
      break;
    case 'cross':
      line(c, readable, tx - 7, ty - 16, tx + 7, ty - 16, 2);
      line(c, warm, tx, ty - 26, tx, ty - 8, 2);
      break;
    case 'dome': {
      const r = 13 + clamp(u * 3) * 16;
      c.globalAlpha *= 0.22;
      c.fillStyle = accent;
      c.beginPath();
      c.ellipse(x, y - 1, r, r * 0.96, 0, Math.PI, tau);
      c.fill();
      c.globalAlpha *= 3.2;
      ring(c, x, y - 1, r, r * 0.96, accent, 0, Math.PI, tau);
      ring(c, x, y - 1, r, r * 0.31, readable);
      break;
    }
    case 'ripple':
    case 'roar': {
      const cy = kind === 'roar' ? y - 21 : y;
      for (let i = 0; i < 3; i++) {
        const r = ((progress * 42 + i * 12) % 44) + 3;
        ring(c, x, cy, r, r * (kind === 'roar' ? 0.59 : 0.32), i === 0 ? readable : accent);
      }
      break;
    }
    case 'pillar': {
      const w = 6 + Math.sin(Math.PI * u) * 10;
      c.globalAlpha *= 0.26;
      poly(c, accent, [
        [x - w, y],
        [x - w * 0.5, y - 63],
        [x + w * 0.7, y - 63],
        [x + w, y],
      ]);
      c.globalAlpha *= 2.7;
      line(c, readable, x - w, y - 2, x - w * 0.5, y - 57);
      line(c, warm, x + w, y - 3, x + w * 0.7, y - 62);
      break;
    }
    case 'lightning': {
      const dx = Math.round(Math.sin(Math.floor(u * 12) * 4) * 7);
      const path = [
        [tx + 9, ty - 63],
        [tx - 3 + dx, ty - 40],
        [tx + 5, ty - 40],
        [tx - 4, ty - 22],
        [tx, ty - 23],
        [tx, ty - 4],
      ];
      for (let i = 1; i < path.length; i++) {
        line(c, accent, ...path[i - 1], ...path[i], 3);
        line(c, readable, ...path[i - 1], ...path[i]);
      }
      break;
    }
    case 'brand': {
      const cy = ty - 31;
      ring(c, tx, cy, 8, 8, accent);
      diamond(c, warm, tx, cy, 4);
      line(c, readable, tx, cy - 10, tx, cy + 7);
      line(c, readable, tx - 4, cy - 3, tx + 4, cy - 3);
      break;
    }
    case 'judgment': {
      const yy = ty - 30 + 28 * progress;
      poly(c, accent, [
        [tx - 3, yy - 39],
        [tx + 3, yy - 39],
        [tx + 2, yy - 5],
        [tx, yy],
        [tx - 3, yy - 7],
      ]);
      line(c, readable, tx, yy - 35, tx, yy - 4);
      box(c, warm, tx - 7, yy - 34, 14, 3);
      break;
    }
    case 'detonate':
      for (let i = 0; i < 3; i++) {
        const px = tx + (i - 1) * 17,
          py = ty + (i % 2) * 4;
        ring(
          c,
          px,
          py - 5,
          2 + ((progress * 28 + i * 9) % 20),
          3 + ((progress * 11 + i * 4) % 9),
          accent,
        );
        dots(c, px, py, 18, 1.7, theta + i * 0.17, readable);
      }
      break;
    case 'chains':
    case 'tendrils':
    case 'drain': {
      const len = Math.hypot(tx - x, ty - y),
        n = Math.min(35, Math.max(9, Math.round(len / 5)));
      for (let i = 0; i < n; i++) {
        const v = kind === 'drain' ? (i / n + (1 - ((theta * 1.7) % 1)) / n) % 1 : i / n;
        const px = x + (tx - x) * v,
          py =
            y -
            19 +
            (ty - y + 8) * v +
            Math.sin(v * Math.PI * 3 + spin * 3) *
              (kind === 'tendrils' ? 6 : 2) *
              Math.sin(v * Math.PI);
        if (kind === 'chains')
          ring(c, px, py, 3, 1.6, i % 2 ? accent : readable, i % 2 ? 0.6 : -0.6);
        else if (kind === 'tendrils') {
          box(c, accent, px, py, 3, 2);
          box(c, accent, px, py + Math.cos(v * 9) * 5, 2, 2);
        } else if ((i + Math.floor(theta * 13)) % 4 < 2)
          diamond(c, i % 3 ? accent : readable, px, py, 1 + (i % 2));
      }
      break;
    }
    case 'speed':
      for (let i = 0; i < 6; i++) {
        const d = (i * 7 + progress * 41) % 39;
        line(
          c,
          i % 2 ? accent : readable,
          x - a * d,
          y - 4 - i * 4,
          x - a * (d + 6 + (i % 3)),
          y - 3 - i * 4,
        );
      }
      break;
    case 'dust':
      dots(c, x - a * 6, y - 1, readable === accent ? 16 : 21, 1.7, theta, '#c3b596', 'burst', 10);
      break;
    case 'sparks':
      dots(c, x, y - 15, 16, 2.4, theta, readable);
      break;
    case 'lance': {
      const end = 12 + progress * 41,
        dx = Math.cos(aim),
        dy = Math.sin(aim) * 0.7;
      line(c, accent, x + dx * 9, y - 15 + dy * 9, x + dx * end, y - 15 + dy * end, 3);
      line(c, readable, x + dx * 14, y - 15 + dy * 14, x + dx * (end + 2), y - 15 + dy * (end + 2));
      break;
    }
    case 'flame':
    case 'bloodMist':
    case 'smoke': {
      for (let i = 0; i < 10; i++) {
        const v = (theta * (kind === 'flame' ? 1.8 : 0.8) + i * 0.231) % 1;
        const px = x + Math.sin(i * 21 + v * 0.8) * (kind === 'bloodMist' ? 22 : 12),
          py = y - 2 - v * (kind === 'flame' ? 33 : 24);
        if (kind === 'flame')
          poly(c, i % 3 ? '#ed9067' : warm, [
            [px - 2, py + 4],
            [px - 1, py - 3],
            [px + 1, py - 6],
            [px + 1, py],
            [px + 3, py - 1],
            [px + 2, py + 4],
          ]);
        else {
          c.globalAlpha *= 0.55;
          oval(c, kind === 'smoke' ? '#6a617f' : accent, px, py, 2 + v * 4, 2 + v * 3);
          c.globalAlpha /= 0.55;
        }
      }
      break;
    }
    case 'scales':
      for (let i = 0; i < 8; i++)
        diamond(
          c,
          i % 2 ? readable : accent,
          x - 7 + (i % 3) * 6,
          y - 25 + Math.floor(i / 3) * 5,
          2,
        );
      break;
    case 'blessing': {
      for (let i = 0; i < 17; i++) {
        const q = (i / 17) * 1.8 * tau + spin;
        diamond(
          c,
          i % 3 ? '#e7c67e' : '#83cfce',
          x + Math.cos(q) * 14,
          y - 3 - i * 2 + Math.sin(q) * 3,
          1 + (i === 16),
        );
      }
      break;
    }
    case 'dragon':
      c.globalAlpha *= 0.67;
      dragonOutline(c, x, y - 34, 1.06, accent, readable);
      break;
    case 'storm':
      for (let i = 0; i < 3; i++) {
        const r = 22 + i * 8;
        ring(c, x, y - 16 + i * 3, r, r * 0.38, accent, -0.25, spin + i, spin + i + 2.1);
      }
      break;
    case 'fracture':
      for (let i = 0; i < 8; i++) {
        const q = i * 2.4,
          dx = Math.cos(q),
          dy = Math.sin(q) * 0.45;
        line(c, '#524b42', x + dx * 5, y + dy * 5, x + dx * radius * 0.6, y + dy * radius * 0.6, 2);
        line(
          c,
          '#63584a',
          x + dx * radius * 0.6,
          y + dy * radius * 0.6,
          x + dx * radius - 3,
          y + dy * radius + 2,
        );
      }
      break;
    case 'walls':
      for (let i = -2; i <= 2; i++) {
        const px = x + i * 11,
          py = y - 3 - Math.abs(i) * 3,
          h = 6 + clamp(u * 4) * 11;
        c.globalAlpha *= 0.53;
        box(c, accent, px - 5, py - h, 10, h);
        c.globalAlpha /= 0.53;
        for (let j = 0; j < 3; j++) box(c, readable, px - 5 + j * 4, py - h - 3, 2, 4);
        line(c, accent, px - 5, py, px + 4, py);
      }
      break;
    case 'banner':
      line(c, warm, x - 14, y - 2, x - 14, y - 45, 2);
      poly(c, accent, [
        [x - 12, y - 43],
        [x + 5, y - 41],
        [x + 6, y - 27],
        [x - 3, y - 30],
        [x - 12, y - 29],
      ]);
      diamond(c, readable, x - 6, y - 36, 3);
      break;
    case 'bloodflower':
      for (let i = 0; i < 8; i++) {
        const q = (i * tau) / 8 + spin * 0.2;
        poly(c, accent, [
          [x, y - 5],
          [x + Math.cos(q - 0.3) * radius * 0.6, y - 5 + Math.sin(q - 0.3) * radius * 0.38],
          [x + Math.cos(q) * radius, y - 5 + Math.sin(q) * radius * 0.65],
          [x + Math.cos(q + 0.3) * radius * 0.56, y - 5 + Math.sin(q + 0.3) * radius * 0.38],
        ]);
      }
      break;
    case 'ghosts':
    case 'legion': {
      c.globalAlpha *= 0.38;
      for (let i = 0; i < (kind === 'legion' ? 5 : 3); i++) {
        const q = i * 2.4,
          px =
            kind === 'legion'
              ? x + Math.cos(q) * (18 + progress * 11)
              : x - a * (i + 1) * 9 * (1 - progress * 0.5),
          py = kind === 'legion' ? y + Math.sin(q) * 9 : y + Math.sin(i) * 2;
        c.drawImage(sprite, Math.round(px - sprite.width / 2), Math.round(py - sprite.footY));
      }
      break;
    }
    case 'souls':
      dots(c, x, y - 18, 29, 1.3, theta, accent, 'in', 17);
      break;
    case 'ice':
      for (let i = 0; i < 6; i++) {
        const px = tx + (i - 3) * 5,
          py = ty + (i % 3) * 2,
          h = 7 + Math.sin(i * 4 + u) * 5 + progress * 6;
        poly(c, '#8bc4d9', [
          [px - 2, py],
          [px - 1, py - h],
          [px + 3, py - 2],
        ]);
        line(c, '#d4f6ff', px - 1, py - h, px, py - 2);
      }
      break;
  }
  c.restore();
}

function activeBuff(data, ...keys) {
  return keys.some((key) => data.buffs?.has?.(key));
}
function findMotion(spec, event) {
  const state = aliases[event.state] || event.state;
  if (state === 'hurt' || state === 'revive' || state === 'phaseShift') return basic[state];
  if (!event.skill && state === 'skill')
    return {
      ...(Object.values(spec.motionSet).find((m) => !['attack', 'ultimate'].includes(m.state)) ||
        basic.skill),
      state: 'skill',
    };
  return (
    spec.motionSet[event.skill] || skillLookup.get(event.skill) || basic[state] || basic.attack
  );
}
export class CharacterAnimator {
  constructor() {
    this.sprites = new KnightSprite();
    this.previous = null;
    this.transition = null;
    this.lastHead = null;
  }
  sample(body, data, now = Date.now()) {
    const rank = data.rank || 'knight',
      phase = data.phase || 1,
      spec = knightVisualSpecs[rank] || knightVisualSpecs.knight;
    const previous = this.previous;
    if (previous) {
      let state = null;
      if (previous.rank !== rank) state = 'phaseShift';
      else if (previous.phase !== phase) state = phase > previous.phase ? 'revive' : 'phaseShift';
      else if (body.hp < previous.hp) state = 'hurt';
      if (state) this.transition = { state, at: now };
    }
    this.previous = { rank, phase, hp: body.hp };
    const explicit = data.visual,
      generated = this.transition;
    let event = explicit;
    if (generated && (!explicit || generated.at > explicit.at)) {
      const casting = explicit && findMotion(spec, explicit);
      const protectedCast =
        casting &&
        ['ultimate', 'revive', 'phaseShift'].includes(casting.state) &&
        now - explicit.at < casting.duration;
      if (generated.state !== 'hurt' || !protectedCast) event = generated;
    }
    let def = event ? findMotion(spec, event) : null;
    // A new phase accelerates the body while preserving controller skill/cooldown clocks.
    const activeScale =
      phase >= 2 && rank === 'dullahan' && def?.state === 'attack'
        ? phase === 3
          ? 0.48
          : 0.68
        : 1;
    let elapsed = event ? (now - event.at) / activeScale : Infinity;
    if (!def || elapsed < 0 || elapsed >= def.duration) {
      const state = aliases[body.state] || body.state || 'idle';
      def = basic[state] || basic.idle;
      elapsed = (now % (def.duration * activeScale)) / activeScale;
      event = null;
    }
    const motionSample = samplePixelMotion(def, elapsed);
    const u = motionSample.progress,
      palette = spec.appearance.palette;
    const dragon = rank === 'dragon' || rank === 'dragonLord';
    let route = '';
    if (dragon) {
      if (activeBuff(data, 'dragonForm', 'trueDragonForm')) route = '용인화';
      else if (activeBuff(data, 'dragonBlessing', 'trueDragonBlessing')) route = '용의 축복';
      else if (event?.skill?.includes('용인화')) route = '용인화';
      else if (event?.skill?.includes('용의 축복')) route = '용의 축복';
      else if (def.state === 'phaseShift' || def.state === 'ultimate')
        route = data.dragonRoute || '';
    }
    const form = spec.phaseVisuals[route]?.form || '';
    const dir = Number.isFinite(body.dir) ? ((body.dir % 8) + 8) % 8 : 0;
    const sprite = this.sprites.get(
      rank,
      spec,
      dir,
      def.pose,
      Math.min(12, Math.floor(u * 13)),
      form,
      phase,
      data.visibleLayers,
    );
    const x = Math.round(body.x),
      y = Math.round(body.y);
    const angle = ((dir + 2) * Math.PI) / 4,
      dx = Math.cos(angle),
      dy = Math.sin(angle);
    const tx = Math.round(event?.target?.x ?? x + dx * 34),
      ty = Math.round(event?.target?.y ?? y + dy * 23);
    return {
      rank,
      phase,
      dir,
      visibleLayers: data.visibleLayers || {},
      pixelSpec: pixelKnightSprites[rank] || pixelKnightSprites.knight,
      hitStopped: motionSample.hitStopped,
      spec,
      def,
      sprite,
      u,
      x,
      y,
      tx,
      ty,
      form,
      time: event ? event.at + u * (def.duration - (def.hitStop || 0)) * activeScale : now,
      aim: Math.atan2(ty - y, tx - x),
      a: tx === x ? (dir > 4 ? 1 : -1) : Math.sign(tx - x),
      accent: palette.glow,
      readable: '#fff2d0',
      warm: palette.trim,
      ultimate: def.state === 'ultimate',
      event,
    };
  }
  camera(frame, reduced = false) {
    if (!frame || reduced) return { dx: 0, dy: 0, shade: 0 };
    const { def, u, time, rank, event } = frame,
      impact = u > 0.39 && u < 0.58;
    const heavy = ['juggernaut', 'bastion'].includes(rank);
    const punch =
      impact &&
      (frame.ultimate || def.pose === 'slam' || def.pose === 'leap' || def.state === 'revive');
    const tread = heavy && ['walk', 'run'].includes(def.state) && u > 0.47 && u < 0.56;
    return {
      dx: punch ? Math.round(Math.sin(time * 0.075) * 2) : 0,
      dy: punch ? Math.round(Math.cos(time * 0.064) * 1.5) : tread ? 1 : 0,
      shade:
        event?.skill === '최후의 대심판'
          ? Math.sin(Math.PI * u) * 0.43
          : frame.ultimate
            ? Math.sin(Math.PI * u) * 0.12
            : 0,
    };
  }
  draw(c, body, data, now = Date.now(), frame = null) {
    const f = frame || this.sample(body, data, now);
    const { x, y, u, rank, phase, sprite, accent, def } = f,
      sec = now / 1000;
    c.save();
    c.imageSmoothingEnabled = false;
    const effectsVisible = f.visibleLayers.aura !== false;
    const backEffects = new Set([
      'rune',
      'summonCircle',
      'ripple',
      'blessing',
      'skySeal',
      'dragon',
      'legion',
      'ghosts',
      'fracture',
      'banner',
      'walls',
      'pillar',
      'bloodflower',
    ]);
    if (effectsVisible) {
      for (const fx of def.effects) if (backEffects.has(fx)) drawEffect(c, fx, f);
      if (f.form === 'blessed') drawEffect(c, 'blessing', { ...f, u: 0.6 });
      if (f.form === 'drake') drawEffect(c, 'flame', { ...f, u: 0.55 });
      if (rank === 'death' && data.tempStatLevel > 0) {
        const stacks = Math.min(80, data.tempStatLevel),
          speed = (0.68 + Math.sqrt(stacks) * 0.56) * (activeBuff(data, 'soulHarvest') ? 0.55 : 1);
        const n = Math.min(12, Math.ceil(2 + stacks / 3));
        for (let i = 0; i < n; i++) {
          const a = sec * speed + (i * tau) / n,
            v = (sec * speed * 0.16 + i / n) % 1;
          const px = x + Math.cos(a) * (5 + v * 16),
            py = y - 16 + Math.sin(a) * 6 - v * 10;
          diamond(c, '#435a83', px, py, 2);
          box(c, accent, px, py - 1, 2, 2);
        }
      }
      const lost = clamp(1 - (body.hp ?? 1) / Math.max(1, body.maxHp ?? body.hp ?? 1));
      if (rank === 'blood' && (lost > 0.15 || activeBuff(data, 'crimsonLord', 'bloodAwakening'))) {
        c.save();
        c.globalAlpha = 0.25 + 0.7 * lost;
        drawEffect(c, 'bloodMist', { ...f, u: 0.5 });
        c.restore();
      }
      if (rank === 'dullahan' && phase > 1) {
        drawEffect(c, 'flame', { ...f, u: 0.5 });
        if (phase === 3) {
          const cooldownFree = data.noCooldown === undefined || data.noCooldown > 0;
          if (cooldownFree) drawEffect(c, 'storm', { ...f, u: 0.5 });
          if (data.head) {
            c.save();
            c.globalAlpha = 0.5;
            const head = data.head;
            for (let i = 1; i < 13; i++) {
              const v = i / 13;
              box(
                c,
                accent,
                x + (head.x - x) * v,
                y - 19 + (head.y - y) * v + Math.sin(sec * 5 + v * 8) * 2,
                2,
                1,
              );
            }
            c.restore();
          }
        }
      }
      if ((rank === 'shadow' || rank === 'phantom') && ['walk', 'run'].includes(def.state)) {
        c.save();
        c.globalAlpha = 0.23;
        const dir = ((body.dir + 2) * Math.PI) / 4;
        c.drawImage(
          sprite,
          Math.round(x - Math.cos(dir) * 5 - sprite.width / 2),
          Math.round(y - Math.sin(dir) * 3 - sprite.footY),
        );
        c.restore();
      }
      // Earlier, quantized poses form a short weapon/body trail. No history buffer can leak
      // from one selected class to another, and the trail freezes with the contact frame.
      if (['attack', 'skill', 'ultimate'].includes(def.state) && u > 0.28 && u < 0.7) {
        for (let i = 3; i >= 1; i--) {
          const echo = this.sprites.get(
            rank,
            f.spec,
            f.dir,
            def.pose,
            Math.max(0, Math.floor(u * 13) - i),
            f.form,
            phase,
            f.visibleLayers,
          );
          c.save();
          c.globalAlpha = (4 - i) * 0.075;
          c.drawImage(
            echo,
            Math.round(x - echo.width / 2 - Math.cos(f.aim) * i * 2),
            Math.round(y - echo.footY - Math.sin(f.aim) * i),
          );
          c.restore();
        }
      }
    }
    c.save();
    if (rank === 'phantom')
      c.globalAlpha = activeBuff(data, 'ghostForm') ? 0.38 + 0.1 * Math.sin(sec * 8) : 0.85;
    if (def.state === 'stealth') c.globalAlpha *= 0.33 + Math.abs(u - 0.45);
    const flash = def.state === 'hurt' && u < 0.5 && Math.floor(u * 16) % 2 === 0;
    if (flash) c.filter = 'brightness(1.9)';
    c.drawImage(sprite, x - sprite.width / 2, y - sprite.footY);
    c.restore();
    const lostHp = clamp(1 - (body.hp ?? 1) / Math.max(1, body.maxHp ?? body.hp ?? 1));
    if (effectsVisible) {
      if (rank === 'blood' && lostHp > 0.35) box(c, accent, x - 4, y - 30, 2, 1);
      if (rank === 'dullahan')
        dots(c, x, y - 22, 3, 1, sec, phase > 1 ? '#ff9d86' : accent, 'up', 3);
      for (const fx of def.effects) if (!backEffects.has(fx)) drawEffect(c, fx, f);
      if (f.form === 'drake' && def.state === 'attack')
        drawEffect(c, 'sparks', { ...f, x: f.tx, y: f.ty, readable: '#ffac61' });
    }
    c.restore();
    return f;
  }
  drawHead(c, h, now = Date.now()) {
    const x = Math.round(h.x),
      y = Math.round(h.y),
      bob = Math.round(Math.sin(now / 230) * 2);
    if (!this.lastHead || h.maxHp !== this.lastHead.maxHp)
      this.lastHead = { hp: h.hp, maxHp: h.maxHp, flash: 0 };
    if (h.hp < this.lastHead.hp) this.lastHead.flash = now + 260;
    this.lastHead.hp = h.hp;
    c.save();
    oval(c, '#44384a77', x, y - 1, 7, 2);
    rune(c, x, y, 10, '#af7b95', now / 640);
    const hy = y - 17 + bob;
    oval(c, '#4e3d54', x, hy, 7, 7);
    oval(c, '#8e778b', x - 1, hy - 1, 5, 5);
    poly(c, '#4b4254', [
      [x - 5, hy - 1],
      [x + 5, hy - 1],
      [x + 4, hy + 5],
      [x, hy + 7],
      [x - 4, hy + 4],
    ]);
    for (const sign of [-1, 1]) {
      line(c, '#c0a0a0', x + sign * 4, hy - 3, x + sign * 8, hy - 9, 2);
      box(c, this.lastHead.flash > now ? '#fff2cb' : '#ff9ba8', x + (sign < 0 ? -4 : 1), hy, 3, 1);
    }
    if (this.lastHead.flash > now) ring(c, x, hy, 10, 10, '#ffb7a1');
    box(c, '#3d3441', x - 12, hy - 15, 24, 3);
    box(c, '#e28c99', x - 11, hy - 14, 22 * clamp(h.hp / Math.max(1, h.maxHp)), 1);
    c.restore();
  }
  drawSummon(c, s, now = Date.now()) {
    const x = Math.round(s.x),
      y = Math.round(s.y),
      step = Math.round(Math.sin(now / 145 + x * 0.15));
    c.save();
    oval(c, '#303b3955', x, y - 1, 7, 2);
    if (s.color) {
      const bob = Math.round(Math.sin(now / 220) * 2);
      oval(c, '#182b3c', x, y - 12 + bob, 7, 8);
      oval(c, s.color, x, y - 14 + bob, 5, 6);
      box(c, '#ffffff', x - 2, y - 17 + bob, 2, 2);
      box(c, '#eefaff', x + 1, y - 14 + bob, 1, 1);
      line(c, s.color, x - 7, y - 10 + bob, x - 10, y - 15 + bob);
      line(c, s.color, x + 7, y - 10 + bob, x + 10, y - 15 + bob);
      c.restore();
      return;
    }
    for (const [side, dy] of [
      [-1, step],
      [1, -step],
    ]) {
      line(c, '#c3c6ac', x + side * 2, y - 9, x + side * 3, y - 3 + dy, 2);
      box(c, '#919a8a', x + side * 3 - 1, y - 2 + dy, 3, 1);
      line(c, '#b9c0ac', x + side * 4, y - 17, x + side * 6, y - 11, 2);
    }
    box(c, '#b6c1ac', x - 1, y - 18, 2, 11);
    for (let j = 0; j < 3; j++) line(c, '#d5d8c1', x - 3, y - 17 + j * 3, x + 3, y - 17 + j * 3);
    oval(c, '#5a6264', x, y - 22, 5, 5);
    oval(c, '#d1d5bd', x - 1, y - 23, 4, 4);
    box(c, '#3f5057', x - 4, y - 23, 2, 2);
    box(c, '#3f5057', x, y - 23, 2, 2);
    box(c, '#91cbd6', x - 3, y - 22, 1, 1);
    box(c, '#a3b0a1', x - 2, y - 20, 4, 2);
    line(c, '#b7c7c3', x - 6, y - 11, x - 10, y - 22, 2);
    line(c, '#7b8171', x - 8, y - 13, x - 4, y - 15);
    c.restore();
  }
}
