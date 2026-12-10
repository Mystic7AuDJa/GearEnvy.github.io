// Skills from TidusZecht's raid guide (edited Nov 30 2026). Numbers are the guide's.
//
// Fields (all optional except n, lv):
//   cd       cooldown in s (ultimates: once per battle)
//   hit      direct damage, total % of weapon (multiplier x hits)
//   hits     number of hits, where it matters (M.DMG adds once per ultimate hit)
//   dot      damage over time, total % (per tick x ticks; ticks every 3s)
//   ign      ignores defense            low   +% when boss is under 50% HP
//   crit     extra crit chance on this skill (%), alwaysCrit
//   dur      buff/debuff length in s
//   pDmg     party damage +%           pAspd party attack speed +%    pCrit party crit +%
//   takenUp  boss takes +% damage      bossDown boss deals -% damage
//   pDR      party damage taken -%     pDRn  vs normal attacks only    pDRc  vs casts only
//   sDR      own damage taken -%       sAvoid own dodge/parry/block +% (100 = "dodges next attack")
//   sCrit    own crit +%               next  [count, %] next damage skills boosted
//   heal     healing power % (one target)        healAll healing power % to each party member
//   hp       max HP % healed (one target)        hpAll   max HP % healed to each party member
//   shieldAll  shield, max HP % on each party member     selfHp  max HP % healed on yourself
//   threat   +% threat            manual  [points, note] for effects that don't reduce to numbers
//   warn     has a downside the score can't capture; shown as a warning
//
// "Dodges the next N normal attacks" is written as sAvoid 100 for N x BOSS_SWING seconds.

const SWING = 3; // assumed seconds between boss normal attacks
const next = (n) => n * SWING;

