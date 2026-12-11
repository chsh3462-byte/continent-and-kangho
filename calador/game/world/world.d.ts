export type RaceTag = 'BEAST' | 'UNDEAD' | 'DEMON' | 'DRAGON' | 'ELEMENTAL' | 'SPIRIT' | 'CONSTRUCT' | 'LICH' | 'HUMANOID' | 'VOID' | 'CELESTIAL';
export type School = 'FIRE' | 'ICE' | 'LIGHTNING' | 'EARTH' | 'WIND' | 'SPECIAL' | 'CURSE' | 'BUFF' | 'SPIRIT';
export type CombatElement = 'PHYSICAL' | 'FIRE' | 'ICE' | 'LIGHTNING' | 'EARTH' | 'WIND' | 'ARCANE' | 'DARK' | 'HOLY' | 'WATER';
export type SpiritId = 'fire' | 'water' | 'wind' | 'earth' | 'light' | 'dark';
export type MonsterRole = 'normal' | 'elite' | 'boss';
export type Tier = 1 | 2 | 3 | 4 | 5;
export type RegionId = 'r1' | 'r2' | 'r3' | 'r4' | 'r5' | 'r6' | 'r7' | 'r8';
export interface ItemDrop {
  id: string; name: string; chance: number; amount: number; kind: 'material'|'quest'|'contract'|'divineContract';
  spiritId?: SpiritId; spiritGrade?: 1|2|3|4;
}
export interface SpellScrollDrop {categories: School[]; tiers: Tier[]; chance: number}
export interface WorldMonster {
  id: string; monsterId: string; name: string; level: number; statLevel: number;
  role: MonsterRole; rank: MonsterRole; isBoss: boolean; isGuardian: boolean;
  raceTags: RaceTag[]; element: CombatElement; patternId: string;
  maxHp: number; atk: number; def: number; spd: number; exp: number; statExp: number;
  dropItems: ItemDrop[]; spellScrollDrops: SpellScrollDrop[]; triggerIds: string[];
}
export interface FormationSlot {monsterId: string; row: 0|1}
export interface EncounterPool {weight: number; members: FormationSlot[]}
export interface FieldBoss {
  name: string; members: WorldMonster[]; formation: FormationSlot[];
  mechanics: string[]; description: string; triggerIds: string[]; regionalFinal: boolean;
}
export interface WorldZone {
  id: string; regionId: RegionId; name: string; minLevel: number; maxLevel: number;
  recommendedStatLevel: [number,number]|null; requiredLevelLocked: boolean;
  isJobHub: boolean; hubJobId: string|null; hubJobIds: string[]; siteId: string; purpose: string; feature?: string;
  normalMonsters: WorldMonster[]; eliteMonsters: WorldMonster[];
  normalPools: EncounterPool[]; elitePools: EncounterPool[]; fieldBoss: FieldBoss;
  dropSpellTiers: Tier[]; raceTags: RaceTag[]; triggerIds: string[];
}
export interface WorldRegion {
  id: RegionId; name: string; minLevel: number; maxLevel: number; concept: string;
  requiredLevelLocked: boolean; zoneIds: string[];
}
export interface WorldDatabase {
  schemaVersion: 1; WorldRegionDB: WorldRegion[]; ZoneEncounterDB: WorldZone[];
}
declare global { interface Window {CaladorWorldData: WorldDatabase} }

