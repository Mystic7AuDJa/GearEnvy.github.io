import { CLASSES, ITEM_TYPES, DEFAULT_WEIGHTS, DEFAULT_ASSUME } from './data.js';

const PRIMARY = ['STR', 'STA', 'INT', 'WIS', 'DEX', 'AGI'];
// Printed base values on the item itself, as opposed to +N bonuses.
const BASE_KEYS = { ATK: 'wATK', 'M.ATK': 'wMATK', DEF: 'gDEF', MDEF: 'gMDEF' };
// Avoidance = flat 1% dodge/parry per point. Older /inv output printed it as DODGE.
const STAT_ALIAS = {
  MATK: 'M.ATK', 'M.DAMAGE': 'M.DMG', MDMG: 'M.DMG', SPD: 'ASPD', AS: 'ASPD',
  DODGE: 'AVOID', AVOIDANCE: 'AVOID', AVD: 'AVOID', PARRY: 'AVOID', EVA: 'AVOID', EVASION: 'AVOID',
};
export const AVOID_CAP = 95;
const SLOT_PREFIX = {
  weapon: 'Main Hand', 'main hand': 'Main Hand', mainhand: 'Main Hand',
  'two-handed': 'Main Hand', '2h': 'Main Hand',
  shield: 'Offhand', offhand: 'Offhand', 'off hand': 'Offhand',
  helm: 'Helm', head: 'Helm', chest: 'Chest', body: 'Chest', legs: 'Legs',
  necklace: 'Necklace', ring: 'Ring',
};
const SKIP_PREFIX = /^(badge|dye bag)\s*:/i;
const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5 };

