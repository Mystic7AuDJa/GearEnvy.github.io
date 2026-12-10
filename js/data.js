// Game tables for the SevenSins !raid minigame.
// Class, equipment and skill rules come from TidusZecht's raid guide (edited Nov 30 2026)
// and Belthesar's raid tools.

export const CLASSES = {
  bard:       { name: 'Bard',       code: 'BRD', role: 'healer', main: 'WIS' },
  blackMage:  { name: 'Black Mage', code: 'BLM', role: 'caster', main: 'INT' },
  chemist:    { name: 'Chemist',    code: 'CHE', role: 'healer', main: 'WIS' },
  dragoon:    { name: 'Dragoon',    code: 'DRG', role: 'tank',   main: 'STA' },
  freelancer: { name: 'Freelancer', code: 'FRL', role: 'melee',  main: 'STR' },
  knight:     { name: 'Knight',     code: 'KNI', role: 'tank',   main: 'STA' },
  ninja:      { name: 'Ninja',      code: 'NIN', role: 'melee',  main: 'STR' },
  ranger:     { name: 'Ranger',     code: 'RNG', role: 'ranged', main: 'DEX' },
  samurai:    { name: 'Samurai',    code: 'SAM', role: 'tank',   main: 'STA' },
  whiteMage:  { name: 'White Mage', code: 'WHM', role: 'healer', main: 'WIS' },
};

const PLATE = ['samurai', 'ranger', 'chemist', 'knight', 'dragoon', 'ninja', 'freelancer'];
const ALL = Object.keys(CLASSES);

// base type word -> slot + who can use it. `materials` grants extra classes for that material only.
// Raid guide (Nov 30 2026): only Daggers and Swords are one-handed.
export const ITEM_TYPES = {
  rod:      { slot: 'Main Hand', jobs: ['blackMage'], twoHanded: true },
  dagger:   { slot: 'Main Hand', jobs: ['blackMage', 'chemist', 'ninja'] },
  staff:    { slot: 'Main Hand', jobs: ['whiteMage'], twoHanded: true },
  harp:     { slot: 'Main Hand', jobs: ['bard'], twoHanded: true },
  katana:   { slot: 'Main Hand', jobs: ['samurai'], twoHanded: true },
  sword:    { slot: 'Main Hand', jobs: ['knight', 'ninja', 'freelancer'] },
  bow:      { slot: 'Main Hand', jobs: ['ranger'], twoHanded: true },
  spear:    { slot: 'Main Hand', jobs: ['dragoon'], twoHanded: true },
  shield:   { slot: 'Offhand', jobs: ['knight', 'freelancer'], materials: { wooden: ['blackMage', 'whiteMage'], bronze: ['blackMage', 'whiteMage', 'chemist'] } },
  helm:     { slot: 'Helm', jobs: PLATE, kind: 'plate', piece: 0 },
  cap:      { slot: 'Helm', jobs: ALL, kind: 'cloth', piece: 0 },
  armor:    { slot: 'Chest', jobs: PLATE, kind: 'plate', piece: 1 },
  robe:     { slot: 'Chest', jobs: ALL, kind: 'cloth', piece: 1 },
  leggings: { slot: 'Legs', jobs: ALL, kind: 'cloth', piece: 2 },
  greaves:  { slot: 'Legs', jobs: PLATE, kind: 'plate', piece: 2 },
};

// Material base values from the raid guide, used when a pasted line leaves them out.
// Prefixes can add to these (a Stalwart Bronze Armor shows DEF 25 vs the table's 20).
export const WEAPON_BASE = {
  wooden: 9, bronze: 15, iron: 19, steel: 25, silver: 33, mythril: 44, orichalcum: 61, adamantite: 75,
};
// [helm, armor, greaves] as [DEF, MDEF]. Silver greaves are cut off in the guide; assumed equal to armor.
export const PLATE_BASE = {
  wooden: [[1, 1], [1, 1], [1, 1]],
  bronze: [[10, 7], [20, 14], [20, 14]],
  iron: [[20, 14], [39, 26], [39, 26]],
  steel: [[29, 20], [58, 39], [58, 39]],
  silver: [[39, 26], [76, 51], [76, 51]],
  mythril: [[48, 32], [95, 64], [95, 64]],
  orichalcum: [[58, 39], [114, 76], [114, 76]],
  adamantite: [[67, 45], [133, 89], [133, 89]],
  crystal: [[83, 58], [167, 117], [167, 117]],
};
// [cap, robe, leggings]
export const CLOTH_BASE = {
  cotton: [[1, 1], [1, 1], [1, 1]],
  silk: [[9, 12], [16, 24], [16, 24]],
  silver: [[16, 24], [31, 46], [31, 46]],
  mythril: [[25, 36], [46, 69], [46, 69]],
  "mage's": [[31, 46], [62, 92], [62, 92]],
  mage: [[31, 46], [62, 92], [62, 92]],
  wizard: [[39, 57], [77, 115], [77, 115]],
  "wizard's": [[39, 57], [77, 115], [77, 115]],
  luminous: [[46, 69], [92, 137], [92, 137]],
  sage: [[54, 80], [107, 160], [107, 160]],
  "sage's": [[54, 80], [107, 160], [107, 160]],
  lord: [[70, 100], [140, 200], [140, 200]],
  "lord's": [[70, 100], [140, 200], [140, 200]],
};
export const SHIELD_BASE = {
  wooden: [1, 1], bronze: [10, 7], iron: [20, 14], steel: [29, 20], silver: [39, 26],
  mythril: [48, 32], orichalcum: [58, 39], adamantite: [67, 45], crystal: [83, 58],
};

