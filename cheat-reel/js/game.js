/* ==================================================================
   CHEAT REEL v2.2.1 — playable core engine
   Canvas 1280×720 · state machine · slot battle · rig/nudge · run map
   ================================================================== */
'use strict';

/* ------------------------------------------------------------------ boot */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
DPR = Math.min(2, window.devicePixelRatio || 1);
let SCR = 'title', T = 0, last = 0, NOW = 0;
let MODE = 'desk', PXS = 1;                 // layout mode + CSS px per logical px
let SCX = 1, SCY = 1;                       // logical -> device pixel scale
let CABLIVE = { x: 196, y: 80, w: 600, h: 286 }; // current cabinet rect (layout dependent)
const UI = { t: 0, codex: false, tab: 0, tip: null, tipT: 0 };

/* v2.1 — the 11-node map is incompatible with a v2.0 save (node ids moved),
   so the run key is bumped and old saves are simply not offered. */
const RUN_KEY = 'cheat_reel_run_v2';
const OPT_KEY = 'cheat_reel_opts_v1';
const CREW_KEY = 'cheat_reel_crew_v1';

/* v2.2.1 — free demo gate for the itch.io build.
   The ZIP ships index.html with `window.CHEAT_REEL_DEMO = true` injected, so it
   gates with no query at all; the GitHub Pages build stays the full game and
   exposes the same gate at ?demo=1 for testing.  Nothing else changes: demo off
   is today's game, byte for byte. */
const DEMO = (() => {
  try {
    if (typeof window !== 'undefined' && window.CHEAT_REEL_DEMO === true) return true;
    if (typeof location !== 'undefined' && /[?&]demo=1(?:&|$)/.test(location.search || '')) return true;
  } catch (e) { }
  return false;
})();
const DEMO_LAST_WAVE = 5;
let DEMO_T0 = 0;
let LOCK_MSG = null;                      // map toast for a demo-locked node

/* ------------------------------------------------------------------ i18n fonts */
const FONT_STACK = {
  en: 'Rajdhani, sans-serif',
  ko: 'Rajdhani, NotoKR, sans-serif',
  ja: 'Rajdhani, NotoJP, sans-serif',
  zh: 'Rajdhani, NotoSC, sans-serif'
};
function applyLang(lang, transient) {
  LANG = I18N[lang] ? lang : 'en';
  UIFONT = FONT_STACK[LANG];
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG;
  /* v2.1 — a ?lang= share link is session-only: it must not pin the stored
     language, so a later plain /cheat-reel/ visit falls back to the browser. */
  if (!transient) { OPT.lang = LANG; saveOpts(); }
}
function ls(n) { return LANG === 'en' ? n : n * 0.5; }

/* ------------------------------------------------------------------ options / crew */
const OPT_V = 2;
const OPT = {
  v: OPT_V, lang: 'en', crt: 0.5, shake: true, bgm: 0.55, sfx: 0.8, haptic: true,
  /* v2.2 presentation controls — the store-review condition for a $6.99 ask
     was "cut-ins only on rare moments, and let me shorten or switch them off". */
  fx: 'full', anim: 1, tele: false, tutSeen: false
};
const FX_LEVELS = ['full', 'short', 'off'];
const HAPTIC_OK = (() => { try { return typeof navigator !== 'undefined' && !!navigator.vibrate; } catch (e) { return false; } })();
function vibrate(p) {
  if (!OPT.haptic) return;
  try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { }
}
let OPT_BACK = 'title';

const PALETTES = [
  { name: 'CYAN', col: PAL.cyan }, { name: 'MAGENTA', col: PAL.mag },
  { name: 'GOLD', col: PAL.gold }, { name: 'VIOLET', col: PAL.violet },
  { name: 'EMERALD', col: PAL.em }, { name: 'CRIMSON', col: PAL.crim }
];
const AURAS = [
  { id: 'cyan', key: 'aur.cyan', fx: 'aur.cyan.fx', col: PAL.cyan, crit: 0.08 },
  { id: 'mag', key: 'aur.mag', fx: 'aur.mag.fx', col: PAL.mag, combo: 0.10 },
  { id: 'gold', key: 'aur.gold', fx: 'aur.gold.fx', col: PAL.gold, gold: 0.15 }
];
const SKINS = [
  { id: 'mask', key: 'skin.mask', fx: 'skin.mask.fx', crit: 0.04 },
  { id: 'horn', key: 'skin.horn', fx: 'skin.horn.fx', atk: 0.08 },
  { id: 'veil', key: 'skin.veil', fx: 'skin.veil.fx', hp: 0.10 },
  { id: 'none', key: 'skin.none', fx: 'skin.none.fx', reroll: 1 }
];

const CREW_DEF = [
  { id: 'knight', key: 'indie_knight', name: 'VAULT-BOUND', role: 'armory.role.knight', tag: 'SHIELD OF THE HOUSE', atk: 34, crit: 0.06, face: [.35, .63, .05, .29], head: { y: .905, w: .150, cx: -.050 } },
  { id: 'jester', key: 'indie_ranger', name: 'RIGGED JESTER', role: 'armory.role.jester', tag: 'CROSSBOW OF CHANCE', atk: 30, crit: 0.13, face: [.45, .70, .12, .34], head: { y: .865, w: .110, cx: .085 } },
  { id: 'oracle', key: 'indie_arcanist', name: 'CRT ORACLE', role: 'armory.role.oracle', tag: 'SIGNAL FROM THE REELS', atk: 28, crit: 0.05, face: [.31, .65, .06, .26], head: { y: .865, w: .150, cx: -.020 } },
  { id: 'velvet', key: 'velvet', name: 'VELVET', role: 'armory.role.velvet', tag: 'THE HOUSE ALWAYS COLLECTS', atk: 22, crit: 0.08, face: [.35, .58, .03, .24], house: true, head: { y: .905, w: .105, cx: -.045 } }
];
const DEF = Object.fromEntries(CREW_DEF.map(h => [h.id, h]));

let CREW = CREW_DEF.map((h, i) => ({ id: h.id, palette: i % PALETTES.length, aura: 0, skin: i === 3 ? 2 : 0 }));

function loadStored() {
  let LANG_DROPPED = false;
  try {
    const o = JSON.parse(localStorage.getItem(OPT_KEY) || 'null');
    /* v2.2 — a v2.0/v2.1 save carries a stored language that used to pin the
       base URL to Korean forever.  Bumping the stamp drops that one field so a
       plain visit decides from the browser again; ?lang= still wins for this
       visit only. */
    if (o && (o.v === undefined || o.v < 2)) { delete o.lang; LANG_DROPPED = true; }
    if (o) Object.assign(OPT, o);
    const c = JSON.parse(localStorage.getItem(CREW_KEY) || 'null');
    if (Array.isArray(c) && c.length === 4) CREW = c;
  } catch (e) { /* first launch */ }
  // ?lang=ko|ja|zh|en overrides everything (shareable links, non-Korean browsers)
  const qp = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
  const qLang = qp === 'kr' || qp.startsWith('ko') ? 'ko'
    : qp === 'jp' || qp.startsWith('ja') ? 'ja'
    : qp.startsWith('zh') ? 'zh'
    : qp.startsWith('en') ? 'en' : null;
  if (qLang && I18N[qLang]) { applyLang(qLang, true); return; }
  if (LANG_DROPPED || !localStorage.getItem(OPT_KEY)) {
    const n = (navigator.language || 'en').toLowerCase();
    OPT.lang = n.startsWith('ko') ? 'ko' : n.startsWith('ja') ? 'ja' : n.startsWith('zh') ? 'zh' : 'en';
  }
  applyLang(OPT.lang);
  if (LANG_DROPPED) saveOpts();
}
function saveOpts() { OPT.v = OPT_V; try { localStorage.setItem(OPT_KEY, JSON.stringify(OPT)); } catch (e) { } }
function saveCrew() { try { localStorage.setItem(CREW_KEY, JSON.stringify(CREW)); } catch (e) { } }

/* v2.1 — every equipped option is accounted for.  A character's own aura and
   headgear feed the squad totals; the house slot contributes its gold edge and
   the support half of her gear.  Nothing is silently ignored. */
function charStats(c) {
  const d = DEF[c.id], a = AURAS[c.aura] || AURAS[0], s = SKINS[c.skin] || SKINS[0];
  const house = !!d.house;
  return {
    house,
    atk: house ? 0 : d.atk * (1 + (s.atk || 0)),
    crit: (house ? 0 : d.crit) + (a.crit || 0) + (s.crit || 0),
    hp: (s.hp || 0),
    gold: house ? 0.10 + (a.gold || 0) : 0,
    rerolls: (s.reroll || 0),
    skinAtk: (s.atk || 0),
    auraGold: (a.gold || 0),
    combo: (a.combo || 0)
  };
}
/* true when the aura only pays out on the house slot (a gold aura on a
   fighting member would be a silent no-op, so the armory refuses it) */
function auraValid(c, idx) {
  const a = AURAS[idx] || AURAS[0];
  return DEF[c.id].house ? true : !(a.gold > 0);
}
function crewStats() {
  let atk = 0, crit = 0, hpMul = 1, gold = 1, rerolls = 1, combo = 0;
  const act = CREW.filter(c => !DEF[c.id].house);
  act.forEach(c => {
    const s = charStats(c);
    atk += s.atk; crit += s.crit; hpMul += s.hp; rerolls += s.rerolls; combo += s.combo;
  });
  const v = CREW.find(c => DEF[c.id].house) || CREW[3];
  const vs = charStats(v);
  atk *= (1 + vs.skinAtk);
  crit = crit / 3 + vs.crit;
  hpMul += vs.hp;
  gold += vs.gold;
  rerolls += vs.rerolls;
  return {
    dmgMul: atk / (34 + 30 + 28),
    crit: clamp(crit, 0.02, 0.55),
    maxHp: Math.round(100 * hpMul),
    goldMul: gold,
    rerolls: rerolls,
    comboDmg: combo
  };
}
function heroColor(c) {
  const p = PALETTES[c.palette] || PALETTES[0];
  return p.col;
}
function heroAura(c) {
  const a = AURAS[c.aura] || AURAS[0];
  return a.col;
}

/* ------------------------------------------------------------------ audio */
const SFX_NAMES = ['click', 'spin', 'stop', 'nudge', 'match', 'crit', 'hurt', 'buy', 'deny', 'charge', 'boss', 'clear', 'defeat', 'victory', 'reroll', 'heal'];
const AU = { pools: {}, idx: {}, bgm: null, live: false };

function initAudio() {
  SFX_NAMES.forEach(n => {
    AU.pools[n] = [];
    AU.idx[n] = 0;
    for (let i = 0; i < 3; i++) {
      const a = new Audio('audio/sfx/' + n + '.wav');
      a.preload = 'auto';
      a.volume = 0;
      AU.pools[n].push(a);
    }
  });
  AU.bgm = new Audio('audio/bgm_reel.mp3');
  AU.bgm.loop = true;
  AU.bgm.preload = 'auto';
  AU.bgm.volume = 0;
}
function applyAudio() {
  if (AU.bgm) AU.bgm.volume = clamp(OPT.bgm, 0, 1) * 0.85;
  if (AU.bgm && AU.live) {
    if (OPT.bgm > 0.001) { if (AU.bgm.paused) AU.bgm.play().catch(() => { }); }
    else AU.bgm.pause();
  }
}
function startAudio() {
  if (AU.live) return;
  AU.live = true;
  applyAudio();
  if (AU.bgm && OPT.bgm > 0.001) AU.bgm.play().catch(() => { });
  /* v2.2.2 — the first gesture also unlocks the synth layer */
  const c = waCtx();
  if (c && c.state === 'suspended') { try { c.resume(); } catch (e) { } }
}
function sfx(name, gain, rate) {
  if (!AU.live) return;
  const pool = AU.pools[name];
  if (!pool) return;
  const a = pool[AU.idx[name]++ % pool.length];
  try {
    a.currentTime = 0;
    a.playbackRate = rate || 1;
    a.volume = clamp(OPT.sfx * (gain === undefined ? 1 : gain), 0, 1);
    const p = a.play();
    if (p && p.catch) p.catch(() => { });
  } catch (e) { }
}

/* ------------------------------------------------------------------ web audio (v2.2.2)
   A synthesised layer under the sample player.  The 777 and the boss kill need
   a pitch-rising impact the one-shot WAVs cannot give, and a hand-drawn
   oscillator costs 0 bytes of download.  Everything is gated by OPT.sfx and
   unlocked from the same first gesture as the samples, so the options slider
   still owns the whole mix. */
const WA = { ctx: null, master: null, lim: null, dead: false };
/* v2.2.3 — the synth bus.  Before this the master gain fed the speakers directly:
   the 777 stack (sub thump + coin run + sparkle tail + the WAV samples under it)
   summed past 0 dBFS on the loud part of a fever, so phones with a fixed output
   clipped it into a crackle.  A limiter now sits at the end of the bus and the
   sub/impact hits are trimmed, so the whole mix is quieter at the top but keeps
   its shape.  waChain() is shared with the offline probe in tools/verify_v223.py. */
