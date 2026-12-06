// Game tables for the SevenSins !raid minigame.
// Class/equipment rules come from TidusZecht's raid guide and Belthesar's raid tools.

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
export const ITEM_TYPES = {
  rod:      { slot: 'Main Hand', jobs: ['blackMage'] },
  dagger:   { slot: 'Main Hand', jobs: ['blackMage', 'chemist', 'ninja'] },
  staff:    { slot: 'Main Hand', jobs: ['whiteMage'] },
  harp:     { slot: 'Main Hand', jobs: ['bard'] },
  katana:   { slot: 'Main Hand', jobs: ['samurai'], twoHanded: true },
  sword:    { slot: 'Main Hand', jobs: ['knight', 'ninja', 'freelancer'] },
  bow:      { slot: 'Main Hand', jobs: ['ranger'] },
  spear:    { slot: 'Main Hand', jobs: ['dragoon'] },
  shield:   { slot: 'Offhand', jobs: ['knight', 'freelancer'], materials: { wooden: ['blackMage', 'whiteMage'], bronze: ['blackMage', 'whiteMage'] } },
  helm:     { slot: 'Helm', jobs: PLATE },
  cap:      { slot: 'Helm', jobs: ALL },
  armor:    { slot: 'Chest', jobs: PLATE },
  robe:     { slot: 'Chest', jobs: ALL },
  leggings: { slot: 'Legs', jobs: ALL },
  greaves:  { slot: 'Legs', jobs: PLATE },
};

export const SLOTS = ['Main Hand', 'Offhand', 'Helm', 'Chest', 'Legs', 'Necklace', 'Ring'];

// How much one point of each derived stat is worth, per role. Guesses; editable in the app.
// Tank numbers make 1 STA (6 HP + 2 DEF) come out near 1.0.
export const DEFAULT_WEIGHTS = {
  tank:   { ATK: 0.6, MATK: 0,   MDMG: 0,    DEF: 0.3,  MDEF: 0.3, HP: 0.07, WIS: 0,   DEX: 0.1, AGI: 0.1, DODGE: 0.5 },
  melee:  { ATK: 1.0, MATK: 0,   MDMG: 0,    DEF: 0.15, MDEF: 0.15, HP: 0.03, WIS: 0,  DEX: 0.1, AGI: 0.1, DODGE: 0.3 },
  ranged: { ATK: 1.0, MATK: 0,   MDMG: 0,    DEF: 0.15, MDEF: 0.15, HP: 0.03, WIS: 0,  DEX: 0.1, AGI: 0.1, DODGE: 0.3 },
  caster: { ATK: 0,   MATK: 1.0, MDMG: 0.67, DEF: 0.15, MDEF: 0.2, HP: 0.03, WIS: 0,   DEX: 0.1, AGI: 0.1, DODGE: 0.3 },
  healer: { ATK: 0,   MATK: 0.3, MDMG: 0.2,  DEF: 0.15, MDEF: 0.2, HP: 0.04, WIS: 0.6, DEX: 0.1, AGI: 0.1, DODGE: 0.3 },
};

export const DEFAULT_ASSUME = { critMult: 1.5 };

export const STAT_LABELS = {
  ATK: 'ATK', MATK: 'M.ATK', MDMG: 'M.DMG', DEF: 'DEF', MDEF: 'MDEF', HP: 'HP',
  WIS: 'WIS (raw)', DEX: 'DEX', AGI: 'AGI', DODGE: 'DODGE', CRIT: 'CRIT', ASPD: 'ASPD',
};
