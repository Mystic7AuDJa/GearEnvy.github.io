import { CLASSES } from './data.js';
import { SKILLS, EXTRA_SLOT } from './skills.js';
import { skillSpeed, castsPerFight } from './engine.js';

// Everything here is an assumption the guide doesn't state; README lists them.
export const PLAN_ASSUME = {
  fightLen: 120,    // s, raids run up to 2 minutes; ultimates are spread over this
  partyDps: 900,    // whole party's damage per second, in % of your weapon (about 7 players)
  ownDps: 150,      // your own damage per second, in % of your weapon
  aspdShare: 0.5,   // share of damage that attack speed speeds up (basic attacks)
  critMult: 1.5,
  ignDef: 1.15,     // value of ignoring defense, as a damage multiplier
  avgHit: 350,      // % of a typical damage skill, for "next 2 skills +X%"
  party: 6,         // targets a party-wide heal or shield lands on
  hpToHeal: 15,     // 1% max HP healed counted as 15% healing power
  normalShare: 0.5, // share of boss damage that is normal attacks (the rest casts)
  speed: 0,         // skill speed from AGI (fraction); cooldowns are divided by 1 + speed
};

const ROLE = { melee: 'dps', ranged: 'dps', caster: 'dps', tank: 'tank', healer: 'healer' };

const ROLE_W = {
  dps:    { dmg: 1,   party: 1, mit: 3, self: 0.3, heal: 0.1, selfHeal: 0.3, threat: 0,    manual: 1 },
  tank:   { dmg: 1,   party: 1, mit: 6, self: 5,   heal: 0.3, selfHeal: 1,   threat: 0.15, manual: 1 },
  healer: { dmg: 0.7, party: 1, mit: 6, self: 0.3, heal: 2,   selfHeal: 0.3, threat: 0,    manual: 1 },
};

export const FOCUS = {
  balanced: { label: 'Balanced', m: {} },
  damage: { label: 'Damage', m: { dmg: 1.5, party: 1.2, mit: 0.5, self: 0.5, heal: 0.5, selfHeal: 0.5 } },
  survival: { label: 'Survival', m: { dmg: 0.6, party: 0.8, mit: 1.6, self: 1.6, heal: 1.6, selfHeal: 1.6 } },
  healer: { label: 'Healing', m: { dmg: 0.5, party: 1, mit: 1.2, self: 0.6, heal: 1.6, selfHeal: 1 } },
  support: { label: 'Support', m: { dmg: 0.6, party: 1.6, mit: 1.4, self: 0.6, heal: 1.2, selfHeal: 0.6 } },
};

export function parts(s, a = PLAN_ASSUME) {
  // Counted in whole uses per fight: guide cooldowns (which already include Ninja and Ranger class
  // speed) shortened by AGI, first use at 0s. `per` is the fight split evenly over those uses.
  const T = a.fightLen;
  const uses = s.ult ? 1 : castsPerFight(s.cd, a.agi || 0, T);
  const per = T / uses;
  const u = s.dur ? Math.min(1, (s.dur * uses) / T) : 0;
  let hit = s.hit || 0;
  if (s.ign) hit *= a.ignDef;
  if (s.low) hit *= 1 + s.low / 200; // boss spends about half the fight under 50%
  if (s.alwaysCrit) hit *= a.critMult;
  else if (s.crit) hit *= 1 + (s.crit / 100) * (a.critMult - 1);
  const g = (k) => s[k] || 0;
  return {
    dmg: (hit + g('dot')) / per
      + (s.next ? (s.next[0] * s.next[1] / 100) * a.avgHit / per : 0)
      + a.ownDps * (g('sCrit') / 100) * (a.critMult - 1) * u,
    party: a.partyDps * (g('pDmg') + g('takenUp') + g('pAspd') * a.aspdShare + g('pCrit') * (a.critMult - 1)) / 100 * u,
    mit: (g('pDR') + g('bossDown') + (g('pDRn') + g('pDRc')) * a.normalShare) * u,
    self: (g('sDR') + g('sAvoid')) * u,
    heal: (g('heal') + g('healAll') * a.party + (g('hp') + (g('hpAll') + g('shieldAll')) * a.party) * a.hpToHeal) / per,
    selfHeal: g('selfHp') * a.hpToHeal / per,
    threat: g('threat') * u,
    manual: s.manual ? s.manual[0] : 0,
  };
}