// Built-in avoidance per class (raid guide) and which one the AVOID stat adds to: parry for
// Samurai, block for Knight, dodge for everyone else. Each is a separate roll against normal
// attacks; boss casts can't be avoided this way.
export const CLASS_AVOID = {
  dragoon:    { type: 'dodge', dodge: 25, parry: 10 },
  knight:     { type: 'block', block: 25, dodge: 5, parry: 5 },
  samurai:    { type: 'parry', parry: 25, dodge: 10 },
  ranger:     { type: 'dodge', dodge: 10 },
  freelancer: { type: 'dodge', dodge: 5, parry: 5 },
  ninja:      { type: 'dodge', dodge: 5, parry: 5 },
  bard:       { type: 'dodge' },
  blackMage:  { type: 'dodge' },
  chemist:    { type: 'dodge' },
  whiteMage:  { type: 'dodge' },
};

export const SLOTS = ['Main Hand', 'Offhand', 'Helm', 'Chest', 'Legs', 'Necklace', 'Ring'];

// How much one point of each derived stat is worth, per role. Guesses; editable in the app.
// Tank numbers make 1 STA (6 HP + 2 DEF) come out near 1.0.
// SPEED is per 1% skill speed on top of the damage it adds (support skills cycling faster).
export const DEFAULT_WEIGHTS = {
  tank:   { ATK: 0.6, MATK: 0,   DEF: 0.3,  MDEF: 0.3, HP: 0.07, WIS: 0,   DEX: 0.1, SPEED: 0.3 },
  melee:  { ATK: 1.0, MATK: 0,   DEF: 0.15, MDEF: 0.15, HP: 0.03, WIS: 0,  DEX: 0.1, SPEED: 0 },
  ranged: { ATK: 1.0, MATK: 0,   DEF: 0.15, MDEF: 0.15, HP: 0.03, WIS: 0,  DEX: 0.1, SPEED: 0 },
  caster: { ATK: 0,   MATK: 1.0, DEF: 0.15, MDEF: 0.2, HP: 0.03, WIS: 0,   DEX: 0.1, SPEED: 0 },
  healer: { ATK: 0,   MATK: 0.3, DEF: 0.15, MDEF: 0.2, HP: 0.04, WIS: 0.6, DEX: 0.1, SPEED: 0.8 },
};

// aspdShare: part of your damage that comes from basic attacks; ASPD only speeds those up.
// The rest is skills, which AGI speeds up.
// Builds: fill-in weights per point, after the class's main stat. DMG goes to the class's damage
// stat (M.ATK for Black and White Mage, ATK for everyone else). The main stat gets a bonus worked
// out per class so one point of it always beats one point of anything else (engine.resolveWeights).
export const BUILDS = {
  auto:    { label: 'Auto (by class)' },
  tank:    { label: 'Tank',         focus: 'survival', fill: { DMG: 0.3, DEF: 0.4,  MDEF: 0.4,  HP: 0.09, WIS: 0,   DEX: 0.05, SPEED: 0.3 } },
  healer:  { label: 'Healer',       focus: 'healer',   fill: { DMG: 0.1, DEF: 0.15, MDEF: 0.25, HP: 0.05, WIS: 0.4, DEX: 0.05, SPEED: 1.0 } },
  bruiser: { label: 'Bruiser',      focus: 'balanced', fill: { DMG: 0.8, DEF: 0.25, MDEF: 0.25, HP: 0.05, WIS: 0,   DEX: 0.1,  SPEED: 0.2 } },
  glass:   { label: 'Glass Cannon', focus: 'damage',   fill: { DMG: 1.2, DEF: 0.03, MDEF: 0.03, HP: 0.01, WIS: 0,   DEX: 0.15, SPEED: 0 } },
  support: { label: 'Support',      focus: 'support',  fill: { DMG: 0.3, DEF: 0.15, MDEF: 0.2,  HP: 0.04, WIS: 0.3, DEX: 0.1,  SPEED: 1.2 } },
};
export const FILL_LABELS = { DMG: 'Damage stat', DEF: 'DEF', MDEF: 'MDEF', HP: 'HP', WIS: 'WIS (raw)', DEX: 'DEX', SPEED: 'Skill speed (per 1%)' };
export const DMG_STAT = { blackMage: 'MATK', whiteMage: 'MATK' }; // everyone else: ATK
// Classes whose basic attacks are magic: M.DMG adds flat damage to each of their basic attacks and
// to each hit of their ultimate. Everyone else gets nothing from M.DMG. ASPD doesn't speed up these
// casters' attacks, so it's worth nothing to them.
export const MAGIC_AUTO = ['blackMage', 'whiteMage'];
export const MAIN_MARGIN = 0.25; // main stat stays at least this far ahead per point

// fightLen: raids run up to 2 minutes, and later rounds go close to the timer.
// normalShare: part of boss damage that is normal attacks (the part dodge/parry/block can stop).
// basicEvery: seconds between your basic attacks before ASPD (not in the guide).
export const DEFAULT_ASSUME = { critMult: 1.5, aspdShare: 0.5, fightLen: 120, normalShare: 0.5, basicEvery: 3 };

export const STAT_LABELS = {
  ATK: 'ATK', MATK: 'M.ATK', MDMG: 'M.DMG', DEF: 'DEF', MDEF: 'MDEF', HP: 'HP',
  WIS: 'WIS (raw)', DEX: 'DEX', SPEED: 'Skill speed (per 1%)', AVOID: 'AVOID', CRIT: 'CRIT', ASPD: 'ASPD',
};
