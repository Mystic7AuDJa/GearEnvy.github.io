import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseItem, parseList, parseSheet, canEquip, sumGear, derive,
  baseFromSheet, sheetCheck, compare, bestInBag,
} from '../js/engine.js';

const fixture = (f) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8');
const P = parseItem;

const woodK = P('2H: Wooden Katana | ATK 9 | M.ATK 9');
const woodH = P('Helm: Wooden Helm | DEF 1 | MDEF 1');
const woodC = P('Chest: Wooden Armor | DEF 1 | MDEF 1');
const woodL = P('Legs: Wooden Greaves | DEF 1 | MDEF 1');
const kStr = P('Fortifying Iron Katana of Strength | T3 common | ATK 19 | M.ATK 19 | STR +5 | STA +8');
const kChamp = P('Fortifying Iron Katana of the Champion | T3 common | ATK 19 | M.ATK 19 | STR +1 | STA +9 | INT +1 | WIS +1 | DEX +1 | AGI +1');
const cap = P("Insightful Mage's Cap of Precision | T5 common | DEF 31 | MDEF 46 | INT +14 | DEX +13");
const armor = P('Stalwart Bronze Armor of Agility | T2 common | DEF 25 | MDEF 14 | AGI +3');
const legsF = P('Willful Silver Leggings of Fortitude | T3 common | DEF 31 | MDEF 46 | STA +5 | WIS +8');
const legsI = P('Sturdy Silver Leggings of Insight | T3 common | DEF 31 | MDEF 46 | INT +2');
const base = { STR: 47, STA: 68, INT: 12, WIS: 22, DEX: 34, AGI: 54 };

const SHEETS = [
  [[woodK, woodH, woodC, woodL], 'STR 47 | STA 68 | INT 12 | WIS 22 | DEX 34 | AGI 54 | HP 438 | ATK 56 | M.ATK 21 | DEF 170 | MDEF 55'],
  [[kChamp, woodH, woodC, woodL], 'STR 48 | STA 77 | INT 13 | WIS 23 | DEX 35 | AGI 55 | HP 492 | ATK 67 | M.ATK 32 | DEF 189 | MDEF 58'],
  [[kChamp, cap, woodC, woodL], 'STR 48 | STA 77 | INT 27 | WIS 23 | DEX 48 | AGI 55 | HP 492 | ATK 67 | M.ATK 46 | DEF 219 | MDEF 112'],
  [[kChamp, cap, armor, woodL], 'STR 48 | STA 77 | INT 27 | WIS 23 | DEX 48 | AGI 58 | HP 492 | ATK 67 | M.ATK 46 | DEF 243 | MDEF 125'],
  [[kChamp, cap, armor, legsF], 'STR 48 | STA 82 | INT 27 | WIS 31 | DEX 48 | AGI 58 | HP 522 | ATK 67 | M.ATK 46 | DEF 283 | MDEF 186'],
];

SHEETS.forEach(([gear, line], i) => test(`stat model reproduces samurai sheet ${i}`, () => {
  const sheet = parseSheet(line);
  const t = sumGear(base, gear), d = derive(t);
  for (const k of ['STR', 'STA', 'INT', 'WIS', 'DEX', 'AGI']) assert.equal(t[k], sheet[k], k);
  for (const k of ['HP', 'ATK', 'MATK', 'DEF', 'MDEF']) assert.equal(d[k], sheet[k], k);
}));

test('base stats recovered from a sheet with gear worn', () => {
  const [gear, line] = SHEETS[4];
  const b = baseFromSheet(parseSheet(line), gear);
  assert.deepEqual(b, base);
  assert.deepEqual(sheetCheck(parseSheet(line), b, gear), []);
});

test('sheet check flags a missing worn item', () => {
  const [gear, line] = SHEETS[4];
  const short = gear.filter((g) => g !== legsF);
  const b = baseFromSheet(parseSheet(line), short);
  assert.ok(sheetCheck(parseSheet(line), b, short).some((x) => x.stat === 'DEF'));
});