export function roleOf(classKey) { return ROLE[CLASSES[classKey].role]; }

// `have` = parts of skills already picked. Avoidance and mitigation from two skills overlap,
// so the second only counts the share the first leaves uncovered.
export function score(s, classKey, focus = 'balanced', a = PLAN_ASSUME, have = []) {
  const w = ROLE_W[roleOf(classKey)], m = FOCUS[focus].m, p = { ...parts(s, a) };
  for (const h of have) {
    p.self *= 1 - Math.min(h.self, 100) / 100;
    p.mit *= 1 - Math.min(h.mit, 100) / 100;
  }
  let total = 0;
  for (const k of Object.keys(p)) total += p[k] * w[k] * (m[k] || 1);
  return { total, parts: p };
}

export function plan(classKey, level, focus = 'balanced', agi = 0, fightLen = PLAN_ASSUME.fightLen) {
  const A = { ...PLAN_ASSUME, agi, speed: skillSpeed(agi), fightLen };
  const open = SKILLS[classKey].filter((s) => s.lv <= level);
  const rank = (list) => list.map((s) => ({ skill: s, ...score(s, classKey, focus, A) })).sort((x, y) => y.total - x.total);
  const skills = rank(open.filter((s) => !s.ult));
  const ults = rank(open.filter((s) => s.ult));
  // Greedy: best skill first, then the best addition given what is already picked.
  const picks = [];
  const pickNext = (allowed) => {
    const have = picks.map((r) => r.parts);
    const cands = open.filter((s) => !s.ult && allowed(s) && !picks.some((r) => r.skill === s))
      .map((s) => ({ skill: s, ...score(s, classKey, focus, A, have) }))
      .sort((x, y) => y.total - x.total);
    return cands[0] || null;
  };
  for (let i = 0; i < 2; i++) { const r = pickNext(() => true); if (r) picks.push(r); }
  const extra = EXTRA_SLOT[classKey];
  let third = null;
  if (extra && level >= extra.lv) { third = pickNext(extra.filter); }
  return { role: roleOf(classKey), picks, third, extraNote: extra ? extra.note : null, ult: ults[0] || null, skills, ults, agi, fightLen };
}

// Ultimates fire once, so describe what they do rather than a rate.
function ultText(s) {
  const out = [];
  if (s.hit) out.push(`${s.hit.toLocaleString('en-US')}% weapon${s.dot ? ` + ${s.dot.toLocaleString('en-US')}% over time` : ''}${s.ign ? ', ignores defense' : ''}`);
  if (s.pDmg) out.push(`party +${s.pDmg}% damage for ${s.dur}s`);
  if (s.pAspd) out.push(`party +${s.pAspd}% attack speed for ${s.dur}s`);
  if (s.pDR) out.push(`party takes ${s.pDR}% less for ${s.dur}s`);
  if (s.pDRn) out.push(`party avoids normal attacks for ${s.dur}s`);
  if (s.sDR || s.sAvoid) out.push(`you avoid/ignore hits for ${s.dur}s`);
  if (s.hpAll) out.push(`heals everyone ${s.hpAll}% max HP`);
  if (s.shieldAll) out.push(`${s.shieldAll}% max HP shield on everyone`);
  if (s.manual) out.push(s.manual[1]);
  return out.join(', ');
}

// Short reason, built from the biggest contributors.
export function why(r) {
  if (r.skill.ult) return ultText(r.skill);
  const p = r.parts, out = [];
  if (p.dmg >= 1) out.push(`${Math.round(p.dmg)}% weapon/s`);
  if (p.party >= 1) out.push(`party dmg ≈ ${Math.round(p.party)}%/s`);
  if (p.mit >= 0.5) out.push(`party takes ${p.mit.toFixed(1)}% less`);
  if (p.self >= 0.5) out.push(`avoids or shrugs off ≈ ${Math.round(p.self)}% of hits`);
  if (p.heal >= 1) out.push(`heals ≈ ${Math.round(p.heal)}% healing power/s`);
  if (p.selfHeal >= 1) out.push('self heal');
  if (p.threat) out.push('+threat');
  if (r.skill.manual) out.push(r.skill.manual[1]);
  return out.join(', ');
}
