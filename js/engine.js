import { CLASSES, ITEM_TYPES, DEFAULT_WEIGHTS, DEFAULT_ASSUME, BUILDS, DMG_STAT, MAIN_MARGIN, CLASS_AVOID, MAGIC_AUTO, WEAPON_BASE, PLATE_BASE, CLOTH_BASE, SHIELD_BASE } from './data.js';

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
const BASE_NAMES = Object.fromEntries(Object.entries(BASE_KEYS).map(([k, v]) => [v, k]));
const CLASS_BY_NAME = Object.fromEntries(Object.entries(CLASSES).map(([k, c]) => [c.name.toLowerCase(), k]));
const ACCESSORY_SLOT = { ring: 'Ring', necklace: 'Necklace', amulet: 'Necklace', pendant: 'Necklace' };
// GilgamEXP item inspect: "Versatile Iron Katana of Evasion [★] (Katana 2H, common):"
const INSPECT = /^(.+?)\s*(?:\[([^\]]*)\])?\s*\(([^)]*)\)\s*:\s*(.*)$/;
const RARITY = /\b(common|uncommon|rare|epic|legendary)\b/i;

// Reads stats out of text into `it`. Returns the text before the first stat (the item name, if any).
function readStats(text, it) {
  const ub = text.match(/use?able by:\s*([^|]*)/i);
  if (ub) {
    const jobs = ub[1].split(/,|\/|\band\b/i).map((x) => CLASS_BY_NAME[x.trim().toLowerCase()]).filter(Boolean);
    if (jobs.length) it.usableBy = jobs;
    text = text.replace(ub[0], ' ');
  }
  let lead = '';
  text.split(/[|,()]/).map((c) => c.trim()).filter(Boolean).forEach((chunk, i) => {
    const t = chunk.match(/^T(\d)\s+([a-z]+)$/i);
    if (t) { it.tier = +t[1]; it.rarity = t[2].toLowerCase(); return; }
    const rom = chunk.match(/\[(I{1,3}|IV|V)\]/);
    if (rom) { it.tier = ROMAN[rom[1]]; chunk = chunk.replace(rom[0], ' '); }
    const re = /([+-]\d+)\s*([A-Z][A-Z.]+)\b|\b([A-Z][A-Z.]+)\s*([+-]?\d+)\b/g;
    let m, firstAt = chunk.length;
    while ((m = re.exec(chunk))) {
      firstAt = Math.min(firstAt, m.index);
      if (m[1]) add(it.bonus, normStat(m[2]), +m[1]);
      else {
        const stat = normStat(m[3]);
        if (!/^[+-]/.test(m[4]) && BASE_KEYS[stat]) it.base[BASE_KEYS[stat]] = +m[4];
        else add(it.bonus, stat, +m[4]);
      }
    }
    if (i === 0) lead = chunk.slice(0, firstAt).trim();
  });
  return lead;
}

function blank() {
  return { name: '', slot: null, twoHanded: false, baseType: '', material: '', tier: null, rarity: null, highRoll: false, usableBy: null, bonus: {}, base: {}, raw: '' };
}

function nameParts(it, typeWord) {
  const words = it.name.split(/\s+of\s+/i)[0].trim().split(/\s+/);
  it.baseType = (typeWord || words.at(-1)).toLowerCase();
  it.material = (words.at(-2) || '').toLowerCase();
  const type = ITEM_TYPES[it.baseType];
  if (!it.slot) it.slot = type ? type.slot : ACCESSORY_SLOT[it.baseType] || null;
  if (type && type.twoHanded) it.twoHanded = true;
}

// Older /inv lines have no base values; fill them from the guide's material tables.
function fillBase(it) {
  if (Object.keys(it.base).length) return;
  const type = ITEM_TYPES[it.baseType];
  if (!type) return;
  let v = null;
  if (type.slot === 'Main Hand' && WEAPON_BASE[it.material] != null) {
    it.base = { wATK: WEAPON_BASE[it.material], wMATK: WEAPON_BASE[it.material] };
  } else if (it.baseType === 'shield') v = SHIELD_BASE[it.material];
  else if (type.kind) v = (type.kind === 'plate' ? PLATE_BASE : CLOTH_BASE)[it.material]?.[type.piece];
  if (v) it.base = { gDEF: v[0], gMDEF: v[1] };
  if (Object.keys(it.base).length) it.baseFromTable = true;
}

const hasStats = (it) => Object.keys(it.bonus).length + Object.keys(it.base).length > 0;