test('gear menu line: tier, rarity, base, bonus, slot from type', () => {
  assert.equal(kChamp.tier, 3);
  assert.equal(kChamp.rarity, 'common');
  assert.equal(kChamp.slot, 'Main Hand');
  assert.equal(kChamp.twoHanded, true);
  assert.deepEqual(kChamp.base, { wATK: 19, wMATK: 19 });
  assert.deepEqual(kChamp.bonus, { STR: 1, STA: 9, INT: 1, WIS: 1, DEX: 1, AGI: 1 });
  assert.equal(cap.slot, 'Helm');
  assert.equal(cap.material, "mage's");
});

test('/inv paste: colour codes, badge, dye bag, duplicates', () => {
  const { items, skipped } = parseList(fixture('inv-01.txt'));
  assert.equal(items.length, 5);
  assert.deepEqual(skipped, []);
  const sh = items.find((i) => i.slot === 'Offhand');
  assert.deepEqual(sh.bonus, { DEX: 4, 'M.DMG': 4 });
  assert.deepEqual(sh.base, { gDEF: 10, gMDEF: 7 });
});

test('real ESC codes and legacy tier', () => {
  const r = P('Weapon: \x1b[37mAdroit Mythril Rod of Insight\x1b[0m \x1b[32m[II]\x1b[0m \x1b[32m(+8 INT, +11 DEX)\x1b[0m');
  assert.equal(r.tier, 2);
  assert.equal(r.name, 'Adroit Mythril Rod of Insight');
  assert.deepEqual(r.bonus, { INT: 8, DEX: 11 });
});

test('hand-typed line without pipes', () => {
  const r = P("Helm: Insightful Mage's Cap DEF 31 MDEF 46 INT +14 DEX +13");
  assert.equal(r.name, "Insightful Mage's Cap");
  assert.deepEqual(r.base, { gDEF: 31, gMDEF: 46 });
  assert.deepEqual(r.bonus, { INT: 14, DEX: 13 });
});

test('nothing worn and unknown prefixes are skipped', () => {
  assert.equal(P('Necklace: nothing worn'), null);
  assert.equal(P('Badge: Beta Tester Badge of Honor'), null);
  assert.equal(P('Dye bag: empty'), null);
});

test('eligibility', () => {
  const sh = P('Shield: Sorcerous Bronze Shield of Precision (+4 DEX, +4 M.DMG) DEF 10 MDEF 7');
  assert.ok(canEquip(cap, 'samurai').ok);
  assert.ok(!canEquip(P('Weapon: Fortifying Iron Dagger (+8 STA) ATK 19'), 'samurai').ok);
  assert.ok(canEquip(sh, 'blackMage').ok);
  assert.ok(!canEquip(sh, 'bard').ok);
  assert.ok(!canEquip(sh, 'knight', [kStr]).ok, 'shield blocked by a two-hander');
});

const ctx = (gear) => ({ base, gear, classKey: 'samurai' });

test('session verdicts', () => {
  assert.equal(compare(ctx([kChamp, cap, armor, legsF]), legsI).verdict.key, 'down');
  assert.equal(compare(ctx([kChamp, woodH, woodC, woodL]), kStr).verdict.key, 'side');
  assert.equal(compare(ctx([kChamp, cap, woodC, woodL]), armor).verdict.key, 'up');
  assert.equal(compare(ctx([kChamp, cap, armor, legsF]), legsF).verdict.key, 'side');
  assert.equal(compare(ctx([kChamp, cap, armor]), legsI).verdict.plain, 'Upgrade (empty slot)');
});

test('best in bag picks the gear Austin ended up wearing', () => {
  const r = bestInBag(ctx([woodK, woodH, woodC, woodL]), [kChamp, cap, armor, legsF, legsI]);
  const names = r.gear.map((g) => g.name).sort();
  assert.ok(names.includes(cap.name) && names.includes(armor.name) && names.includes(legsF.name));
});

