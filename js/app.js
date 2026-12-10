import { CLASSES, DEFAULT_WEIGHTS, DEFAULT_ASSUME, STAT_LABELS, BUILDS, FILL_LABELS, DMG_STAT } from './data.js';
import { encodeState, decodeState, discordBlock } from './share.js';
import { SKILLS } from './skills.js';
import { plan, why, FOCUS } from './planner.js';
import { parseList, parseSheet, baseFromSheet, sheetCheck, compare, bestInBag, stripAnsi, sumGear, derive, itemLine, skillSpeed, skillCooldown, resolveWeights, castsPerFight, nextCastAgi, avoidType } from './engine.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

const STORE = 'gear-envy.v1';
// Used when no stat line is pasted: roughly a fresh character, so CRIT/ASPD still get a sensible value.
const FALLBACK_BASE = { STR: 40, STA: 40, INT: 40, WIS: 40, DEX: 40, AGI: 40 };

const EXAMPLE = {
  cls: 'samurai',
  worn: `STR 48 | STA 77 | INT 13 | WIS 23 | DEX 35 | AGI 55 | HP 492 | ATK 67 | M.ATK 32 | DEF 189 | MDEF 58
2H: Fortifying Iron Katana of the Champion | ATK 19 | M.ATK 19 | STR +1 | STA +9 | INT +1 | WIS +1 | DEX +1 | AGI +1
Helm: Wooden Helm | DEF 1 | MDEF 1
Chest: Wooden Armor | DEF 1 | MDEF 1
Legs: Wooden Greaves | DEF 1 | MDEF 1`,
  eye: `2H: Fortifying Iron Katana of Strength | T3 common | ATK 19 | M.ATK 19 | STR +5 | STA +8
Helm: Insightful Mage's Cap of Precision | T5 common | DEF 31 | MDEF 46 | INT +14 | DEX +13
Chest: Stalwart Bronze Armor of Agility | T2 common | DEF 25 | MDEF 14 | AGI +3
Legs: Willful Silver Leggings of Fortitude | T3 common | DEF 31 | MDEF 46 | STA +5 | WIS +8
Legs: Sturdy Silver Leggings of Insight | T3 common | DEF 31 | MDEF 46 | INT +2
Weapon: Fortifying Iron Dagger (+8 STA) ATK 19`,
};

const defaultFills = () => Object.fromEntries(Object.entries(BUILDS).filter(([, b]) => b.fill).map(([k, b]) => [k, { ...b.fill }]));
const state = { weights: structuredClone(DEFAULT_WEIGHTS), fills: defaultFills(), assume: { ...DEFAULT_ASSUME }, last: null };
const build = () => ($('build').value in BUILDS ? $('build').value : 'auto');
const weightsNow = (classKey) => resolveWeights(classKey, build(), state.weights, state.fills[build()]);

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!s) return;
    if (s.cls in CLASSES) $('cls').value = s.cls;
    $('worn').value = s.worn || '';
    $('eye').value = s.eye || '';
    if (s.weights) state.weights = { ...structuredClone(DEFAULT_WEIGHTS), ...s.weights };
    if (s.assume) state.assume = { ...DEFAULT_ASSUME, ...s.assume };
    $('fight').value = state.assume.fightLen;
    if (s.fills) for (const k of Object.keys(state.fills)) state.fills[k] = { ...state.fills[k], ...(s.fills[k] || {}) };
    if (s.build in BUILDS) $('build').value = s.build;
    if (s.lvl) $('lvl').value = s.lvl;
    if (s.focus in FOCUS) $('focus').value = s.focus;
  } catch {
    // storage blocked (private mode, embedded frame): run without it
  }
}

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify({
      cls: $('cls').value, worn: $('worn').value, eye: $('eye').value,
      weights: state.weights, fills: state.fills, assume: state.assume, build: build(), lvl: $('lvl').value, focus: $('focus').value,
    }));
  } catch { /* see load() */ }
}

const CHIP_NAMES = { MATK: 'M.ATK', MDMG: 'M.DMG' };
const fmt = (n) => (n > 0 ? '+' : '') + (Math.abs(n) < 10 ? n.toFixed(1) : Math.round(n));

function chips(change) {
  const box = el('div', 'chips');
  for (const [k, v] of Object.entries(change)) {
    if (!v) continue;
    const name = k === 'AVOID' ? avoidType($('cls').value) : CHIP_NAMES[k] || k;
    const txt = k === 'SPEED' ? `skill speed ${v > 0 ? '+' : ''}${(v * 100).toFixed(1)}%` : `${name} ${v > 0 ? '+' : ''}${v}`;
    box.append(el('span', `chip ${v > 0 ? 'pos' : 'neg'}`, txt));
  }
  return box;
}