export const SKILLS = {
  bard: [
    { n: 'Ballad', lv: 5, cd: 12, heal: 100, note: 'split across the party' },
    { n: 'Haste Song', lv: 10, cd: 24, pAspd: 30, dur: 9 },
    { n: 'Protect Song', lv: 15, cd: 12, pDRn: 20, dur: 6, hp: 18, note: '3% max HP every 3s to a tank, healer and DPS' },
    { n: 'Minuet', lv: 20, cd: 12, pDmg: 7, dur: 6, note: '+10% physical damage (counted as 7% of all party damage)' },
    { n: 'Hastega', lv: 25, ult: true, pAspd: 50, dur: 9 },
    { n: 'Lullaby', lv: 30, cd: 12, bossDown: 3, dur: 6 },
    { n: 'Dissonance', lv: 35, cd: 12, dot: 60 },
    { n: 'Shell Song', lv: 40, cd: 12, pDRc: 20, dur: 6 },
    { n: "Mage's Ballad", lv: 45, cd: 12, pDmg: 3, dur: 6, note: '+10% magic damage (counted as 3% of all party damage)' },
    { n: 'Swan Song', lv: 50, ult: true, pDmg: 30, dur: 18 },
    { n: 'Requiem', lv: 60, cd: 12, hpAll: 4, manual: [15, '+30% healing received for 6s'] },
    { n: 'Crescendo', lv: 70, ult: true, pDmg: 25, dur: 24, note: '10% rising to 40% (average 25%)' },
    { n: 'Finale', lv: 80, cd: 12, hit: 640, low: 100 },
    { n: 'Encore', lv: 90, ult: true, manual: [120, 'repeats the last 3 party ultimates at half strength'] },
  ],
  blackMage: [
    { n: 'Fire', lv: 5, cd: 6, hit: 140 },
    { n: 'Blizzard', lv: 10, cd: 6, hit: 250, bossDown: 3, dur: 3 },
    { n: 'Thunder', lv: 15, cd: 12, hit: 240 },
    { n: 'Drain', lv: 20, cd: 9, hit: 150, selfHp: 3, note: 'heals 100% of damage dealt' },
    { n: 'Flare', lv: 25, ult: true, hit: 3500, hits: 1, ign: true },
    { n: 'Bio', lv: 30, cd: 6, hit: 200, dot: 150, takenUp: 3, dur: 9 },
    { n: 'Blizzaga', lv: 35, cd: 9, hit: 450, bossDown: 3, dur: 6 },
    { n: 'Firaga', lv: 40, cd: 9, hit: 600 },
    { n: 'Thundaga', lv: 45, cd: 12, hit: 360 },
    { n: 'Meteor', lv: 50, ult: true, hit: 6000, hits: 4, dot: 750 },
    { n: 'Quakega', lv: 60, cd: 12, hit: 500, dot: 180 },
    { n: 'Ultima', lv: 70, ult: true, hit: 13000, hits: 1, ign: true },
    { n: 'Stop', lv: 80, cd: 30, pDRn: 100, dur: 6, note: 'boss makes no normal attacks' },
    { n: 'Apocalypse', lv: 96, ult: true, hit: 26400, hits: 3, ign: true, note: '8800% fire, cold and lightning' },
  ],
  chemist: [
    { n: 'Potion', lv: 5, cd: 6, heal: 250, hp: 6 },
    { n: 'Hi-Potion', lv: 15, cd: 6, heal: 400 },
    { n: 'Phoenix Down', lv: 20, cd: 9, manual: [10, 'revives one ally at 15% HP'] },
    { n: 'Elixir', lv: 25, ult: true, hpAll: 60 },
    { n: 'Bomb', lv: 30, cd: 6, hit: 500 },
    { n: 'Remedy', lv: 35, cd: 6, hp: 10, manual: [5, 'cures ailments on 3+ allies'], note: 'shield (10% max HP) goes on the most injured ally only' },
    { n: 'X-Potion', lv: 40, cd: 12, hp: 100 },
    { n: 'Acid Flask', lv: 45, cd: 12, hit: 300, dot: 300, bossDown: 3, dur: 9 },
    { n: 'Megalixir', lv: 50, ult: true, hpAll: 100 },
    { n: 'Bouncing Bomb', lv: 60, cd: 12, hit: 400 },
    { n: 'Phoenix Pinion', lv: 70, ult: true, hit: 7500, hpAll: 12, manual: [40, 'revives the dead at 30% HP'] },
    { n: 'Hero Drink', lv: 80, cd: 12, pDmg: 7, pAspd: 7, dur: 6 },
    { n: 'Cactuar', lv: 96, ult: true, hit: 20000, takenUp: 3, dur: 9 },
  ],
  dragoon: [
    { n: 'Lance Thrust', lv: 5, cd: 6, hit: 150, sAvoid: 20, dur: 6 },
    { n: 'High Jump', lv: 10, cd: 12, hit: 200, sAvoid: 100, dur: next(1) },
    { n: 'Lancet', lv: 15, cd: 9, hit: 200, selfHp: 15 },
    { n: 'Dragon Crest', lv: 20, cd: 12, pCrit: 7, dur: 6 },
    { n: 'Super Jump', lv: 25, ult: true, hit: 250, manual: [60, 'party untargetable until the boss casts'] },
    { n: 'Life Surge', lv: 30, cd: 9, hit: 150, alwaysCrit: true, note: 'heals 30% of damage dealt' },
    { n: 'Mirage Dive', lv: 35, cd: 15, hit: 220, sAvoid: 100, dur: next(2) },
    { n: 'Geirskogul', lv: 40, cd: 12, hit: 250, ign: true },
    { n: 'Dragonfire Dive', lv: 45, cd: 12, hit: 150, dot: 120 },
    { n: 'Stardiver', lv: 50, ult: true, hit: 7500, sAvoid: 100, dur: next(1) },
    { n: 'Elusive Jump', lv: 60, cd: 18, next: [2, 40], sAvoid: 100, dur: next(2) },
    { n: 'Dragon Rush', lv: 70, ult: true, hit: 20000, sAvoid: 100, dur: next(2) },
    { n: 'Nastrond', lv: 80, cd: 12, hit: 220, low: 100 },
    { n: 'Wyrm Breath', lv: 90, ult: true, hit: 24000, ign: true, pDRn: 100, dur: next(5) },
  ],
  freelancer: [
    { n: 'Power Strike', lv: 1, cd: 6, hit: 150 },
    { n: 'First Aid', lv: 3, cd: 9, selfHp: 25 },
    { n: 'Guard', lv: 5, cd: 6, sDR: 40, dur: 6 },
    { n: 'Throw Greens', lv: 10, cd: 6, hit: 80, bossDown: 3, dur: 3 },
    { n: 'Focus', lv: 15, cd: 9, hit: 140 },
    { n: 'Mimic', lv: 20, cd: 9, manual: [45, "repeats another member's last skill"] },
    { n: 'Chocobo Kick', lv: 25, ult: true, hit: 3500, warn: true, note: 'kicks you from the raid unless Chonk is fed (500 channel points)' },
    { n: 'Trip', lv: 35, cd: 15, hit: 120, bossDown: 3, dur: 6 },
    { n: 'Job Fiesta', lv: 40, cd: 9, hit: 260, note: 'heals 30% of damage dealt' },
    { n: 'Borrowed Blade', lv: 45, cd: 15, next: [2, 50] },
    { n: 'Jack of All Trades', lv: 50, ult: true, pDmg: 15, dur: 9, shieldAll: 15, hpAll: 9 },
    { n: 'Mimic Master', lv: 60, cd: 9, manual: [80, 'repeats the last 2 skills of other members'] },
    { n: 'Encore', lv: 70, ult: true, manual: [70, "doubles the next party ultimate's damage"] },
    { n: 'Limit Glove', lv: 80, cd: 9, hit: 180, low: 200 },
    { n: 'Onion Knight', lv: 90, ult: true, hit: 2000, pDmg: 5, pCrit: 5, pDR: 15, dur: 9, manual: [40, 'shield, heals, revives the dead at 30%'] },
  ],
  knight: [
    { n: 'Provoke', lv: 5, cd: 6, hit: 400, threat: 100, dur: 6 },
    { n: 'Shield Bash', lv: 10, cd: 6, hit: 450, bossDown: 3, dur: 3 },
    { n: 'Sentinel', lv: 15, cd: 12, sDR: 50, dur: 6 },
    { n: 'Holy Strike', lv: 20, cd: 6, hit: 500, selfHp: 3, note: 'heals 50% of damage dealt' },
    { n: 'Hallowed Ground', lv: 25, ult: true, manual: [70, "nobody can die through the boss's next cast"] },
    { n: 'Shield Wall', lv: 30, cd: 12, pDR: 10, dur: 6 },
    { n: 'Cover', lv: 35, cd: 15, sDR: 20, pDRn: 30, dur: 9, note: 'takes normal attacks meant for others' },
    { n: 'Rampart', lv: 40, cd: 18, shieldAll: 15, dur: 6 },
    { n: 'Shield Throw', lv: 45, cd: 12, hit: 450, bossDown: 3, dur: 6 },
    { n: 'Rebound', lv: 50, ult: true, pDR: 50, dur: 10, hit: 600, note: 'boss hits on the party also hit the boss for 200%' },
    { n: 'Bastion', lv: 60, cd: 12, manual: [12, 'a lethal hit on a healer hits you instead'] },
    { n: 'Invincible', lv: 70, ult: true, sDR: 100, dur: 10 },
    { n: 'Oath', lv: 80, cd: 12, pDR: 10, pDRn: 15, dur: 6, note: '30% of attacks on others hit you instead' },
    { n: 'Excalibur', lv: 96, ult: true, hit: 30000, ign: true, shieldAll: 25 },
  ],
  ninja: [
    { n: 'Shuriken', lv: 5, cd: 4.8, hit: 300 },
    { n: 'Utsusemi', lv: 10, cd: 14.4, sAvoid: 100, dur: next(2) },
    { n: 'Mug', lv: 15, cd: 7.2, hit: 300, note: '+10% loot roll chance on a win' },
    { n: 'Dual Strike', lv: 20, cd: 7.2, hit: 500 },
    { n: 'Katon', lv: 25, ult: true, hit: 3500, ign: true },
    { n: 'Hyoton', lv: 30, cd: 7.2, hit: 500, bossDown: 3, dur: 3 },
    { n: 'Raiton', lv: 35, cd: 12, hit: 760 },
    { n: 'Kunai Rain', lv: 40, cd: 12, hit: 600, dot: 90 },
    { n: 'Shadow Stitch', lv: 45, cd: 14.4, hit: 100, bossDown: 3, dur: 6 },
    { n: 'Smoke Bomb', lv: 50, ult: true, pDR: 50, dur: 10 },
    { n: 'Doton', lv: 60, cd: 14.4, hit: 520, dot: 360 },
    { n: 'Assassinate', lv: 75, ult: true, hit: 13500, alwaysCrit: true },
    { n: 'Death Blossom', lv: 80, cd: 7.2, hit: 480, note: '330% +15% per use up to +60%, resets when you are hit (average about +45%)' },
    { n: 'Shadow Clone Line', lv: 90, ult: true, hit: 28000, pDRn: 20, dur: 8 },
  ],
  ranger: [
    { n: 'Aimed Shot', lv: 5, cd: 5.45, hit: 250 },
    { n: 'Barrage', lv: 10, cd: 10.91, hit: 480 },
    { n: 'Mark Target', lv: 15, cd: 8.18, hit: 375, takenUp: 3, dur: 6 },
    { n: 'Sidewinder', lv: 20, cd: 10.91, hit: 500 },
    { n: 'Rain of Arrows', lv: 25, ult: true, hit: 2400 },
    { n: 'Quick Shot', lv: 30, cd: 5.45, hit: 360 },
    { n: 'Venom Shot', lv: 35, cd: 10.91, hit: 280, dot: 200 },
    { n: 'Armor Pierce', lv: 40, cd: 10.91, hit: 500, ign: true },
    { n: 'Shadowbind', lv: 45, cd: 13.64, hit: 470, bossDown: 3, dur: 9 },
    { n: 'Starfall Arrow', lv: 50, ult: true, hit: 4500 },
    { n: "Hunter's Focus", lv: 60, cd: 16.36, sCrit: 20, dur: 9, next: [2, 30] },
    { n: 'Crossfire', lv: 70, ult: true, hit: 6300, takenUp: 3, dur: 9 },
    { n: 'Kill Shot', lv: 80, cd: 10.91, hit: 280, low: 100 },
    { n: 'Sagittarius', lv: 90, ult: true, hit: 9000, ign: true },
  ],
  samurai: [
    { n: 'Iaijutsu', lv: 5, cd: 6, hit: 400, sAvoid: 20, dur: 6 },
    { n: 'Meditate', lv: 10, cd: 12, sCrit: 10, dur: 9 },
    { n: 'Kiai', lv: 15, cd: 6, hit: 350, threat: 100, dur: 6 },
    { n: 'Third Eye', lv: 20, cd: 12, hit: 200, sAvoid: 100, dur: next(2), note: 'next 2 normal attacks hit you, are parried and countered' },
    { n: 'Kaeshi: Mirror Stance', lv: 25, ult: true, sAvoid: 100, dur: 10, hit: 7500, note: 'parries every melee attack for 10s, 2500% per counter' },
    { n: 'Zanmaken', lv: 25, ult: true, manual: [60, "halves the boss's next cast; nobody takes damage"] },
    { n: 'Blade Beam', lv: 30, cd: 9, hit: 500, ign: true },
    { n: 'Hissatsu: Gyoten', lv: 35, cd: 12, hit: 660, next: [2, 30] },
    { n: 'Chirijiraden', lv: 40, cd: 9, hit: 350, crit: 50 },
    { n: 'Hagakure', lv: 45, cd: 18, hit: 750, sAvoid: 100, dur: next(3) },
    { n: 'Tsubame Gaeshi', lv: 50, ult: true, hit: 13200 },
    { n: 'Sen no Sen', lv: 60, cd: 9, hit: 330, note: '250%, +100% while the boss is casting (assumed a third of the time)' },
    { n: 'Shoha', lv: 80, cd: 9, hit: 375, note: '250% +50% per use up to +200%, resets when a normal attack hits you' },
    { n: 'Meikyo Shisui', lv: 90, ult: true, pDRn: 100, dur: 18, hit: 6000, note: 'party parries +100% for 18s, counters for 1000%' },
  ],
  whiteMage: [
    { n: 'Cure', lv: 5, cd: 6, heal: 250 },
    { n: 'Protect', lv: 10, cd: 12, pDRn: 20, dur: 6, slot3: true },
    { n: 'Curaga', lv: 15, cd: 12, healAll: 175 },
    { n: 'Raise', lv: 20, cd: 9, manual: [10, 'revives one ally at 40% HP'] },
    { n: 'Benediction', lv: 25, ult: true, manual: [50, 'revives every dead ally at 1 HP'] },
    { n: 'Shell', lv: 30, cd: 12, pDRc: 20, dur: 7, slot3: true },
    { n: 'Regen', lv: 35, cd: 12, hpAll: 12 },
    { n: 'Cura', lv: 40, cd: 6, heal: 400 },
    { n: 'Esuna', lv: 45, cd: 6, hp: 8, manual: [5, 'cures ailments on 3+ allies'], note: 'the heal (4% max HP every 3s for 6s) is on the most injured ally only' },
    { n: 'Reraise', lv: 50, cd: 18, manual: [15, 'Auto-Life on the most injured ally'] },
    { n: 'Holy', lv: 50, ult: true, hit: 6000, hits: 1, ign: true },
    { n: 'Blessing', lv: 60, cd: 12, pDmg: 7, dur: 6 },
    { n: 'Stoneskin', lv: 80, cd: 18, shieldAll: 15, dur: 8 },
    { n: 'Asylum', lv: 90, ult: true, pDR: 20, dur: 15, hpAll: 30, manual: [60, 'revives the dead at 30%, Auto-Life on three allies'] },
  ],
};

// Extra skill slots beyond !skill1 and !skill2.
export const EXTRA_SLOT = {
  chemist: { lv: 50, note: 'Potion Belt: third slot for a potion', filter: (s) => /potion|elixir/i.test(s.n) },
  whiteMage: { lv: 90, note: 'Holy Mantle: third slot for Shell or Protect', filter: (s) => s.slot3 },
};