// Accepts /inv lines, gear-menu lines with pipes, item-inspect headers, and hand-typed lines like
// "Helm: Mage's Cap DEF 31 MDEF 46 INT +14 DEX +13".
export function parseItem(raw) {
  const line = stripAnsi(raw).trim();
  if (!line || /^`{3}\w*$/.test(line) || SKIP_PREFIX.test(line) || /nothing worn/i.test(line) || /'s gear\b/i.test(line)) return null;
  const it = blank();
  it.raw = line;

  const pre = line.match(/^([A-Za-z0-9 -]{2,10}):\s*(.*)$/);
  const insp = !pre && line.match(INSPECT);
  if (insp && (RARITY.test(insp[3]) || /\b[12]H\b/.test(insp[3]))) {
    const [typePart, ...rest] = insp[3].split(',').map((x) => x.trim());
    it.name = insp[1].trim();
    it.twoHanded = /\b2H\b/i.test(typePart);
    const r = rest.join(' ').match(RARITY);
    if (r) it.rarity = r[1].toLowerCase();
    if (insp[2]) {
      if (/[★☆*]/.test(insp[2])) it.highRoll = true;
      else if (ROMAN[insp[2]]) it.tier = ROMAN[insp[2]];
    }
    nameParts(it, typePart.split(/\s+/)[0]);
    if (insp[4].trim()) readStats(insp[4], it);
    // Stats usually come on the next line; parseList joins them.
    it.needsStats = !hasStats(it);
    return it;
  }

  let rest = line;
  if (pre) {
    const key = pre[1].toLowerCase().trim();
    if (!(key in SLOT_PREFIX)) return null;
    it.slot = SLOT_PREFIX[key];
    it.twoHanded = key === 'two-handed' || key === '2h';
    rest = pre[2];
  }
  it.name = readStats(rest, it);
  if (!it.name) return null;
  nameParts(it);
  return it;
}

function add(obj, k, v) { obj[k] = (obj[k] || 0) + v; }

// A line with stats but no name, e.g. the second line of an item inspect.
function statsOnly(line) {
  const t = stripAnsi(line).trim();
  if (!/^[+-]?\d*\s*[A-Z][A-Z.]+\s*[+-]?\d+/.test(t) || parseSheet(t)) return null;
  const it = blank();
  readStats(t, it);
  return hasStats(it) ? it : null;
}

// Normalised one-line form, the same shape as the gear menu.
export function itemLine(it) {
  const parts = [it.name];
  for (const [k, v] of Object.entries(it.base)) parts.push(`${BASE_NAMES[k]} ${v}`);
  for (const [k, v] of Object.entries(it.bonus)) parts.push(`${k} ${v >= 0 ? '+' : ''}${v}`);
  return parts.join(' | ');
}

export function parseList(text) {
  const seen = new Set(), items = [], skipped = [];
  let pending = null;
  const keep = (it) => {
    if (!it.slot) { skipped.push(it.raw); return; }
    fillBase(it);
    const key = it.slot + '|' + it.name + '|' + JSON.stringify(it.bonus) + JSON.stringify(it.base);
    if (seen.has(key)) return; // same item pasted twice (plain + coloured)
    seen.add(key);
    items.push(it);
  };
  for (const l of (text || '').split('\n')) {
    if (!l.trim() || /^\s*`{3}\w*\s*$/.test(l)) continue;
    if (pending) {
      const st = statsOnly(l);
      if (st) {
        Object.assign(pending.bonus, st.bonus);
        Object.assign(pending.base, st.base);
        if (st.usableBy) pending.usableBy = st.usableBy;
        delete pending.needsStats;
        keep(pending);
        pending = null;
        continue;
      }
      skipped.push(pending.raw + ' (no stats line under it)');
      pending = null;
    }
    const it = parseItem(l);
    if (!it) {
      if (!/^\s*(badge|dye bag)|nothing worn|'s gear/i.test(stripAnsi(l)) && !parseSheet(l)) skipped.push(stripAnsi(l).trim());
      continue;
    }
    if (it.needsStats) { pending = it; continue; }
    keep(it);
  }
  if (pending) skipped.push(pending.raw + ' (no stats line under it)');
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
  if ((item.slot === 'Necklace' || item.slot === 'Ring') && !item.usableBy) return { ok: true, note: 'accessory class rules not known yet' };
  const type = ITEM_TYPES[item.baseType];
  let jobs;
  if (item.usableBy) jobs = new Set(item.usableBy); // the bot's own list beats our table
  else if (type) jobs = new Set([...type.jobs, ...((type.materials || {})[item.material] || [])]);
  else return { ok: false, reason: `unknown item type "${item.baseType}"` };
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

// Skill cooldowns are divided by 1 + AGI / (AGI + 200). Fitted to seven Samurai cooldowns at
// AGI 71 and 76, exact to the hundredth. Attack speed (ASPD) does not touch cooldowns.
export const skillSpeed = (agi) => Math.max(0, agi) / (Math.max(0, agi) + 200);
export const skillCooldown = (base, agi) => base / (1 + skillSpeed(agi));

// Uses of a skill in a fight of T seconds, used the moment it's ready, first use at 0s.
export function castsPerFight(base, agi, T) {
  return 1 + Math.floor((T - 1e-9) / skillCooldown(base, agi));
}

// Lowest AGI above `agi` that fits one more use into the fight, or null if it can't happen.
export function nextCastAgi(base, agi, T) {
  const now = castsPerFight(base, agi, T);
  for (let k = now + 1; k <= now + 10; k++) {
    const s = (base * (k - 1)) / T - 1; // speed needed
    if (s >= 1) return null; // skill speed tops out below 100%
    let a = Math.max(0, Math.ceil((200 * s) / (1 - s)) - 1);
    while (castsPerFight(base, a, T) < k) a++;
    if (a > agi) return { agi: a, casts: k };
  }
  return null;
}

// Skill speed as the game actually pays it: extra uses of your picked skills within the fight.
export function effectiveSpeed(agi, skills, T) {
  if (!skills || !skills.length || !T) return skillSpeed(agi);
  const gain = skills.map((sk) => castsPerFight(sk.cd, agi, T) / castsPerFight(sk.cd, 0, T) - 1);
  return gain.reduce((x, y) => x + y, 0) / gain.length;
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
    STR: g('STR'), STA: g('STA'), INT: g('INT'), WIS: g('WIS'), DEX: g('DEX'), AGI: g('AGI'),
    SPEED: skillSpeed(g('AGI')),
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

// What one more point of each primary stat is worth under flat weights `w` (no main-stat bonus).
// AGI uses the skill-speed slope at about 70 AGI and a typical damage stat of 80.
export function primaryWorth(w) {
  const dmgW = Math.max(w.ATK || 0, w.MATK || 0);
  return {
    STR: (w.ATK || 0) + (2 / 3) * (w.DEF || 0),
    STA: 6 * (w.HP || 0) + 2 * (w.DEF || 0),
    INT: (w.MATK || 0) + (2 / 3) * (w.MDEF || 0),
    WIS: 2 * (w.MDEF || 0) + (w.WIS || 0),
    DEX: w.DEX || 0,
    AGI: 100 * (200 / 270 ** 2) * ((w.SPEED || 0) + 0.01 * 80 * 0.5 * dmgW),
  };
}

// Flat weights for a class and build. Auto = the per-role table. A build puts the class's main stat
// first (a bonus that keeps it MAIN_MARGIN ahead of the next best stat), then the build's fill weights.
export function resolveWeights(classKey, build = 'auto', roleWeights = DEFAULT_WEIGHTS, buildFill = null) {
  const cls = CLASSES[classKey];
  if (build === 'auto' || !BUILDS[build]) return { ...roleWeights[cls.role], flat: true, MAIN: 0, main: cls.main };
  const f = { ...BUILDS[build].fill, ...(buildFill || {}) };
  const dmg = DMG_STAT[classKey] || 'ATK';
  const w = {
    ATK: dmg === 'ATK' ? f.DMG : 0, MATK: dmg === 'MATK' ? f.DMG : 0,
    DEF: f.DEF, MDEF: f.MDEF, HP: f.HP, WIS: f.WIS, DEX: f.DEX, SPEED: f.SPEED,
    flat: true, main: cls.main,
  };
  const worth = primaryWorth(w);
  const best = Math.max(...Object.entries(worth).filter(([k]) => k !== cls.main).map(([, v]) => v));
  w.MAIN = Math.max(0, best - worth[cls.main]) + MAIN_MARGIN;
  return w;
}

// Chance a boss normal attack lands: dodge, parry and block are separate rolls.
export function hitChance(classKey, gearAvoid = 0) {
  const c = CLASS_AVOID[classKey] || { type: 'dodge' };
  const rates = { dodge: c.dodge || 0, parry: c.parry || 0, block: c.block || 0 };
  rates[c.type] += gearAvoid;
  return ['dodge', 'parry', 'block'].reduce((p, k) => p * (1 - Math.min(rates[k], AVOID_CAP) / 100), 1);
}

// One M.DMG compared with one M.ATK, per fight. +1 M.ATK adds to every multiplier: basic attacks
// (100% each), skills (the rest of non-ultimate damage, sped up by AGI) and the ultimate's %.
// +1 M.DMG adds 1 per basic attack and 1 per ultimate hit.
export function mdmgRatio(d, assume = DEFAULT_ASSUME) {
  const b = assume.aspdShare ?? 0.5;
  const T = assume.fightLen ?? 120;
  const swings = (T / (assume.basicEvery ?? 3)) * (1 + (d.ASPD || 0) / 100);
  const skillPct = (T / (assume.basicEvery ?? 3)) * ((1 - b) / b) * (1 + effectiveSpeed(d.AGI || 0, assume.skills, T));
  const ult = assume.ult || null;
  const ultPct = ult ? ((ult.hit || 0) + (ult.dot || 0)) / 100 : 0;
  const ultHits = ult ? ult.hits || 1 : 0;
  return (swings + ultHits) / (swings + skillPct + ultPct);
}

export const avoidType = (classKey) => (CLASS_AVOID[classKey] || { type: 'dodge' }).type;

export function value(d, classKey, weights = DEFAULT_WEIGHTS, assume = DEFAULT_ASSUME) {
  const w = weights.flat ? weights : weights[CLASSES[classKey].role];
  const lines = [];
  const push = (stat, amt, wt) => { if (amt && wt) lines.push({ stat, amt, wt, pts: amt * wt }); };
  for (const k of ['ATK', 'MATK', 'DEF', 'MDEF', 'HP', 'WIS', 'DEX']) push(k, d[k], w[k] || 0);
  if (w.MAIN) push('MAIN', d[w.main], w.MAIN);
  // AVOID adds to the class's own avoidance (Samurai parry, Knight block, others dodge) on top of
  // its built-in rates. Only normal attacks can be avoided, so the HP stretch is
  // 1 / (normalShare x hitChance + castShare); the part gear AVOID adds is valued like HP.
  if (d.AVOID) {
    const ns = assume.normalShare ?? 0.5;
    const stretch = (gearAvoid) => 1 / (ns * hitChance(classKey, gearAvoid) + (1 - ns));
    push('AVOID', d.AVOID, (w.HP * d.HP * (stretch(d.AVOID) - stretch(0))) / d.AVOID);
  }
  // CRIT (1% crit chance per point) and ASPD are percentages, so their worth is a slice of whichever
  // damage stat the role uses. ASPD only speeds up basic attacks; AGI's skill speed covers the rest.
  const magic = (w.MATK || 0) > (w.ATK || 0);
  const dmg = magic ? d.MATK : d.ATK;
  const dmgW = magic ? w.MATK : w.ATK;
  const basic = assume.aspdShare ?? 0.5;
  push('CRIT', d.CRIT, 0.01 * dmg * (assume.critMult - 1) * dmgW);
  // A basic attack from a magic class also carries its flat M.DMG, so ASPD is worth more with it.
  const perSwing = dmg + (MAGIC_AUTO.includes(classKey) ? d.MDMG : 0);
  push('ASPD', d.ASPD, 0.01 * perSwing * basic * dmgW);
  if (d.MDMG && MAGIC_AUTO.includes(classKey)) push('MDMG', d.MDMG, (w.MATK || 0) * mdmgRatio(d, assume));
  // AGI pays out in whole extra skill uses per fight, so it is scored on cast counts when the
  // picked skills are known, and on the smooth curve otherwise.
  const sp = effectiveSpeed(d.AGI, assume.skills, assume.fightLen);
  if (d.AGI && sp) push('AGI', d.AGI, (100 * sp * (0.01 * dmg * (1 - basic) * dmgW + (w.SPEED || 0))) / d.AGI);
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
  const casts = [];
  for (const sk of (assume || {}).skills || []) {
    const c = castsPerFight(sk.cd, dA.AGI, assume.fightLen) - castsPerFight(sk.cd, dB.AGI, assume.fightLen);
    if (c) casts.push(`${c > 0 ? '+' : ''}${c} ${sk.n}`);
  }
  const thr = Math.max(1, Math.abs(vB) * SIDEGRADE_PCT);
  const verdict = !replaced.length ? VERDICTS.empty : delta >= thr ? VERDICTS.up : delta <= -thr ? VERDICTS.down : VERDICTS.side;
  return { item, verdict, delta, change, replaced, note: ok.note, casts };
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