function card(r, onWear) {
  const c = el('div', `card ${r.verdict.key}`);
  const head = el('div', 'card-head');
  const v = el('span', 'verdict', r.verdict.label);
  v.append(el('small', null, r.verdict.plain));
  head.append(v);
  if (r.delta != null) head.append(el('span', 'delta', `${fmt(r.delta)} pts`));
  c.append(head, el('div', 'iname', r.item.name));

  const bits = [r.item.slot + (r.item.twoHanded ? ' (2H)' : '')];
  const grade = [r.item.tier ? `T${r.item.tier}` : '', r.item.rarity || ''].filter(Boolean).join(' ');
  if (grade) bits.push(grade);
  if (r.item.highRoll) bits.push('★ high roll');
  if (r.item.baseFromTable) bits.push('base stats from guide table');
  if (r.replaced && r.replaced.length) bits.push('replaces ' + r.replaced.map((g) => g.name).join(' + '));
  if (r.reason) bits.push(r.reason);
  if (r.casts && r.casts.length) bits.push(r.casts.join(', ') + ' per fight');
  if (r.note) bits.push(r.note);
  c.append(el('div', 'meta', bits.join(' · ')));
  if (r.change) c.append(chips(r.change));

  if (r.verdict.key !== 'no') {
    const row = el('div', 'row');
    const b = el('button', 'ghost small', 'I put this on');
    b.type = 'button';
    b.addEventListener('click', () => onWear(r.item));
    row.append(b);
    c.append(row);
  }
  return c;
}

const SLOT_WORDS = {
  'Main Hand': ['weapon:', 'two-handed:', '2h:', 'main hand:'], Offhand: ['shield:', 'offhand:'],
  Helm: ['helm:', 'head:'], Chest: ['chest:', 'body:'], Legs: ['legs:'], Necklace: ['necklace:'], Ring: ['ring:'],
};

function sheetLine(base, gear) {
  const t = sumGear(base, gear), d = derive(t);
  return `STR ${t.STR} | STA ${t.STA} | INT ${t.INT} | WIS ${t.WIS} | DEX ${t.DEX} | AGI ${t.AGI} | HP ${d.HP} | ATK ${d.ATK} | M.ATK ${d.MATK} | DEF ${d.DEF} | MDEF ${d.MDEF}`;
}

function wear(item) {
  const text = $('worn').value;
  const sheet = parseSheet(text);
  const base = sheet ? baseFromSheet(sheet, parseList(text).items) : null;

  const drop = [...SLOT_WORDS[item.slot] || []];
  if (item.twoHanded) drop.push(...SLOT_WORDS.Offhand);
  const lines = text.split('\n').filter((l) => l.trim() && !drop.some((w) => stripAnsi(l).trim().toLowerCase().startsWith(w)));
  const prefix = item.twoHanded ? '2H' : { 'Main Hand': 'Weapon', Offhand: 'Shield' }[item.slot] || item.slot;
  lines.push(`${prefix}: ${itemLine(item)}`);

  // Rewrite the stat line for the new loadout so it stays exact.
  if (base) {
    const i = lines.findIndex((l) => parseSheet(l));
    const line = sheetLine(base, parseList(lines.join('\n')).items);
    if (i >= 0) lines[i] = line; else lines.unshift(line);
  }
  $('worn').value = lines.join('\n');
  run();
}

