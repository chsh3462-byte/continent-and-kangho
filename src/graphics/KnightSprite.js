import { pixelCanvas, box, poly, oval, line, diamond, sparkle } from './PixelGenerator.js';
import { knightVisualSpecs } from './knightVisualSpecs.js';
import {
  pixelKnightSprites,
  PIXEL_KNIGHT_GEOMETRY,
  PIXEL_KNIGHT_LAYERS,
  knightLayerOrder,
} from './pixelKnightSprites.js';

const outline = '#292e37';
const headSkin = '#d1a284';
const twoPi = 2 * Math.PI;
const extent = PIXEL_KNIGHT_GEOMETRY.width;
function wing(c, x, y, sign, scale, p) {
  const points = [
    [0, 1],
    [3, -4],
    [11, -8],
    [18, -17],
    [17, -6],
    [13, -1],
    [12, 5],
    [9, 3],
    [5, 8],
    [3, 5],
    [0, 9],
  ];
  const shape = points.map(([dx, dy]) => [x + sign * dx * scale, y + dy * scale]);
  poly(c, p.dark, shape);
  for (const [end, up] of [
    [16, -12],
    [12, -4],
    [8, 2],
  ]) {
    line(c, p.cloth, x, y + 3, x + end * sign * scale, y + up * scale, 2);
    line(c, p.trim, x + sign, y + 1, x + (end - 1) * sign * scale, y + up * scale);
  }
}
function cloak(c, a, w, bob, back) {
  const p = a.palette;
  const short = a.cloak === 'short',
    long = ['royal', 'surcoat', 'reaper', 'ghost', 'fortress'].includes(a.cloak);
  const end = short ? -9 : long ? -1 : -4,
    flare = a.cloak === 'scarf' ? 16 : 11;
  if (a.cloak === 'halo') {
    for (let i = 0; i < 16; i++) {
      const theta = (i * twoPi) / 16;
      diamond(c, p.trim, Math.cos(theta) * 13, -29 + Math.sin(theta) * 12, 1);
    }
    wing(c, -5, -24, -1, 0.64, p);
    wing(c, 5, -24, 1, 0.64, p);
  }
  if (a.cloak === 'wings' || a.cloak === 'bat') {
    const scale = a.cloak === 'wings' ? 0.83 : 0.68;
    wing(c, -5, -23, -1, scale, p);
    wing(c, 5, -23, 1, scale, p);
  }
  poly(c, p.dark, [
    [-w, -24],
    [w, -24],
    [w + 1, -15],
    [flare + bob, end - 1],
    [9, end - 2],
    [7, end + 1],
    [2, end - 2],
    [-3, end],
    [-7, end - 2],
    [-flare, end + 1],
    [-w, -15],
  ]);
  poly(c, p.cloth, [
    [-w + 1, -23],
    [w - 1, -23],
    [w, -15],
    [flare - 1 + bob, end - 2],
    [9, end - 3],
    [7, end],
    [2, end - 3],
    [-3, end - 1],
    [-6, end - 3],
    [-flare + 2, end - 1],
    [-w + 1, -15],
  ]);
  if (back || long) {
    line(c, p.trim, -w + 1, -19, -flare + 3, end - 2);
    line(c, p.dark, 3, -17, 6, end - 2);
  }
  if (a.cloak === 'collar' || a.cloak === 'reaper') {
    poly(c, p.cloth, [
      [-10, -31],
      [-2, -24],
      [9, -30],
      [7, -20],
      [-5, -20],
    ]);
    line(c, p.trim, -10, -31, -2, -24);
  }
}
function helm(c, a, x, y, back, side) {
  const p = a.palette,
    h = a.helmet;
  if (h === 'headless') {
    oval(c, outline, x, y + 6, 4, 2);
    box(c, p.glow, x - 2, y + 5, 2, 1);
    return;
  }
  c.save();
  c.translate(x, y);
  if (h === 'hood' || h === 'wraith') {
    poly(c, p.dark, [
      [-7, 2],
      [-6, -4],
      [-1, -8],
      [5, -6],
      [8, -1],
      [7, 8],
      [3, 10],
      [-6, 8],
    ]);
    poly(c, p.cloth, [
      [-6, 1],
      [-5, -3],
      [-1, -6],
      [4, -5],
      [6, -2],
      [2, -3],
      [-2, -2],
    ]);
    if (!back) {
      box(c, outline, -5, 0, 9, 5);
      box(c, p.glow, -4, 1, 2, 1);
      if (!side) box(c, p.glow, 1, 1, 2, 1);
      line(c, p.steel, -5, 4, 4, 3, 2);
    }
    c.restore();
    return;
  }
  poly(c, p.dark, [
    [-7, -1],
    [-5, -5],
    [-1, -7],
    [5, -6],
    [7, -2],
    [7, 5],
    [3, 8],
    [-4, 8],
    [-6, 4],
  ]);
  poly(c, p.steel, [
    [-6, -1],
    [-4, -4],
    [0, -6],
    [4, -5],
    [6, -2],
    [5, 4],
    [3, 7],
    [-3, 7],
    [-5, 3],
  ]);
  line(c, p.light, -5, -2, 0, -5, 2);
  box(c, p.trim, -5, -1, 10, 1);
  if (!back) {
    const open = ['open', 'crested', 'plume'].includes(h);
    poly(c, open ? headSkin : outline, [
      [-6, 0],
      [4, 0],
      [4, 4],
      [1, 6],
      [-3, 6],
      [-5, 4],
    ]);
    if (open) {
      box(c, outline, -5, 1, 2, 2);
      if (!side) box(c, outline, 0, 1, 2, 2);
      box(c, '#ffe1ab', -3, 3, 2, 1);
    } else {
      box(c, p.glow, -5, 1, side ? 4 : 3, 1);
      if (!side) box(c, p.glow, 0, 1, 3, 1);
      if (h === 'skull') {
        box(c, p.light, -4, 3, 6, 1);
        for (let i = -3; i < 3; i += 2) box(c, p.light, i, 4, 1, 2);
      } else {
        box(c, p.steel, -4, 4, 6, 1);
        box(c, p.trim, -1, 3, 1, 3);
      }
    }
  } else {
    box(c, p.steel, -5, 1, 9, 4);
    line(c, p.dark, 0, -5, 1, 5);
  }
  if (['wingcrown', 'bloodcrown', 'dragoncrown', 'battlement', 'mitre'].includes(h)) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 4,
        height = h === 'battlement' ? 4 : i === 0 ? 7 : 5;
      poly(c, p.trim, [
        [x - 2, -4],
        [x - 2, -5 - height],
        [x + 1, -5 - height],
        [x + 2, -4],
      ]);
      box(c, p.light, x - 1, -4 - height, 1, height - 1);
    }
    diamond(c, p.glow, 0, -4, 2);
  }
  if (['fang', 'barbed', 'horns', 'dragoncrown', 'bloodcrown', 'wingcrown'].includes(h)) {
    for (const sign of [-1, 1]) {
      poly(c, p.trim, [
        [sign * 4, -4],
        [sign * 8, -6],
        [sign * 10, -10],
        [sign * 9, -3],
        [sign * 5, -1],
      ]);
      line(c, p.light, sign * 7, -5, sign * 9, -8);
    }
  }
  if (['open', 'crested', 'plume'].includes(h)) {
    poly(c, p.cloth, [
      [-2, -6],
      [0, -10],
      [5, -11],
      [9, -9],
      [12, -10],
      [10, -6],
      [6, -6],
      [3, -8],
      [1, -6],
    ]);
    box(c, h === 'plume' ? '#ef8d65' : p.light, 1, -9, 5, 1);
  }
  if (h === 'great' || h === 'slit') {
    box(c, p.dark, -7, -1, 12, 2);
    box(c, p.trim, -5, -2, 10, 1);
  }
  c.restore();
}
function shield(c, a, x, y, raised) {
  const p = a.palette,
    kind = a.shield;
  if (kind === 'none') return;
  c.save();
  c.translate(x, y);
  const wide = ['fort', 'slab', 'tower'].includes(kind),
    rx = wide ? 6 : 5,
    ry = wide ? 10 : 7;
  if (kind === 'round' || kind === 'buckler') {
    oval(c, p.dark, 0, 0, rx + 1, ry);
    oval(c, p.trim, -1, -1, rx - 1, ry - 2);
    oval(c, p.cloth, -1, 0, rx - 2, ry - 3);
    oval(c, p.light, -1, 0, 2, 2);
  } else {
    poly(c, p.dark, [
      [-rx, -ry + 2],
      [0, -ry - 1],
      [rx, -ry + 1],
      [rx, ry - 3],
      [0, ry + 1],
      [-rx, ry - 3],
    ]);
    poly(c, p.trim, [
      [-rx + 1, -ry + 2],
      [0, -ry],
      [rx - 1, -ry + 2],
      [rx - 1, ry - 4],
      [0, ry],
      [-rx + 1, ry - 3],
    ]);
    poly(c, p.cloth, [
      [-rx + 2, -ry + 3],
      [0, -ry + 2],
      [rx - 2, -ry + 3],
      [rx - 2, ry - 4],
      [0, ry - 2],
      [-rx + 2, ry - 4],
    ]);
    if (['cross', 'tower'].includes(kind)) {
      box(c, p.light, -1, -ry + 3, 2, ry + 3);
      box(c, p.light, -3, -3, 6, 2);
    } else if (kind === 'fort') {
      for (let i = -5; i <= 5; i += 4) {
        box(c, p.steel, i, -ry - 3, 3, 4);
        box(c, p.light, i, -ry - 3, 2, 1);
      }
      box(c, p.steel, -4, -7, 8, 9);
      box(c, p.dark, -2, -3, 4, 5);
      diamond(c, p.trim, 0, 4, 2);
    } else diamond(c, p.light, -1, 0, 3);
    if (kind === 'spikes')
      for (let i = -1; i <= 1; i++)
        poly(c, p.light, [
          [3, i * 4 - 1],
          [7, i * 4 - 3],
          [4, i * 4 + 1],
        ]);
  }
  if (raised) box(c, p.glow, -rx + 1, -ry + 2, 3, 1);
  c.restore();
}
function armament(c, a, x, y, angle) {
  const p = a.palette,
    k = a.weapon;
  const pole = ['lance', 'dragonspear'].includes(k),
    hammer = ['hammer', 'maul'].includes(k);
  const length = pole
    ? 28
    : hammer
      ? 16
      : ['greatsword', 'judgeblade', 'runeblade', 'crystalblade'].includes(k)
        ? 24
        : 19;
  const vx = Math.cos(angle),
    vy = Math.sin(angle),
    point = (t, n = 0) => [x + vx * t - vy * n, y + vy * t + vx * n];
  const edge = (color, t1, n1, t2, n2, width = 1) =>
    line(c, color, ...point(t1, n1), ...point(t2, n2), width);
  edge(p.dark, -4, 0, length, 0, 2);
  edge(p.trim, -4, 0, 3, 0);
  if (hammer) {
    poly(c, p.dark, [
      point(length - 5, -5),
      point(length + 1, -6),
      point(length + 3, 5),
      point(length - 4, 6),
    ]);
    poly(c, p.steel, [
      point(length - 4, -4),
      point(length, -5),
      point(length + 2, 4),
      point(length - 3, 5),
    ]);
    edge(p.light, length - 4, -4, length, -5, 2);
    edge(p.trim, length - 3, -2, length - 2, 3);
  } else {
    const thick = pole
      ? 3
      : k === 'rapier'
        ? 1
        : ['cleaver', 'crystalblade', 'judgeblade', 'runeblade'].includes(k)
          ? 4
          : 2;
    const base = pole ? length - 10 : 3;
    poly(c, p.dark, [
      point(base, -thick),
      point(length - 4, -thick),
      point(length + 2, 0),
      point(length - 3, thick),
      point(base, thick),
    ]);
    poly(c, p.steel, [
      point(base, -thick + 1),
      point(length - 3, -thick + 1),
      point(length + 1, 0),
      point(base, thick - 1),
    ]);
    edge(
      [
        'darkblade',
        'bloodblade',
        'runeblade',
        'spiritblade',
        'crystalblade',
        'holyblade',
        'curseblade',
      ].includes(k)
        ? p.glow
        : p.light,
      base,
      0,
      length + 1,
      0,
    );
    if (!pole) {
      edge(p.trim, 2, -4, 2, 4, 2);
      edge(p.light, 2, -3, 2, 1);
    }
    if (k === 'runeblade') for (let i = 7; i < length - 2; i += 5) edge(p.glow, i, -2, i + 2, -1);
  }
}
function samplePose(motion, frame, phase) {
  const t = frame / 12,
    A = Math.sin((Math.min(1, t / 0.27) * Math.PI) / 2),
    hit = Math.min(1, Math.max(0, (t - 0.27) / 0.18)),
    recovery = Math.min(1, Math.max(0, (t - 0.56) / 0.44));
  const power = A * (1 - recovery),
    impact = hit * (1 - recovery);
  const pose = { dx: 0, dy: 0, angle: -2.05, crouch: 0, step: 0, hand: 0, shield: 0, stretch: 0 };
  switch (motion) {
    case 'walk':
    case 'run': {
      const step = Math.sin(t * twoPi);
      pose.step = Math.round(step * (motion === 'run' ? 3 : 2));
      pose.dy = -Math.abs(pose.step) % 2;
      pose.angle += step * 0.14;
      pose.shield = Math.round(step);
      break;
    }
    case 'idle':
      pose.dy = frame > 5 ? -1 : 0;
      pose.angle += Math.sin(t * twoPi) * 0.06;
      break;
    case 'overhead':
    case 'slam':
    case 'leap':
      pose.angle += 1.36 * power - 2.63 * impact;
      pose.dx = 2 * power - 6 * impact;
      pose.dy = motion === 'leap' ? -16 * Math.sin(Math.PI * Math.min(t / 0.55, 1)) : 0;
      pose.crouch = 3 * impact;
      break;
    case 'sweep':
    case 'combo':
    case 'low': {
      const swing =
        motion === 'combo'
          ? Math.sin(Math.min(1, t / 0.83) * Math.PI * 4)
          : 1.1 * power - 2.3 * impact;
      pose.angle += swing;
      pose.dx = 2 * power - 6 * impact;
      pose.crouch = (motion === 'low' ? 4 : 2) * power;
      break;
    }
    case 'dash':
    case 'thrust':
      pose.angle += -1.12 * power;
      pose.dx = 3 * power - 14 * impact;
      pose.crouch = 3 * power;
      pose.hand = -3 * impact;
      break;
    case 'kneel':
      pose.crouch = 5 * power;
      pose.angle = 1.5 * power - 2.05 * (1 - power);
      pose.hand = 2 * power;
      break;
    case 'plant':
      pose.angle = -2.05 + 3.57 * power;
      pose.crouch = 2 * power;
      pose.hand = 2 * power;
      break;
    case 'brace':
      pose.crouch = 4 * power;
      pose.shield = -5 * power;
      pose.angle -= 0.4 * power;
      break;
    case 'roar':
    case 'salute':
      pose.angle += 0.66 * power;
      pose.dy = -3 * power;
      pose.hand = -power * 2;
      pose.stretch = 3 * power;
      break;
    case 'point':
    case 'reach':
      pose.angle -= 1.08 * power;
      pose.hand = -4 * power;
      pose.stretch = power * 3;
      break;
    case 'spread':
      pose.angle -= 0.75 * power;
      pose.stretch = 5 * power;
      break;
    case 'float':
      pose.dy = -5 * Math.sin(t * Math.PI);
      break;
    case 'hurt':
      pose.dx = phase < 2 ? 5 * Math.sin(t * Math.PI) : 0;
      pose.crouch = 3 * Math.sin(t * Math.PI);
      break;
    case 'revive':
      pose.crouch = 5 * (1 - t);
      pose.dy = -5 * Math.sin(t * Math.PI);
      pose.angle += 0.6 * power;
      break;
  }
  return pose;
}
export class KnightSprite {
  constructor() {
    this.cache = new Map();
    this.layerCache = new Map();
  }
  portrait(rank = 'knight', phase = 1) {
    const spec = knightVisualSpecs[rank] || knightVisualSpecs.knight;
    const sprite = this.get(rank, spec, 0, 'idle', 0, '', phase);
    return pixelCanvas(48, 48, (c) => {
      box(c, '#172b34', 0, 0, 48, 48);
      oval(c, '#0d1e27', 24, 45, 13, 3);
      c.drawImage(sprite, 24 - sprite.width / 2, 46 - sprite.footY);
    });
  }
  get(rank, spec, dir, pose, frame, form, phase, visible = {}) {
    const mask = PIXEL_KNIGHT_LAYERS.map((name) => (visible[name] !== false ? '1' : '0')).join('');
    const key = [rank, dir, pose, frame, form, phase, mask].join('/');
    if (!this.cache.has(key)) {
      if (this.cache.size >= 384) this.cache.delete(this.cache.keys().next().value);
      const layers = this.getLayers(rank, spec, dir, pose, frame, form, phase);
      const silhouette = pixelCanvas(extent, PIXEL_KNIGHT_GEOMETRY.height, (c) => {
        for (const part of knightLayerOrder(dir))
          if (part !== 'aura' && visible[part] !== false) c.drawImage(layers[part], 0, 0);
      });
      this.cache.set(
        key,
        pixelCanvas(extent, PIXEL_KNIGHT_GEOMETRY.height, (c) => {
          // One native-pixel contour separates the silhouette from foliage and bright VFX.
          for (const [dx, dy] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ])
            c.drawImage(silhouette, dx, dy);
          c.globalCompositeOperation = 'source-in';
          c.fillStyle = pixelKnightSprites[rank]?.palette.outline || outline;
          c.fillRect(0, 0, extent, PIXEL_KNIGHT_GEOMETRY.height);
          c.globalCompositeOperation = 'source-over';
          c.drawImage(silhouette, 0, 0);
          if (visible.aura !== false) c.drawImage(layers.aura, 0, 0);
        }),
      );
    }
    const sprite = this.cache.get(key);
    sprite.footY = PIXEL_KNIGHT_GEOMETRY.footY;
    return sprite;
  }
  getLayers(rank, spec, dir, pose, frame, form, phase) {
    const key = [rank, dir, pose, frame, form, phase].join('/');
    if (!this.layerCache.has(key)) {
      const data = pixelKnightSprites[rank];
      const appearance = data
        ? {
            ...spec.appearance,
            helmet: data.parts.headgear.type,
            build: data.parts.armor.type,
            cloak: data.parts.cape.type,
            weapon: data.parts.weapon.type,
            shield: data.parts.shield.type,
            palette: {
              dark: data.palette.shadow,
              steel: data.palette.midtone,
              light: data.palette.highlight,
              cloth: data.palette.cloth,
              trim: data.palette.trim,
              glow: data.palette.glow,
            },
          }
        : spec.appearance;
      if (this.layerCache.size >= 64) this.layerCache.delete(this.layerCache.keys().next().value);
      this.layerCache.set(
        key,
        Object.fromEntries(
          PIXEL_KNIGHT_LAYERS.map((part) => [
            part,
            pixelCanvas(extent, PIXEL_KNIGHT_GEOMETRY.height, (c) =>
              this.paint(c, appearance, dir, pose, frame, form, phase, part, data),
            ),
          ]),
        ),
      );
    }
    return this.layerCache.get(key);
  }
  paint(c, a, dir, motion, frame, form, phase, part, pixelSpec) {
    const p = a.palette,
      back = dir >= 3 && dir <= 5,
      side = dir === 2 || dir === 6;
    const pose = samplePose(motion, frame, phase),
      heavy = a.build === 'heavy',
      broad = a.build === 'broad' || heavy;
    const width = heavy ? 10 : broad ? 8 : a.build === 'light' ? 5 : 6;
    c.translate(PIXEL_KNIGHT_GEOMETRY.footX, PIXEL_KNIGHT_GEOMETRY.footY);
    if (dir > 4) c.scale(-1, 1);
    c.translate(Math.round(heavy && motion === 'hurt' ? 0 : pose.dx), Math.round(pose.dy));
    const lean = side ? -3 : dir % 2 ? -2 : 0,
      bob = (frame % 3) - 1;
    const transformed = form === 'drake',
      ghost = a.helmet === 'wraith';
    if (part === 'cape' && transformed) {
      poly(c, p.dark, [
        [5, -14],
        [12, -9],
        [18, -10],
        [22, -15],
        [22, -9],
        [19, -5],
        [12, -4],
        [4, -7],
      ]);
      line(c, p.trim, 8, -9, 16, -7, 2);
      for (let i = 0; i < 3; i++) diamond(c, p.glow, 10 + i * 3, -10 - (i % 2), 1);
    }
    if (part === 'armor')
      for (const [bx, offset] of [
        [-4, pose.step],
        [3, -pose.step],
      ]) {
        const dy = ghost ? -2 : 0;
        box(c, p.dark, bx - 1 + offset, -10 + dy, 5, 10);
        box(c, p.steel, bx + offset, -9 + dy, 3, 6);
        box(c, p.dark, bx - 2 + offset, -3 + dy, 6, 3);
        box(c, p.light, bx - 2 + offset, -3 + dy, 3, 1);
      }
    c.translate(0, Math.round(pose.crouch));
    if (part === 'cape') {
      cloak(c, a, width, bob, back);
      const shades = pixelSpec?.palette;
      if (shades)
        for (const x of [-5, 0, 5]) {
          line(c, shades.clothShadow, x, -20, x + bob, -7);
          line(c, shades.clothLight, x - 1, -19, x - 1 + bob, -9);
        }
      if (back && pixelSpec?.tier >= 3) {
        diamond(c, p.trim, 0, -16, 3);
        diamond(c, p.light, 0, -17, 1);
        line(c, p.trim, 0, -13, 0, -7);
      }
    }
    if (part === 'armor') {
      if (!back) {
        poly(c, p.dark, [
          [-width, -23],
          [-4, -26],
          [5, -26],
          [width, -22],
          [width - 1, -11],
          [4, -7],
          [-4, -8],
          [-width, -11],
        ]);
        poly(c, p.steel, [
          [-width + 1, -22],
          [-4, -25],
          [4, -25],
          [width - 1, -22],
          [width - 2, -12],
          [3, -9],
          [-3, -9],
          [-width + 1, -12],
        ]);
        poly(c, p.light, [
          [-width + 1, -23],
          [-3, -24],
          [2, -23],
          [1, -20],
          [-3, -19],
          [-width + 2, -20],
        ]);
        for (let y = -17; y < -11; y += 3) {
          line(c, p.dark, -width + 2, y, 0, y + 2);
          line(c, p.trim, 1, y + 1, width - 2, y - 1);
        }
        if (a.helmet === 'skull')
          for (let j = 0; j < 3; j++) {
            line(c, p.light, -5, -22 + j * 3, 0, -20 + j * 3);
            line(c, p.light, 1, -20 + j * 3, 5, -22 + j * 3);
          }
        box(c, p.dark, -width + 1, -11, width * 2 - 2, 2);
        diamond(c, p.trim, -1, -10, 2);
        // Small linked plates, rivets and a tier crest remain readable at native scale.
        for (const sx of [-1, 1]) {
          box(c, p.light, sx * (width - 2), -22, 1, 1);
          box(c, p.trim, sx * (width - 2), -15, 1, 1);
          for (let row = 0; row < 3; row++) box(c, p.dark, sx * 3, -10 + row, 1, 1);
        }
        if (pixelSpec?.tier >= 3) diamond(c, p.trim, 0, -22, 2);
        if (pixelSpec?.tier === 4) {
          box(c, p.light, 0, -23, 1, 1);
          line(c, p.trim, -4, -18, 0, -16);
          line(c, p.trim, 0, -16, 4, -18);
        }
      }
      for (const sideDir of [-1, 1]) {
        const x = sideDir * (width + 1 + Math.round(pose.stretch));
        box(c, p.dark, x - 2, -19, 5, 7);
        box(c, p.steel, x - 2, -18, 4, 4);
        box(c, p.trim, x - 2, -14, 3, 2);
        const r = heavy ? 6 : broad ? 5 : 3;
        oval(c, p.dark, x, -22, r + 1, heavy ? 6 : 4);
        oval(c, p.steel, x - 1, -23, r, heavy ? 4 : 3);
        box(c, p.light, x - r, -24, r + 1, 1);
        box(c, p.trim, x - r + 1, -20, r + 1, 1);
        if (a.shield === 'scale' || transformed)
          for (let j = 0; j < 3; j++) diamond(c, p.trim, x - 3 + j * 2, -23 + (j % 2), 1);
        if (heavy) {
          box(c, p.dark, x - r, -22, r * 2, 1);
          box(c, p.light, x - r + 1, -21, r * 2 - 3, 1);
        }
      }
    }
    if (part === 'headgear') helm(c, a, lean, -30, back, side);
    if (part === 'headgear' && transformed) {
      for (const sign of [-1, 1])
        poly(c, p.glow, [
          [lean + sign * 3, -34],
          [lean + sign * 7, -38],
          [lean + sign * 8, -43],
          [lean + sign * 9, -36],
          [lean + sign * 5, -32],
        ]);
      if (!back)
        poly(c, p.steel, [
          [-7 + lean, -30],
          [-12 + lean, -27],
          [-9 + lean, -25],
          [-3 + lean, -26],
        ]);
    }
    const handX = -width - 1 + Math.round(pose.hand),
      handY = -16 - Math.round(pose.stretch);
    if (part === 'weapon') {
      armament(c, a, handX, handY, pose.angle + (back ? -0.13 : 0));
      box(c, p.dark, handX - 1, handY, 4, 3);
      box(c, p.light, handX - 1, handY, 3, 1);
    }
    const shieldX = motion === 'brace' ? Math.max(0, width - 4) : width + 2;
    if (part === 'shield')
      shield(
        c,
        a,
        shieldX + Math.round(pose.shield),
        -15 + Math.round(Math.sin((frame / 12) * twoPi)),
        motion === 'brace',
      );
    if (part === 'aura') {
      if (phase >= 2 && a.helmet === 'headless') sparkle(c, lean, -25 + (frame % 2), p.glow);
      if (form === 'blessed') {
        for (let i = 0; i < 9; i++) {
          const t = (i * Math.PI) / 8;
          box(c, i % 2 ? p.trim : p.glow, Math.cos(t) * 13, -35 - Math.sin(t) * 8, 1, 1);
        }
      }
    }
  }
}
