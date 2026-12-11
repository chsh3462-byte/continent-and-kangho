'use strict';
// Run after editing world.json. The bundle uses a classic script so file:// builds need no fetch.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = __dirname;
const data = JSON.parse(fs.readFileSync(path.join(root, 'world.json'), 'utf8'));
function validate({WorldRegionDB: regions, ZoneEncounterDB: zones}) {
  assert.equal(regions.length, 8); assert.equal(zones.length, 36);
  assert.equal(new Set(zones.map(z => z.id)).size, zones.length);
  const allIds = new Set();
  for (const region of regions) {
    const children = zones.filter(z => z.regionId === region.id);
    assert.ok(children.length >= 4 && children.length <= 5, region.id);
    assert.deepEqual(children.map(z => z.id), region.zoneIds);
  }
  for (const zone of zones) {
    const roster = [...zone.normalMonsters, ...zone.eliteMonsters, ...zone.fieldBoss.members];
    const localIds = new Set(roster.map(m => m.id));
    assert.ok(zone.normalMonsters.length && zone.eliteMonsters.length && zone.fieldBoss.members.length);
    assert.ok(zone.minLevel >= 1 && zone.minLevel <= zone.maxLevel && zone.maxLevel <= 150);
    assert.equal(zone.requiredLevelLocked, zone.regionId === 'r8');
    if (zone.requiredLevelLocked) assert.ok(zone.minLevel === 150 && zone.recommendedStatLevel.length === 2);
    for (const m of roster) {
      assert.ok(!allIds.has(m.id),m.id); allIds.add(m.id);
      assert.equal(m.id, m.monsterId);
      assert.ok(m.level >= 1 && m.level <= 150 && m.statLevel >= 0 && m.statLevel <= 200,m.id);
      assert.ok(m.maxHp > 0 && m.atk > 0 && m.def > 0 && m.spd > 0 && m.exp > 0 && m.statExp > 0,m.id);
      assert.ok(m.raceTags.length && m.element && m.patternId,m.id);
      if (zone.id === '2-5') assert.ok(m.raceTags.includes('DEMON'),m.id);
      for (const item of m.dropItems) assert.ok(item.id && item.amount > 0 && item.chance > 0 && item.chance <= 1);
      for (const scroll of m.spellScrollDrops) assert.ok(scroll.categories.length && scroll.tiers.every(tier=>zone.dropSpellTiers.includes(tier)) && scroll.chance>0 && scroll.chance<=1);
    }
    for (const form of [...zone.normalPools, ...zone.elitePools, {members:zone.fieldBoss.formation}]) {
      assert.ok(form.members.length >= (zone.regionId === 'r3' ? 4 : 1) && form.members.length <= 5, zone.id);
      for (const slot of form.members) assert.ok(localIds.has(slot.monsterId) && [0,1].includes(slot.row), zone.id);
      if(form.members.length>1) assert.ok(form.members.some(m=>m.row===0) && form.members.some(m=>m.row===1));
    }
  }
}
validate(data);
const out = '// Generated from world.json by generate.cjs.\n' +
  '(function (global) {\n  "use strict";\n  global.CaladorWorldData = ' + JSON.stringify(data) + ';\n})(globalThis);\n';
const dest = path.join(root,'world-data.js');
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(dest,'utf8'),out,'world-data.js must be regenerated');
else fs.writeFileSync(dest, out, 'utf8');
console.log(data.WorldRegionDB.length+' regions, '+data.ZoneEncounterDB.length+' zones validated.');