function run() {
  renderSkills();
  const classKey = $('cls').value;
  const status = $('status'), cards = $('cards'), best = $('best');
  status.replaceChildren(); cards.replaceChildren(); best.replaceChildren();

  const worn = parseList($('worn').value);
  const eye = parseList($('eye').value);
  const sheet = parseSheet($('worn').value);

  let base;
  if (sheet) {
    base = baseFromSheet(sheet, worn.items);
    const off = sheetCheck(sheet, base, worn.items);
    if (off.length) {
      status.append(el('p', 'warn', 'Your stat line doesn\'t match the worn items (' +
        off.map((o) => `${o.stat} sheet ${o.sheet} vs ${o.calc}`).join(', ') +
        '). A worn item is probably missing or mistyped, or this class uses a different formula.'));
    } else {
      status.append(el('p', 'ok', `Stat line matches your ${worn.items.length} worn item${worn.items.length === 1 ? '' : 's'}.`));
    }
  } else {
    base = FALLBACK_BASE;
    if ($('worn').value.trim()) status.append(el('p', 'warn', 'No stat line found, so totals are estimated. Paste the STR | STA | ... line from your gear view for exact numbers.'));
  }
  const skipped = [...worn.skipped, ...eye.skipped].filter((s) => !/\bSTR\s+\d+\b.*\bSTA\s+\d+/.test(s));
  if (skipped.length) status.append(el('p', 'warn', `Couldn't read ${skipped.length} line${skipped.length === 1 ? '' : 's'}: ${skipped.slice(0, 3).join(' / ')}${skipped.length > 3 ? ' ...' : ''}`));

  // AGI is scored on extra uses of the skills the planner picked for you.
  const picked = [...(state.plan?.picks || []), state.plan?.third].filter(Boolean).map((r) => ({ n: r.skill.n, cd: r.skill.cd }));
  const u = state.plan?.ult?.skill;
  const ult = u && u.hit ? { hit: u.hit, dot: u.dot || 0, hits: u.hits || 1 } : null;
  const ctx = { base, gear: worn.items, classKey, weights: weightsNow(classKey), assume: { ...state.assume, skills: picked, ult } };
  state.last = { classKey, results: [], swaps: [] };
  save();

  if (!eye.items.length) {
    cards.append(el('div', 'empty', 'Paste some gear in box 3 to see if you should want it.'));
    return;
  }

  const order = { up: 0, side: 1, down: 2, no: 3 };
  const results = eye.items.map((it) => compare(ctx, it))
    .sort((a, b) => order[a.verdict.key] - order[b.verdict.key] || (b.delta || 0) - (a.delta || 0));
  for (const r of results) cards.append(card(r, wear));

  const bb = bestInBag(ctx, eye.items);
  best.className = 'best';
  best.append(el('h3', null, `Best loadout for ${CLASSES[classKey].name}${build() === 'auto' ? '' : ` (${BUILDS[build()].label} build)`}`));
  if (!bb.swaps.length) best.append(el('p', 'meta', 'Nothing here beats what you have on.'));
  else {
    const ol = el('ol');
    for (const s of bb.swaps) ol.append(el('li', null, `${s.item.slot}: ${s.item.name} (${fmt(s.delta)} pts)`));
    best.append(ol);
  }
  state.last = { classKey, build: build(), results, swaps: bb.swaps };
}


function numBox(labelText, val, step, min, onChange) {
  const lab = el('label', null, labelText);
  const inp = el('input');
  Object.assign(inp, { type: 'number', step, min, value: val });
  inp.addEventListener('input', () => onChange(Math.max(+min, parseFloat(inp.value) || 0)));
  lab.append(inp);
  return lab;
}

function renderWeights() {
  const classKey = $('cls').value, cls = CLASSES[classKey], b = build();
  const box = $('weights');
  const grid = el('div', 'wgrid');
  const tail = 'CRIT and ASPD are worked out from your damage stat, AGI from skill speed, and AVOID (1% dodge/parry per point) from your HP.';
  if (b === 'auto') {
    const role = cls.role;
    box.replaceChildren(el('p', 'hint', `Points per 1 of each stat for the ${role} role (all ${role} classes share these). ${tail}`));
    const w = state.weights[role];
    for (const k of Object.keys(DEFAULT_WEIGHTS[role])) grid.append(numBox(STAT_LABELS[k] || k, w[k], '0.01', '0', (v) => { w[k] = v; run(); }));
  } else {
    const f = state.fills[b];
    const dmg = (DMG_STAT[classKey] || 'ATK') === 'MATK' ? 'M.ATK' : 'ATK';
    const mainLine = el('p', 'hint');
    const showMain = () => { mainLine.textContent = `${BUILDS[b].label} build: ${cls.main} (your main stat) gets +${weightsNow(classKey).MAIN.toFixed(2)} per point so it stays first. The rest fill in by these weights (shared by every class on this build). ${tail}`; };
    showMain();
    box.replaceChildren(mainLine);
    for (const k of Object.keys(f)) {
      const label = k === 'DMG' ? `${FILL_LABELS.DMG} (${dmg})` : FILL_LABELS[k] || k;
      grid.append(numBox(label, f[k], '0.01', '0', (v) => { f[k] = v; showMain(); run(); }));
    }
  }
  grid.append(numBox('Crit damage x', state.assume.critMult, '0.05', '1', (v) => { state.assume.critMult = v; run(); }));
  box.append(grid);
}