test('avoidance: aliases; AVOID goes to the class avoid type on top of built-in rates, normal attacks only', async () => {
  const { value, derive: dv, hitChance, avoidType } = await import('../js/engine.js');
  for (const l of ['Legs: Elusive Mage\'s Leggings of Slaying (+3 CRIT, +9 DODGE)', 'Helm: Elusive Bronze Helm | DEF 1 | AVOID +9', 'Helm: Elusive Bronze Helm (+9 AVOIDANCE)']) {
    assert.equal(P(l).bonus.AVOID, 9, l);
  }
  assert.equal(avoidType('samurai'), 'parry');
  assert.equal(avoidType('knight'), 'block');
  assert.equal(avoidType('dragoon'), 'dodge');
  // Samurai: 25% parry + 10% dodge built in
  assert.ok(Math.abs(hitChance('samurai') - 0.75 * 0.9) < 1e-12);
  assert.ok(Math.abs(hitChance('samurai', 3) - 0.72 * 0.9) < 1e-12);
  const t = sumGear(base, [kChamp, cap, armor, legsF]);
  const d0 = dv(t);
  const gain = value({ ...d0, AVOID: 3 }, 'samurai') - value(d0, 'samurai');
  const stretch = (h) => 1 / (0.5 * h + 0.5);
  assert.ok(Math.abs(gain - 0.07 * d0.HP * (stretch(0.72 * 0.9) - stretch(0.675))) < 1e-9);
  // same 3 points are worth more on a Samurai (already avoids) than on a White Mage (avoids nothing)
  const perHp = (k) => (value({ ...d0, AVOID: 3 }, k, { HP: 1, flat: true, main: 'STA' }) - value(d0, k, { HP: 1, flat: true, main: 'STA' }));
  assert.ok(perHp('samurai') > perHp('whiteMage'));
  assert.ok(Number.isFinite(value({ ...d0, AVOID: 150 }, 'samurai')), 'capped, no divide by zero');
});

test('item inspect: header + stats line join, usable-by, high roll', () => {
  const { items, skipped } = parseList(fixture('inspect-01.txt'));
  assert.deepEqual(skipped, []);
  assert.equal(items.length, 1);
  const k = items[0];
  assert.equal(k.name, 'Versatile Iron Katana of Evasion');
  assert.equal(k.slot, 'Main Hand');
  assert.equal(k.twoHanded, true);
  assert.equal(k.rarity, 'common');
  assert.equal(k.highRoll, true);
  assert.deepEqual(k.usableBy, ['samurai']);
  assert.deepEqual(k.base, { wATK: 19, wMATK: 19 });
  assert.deepEqual(k.bonus, { STR: 2, DEX: 1, AVOID: 8 });
  assert.ok(canEquip(k, 'samurai').ok);
  assert.ok(!canEquip(k, 'ninja').ok);
});

test('item inspect on one line, and a header with no stats under it', () => {
  const one = parseItem('Versatile Iron Katana of Evasion [★] (Katana 2H, common): ATK 19 | M.ATK 19 | STR +2 DEX +1 | AVOID +8 | useable by: Samurai');
  assert.deepEqual(one.bonus, { STR: 2, DEX: 1, AVOID: 8 });
  assert.ok(!one.needsStats);
  const lone = parseList('Plain Iron Ring (Ring, rare):\nHelm: Wooden Helm | DEF 1 | MDEF 1');
  assert.equal(lone.items.length, 1);
  assert.match(lone.skipped[0], /no stats line/);
});

test('usable-by list with several classes; ring slot from type', () => {
  const { items } = parseList('Lucky Silver Ring (Ring, rare):\nLUCK +3 | AVOID +2 | useable by: Knight, Black Mage, White Mage');
  assert.equal(items[0].slot, 'Ring');
  assert.deepEqual(items[0].usableBy, ['knight', 'blackMage', 'whiteMage']);
  assert.ok(!canEquip(items[0], 'samurai').ok);
});

test('worn line written back by "I put this on" parses to the same item', async () => {
  const { itemLine } = await import('../js/engine.js');
  const k = parseList(fixture('inspect-01.txt')).items[0];
  const back = parseItem('2H: ' + itemLine(k));
  assert.deepEqual(back.bonus, k.bonus);
  assert.deepEqual(back.base, k.base);
  assert.equal(back.slot, k.slot);
});