function waChain(c) {
  const master = c.createGain();
  master.gain.value = 0.62;
  let lim = null;
  try {
    lim = c.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.knee.value = 6;
    lim.ratio.value = 12;
    lim.attack.value = 0.003;
    lim.release.value = 0.24;
    master.connect(lim);
    lim.connect(c.destination);
  } catch (e) {
    master.connect(c.destination);
    lim = null;
  }
  return { master, lim };
}
function waCtx() {
  if (WA.dead) return null;
  if (WA.ctx) return WA.ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { WA.dead = true; return null; }
  try {
    WA.ctx = new AC();
    const ch = waChain(WA.ctx);
    WA.master = ch.master; WA.lim = ch.lim;
  } catch (e) { WA.dead = true; return null; }
  return WA.ctx;
}
function waOn() {
  if (!AU.live) return false;
  const c = waCtx();
  if (!c) return false;
  /* an OfflineAudioContext rejects resume(); swallow it so a probe never
     shows up as a console error on a real page */
  if (c.state === 'suspended') { try { const pr = c.resume(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { } }
  const v = clamp(OPT.sfx, 0, 1);
  if (v <= 0.001) return false;
  try { WA.master.gain.setTargetAtTime(v * 0.8, c.currentTime, 0.01); } catch (e) { }
  return true;
}
function waTone(freq, at, dur, type, gain, to, detune) {
  const c = WA.ctx; if (!c) return;
  try {
    const t0 = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    if (detune) o.detune.setValueAtTime(detune, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(WA.master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { }
}
function waNoise(at, dur, gain, hp) {
  const c = WA.ctx; if (!c) return;
  try {
    const t0 = c.currentTime + at;
    const n = Math.floor(c.sampleRate * Math.min(0.5, dur));
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 700;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(WA.master);
    src.start(t0);
  } catch (e) { }
}
/* the jackpot: sub thump, coin run up the scale, sparkle tail */
const WA_SCALE = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
function waJackpot(level) {
  if (!waOn()) return;
  const n = Math.round(clamp(level || 3, 1, 6));
  waTone(132, 0, 0.30, 'sine', 0.40, 44);
  waNoise(0, 0.16, 0.18, 900);
  for (let i = 0; i <= n; i++) {
    const f = WA_SCALE[Math.min(WA_SCALE.length - 1, i)];
    waTone(f, 0.04 + i * 0.058, 0.17, 'square', 0.085, null, i % 2 ? 7 : -7);
    waTone(f * 2, 0.04 + i * 0.058, 0.10, 'triangle', 0.045);
  }
  waTone(2093, 0.10 + n * 0.058, 0.55, 'sine', 0.075, 3136);
}
/* the boss falling over: two octaves down and a long dark tail */
function waBossKill() {
  if (!waOn()) return;
  waTone(180, 0, 0.55, 'sawtooth', 0.24, 32);
  waTone(96, 0.02, 0.75, 'sine', 0.34, 26);
  waNoise(0, 0.5, 0.21, 220);
  [392, 523.25, 659.25].forEach((f, i) => waTone(f, 0.25 + i * 0.09, 0.5, 'triangle', 0.08));
}
/* a single big number landing */
function waBigHit(power) {
  if (!waOn()) return;
  const p = clamp((power || 1) / 1200, 0.2, 1);
  waTone(150, 0, 0.16, 'square', 0.15 + p * 0.16, 60);
  waNoise(0, 0.10, 0.10 + p * 0.11, 1400);
}

/* ------------------------------------------------------------------ fx helpers */
function addFloat(x, y, text, o) {
  if (!S) return;
  /* v2.2.1 — the phone HUD (wave / gold / HP) is laid out in CSS px while a
     float's y was logical px, so on a narrow handset a banner or a damage
     number landed on that row. Keep every battle float below the HUD. */
  if (MODE === 'phone' && SCR === 'battle' && S.battle) {
    const B = phoneBands();
    y = Math.max(y, B.P(B.hudH + 16));
  }
  S.floats.push(Object.assign({ x, y, text, t: 0, life: 1.0, col: '#fff', crit: false, size: 24, vy: -46, delay: 0 }, o || {}));
}
function addFx(o) { if (S) S.fx.push(o); }
function shake(n) { if (S) S.shake = Math.max(S.shake, n); }
function flash(n) { if (S) S.flash = Math.max(S.flash, n); }

function coinBurst(x, y, n, spread) {
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * (spread || 2.4);
    const sp = 90 + Math.random() * 220;
    addFx({ k: 'coin', x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, life: 0.9 + Math.random() * 0.5, r: 3 + Math.random() * 3 });
  }
}

/* ------------------------------------------------------------------ jackpot fever (v2.2.2)
   One presentation for the three moments the genre lives on: a 777 line, an
   eight-hundred-damage swing, and the boss falling over.  Screen shake, a
   golden banner, a rising chain of multiplier popups and a synthesised impact
   land together, so the player feels the win before reading the number. */
function feverSpot() {
  if (MODE === 'phone' && S && S.battle) {
    const B = phoneBands();
    return { x: W / 2, y: B.P(B.hudH + 112) };
  }
  return { x: 496, y: 314 };
}
function jackpotFever(o) {
  if (!S) return;
  o = o || {};
  const kind = o.kind || 'jackpot';
  const chain = clamp(o.chain || 4, 1, 6);
  const mul = o.mul || 2;
  const spot = feverSpot();
  const seq = [];
  for (let i = 0; i < chain; i++) seq.push('×' + (mul + i));
  S.jp = {
    t: 0, dur: kind === 'boss' ? 2.0 : 1.55, kind, chain: seq,
    title: t(o.titleKey || (kind === 'boss' ? 'jp.boss' : kind === 'fever' ? 'jp.fever' : 'jp.title')),
    sub: o.sub || t('jp.sub', { n: chain })
  };
  /* the chain itself is drawn inside the band (uJackpotBanner) so it can never
     land on a portrait, a reel or another overlay — only the burst is free. */
  addFx({ k: 'burst', x: spot.x, y: spot.y, t: 0, life: 0.7, col: PAL.gold, r: MODE === 'phone' ? 90 : 150 });
  shake(kind === 'boss' ? 26 : 22);
  flash(kind === 'boss' ? 0.55 : 0.42);
  slowmo(kind === 'boss' ? 0.25 : 0.35, kind === 'boss' ? 1.1 : 0.5);
  vibrate(kind === 'boss' ? [0, 30, 46, 30, 46, 70] : [0, 24, 40, 24, 40, 60]);
  if (kind === 'boss') waBossKill(); else waJackpot(chain);
  if (kind === 'jackpot') S.jackpots = (S.jackpots || 0) + 1;
  S.statsLine.jackpots = S.jackpots || 0;
}

/* ------------------------------------------------------------------ build card (v2.2.2)
   The screenshot players post is generated here instead of being begged for:
   wave, power score, best hit, jackpots, the relic set and the crew, in the
   language they are playing, at 1080×1350 (4:5 — the size X and Reddit both
   crop kindly). */
function summaryScore(st) {
  st = st || S || {};
  const best = (st.best && st.best.dmg) || 0;
  return Math.round(best + (st.gold || 0) * 2 + (st.relics || []).length * 150 + (st.jackpots || 0) * 300 + (st.node || 0) * 120);
}
function summaryRelics(st) {
  return ((st || S || {}).relics || []).map(id => {
    const it = ITEMS.find(i => i.id === id);
    return { it, name: it ? itemName(it) : id };
  });
}
function summaryText(st) {
  st = st || S || {};
  const best = st.best || { dmg: 0, sym: null, crit: false };
  const relics = summaryRelics(st);
  const head = (st.result === 'defeat') ? t('card.defeat', { n: st.node || 1 })
    : (S && S.cardLive) ? t('card.live', { n: st.node || 1 }) : t('card.clear');
  const lines = [
    'CHEAT REEL · ' + head + ' · ' + t('card.wave', { n: st.node || 0, m: waveTotal() }),
    t('card.score') + ' ' + fmt(summaryScore(st)),
    t('card.best') + ': ' + fmt(best.dmg || 0) + (best.sym ? ' (' + symLabel(best.sym) + (best.crit ? ' · CRIT' : '') + ')' : ''),
    t('card.relics') + ' ' + relics.length + ': ' + (relics.length ? relics.map(r => r.name).join(' · ') : t('card.empty')),
    t('card.jackpots') + ' ' + (st.jackpots || 0) + ' · ' + t('card.gold') + ' ' + fmt(st.gold || 0),
    'https://nabdeuk-ai.itch.io/cheat-reel-demo'
  ];
  return lines.join('\n');
}
function cardCanvas() {
  const st = S || {};
  const CW = 1080, CH = 1350, cx = CW / 2;
  const c = document.createElement('canvas');
  c.width = CW; c.height = CH;
  const q = c.getContext('2d');
  const best = st.best || { dmg: 0, sym: null, crit: false };
  const relics = summaryRelics(st).slice(0, 8);
  /* ground */
  const g = q.createLinearGradient(0, 0, 0, CH);
  g.addColorStop(0, '#0b1426'); g.addColorStop(0.52, '#050810'); g.addColorStop(1, '#02040a');
  q.fillStyle = g; q.fillRect(0, 0, CW, CH);
  const bloom = q.createRadialGradient(cx, 330, 30, cx, 330, 640);
  bloom.addColorStop(0, 'rgba(255,182,72,0.26)'); bloom.addColorStop(1, 'rgba(255,182,72,0)');
  q.fillStyle = bloom; q.fillRect(0, 0, CW, CH);
  /* faint scanline grid */
  q.save(); q.globalAlpha = 0.10; q.strokeStyle = '#7fb6ff'; q.lineWidth = 1;
  for (let y = 60; y < CH; y += 44) { q.beginPath(); q.moveTo(40, y); q.lineTo(CW - 40, y); q.stroke(); }
  q.restore();
  /* frame */
  q.strokeStyle = 'rgba(255,205,120,0.55)'; q.lineWidth = 3; q.strokeRect(38, 38, CW - 76, CH - 76);
  q.strokeStyle = 'rgba(255,205,120,0.18)'; q.lineWidth = 1; q.strokeRect(52, 52, CW - 104, CH - 104);
  /* title */
  neonText(q, 'CHEAT REEL', cx, 176, { font: 'Cinzel', weight: 900, size: 82, color: '#fff4d8', glow: PAL.gold, blur: 40, letter: 9 });
  txt(q, t('card.sub'), cx, 232, { size: 24, color: 'rgba(255,222,164,0.88)', align: 'center', letter: 5 });
  hairline(q, cx - 220, 268, 440, 'rgba(255,205,120,0.45)');
  /* where the run ended */
  const headLine = st.result === 'defeat' ? t('card.defeat', { n: st.node || 1 })
    : (S && S.cardLive) ? t('card.live', { n: st.node || 1 }) : t('card.clear');
  txt(q, headLine + '  ·  ' + t('card.wave', { n: st.node || 0, m: waveTotal() }), cx, 322, {
    size: 28, color: '#ffd98a', align: 'center', letter: 2
  });
  /* power score */
  txt(q, t('card.score'), cx, 392, { size: 21, color: 'rgba(172,210,242,0.78)', align: 'center', letter: 8 });
  neonText(q, fmt(summaryScore(st)), cx, 500, { font: 'Rajdhani', weight: 900, size: 128, color: '#fff0c0', glow: PAL.gold, blur: 46, letter: 2 });
  /* three stat plates */
  [
    [t('card.best'), fmt(best.dmg || 0) + (best.crit ? ' · CRIT' : '')],
    [t('card.jackpots'), String(st.jackpots || 0)],
    [t('card.gold'), fmt(st.gold || 0)]
  ].forEach(([lab, val], i) => {
    const bw = 292, bx = 96 + i * (bw + 24), by = 592, bh = 132;
    panel(q, bx, by, bw, bh, { r: 14, top: 'rgba(18,28,48,0.92)', bot: 'rgba(6,10,20,0.96)', stroke: 'rgba(120,180,235,0.30)', shadow: false });
    txt(q, lab, bx + bw / 2, by + 36, { size: 18, color: 'rgba(172,212,244,0.82)', align: 'center', letter: 5 });
    txt(q, val, bx + bw / 2, by + 92, { size: 52, color: '#f7ecd6', align: 'center', letter: 1 });
  });
  /* relics — eight slots, so a light build still reads as a build sheet */
  txt(q, t('card.relics') + '  ' + relics.length, 100, 800, { size: 21, color: '#ffd98a', align: 'left', letter: 6 });
  for (let i = 0; i < 8; i++) {
    const col = i % 2, row = (i / 2) | 0;
    const pw = 440, ph = 68, px = 96 + col * (pw + 24), py = 828 + row * 80;
    const r = relics[i];
    if (!r) {
      panel(q, px, py, pw, ph, { r: 10, top: 'rgba(10,16,28,0.5)', bot: 'rgba(4,7,12,0.5)', stroke: 'rgba(120,170,220,0.14)', shadow: false });
      txt(q, '·', px + pw / 2, py + ph / 2 + 1, { size: 22, color: 'rgba(140,180,220,0.22)', align: 'center' });
      continue;
    }
    const rc = r.it ? RAR_COL[r.it.rar] : PAL.steel;
    panel(q, px, py, pw, ph, { r: 10, top: 'rgba(14,24,42,0.94)', bot: 'rgba(5,9,18,0.96)', stroke: rgba(rc, .55), shadow: false });
    q.save(); q.fillStyle = rc; q.beginPath(); q.arc(px + 26, py + ph / 2, 7, 0, TAU); q.fill(); q.restore();
    fitText(q, r.name, px + 46, py + ph / 2 + 1, pw - 110, { size: 22, color: '#eef7ff', align: 'left', letter: .4 });
    if (r.it) txt(q, t('rar.' + r.it.rar.toLowerCase()), px + pw - 18, py + ph / 2 + 1, { size: 13, color: rgba(rc, .88), align: 'right', letter: 1 });
  }
  /* crew */
  const crew = (st.crew || []).filter(c2 => DEF[c2.id] && !DEF[c2.id].house).map(c2 => DEF[c2.id].name);
  txt(q, t('card.crew'), cx, 1186, { size: 18, color: 'rgba(172,212,244,0.7)', align: 'center', letter: 6 });
  txt(q, crew.join('  ·  '), cx, 1218, { size: 22, color: '#dfe9f8', align: 'center', letter: 2 });

  /* footer — a retro strip that carries the play URL (v2.2.3).  The card is the
     thing that travels off-site, so the address is on the card itself instead of
     a line that shrank into the border. */
  panel(q, 96, 1230, 888, 68, {
    r: 12, top: 'rgba(26,19,6,0.96)', bot: 'rgba(8,6,3,0.98)',
    stroke: 'rgba(255,205,120,0.55)', shadow: false
  });
  q.save();
  q.fillStyle = '#ffe6a8'; q.shadowColor = PAL.gold; q.shadowBlur = 14;
  q.beginPath(); q.moveTo(126, 1257); q.lineTo(142, 1264); q.lineTo(126, 1271); q.closePath(); q.fill();
  q.restore();
  fitText(q, t('card.cta'), 154, 1265, 330, { size: 19, color: '#ffe6a8', align: 'left', letter: 1.2 });
  q.save(); q.strokeStyle = 'rgba(255,205,120,0.28)'; q.lineWidth = 1;
  q.beginPath(); q.moveTo(508, 1247); q.lineTo(508, 1281); q.stroke(); q.restore();
  txt(q, 'nabdeuk-ai.itch.io/cheat-reel-demo', 958, 1266, { size: 22, color: '#f4e7cd', align: 'right', letter: .6 });
  return c;
}
function openCard(o) {
  if (!S) return;
  /* o.live: opened mid-run from the jackpot banner — the card must not claim the
     demo was cleared, it says which wave the run is on. */
  S.cardLive = !!(o && o.live);
  S.cardImg = cardCanvas();
  S.cardOpen = true;
  sfx('click', .6);
}
function closeCard() { if (S) { S.cardOpen = false; sfx('click', .5); } }
function saveCard() {
  if (!S) return;
  const img = S.cardImg || (S.cardImg = cardCanvas());
  S.cardOpen = true;
  let url = '';
  try { url = img.toDataURL('image/png'); } catch (e) { SHARE_MSG = { text: t('share.fail'), t: 0 }; return; }
  try {
    const a = document.createElement('a');
    a.href = url; a.download = 'cheat-reel-build-wave' + (S.node || 0) + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    SHARE_MSG = { text: t('share.saved'), t: 0 };
  } catch (e) { SHARE_MSG = { text: t('share.fail'), t: 0 }; }
  sfx('buy', .7);
}
function legacyCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}
function copyCard() {
  if (!S) return;
  const text = summaryText(S);
  const done = () => { SHARE_MSG = { text: t('share.copied'), t: 0 }; sfx('buy', .7); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => { if (legacyCopy(text)) done(); else SHARE_MSG = { text: t('share.fail'), t: 0 }; });
  } else if (legacyCopy(text)) done();
  else SHARE_MSG = { text: t('share.fail'), t: 0 };
}
let SHARE_MSG = null;

/* ------------------------------------------------------------------ cinematic cut-ins (v2.2)
   One CINE overlay at a time.  Triggers follow the merged review: only rare
   moments (777, boss phase, gold seize, cross hand, nudge reversal, elite
   clash), a hard frequency cap, and it never takes input.  A spin or nudge
   closes the panel in 80 ms and the input is processed as usual. */
const CINE_ART = { knight: 'cutin_knight', jester: 'cutin_jester', oracle: 'cutin_oracle', duelist: 'cutin_duelist', warden: 'cutin_warden' };
const CINE_SPEC = {
  jackpot: { dur: 0.75, enter: 0.12, exit: 0.18, big: true, cat: 'jackpot' },
  phase: { dur: 0.85, enter: 0.14, exit: 0.19, big: true, cat: 'phase' },
  clash: { dur: 0.85, enter: 0.14, exit: 0.19, big: true, cat: 'clash' },
  seize: { dur: 0.60, enter: 0.12, exit: 0.16, big: true, cat: 'seize' },
  hand: { dur: 0.40, enter: 0.09, exit: 0.10, big: false, cat: 'hand' },
  reversal: { dur: 0.40, enter: 0.09, exit: 0.10, big: false, cat: 'reversal' }
};
const CINE_LINES = {
  jester: { jackpot: 3, reversal: 3, hand: 2 },
  knight: { reversal: 3, hand: 2 },
  oracle: { reversal: 3, hand: 2 },
  warden: { phase: 3, seize: 2 },
  duelist: { clash: 2 }
};
let CINE_TIMES = [], CINE_JP = [], CINE_CD = {}, CINE_LAST = {}, CINE_COUNT = 0, CINE_MS = 0;
function ownerId(sym) { return ['knight', 'jester', 'oracle'][CUTIN_OWNER[sym] === undefined ? 0 : CUTIN_OWNER[sym]]; }
function cineLine(who, cat) {
  const n = (CINE_LINES[who] || {})[cat] || 0;
  if (!n) return '';
  let i = 1 + ((Math.random() * n) | 0);
  if (CINE_LAST[who + '.' + cat] === i) i = (i % n) + 1;
  CINE_LAST[who + '.' + cat] = i;
  return t('cine.' + who + '.' + cat + '.' + i);
}
function cineOn(kind, who, o) {
  o = o || {};
  if (!S || !S.battle || OPT.fx === 'off') return false;
  const sp = CINE_SPEC[kind];
  if (!sp || !CINE_ART[who]) return false;
  const now = T;
  CINE_TIMES = CINE_TIMES.filter(x => now - x < 60);
  CINE_JP = CINE_JP.filter(x => now - x < 60);
  if (CINE_TIMES.length >= 4) return false;
  if (kind === 'jackpot') { if (CINE_JP.length >= 2) return false; }
  else if (CINE_CD[who] !== undefined && now - CINE_CD[who] < 12) return false;
  CINE_TIMES.push(now);
  if (kind === 'jackpot') CINE_JP.push(now);
  CINE_CD[who] = now;
  const speed = OPT.anim || 1;
  const short = OPT.fx === 'short' ? 0.55 : 1;
  const line = cineLine(who, sp.cat);
  S.cine = {
    kind, who, cat: sp.cat, t: 0,
    dur: sp.dur * short / speed, enter: sp.enter * short / speed, exit: sp.exit * short / speed,
    big: sp.big, line, phase: o.phase || 1, sym: o.sym || null
  };
  CINE_COUNT++;
  return true;
}
/* called by spin / nudge: the panel gets out of the way, the input still lands */
function cineClose(ms) {
  if (!S || !S.cine) return;
  const k = (ms || 80) / 1000;
  S.cine.t = Math.max(S.cine.t, S.cine.dur - k);
}
function badge(text) {
  if (!S) return;
  S.badge = { text: text || t('hud.badge1'), t: 0, life: 1.2 };
}

/* ------------------------------------------------------------------ run data */
const SYM_KEYS = ['sword', 'shield', 'star', 'goblet', 'bolt', 'dice', 'chip', 'seven'];
const SYM_POWER = { sword: 1.25, shield: 0.8, star: 0.95, goblet: 1.15, bolt: 1.1, dice: 1.0, chip: 0.85, seven: 1.9 };
/* v2.1 — symbol → squad owner (phone relay cut-in / slash cut-in) */
const CUTIN_OWNER = { shield: 0, goblet: 0, sword: 1, dice: 1, seven: 1, bolt: 2, star: 2, chip: 2 };

/* v2.0 cross-cheat hands — three symbols present on the grid this spin */
const HANDS = [
  { id: 'bsl', need: ['sword', 'bolt', 'star'], mul: 1.9, key: 'hand.bsl' },
  { id: 'agc', need: ['shield', 'goblet', 'chip'], mul: 1.4, heal: 14, key: 'hand.agc' },
  { id: 'ds', need: ['dice', 'seven'], mul: 1.0, retrigger: 1, key: 'hand.ds' }
];
function findHand(grid) {
  const set = {};
  grid.forEach(col => col.forEach(s => { set[s] = 1; }));
  return HANDS.find(h => h.need.every(s => set[s])) || null;
}

const ITEM_DESC = {
  item_golden_dice: 'item.golden_dice.fx', item_rigged_coin: 'item.rigged_coin.fx',
  item_crown777: 'item.crown777.fx', item_hourglass: 'item.hourglass.fx',
  item_cursed_chip: 'item.cursed_chip.fx', item_neon_magnet: 'item.neon_magnet.fx',
  item_lucky_clover: 'item.lucky_clover.fx', item_thunder_battery: 'item.thunder_battery.fx',
  item_chain_lock: 'item.chain_lock.fx', item_twin_reel: 'item.twin_reel.fx',
  item_gilded_seven: 'item.gilded_seven.fx', item_last_stand: 'item.last_stand.fx',
  item_oracle_lens: 'item.oracle_lens.fx', item_blood_pact: 'item.blood_pact.fx',
  item_star_forge: 'item.star_forge.fx'
};
const ITEM_TAG = {
  '+1 REROLL': 'tag.reroll', 'SAFE MISS': 'tag.safe', 'JACKPOT': 'tag.jackpot',
  'RISK': 'tag.risk', 'BLOOD RIG': 'tag.blood', 'GREED': 'tag.greed',
  'LUCK': 'tag.luck', 'CHARGE': 'tag.charge',
  'COMBO': 'tag.combo', 'DOUBLE': 'tag.double', 'LAST HP': 'tag.last_hp',
  'SCOUT': 'tag.scout', 'PACT': 'tag.pact', 'FORGE': 'tag.forge'
};

const ENEMY_DEF = {
  goblin: { key: 'enemy_goblin', name: 'enemy.goblin', role: 'role.grunt', h: 160 },
  shark: { key: 'enemy_shark', name: 'enemy.shark', role: 'role.grunt', h: 172 },
  dealer: { key: 'enemy_dealer', name: 'enemy.dealer', role: 'role.grunt', h: 176 },
  golem: { key: 'elite_golem', name: 'enemy.golem', role: 'role.elite', h: 214, elite: true },
  jester: { key: 'elite_jester', name: 'enemy.jester', role: 'role.elite', h: 206, elite: true },
  ghost: { key: 'elite_ghost', name: 'enemy.ghost', role: 'role.elite', h: 202, elite: true },
  warden: { key: 'boss_warden', name: 'enemy.warden', role: 'role.boss', h: 300, boss: true }
};

/* v2.1 map — every route from START to BOSS crosses at least four combat
   nodes, no route ever places two shops back to back, and each branch keeps a
   shop / altar choice.  Layered DAG: 1 → (2|3) → 4 → (5 shop|6 elite) →
   7 → (8 shop|9 altar) → 10 → 11 boss. */
const BOSS_NODE = 11;
const LAST_NODE = 11;
const MAP_NODES = [
  { id: 1, type: 'start', x: 640, y: 612 },
  { id: 2, type: 'battle', x: 452, y: 534 },
  { id: 3, type: 'battle', x: 828, y: 534 },
  { id: 4, type: 'battle', x: 640, y: 462 },
  { id: 5, type: 'shop', x: 452, y: 388 },
  { id: 6, type: 'elite', x: 828, y: 388 },
  { id: 7, type: 'battle', x: 640, y: 312 },
  { id: 8, type: 'shop', x: 452, y: 238 },
  { id: 9, type: 'altar', x: 828, y: 238 },
  { id: 10, type: 'battle', x: 640, y: 164 },
  { id: 11, type: 'boss', x: 640, y: 86 }
];
const MAP_EDGES = [[1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [4, 6], [5, 7], [6, 7], [7, 8], [7, 9], [8, 10], [9, 10], [10, 11]];
const COMBAT_TYPES = ['battle', 'elite', 'boss'];
const NODE_SYM = { start: 'chip', battle: 'sword', elite: 'bolt', shop: 'goblet', altar: 'star', boss: 'seven' };
const NODE_COL = { start: PAL.em, battle: PAL.cyan, elite: PAL.mag, shop: PAL.gold, altar: PAL.violet, boss: PAL.gold };
const NODE_LABEL = { battle: 'map.node.battle', elite: 'map.node.elite', shop: 'map.node.shop', altar: 'map.node.altar', boss: 'map.node.boss', start: 'map.start' };

const CARD_DEFS = [
  { id: 'crimson', name: 'altar.crimson', fx: 'altar.crimson.fx', col: PAL.crim, sym: 'goblet' },
  { id: 'storm', name: 'altar.storm', fx: 'altar.storm.fx', col: PAL.cyan, sym: 'bolt' },
  { id: 'gilded', name: 'altar.gilded', fx: 'altar.gilded.fx', col: PAL.gold, sym: 'star' }
];

/* ------------------------------------------------------------------ run state */
let S = null;
let SAVE = null;

function newRun() {
  const st = crewStats();
  S = {
    screen: 'map', node: 1, wave: 1,
    gold: 120, hp: st.maxHp, maxhp: st.maxHp,
    stats: st, crew: JSON.parse(JSON.stringify(CREW)),
    relics: [], syn: { crimson: 0, storm: 0, gilded: 0 },
    rig: 25, nudges: 1, rerolls: st.rerolls,
    reels: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], preview: [0, 0, 0],
    combo: 0, spinCount: 0, statsLine: { spins: 0, matches: 0, nudges: 0 },
    visited: [1], battle: null, shopStock: null, shopRerolled: false,
    altarCards: null, altarChosen: null, abandonArm: false, paused: false,
    log: [], lastMatch: null, bossIntro: 0, shake: 0, flash: 0, hitstop: 0,
    floats: [], fx: [], resultT: 0, result: null,
    onboarded777: false, hintPulse: 0, tscale: 1, tscaleT: 1, slow: null, aimT: 0, aimLock: false,
    vibT: 0, battlesFought: 0, shopSel: -1, shopPreview: null,
    cine: null, badge: null, spinQuality: 'none',
    /* v2.2.2 — everything the build card needs to say afterwards */
    best: { dmg: 0, sym: null, crit: false }, jackpots: 0,
    cardOpen: false, cardImg: null, jp: null
  };
  /* v2.2 — the onboarding 777 is pre-set on reel 3, so the run opens with reel 3
     selected.  NUDGESEL used to be a global that survived between runs and
     pointed at reel 2 while the hint said reel 3. */
  NUDGESEL = 2;
  CINE_TIMES = []; CINE_JP = []; CINE_CD = {}; CINE_LAST = {};
  S.preview = rollPreview();
  S.reels = rollGrid(S.preview);
  S.log = [{ text: t('map.hint'), col: 'rgba(160,205,240,0.8)' }];
  SCR = 'map';
  saveRun();
}
function saveRun() {
  if (!S) return;
  try {
    const copy = Object.assign({}, S, { battle: null, floats: [], fx: [], shopStock: S.shopStock, paused: false, cardImg: null, cardOpen: false, jp: null });
    localStorage.setItem(RUN_KEY, JSON.stringify(copy));
  } catch (e) { }
}
function loadRun() {
  try {
    const d = JSON.parse(localStorage.getItem(RUN_KEY) || 'null');
    if (!d) return false;
    S = d;
    const wasBattle = S.screen === 'battle';
    S.battle = null; S.floats = []; S.fx = [];
    S.shake = 0; S.flash = 0; S.hitstop = 0; S.paused = false;
    S.screen = S.screen === 'shop' || S.screen === 'altar' ? S.screen : 'map';
    S.pendingBattle = wasBattle ? S.node : null;
    S.stats = Object.assign(crewStats(), S.stats || {});
    SCR = S.screen;
    return true;
  } catch (e) { return false; }
}
function clearRun() { try { localStorage.removeItem(RUN_KEY); } catch (e) { } SAVE = null; }

/* ------------------------------------------------------------------ map helpers */
function nodeById(id) { return MAP_NODES.find(n => n.id === id); }
function nextNodes(id) {
  const out = [];
  MAP_EDGES.forEach(([a, b]) => { if (a === id) out.push(b); });
  return out;
}
function isReachable(id) { return S && nextNodes(S.node).indexOf(id) >= 0; }

/* ------------------------------------------------------------------ slot logic */
function pickSym(avoid) {
  let s = SYM_KEYS[(Math.random() * SYM_KEYS.length) | 0];
  let guard = 0;
  while (avoid && avoid.indexOf(s) >= 0 && guard++ < 20) s = SYM_KEYS[(Math.random() * SYM_KEYS.length) | 0];
  return s;
}
function rollPreview() {
  // v2.1: the 777 demo is bound to the FIRST battle of the run, whichever
  // branch the player took (node 2 or node 3) — 3rd spin is pre-set.
  if (S && S.battle && S.battlesFought === 1 && !S.onboarded777 && S.battle.spinCount === 2 && S.battle.kind === 'battle') {
    return ['seven', 'seven', 'chip'];
  }
  /* v2.2.2 — ORACLE LENS: the first preview of every wave is a pair, so the
     relic sells a guaranteed opener instead of a vague "luck" line. */
  if (S && S.battle && (S.battle.spinCount || 0) === 0 && S.relics.indexOf('item_oracle_lens') >= 0) {
    const s = pickSym();
    return [s, s, pickSym([s])];
  }
  // a fresh preview re-rolls the boss P1 masked cell
  if (S && S.battle && S.battle.bossFx) S.battle.bossFx.maskCell = undefined;
  const r = Math.random();
  if (r < 0.06) { const s = pickSym(); return [s, s, s]; }
  if (r < 0.44) {
    const s = pickSym();
    const other = pickSym([s]);
    const arr = [s, s, other];
    for (let i = arr.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp; }
    return arr;
  }
  const a = pickSym(), b = pickSym([a]), c = pickSym([a, b]);
  return [a, b, c];
}
function isTutorialPreview(p) {
  return !!p && p[0] === 'seven' && p[1] === 'seven' && p[2] === 'chip';
}
/* the pre-set 777 is still waiting for its ▲ nudge on this spin */
function tutorialArmed(b) {
  if (!b || !S || S.onboarded777 || S.battlesFought !== 1) return false;
  const row = [S.reels[0][1], S.reels[1][1], S.reels[2][1]];
  return row[0] === 'seven' && row[1] === 'seven' && row[2] === 'chip' && S.reels[2][2] === 'seven';
}
function rollGrid(preview) {
  const tut = isTutorialPreview(preview);
  const g = [];
  for (let c = 0; c < 3; c++) {
    const top = pickSym([preview[c], tut && c === 2 ? 'seven' : preview[c]]);
    const bot = tut && c === 2 ? 'seven' : pickSym([preview[c]]);
    g.push([top, preview[c], bot]);
  }
  return g;
}
function startSpin() {
  if (SCR !== 'battle' || !S || !S.battle || S.battle.over || S.paused) return;
  cineClose(80);
  const b = S.battle;
  if (b.spin.active) return;
  const speed = S.relics.indexOf('item_hourglass') >= 0 ? 0.66 : 1;
  b.spin = {
    active: true, t: 0, dur: 1.22 * speed,
    stops: [0.42 * speed, 0.56 * speed, 0.70 * speed], stopped: [false, false, false]
  };
  b.pending = rollGrid(S.preview);
  /* v2.1 — the guaranteed 777 needs one nudge, so if the player already spent
     every token in the first two spins, hand a bonus token on the setup spin. */
  if (isTutorialPreview(S.preview) && S.nudges < 1) {
    S.nudges = 1;
    logLine(t('battle.bonustoken'), PAL.goldHi);
    /* v2.2.1 — anchored to the HUD in CSS px so it clears the wave/gold row */
    addFloat(W / 2, MODE === 'phone' ? phoneBands().P(phoneBands().hudH + 56) : 420, t('hud.rig.ready'), { col: PAL.goldHi, size: MODE === 'phone' ? 20 : 16, life: 1.6 });
    sfx('charge', 0.8);
  }
  // scrolling strip per column: random filler that lands on the final symbols
  b.spinStrip = [0, 1, 2].map(c => {
    const strip = [];
    for (let i = 0; i < 9; i++) strip.push(pickSym());
    strip.push(b.pending[c][0], b.pending[c][1], b.pending[c][2]);
    return strip;
  });
  b.spinPreview = S.preview.slice();
  S.spinCount++;
  b.spinCount++;
  S.statsLine.spins++;
  S.aimT = 0; S.aimLock = false;
  sfx('spin', 0.9);
  b.nextAfter = null;
  b.usedPreview = S.preview.slice();
  if (isTutorialPreview(S.preview)) { S.hintPulse = 1.6; logLine(t('battle.tutorial'), PAL.goldHi); }
}
function finishSpin() {
  const b = S.battle;
  b.spin.active = false;
  S.reels = b.pending;
  S.preview = rollPreview();
  b.matchCells = [];
  b.safeUsed = false;
  b.spinCount = b.spinCount || 0;
  evaluateGrid(false);
  /* v2.2 (D3) — rig charge follows the quality of the spin, so a hand-built
     triple pays the gauge twice as fast as an empty spin. */
  const q = b.spinQuality || 'none';
  const gain = q === 'jackpot' ? 60 : q === 'triple' ? 30 : q === 'pair' ? 18 : 12;
  addRig(gain + (S.syn.storm * 4));
  if (S.relics.indexOf('item_cursed_chip') >= 0) {
    S.hp = Math.max(1, S.hp - 3);
    /* v2.2.2 — the card promised "Gain +2 RIG charge"; it only ever paid the HP.
       The trickle goes through addRig so the 100-cap / nudge unlock / HUD all
       behave exactly like every other rig source. */
    addRig(2);
    addFloat(340, 560, t('battle.cursed', { n: 3 }), { col: PAL.crim, size: 14 });
    addFloat(340, 584, t('battle.riggain', { n: 2 }), { col: PAL.cyanHi, size: 13, life: 1.1 });
    sfx('hurt', 0.4);
  }
  saveRunSoon();
}
function addRig(n) {
  if (!S) return;
  S.rig += n;
  let got = 0;
  while (S.rig >= 100 && S.nudges < 3) { S.rig -= 100; S.nudges++; got++; }
  if (S.rig >= 100) S.rig = 100;
  if (got) {
    sfx('charge', 0.8);
    logLine(t('battle.rigfull'), PAL.goldHi);
    addFloat(650, 396, t('hud.rig.ready'), { col: PAL.goldHi, size: 15 });
  }
}
function checkLines(grid) {
  const res = { row: null, cols: [] };
  const row = [grid[0][1], grid[1][1], grid[2][1]];
  if (row[0] === row[1] && row[1] === row[2]) res.row = { kind: 'triple', sym: row[0], cells: [[0, 1], [1, 1], [2, 1]] };
  else {
    const cnt = {};
    row.forEach(s => { cnt[s] = (cnt[s] || 0) + 1; });
    const sym = Object.keys(cnt).find(k => cnt[k] >= 2);
    if (sym) res.row = { kind: 'pair', sym, cells: [[0, 1], [1, 1], [2, 1]].filter(([c]) => grid[c][1] === sym) };
  }
  for (let c = 0; c < 3; c++) {
    const col = grid[c];
    if (col[0] === col[1] && col[1] === col[2]) res.cols.push({ kind: 'column', sym: col[0], cells: [[c, 0], [c, 1], [c, 2]] });
  }
  return res;
}
function evaluateGrid(viaNudge) {
  const b = S.battle;
  if (!b || b.over) return;
  b.spinQuality = 'none';
  const nudge = viaNudge && typeof viaNudge === 'object' ? viaNudge : null;
  let lines = checkLines(S.reels);
  // RIGGED COIN: first miss of the wave flips into a pair
  if (!lines.row && !lines.cols.length && !nudge && S.relics.indexOf('item_rigged_coin') >= 0 && !b.safeUsed) {
    b.safeUsed = true;
    const c = (Math.random() * 3) | 0;
    S.reels[c][1] = S.reels[(c + 1) % 3][1];
    lines = checkLines(S.reels);
    logLine(t('battle.safemiss'), PAL.cyanHi);
    addFloat(560, 500, t('battle.safemiss'), { col: PAL.cyanHi, size: 14, life: 1.4 });
    sfx('match', 0.5);
  }
  // v2.0 tutorial: the pre-set 777 spin waits for the player's first nudge
  if (!nudge && !S.onboarded777 && S.nudges > 0) {
    const pl = [S.reels[0][1], S.reels[1][1], S.reels[2][1]];
    if (pl[0] === 'seven' && pl[1] === 'seven' && pl[2] === 'chip' && S.reels[2][2] === 'seven') {
      b.last = null; b.matchCells = []; b.matchOn = 0;
      S.hintPulse = 2.4;
      logLine(t('battle.tutorial'), PAL.goldHi);
      sfx('charge', 0.5);
      return;
    }
  }
  if (!lines.row && !lines.cols.length) {
    S.combo = 0;
    b.last = null; b.matchCells = []; b.matchOn = 0; b.hand = null;
    if (!nudge) { logLine(t('battle.nomatch'), 'rgba(150,195,230,0.75)'); chipFire(); }
    return;
  }
  // every winning cell (row AND columns) is highlighted for 350ms
  const cells = [];
  if (lines.row) cells.push(...lines.row.cells);
  lines.cols.forEach(L => cells.push(...L.cells));
  b.matchCells = cells;
  b.matchOn = 0.35;
  const createdTriple = (lines.row && lines.row.kind === 'triple') || lines.cols.length > 0;
  if (nudge && createdTriple) {
    addFx({ k: 'ring', x: CABLIVE.x + (nudge.c + .5) * CABLIVE.w / 3, y: CABLIVE.y + CABLIVE.h / 2, r: 70, t: 0, life: .5, col: PAL.gold });
    vibrate(14);
    cineOn('reversal', ownerId((lines.row && lines.row.sym) || lines.cols[0].sym), { sym: (lines.row && lines.row.sym) || lines.cols[0].sym });
  }
  // v2.0 cross-cheat hand: three symbols present on this grid
  b.hand = findHand(S.reels);
  if (b.hand) {
    logLine(t('battle.hand', { name: t(b.hand.key + '.name') }), PAL.goldHi);
    addFloat(W / 2, MODE === 'phone' ? phoneBands().P(phoneBands().hudH + 26) : 66, t('battle.hand', { name: t(b.hand.key + '.name') }), { col: PAL.goldHi, size: MODE === 'phone' ? 26 : 19, life: 1.4, vy: -4 });
    flash(0.22); sfx('charge', 0.9); shake(5);
    cineOn('hand', ownerId(b.hand.need[0]));
    if (b.hand.heal) {
      S.hp = Math.min(S.maxhp, S.hp + b.hand.heal);
      addFloat(340, 566, t('battle.heal', { n: b.hand.heal }), { col: PAL.em, size: 20 });
    }
  }
  if (lines.row) {
    const L = lines.row;
    const tier = L.kind;
    S.combo++;
    S.statsLine.matches++;
    const sym = L.sym;
    const gold = tier === 'triple'
      ? Math.round((12 + S.wave * 2) * S.stats.goldMul * (1 + S.syn.gilded * 0.25) * (sym === 'seven' && S.relics.indexOf('item_gilded_seven') >= 0 ? 1.25 : 1))
      : Math.round((4 + S.wave) * S.stats.goldMul * (1 + S.syn.gilded * 0.25));
    S.gold += gold;
    b.last = { tier, sym, at: 0 };
    const label = tier === 'triple'
      ? (sym === 'seven' ? t('battle.jackpot') : t('battle.triple', { sym: symLabel(sym) }))
      : t('battle.pair', { sym: symLabel(sym) });
    logLine(label + '  +' + gold + 'g', SYM[sym].color);
    if (tier === 'triple' && sym === 'seven') S.onboarded777 = true;
    b.spinQuality = tier === 'triple' ? (sym === 'seven' ? 'jackpot' : 'triple') : 'pair';
    // v2.1 phone relay cut-in: the symbol's owner leans in with one line
    if (OPT.fx !== 'off') b.cutin = { idx: CUTIN_OWNER[sym] === undefined ? 0 : CUTIN_OWNER[sym], t: 0, dur: 0.35 / (OPT.anim || 1), sym };
    // v2.1 full-screen diagonal slash on the 777 jackpot / a nudge reversal
    const jackpot = tier === 'triple' && sym === 'seven';
    if ((jackpot || (nudge && createdTriple)) && OPT.fx !== 'off') {
      b.cutinFull = { t: 0, dur: 0.4 / (OPT.anim || 1), idx: CUTIN_OWNER[sym] === undefined ? 0 : CUTIN_OWNER[sym], key: jackpot ? 'cutin.jackpot' : 'cutin.reversal', sym };
    }
    /* v2.2 — 777 is the one moment allowed to interrupt with a full cut-in, and
       it pays forward: +1 nudge (cap 3) and +30 rig so the next spin can be rigged. */
    if (jackpot) {
      if (S.nudges < 3) { S.nudges++; badge(t('hud.badge1')); }
      addRig(30);
      cineOn('jackpot', 'jester', { sym });
      jackpotFever({ chain: 4, mul: 2 });
    } else {
      shake(tier === 'triple' ? 9 : 4);
    }
    attackWith(sym, tier);
    if (b.hand && b.hand.retrigger && !b.over) attackWith(sym, tier, true);
    /* v2.2.2 — TWIN REEL: every pair lands a second, weaker strike */
    if (tier === 'pair' && S.relics.indexOf('item_twin_reel') >= 0 && !b.over) attackWith(sym, tier, true);
  }
  lines.cols.forEach((L) => {
    if (S.battle.over) return;
    S.statsLine.matches++;
    if (b.spinQuality === 'none') b.spinQuality = 'triple';
    if (OPT.fx !== 'off') b.cutin = { idx: CUTIN_OWNER[L.sym] === undefined ? 0 : CUTIN_OWNER[L.sym], t: 0, dur: 0.35 / (OPT.anim || 1), sym: L.sym };
    if ((L.sym === 'seven' || (nudge && createdTriple)) && OPT.fx !== 'off') {
      b.cutinFull = { t: 0, dur: 0.4 / (OPT.anim || 1), idx: CUTIN_OWNER[L.sym] === undefined ? 0 : CUTIN_OWNER[L.sym], key: L.sym === 'seven' ? 'cutin.jackpot' : 'cutin.reversal', sym: L.sym };
    }
    if (L.sym === 'seven') {
      if (b.spinQuality !== 'jackpot') {
        b.spinQuality = 'jackpot';
        if (S.nudges < 3) { S.nudges++; badge(t('hud.badge1')); }
        addRig(30);
        cineOn('jackpot', 'jester', { sym: L.sym });
      }
      if (!S.jp) jackpotFever({ chain: 3, mul: 2 });
    } else shake(9);
    attackWith(L.sym, 'column');
    if (b.hand && b.hand.retrigger && !S.battle.over) attackWith(L.sym, 'column', true);
    logLine(t('battle.column', { sym: symLabel(L.sym) }), SYM[L.sym].color);
  });
  markMatchFx();
  // boss phase 3: the seized symbol steals gold
  if (b.bossFx && b.bossFx.seizeSym && cells.some(([, r]) => true)) {
    const seized = cells.some(([c, r]) => S.reels[c][r] === b.bossFx.seizeSym);
    if (seized && S.gold > 0) {
      const steal = Math.max(5, Math.round(S.gold * 0.15));
      S.gold -= steal;
      logLine(t('battle.seized', { n: steal }), PAL.crimHi);
      addFloat(CABLIVE.x + CABLIVE.w / 2, CABLIVE.y + 30, t('battle.seized', { n: steal }), { col: PAL.crimHi, size: 18, life: 1.4 });
      cineOn('seize', 'warden');
    }
  }
}
function markMatchFx() {
  const b = S.battle;
  if (!b) return;
  b.matchOn = 0.35;
}
/* a spin with no line still chips the enemy — no dead turns */
function chipFire() {
  const row = [S.reels[0][1], S.reels[1][1], S.reels[2][1]];
  let dmg = 0, heal = 0;
  row.forEach(sym => {
    if (sym === 'shield') heal += 2;
    else if (sym === 'goblet') heal += 1;
    else dmg += Math.max(2, Math.round(3 * (SYM_POWER[sym] || 1)));
  });
  const targets = aliveEnemies();
  if (dmg > 0 && targets.length) {
    const tg = targets[0];
    tg.hp -= dmg; tg.flash = 1; tg.hit = 0.3;
    S.battle.dmgDealt += dmg;
    addFloat(clamp(tg.x + (Math.random() * 16 - 8), 66, MODE === 'phone' ? W - 66 : 776), (tg.plateY !== undefined ? tg.plateY : tg.y - tg.h - 40) - 22, fmt(dmg), { col: PAL.steel, size: 20 });
    addFx({ k: 'hitfx', x: tg.x, y: tg.y - tg.h * .6, t: 0, life: .24, col: SYM.chip.color, small: true });
    sfx('match', 0.35);
    logLine(t('battle.chipfire', { n: dmg }), 'rgba(180,220,250,0.8)');
    if (tg.hp <= 0) killEnemy(tg);
    if (!aliveEnemies().length) winWave();
  } else if (heal > 0) {
    S.hp = Math.min(S.maxhp, S.hp + heal);
    addFloat(340, 566, '+' + heal, { col: PAL.em, size: 18 });
  }
}
function slowmo(scale, dur) {
  if (!S) return;
  if (S.slow && S.slow.t < S.slow.dur && S.slow.scale <= scale) return;
  S.slow = { scale, dur, t: 0 };
}
function nudgeColumn(c, dir) {
  if (SCR !== 'battle' || !S || !S.battle || S.battle.over) return;
  cineClose(80);
  const b = S.battle;
  if (b.spin.active || b.nudgeLock > 0 || S.nudges <= 0) { sfx('deny', 0.5); return; }
  /* v2.2 — the opening 777 sits on reel 3.  Until the player has landed it,
     a nudge aimed anywhere else only repeats the hint and keeps the token, so
     the one demo moment can't be spent by accident (first battle only). */
  const tutPending = S.battlesFought === 1 && !S.onboarded777 && b.kind === 'battle';
  if (tutPending && c !== 2) {
    NUDGESEL = 2;
    S.hintPulse = 2.4;
    logLine(t(tutorialArmed(b) ? 'battle.tutorial3' : 'battle.tutorial2'), PAL.goldHi);
    sfx('deny', 0.4);
    return;
  }
  let d = dir;
  const invert = !!(b.bossFx && b.bossFx.nudgeInvert);
  if (invert) d = -d;
  const from = S.reels[c].slice();
  const rot = d > 0 ? [from[2], from[0], from[1]] : [from[1], from[2], from[0]];
  b.nudgeAnim = { c, dir: d, t: 0, dur: 0.14, strip: from };
  b.nudgePending = rot;
  S.nudges--;
  S.statsLine.nudges++;
  b.nudgeLock = 0.42;
  NUDGESEL = c;
  S.kbAim = false;
  sfx('nudge', 0.9);
  shake(5); vibrate(12);
  addFx({ k: 'ring', x: CABLIVE.x + (c + .5) * CABLIVE.w / 3, y: CABLIVE.y + CABLIVE.h / 2, r: 44, t: 0, life: .4, col: PAL.cyan });
  if (invert) logLine(t('boss.fx2'), PAL.crimHi);
  saveRunSoon();
}
function rerollPreview() {
  if (SCR !== 'battle' || !S || !S.battle || S.battle.over) return;
  if (S.battle.spin.active) return;
  if (S.rerolls <= 0) { sfx('deny', 0.6); addFloat(1100, 150, t('shop.cant'), { col: PAL.crim, size: 12 }); return; }
  S.rerolls--;
  S.preview = rollPreview();
  sfx('reroll', 0.8);
  logLine(t('battle.rerolled'), PAL.cyanHi);
}

/* ------------------------------------------------------------------ combat */
function aliveEnemies() { return S.battle.enemies.filter(e => e.alive); }
function makeEnemies(kind, wave) {
  const out = [];
  /* v2.1 — both entry battles (node 2 or node 3) share the same scale so the
     right branch no longer opens 24% heavier than the left one. */
  const effWave = (S && S.battlesFought === 1 && kind === 'battle') ? 2 : wave;
  const scale = 1 + effWave * 0.06;
  if (kind === 'boss') {
    out.push(mkEnemy('warden', 1500 + effWave * 20, 0, 0, 1080));
    out[0].phase = 1;
  } else if (kind === 'elite') {
    const pool = ['golem', 'jester', 'ghost'];
    const pick = pool[effWave % 3];
    out.push(mkEnemy(pick, Math.round((300 + effWave * 58) * scale), 0, 0, 1080));
    out.push(mkEnemy(['goblin', 'shark', 'dealer'][(effWave + 1) % 3], Math.round((140 + effWave * 25) * scale), 1, 0, 930));
  } else {
    const pool = ['goblin', 'shark', 'dealer'];
    const picks = pool.slice().sort(() => Math.random() - 0.5);
    const xs = [905, 1048, 1190];
    /* v2.2 — wave 4 only: 186 → 165 per grunt (558 → 495, +34% over the entry
       wave instead of +51%).  Waves 5-10 keep the original curve. */
    const wall = effWave === 4 ? 0.885 : 1;
    picks.forEach((k, i) => out.push(mkEnemy(k, Math.round((70 + effWave * 20) * scale * wall), i, i, xs[i])));
  }
  return out;
}
/* v2.1 — one source of truth for the phone portrait layout.  Bands are
   measured in CSS px (what the thumb actually gets) and converted with P().
   Bottom stack is fixed; the enemy stage takes what is left after the ally
   portrait bar and the cabinet, so the boss HP plate can never reach the
   portraits on short viewports (address-bar 700~740 px). */
function phoneBands() {
  const P = (n) => n / PXS;
  const cssH = H * PXS;
  const ctrlH = Math.round(clamp(cssH * 0.118, 100, 150));
  const ctrlY = cssH - 14 - ctrlH;
  const nextH = Math.round(clamp(cssH * 0.084, 58, 110));
  const nextY = ctrlY - 11 - nextH;
  const rigH = 30;
  const rigY = nextY - rigH;
  const cabBottom = rigY - 6;
  const hudH = 84;
  /* v2.2 — the ally bust bar grew from 10% to 13% of the screen (small faces
     read as objects at 10%), and the enemy stage takes up to 16%. */
  const allyH = Math.round(clamp(cssH * 0.130, 96, 132));
  let allyY = Math.max(hudH + 132, Math.round(cssH * 0.30));
  let cabY = allyY + allyH + 8;
  const minCab = 150;
  if (cabBottom - cabY < minCab) {
    cabY = Math.max(hudH + 108, cabBottom - minCab);
    allyY = cabY - 8 - allyH;
  }
  const cabH = Math.max(120, cabBottom - cabY);
  return {
    P, cssH, ctrlH, ctrlY, nextH, nextY, rigH, rigY, cabBottom, hudH,
    allyH, allyY, cabY, cabH, stageTop: hudH + 10, stageBottom: allyY - 6
  };
}
/* place enemies + nameplates for the active layout (desktop / phone) */
function layoutEnemies() {
  const b = S && S.battle;
  if (!b) return;
  if (MODE === 'phone') {
    const B = phoneBands(), P = B.P;
    const floor = B.stageBottom, top = B.stageTop;
    const stageH = floor - top;
    b.enemies.forEach((e, i) => {
      if (e.boss) {
        e.x = W / 2;
        e.y = P(floor);
        e.h = P(Math.max(58, floor - top - 50));
        e.plateY = P(top);
      } else {
        const maxH = Math.max(40, floor - top - 46);
        const maxE = Math.round(clamp(H * PXS * 0.16, 118, 250));
        const hc = b.kind === 'elite' ? (i ? Math.min(96, maxH * 0.72) : Math.min(150, maxH)) : Math.min(maxE, maxH);
        const xs = b.kind === 'elite' ? [W * 0.30, W * 0.70] : [W * 0.18, W * 0.50, W * 0.82];
        e.x = xs[i] === undefined ? xs[xs.length - 1] : xs[i];
        e.y = P(floor);
        e.h = P(hc);
        e.plateY = P(floor - hc - 46);
      }
    });
    return;
  }
  const cabY = Math.round(H * 0.395);
  const floor = 690;
  b.enemies.forEach((e, i) => {
    if (e.boss) {
      e.x = 1046;
      e.y = floor;
      e.h = 236;
    } else if (b.kind === 'elite') {
      e.x = i ? 950 : 1105;
      e.y = floor;
      e.h = i ? 176 : 214;
    } else {
      const xs = [880, 1012, 1144];
      e.x = xs[i] === undefined ? xs[2] : xs[i];
      e.y = floor;
      e.h = 168;
    }
    e.plateY = e.y - e.h - 76;
  });
}
function mkEnemy(id, hp, slot, idx, x) {
  const d = ENEMY_DEF[id];
  const interval = id === 'warden' ? 6.8 : d.elite ? 7.4 : (8.6 - S.wave * 0.12);
  return {
    id, key: d.key, nameKey: d.name, role: d.role, elite: !!d.elite, boss: !!d.boss,
    hp, maxhp: hp, x, y: 690, h: d.h, slot,
    timer: interval * (0.62 + idx * 0.2), interval,
    flash: 0, flashT: 0, hit: 0, lunge: 0, deadT: 0, alive: true, phase: 1, freeze: 0, idlePh: Math.random() * TAU
  };
}
function startBattle(kind) {
  const st = S.stats;
  S.battlesFought = (S.battlesFought || 0) + 1;
  S.battle = {
    kind, enemies: makeEnemies(kind, S.node), spin: { active: false, t: 0, dur: 1, stops: [0, 0, 0], stopped: [true, true, true] },
    over: false, clearT: 0, clearDone: false, defeatT: 0,
    spinCount: 0, safeUsed: false, last: null, matchCells: [], matchOn: 0, nudgeLock: 0,
    heroPose: [0, 0, 0], log: [], dmgDealt: 0, dmgTaken: 0,
    nudgeAnim: null, bossFx: null, hand: null, hitT: 0,
    cutin: null, cutinFull: null, firstBattle: S.battlesFought === 1
  };
  layoutEnemies();
  S.hp = Math.min(S.maxhp, Math.max(S.hp, 1));
  S.rerolls = S.stats.rerolls;
  if (S.relics.indexOf('item_golden_dice') >= 0) S.rerolls++;
  if (S.relics.indexOf('item_thunder_battery') >= 0) addRig(30);
  /* v2.2.2 — BLOOD PACT: 8 HP up front, +25% damage for this battle only */
  if (S.relics.indexOf('item_blood_pact') >= 0) {
    const pay = Math.max(0, Math.min(8, S.hp - 1));
    S.hp -= pay;
    S.battle.pact = true;
    if (pay > 0) {
      logLine(t('battle.pact', { n: pay }), PAL.wineHi);
      addFloat(340, 566, t('battle.pacthp', { n: pay }), { col: PAL.wineHi, size: 18 });
      sfx('hurt', 0.5);
    }
  }
  S.rig = clamp(S.rig, 0, 100);
  S.combo = 0;
  /* v2.1 — the boss P1 "1 cell masked" rule is live from the very first spin
     (v2.0 built bossFx only when the phase number went up, i.e. from P2). */
  if (kind === 'boss') S.battle.bossFx = { mask: true, nudgeInvert: false, seizeSym: null };
  S.preview = rollPreview();
  S.reels = rollGrid(S.preview);
  S.floats = []; S.fx = [];
  SCR = 'battle';
  S.screen = 'battle';
  S.bossIntro = kind === 'boss' ? (OPT.fx === 'off' ? 0.7 : 2.4) : 0;
  // v2.1 — the longer map adds two fights; the boss entrance heals the squad
  if (kind === 'boss') {
    const regen = Math.min(S.maxhp - S.hp, 25);
    if (regen > 0) {
      S.hp += regen;
      logLine(t('battle.bossentry', { n: regen }), PAL.em);
    }
  }
  logLine('WAVE ' + S.node + ' — ' + (kind === 'boss' ? t('enemy.warden') : kind === 'elite' ? t('role.elite') : t('map.node.battle')), PAL.goldHi);
  if (kind === 'boss') { sfx('boss', 1); shake(14); flash(0.5); }
  else sfx('charge', 0.35);
  /* the elite is the one non-boss meeting worth a frame — it happens once or
     twice a run and uses the fifth art cut the board already approved */
  if (kind === 'elite') cineOn('clash', 'duelist');
  saveRun();
}

function attackWith(sym, tier, retrig) {
  const b = S.battle;
  if (!b || b.over) return;
  const targets = aliveEnemies();
  if (!targets.length) return;
  const comboMul = 1 + Math.min(2.0, S.combo * 0.07) * (1 + (S.stats.comboDmg || 0));
  const base = (30 + S.wave * 5) * (tier === 'triple' ? 2.9 : tier === 'pair' ? 1.0 : 2.0);
  const synMul = 1 + S.syn.crimson * 0.18;
  const handMul = b.hand ? (tier === 'pair' ? 1 + (b.hand.mul - 1) * 0.45 : b.hand.mul) : 1;
  const rMul = retrig ? 0.7 : 1;
  /* v2.2.2 synergy relics */
  const chainMul = S.relics.indexOf('item_chain_lock') >= 0 ? 1 + S.combo * 0.05 : 1;
  const lowHp = S.hp / Math.max(1, S.maxhp) <= 0.30;
  const lastStand = S.relics.indexOf('item_last_stand') >= 0 && lowHp;
  const pactMul = b.pact ? 1.25 : 1;
  const critBonus = (S.relics.indexOf('item_lucky_clover') >= 0 ? 0.08 : 0) + S.syn.gilded * 0.06 + (lastStand ? 0.20 : 0);
  const baseCrit = clamp(S.stats.crit + critBonus + (sym === 'goblet' ? 0.06 : 0), 0, 0.75);

  const hit = (target, mul) => {
    if (!target || !target.alive) return 0;
    const crit = Math.random() < baseCrit;
    let dmg = base * (SYM_POWER[sym] || 1) * mul * comboMul * synMul * handMul * rMul * S.stats.dmgMul * chainMul * pactMul;
    if (sym === 'seven') {
      dmg *= 1.25;
      if (S.relics.indexOf('item_gilded_seven') >= 0) dmg *= 1.4;
      if (lastStand) dmg *= 1.4;
    }
    dmg *= (0.9 + Math.random() * 0.2);
    if (crit) dmg *= 1.9;
    dmg = Math.max(1, Math.round(dmg));
    if (!S.best || dmg > S.best.dmg) S.best = { dmg, sym, crit };
    target.hp -= dmg;
    /* v2.2 (I1/I4) — the freeze belongs to the creature that was hit, not to the
       whole battle: three simultaneous hits used to stop the clock for 135 ms.
       The flash is a hard white beat before it decays. */
    const sto = (tier === 'triple' || tier === 'column') ? 0.09 : crit ? 0.07 : 0.04;
    target.freeze = Math.max(target.freeze || 0, sto);
    target.flash = 1; target.flashT = 0.06; target.hit = 0.32;
    b.dmgHitstop = Math.max(b.dmgHitstop || 0, sto);
    b.dmgDealt += dmg;
    // damage lane: above the nameplate, never on the HP bar / DOWN label
    const fy = (target.plateY === undefined ? target.y - target.h - 34 : target.plateY) - 20 - Math.random() * 8;
    /* v2.1 — keep big CRIT numbers inside the arena so they never slide under
       the right-hand card column (desktop) / off-screen (phone). */
    const fx = clamp(target.x + (Math.random() * 26 - 13), 66, MODE === 'phone' ? W - 66 : 776);
    /* v2.2 (D2) — when the eight multipliers stack past ×5, say which ones did it. */
    const prod = (SYM_POWER[sym] || 1) * mul * comboMul * synMul * handMul * rMul * (crit ? 1.9 : 1);
    let sub = null;
    if (prod >= 5) {
      const parts = [];
      const tierMul = tier === 'triple' ? 2.9 : tier === 'pair' ? 1 : 2.0;
      if (tierMul > 1) parts.push(t('break.tier', { n: tierMul.toFixed(1), kind: t(tier === 'triple' ? 'break.kind.triple' : tier === 'pair' ? 'break.kind.pair' : 'break.kind.column') }));
      if (comboMul > 1.02) parts.push(t('break.combo', { n: comboMul.toFixed(2) }));
      if (crit) parts.push(t('break.crit', { n: '1.9' }));
      if (handMul > 1.02) parts.push(t('break.hand', { n: handMul.toFixed(2) }));
      sub = parts.slice(0, 3).join(' · ');
    }
    addFloat(fx, fy, fmt(dmg), {
      col: crit ? PAL.goldHi : SYM[sym].color, crit, size: crit ? 34 : 26,
      label: crit ? t('hud.critlabel') : null, sub
    });
    addFx({ k: 'hitfx', x: target.x, y: target.y - target.h * 0.58, t: 0, life: crit ? 0.3 : 0.24, col: SYM[sym].color, crit, big: tier === 'triple' || tier === 'column' });
    if (crit) { sfx('crit', 0.9); shake(6); flash(0.18); vibrate([0, 18, 30, 26]); }
    else sfx('match', 0.55);
    /* v2.2.2 — a four-figure number deserves its own impact */
    if (dmg >= 800) {
      addFloat(fx + 12, fy - 30, t('jp.big'), { col: PAL.goldHi, size: crit ? 22 : 19, life: 0.9, vy: -34, delay: 0.12 });
      shake(9); waBigHit(dmg);
    }
    if (sym === 'seven' && (tier === 'triple' || tier === 'column')) coinBurst(target.x, target.y - target.h * 0.5, 14, 3);
    if (target.hp <= 0) killEnemy(target);
    return dmg;
  };

  // hero pose
  const heroIdx = sym === 'sword' ? 0 : sym === 'bolt' ? 2 : sym === 'goblet' ? 1 : 0;
  b.heroPose[heroIdx] = 1;
  if (tier === 'triple' || tier === 'column') {
    slowmo(tier === 'triple' ? 0.35 : 0.5, tier === 'triple' ? 0.45 : 0.25);
    if (S.relics.indexOf('item_crown777') >= 0 && sym === 'seven') {
      S.hp = Math.min(S.maxhp, S.hp + Math.round(S.maxhp * 0.12));
      addFloat(360, 566, t('battle.heal', { n: Math.round(S.maxhp * 0.12) }), { col: PAL.em, size: 22 });
    }
    if (S.syn.crimson > 0) {
      S.hp = Math.min(S.maxhp, S.hp + S.syn.crimson * 2);
      addFloat(430, 566, '+' + (S.syn.crimson * 2), { col: PAL.crimHi, size: 16 });
    }
  }

  if (sym === 'sword') {
    const tgt = targets[0];
    const sx = 470, sy = 520;
    addFx({ k: 'slash', x: tgt.x, y: tgt.y - tgt.h * 0.55, t: 0, life: 0.38, col: PAL.cyanHi });
    hit(tgt, 1.15);
    if (S.syn.storm > 0 && targets[1]) {
      const t2 = targets[1];
      addFx({ k: 'bolt', x0: sx, y0: sy, x1: t2.x, y1: t2.y - t2.h * 0.6, t: 0, life: 0.34, col: PAL.violet });
      hit(t2, 0.35 * (1 + S.syn.storm * 0.2));
    }
    shake(6); flash(0.2);
  } else if (sym === 'bolt') {
    const list = targets.slice(0, 1 + S.syn.storm);
    list.forEach((tg, i) => {
      addFx({ k: 'bolt', x0: 600 - 40, y0: 520, x1: tg.x, y1: tg.y - tg.h * 0.6, t: 0, life: 0.4, col: i ? PAL.violetHi : PAL.orange });
      hit(tg, i ? 0.55 : 1.0);
    });
    shake(5); flash(0.16);
  } else if (sym === 'goblet') {
    const tgt = targets[0];
    addFx({ k: 'shards', x: tgt.x, y: tgt.y - tgt.h * 0.55, t: 0, life: 0.5, col: PAL.magHi });
    hit(tgt, 1.35);
    shake(6);
  } else if (sym === 'star') {
    targets.forEach(tg => {
      addFx({ k: 'beam', x0: 540, y0: 470, x1: tg.x, y1: tg.y - tg.h * 0.6, t: 0, life: 0.42, col: PAL.gold });
      hit(tg, 0.62 * (S.relics.indexOf('item_star_forge') >= 0 ? 1.5 : 1));
    });
    const g = Math.round(10 * S.stats.goldMul * (S.relics.indexOf('item_star_forge') >= 0 ? 1.5 : 1));
    S.gold += g;
    addFloat(560, 596, '+' + g + 'g', { col: PAL.goldHi, size: 18 });
    flash(0.2); shake(5);
  } else if (sym === 'shield') {
    const heal = Math.round(3 + S.wave * 0.6);
    S.hp = Math.min(S.maxhp, S.hp + heal);
    addFloat(340, 566, t('battle.heal', { n: heal }), { col: PAL.em, size: 20 });
    addFx({ k: 'ring', x: 380, y: 610, r: 60, t: 0, life: 0.6, col: PAL.em });
    targets.forEach(tg => hit(tg, 0.42));
    sfx('heal', 0.6);
  } else if (sym === 'dice') {
    for (let i = 0; i < 4; i++) {
      const tg = targets[(Math.random() * targets.length) | 0];
      if (!tg) continue;
      addFx({ k: 'die', x: 520 + Math.random() * 60, y: 500 + Math.random() * 40, x1: tg.x, y1: tg.y - tg.h * 0.6, t: 0, life: 0.5, col: PAL.gold });
      hit(tg, 0.34);
    }
    shake(6);
  } else if (sym === 'chip') {
    targets.forEach(tg => {
      coinBurst(tg.x, tg.y - tg.h * 0.55, 4, 1.6);
      hit(tg, 0.52);
    });
    shake(6);
  } else if (sym === 'seven') {
    const big = tier === 'triple' || tier === 'column';
    targets.forEach(tg => {
      addFx({ k: 'burst', x: tg.x, y: tg.y - tg.h * 0.55, t: 0, life: 0.7, col: PAL.gold, r: 70 });
      hit(tg, 1.15);
      coinBurst(tg.x, tg.y - tg.h * 0.5, 10, 3.2);
    });
    if (big) {
      addFx({ k: 'j7', x: W / 2, y: 250, t: 0, life: 1.0, col: PAL.platinum });
      if (!S.jp) jackpotFever({ kind: 'fever', chain: 3, mul: 3 });
      else shake(12);
    }
  }
  const alive = aliveEnemies();
  if (!alive.length) winWave();
}

function killEnemy(e) {
  e.alive = false; e.deadT = 0; e.hp = 0;
  coinBurst(e.x, e.y - e.h * 0.5, 12, 2.8);
  if (e.boss) jackpotFever({ kind: 'boss', chain: 3, mul: 2 });
  /* v2.2 — a death leaves six pieces behind before the body fades. */
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
    const sp = 70 + Math.random() * 150;
    addFx({ k: 'shard', x: e.x, y: e.y - e.h * (0.3 + Math.random() * 0.35), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, life: 0.55 + Math.random() * 0.3, col: e.boss ? PAL.gold : PAL.crim, r: 3 + Math.random() * 3 });
  }
  addFloat(e.x, (e.plateY === undefined ? e.y - e.h : e.plateY) + 64, 'DOWN', { col: PAL.goldHi, size: 18, life: 1.2 });
  shake(6); vibrate(10);
}

function winWave() {
  const b = S.battle;
  if (b.over) return;
  b.over = true;
  b.spin.active = false;
  b.clearT = 0;
  b.clearDone = true;
  const reward = Math.round((80 + S.node * 26) * S.stats.goldMul * (1 + S.syn.gilded * 0.25));
  S.gold += reward;
  const heal = b.kind === 'boss' ? 0 : 20;
  S.hp = Math.min(S.maxhp, S.hp + heal);
  S.lastReward = reward;
  S.lastHeal = heal;
  sfx(b.kind === 'boss' ? 'victory' : 'clear', 1);
  flash(0.35);
  if (b.kind === 'boss') slowmo(0.3, 1.2);
  logLine(t('battle.clear') + '  +' + reward + 'g', PAL.goldHi);
}
function bossPhaseCheck() {
  const b = S.battle;
  if (!b || b.kind !== 'boss') return;
  const boss = b.enemies[0];
  if (!boss || !boss.alive) return;
  const p = boss.hp / boss.maxhp;
  const want = p < 0.34 ? 3 : p < 0.67 ? 2 : 1;
  if (want > boss.phase) {
    boss.phase = want;
    boss.interval = want === 3 ? 4.8 : want === 2 ? 5.6 : 6.8;
    boss.timer = Math.min(boss.timer, 1.4);
    b.bossFx = {
      mask: want >= 1,
      nudgeInvert: want >= 2,
      seizeSym: want >= 3 ? (b.bossFx && b.bossFx.seizeSym) || SYM_KEYS[(Math.random() * 7) | 0] : null
    };
    sfx('boss', 0.5); shake(10); flash(0.2);
    logLine(t('battle.phase', { n: want }), PAL.crimHi);
    logLine(want === 3 ? t('boss.fx3', { sym: SYM[b.bossFx.seizeSym].label }) : want === 2 ? t('boss.fx2') : t('boss.fx1'), PAL.crimHi);
    /* v2.2 — a phase flip is worth a frame; the panel says which phase just began. */
    cineOn('phase', 'warden', { phase: want });
  }
}

function enemyAttack(e) {
  const b = S.battle;
  e.lunge = 0.45;
  /* v2.2 — wave 4 was the wall: both sides of the table agree it opened 51%
     heavier than wave 2 while the squad had barely grown, so its hits land 10%
     softer as well as on smaller HP pools. */
  const soften = (S.wave >= 4 && S.wave <= 5) ? 0.9 : 1;
  const dmgBase = (e.boss ? 9 + e.phase * 2 : e.elite ? 7 + S.wave * 0.45 : 4.5 + S.wave * 0.42) * (S.battle.firstBattle ? 0.8 : 1) * soften;
  const dmg = Math.max(2, Math.round(dmgBase * (0.85 + Math.random() * 0.3)));
  S.hp -= dmg;
  b.dmgTaken += dmg;
  addFloat(300 + Math.random() * 150, 540 + Math.random() * 14, '-' + dmg, { col: PAL.crimHi, size: 26 });
  addFx({ k: 'ring', x: 400, y: 610, r: 44, t: 0, life: 0.35, col: PAL.crim });
  shake(8); flash(0.12);
  sfx('hurt', 0.9);
  if (S.hp <= 0) { S.hp = 0; defeat(); }
}
function defeat() {
  const b = S.battle;
  if (b.over) return;
  b.over = true; b.defeat = true; b.defeatT = 0;
  if (b.spin) b.spin.active = false;
  sfx('defeat', 1);
  flash(0.3);
}

/* ------------------------------------------------------------------ flow / navigation */
function gotoTitle() {
  if (S) { S.cardOpen = false; S.cardImg = null; }
  if (S && S.dead) S = null;
  SCR = 'title'; SAVE = !!localStorage.getItem(RUN_KEY);
  if (S) { S.paused = false; S.aiming = false; }
  sfx('click', 0.5);
}
function gotoArmory(mode) {
  if (S && S.dead) S = null;
  ARMORY.mode = mode || 'view';
  ARMORY.sel = 0;
  SCR = 'armory';
  sfx('click', 0.5);
}
function gotoOptions(back) {
  OPT_BACK = back || 'title';
  SCR = 'options';
  sfx('click', 0.5);
}
/* v2.2 — one tutorial screen.  It appears before the first run of a browser and
   from the title/options menu afterwards. */
let TUT_FROM = 'run';
function gotoTutorial(from) {
  TUT_FROM = from || 'menu';
  SCR = 'tutorial';
  sfx('click', 0.5);
}
function tutorialGo() {
  OPT.tutSeen = true; saveOpts();
  if (TUT_FROM === 'run') { newRun(); sfx('charge', 0.5); }
  else { SCR = 'title'; sfx('click', 0.5); }
}
function gotoMap() {
  if (!S) return;
  /* v2.2.1 demo — the run ends the moment the player would step past wave 5,
     so every road to the map (battle clear, shop/altar leave, ESC) is gated
     here instead of at each caller. */
  if (demoGateDue()) { gotoDemo(); return; }
  S.screen = 'map'; S.battle = null; S.paused = false; S.cine = null; S.badge = null;
  SCR = 'map';
  S.rig = clamp(S.rig, 0, 100);
  saveRun();
  sfx('click', 0.5);
}
/* v2.2.1 — wave-5 demo gate */
function demoGateDue() { return DEMO && !!S && S.node >= DEMO_LAST_WAVE; }
function waveLabel(n) { return DEMO ? t('hud.wave.demo', { n }) : t('hud.wave', { n }); }
function waveTotal() { return DEMO ? DEMO_LAST_WAVE : LAST_NODE; }
function gotoDemo() {
  if (!S) return;
  S.screen = 'demo';
  S.paused = false; S.aiming = false; S.kbAim = false;
  /* v2.2.2 — a card left open on the clear panel must not sit over the demo
     screen (its buttons would cover the panel's own share row) */
  S.cardOpen = false; S.cardImg = null; S.cardLive = false;
  S.battle = null; S.cine = null; S.badge = null;
  DEMO_T0 = T;
  SCR = 'demo';
  /* v2.2.1 — the demo save is cut here on purpose: CONTINUE must not be able to
     walk a stored run toward wave 6. */
  clearRun();
  sfx('victory', 0.85);
  flash(0.22);
}
function demoAgain() {
  sfx('charge', 0.6);
  newRun();
}
function demoTapLocked(id) {
  sfx('deny', 0.6);
  LOCK_MSG = { text: t('demo.lock.toast'), until: T + 2.4 };
  DEMO_T0 = T;
}
function travel(id) {
  if (!S) return;
  /* a demo-locked node never loads: it explains itself and stays put */
  if (DEMO && id > DEMO_LAST_WAVE) { demoTapLocked(id); return; }
  if (!isReachable(id)) return;
  const n = nodeById(id);
  S.node = id; S.wave = id;
  if (S.visited.indexOf(id) < 0) S.visited.push(id);
  S.combo = 0; S.lastMatch = null;
  S.log = [];
  if (n.type === 'battle' || n.type === 'elite' || n.type === 'boss') {
    startBattle(n.type === 'boss' ? 'boss' : n.type === 'elite' ? 'elite' : 'battle');
  } else if (n.type === 'shop') {
    S.shopStock = makeShopStock(4);
    S.shopRerolled = false;
    S.shopSel = -1;
    S.screen = 'shop'; SCR = 'shop'; saveRun(); sfx('click', 0.6);
  } else if (n.type === 'altar') {
    S.altarCards = CARD_DEFS.map(c => c.id).sort(() => Math.random() - 0.5);
    S.altarChosen = null;
    SCR = 'altar'; S.screen = 'altar'; saveRun(); sfx('click', 0.6);
  }
}
function endRun(victory) {
  if (!S) return;
  S.result = victory ? 'victory' : 'defeat';
  S.resultT = 0;
  S.dead = true;
  S.aiming = false;
  S.cardOpen = false; S.cardImg = null; S.cardLive = false;
  SCR = 'end';
  clearRun();
  sfx(victory ? 'victory' : 'defeat', 1);
}
function shopProjLine(item) {
  if (!S) return null;
  const now = clamp(S.stats.crit + (S.relics.indexOf('item_lucky_clover') >= 0 ? 0.08 : 0) + S.syn.gilded * 0.06, 0, 0.75);
  let add = 0;
  if (item.id === 'item_lucky_clover') add = 0.08;
  if (!add) return null;
  const after = clamp(now + add, 0, 0.75);
  return t('shop.proj', { a: (1 + now * 0.9).toFixed(2), b: (1 + after * 0.9).toFixed(2) });
}
function makeShopStock(n) {
  const owned = S.relics;
  const pool = ITEMS.filter(it => owned.indexOf(it.id) < 0);
  const out = [];
  const copy = pool.slice();
  for (let i = 0; i < n && copy.length; i++) {
    const k = (Math.random() * copy.length) | 0;
    out.push({ id: copy[k].id, sold: false });
    copy.splice(k, 1);
  }
  return out;
}
function buyItem(idx) {
  if (!S || SCR !== 'shop') return;
  const slot = S.shopStock[idx];
  if (!slot || slot.sold) { sfx('deny', 0.6); return; }
  const item = ITEMS.find(i => i.id === slot.id);
  if (S.relics.length >= 8) { sfx('deny', 0.7); SHOPMSG = { text: t('shop.max'), t: 0 }; return; }
  if (S.gold < item.price) { sfx('deny', 0.7); SHOPMSG = { text: t('shop.cant'), t: 0 }; return; }
  S.gold -= item.price;
  S.relics.push(item.id);
  slot.sold = true;
  SHOPMSG = { text: t('shop.bought', { name: itemName(item) }), t: 0 };
  if (item.id === 'item_lucky_clover') S.stats.crit = clamp(S.stats.crit + 0.08, 0, 0.75);
  if (item.id === 'item_golden_dice' || item.id === 'item_thunder_battery') S.rerolls += 1;
  if (item.id === 'item_neon_magnet') S.stats.goldMul += 0.4;
  if (item.id === 'item_thunder_battery') addRig(30);
  if (item.id === 'item_hourglass') { /* speed applied at spin start */ }
  sfx('buy', 0.9);
  saveRun();
}
let SHOPMSG = null;
function rerollShop() {
  if (!S || SCR !== 'shop') return;
  const cost = S.shopRerolled ? 40 : 0;
  if (S.gold < cost) { sfx('deny', 0.7); SHOPMSG = { text: t('shop.cant'), t: 0 }; return; }
  S.gold -= cost;
  S.shopStock = makeShopStock(4);
  S.shopRerolled = true;
  SHOPMSG = { text: cost ? t('battle.rerolled') : t('shop.freereroll'), t: 0 };
  sfx('reroll', 0.8);
  saveRun();
}
function pickPact(id) {
  if (!S || SCR !== 'altar' || S.altarChosen) return;
  S.syn[id] = (S.syn[id] || 0) + 1;
  S.altarChosen = id;
  S.hp = Math.min(S.maxhp, S.hp + 10);
  sfx('charge', 1);
  flash(0.3);
  saveRun();
}
function logLine(text, col) {
  if (!S) return;
  S.log.unshift({ text, col: col || 'rgba(190,225,255,0.9)', t: 0 });
  if (S.log.length > 6) S.log.length = 6;
}
let saveTimer = 0;
function saveRunSoon() { saveTimer = 1.5; }

/* ------------------------------------------------------------------ input */
const MOUSE = { x: -999, y: -999, down: false };
let HOTS = [], HOVER = null, DRAG = null;

function toLocal(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
}
function hitTest(p) {
  for (let i = HOTS.length - 1; i >= 0; i--) {
    const h = HOTS[i];
    if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) return h;
  }
  return null;
}
function hot(id, x, y, w, h, fn, opts) { HOTS.push(Object.assign({ id, x, y, w, h, fn }, opts || {})); }
function hovered(id) { return HOVER === id; }