const level = () => Math.min(99, Math.max(1, parseInt($('lvl').value, 10) || 1));
const fightLen = () => Math.min(600, Math.max(10, parseInt($('fight').value, 10) || DEFAULT_ASSUME.fightLen));

function renderSkills() {
  const classKey = $('cls').value, lv = level(), focus = $('focus').value;
  const sheet = parseSheet($('worn').value);
  const agi = sheet ? sheet.AGI : 0;
  const T = fightLen();
  const p = plan(classKey, lv, focus, agi, T);
  state.plan = p;
  $('skillsTitle').textContent = `Skills for ${CLASSES[classKey].name} (${p.role === 'dps' ? 'DPS' : p.role})`;

  const slots = el('div', 'slots');
  const slot = (cmd, r, ult) => {
    const b = el('div', 'slot' + (ult ? ' ult' : ''));
    b.append(el('div', 'cmd', cmd));
    if (!r) { b.append(el('div', 'meta', ult ? 'Ultimates unlock at level 25.' : 'Nothing unlocked yet.')); return b; }
    b.append(el('div', 'sname', r.skill.n), el('div', 'meta', why(r) || '—'));
    if (!r.skill.ult) {
      const n = castsPerFight(r.skill.cd, agi, T), nx = nextCastAgi(r.skill.cd, agi, T);
      b.append(el('div', 'meta uses', `${n} uses per ${T}s fight` + (nx ? ` · ${nx.casts} at AGI ${nx.agi}` : '')));
    }
    if (r.skill.note) b.append(el('div', 'meta', r.skill.note));
    if (r.skill.warn) b.append(el('div', 'warnline', 'Has a downside the score ignores: read the note.'));
    return b;
  };
  slots.append(slot('!skill1', p.picks[0]), slot('!skill2', p.picks[1]));
  if (p.third) slots.append(slot('!skill3', p.third));
  slots.append(slot('!ultimate', p.ult, true));
  const box = $('loadout');
  box.replaceChildren(slots);
  box.append(el('p', 'hint', agi
    ? `AGI ${agi}: skills come back ${(skillSpeed(agi) * 100).toFixed(1)}% faster (cooldown ÷ ${(1 + skillSpeed(agi)).toFixed(3)}). Ultimates aren't affected.`
    : 'Paste your stat line in box 2 to see cooldowns with your AGI.'));
  if (p.extraNote && !p.third) box.append(el('p', 'hint', `${p.extraNote} (not unlocked yet).`));

  const picked = new Set([...p.picks, p.third, p.ult].filter(Boolean).map((r) => r.skill));
  const table = el('table');
  const head = el('tr');
  for (const h of ['Skill', 'Lv', 'CD', 'Uses', 'Score', 'What it does for you']) head.append(el('th', null, h));
  table.append(head);
  const rows = [...p.skills, ...p.ults];
  for (const s of SKILLS[classKey].filter((x) => x.lv > lv)) rows.push({ skill: s, locked: true });
  for (const r of rows) {
    const tr = el('tr', r.locked ? 'locked' : picked.has(r.skill) ? 'picked' : '');
    tr.append(
      el('td', null, r.skill.n + (r.skill.ult ? ' (ult)' : '')),
      el('td', 'num', String(r.skill.lv)),
      el('td', 'num', r.skill.ult ? 'once' : agi ? `${skillCooldown(r.skill.cd, agi).toFixed(2)}s (${r.skill.cd})` : `${r.skill.cd}s`),
      el('td', 'num', r.skill.ult ? '1' : String(castsPerFight(r.skill.cd, agi, T))),
      el('td', 'num', r.locked ? '—' : r.total.toFixed(0)),
      el('td', null, r.locked ? `unlocks at level ${r.skill.lv}` : [why(r), r.skill.note].filter(Boolean).join(' · ')),
    );
    table.append(tr);
  }
  $('skillList').replaceChildren(table);
}

async function copyText(text, msg) {
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    // Clipboard API refused (http, iframe without permission): fall back to a selected textarea.
    const ta = el('textarea');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
  }
  $('copied').textContent = ok ? msg : 'Copy failed. Your browser blocked the clipboard.';
  setTimeout(() => { $('copied').textContent = ''; }, 2500);
}

const isDefault = () => JSON.stringify(state.weights) === JSON.stringify(DEFAULT_WEIGHTS) &&
  JSON.stringify(state.fills) === JSON.stringify(defaultFills()) &&
  JSON.stringify(state.assume) === JSON.stringify(DEFAULT_ASSUME);

