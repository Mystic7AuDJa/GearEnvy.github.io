import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeState, decodeState, discordBlock, DISCORD_LIMIT } from '../js/share.js';
import { parseItem, compare } from '../js/engine.js';

test('share state round-trips, colour codes stripped', async () => {
  const s = {
    cls: 'samurai',
    worn: 'STR 48 | STA 77 | INT 13 | WIS 23 | DEX 35 | AGI 55\n2H: Wooden Katana | ATK 9 | M.ATK 9',
    eye: 'Legs: [37mSturdy Silver Leggings of Insight[0m [32m(+2 INT, +72 HP)[0m DEF 31 MDEF 46',
    weights: { tank: { ATK: 0.8 } },
  };
  const h = await encodeState(s);
  assert.match(h, /^[zj][A-Za-z0-9_-]+$/);
  const back = await decodeState('#' + h);
  assert.equal(back.cls, 'samurai');
  assert.equal(back.worn, s.worn);
  assert.equal(back.eye, 'Legs: Sturdy Silver Leggings of Insight (+2 INT, +72 HP) DEF 31 MDEF 46');
  assert.deepEqual(back.weights, s.weights);
});

test('bad hash decodes to null instead of throwing', async () => {
  assert.equal(await decodeState('#zNOT-REAL'), null);
  assert.equal(await decodeState('#x123'), null);
  assert.equal(await decodeState(''), null);
});

test('discord block stays under the limit', () => {
  const base = { STR: 47, STA: 68, INT: 12, WIS: 22, DEX: 34, AGI: 54 };
  const item = parseItem('Legs: Willful Silver Leggings of Fortitude | DEF 31 | MDEF 46 | STA +5 | WIS +8');
  const one = compare({ base, gear: [], classKey: 'samurai' }, item);
  const small = discordBlock('samurai', [one], [one], 'https://example.test/#z1');
  assert.ok(small.startsWith('```ansi\nGear Envy - Samurai'));
  assert.ok(small.includes('ENVY IT'));

  const many = Array.from({ length: 60 }, () => one);
  const big = discordBlock('samurai', many, []);
  assert.ok([...big].length <= DISCORD_LIMIT);
  assert.match(big, /\.\.\.and \d+ more/);
});
