import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, EXTRA_SLOT } from '../js/skills.js';
import { CLASSES } from '../js/data.js';
import { plan, parts, score, why, PLAN_ASSUME } from '../js/planner.js';
const PLAN_FAST = { ...PLAN_ASSUME, agi: 76, speed: 76 / 276 };

test('every class has skills, all unlock levels and cooldowns are sane', () => {
  for (const k of Object.keys(CLASSES)) {
    assert.ok(SKILLS[k] && SKILLS[k].length >= 10, k);
    for (const s of SKILLS[k]) {
      assert.ok(s.lv >= 1 && s.lv <= 99, `${k} ${s.n}`);
      if (!s.ult) assert.ok(s.cd > 0, `${k} ${s.n} needs a cooldown`);
    }
  }
});

test('only unlocked skills are picked; two normal skills and one ultimate', () => {
  for (const k of Object.keys(CLASSES)) {
    for (const lv of [5, 25, 50, 99]) {
      const p = plan(k, lv);
      for (const r of [...p.picks, p.ult, p.third].filter(Boolean)) assert.ok(r.skill.lv <= lv, `${k} L${lv} ${r.skill.n}`);
      assert.ok(p.picks.length <= 2);
      assert.equal(new Set(p.picks.map((r) => r.skill.n)).size, p.picks.length, 'no duplicates');
      if (lv < 25) assert.equal(p.ult, null);
    }
  }
});

test('extra slot only at the guide level and only for allowed skills', () => {
  assert.equal(plan('chemist', 49).third, null);
  assert.match(plan('chemist', 50).third.skill.n, /potion/i);
  assert.equal(plan('whiteMage', 89).third, null);
  assert.ok(['Shell', 'Protect'].includes(plan('whiteMage', 90).third.skill.n));
  assert.equal(plan('samurai', 99).third, null);
});

test('uptime math: Iaijutsu is permanent +20% parry, Bio keeps +3% damage taken up', () => {
  const iai = SKILLS.samurai.find((s) => s.n === 'Iaijutsu');
  assert.equal(parts(iai).self, 20);
  assert.ok(Math.abs(parts(iai).dmg - (400 * 20) / 120) < 1e-9, '20 uses in a 120s fight');
  const bio = SKILLS.blackMage.find((s) => s.n === 'Bio');
  assert.ok(Math.abs(parts(bio).party - 900 * 0.03) < 1e-9);
});

test('second avoidance skill only counts uncovered time', () => {
  const he = SKILLS.samurai.find((s) => s.n === 'Hagakure');
  const te = SKILLS.samurai.find((s) => s.n === 'Third Eye');
  const alone = score(te, 'samurai').parts.self;
  const after = score(te, 'samurai', 'balanced', undefined, [parts(he)]).parts.self;
  // 120s fight: Third Eye 10 uses x 6s = 50% covered; Hagakure 7 uses x 9s = 52.5%
  assert.ok(Math.abs(alone - 50) < 1e-9);
  assert.ok(Math.abs(after - 50 * (1 - 0.525)) < 1e-9);
});

test('role picks match expectations', () => {
  const names = (k, lv, f) => plan(k, lv, f).picks.map((r) => r.skill.n);
  assert.deepEqual(names('blackMage', 90), ['Bio', 'Firaga']);
  assert.ok(names('knight', 90, 'damage').includes('Holy Strike'));
  assert.ok(names('knight', 90, 'survival').includes('Sentinel'));
  assert.equal(plan('ninja', 90).ult.skill.n, 'Shadow Clone Line');
  assert.ok(plan('freelancer', 30).ult.skill.warn, 'chocobo kick is flagged');
});

test('why() describes the main effects', () => {
  const r = plan('blackMage', 90).picks[0];
  assert.match(why(r), /weapon\/s/);
  assert.match(why(r), /party dmg/);
  assert.match(why(plan('chemist', 50).ult), /heals everyone 100% max HP/);
  assert.match(why(plan('blackMage', 90).ult), /13,000% weapon, ignores defense/);
});

test('AGI shortens planner cooldowns but not ultimates', () => {
  const iai = SKILLS.samurai.find((s) => s.n === 'Iaijutsu');
  const slow = parts(iai), fast = parts(iai, { ...PLAN_FAST });
  assert.ok(Math.abs(fast.dmg / slow.dmg - 26 / 20) < 1e-9, '20 uses at AGI 0, 26 at AGI 76');
  const tsu = SKILLS.samurai.find((s) => s.n === 'Tsubame Gaeshi');
  assert.equal(parts(tsu, { ...PLAN_FAST }).dmg, parts(tsu).dmg);
});

test('Remedy and Esuna heal one ally, so Remedy no longer tops the Chemist list', () => {
  const p = plan('chemist', 50);
  assert.notEqual(p.picks[0].skill.n, 'Remedy');
  assert.ok(!SKILLS.whiteMage.find((s) => s.n === 'Esuna').hpAll);
});