export function stripAnsi(s) {
  // Discord copies colour codes as ESC[..m, ^[[..m, or a bare [..m with the ESC lost.
  return s.replace(/\x1B\[[0-9;]*m/g, '').replace(/\^\[\[?[0-9;]*m/g, '').replace(/\[[0-9;]*m/g, '');
}

const normStat = (s) => STAT_ALIAS[s] || s;

// Accepts /inv lines, gear-menu lines with pipes, and hand-typed lines like
// "Helm: Mage's Cap DEF 31 MDEF 46 INT +14 DEX +13".
export function parseItem(raw) {
  const line = stripAnsi(raw).trim();
  if (!line || SKIP_PREFIX.test(line) || /nothing worn/i.test(line) || /'s gear\b/i.test(line)) return null;

  let rest = line, slot = null, twoHanded = false;
  const pre = line.match(/^([A-Za-z0-9 -]{2,10}):\s*(.*)$/);
  if (pre) {
    const key = pre[1].toLowerCase().trim();
    if (!(key in SLOT_PREFIX)) return null;
    slot = SLOT_PREFIX[key];
    twoHanded = key === 'two-handed' || key === '2h';
    rest = pre[2];
  }

  const bonus = {}, base = {};
  let tier = null, rarity = null, name = '';
  const chunks = rest.split(/[|,()]/).map((c) => c.trim()).filter(Boolean);
  chunks.forEach((chunk, i) => {
    const t = chunk.match(/^T(\d)\s+([a-z]+)$/i);
    if (t) { tier = +t[1]; rarity = t[2].toLowerCase(); return; }
    let text = chunk;
    const rom = text.match(/\[(I{1,3}|IV|V)\]/);
    if (rom) { tier = ROMAN[rom[1]]; text = text.replace(rom[0], ' '); }
    const re = /([+-]\d+)\s*([A-Z][A-Z.]+)\b|\b([A-Z][A-Z.]+)\s*([+-]?\d+)\b/g;
    let m, firstAt = text.length;
    while ((m = re.exec(text))) {
      firstAt = Math.min(firstAt, m.index);
      if (m[1]) add(bonus, normStat(m[2]), +m[1]);
      else {
        const stat = normStat(m[3]);
        const signed = /^[+-]/.test(m[4]);
        if (!signed && BASE_KEYS[stat]) base[BASE_KEYS[stat]] = +m[4];
        else add(bonus, stat, +m[4]);
      }
    }
    if (i === 0) name = text.slice(0, firstAt).trim();
  });
  if (!name) return null;

  const words = name.split(/\s+of\s+/i)[0].trim().split(/\s+/);
  const baseType = words.at(-1).toLowerCase();
  const material = (words.at(-2) || '').toLowerCase();
  const type = ITEM_TYPES[baseType];
  if (!slot && type) slot = type.slot;
  if (type && type.twoHanded) twoHanded = true;
  return { name, slot, twoHanded, baseType, material, tier, rarity, bonus, base, raw: line };
}

function add(obj, k, v) { obj[k] = (obj[k] || 0) + v; }

export function parseList(text) {
  const seen = new Set(), items = [], skipped = [];
  for (const l of (text || '').split('\n')) {
    if (!l.trim()) continue;
    const it = parseItem(l);
    if (!it) { if (!/^\s*(badge|dye bag)|nothing worn|'s gear/i.test(stripAnsi(l))) skipped.push(stripAnsi(l).trim()); continue; }
    if (!it.slot) { skipped.push(it.raw); continue; }
    const key = it.slot + '|' + it.name + '|' + JSON.stringify(it.bonus) + JSON.stringify(it.base);
    if (seen.has(key)) continue; // same item pasted twice (plain + coloured)
    seen.add(key);
    items.push(it);
  }
  return { items, skipped };
}

// "STR 47 | STA 68 | ... | MDEF 55" -> totals as shown on the gear sheet.
export function parseSheet(text) {
  const out = {};
  const re = /\b(STR|STA|INT|WIS|DEX|AGI|HP|ATK|M\.ATK|DEF|MDEF)\s+(\d+)\b/g;
  // Item bonuses are signed ("STR +1"), so only the sheet header has all six as plain numbers.
  for (const line of stripAnsi(text || '').split('\n')) {
    let m; const found = {};
    while ((m = re.exec(line))) found[m[1] === 'M.ATK' ? 'MATK' : m[1]] = +m[2];
    if (PRIMARY.every((k) => k in found)) return found;
  }
  return null;
}

export function canEquip(item, classKey, gear = []) {
  if (item.slot === 'Necklace' || item.slot === 'Ring') return { ok: true, note: 'accessory class rules not known yet' };
  const type = ITEM_TYPES[item.baseType];
  if (!type) return { ok: false, reason: `unknown item type "${item.baseType}"` };
  const jobs = new Set([...type.jobs, ...((type.materials || {})[item.material] || [])]);
  if (!jobs.has(classKey)) return { ok: false, reason: `${CLASSES[classKey].name} can't use ${item.material ? item.material + ' ' : ''}${item.baseType}s` };
  if (item.slot === 'Offhand') {
    const main = gear.find((g) => g.slot === 'Main Hand');
    if (main && main.twoHanded) return { ok: false, reason: `needs a one-handed weapon (${main.name} is two-handed)` };
  }
  return { ok: true };
}

export function sumGear(base, gear) {
  const t = { ...base };
  for (const it of gear) {
    for (const [k, v] of Object.entries(it.bonus)) add(t, k, v);
    for (const [k, v] of Object.entries(it.base)) add(t, k, v);
  }
  return t;
}

// Fitted to five Samurai gear sheets, all stats exact. ATK from STR is only confirmed for Samurai.
export function derive(t) {
  const g = (k) => t[k] || 0;
  return {
    HP: 6 * g('STA') + 30,
    ATK: g('wATK') + g('STR'),
    MATK: g('wMATK') + g('INT'),
    DEF: g('gDEF') + 2 * g('STA') + Math.round((2 * g('STR')) / 3),
    MDEF: g('gMDEF') + 2 * g('WIS') + Math.round((2 * g('INT')) / 3),
    MDMG: g('M.DMG'), CRIT: g('CRIT'), ASPD: g('ASPD'), AVOID: g('AVOID'),
    WIS: g('WIS'), DEX: g('DEX'), AGI: g('AGI'),
  };
}

// Base stats with no gear = sheet primaries minus what the worn items add.
export function baseFromSheet(sheet, gear) {
  const base = {};
  for (const k of PRIMARY) base[k] = sheet[k] - gear.reduce((a, it) => a + (it.bonus[k] || 0), 0);
  return base;
}

// Checks the equipped list against the sheet; mismatches mean a worn item is missing or mistyped.
export function sheetCheck(sheet, base, gear) {
  const d = derive(sumGear(base, gear));
  const off = [];
  for (const [k, sk] of [['HP', 'HP'], ['ATK', 'ATK'], ['MATK', 'MATK'], ['DEF', 'DEF'], ['MDEF', 'MDEF']]) {
    if (sk in sheet && sheet[sk] !== d[k]) off.push({ stat: k, sheet: sheet[sk], calc: d[k] });
  }
  return off;
}

export function value(d, classKey, weights = DEFAULT_WEIGHTS, assume = DEFAULT_ASSUME) {
  const w = weights[CLASSES[classKey].role];
  const lines = [];
  const push = (stat, amt, wt) => { if (amt && wt) lines.push({ stat, amt, wt, pts: amt * wt }); };
  for (const k of ['ATK', 'MATK', 'MDMG', 'DEF', 'MDEF', 'HP', 'WIS', 'DEX', 'AGI']) push(k, d[k], w[k] || 0);
  // Avoiding a% of hits stretches HP to HP / (1 - a); the stretch is valued like HP.
  const a = Math.min(d.AVOID, AVOID_CAP) / 100;
  if (d.AVOID) push('AVOID', d.AVOID, (w.HP * d.HP * (1 / (1 - a) - 1)) / d.AVOID);
  // CRIT and ASPD are percentages, so their worth is a slice of whichever damage stat the role uses.
  const magic = (w.MATK || 0) > (w.ATK || 0);
  const dmg = magic ? d.MATK : d.ATK;
  const dmgW = magic ? w.MATK : w.ATK;
  push('CRIT', d.CRIT, 0.01 * dmg * (assume.critMult - 1) * dmgW);
  push('ASPD', d.ASPD, 0.01 * dmg * dmgW);
  return lines.reduce((a, l) => a + l.pts, 0);
}

export function equip(gear, item) {
  let next = gear.filter((g) => g.slot !== item.slot);
  if (item.twoHanded) next = next.filter((g) => g.slot !== 'Offhand');
  return next.concat(item);
}

const VERDICTS = {
  up: { key: 'up', label: 'ENVY IT', plain: 'Upgrade' },
  empty: { key: 'up', label: 'ENVY IT', plain: 'Upgrade (empty slot)' },
  side: { key: 'side', label: 'MEH', plain: 'Sidegrade' },
  down: { key: 'down', label: 'PASS', plain: 'Downgrade' },
  no: { key: 'no', label: "CAN'T WEAR", plain: "Can't equip" },
};
export const SIDEGRADE_PCT = 0.01;

export function compare(ctx, item) {
  const { base, gear, classKey, weights, assume } = ctx;
  const ok = canEquip(item, classKey, gear);
  if (!ok.ok) return { item, verdict: VERDICTS.no, reason: ok.reason };
  const replaced = gear.filter((g) => g.slot === item.slot || (item.twoHanded && g.slot === 'Offhand'));
  const after = equip(gear, item);
  const dB = derive(sumGear(base, gear)), dA = derive(sumGear(base, after));
  const vB = value(dB, classKey, weights, assume), vA = value(dA, classKey, weights, assume);
  const delta = vA - vB;
  const change = {};
  for (const k of Object.keys(dA)) if (dA[k] !== dB[k]) change[k] = dA[k] - dB[k];
  const thr = Math.max(1, Math.abs(vB) * SIDEGRADE_PCT);
  const verdict = !replaced.length ? VERDICTS.empty : delta >= thr ? VERDICTS.up : delta <= -thr ? VERDICTS.down : VERDICTS.side;
  return { item, verdict, delta, change, replaced, note: ok.note };
}

// Greedy: keep swapping in whichever bag item raises total value most until nothing does.
export function bestInBag(ctx, bag) {
  let gear = ctx.gear.slice();
  const swaps = [];
  for (let pass = 0; pass < 10; pass++) {
    let best = null;
    for (const it of bag) {
      if (gear.includes(it)) continue;
      const r = compare({ ...ctx, gear }, it);
      if (r.verdict.key === 'no' || r.delta <= 1e-9) continue;
      if (!best || r.delta > best.delta) best = r;
    }
    if (!best) break;
    gear = equip(gear, best.item);
    swaps.push(best);
  }
  return { gear, swaps };
}
