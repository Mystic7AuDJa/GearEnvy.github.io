import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, BUILDS } from '../js/data.js';
import { resolveWeights, derive, value, parseItem, compare } from '../js/engine.js';
import { encodeState, decodeState } from '../js/share.js';

const PRIMARY = ['STR', 'STA', 'INT', 'WIS', 'DEX', 'AGI'];
const char = { STR: 50, STA: 70, INT: 30, WIS: 40, DEX: 45, AGI: 70, wATK: 25, wMATK: 25, gDEF: 100, gMDEF: 80 };

test('every build puts the class main stat first, per point, through the real scorer', () => {
  for (const b of Object.keys(BUILDS).filter((x) => x !== 'auto')) {
    for (const k of Object.keys(CLASSES)) {
      const w = resolveWeights(k, b);
      const v0 = value(derive(char), k, w);
      const gain = Object.fromEntries(PRIMARY.map((s) => [s, value(derive({ ...char, [s]: char[s] + 1 }), k, w) - v0]));
      const top = Object.entries(gain).sort((x, y) => y[1] - x[1])[0][0];
      assert.equal(top, CLASSES[k].main, `${b} ${k}: ${JSON.stringify(gain)}`);
    }
  }
});

test('auto build keeps the old per-role weights', () => {
  const w = resolveWeights('samurai', 'auto');
  assert.equal(w.MAIN, 0);
  assert.equal(w.DEF, 0.3);
});

test('builds change verdicts: glass cannon wants ATK, tank wants DEF', () => {
  const base = { STR: 47, STA: 68, INT: 12, WIS: 22, DEX: 34, AGI: 54 };
  const katana = parseItem('2H: Wooden Katana | ATK 9 | M.ATK 9');
  const helmDef = parseItem('Helm: Stalwart Iron Helm | DEF 40 | MDEF 26');
  const helmAtk = parseItem('Helm: Iron Helm of Might | DEF 20 | MDEF 14 | STR +8');
  const ctx = (b) => ({ base, gear: [katana, helmDef], classKey: 'samurai', weights: resolveWeights('samurai', b) });
  assert.equal(compare(ctx('glass'), helmAtk).verdict.key, 'up');
  assert.equal(compare(ctx('tank'), helmAtk).verdict.key, 'down');
});

test('build and fill weights survive a share link', async () => {
  const h = await encodeState({ cls: 'ninja', worn: '', eye: '', build: 'glass', fills: { glass: { DMG: 2 } } });
  const s = await decodeState('#' + h);
  assert.equal(s.build, 'glass');
  assert.equal(s.fills.glass.DMG, 2);
  assert.equal((await decodeState('#' + await encodeState({ cls: 'ninja', worn: '', eye: '' }))).build, 'auto');
});