canvas.addEventListener('pointermove', ev => {
  const p = toLocal(ev);
  MOUSE.x = p.x; MOUSE.y = p.y;
  if (DRAG) { DRAG.fn(MOUSE.x); }
  updateAimAt(p);
});
canvas.addEventListener('pointerdown', ev => {
  ev.preventDefault();
  startAudio();
  const p = toLocal(ev);
  MOUSE.down = true;
  const h = hitTest(p);
  if (h) {
    if (h.slider) { DRAG = { fn: h.slider }; h.slider(p.x); }
    else { h.fn(); }
  }
  updateAimAt(p);
});
function updateAimAt(p) {
  if (!S) return;
  if (SCR !== 'battle' || !S.battle || S.battle.over || S.paused) { S.aiming = false; return; }
  const c = CABLIVE;
  const inReels = p.x >= c.x - 14 && p.x <= c.x + c.w + 14 && p.y >= c.y - 34 && p.y <= c.y + c.h + 34;
  /* v2.2.1 — the ▲▼ nudge pad sits outside the reel rect, so reaching for it
     dropped bullet-time the moment the pointer left the reels.  A hit flagged
     aim:true (desk pad, phone pad, column pills) keeps the 0.05× aim alive. */
  const hz = inReels ? null : hitTest(p);
  const onNudge = !!(hz && hz.aim);
  S.aiming = (inReels || onNudge || !!S.kbAim) && S.nudges > 0 && !S.battle.spin.active;
}
window.addEventListener('pointerup', () => { MOUSE.down = false; DRAG = null; });
canvas.addEventListener('pointerleave', () => { MOUSE.x = -999; MOUSE.y = -999; if (S && !S.kbAim) S.aiming = false; });