test('guide: rods, bows, harps, spears, staves are two-handed; daggers and swords are not', () => {
  for (const t of ['Rod', 'Bow', 'Harp', 'Spear', 'Staff', 'Katana']) assert.equal(P(`Iron ${t} | ATK 19`).twoHanded, true, t);
  for (const t of ['Dagger', 'Sword']) assert.equal(P(`Iron ${t} | ATK 19`).twoHanded, false, t);
  const sh = P('Shield: Bronze Shield | DEF 10 | MDEF 7');
  assert.ok(!canEquip(sh, 'blackMage', [P('Weapon: Iron Rod | ATK 19 | M.ATK 19')]).ok, 'rod blocks shield');
  assert.ok(canEquip(sh, 'blackMage', [P('Weapon: Iron Dagger | ATK 19 | M.ATK 19')]).ok, 'dagger allows shield');
  assert.ok(canEquip(sh, 'chemist').ok, 'chemist bronze shield');
  assert.ok(!canEquip(P('Shield: Iron Shield | DEF 20 | MDEF 14'), 'chemist').ok);
});

test('missing base values come from the material tables', () => {
  const { items } = parseList([
    'Weapon: Adroit Mythril Rod of Insight [II] (+8 INT, +11 DEX)',
    'Legs: Elusive Mage\'s Leggings of Slaying (+3 CRIT, +9 DODGE)',
    'Helm: Iron Helm (+2 STA)',
    'Shield: Steel Shield (+1 STR)',
    'Legs: Sturdy Silver Leggings of Insight (+2 INT, +72 HP) DEF 31 MDEF 46',
  ].join('\n'));
  assert.deepEqual(items[0].base, { wATK: 44, wMATK: 44 });
  assert.deepEqual(items[1].base, { gDEF: 62, gMDEF: 92 });
  assert.deepEqual(items[2].base, { gDEF: 20, gMDEF: 14 });
  assert.deepEqual(items[3].base, { gDEF: 29, gMDEF: 20 });
  assert.equal(items[4].baseFromTable, undefined, 'printed values win');
  assert.equal(items[0].baseFromTable, true);
});

test('skill cooldowns: base / (1 + AGI / (AGI + 200)), all seven observed values', async () => {
  const { skillCooldown } = await import('../js/engine.js');
  const r2 = (x) => Math.round(x * 100) / 100;
  for (const [agi, base, shown] of [[71, 6, 4.75], [71, 12, 9.51], [71, 9, 7.13], [71, 18, 14.26], [76, 6, 4.70], [76, 12, 9.41], [76, 9, 7.06]]) {
    assert.equal(r2(skillCooldown(base, agi)), shown, `AGI ${agi}, ${base}s`);
  }
});

test('ASPD only counts toward basic attacks; AGI is valued as skill speed', async () => {
  const { value } = await import('../js/engine.js');
  const t = sumGear(base, [kChamp, cap, armor, legsF]);
  const d0 = derive(t);
  const aspd = value({ ...d0, ASPD: 10 }, 'ninja') - value(d0, 'ninja');
  assert.ok(Math.abs(aspd - 0.01 * d0.ATK * 0.5 * 10) < 1e-9);
  const celerity = P('Helm: Stalwart Iron Helm of Celerity | DEF 27 | MDEF 14 | ASPD +5');
  const nimble = P('Helm: Nimble Bronze Helm of Evasion | DEF 10 | MDEF 7 | AGI +5 | AVOID +3');
  const r = compare({ base, gear: [kChamp, celerity, armor, legsF], classKey: 'samurai' }, nimble);
  assert.ok(r.change.SPEED > 0 && r.change.AGI === 5 && r.change.ASPD === -5);
});

