import { knightVisualSpecs } from './knightVisualSpecs.js';

// Native art pixels; helmets, plumes and weapons sit outside the anatomical height.
export const PIXEL_KNIGHT_GEOMETRY = Object.freeze({
  width: 128,
  height: 112,
  footX: 64,
  footY: 90,
  bodyHeight: 38,
  headHeight: 16,
  bodyToHead: 38 / 16,
  directions: 8,
  frames: 13,
});
export const PIXEL_KNIGHT_LAYERS = Object.freeze([
  'cape',
  'armor',
  'headgear',
  'weapon',
  'shield',
  'aura',
]);
export const DIRECTION_NAMES = Object.freeze([
  '남',
  '남서',
  '서',
  '북서',
  '북',
  '북동',
  '동',
  '남동',
]);
const tiers = {
  knight: 1,
  paladin: 2,
  warlord: 2,
  black: 2,
  templar: 3,
  inquisitor: 3,
  dragon: 3,
  juggernaut: 3,
  hell: 3,
  shadow: 3,
  crusader: 4,
  highInquisitor: 4,
  dragonLord: 4,
  bastion: 4,
  blood: 4,
  phantom: 4,
  death: 'hidden',
  dullahan: 'hidden',
};
const loop = (state, duration) => ({
  state,
  pose: state,
  duration,
  effects: [],
  hitStop: 0,
  loop: true,
});
const fallbackRevive = {
  state: 'revive',
  pose: 'revive',
  duration: 1350,
  effects: ['pillar', 'rune'],
  hitStop: 0,
};
function shade(hex, factor) {
  return (
    '#' +
    hex
      .slice(1)
      .match(/../g)
      .map((v) =>
        Math.min(255, Math.round(parseInt(v, 16) * factor))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

// The existing combat motion names remain authoritative, so skills and artwork stay aligned.
export const pixelKnightSprites = freeze(
  Object.fromEntries(
    Object.entries(knightVisualSpecs).map(([id, spec]) => {
      const a = spec.appearance,
        p = a.palette;
      const motions = Object.values(spec.motionSet);
      const attack = motions.find((m) => m.state === 'attack') || {
        state: 'attack',
        pose: 'sweep',
        duration: 620,
        effects: ['arc'],
        hitStop: 48,
      };
      const skill = motions.find((m) => !['attack', 'ultimate'].includes(m.state)) || attack;
      return [
        id,
        {
          id,
          name: spec.name,
          tier: tiers[id],
          description: a.description,
          geometry: PIXEL_KNIGHT_GEOMETRY,
          palette: {
            outline: shade(p.dark, 0.66),
            shadow: p.dark,
            midtone: p.steel,
            highlight: p.light,
            cloth: p.cloth,
            clothShadow: shade(p.cloth, 0.68),
            clothLight: shade(p.cloth, 1.3),
            trim: p.trim,
            glow: p.glow,
          },
          parts: {
            headgear: { type: a.helmet, anchor: [0, -30] },
            armor: { type: a.build, anchor: [0, -20], engraving: tiers[id] },
            cape: { type: a.cloak, anchor: [0, -24] },
            weapon: { type: a.weapon, anchor: [-8, -16] },
            shield: { type: a.shield, anchor: [8, -15] },
            aura: { type: id, color: p.glow },
          },
          motions: {
            idle: loop('idle', 1200),
            walk: loop('walk', 640),
            attack: { ...attack },
            skill: { ...skill, state: 'skill' },
            ultimate: { ...motions.find((m) => m.state === 'ultimate') },
            revive: { ...fallbackRevive },
          },
          skillMotions: structuredClone(spec.motionSet),
          forms: structuredClone(spec.phaseVisuals),
        },
      ];
    }),
  ),
);

export function knightLayerOrder(direction = 0) {
  const dir = ((Math.round(direction) % 8) + 8) % 8;
  if (dir >= 3 && dir <= 5) return ['weapon', 'shield', 'armor', 'cape', 'headgear', 'aura'];
  if (dir === 2 || dir === 6) return ['cape', 'shield', 'armor', 'headgear', 'weapon', 'aura'];
  return ['cape', 'armor', 'headgear', 'weapon', 'shield', 'aura'];
}

// Hold at the actual contact frame, then resume without changing combat simulation time.
export function samplePixelMotion(def, elapsed) {
  const duration = Math.max(1, def.duration);
  const hold = Math.min(duration * 0.2, Math.max(0, def.hitStop || 0));
  const activeDuration = duration - hold;
  const contact = activeDuration * 0.43;
  const hitStopped = hold > 0 && elapsed >= contact && elapsed < contact + hold;
  const running = elapsed < contact ? elapsed : hitStopped ? contact : elapsed - hold;
  const progress = Math.max(0, Math.min(1, running / activeDuration));
  return { progress, frame: Math.min(12, Math.floor(progress * 13)), hitStopped };
}

export function pixelScale(value, max = 8) {
  return Math.max(1, Math.min(max, Math.floor(Number(value) || 1)));
}