async function shareLink() {
  const hash = await encodeState({
    cls: $('cls').value, worn: $('worn').value, eye: $('eye').value, lvl: level(), focus: $('focus').value, build: build(),
    ...(isDefault() ? {} : { weights: state.weights, fills: state.fills, assume: state.assume }),
  });
  return location.origin + location.pathname + '#' + hash;
}

async function applyHash() {
  const s = await decodeState(location.hash);
  if (!s) return false;
  if (s.cls in CLASSES) $('cls').value = s.cls;
  $('worn').value = s.worn;
  $('eye').value = s.eye;
  if (s.weights) state.weights = { ...structuredClone(DEFAULT_WEIGHTS), ...s.weights };
  if (s.assume) state.assume = { ...DEFAULT_ASSUME, ...s.assume };
  $('fight').value = state.assume.fightLen;
  if (s.fills) for (const k of Object.keys(state.fills)) state.fills[k] = { ...state.fills[k], ...(s.fills[k] || {}) };
  if (s.build in BUILDS) $('build').value = s.build;
  if (s.lvl) $('lvl').value = s.lvl;
  if (s.focus in FOCUS) $('focus').value = s.focus;
  return true;
}

const THEMES = ['auto', 'light', 'dark'];
const THEME_KEY = 'gear-envy.theme';

function currentTheme() {
  const t = document.documentElement.dataset.theme;
  return t === 'light' || t === 'dark' ? t : 'auto';
}

function setTheme(t) {
  if (t === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  try {
    if (t === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t);
  } catch { /* storage blocked: the choice lasts until reload */ }
  const b = $('themeBtn');
  b.textContent = `Theme: ${t[0].toUpperCase()}${t.slice(1)}`;
  b.setAttribute('aria-label', `Colour theme: ${t}. Click to change.`);
}

function init() {
  setTheme(currentTheme());
  $('themeBtn').addEventListener('click', () => setTheme(THEMES[(THEMES.indexOf(currentTheme()) + 1) % THEMES.length]));
  for (const [k, c] of Object.entries(CLASSES)) {
    const o = el('option', null, `${c.name} (${c.code})`);
    o.value = k;
    $('cls').append(o);
  }
  $('cls').value = 'samurai';
  for (const [k, b] of Object.entries(BUILDS)) {
    const o = el('option', null, b.label);
    o.value = k;
    $('build').append(o);
  }
  for (const [k, f] of Object.entries(FOCUS)) {
    const o = el('option', null, f.label);
    o.value = k;
    $('focus').append(o);
  }
  load();
  for (const id of ['cls', 'worn', 'eye']) $(id).addEventListener('input', run);
  $('cls').addEventListener('change', renderWeights);
  $('build').addEventListener('change', () => {
    const f = BUILDS[build()].focus;
    $('focus').value = f || 'balanced';
    renderWeights();
    renderSkills();
    run();
  });
  $('fight').addEventListener('input', () => { state.assume.fightLen = fightLen(); run(); });
  for (const id of ['lvl', 'focus']) $(id).addEventListener('input', run);
  $('resetW').addEventListener('click', () => {
    state.weights = structuredClone(DEFAULT_WEIGHTS);
    state.fills = defaultFills();
    state.assume = { ...DEFAULT_ASSUME };
    $('fight').value = state.assume.fightLen;
    renderWeights();
    run();
  });
  renderWeights();
  $('example').addEventListener('click', () => {
    $('cls').value = EXAMPLE.cls; $('worn').value = EXAMPLE.worn; $('eye').value = EXAMPLE.eye;
    renderWeights();
    renderSkills();
    run();
  });
  $('clear').addEventListener('click', () => { $('worn').value = ''; $('eye').value = ''; run(); });
  $('shareBtn').addEventListener('click', async () => copyText(await shareLink(), 'Link copied. Anyone who opens it sees this exact comparison.'));
  $('discordBtn').addEventListener('click', async () => {
    const r = state.last;
    if (!r || !r.results.length) { $('copied').textContent = 'Nothing to copy yet.'; return; }
    copyText(discordBlock(r.classKey, r.results, r.swaps, await shareLink(), state.plan, r.build === 'auto' ? '' : BUILDS[r.build].label), 'Copied. Paste it into Discord.');
  });
  window.addEventListener('hashchange', async () => { if (await applyHash()) { renderWeights(); run(); renderSkills(); } });
  applyHash().then((fromLink) => { if (fromLink) renderWeights(); run(); renderSkills(); });
}

init();