test('casts per 2-minute fight and AGI breakpoints match the hand count', async () => {
  const { castsPerFight, nextCastAgi, effectiveSpeed } = await import('../js/engine.js');
  assert.equal(castsPerFight(6, 0, 120), 20, 'a use due exactly at 120s is after the fight');
  assert.equal(castsPerFight(6, 76, 120), 26);
  assert.equal(castsPerFight(9, 71, 120), 17);
  assert.equal(castsPerFight(9, 76, 120), 18);
  assert.equal(castsPerFight(18, 76, 120), 9);
  assert.deepEqual(nextCastAgi(6, 76, 120), { agi: 86, casts: 27 });
  assert.equal(castsPerFight(6, 85, 120), 26);
  assert.equal(castsPerFight(6, 86, 120), 27);
  assert.equal(nextCastAgi(9, 76, 120).agi, 108);
  assert.equal(effectiveSpeed(76, [{ cd: 18 }], 120), 9 / 7 - 1);
});

test('AGI below a breakpoint is worth nothing; crossing one shows a cast note', () => {
  const skills = [{ n: 'Blade Beam', cd: 9 }, { n: 'Hagakure', cd: 18 }];
  const assume = { critMult: 1.5, aspdShare: 0.5, fightLen: 120, skills };
  const b = { STR: 47, STA: 68, INT: 12, WIS: 22, DEX: 34, AGI: 70 };
  const helm = P('Helm: Plain Helm | DEF 10 | MDEF 7');
  const plus1 = P('Helm: Nimble Helm | DEF 10 | MDEF 7 | AGI +1');
  const plus5 = P('Helm: Nimble Bronze Helm | DEF 10 | MDEF 7 | AGI +5');
  const c1 = compare({ base: b, gear: [kChamp, helm], classKey: 'samurai', assume }, plus1);
  const c5 = compare({ base: b, gear: [kChamp, helm], classKey: 'samurai', assume }, plus5);
  assert.deepEqual(c1.casts, []);
  assert.ok(Math.abs(c1.delta) < 1e-9, 'delta ' + c1.delta);
  // 71 -> 76 AGI: Blade Beam 17 -> 18 uses, Hagakure stays at 9
  assert.deepEqual(c5.casts, ['+1 Blade Beam']);
  assert.ok(c5.delta > 0);
});

test('M.DMG: basic attacks and ultimate hits only, magic classes only; casters ignore ASPD', async () => {
  const { mdmgRatio, value, derive: dv } = await import('../js/engine.js');
  const { DEFAULT_ASSUME: A } = await import('../js/data.js');
  // no ultimate, no ASPD: basic attacks are half of damage, so half of M.ATK
  assert.ok(Math.abs(mdmgRatio({ ASPD: 0, AGI: 0 }, A) - 0.5) < 1e-12);
  assert.ok(Math.abs(mdmgRatio({ ASPD: 20, AGI: 0 }, A) - 0.5) < 1e-12, 'ASPD changes nothing for casters');
  // Flare: 40 swings + 1 hit vs 40 + 40 + 35
  assert.ok(Math.abs(mdmgRatio({ ASPD: 0, AGI: 0 }, { ...A, ult: { hit: 3500, hits: 1 } }) - 41 / 115) < 1e-12);
  const d = dv({ STR: 10, STA: 50, INT: 60, WIS: 30, DEX: 30, AGI: 0, wMATK: 25, wATK: 25, 'M.DMG': 4 });
  const noMdmg = { ...d, MDMG: 0 };
  const blm = value(d, 'blackMage') - value(noMdmg, 'blackMage');
  assert.ok(Math.abs(blm - 4 * 1.0 * 0.5) < 1e-9, 'caster M.ATK weight 1.0 x 0.5');
  assert.equal(value(d, 'ninja') - value(noMdmg, 'ninja'), 0);
  assert.equal(value(d, 'bard') - value(noMdmg, 'bard'), 0, 'bard autos are not magic');
  // ASPD is worth nothing to Black or White Mage, but still counts for Bard and physical classes
  const aspd = (dd, k) => value({ ...dd, ASPD: 10 }, k) - value(dd, k);
  assert.equal(aspd(d, 'blackMage'), 0);
  assert.equal(aspd(d, 'whiteMage'), 0);
  assert.ok(aspd(d, 'ninja') > 0);
});