window.addEventListener('keydown', ev => {
  startAudio();
  const k = ev.key;
  if (k === 'Escape') {
    if (UI.codex) { UI.codex = false; sfx('click', 0.4); return; }
    if (SCR === 'demo') { gotoTitle(); return; }
    if (SCR === 'tutorial') { SCR = TUT_FROM === 'run' ? 'armory' : 'title'; sfx('click', 0.4); return; }
    if (SCR === 'battle' && S && S.battle && !S.battle.over) { S.paused = !S.paused; sfx('click', 0.5); }
    else if (SCR === 'options') { SCR = OPT_BACK; }
    else if (SCR === 'armory') { SCR = 'title'; }
    else if (SCR === 'shop' || SCR === 'altar') { gotoMap(); }
    return;
  }
  /* v2.2 — the codex opens from every screen (it used to exist only inside a
     battle draw call, so title / armory / options had a dead C key). */
  if (k === 'c' || k === 'C') { UI.codex = !UI.codex; sfx('click', 0.4); return; }
  if (SCR === 'demo') {
    if (k === ' ' || k === 'Enter') { ev.preventDefault(); demoAgain(); }
    return;
  }
  if (SCR === 'battle' && S && S.battle && !S.paused) {
    if (UI.codex) return;
    if (k === ' ') { ev.preventDefault(); startSpin(); }
    if (k === 'r' || k === 'R') rerollPreview();
    if (k === '1' || k === '2' || k === '3') { NUDGESEL = parseInt(k, 10) - 1; S.kbAim = true; S.aiming = S.nudges > 0; sfx('click', 0.4); }
    if (k === 'ArrowUp') { ev.preventDefault(); nudgeColumn(NUDGESEL, -1); }
    if (k === 'ArrowDown') { ev.preventDefault(); nudgeColumn(NUDGESEL, 1); }
  } else if (SCR === 'title') {
    if (k === ' ') { if (localStorage.getItem(RUN_KEY)) continueRun(); else gotoArmory('run'); }
  } else if (SCR === 'armory') {
    if (k >= '1' && k <= '4') { ARMORY.sel = parseInt(k, 10) - 1; sfx('click', 0.4); }
    if (k === 'Enter') { if (ARMORY.mode === 'run') beginFromArmory(); else SCR = 'title'; }
  } else if (SCR === 'shop' || SCR === 'altar') {
    if (k === 'Enter') gotoMap();
  }
});
let NUDGESEL = 1;

