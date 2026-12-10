import { CLASSES } from './data.js';
import { stripAnsi, avoidType } from './engine.js';

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function pipe(bytes, stream) {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

// Hash format: "z" + deflated JSON, or "j" + plain JSON where CompressionStream is missing.
export async function encodeState(s) {
  const json = JSON.stringify({
    c: s.cls,
    w: stripAnsi(s.worn || '').trim(),
    e: stripAnsi(s.eye || '').trim(),
    ...(s.weights ? { k: s.weights } : {}),
    ...(s.assume ? { a: s.assume } : {}),
    ...(s.lvl ? { l: s.lvl } : {}),
    ...(s.focus ? { f: s.focus } : {}),
    ...(s.build && s.build !== 'auto' ? { b: s.build } : {}),
    ...(s.fills ? { x: s.fills } : {}),
  });
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream === 'function') return 'z' + b64url(await pipe(raw, new CompressionStream('deflate-raw')));
  return 'j' + b64url(raw);
}

export async function decodeState(hash) {
  const h = (hash || '').replace(/^#/, '');
  if (!h) return null;
  try {
    let bytes = unb64url(h.slice(1));
    if (h[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    else if (h[0] !== 'j') return null;
    const o = JSON.parse(new TextDecoder().decode(bytes));
    return { cls: o.c, worn: o.w || '', eye: o.e || '', weights: o.k || null, assume: o.a || null, lvl: o.l || null, focus: o.f || null, build: o.b || 'auto', fills: o.x || null };
  } catch {
    return null;
  }
}

const ESC = '\x1b';
const COLOR = { up: '32', side: '33', down: '31', no: '30' };
const NAMES = { MATK: 'M.ATK', MDMG: 'M.DMG' };
export const DISCORD_LIMIT = 2000;

function changeText(change, classKey) {
  return Object.entries(change || {}).filter(([, v]) => v)
    .map(([k, v]) => (k === 'SPEED' ? `skill speed ${v > 0 ? '+' : ''}${(v * 100).toFixed(1)}%` : `${k === 'AVOID' ? avoidType(classKey) : NAMES[k] || k} ${v > 0 ? '+' : ''}${v}`)).join(', ');
}

// Discord renders ```ansi blocks with colour. Message limit is 2000 characters.
export function discordBlock(classKey, results, swaps, link = '', skillPlan = null, buildLabel = '') {
  const build = (color, detail, keep) => {
    const c = (code, t) => (color ? `${ESC}[1;${code}m${t}${ESC}[0m` : t);
    const lines = [`Gear Envy - ${CLASSES[classKey].name}${buildLabel ? ` (${buildLabel})` : ''}`];
    for (const r of results.slice(0, keep)) {
      const d = r.delta != null ? ` (${r.delta > 0 ? '+' : ''}${r.delta.toFixed(1)})` : '';
      lines.push(`${c(COLOR[r.verdict.key], r.verdict.label)} ${r.item.name}${d}`);
      const why = r.reason || [changeText(r.change, classKey), r.casts && r.casts.length ? `${r.casts.join(', ')} per fight` : ''].filter(Boolean).join('; ');
      if (detail && why) lines.push(`   ${why}`);
    }
    if (keep < results.length) lines.push(`...and ${results.length - keep} more`);
    if (swaps.length) lines.push('', 'Best: ' + swaps.map((s) => s.item.name).join(' + '));
    if (skillPlan && skillPlan.picks.length) {
      const sk = [...skillPlan.picks, skillPlan.third].filter(Boolean).map((r) => r.skill.n).join(' + ');
      lines.push(`Skills: ${sk}${skillPlan.ult ? ` | Ult: ${skillPlan.ult.skill.n}` : ''}`);
    }
    return '```' + (color ? 'ansi' : '') + '\n' + lines.join('\n') + '\n```' + (link ? '\n' + link : '');
  };
  const fits = (t) => [...t].length <= DISCORD_LIMIT;
  // Shed detail in steps: colour, then stat lines, then whole items from the bottom.
  for (const [color, detail] of [[true, true], [false, true], [false, false]]) {
    const t = build(color, detail, results.length);
    if (fits(t)) return t;
  }
  for (let keep = results.length - 1; keep > 0; keep--) {
    const t = build(false, false, keep);
    if (fits(t)) return t;
  }
  return build(false, false, 0).slice(0, DISCORD_LIMIT);
}
