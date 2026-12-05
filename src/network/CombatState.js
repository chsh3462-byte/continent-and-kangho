// Runtime snapshots are authored by the elected map host. Disk saves stay compact.
const clone = (v) => JSON.parse(JSON.stringify(v));
const timers = [
  'shield',
  'noCooldown',
  'combat',
  'recovery',
  'cc',
  'elapsed',
  'pulse',
  'immortal',
  'guardTime',
  'giantStacks',
];
export function captureCombat(controller) {
  const runtime = Object.fromEntries(timers.map((key) => [key, controller[key]]));
  return clone({
    ...controller.snapshot(),
    runtime: {
      ...runtime,
      wallSpent: controller.wallSpent,
      guaranteedCrit: controller.guaranteedCrit,
      cooldowns: [...controller.cooldowns],
      buffs: [...controller.buffs],
      summons: controller.summons,
      head: controller.head,
      visual: controller.visual,
      pending: controller.pending.map((hit) => ({
        targetId: hit.target.id,
        at: hit.at,
        skill: hit.skill,
      })),
    },
  });
}
export function restoreCombat(controller, state, targets) {
  if (!state || state.rank !== controller.rank) return false;
  for (const key of [
    'level',
    'statLevel',
    'statPoints',
    'resource',
    'phase',
    'tempStatLevel',
    'spiritGrade',
  ]) {
    if (Number.isFinite(state[key])) controller[key] = state[key];
  }
  controller.dragonRoute = state.dragonRoute || controller.dragonRoute;
  controller.spiritType = state.spiritType || controller.spiritType;
  const runtime = state.runtime || {};
  for (const key of timers)
    controller[key] = Number.isFinite(runtime[key]) ? Math.max(0, runtime[key]) : 0;
  controller.wallSpent = !!runtime.wallSpent;
  controller.guaranteedCrit = !!runtime.guaranteedCrit;
  controller.cooldowns = new Map((runtime.cooldowns || []).slice(0, 32));
  controller.buffs = new Map(clone((runtime.buffs || []).slice(0, 32)));
  controller.summons = clone((runtime.summons || []).slice(0, 3));
  controller.head = runtime.head ? clone(runtime.head) : null;
  controller.visual = clone(runtime.visual || { seq: 0, state: 'idle', at: 0, skill: '' });
  controller.pending = (runtime.pending || [])
    .slice(0, 64)
    .map((hit) => ({
      target: targets.find((t) => t.id === hit.targetId),
      at: hit.at,
      skill: hit.skill,
    }))
    .filter((hit) => hit.target && Number.isFinite(hit.at));
  controller.refresh();
  controller.hp = Math.max(1, Math.min(controller.maxHp, Number(state.hp) || 1));
  controller.resource = Math.max(0, Math.min(controller.resourceMax, controller.resource));
  controller.syncVitals();
  return true;
}

export const NETWORK_VERSION = 3;
export function validCommand(cmd) {
  if (!cmd || typeof cmd !== 'object') return false;
  if (cmd.type === 'skill')
    return (
      Number.isInteger(cmd.slot) &&
      cmd.slot >= 0 &&
      cmd.slot < 10 &&
      (cmd.targetId === undefined ||
        (typeof cmd.targetId === 'string' && cmd.targetId.length <= 80))
    );
  if (cmd.type === 'promote' || cmd.type === 'contract')
    return typeof cmd.choice === 'string' && cmd.choice.length > 0 && cmd.choice.length <= 40;
  if (cmd.type === 'loot') return typeof cmd.targetId === 'string' && cmd.targetId.length <= 80;
  return cmd.type === 'attack' && Number.isInteger(cmd.slot) && [0, 1, 2, 5].includes(cmd.slot);
}