/* ------------------------------------------------------------------ ui helpers */
function btn(id, x, y, w, h, label, o) {
  o = o || {};
  const hov = hovered(id);
  button(ctx, x, y, w, h, label, {
    hot: o.primary || hov && o.hoverHot, size: o.size || 11.5, key: o.key,
    color: o.color, stroke: o.stroke, letter: o.letter === undefined ? ls(2.2) : o.letter,
    icon: o.icon
  });
  if (hov && !o.primary) {
    ctx.save(); rrPath(ctx, x, y, w, h, 6);
    ctx.strokeStyle = 'rgba(150,220,255,0.55)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
  }
  if (o.onClick) hot(id, x, y, w, h, () => { sfx('click', 0.55); o.onClick(); });
  return hov;
}
function wrapText(str, x, y, maxW, lineH, size, o) {
  o = o || {};
  ctx.save();
  ctx.font = `${o.weight || 600} ${size}px ${UIFONT}`;
  const words = LANG === 'en' ? String(str).split(' ') : String(str).split('');
  const sep = LANG === 'en' ? ' ' : '';
  let line = '', ly = y, lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + sep + words[i] : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      txt(ctx, line, x, ly, { size, color: o.color, align: o.align || 'left', letter: ls(o.letter === undefined ? 0.4 : o.letter), weight: o.weight || 600 });
      line = words[i]; ly += lineH; lines++;
      if (o.maxLines && lines >= o.maxLines) { line = ''; break; }
    } else line = test;
  }
  if (line) txt(ctx, line, x, ly, { size, color: o.color, align: o.align || 'left', letter: ls(o.letter === undefined ? 0.4 : o.letter), weight: o.weight || 600 });
  ctx.restore();
  return ly;
}
function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/* ------------------------------------------------------------------ header */
/* ------------------------------------------------------------------ crew pieces */
function logoText(str, x, y, size, o) {
  o = o || {};
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.font = `900 ${size}px Cinzel`;
  ctx.letterSpacing = (o.letter === undefined ? 2 : o.letter) + 'px';
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(37,232,255,0.5)'; ctx.filter = 'blur(14px)';
  ctx.fillText(str, x - size * .035, y + size * .018);
  ctx.fillStyle = 'rgba(255,46,166,0.45)';
  ctx.fillText(str, x + size * .04, y - size * .014);
  ctx.restore();
  const tg = vGrad(ctx, 0, y - size * .55, 0, size * 1.1, [[0, '#fff8e2'], [.32, '#ffd98a'], [.52, '#ffb238'], [.72, '#e08c1e'], [1, '#ffcf7a']]);
  ctx.shadowColor = 'rgba(255,150,40,0.9)'; ctx.shadowBlur = size * .36;
  ctx.fillStyle = tg; ctx.fillText(str, x, y);
  ctx.shadowBlur = size * .14; ctx.fillText(str, x, y);
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1, size * .012); ctx.strokeStyle = 'rgba(255,245,220,0.5)'; ctx.strokeText(str, x, y);
  ctx.restore();
}
function stand(key, x, floor, h, o) {
  o = o || {};
  const col = o.col || PAL.cyan;
  /* v2.2 — every standing body breathes: scaleY 1.000↔1.012 over 2.4 s with a
     per-entity phase, and the contact shadow widens with it.  Enemies used to
     stand perfectly still. */
  const ph = o.phase === undefined ? 0 : o.phase;
  const br = o.breathe === false ? 1 : 1 + 0.006 * Math.sin(T / 0.382 + ph);
  const shw = o.breathe === false ? 1 : 1 + 0.06 * Math.sin(T / 0.382 + ph);
  if (o.shadow !== false) {
    ctx.save(); ctx.globalAlpha *= .55;
    const sg = ctx.createRadialGradient(x, floor - 2, 2, x, floor - 2, h * .30);
    sg.addColorStop(0, 'rgba(0,0,0,0.92)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(x, floor - 2, h * .30 * shw, h * .045, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  glowDisc(ctx, x, floor - h * .42, h * .46, col, .12);
  drawSprite(ctx, key, x, floor, h, {
    alpha: o.alpha, rot: o.rot, flip: o.flip, glow: o.glow === undefined ? .22 : o.glow,
    glowColor: col, glowBlur: 22, flash: o.flash === undefined ? 0 : Math.min(0.7, o.flash),
    sy: (o.sy === undefined ? 1 : o.sy) * br, sx: o.sx
  });
  if (o.aura) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const ay = floor - h * 0.5;
    ctx.strokeStyle = rgba(o.aura, .35); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(x, floor - 4, h * .26, h * .05, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}
/* ------------------------------------------------------------------ title */
function saveWave() {
  try { const d = JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); return d ? d.node : 1; } catch (e) { return 1; }
}
function continueRun() {
  if (!loadRun()) { gotoArmory('run'); return; }
  sfx('click', 0.6);
  if (S.pendingBattle) {
    const n = nodeById(S.pendingBattle);
    S.pendingBattle = null;
    if (n) startBattle(n.type === 'boss' ? 'boss' : n.type === 'elite' ? 'elite' : 'battle');
  }
}

/* ------------------------------------------------------------------ armory */
const ARMORY = { mode: 'view', sel: 0 };
function beginFromArmory() {
  if (!OPT.tutSeen) { TUT_FROM = 'run'; SCR = 'tutorial'; sfx('click', 0.5); return; }
  newRun();
  sfx('charge', 0.5);
}

/* ------------------------------------------------------------------ map */
/* ------------------------------------------------------------------ battle */
const CAB = { x: 196, y: 80, w: 600, h: 286 };
/* ------------------------------------------------------------------ shop */
/* ------------------------------------------------------------------ altar */
/* ------------------------------------------------------------------ options */
/* ------------------------------------------------------------------ end */
/* ------------------------------------------------------------------ update */
function updateBattle(rawDt) {
  const b = S.battle;
  if (!b) return;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - rawDt * 40);
  if (S.flash > 0) S.flash = Math.max(0, S.flash - rawDt * 3.2);
  if (S.slow) { S.slow.t += rawDt; if (S.slow.t >= S.slow.dur) S.slow = null; }
  // bullet-time while aiming a nudge (cap 4.5s, 120ms ease)
  const canAim = !!S.aiming && !b.over && !S.paused;
  if (canAim) S.aimT += rawDt; else { S.aimT = 0; S.aimLock = false; }
  if (S.aimT > 4.5) { S.aimLock = true; S.aiming = false; }
  let target = S.slow ? S.slow.scale : 1;
  if (canAim && !S.aimLock && !S.slow) target = 0.18;
  S.tscale += (target - S.tscale) * (1 - Math.exp(-rawDt / 0.055));
  const dt = rawDt * S.tscale;
  /* v2.1 bullet-time actually stops the house: while a reel is aimed the enemy
     attack clock runs at 0.05× so the squad no longer bleeds during aim. */
  const enemyDt = canAim ? rawDt * 0.05 : dt;
  S.enemyScale = canAim ? 0.05 : +S.tscale.toFixed(3);
  if (b.cutin) { b.cutin.t += rawDt; if (b.cutin.t >= b.cutin.dur) b.cutin = null; }
  if (b.cutinFull) { b.cutinFull.t += rawDt; if (b.cutinFull.t >= b.cutinFull.dur) b.cutinFull = null; }
  if (S.cine) { S.cine.t += rawDt; if (S.cine.t >= S.cine.dur) S.cine = null; }
  if (S.badge) { S.badge.t += rawDt; if (S.badge.t >= S.badge.life) S.badge = null; }
  if (b.heroPose) b.heroPose = b.heroPose.map(p => Math.max(0, p - rawDt / 0.27));
  if (b.dmgHitstop) b.dmgHitstop = Math.max(0, b.dmgHitstop - rawDt);
  /* v2.2 — the codex is readable anywhere now, so while it is open the house
     holds its breath instead of eating the squad behind the panel. */
  const codexHold = !!UI.codex;

  if (S.bossIntro > 0) { S.bossIntro = Math.max(0, S.bossIntro - rawDt); return; }
  if (b.over) {
    b.clearT += rawDt;
    if (b.defeat) {
      b.defeatT += rawDt;
      if (b.defeatT > 1.8) endRun(false);
      return;
    }
    b.enemies.forEach(e => { if (!e.alive) e.deadT += rawDt; });
    if (S.node === BOSS_NODE) {
      if (b.clearT > 2.4) endRun(true);
      return;
    }
    if (b.clearT > 2.2) { if (demoGateDue()) gotoDemo(); else gotoMap(); }
    return;
  }
  if (S.hitstop > 0) { S.hitstop = Math.max(0, S.hitstop - rawDt); }

  // nudge column animation (real time, crisp)
  if (b.nudgeAnim) {
    const a = b.nudgeAnim;
    a.t += rawDt;
    if (a.t >= a.dur) {
      S.reels[a.c] = b.nudgePending;
      b.nudgeAnim = null;
      evaluateGrid({ c: a.c, dir: a.dir });
    }
  }

  // spin
  if (b.spin.active) {
    b.spin.t += dt;
    for (let c = 0; c < 3; c++) {
      if (!b.spin.stopped[c] && b.spin.t >= b.spin.stops[c]) {
        b.spin.stopped[c] = true;
        sfx('stop', 0.5, 1 + c * 0.16);
        vibrate(6);
        b.stopBounce = b.stopBounce || [0.06, 0.06, 0.06];
        b.stopBounce[c] = 0.06;
      }
    }
    if (b.spin.t >= b.spin.dur) finishSpin();
  }
  if (b.stopBounce) b.stopBounce = b.stopBounce.map(t => Math.max(0, t - rawDt));
  b.nudgeLock = Math.max(0, b.nudgeLock - rawDt);
  b.matchOn = Math.max(0, b.matchOn - rawDt);
  if (b.last) b.last.at += dt;

  // enemies
  b.enemies.forEach(e => {
    if (!e.alive) { e.deadT += rawDt; return; }
    if (e.flashT > 0) e.flashT = Math.max(0, e.flashT - rawDt);
    else e.flash = Math.max(0, e.flash - dt * 4.5);
    e.hit = Math.max(0, e.hit - dt);
    e.lunge = Math.max(0, e.lunge - dt);
    if (e.freeze > 0) { e.freeze = Math.max(0, e.freeze - rawDt); return; }
    if (codexHold) return;
    e.timer -= enemyDt;
    if (e.timer <= 0) {
      e.timer = e.interval * (0.9 + Math.random() * 0.2);
      enemyAttack(e);
    }
  });
  if (S.node === BOSS_NODE) bossPhaseCheck();
  if (S.hp <= 0 && !b.over) defeat();

  if (SHOPMSG) { SHOPMSG.t += rawDt; if (SHOPMSG.t > 2.5) SHOPMSG = null; }
  saveTimer -= rawDt;
  if (saveTimer <= 0 && saveTimer > -1) { saveRun(); saveTimer = -2; }
}
function update(dt) {
  if (S && SCR !== 'battle') {
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 40);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 3.2);
  }
  if (S && SCR !== 'battle') {
    if (S.slow) { S.slow.t += dt; if (S.slow.t >= S.slow.dur) S.slow = null; }
    const target = 1;
    S.tscale += (target - S.tscale) * (1 - Math.exp(-dt / 0.055));
  }
  if (SCR === 'battle' && S && !S.paused) updateBattle(dt);
  else if (SCR === 'battle' && S && S.paused) { if (SHOPMSG) { SHOPMSG.t += dt; if (SHOPMSG.t > 2.5) SHOPMSG = null; } }
  S && (S.hintPulse = Math.max(0, (S.hintPulse || 0) - dt));
  if (S && S.jp) { S.jp.t += dt; if (S.jp.t >= S.jp.dur) S.jp = null; }
  if (SHARE_MSG) { SHARE_MSG.t += dt; if (SHARE_MSG.t > 3.2) SHARE_MSG = null; }
  if (UI) UI.t += dt;
}

/* ------------------------------------------------------------------ render */
function render(dt) {
  /* v2.1 — hover is resolved against the hotspots the previous frame drew;
     clearing the list first made every hover state (and the symbol tooltip)
     dead code in v2.0. */
  const h = hitTest(MOUSE);
  HOVER = h ? h.id : null;
  HOTS = [];
  canvas.style.cursor = h ? 'pointer' : 'default';
  if (h && h.sym) {
    UI.tip = { sym: h.sym, x: MODE === 'phone' ? W / 2 : MOUSE.x + 16, y: MOUSE.y };
    UI.tipT = 0.3;
  }

  ctx.setTransform(SCX, 0, 0, SCY, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);

  let sx = 0, sy = 0;
  if (S && OPT.shake && S.shake > 0) { sx = (Math.random() - .5) * S.shake; sy = (Math.random() - .5) * S.shake; }
  ctx.save();
  ctx.translate(sx, sy);
  uiRender(dt || 0.016);
  ctx.restore();
  post(ctx, { scan: clamp(OPT.crt, 0, 1) * 0.24, flash: S ? S.flash : 0, vig: MODE === 'phone' ? .34 : .5, grain: .06 });
}

/* ------------------------------------------------------------------ boot */
async function init() {
  loadStored();
  initAudio();
  scanPat = buildScanlinePattern();
  grain = grainCanvas(220);
  await Promise.all([
    loadSprites([
      ['bg_arcade', 'assets/bg_arcade.webp'], ['bg_vault', 'assets/bg_vault.webp'], ['bg_throne', 'assets/bg_throne.webp'],
      ['indie_knight', 'assets/indie_knight.webp'], ['indie_ranger', 'assets/indie_ranger.webp'],
      ['indie_arcanist', 'assets/indie_arcanist.webp'], ['velvet', 'assets/velvet.webp'],
      ['enemy_goblin', 'assets/enemy_goblin.webp'], ['enemy_shark', 'assets/enemy_shark.webp'], ['enemy_dealer', 'assets/enemy_dealer.webp'],
      ['elite_golem', 'assets/elite_golem.webp'], ['elite_jester', 'assets/elite_jester.webp'], ['elite_ghost', 'assets/elite_ghost.webp'],
      ['boss_warden', 'assets/boss_warden.webp'],
      ['cutin_knight', 'assets/cutins/cutin_knight.webp'], ['cutin_jester', 'assets/cutins/cutin_jester.webp'],
      ['cutin_oracle', 'assets/cutins/cutin_oracle.webp'], ['cutin_duelist', 'assets/cutins/cutin_duelist.webp'],
      ['cutin_warden', 'assets/cutins/cutin_warden.webp'],
      ['sym_sword', 'assets/sym_sword.webp'], ['sym_shield', 'assets/sym_shield.webp'], ['sym_star', 'assets/sym_star.webp'],
      ['sym_goblet', 'assets/sym_goblet.webp'], ['sym_bolt', 'assets/sym_bolt.webp'], ['sym_dice', 'assets/sym_dice.webp'],
      ['sym_chip', 'assets/sym_chip.webp'], ['sym_seven', 'assets/sym_seven.webp'],
      ['item_golden_dice', 'assets/item_golden_dice.webp'], ['item_rigged_coin', 'assets/item_rigged_coin.webp'],
      ['item_crown777', 'assets/item_crown777.webp'], ['item_hourglass', 'assets/item_hourglass.webp'],
      ['item_cursed_chip', 'assets/item_cursed_chip.webp'], ['item_neon_magnet', 'assets/item_neon_magnet.webp'],
      ['item_lucky_clover', 'assets/item_lucky_clover.webp'], ['item_thunder_battery', 'assets/item_thunder_battery.webp']
    ]),
    document.fonts ? Promise.all([
      document.fonts.load('900 20px Cinzel'), document.fonts.load('700 20px Rajdhani'),
      document.fonts.load('700 20px NotoKR'), document.fonts.load('700 20px NotoJP'),
      document.fonts.load('700 20px NotoSC'), document.fonts.load('600 20px NotoKR')
    ]).then(() => document.fonts.ready) : Promise.resolve()
  ]);
  // canvas css scale
  resize();
  window.addEventListener('resize', resize);
  SAVE = !!localStorage.getItem(RUN_KEY);
  document.getElementById('boot').classList.add('hide');
  READY = true;
  last = performance.now();
  requestAnimationFrame(frame);
}
function resize() {
  const iw = Math.max(280, window.innerWidth || 1280);
  const ih = Math.max(280, window.innerHeight || 720);
  const ar = iw / ih;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  MODE = ar < 0.95 ? 'phone' : 'desk';
  let cssW, cssH, scale;
  if (MODE === 'phone') {
    W = 720; H = Math.min(1900, Math.round(720 / ar));
    scale = iw / W;
    cssW = iw; cssH = ih;
    canvas.width = Math.max(1, Math.round(iw * DPR));
    canvas.height = Math.max(1, Math.round(ih * DPR));
  } else {
    W = 1280; H = 720;
    scale = Math.min(iw / W, ih / H);
    cssW = Math.round(W * scale); cssH = Math.round(H * scale);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
  }
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  PXS = scale || 1;
  SCX = canvas.width / W;
  SCY = canvas.height / H;
  document.documentElement.style.setProperty('--fill', cssW + 'px');
  layoutEnemies();
}
function frame(ms) {
  const dt = Math.min(0.1, (ms - last) / 1000);
  last = ms; NOW = ms; T += dt;
  update(dt);
  render(dt);
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------ debug API (used by the playtest) */
window.CR = {
  get ready() { return READY; },
  get scr() { return SCR; },
  get demo() { return DEMO; },
  get demoLast() { return DEMO_LAST_WAVE; },
  get s() { return S; },
  get opts() { return OPT; },
  get lang() { return LANG; },
  get audio() { return { live: AU.live, t: AU.bgm ? AU.bgm.currentTime : 0, paused: AU.bgm ? AU.bgm.paused : true, vol: AU.bgm ? AU.bgm.volume : 0, ready: AU.pools.match ? AU.pools.match[0].readyState : -1 }; },
  newRun: () => { gotoArmory('run'); },
  clearRun: () => { clearRun(); S = null; SCR = 'title'; },
  begin: () => beginFromArmory(),
  gotoArmory: (m) => gotoArmory(m || 'view'),
  travel: (id) => travel(id),
  spin: () => startSpin(),
  nudge: (c, d) => nudgeColumn(c, d || 1),
  reroll: () => rerollPreview(),
  buy: (i) => buyItem(i),
  rerollShop,
  pick: (k) => pickPact(k),
  setLang: (l) => { applyLang(l); },
  gotoOptions: (b) => gotoOptions(b || 'title'),
  gotoTitle: () => gotoTitle(),
  gotoMap,
  gotoDemo: () => gotoDemo(),
  demoAgain: () => demoAgain(),
  get lockMsg() { return LOCK_MSG ? LOCK_MSG.text : null; },
  killAll: () => { if (S && S.battle) { S.battle.enemies.forEach(e => { if (e.alive) { e.hp = 1; } }); } },
  hurt: (n) => { if (S) { S.hp -= n; } },
  addGold: (n) => { if (S) S.gold += n; },
  win: () => { if (S && S.battle) { S.battle.enemies.forEach(e => { e.hp = 0; e.alive = false; }); winWave(); } },
  bossPhase: () => { if (S && S.battle) { const b = S.battle.enemies[0]; b.hp = b.maxhp * 0.3; bossPhaseCheck(); } },
  preview: () => S ? S.preview.slice() : null,
  grid: () => S ? S.reels.map(c => c.slice()) : null,
  save: () => localStorage.getItem(RUN_KEY),
  forceBattle: (kind) => { startBattle(kind || 'battle'); },
  aim: (on) => { if (S) { S.aiming = !!on; S.kbAim = !!on; } },
  codex: (on) => { UI.codex = on === undefined ? !UI.codex : !!on; },
  tutorial: (from) => gotoTutorial(from),
  tutGo: () => tutorialGo(),
  setOpt: (k, v) => { OPT[k] = v; saveOpts(); },
  cine: () => (S && S.cine ? { kind: S.cine.kind, who: S.cine.who, t: +S.cine.t.toFixed(3), dur: +S.cine.dur.toFixed(3), line: S.cine.line } : null),
  cineFire: (kind, who) => cineOn(kind || 'jackpot', who || 'jester'),
  cineStats: () => ({ count: CINE_COUNT, last60: CINE_TIMES.filter(x => T - x < 60).length }),
  setNudges: (n) => { if (S) S.nudges = n; },
  /* v2.2.2 — the checks need to hand the player a relic, a wound or a jackpot */
  addRelic: (id) => { if (S && S.relics.indexOf(id) < 0) S.relics.push(id); },
  setHp: (n) => { if (S) S.hp = n; },
  best: () => (S ? S.best : null),
  jackpots: () => (S ? (S.jackpots || 0) : 0),
  fever: (kind) => { jackpotFever({ kind: kind || 'jackpot', chain: 4, mul: 2 }); },
  jp: () => (S && S.jp ? { kind: S.jp.kind, title: S.jp.title, sub: S.jp.sub, chain: S.jp.chain || [], t: +S.jp.t.toFixed(2) } : null),
  openCard: () => { openCard(); return !!(S && S.cardImg); },
  cardOpen: () => !!(S && S.cardOpen),
  cardSize: () => (S && S.cardImg ? [S.cardImg.width, S.cardImg.height] : null),
  cardText: () => summaryText(S),
  cardScore: () => summaryScore(S),
  saveCard, copyCard,
  shareMsg: () => (SHARE_MSG ? SHARE_MSG.text : null),
  closeCard,
  wa: () => ({ live: AU.live, ctx: WA.ctx ? WA.ctx.state : 'none', dead: WA.dead, gain: WA.master ? +WA.master.gain.value.toFixed(3) : 0 }),
  itemCount: () => ITEMS.length,
  setGrid: (g) => { if (S) S.reels = g.map(c => c.slice()); },
  evalG: (n) => { if (S && S.battle) evaluateGrid(n ? { c: 0, dir: 1 } : false); },
  fxKinds: () => S ? S.fx.map(f => f.k) : [],
  hots: () => HOTS.map(h => ({ id: h.id, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h), cssW: +(h.w * PXS).toFixed(1), cssH: +(h.h * PXS).toFixed(1) })),
  routes: () => {
    const out = [];
    const walk = (id, acc) => {
      if (id === BOSS_NODE) { out.push(acc.concat(id)); return; }
      nextNodes(id).forEach(n => walk(n, acc.concat(id)));
    };
    walk(1, []);
    return out.map(r => ({ nodes: r, fights: r.filter(n => COMBAT_TYPES.indexOf(nodeById(n).type) >= 0).length, shops: r.filter(n => nodeById(n).type === 'shop').length, types: r.map(n => nodeById(n).type) }));
  },
  vp: () => ({ w: window.innerWidth, h: window.innerHeight, mode: MODE, W, H, pxs: +PXS.toFixed(4) }),
  bands: () => MODE === 'phone' ? phoneBands() : null,
  statOf: (i) => charStats(CREW[i]),
  crew: () => CREW.map(c => Object.assign({}, c)),
  squad: () => crewStats(),
  setCrew: (i, patch) => { Object.assign(CREW[i], patch); saveCrew(); },
  floats: () => S ? S.floats.map(f => f.text) : [],
  hand: () => S && S.battle && S.battle.hand ? S.battle.hand.id : null,
  bossFx: () => S && S.battle ? S.battle.bossFx : null,
  hitBoss: (p) => { if (S && S.battle) { const e = S.battle.enemies[0]; if (e) { e.hp = e.maxhp * p; bossPhaseCheck(); } } },
  state: () => ({
    scr: SCR, lang: LANG, mode: MODE, w: W, h: H, pxs: +PXS.toFixed(3),
    node: S && S.node, gold: S && S.gold, hp: S && S.hp, maxhp: S && S.maxhp,
    relics: S && S.relics.slice(), syn: S && S.syn, nudges: S && S.nudges, rig: S && S.rig,
    combo: S && S.combo, paused: S && S.paused,
    battlesFought: S && S.battlesFought, shopSel: S && S.shopSel,
    enemyScale: S ? S.enemyScale : 1,
    enemies: S && S.battle ? S.battle.enemies.map(e => ({ id: e.id, hp: Math.round(e.hp), alive: e.alive, phase: e.phase, x: e.x, y: e.y, plateY: e.plateY })) : null,
    spin: S && S.battle ? S.battle.spin.active : null,
    spinCount: S && S.battle ? S.battle.spinCount : 0,
    preview: S ? S.preview.slice() : null,
    grid: S ? S.reels.map(c => c.slice()) : null,
    last: S && S.battle ? S.battle.last : null,
    matchCells: S && S.battle ? S.battle.matchCells : null,
    hand: S && S.battle && S.battle.hand ? S.battle.hand.id : null,
    bossFx: S && S.battle ? S.battle.bossFx : null,
    tscale: S ? +S.tscale.toFixed(3) : 1,
    aim: S ? !!S.aiming : false,
    aimT: S ? +S.aimT.toFixed(2) : 0,
    codex: UI.codex,
    floatN: S ? S.floats.length : 0,
    fxN: S ? S.fx.length : 0
  })
};

init().catch(e => {
  console.error('BOOT FAIL', e);
  const b = document.getElementById('boot');
  b.textContent = 'BOOT ERROR: ' + e.message;
  document.title = 'ERR ' + e.message;
});
