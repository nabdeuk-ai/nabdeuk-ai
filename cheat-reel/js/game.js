/* ==================================================================
   CHEAT REEL v1.0 — playable core engine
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

const RUN_KEY = 'cheat_reel_run_v1';
const OPT_KEY = 'cheat_reel_opts_v1';
const CREW_KEY = 'cheat_reel_crew_v1';

/* ------------------------------------------------------------------ i18n fonts */
const FONT_STACK = {
  en: 'Rajdhani, sans-serif',
  ko: 'Rajdhani, NotoKR, sans-serif',
  ja: 'Rajdhani, NotoJP, sans-serif',
  zh: 'Rajdhani, NotoSC, sans-serif'
};
function applyLang(lang) {
  LANG = I18N[lang] ? lang : 'en';
  UIFONT = FONT_STACK[LANG];
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG;
  OPT.lang = LANG;
  saveOpts();
}
function ls(n) { return LANG === 'en' ? n : n * 0.5; }

/* ------------------------------------------------------------------ options / crew */
const OPT = {
  lang: 'en', crt: 0.5, shake: true, bgm: 0.55, sfx: 0.8, haptic: true
};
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
  { id: 'knight', key: 'indie_knight', name: 'VAULT-BOUND', role: 'armory.role.knight', tag: 'SHIELD OF THE HOUSE', atk: 34, crit: 0.06, face: [.24, .70, .02, .34], head: { y: .885, w: .130 } },
  { id: 'jester', key: 'indie_ranger', name: 'RIGGED JESTER', role: 'armory.role.jester', tag: 'CROSSBOW OF CHANCE', atk: 30, crit: 0.13, face: [.22, .62, .15, .46], head: { y: .870, w: .105 } },
  { id: 'oracle', key: 'indie_arcanist', name: 'CRT ORACLE', role: 'armory.role.oracle', tag: 'SIGNAL FROM THE REELS', atk: 28, crit: 0.05, face: [.24, .68, .04, .34], head: { y: .900, w: .135 } },
  { id: 'velvet', key: 'velvet', name: 'VELVET', role: 'armory.role.velvet', tag: 'THE HOUSE ALWAYS COLLECTS', atk: 22, crit: 0.08, face: [.12, .52, .02, .30], house: true, head: { y: .895, w: .100 } }
];
const DEF = Object.fromEntries(CREW_DEF.map(h => [h.id, h]));

let CREW = CREW_DEF.map((h, i) => ({ id: h.id, palette: i % PALETTES.length, aura: 0, skin: i === 3 ? 2 : 0 }));

function loadStored() {
  try {
    const o = JSON.parse(localStorage.getItem(OPT_KEY) || 'null');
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
  if (qLang && I18N[qLang]) { applyLang(qLang); return; }
  if (!localStorage.getItem(OPT_KEY)) {
    const n = (navigator.language || 'en').toLowerCase();
    OPT.lang = n.startsWith('ko') ? 'ko' : n.startsWith('ja') ? 'ja' : n.startsWith('zh') ? 'zh' : 'en';
  }
  applyLang(OPT.lang);
}
function saveOpts() { try { localStorage.setItem(OPT_KEY, JSON.stringify(OPT)); } catch (e) { } }
function saveCrew() { try { localStorage.setItem(CREW_KEY, JSON.stringify(CREW)); } catch (e) { } }

function crewStats() {
  let atk = 0, crit = 0, hpMul = 1, gold = 1, rerolls = 1;
  const act = CREW.filter(c => !DEF[c.id].house);
  act.forEach(c => {
    const h = DEF[c.id], a = AURAS[c.aura] || AURAS[0], s = SKINS[c.skin] || SKINS[0];
    atk += h.atk * (1 + (s.atk || 0));
    crit += h.crit + (a.crit || 0) + (s.crit || 0);
    hpMul += (s.hp || 0);
    rerolls += (s.reroll || 0);
  });
  const v = CREW.find(c => DEF[c.id].house) || CREW[3];
  const va = AURAS[v.aura] || AURAS[0], vs = SKINS[v.skin] || SKINS[0];
  gold += 0.10 + (va.gold || 0) + (vs.gold || 0);
  return {
    dmgMul: atk / (34 + 30 + 28),
    crit: clamp(crit / 3, 0.02, 0.55),
    maxHp: Math.round(100 * hpMul),
    goldMul: gold,
    rerolls: rerolls,
    comboDmg: (AURAS[CREW[0].aura] || {}).combo || 0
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

/* ------------------------------------------------------------------ fx helpers */
function addFloat(x, y, text, o) {
  if (!S) return;
  S.floats.push(Object.assign({ x, y, text, t: 0, life: 1.0, col: '#fff', crit: false, size: 24, vy: -46 }, o || {}));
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

/* ------------------------------------------------------------------ run data */
const SYM_KEYS = ['sword', 'shield', 'star', 'goblet', 'bolt', 'dice', 'chip', 'seven'];
const SYM_POWER = { sword: 1.25, shield: 0.8, star: 0.95, goblet: 1.15, bolt: 1.1, dice: 1.0, chip: 0.85, seven: 1.9 };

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
  item_lucky_clover: 'item.lucky_clover.fx', item_thunder_battery: 'item.thunder_battery.fx'
};
const ITEM_TAG = {
  '+1 REROLL': 'tag.reroll', 'SAFE MISS': 'tag.safe', 'JACKPOT': 'tag.jackpot',
  'RISK': 'tag.risk', 'BLOOD RIG': 'tag.blood', 'GREED': 'tag.greed',
  'LUCK': 'tag.luck', 'CHARGE': 'tag.charge'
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

const MAP_NODES = [
  { id: 1, type: 'start', x: 640, y: 592 },
  { id: 2, type: 'battle', x: 452, y: 496 },
  { id: 3, type: 'battle', x: 828, y: 496 },
  { id: 4, type: 'shop', x: 296, y: 394 },
  { id: 5, type: 'altar', x: 640, y: 394 },
  { id: 6, type: 'elite', x: 984, y: 394 },
  { id: 7, type: 'shop', x: 452, y: 290 },
  { id: 8, type: 'elite', x: 828, y: 290 },
  { id: 9, type: 'altar', x: 640, y: 186 },
  { id: 10, type: 'boss', x: 640, y: 92 }
];
const MAP_EDGES = [[1, 2], [1, 3], [2, 4], [2, 5], [3, 5], [3, 6], [4, 7], [5, 7], [5, 8], [6, 8], [7, 9], [8, 9], [9, 10]];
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

function defaultSquad() {
  return CREW.filter(c => !DEF[c.id].house).map(c => ({ id: c.id }));
}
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
    vibT: 0
  };
  S.preview = rollPreview();
  S.reels = rollGrid(S.preview);
  S.log = [{ text: t('map.hint'), col: 'rgba(160,205,240,0.8)' }];
  SCR = 'map';
  saveRun();
}
function saveRun() {
  if (!S) return;
  try {
    const copy = Object.assign({}, S, { battle: null, floats: [], fx: [], shopStock: S.shopStock, paused: false });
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
  // v2.0 first-minute rig: 3rd spin of wave 1 is pre-set for a 777 demo
  if (S && S.battle && S.node === 2 && !S.onboarded777 && S.battle.spinCount === 2 && S.battle.kind === 'battle') {
    return ['seven', 'seven', 'chip'];
  }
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
  const b = S.battle;
  if (b.spin.active) return;
  const speed = S.relics.indexOf('item_hourglass') >= 0 ? 0.66 : 1;
  b.spin = {
    active: true, t: 0, dur: 1.22 * speed,
    stops: [0.42 * speed, 0.56 * speed, 0.70 * speed], stopped: [false, false, false]
  };
  b.pending = rollGrid(S.preview);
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
  // rig gain
  const gain = 15 + (S.syn.storm * 4);
  addRig(gain);
  if (S.relics.indexOf('item_cursed_chip') >= 0) {
    S.hp = Math.max(1, S.hp - 3);
    addFloat(340, 560, t('battle.cursed', { n: 3 }), { col: PAL.crim, size: 14 });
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
      addFloat(CABLIVE.x + CABLIVE.w / 2, CABLIVE.y + CABLIVE.h + 34, t('battle.tutorial'), { col: PAL.goldHi, size: MODE === 'phone' ? 22 : 15, life: 2.2, vy: -10 });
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
  }
  // v2.0 cross-cheat hand: three symbols present on this grid
  b.hand = findHand(S.reels);
  if (b.hand) {
    logLine(t('battle.hand', { name: t(b.hand.key + '.name') }), PAL.goldHi);
    addFloat(MODE === 'phone' ? 140 : 64, MODE === 'phone' ? 118 : 62, t('battle.hand', { name: t(b.hand.key + '.name') }), { col: PAL.goldHi, size: MODE === 'phone' ? 30 : 20, life: 1.4, vy: -6 });
    flash(0.22); sfx('charge', 0.9); shake(7);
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
      ? Math.round((12 + S.wave * 2) * S.stats.goldMul * (1 + S.syn.gilded * 0.25))
      : Math.round((4 + S.wave) * S.stats.goldMul * (1 + S.syn.gilded * 0.25));
    S.gold += gold;
    b.last = { tier, sym, at: 0 };
    const label = tier === 'triple'
      ? (sym === 'seven' ? t('battle.jackpot') : t('battle.triple', { sym: symLabel(sym) }))
      : t('battle.pair', { sym: symLabel(sym) });
    logLine(label + '  +' + gold + 'g', SYM[sym].color);
    if (tier === 'triple' && sym === 'seven') S.onboarded777 = true;
    if (nudge) {
      addFloat(CABLIVE.x + CABLIVE.w / 2, CABLIVE.y + CABLIVE.h + 34, tier === 'triple' ? t('battle.nudgetriple') : t('battle.nudgepair'), { col: PAL.goldHi, size: 16, life: 1.3 });
    }
    attackWith(sym, tier);
    if (b.hand && b.hand.retrigger && !b.over) attackWith(sym, tier, true);
  }
  lines.cols.forEach((L) => {
    if (S.battle.over) return;
    S.statsLine.matches++;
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
    addFloat(tg.x + (Math.random() * 16 - 8), (tg.plateY !== undefined ? tg.plateY : tg.y - tg.h - 40) - 22, fmt(dmg), { col: PAL.steel, size: 20 });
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
  const b = S.battle;
  if (b.spin.active || b.nudgeLock > 0 || S.nudges <= 0) { sfx('deny', 0.5); return; }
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
function enemyTotalHp() { return S.battle.enemies.reduce((a, e) => a + Math.max(0, e.hp), 0); }

function makeEnemies(kind, wave) {
  const out = [];
  const scale = 1 + wave * 0.06;
  if (kind === 'boss') {
    out.push(mkEnemy('warden', 1500 + wave * 20, 0, 0, 1080));
    out[0].phase = 1;
  } else if (kind === 'elite') {
    const pool = ['golem', 'jester', 'ghost'];
    const pick = pool[wave % 3];
    out.push(mkEnemy(pick, Math.round((300 + wave * 58) * scale), 0, 0, 1080));
    out.push(mkEnemy(['goblin', 'shark', 'dealer'][(wave + 1) % 3], Math.round((140 + wave * 25) * scale), 1, 0, 930));
  } else {
    const pool = ['goblin', 'shark', 'dealer'];
    const picks = pool.slice().sort(() => Math.random() - 0.5);
    const xs = [905, 1048, 1190];
    picks.forEach((k, i) => out.push(mkEnemy(k, Math.round((70 + wave * 20) * scale), i, i, xs[i])));
  }
  return out;
}
/* place enemies + nameplates for the active layout (desktop / phone) */
function layoutEnemies() {
  const b = S && S.battle;
  if (!b) return;
  const ph = MODE === 'phone';
  const cabY = Math.round(H * 0.395);
  const floor = ph ? cabY - 30 : 690;
  b.enemies.forEach((e, i) => {
    if (e.boss) {
      e.x = ph ? W / 2 : 1046;
      e.y = floor;
      e.h = ph ? Math.min(250, Math.round(H * 0.16)) : 236;
    } else if (b.kind === 'elite') {
      e.x = ph ? (i ? W * 0.68 : W * 0.30) : (i ? 950 : 1105);
      e.y = floor;
      e.h = i ? (ph ? Math.round(H * 0.115) : 176) : (ph ? Math.round(H * 0.15) : 214);
    } else {
      const xs = ph ? [W * 0.20, W * 0.50, W * 0.80] : [880, 1012, 1144];
      e.x = xs[i] === undefined ? xs[2] : xs[i];
      e.y = floor;
      e.h = ph ? Math.round(H * 0.115) : 168;
    }
    e.plateY = e.y - e.h - (ph ? 92 : 76);
  });
}
function mkEnemy(id, hp, slot, idx, x) {
  const d = ENEMY_DEF[id];
  const interval = id === 'warden' ? 6.8 : d.elite ? 7.4 : (8.6 - S.wave * 0.12);
  return {
    id, key: d.key, nameKey: d.name, role: d.role, elite: !!d.elite, boss: !!d.boss,
    hp, maxhp: hp, x, y: 690, h: d.h, slot,
    timer: interval * (0.62 + idx * 0.2), interval,
    flash: 0, hit: 0, lunge: 0, deadT: 0, alive: true, phase: 1
  };
}
function startBattle(kind) {
  const st = S.stats;
  S.battle = {
    kind, enemies: makeEnemies(kind, S.node), spin: { active: false, t: 0, dur: 1, stops: [0, 0, 0], stopped: [true, true, true] },
    over: false, clearT: 0, clearDone: false, defeatT: 0,
    spinCount: 0, safeUsed: false, last: null, matchCells: [], matchOn: 0, nudgeLock: 0,
    heroPose: [0, 0, 0], log: [], dmgDealt: 0, dmgTaken: 0,
    nudgeAnim: null, bossFx: null, hand: null, hitT: 0
  };
  layoutEnemies();
  S.hp = Math.min(S.maxhp, Math.max(S.hp, 1));
  S.rerolls = S.stats.rerolls;
  if (S.relics.indexOf('item_golden_dice') >= 0) S.rerolls++;
  if (S.relics.indexOf('item_thunder_battery') >= 0) addRig(30);
  S.rig = clamp(S.rig, 0, 100);
  S.combo = 0;
  S.preview = rollPreview();
  S.reels = rollGrid(S.preview);
  S.floats = []; S.fx = [];
  SCR = 'battle';
  S.screen = 'battle';
  S.bossIntro = kind === 'boss' ? 2.4 : 0;
  logLine('WAVE ' + S.node + ' — ' + (kind === 'boss' ? t('enemy.warden') : kind === 'elite' ? t('role.elite') : t('map.node.battle')), PAL.goldHi);
  if (kind === 'boss') { sfx('boss', 1); shake(14); flash(0.5); }
  else sfx('charge', 0.35);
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
  const critBonus = (S.relics.indexOf('item_lucky_clover') >= 0 ? 0.08 : 0) + S.syn.gilded * 0.06;
  const baseCrit = clamp(S.stats.crit + critBonus + (sym === 'goblet' ? 0.06 : 0), 0, 0.75);

  const hit = (target, mul) => {
    if (!target || !target.alive) return 0;
    const crit = Math.random() < baseCrit;
    let dmg = base * (SYM_POWER[sym] || 1) * mul * comboMul * synMul * handMul * rMul * S.stats.dmgMul;
    if (sym === 'seven') dmg *= 1.25;
    dmg *= (0.9 + Math.random() * 0.2);
    if (crit) dmg *= 1.9;
    dmg = Math.max(1, Math.round(dmg));
    target.hp -= dmg;
    target.flash = 1; target.hit = 0.32;
    b.dmgDealt += dmg;
    // damage lane: above the nameplate, never on the HP bar / DOWN label
    const fy = (target.plateY === undefined ? target.y - target.h - 34 : target.plateY) - 20 - Math.random() * 8;
    addFloat(target.x + (Math.random() * 26 - 13), fy, fmt(dmg), {
      col: crit ? PAL.goldHi : SYM[sym].color, crit, size: crit ? 34 : 26,
      label: crit ? t('hud.critlabel') : null
    });
    addFx({ k: 'hitfx', x: target.x, y: target.y - target.h * 0.58, t: 0, life: crit ? 0.3 : 0.24, col: SYM[sym].color, crit, big: tier === 'triple' || tier === 'column' });
    if (crit) { sfx('crit', 0.9); shake(9); flash(0.18); vibrate([0, 18, 30, 26]); }
    else sfx('match', 0.55);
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
    shake(10); flash(0.2); S.hitstop = Math.max(S.hitstop, 0.06);
  } else if (sym === 'bolt') {
    const list = targets.slice(0, 1 + S.syn.storm);
    list.forEach((tg, i) => {
      addFx({ k: 'bolt', x0: 600 - 40, y0: 520, x1: tg.x, y1: tg.y - tg.h * 0.6, t: 0, life: 0.4, col: i ? PAL.violetHi : PAL.orange });
      hit(tg, i ? 0.55 : 1.0);
    });
    shake(8); flash(0.16);
  } else if (sym === 'goblet') {
    const tgt = targets[0];
    addFx({ k: 'shards', x: tgt.x, y: tgt.y - tgt.h * 0.55, t: 0, life: 0.5, col: PAL.magHi });
    hit(tgt, 1.35);
    shake(8);
  } else if (sym === 'star') {
    targets.forEach(tg => {
      addFx({ k: 'beam', x0: 540, y0: 470, x1: tg.x, y1: tg.y - tg.h * 0.6, t: 0, life: 0.42, col: PAL.gold });
      hit(tg, 0.62);
    });
    const g = Math.round(10 * S.stats.goldMul);
    S.gold += g;
    addFloat(560, 596, '+' + g + 'g', { col: PAL.goldHi, size: 18 });
    flash(0.2); shake(7);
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
      shake(14); flash(0.4); S.hitstop = Math.max(S.hitstop, 0.1); sfx('crit', 1);
      slowmo(0.25, 0.9); vibrate([0, 24, 40, 24, 40, 60]);
    }
  }
  const alive = aliveEnemies();
  if (!alive.length) winWave();
}

function killEnemy(e) {
  e.alive = false; e.deadT = 0; e.hp = 0;
  coinBurst(e.x, e.y - e.h * 0.5, 12, 2.8);
  addFloat(e.x, (e.plateY === undefined ? e.y - e.h : e.plateY) + 64, 'DOWN', { col: PAL.goldHi, size: 18, life: 1.2 });
  shake(6); vibrate(10);
}

function winWave() {
  const b = S.battle;
  if (b.over) return;
  b.over = true;
  b.clearT = 0;
  b.clearDone = true;
  const reward = Math.round((80 + S.node * 26) * S.stats.goldMul * (1 + S.syn.gilded * 0.25));
  S.gold += reward;
  const heal = b.kind === 'boss' ? 0 : (S.node === 2 ? 20 : 15);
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
  }
}

function enemyAttack(e) {
  const b = S.battle;
  e.lunge = 0.45;
  const dmgBase = (e.boss ? 9 + e.phase * 2 : e.elite ? 7 + S.wave * 0.45 : 4.5 + S.wave * 0.42) * (S.node === 2 ? 0.8 : 1);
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
  sfx('defeat', 1);
  flash(0.3);
}

/* ------------------------------------------------------------------ flow / navigation */
function gotoTitle() {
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
function gotoMap() {
  if (!S) return;
  S.screen = 'map'; S.battle = null; S.paused = false;
  SCR = 'map';
  S.rig = clamp(S.rig, 0, 100);
  saveRun();
  sfx('click', 0.5);
}
function travel(id) {
  if (!S || !isReachable(id)) return;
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
    SCR = 'shop'; S.screen = 'shop'; saveRun(); sfx('click', 0.6);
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
  SCR = 'end';
  clearRun();
  sfx(victory ? 'victory' : 'defeat', 1);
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
  S.aiming = (inReels || !!S.kbAim) && S.nudges > 0 && !S.battle.spin.active;
}
window.addEventListener('pointerup', () => { MOUSE.down = false; DRAG = null; });
canvas.addEventListener('pointerleave', () => { MOUSE.x = -999; MOUSE.y = -999; if (S && !S.kbAim) S.aiming = false; });

window.addEventListener('keydown', ev => {
  startAudio();
  const k = ev.key;
  if (k === 'Escape') {
    if (UI.codex) { UI.codex = false; sfx('click', 0.4); return; }
    if (SCR === 'battle' && S && S.battle && !S.battle.over) { S.paused = !S.paused; sfx('click', 0.5); }
    else if (SCR === 'options') { SCR = OPT_BACK; }
    else if (SCR === 'armory') { SCR = 'title'; }
    else if (SCR === 'shop' || SCR === 'altar') { gotoMap(); }
    return;
  }
  if ((k === 'c' || k === 'C') && (SCR === 'battle' || SCR === 'map' || SCR === 'title')) { UI.codex = !UI.codex; sfx('click', 0.4); return; }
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
function sliderRow(id, x, y, w, val, label, color) {
  txt(ctx, label, x, y, { size: 9.5, color: 'rgba(205,232,255,0.92)', align: 'left', letter: ls(1.8) });
  txt(ctx, Math.round(val * 100) + '%', x + w, y, { size: 10, color: color || '#ffe6a8', align: 'right', letter: 1 });
  const ty = y + 16;
  ctx.save();
  rrPath(ctx, x, ty, w, 5, 2.5); ctx.fillStyle = 'rgba(8,16,28,0.95)'; ctx.fill();
  rrPath(ctx, x, ty, w * val, 5, 2.5);
  ctx.fillStyle = hGrad(ctx, x, 0, w, 0, [[0, rgba(color || PAL.cyan, .55)], [1, color || PAL.cyan]]);
  ctx.shadowColor = color || PAL.cyan; ctx.shadowBlur = 10; ctx.fill();
  ctx.restore();
  ctx.save();
  const hx = x + w * val;
  ctx.fillStyle = '#0b1220'; ctx.strokeStyle = color || PAL.cyan; ctx.lineWidth = 1.6;
  ctx.shadowColor = color || PAL.cyan; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(hx, ty + 2.5, 6, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.restore();
  const set = (px) => {
    const v = clamp((px - x) / w, 0, 1);
    if (id === 'crt') OPT.crt = v;
    if (id === 'bgm') { OPT.bgm = v; applyAudio(); }
    if (id === 'sfx') { OPT.sfx = v; }
    saveOpts();
  };
  hot(id, x, ty - 10, w, 26, () => { }, { slider: set });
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
function crHeader(crumb) {
  const g = ctx.createLinearGradient(0, 0, 0, 56);
  g.addColorStop(0, 'rgba(3,6,13,0.97)'); g.addColorStop(.72, 'rgba(3,6,13,0.62)'); g.addColorStop(1, 'rgba(3,6,13,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 56);
  neonText(ctx, 'CHEAT REEL', 20, 24, { font: 'Cinzel', weight: 900, size: 16, color: '#ffe8b4', glow: 'rgba(255,180,70,0.85)', blur: 12, align: 'left', letter: 1.2 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = PAL.cyan;
  ctx.beginPath(); ctx.moveTo(148, 17); ctx.lineTo(153, 25); ctx.lineTo(148, 33); ctx.lineTo(143, 25); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (crumb) txt(ctx, crumb, 162, 25, { size: 9, color: 'rgba(150,205,240,0.8)', align: 'left', letter: ls(2.4) });
  const hg = hGrad(ctx, 0, 0, W, 0, [[0, 'rgba(255,205,120,0)'], [.2, 'rgba(255,205,120,0.26)'], [1, 'rgba(255,205,120,0.05)']]);
  ctx.fillStyle = hg; ctx.fillRect(0, 51, W, 1);

  if (S) {
    // wave pill
    pill(ctx, 812, 12, 104, 24, t('hud.wave', { n: S.wave }), PAL.cyan, { size: 8.6, letter: ls(1.2) });
    // gold
    coinFace(ctx, 944, 24, 8, 1);
    txt(ctx, fmt(S.gold), 958, 25, { size: 16, color: '#ffe6a8', align: 'left', letter: .6 });
    // hp
    const hpv = clamp(S.hp / S.maxhp, 0, 1);
    txt(ctx, t('hud.vitality'), 1082, 18, { size: 7, color: 'rgba(160,205,240,0.7)', align: 'left', letter: ls(1.4) });
    bar(ctx, 1082, 26, 172, 9, hpv, hpv < 0.3 ? PAL.crim : PAL.em, { r: 3 });
    txt(ctx, Math.round(S.hp) + '/' + S.maxhp, 1082, 43, { size: 8, color: 'rgba(190,225,255,0.7)', align: 'left' });
  }
  // language chip
  const lx = 760;
  if (hovered('langchip')) {
    ctx.save(); rrPath(ctx, lx - 4, 12, 44, 24, 12); ctx.strokeStyle = 'rgba(130,210,255,0.6)'; ctx.stroke(); ctx.restore();
  }
  pill(ctx, lx, 13, 38, 22, LANG.toUpperCase(), PAL.violet, { size: 8, letter: .8 });
  hot('langchip', lx - 4, 10, 46, 28, () => gotoOptions(SCR === 'battle' ? 'battle' : (SCR === 'shop' || SCR === 'altar' || SCR === 'map') ? 'runmap' : 'title'));
}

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
function dmgNum(c, x, y, text, o) {
  o = o || {};
  const size = o.size || 28;
  c.save();
  c.translate(x, y);
  c.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
  const col = o.crit ? PAL.goldHi : (o.col || '#ffffff');
  const glow = o.crit ? PAL.gold : (o.glow || col);
  c.font = `italic 900 ${size}px Rajdhani`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 3.4; c.strokeStyle = 'rgba(6,8,16,0.92)';
  c.strokeText(text, 0, 0);
  c.shadowColor = glow; c.shadowBlur = o.crit ? 20 : 11;
  c.fillStyle = col; c.fillText(text, 0, 0);
  c.shadowBlur = 0; c.fillText(text, 0, 0);
  c.restore();
}

function stand(key, x, floor, h, o) {
  o = o || {};
  const col = o.col || PAL.cyan;
  if (o.shadow !== false) {
    ctx.save(); ctx.globalAlpha *= .55;
    const sg = ctx.createRadialGradient(x, floor - 2, 2, x, floor - 2, h * .30);
    sg.addColorStop(0, 'rgba(0,0,0,0.92)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(x, floor - 2, h * .30, h * .045, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  glowDisc(ctx, x, floor - h * .42, h * .46, col, .12);
  drawSprite(ctx, key, x, floor, h, {
    alpha: o.alpha, rot: o.rot, flip: o.flip, glow: o.glow === undefined ? .22 : o.glow,
    glowColor: col, glowBlur: 22, flash: o.flash
  });
  if (o.aura) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const ay = floor - h * 0.5;
    ctx.strokeStyle = rgba(o.aura, .35); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(x, floor - 4, h * .26, h * .05, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}
function heroCard(x, y, w, h, c, o) {
  o = o || {};
  const d = DEF[c.id];
  const col = heroColor(c);
  ctx.save(); rrPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = vGrad(ctx, 0, y, h, 0, [[0, 'rgba(10,20,36,0.9)'], [1, 'rgba(5,10,20,0.94)']]);
  ctx.fill(); ctx.strokeStyle = o.active ? col : 'rgba(90,150,200,0.24)'; ctx.lineWidth = o.active ? 1.5 : 1;
  if (o.active) { ctx.shadowColor = col; ctx.shadowBlur = 12; }
  ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
  // portrait
  const pw = 58;
  ctx.save(); rrPath(ctx, x + 6, y + 6, pw, h - 12, 5); ctx.clip();
  ctx.fillStyle = 'rgba(6,12,22,0.95)'; ctx.fillRect(x + 6, y + 6, pw, h - 12);
  glowDisc(ctx, x + 6 + pw / 2, y + h * .48, pw, heroAura(c), .3);
  drawSpriteCrop(ctx, d.key, d.face[0], d.face[2], d.face[1] - d.face[0], d.face[3] - d.face[2], x + 6, y + 6, pw, h - 12, 1);
  ctx.restore();
  const tx = x + 72;
  fitText(ctx, d.name, tx, y + 20, w - 80, { size: 12, color: '#e8f4ff', glow: col, blur: 8, align: 'left', letter: .6 });
  txt(ctx, t(d.role), tx, y + 34, { size: 7.6, color: col, align: 'left', letter: ls(1.6) });
  const hpv = S ? clamp(S.hp / S.maxhp, 0, 1) : 1;
  bar(ctx, tx, y + h - 36, w - 88, 6, hpv, hpv < .3 ? PAL.crim : PAL.em, { r: 2 });
  txt(ctx, o.house ? t('armory.house') : t('armory.active'), x + w - 10, y + h - 24, { size: 7, color: 'rgba(155,195,230,0.65)', align: 'right', letter: ls(1) });
  for (let k = 0; k < 3; k++) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = k < 2 ? .95 : .25;
    ctx.fillStyle = k < 2 ? PAL.gold : '#7791a8';
    const sx = x + w - 46 + k * 9, sy = y + h - 12;
    ctx.beginPath(); ctx.moveTo(sx, sy - 2.8); ctx.lineTo(sx + 2.8, sy); ctx.lineTo(sx, sy + 2.8); ctx.lineTo(sx - 2.8, sy); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ title */
function drawTitle() {
  drawBackground(ctx, 'bg_arcade', T, { zoom: 1.08, dim: .52 });
  dust(ctx, T, 44, .85);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, 640, 300, 420, 'rgba(40,170,255,0.10)', .9);
  glowDisc(ctx, 980, 520, 300, 'rgba(255,150,50,0.10)', .9);
  ctx.restore();

  logoText('CHEAT REEL', 468, 150, 74, { letter: 3 });
  neonText(ctx, t('brand.sub'), 468, 208, { size: 12, color: PAL.cyanHi, glow: PAL.cyan, blur: 14, letter: ls(6.5) });
  hairline(ctx, 262, 232, 412, 'rgba(120,200,255,0.25)');

  const hasSave = !!localStorage.getItem(RUN_KEY);
  let by = 286;
  const items = [];
  items.push({ id: lokal('new'), label: t('menu.new'), act: () => gotoArmory('run'), primary: true });
  if (hasSave) items.push({ id: 'continue', label: t('menu.continue', { n: saveWave() }), act: continueRun });
  items.push({ id: 'armory', label: t('menu.armory'), act: () => gotoArmory('view') });
  items.push({ id: 'options', label: t('menu.options'), act: () => gotoOptions('title') });
  items.forEach((it) => {
    btn(it.id, 176, by, 300, 46, it.label, { primary: it.primary, size: 13, letter: ls(3), onClick: it.act });
    by += 56;
  });
  txt(ctx, t('menu.hint'), 176, by + 18, { size: 8.6, color: 'rgba(150,200,240,0.6)', align: 'left', letter: ls(2.4) });

  // crew
  const xs = [770, 918, 1052, 1178], hs = [300, 274, 288, 306];
  const order = [CREW[0], CREW[1], CREW[2], CREW[3]];
  ctx.save();
  order.forEach((c, i) => {
    const d = DEF[c.id];
    stand(d.key, xs[i], 722, hs[i], { col: heroColor(c), aura: heroAura(c), glow: .26, alpha: .98 });
  });
  ctx.restore();


  footer(ctx, { hints: [['SPACE', t('menu.new')], ['ESC', 'MENU']] });
}
function lokal(x) { return x; }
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
function drawArmory() {
  drawBackground(ctx, 'bg_arcade', T, { zoom: 1.06, dim: .62 });
  dust(ctx, T, 26, .6);
  crHeader(t('armory.title').toUpperCase());

  txt(ctx, t('armory.title'), 30, 92, { size: 26, color: '#f2f8ff', glow: PAL.cyan, blur: 12, align: 'left', letter: ls(2.4) });
  txt(ctx, t('armory.sub'), 30, 116, { size: 9.4, color: 'rgba(160,210,245,0.75)', align: 'left', letter: ls(1.8) });

  // roster
  CREW.forEach((c, i) => {
    const d = DEF[c.id];
    const y = 142 + i * 108;
    const hov = hovered('crew' + i);
    ctx.save(); rrPath(ctx, 28, y, 244, 96, 9);
    ctx.fillStyle = vGrad(ctx, 0, y, 96, 0, [[0, i === ARMORY.sel ? 'rgba(22,42,66,0.96)' : 'rgba(10,20,36,0.88)'], [1, 'rgba(5,10,20,0.94)']]);
    ctx.fill();
    ctx.strokeStyle = i === ARMORY.sel ? heroColor(c) : hov ? 'rgba(130,200,240,0.55)' : 'rgba(90,150,200,0.22)';
    ctx.lineWidth = i === ARMORY.sel ? 1.8 : 1;
    if (i === ARMORY.sel) { ctx.shadowColor = heroColor(c); ctx.shadowBlur = 14; }
    ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
    ctx.save(); rrPath(ctx, 34, y + 6, 72, 84, 6); ctx.clip();
    ctx.fillStyle = 'rgba(4,9,18,0.9)'; ctx.fillRect(34, y + 6, 72, 84);
    glowDisc(ctx, 70, y + 50, 50, heroAura(c), .3);
    drawSpriteCrop(ctx, d.key, d.face[0], d.face[2], d.face[1] - d.face[0], d.face[3] - d.face[2], 34, y + 6, 72, 84, 1);
    ctx.restore();
    fitText(ctx, d.name, 116, y + 26, 148, { size: 13, color: '#eaf5ff', glow: heroColor(c), blur: 8, align: 'left', letter: .5 });
    txt(ctx, t(d.role), 116, y + 43, { size: 8, color: heroColor(c), align: 'left', letter: ls(1.8) });
    txt(ctx, i === 3 ? t('armory.house') : t('armory.active'), 116, y + 62, { size: 7.5, color: 'rgba(150,195,230,0.6)', align: 'left', letter: 1.4 });
    // swatches
    for (let k = 0; k < 5; k++) {
      ctx.save(); ctx.globalAlpha = .75;
      ctx.fillStyle = k <= c.aura + 1 ? PALETTES[k].col : 'rgba(80,100,120,0.3)';
      ctx.beginPath(); ctx.arc(122 + k * 10, y + 78, 3.2, 0, TAU); ctx.fill(); ctx.restore();
    }
    hot('crew' + i, 28, y, 244, 96, () => { ARMORY.sel = i; sfx('click', 0.5); });
  });

  // stage
  const c = CREW[ARMORY.sel], d = DEF[c.id];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, 500, 430, 240, heroAura(c), .16);
  glowDisc(ctx, 500, 650, 200, heroColor(c), .12);
  ctx.restore();
  // aura ring
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const rr = 120 + i * 34 + Math.sin(T * 1.2 + i) * 5;
    ctx.strokeStyle = rgba(heroAura(c), .14 - i * .03); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(500, 660, rr, rr * .18, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
  stand(d.key, 500, 690, 440, { col: heroColor(c), aura: heroAura(c), glow: .3 });
  txt(ctx, d.name, 500, 108, { size: 19, color: '#f2f8ff', glow: heroColor(c), blur: 14, align: 'center', letter: ls(2) });
  txt(ctx, t(d.role) + ' · ' + d.tag, 500, 128, { size: 8.4, color: heroColor(c), align: 'center', letter: ls(1.6) });
  if (d.house) {
    wrapText(t('armory.velvet'), 500, 596, 300, 14, 10, { color: 'rgba(190,220,245,0.78)', align: 'center', maxLines: 2 });
  }

  // right panel
  const px = 690, pw = 566;
  panel(ctx, px, 88, pw, 512, { r: 10, stroke: 'rgba(110,175,225,0.26)' });
  txt(ctx, t('armory.palette'), px + 18, 112, { size: 9, color: 'rgba(160,210,245,0.8)', align: 'left', letter: ls(2.4) });
  PALETTES.forEach((p, i) => {
    const bx = px + 18 + i * 52, by = 122;
    const sel = c.palette === i;
    ctx.save();
    rrPath(ctx, bx, by, 44, 34, 6);
    ctx.fillStyle = vGrad(ctx, 0, by, 0, 34, [[0, rgba(p.col, .98)], [1, rgba(p.col, .55)]]);
    ctx.fill();
    ctx.strokeStyle = sel ? '#fff3d4' : 'rgba(120,170,210,0.3)'; ctx.lineWidth = sel ? 2 : 1;
    if (sel) { ctx.shadowColor = p.col; ctx.shadowBlur = 14; }
    ctx.stroke(); ctx.restore();
    hot('pal' + i, bx, by, 44, 34, () => { c.palette = i; saveCrew(); sfx('click', 0.55); });
  });

  txt(ctx, t('armory.aura'), px + 18, 186, { size: 9, color: 'rgba(160,210,245,0.8)', align: 'left', letter: ls(2.4) });
  AURAS.forEach((a, i) => {
    const y = 198 + i * 34, sel = c.aura === i;
    ctx.save(); rrPath(ctx, px + 18, y, pw - 36, 28, 6);
    ctx.fillStyle = sel ? rgba(a.col, .16) : 'rgba(10,20,34,0.7)'; ctx.fill();
    ctx.strokeStyle = sel ? a.col : 'rgba(90,150,200,0.22)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDisc(ctx, px + 34, y + 14, 12, a.col, .8); ctx.restore();
    txt(ctx, t(a.key), px + 48, y + 10, { size: 9.5, color: '#e6f2ff', align: 'left', letter: ls(1.4) });
    txt(ctx, t(a.fx), px + 48, y + 21, { size: 7.6, color: 'rgba(150,200,235,0.7)', align: 'left', letter: .6 });
    if (sel) txt(ctx, '◆', px + pw - 32, y + 14, { size: 10, color: a.col, align: 'center' });
    hot('aura' + i, px + 18, y, pw - 36, 28, () => { c.aura = i; saveCrew(); sfx('click', 0.55); });
  });

  txt(ctx, t('armory.skin'), px + 18, 310, { size: 9, color: 'rgba(160,210,245,0.8)', align: 'left', letter: ls(2.4) });
  SKINS.forEach((s, i) => {
    const col = i % 2, row = (i / 2) | 0;
    const bx = px + 18 + col * 262, by = 320 + row * 40;
    const sel = c.skin === i;
    ctx.save(); rrPath(ctx, bx, by, 250, 32, 6);
    ctx.fillStyle = sel ? 'rgba(37,232,255,0.12)' : 'rgba(10,20,34,0.7)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.cyan : 'rgba(90,150,200,0.22)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    txt(ctx, t(s.key), bx + 12, by + 12, { size: 9.4, color: '#e6f2ff', align: 'left', letter: ls(1.2) });
    txt(ctx, t(s.fx), bx + 12, by + 24, { size: 7.4, color: 'rgba(150,200,235,0.7)', align: 'left', letter: .4 });
    hot('skin' + i, bx, by, 250, 32, () => { c.skin = i; saveCrew(); sfx('click', 0.55); });
  });

  // stats
  const st = crewStats();
  const statY = 424;
  hairline(ctx, px + 18, statY - 14, pw - 36, 'rgba(120,180,235,0.2)');
  txt(ctx, t('armory.stats'), px + 18, statY, { size: 9, color: PAL.gold, align: 'left', letter: ls(2.4) });
  const rows = [
    [t('armory.atk'), Math.round(st.dmgMul * 100) + '%'],
    [t('armory.crit'), Math.round(st.crit * 100) + '%'],
    [t('armory.hp'), st.maxHp],
    [t('armory.gold'), Math.round(st.goldMul * 100) + '%'],
    [t('armory.rig'), '×1.0']
  ];
  rows.forEach((r, i) => {
    const bx = px + 18 + (i % 3) * 180, by = statY + 22 + ((i / 3) | 0) * 30;
    txt(ctx, r[0], bx, by, { size: 8, color: 'rgba(150,200,235,0.7)', align: 'left', letter: ls(1.4) });
    txt(ctx, String(r[1]), bx + 130, by, { size: 12, color: '#eaf6ff', align: 'right', letter: .4 });
  });

  if (ARMORY.mode === 'run') {
    btn('deploy', px + 18, 536, 262, 48, t('armory.deploy'), { primary: true, size: 14, letter: ls(4), onClick: beginFromArmory });
    btn('back', px + 296, 536, 250, 48, t('armory.back'), { size: 12, onClick: () => { SCR = 'title'; } });
  } else {
    btn('back', px + 18, 536, 528, 48, t('common.back'), { size: 12, onClick: () => { SCR = 'title'; } });
  }
  footer(ctx, { hints: [['1-4', 'CREW'], ['ESC', t('common.back')]], right: t('brand.ver') });
}
function beginFromArmory() {
  newRun();
  sfx('charge', 0.5);
}

/* ------------------------------------------------------------------ map */
function drawMap() {
  drawBackground(ctx, 'bg_vault', T, { zoom: 1.05, dim: .64 });
  dust(ctx, T, 24, .5);
  crHeader(t('map.stage').toUpperCase() + ' · NODE ' + S.node);

  // left run panel
  panel(ctx, 22, 82, 272, 306, { r: 10 });
  txt(ctx, t('map.title'), 40, 110, { size: 17, color: '#f2f8ff', glow: PAL.cyan, blur: 10, align: 'left', letter: ls(1.8) });
  txt(ctx, t('map.sub', { n: S.node, stage: t('map.stage') }), 40, 132, { size: 8.6, color: 'rgba(155,200,240,0.7)', align: 'left', letter: ls(1.2) });
  hairline(ctx, 38, 148, 240);
  txt(ctx, t('map.status'), 40, 168, { size: 8.4, color: 'rgba(160,210,245,0.72)', align: 'left', letter: ls(2.2) });
  txt(ctx, t('common.gold'), 40, 194, { size: 9, color: 'rgba(185,215,245,0.8)', align: 'left', letter: 1 });
  txt(ctx, fmt(S.gold), 276, 194, { size: 15, color: '#ffe6a8', align: 'right' });
  txt(ctx, t('common.hp'), 40, 224, { size: 9, color: 'rgba(185,215,245,0.8)', align: 'left', letter: 1 });
  txt(ctx, Math.round(S.hp) + '/' + S.maxhp, 276, 224, { size: 11, color: '#c8ffe6', align: 'right' });
  bar(ctx, 40, 232, 236, 7, S.hp / S.maxhp, S.hp / S.maxhp < .3 ? PAL.crim : PAL.em, { r: 3 });
  txt(ctx, t('map.relics'), 40, 264, { size: 8.4, color: 'rgba(160,210,245,0.72)', align: 'left', letter: ls(2.2) });
  txt(ctx, S.relics.length + ' / 8', 276, 264, { size: 8.4, color: 'rgba(160,210,245,0.55)', align: 'right', letter: 1 });
  ITEMS.forEach((it, i) => {
    if (S.relics.indexOf(it.id) < 0) return;
    const bx = 40 + (i % 4) * 40, by = 272 + ((i / 4) | 0) * 38;
    ctx.save(); rrPath(ctx, bx, by, 34, 34, 5); ctx.fillStyle = 'rgba(8,16,28,0.9)'; ctx.fill();
    ctx.strokeStyle = rgba(RAR_COL[it.rar], .5); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    iconIn(ctx, it.id, bx + 17, by + 17, 26);
  });
  txt(ctx, t('map.synergy'), 40, 356, { size: 8.4, color: 'rgba(160,210,245,0.72)', align: 'left', letter: ls(2.2) });
  [['crimson', PAL.crim], ['storm', PAL.cyan], ['gilded', PAL.gold]].forEach(([k, col], i) => {
    pill(ctx, 40 + i * 78, 364, 72, 18, t('hud.syn.' + k) + ' ' + S.syn[k], col, { size: 7, letter: ls(.6) });
  });

  // right hint panel
  panel(ctx, 992, 82, 266, 128, { r: 10 });
  txt(ctx, t('map.hint'), 1010, 108, { size: 9.6, color: 'rgba(200,230,255,0.85)', align: 'left', letter: ls(1.2) });
  wrapText(t('map.node.boss') + ' · WAVE 10', 1010, 132, 230, 16, 11, { color: PAL.gold, maxLines: 2 });
  txt(ctx, t('brand.ver'), 1010, 190, { size: 7.6, color: 'rgba(140,180,215,0.55)', align: 'left', letter: 1.4 });

  // edges
  MAP_EDGES.forEach(([a, b]) => {
    const na = nodeById(a), nb = nodeById(b);
    const visited = S.visited.indexOf(a) >= 0 && S.visited.indexOf(b) >= 0;
    const can = a === S.node && nextNodes(a).indexOf(b) >= 0;
    ctx.save();
    ctx.lineWidth = can ? 2.2 : visited ? 1.6 : 1;
    ctx.strokeStyle = can ? 'rgba(140,235,255,0.8)' : visited ? 'rgba(255,205,120,0.35)' : 'rgba(100,150,190,0.16)';
    if (can) { ctx.shadowColor = PAL.cyan; ctx.shadowBlur = 10; ctx.setLineDash([7, 7]); ctx.lineDashOffset = -T * 30; }
    ctx.beginPath(); ctx.moveTo(na.x, na.y); ctx.lineTo(nb.x, nb.y); ctx.stroke();
    ctx.restore();
  });

  // nodes
  MAP_NODES.forEach(n => {
    const visited = S.visited.indexOf(n.id) >= 0;
    const can = isReachable(n.id);
    const cur = n.id === S.node;
    const col = NODE_COL[n.type];
    const hov = hovered('node' + n.id);
    const R = n.id === 10 ? 34 : 28;
    ctx.save();
    if (can) { ctx.globalCompositeOperation = 'lighter'; glowDisc(ctx, n.x, n.y, R * 2.6 + Math.sin(T * 2) * 6, col, .28); }
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.arc(n.x, n.y, R, 0, TAU);
    ctx.fillStyle = cur ? rgba(col, .22) : can ? 'rgba(10,22,38,0.95)' : 'rgba(6,12,22,0.9)';
    ctx.fill();
    ctx.strokeStyle = cur ? '#fff3d4' : can ? col : visited ? rgba(col, .4) : 'rgba(95,140,180,0.3)';
    ctx.lineWidth = cur ? 2.6 : can ? 2 : 1.2;
    if (can || cur) { ctx.shadowColor = col; ctx.shadowBlur = 16; }
    ctx.stroke(); ctx.shadowBlur = 0;
    if (hov && can) { ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(n.x, n.y, R + 6, 0, TAU); ctx.stroke(); }
    ctx.restore();
    drawSymbol(ctx, NODE_SYM[n.type], n.x, n.y, R * 1.15, { alpha: cur || can || visited ? 1 : .32 });
    txt(ctx, t(NODE_LABEL[n.type]), n.x, n.y + R + 15, {
      size: 8.4, color: cur ? '#fff3d4' : can ? col : 'rgba(150,190,225,0.45)',
      align: 'center', letter: ls(1.4)
    });
    if (cur) txt(ctx, t('map.here'), n.x, n.y + R + 28, { size: 6.8, color: 'rgba(255,225,160,0.7)', align: 'center', letter: 1.2 });
    if (visited && !cur) txt(ctx, '✓', n.x - R + 6, n.y - R + 8, { size: 10, color: PAL.gold, align: 'center' });
    if (can) hot('node' + n.id, n.x - R - 4, n.y - R - 4, R * 2 + 8, R * 2 + 8, () => travel(n.id));
  });

  // abandon
  const ab = S.abandonArm;
  txt(ctx, ab ? t('map.abandon2') : t('map.abandon'), 40, 620, { size: 8.4, color: ab ? PAL.crimHi : 'rgba(150,190,225,0.55)', align: 'left', letter: ls(1.4) });
  hot('abandon', 36, 606, 220, 22, () => {
    if (!S.abandonArm) { S.abandonArm = true; sfx('deny', .4); }
    else { endRun(false); }
  });
  footer(ctx, { hints: [['CLICK', t('map.hint')]], right: 'WAVE ' + S.node + ' / 10' });
}

/* ------------------------------------------------------------------ battle */
const CAB = { x: 196, y: 80, w: 600, h: 286 };
function drawBattle() {
  const b = S.battle;
  const bgKey = b.kind === 'boss' ? 'bg_throne' : b.kind === 'elite' ? 'bg_vault' : 'bg_arcade';
  drawBackground(ctx, bgKey, T, { zoom: 1.05, dim: .58 });
  dust(ctx, T, 34, .7);

  crHeader('WAVE ' + S.node + ' · ' + (b.kind === 'boss' ? t('enemy.warden') : b.kind === 'elite' ? t('role.elite') : t('map.node.battle')).toUpperCase());

  // squad
  txt(ctx, t('common.squad'), 20, 72, { size: 8, color: 'rgba(150,210,255,0.62)', align: 'left', letter: ls(2.6) });
  S.crew.forEach((c, i) => {
    if (DEF[c.id].house) return;
    heroCard(12, 80 + i * 110, 204, 102, c, { active: true, house: false });
  });
  txt(ctx, t('common.relics'), 20, 414, { size: 7.6, color: 'rgba(150,210,255,0.55)', align: 'left', letter: ls(2.2) });
  ITEMS.forEach((it, i) => {
    if (S.relics.indexOf(it.id) < 0) return;
    const bx = 14 + (i % 4) * 47, by = 422 + ((i / 4) | 0) * 44;
    ctx.save(); rrPath(ctx, bx, by, 41, 41, 6); ctx.fillStyle = 'rgba(8,16,28,0.92)'; ctx.fill();
    ctx.strokeStyle = rgba(RAR_COL[it.rar], .55); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    iconIn(ctx, it.id, bx + 20, by + 20, 32);
  });
  [['crimson', PAL.crim], ['storm', PAL.cyan], ['gilded', PAL.gold]].forEach(([k, col], i) => {
    pill(ctx, 14 + i * 68, 524, 64, 18, t('hud.syn.' + k) + ' ' + S.syn[k], col, { size: 6.8, letter: ls(.5) });
  });
  txt(ctx, t('hud.combo', { n: S.combo }), 14, 566, { size: 13, color: S.combo > 0 ? PAL.goldHi : 'rgba(140,180,215,0.5)', align: 'left', letter: 4 });

  // enemies
  b.enemies.forEach(e => drawEnemy(e));

  // cabinet
  drawCabinet();

  // allies
  const floor = 716;
  const xs = [318, 456, 596], hs = [204, 190, 198];
  const act = S.crew.filter(c => !DEF[c.id].house);
  act.forEach((c, i) => {
    const d = DEF[c.id];
    const pose = b.heroPose[i];
    const off = pose > 0 ? Math.sin(pose * Math.PI) * 26 : 0;
    stand(d.key, xs[i] + off, floor, hs[i], {
      col: heroColor(c), aura: heroAura(c), glow: .26, flash: pose > .9 ? .5 : 0
    });
    b.heroPose[i] = Math.max(0, pose - 0.045);
  });

  // right panels
  drawPreviewPanel();
  drawMatchPanel();
  if (b.kind !== 'boss') {
    drawLogPanel();
    // synergy + safe coin
    panel(ctx, 878, 352, 390, 96, { r: 8 });
    txt(ctx, t('hud.synergy'), 892, 370, { size: 7.6, color: 'rgba(160,210,245,0.65)', align: 'left', letter: ls(2) });
    [['crimson', PAL.crim], ['storm', PAL.cyan], ['gilded', PAL.gold]].forEach(([k, col], i) => {
      pill(ctx, 892 + i * 76, 380, 70, 18, t('hud.syn.' + k) + ' ' + S.syn[k], col, { size: 6.8, letter: ls(.5) });
    });
    const safeOn = S.relics.indexOf('item_rigged_coin') >= 0 && !b.safeUsed;
    txt(ctx, t('hud.safe') + (safeOn ? ' ◆' : ' ◇'), 892, 426, { size: 8.4, color: safeOn ? PAL.cyanHi : 'rgba(140,180,215,0.4)', align: 'left', letter: 1.6 });
    const clover = S.relics.indexOf('item_lucky_clover') >= 0;
    txt(ctx, clover ? '+8% CRIT' : '', 1240, 426, { size: 8, color: PAL.em, align: 'right', letter: 1 });
  }

  // rig gauge
  const rigv = clamp(S.rig / 100, 0, 1);
  const ready = S.nudges > 0;
  txt(ctx, t('hud.rig'), CAB.x, 396, { size: 8, color: ready ? PAL.goldHi : 'rgba(160,210,245,0.7)', align: 'left', letter: ls(2.4) });
  txt(ctx, ready ? t('hud.rig.ready') + ' ×' + S.nudges : Math.round(S.rig) + '%', CAB.x + CAB.w, 396, { size: 8.4, color: ready ? PAL.goldHi : 'rgba(160,210,245,0.7)', align: 'right', letter: 1.2 });
  bar(ctx, CAB.x, 403, CAB.w, 9, rigv, ready ? PAL.gold : PAL.cyan, { r: 4 });

  // action bar
  const spinLabel = b.spin.active ? t('hud.spinning') : t('hud.spin');
  btn('spin', 232, 414, 226, 46, spinLabel, {
    primary: !b.spin.active && !b.over, size: 15, letter: ls(5),
    onClick: startSpin
  });
  btn('reroll', 468, 414, 190, 46, t('hud.reroll') + '  ' + S.rerolls, {
    size: 10.5, letter: ls(1.4), onClick: rerollPreview
  });
  // nudge status button
  ctx.save(); rrPath(ctx, 668, 414, 200, 46, 6);
  ctx.fillStyle = ready ? 'rgba(255,196,90,0.14)' : 'rgba(10,18,32,0.8)'; ctx.fill();
  ctx.strokeStyle = ready ? 'rgba(255,215,140,0.7)' : 'rgba(95,155,205,0.28)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  txt(ctx, t('hud.nudge'), 682, 430, { size: 11.5, color: ready ? '#fff3d4' : 'rgba(160,200,235,0.5)', align: 'left', letter: ls(2.4) });
  txt(ctx, t('hud.tokens', { n: S.nudges }), 854, 430, { size: 11, color: ready ? PAL.goldHi : 'rgba(160,200,235,0.4)', align: 'right' });
  txt(ctx, t('hud.nudge.hint'), 682, 447, { size: 7, color: 'rgba(160,200,235,0.55)', align: 'left', letter: .6 });

  // floats / fx
  drawFx();
  drawFloats();

  // overlays
  if (S.bossIntro > 0) drawBossIntro();
  if (b.over && b.clearDone && !b.defeat) drawWaveClear();
  if (b.defeat) drawDefeatOverlay();
  if (S.paused) drawPause();

  footer(ctx, {
    hints: [['SPACE', t('hud.spin')], ['R', t('common.reroll')], ['1-3/↑↓', t('hud.nudge')], ['ESC', t('menu.pause')]],
    right: (S.relics.indexOf('item_hourglass') >= 0 ? 'SPEED ×1.4' : 'SPEED ×1')
  });
}

function drawCabinet() {
  const x = CAB.x, y = CAB.y, w = CAB.w, h = CAB.h;
  const b = S.battle;
  const colw = w / 3, cellh = h / 3;
  // body
  ctx.save();
  rrPath(ctx, x - 10, y - 10, w + 20, h + 20, 14);
  ctx.fillStyle = vGrad(ctx, 0, y - 10, h + 20, 0, [[0, '#161d2e'], [.5, '#0a101d'], [1, '#05080f']]);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = hGrad(ctx, x - 10, 0, w + 20, 0, [[0, '#7a5722'], [.16, '#d8ad62'], [.5, '#f6dda0'], [.84, '#c79a4d'], [1, '#6d4d1e']]);
  ctx.stroke();
  rrPath(ctx, x - 4, y - 4, w + 8, h + 8, 10);
  ctx.strokeStyle = 'rgba(140,195,255,0.14)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();

  ctx.save();
  rrPath(ctx, x, y, w, h, 7); ctx.clip();
  const bg = ctx.createRadialGradient(x + w / 2, y + h / 2, 30, x + w / 2, y + h / 2, w * .7);
  bg.addColorStop(0, '#0b1526'); bg.addColorStop(.6, '#070e1b'); bg.addColorStop(1, '#040810');
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);

  // grid
  ctx.strokeStyle = 'rgba(60,130,190,0.10)'; ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * colw, y); ctx.lineTo(x + i * colw, y + h); ctx.stroke(); }
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x, y + i * cellh); ctx.lineTo(x + w, y + i * cellh); ctx.stroke(); }

  const spin = b.spin;
  for (let c = 0; c < 3; c++) {
    const spinning = spin.active && !spin.stopped[c];
    for (let r = 0; r < 3; r++) {
      const cx = x + c * colw + colw / 2, cy = y + r * cellh + cellh / 2;
      let sym = S.reels[c][r];
      if (spinning) {
        const k = Math.floor((spin.t * 26 + c * 3.7 + r * 2.3) * 1.0);
        sym = SYM_KEYS[(k * 5 + c * 3 + r * 7) % SYM_KEYS.length];
      }
      const matched = b.matchOn > 0 && b.matchCells.some(([cc, rr]) => cc === c && rr === r);
      const pay = r === 1;
      rrPath(ctx, x + c * colw + 8, y + r * cellh + 7, colw - 16, cellh - 14, 7);
      ctx.fillStyle = matched ? 'rgba(255,205,120,0.20)' : pay ? 'rgba(255,205,120,0.06)' : 'rgba(96,168,228,0.045)';
      ctx.fill();
      ctx.strokeStyle = matched ? 'rgba(255,230,170,0.9)' : pay ? 'rgba(255,214,130,0.32)' : 'rgba(120,190,245,0.12)';
      ctx.lineWidth = matched ? 1.8 : 1; ctx.stroke();
      const sz = Math.min(colw, cellh) * .62;
      if (spinning) {
        ctx.save(); ctx.globalAlpha = .25;
        drawSymbol(ctx, sym, cx, cy - 9, sz * .92, { alpha: .5, halo: false });
        drawSymbol(ctx, sym, cx, cy + 9, sz * .92, { alpha: .5, halo: false });
        ctx.restore();
        drawSymbol(ctx, sym, cx, cy, sz, { alpha: .9 });
      } else {
        drawSymbol(ctx, sym, cx, cy, sz, { alpha: matched ? 1.1 : 1, glowBlur: matched ? 14 : 7 });
      }
    }
  }
  // payline
  const py = y + cellh * 1.5;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const pcol = b.matchOn > 0 ? PAL.gold : PAL.cyan;
  ctx.globalAlpha = .5; ctx.strokeStyle = pcol; ctx.lineWidth = 1.3;
  ctx.shadowColor = pcol; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.moveTo(x + 6, py); ctx.lineTo(x + w - 6, py); ctx.stroke();
  ctx.restore();
  [[x + 13, 1], [x + w - 13, -1]].forEach(([xx, dir]) => {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = pcol; ctx.globalAlpha = .6;
    ctx.beginPath(); ctx.moveTo(xx, py); ctx.lineTo(xx + dir * 9, py - 4.5); ctx.lineTo(xx + dir * 9, py + 4.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  });

  // scanlines
  if (scanPat) { ctx.globalAlpha = .22; ctx.fillStyle = ctx.createPattern(scanPat, 'repeat'); ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
  // rolling band
  const bandY = y + ((T * 46) % (h + 120)) - 60;
  const gb = ctx.createLinearGradient(0, bandY, 0, bandY + 60);
  gb.addColorStop(0, 'rgba(140,220,255,0)'); gb.addColorStop(.5, 'rgba(140,220,255,0.06)'); gb.addColorStop(1, 'rgba(140,220,255,0)');
  ctx.fillStyle = gb; ctx.fillRect(x, bandY, w, 60);
  // vignette
  const vg = ctx.createRadialGradient(x + w / 2, y + h / 2, h * .3, x + w / 2, y + h / 2, w * .62);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
  ctx.restore();

  // nudge arrows
  if (S.nudges > 0 && !spin.active && !b.over) {
    for (let c = 0; c < 3; c++) {
      const cxm = x + c * colw + colw / 2;
      const upHov = hovered('nup' + c), dnHov = hovered('ndn' + c);
      const drawArrow = (ay, dir, hov) => {
        ctx.save();
        ctx.beginPath(); ctx.arc(cxm, ay, 12, 0, TAU);
        ctx.fillStyle = hov ? 'rgba(255,205,120,0.95)' : 'rgba(8,16,28,0.88)';
        ctx.fill();
        ctx.strokeStyle = hov ? '#fff3d4' : 'rgba(255,205,120,0.7)'; ctx.lineWidth = 1.2;
        if (hov) { ctx.shadowColor = PAL.gold; ctx.shadowBlur = 14; }
        ctx.stroke(); ctx.shadowBlur = 0;
        ctx.fillStyle = hov ? '#201302' : PAL.goldHi;
        ctx.beginPath();
        if (dir < 0) { ctx.moveTo(cxm, ay - 5); ctx.lineTo(cxm + 5, ay + 3); ctx.lineTo(cxm - 5, ay + 3); }
        else { ctx.moveTo(cxm, ay + 5); ctx.lineTo(cxm + 5, ay - 3); ctx.lineTo(cxm - 5, ay - 3); }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      };
      drawArrow(y + 12, -1, upHov);
      drawArrow(y + h - 12, 1, dnHov);
      hot('nup' + c, cxm - 14, y + 0, 28, 24, () => nudgeColumn(c, -1));
      hot('ndn' + c, cxm - 14, y + h - 24, 28, 24, () => nudgeColumn(c, 1));
    }
  }
}

function drawPreviewPanel() {
  const x = 878, y = 76, w = 390, h = 72;
  panel(ctx, x, y, w, h, { r: 8, stroke: 'rgba(255,205,120,0.3)', glow: 'rgba(255,180,60,0.16)' });
  txt(ctx, t('hud.next'), x + 12, y + 20, { size: 8.4, color: 'rgba(255,225,170,0.85)', align: 'left', letter: ls(2.2) });
  txt(ctx, t('hud.next.sub'), x + 12, y + 40, { size: 7.2, color: 'rgba(255,225,170,0.5)', align: 'left', letter: .8 });
  for (let c = 0; c < 3; c++) {
    const bx = x + 116 + c * 58, by = y + 10, bs = 52;
    rrPath(ctx, bx, by, bs, bs, 6);
    ctx.fillStyle = 'rgba(255,205,120,0.08)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,130,0.4)'; ctx.lineWidth = 1; ctx.stroke();
    drawSymbol(ctx, S.preview[c], bx + bs / 2, by + bs / 2, bs * .66, { glowBlur: 8 });
  }
  btn('preReroll', x + 296, y + 10, 82, 52, t('common.reroll') + ' ' + S.rerolls, { size: 9, letter: .8, onClick: rerollPreview });
}

function drawMatchPanel() {
  const x = 878, y = 156, w = 390, h = 76;
  panel(ctx, x, y, w, h, { r: 8 });
  txt(ctx, t('hud.callout'), x + 12, y + 18, { size: 7.6, color: 'rgba(160,210,245,0.65)', align: 'left', letter: ls(2.4) });
  const last = S.battle.last;
  if (last) {
    const label = last.tier === 'triple'
      ? (last.sym === 'seven' ? t('battle.jackpot') : t('battle.triple', { sym: symLabel(last.sym) }))
      : t('battle.pair', { sym: symLabel(last.sym) });
    neonText(ctx, label, x + 12, y + 42, { size: 15, color: '#fff3d4', glow: SYM[last.sym].color, blur: 12, align: 'left', letter: ls(1.2) });
    txt(ctx, t('hud.combo', { n: S.combo }), x + w - 12, y + 42, { size: 12, color: PAL.goldHi, align: 'right', letter: 2 });
  } else {
    txt(ctx, t('hud.callout.empty'), x + 12, y + 44, { size: 9.6, color: 'rgba(160,200,235,0.6)', align: 'left', letter: ls(1.2) });
  }
  txt(ctx, last ? '' : t('hud.nudge.hint'), x + 12, y + 62, { size: 7, color: 'rgba(150,195,230,0.45)', align: 'left', letter: .4 });
}

function drawLogPanel() {
  const x = 878, y = 240, w = 390, h = 104;
  panel(ctx, x, y, w, h, { r: 8 });
  txt(ctx, t('hud.log'), x + 12, y + 16, { size: 7.4, color: 'rgba(160,210,245,0.6)', align: 'left', letter: ls(2.2) });
  const logs = (S.log || []).slice(0, 4);
  logs.forEach((l, i) => {
    txt(ctx, '› ' + l.text, x + 12, y + 32 + i * 16, { size: 8.6, color: l.col, align: 'left', letter: ls(.4) });
  });
}

function drawEnemy(e) {
  if (!e.alive) {
    if (e.deadT < 0.7) {
      ctx.save(); ctx.globalAlpha = 1 - e.deadT / 0.7;
      stand(e.key, e.x, e.y, e.h * (1 - e.deadT * 0.2), { col: PAL.crim, glow: .1, shadow: false });
      ctx.restore();
    }
    return;
  }
  const lunge = e.lunge > 0 ? Math.sin((1 - e.lunge / 0.45) * Math.PI) * 20 : 0;
  const jit = e.hit > 0 ? (Math.random() - 0.5) * 8 : 0;
  const flashA = e.flash;
  stand(e.key, e.x - lunge + jit, e.y, e.h, { col: e.boss ? PAL.gold : PAL.crim, glow: e.boss ? .3 : .2, flash: flashA });
  if (e.boss) {
    // nameplate + hp + phase pips
    const bw = 300, bx = e.x - bw / 2, by = 306;
    panel(ctx, bx, by, bw, 74, { r: 8, stroke: 'rgba(255,205,120,0.5)', glow: 'rgba(255,180,60,0.3)' });
    txt(ctx, t('enemy.warden'), bx + bw / 2, by + 20, { size: 12, color: '#fff3d4', align: 'center', letter: ls(1.6) });
    txt(ctx, t('battle.phase', { n: e.phase }), bx + bw / 2, by + 34, { size: 7.4, color: 'rgba(255,220,170,0.7)', align: 'center', letter: 1.6 });
    bar(ctx, bx + 14, by + 44, bw - 28, 12, e.hp / e.maxhp, PAL.gold, { r: 4 });
    txt(ctx, fmt(e.hp) + ' / ' + fmt(e.maxhp), bx + bw / 2, by + 66, { size: 8.4, color: 'rgba(255,235,200,0.8)', align: 'center' });
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = i < e.phase ? PAL.crimHi : 'rgba(150,150,160,0.35)';
      const px = bx + bw - 22 - i * 12;
      ctx.beginPath(); ctx.arc(px, by + 34, 3.2, 0, TAU); ctx.fill(); ctx.restore();
    }
  } else {
    const plateY = e.y - e.h - 34;
    const nm = t(e.nameKey);
    txt(ctx, nm, e.x, plateY, { size: 9.4, color: '#ffd9dd', align: 'center', letter: ls(.8) });
    txt(ctx, t(e.role), e.x, plateY + 12, { size: 6.8, color: 'rgba(255,170,180,0.6)', align: 'center', letter: 1.2 });
    const bw = 104;
    bar(ctx, e.x - bw / 2, plateY + 18, bw, 6, e.hp / e.maxhp, e.elite ? PAL.mag : PAL.crim, { r: 2 });
    // attack timer
    const tv = 1 - e.timer / e.interval;
    bar(ctx, e.x - bw / 2, plateY + 27, bw, 3, tv, tv > .75 ? PAL.crimHi : 'rgba(255,160,120,0.55)', { r: 1 });
  }
}

function drawFx() {
  const fx = S.fx;
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.t += 1 / 60;
    const k = f.t / f.life;
    if (k >= 1) { fx.splice(i, 1); continue; }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - k;
    if (f.k === 'bolt') {
      ctx.strokeStyle = f.col; ctx.lineWidth = 3.2; ctx.shadowColor = f.col; ctx.shadowBlur = 20;
      boltPath(ctx, f.x0, f.y0, f.x1, f.y1, 31.7 + i, 14, 46); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (f.k === 'beam') {
      const g = ctx.createLinearGradient(f.x0, f.y0, f.x1, f.y1);
      g.addColorStop(0, rgba(f.col, .1)); g.addColorStop(1, rgba(f.col, .9));
      ctx.strokeStyle = g; ctx.lineWidth = 10 * (1 - k * .5); ctx.shadowColor = f.col; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x1, f.y1); ctx.stroke();
    } else if (f.k === 'slash') {
      ctx.strokeStyle = f.col; ctx.lineWidth = 6 * (1 - k); ctx.shadowColor = f.col; ctx.shadowBlur = 22;
      for (let s = 0; s < 3; s++) {
        ctx.beginPath();
        ctx.arc(f.x - 40 + s * 34, f.y, 52, -0.7 + s * 0.12, 0.7 + s * 0.12);
        ctx.stroke();
      }
    } else if (f.k === 'shards') {
      for (let s = 0; s < 10; s++) {
        const ang = h1(s + f.t * 3) * TAU, rr = 12 + k * 96;
        ctx.fillStyle = s % 2 ? f.col : PAL.magHi;
        ctx.save(); ctx.translate(f.x + Math.cos(ang) * rr, f.y + Math.sin(ang) * rr); ctx.rotate(ang + k * 3);
        ctx.fillRect(-4, -2, 8, 4); ctx.restore();
      }
    } else if (f.k === 'ring') {
      ctx.strokeStyle = f.col; ctx.lineWidth = 3 * (1 - k);
      ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * (0.4 + k * 1.6), f.r * (0.4 + k * 1.6) * .42, 0, 0, TAU); ctx.stroke();
    } else if (f.k === 'burst') {
      rays(ctx, f.x, f.y, 12, f.r * (0.6 + k), f.col, .8 * (1 - k), k * 1.2);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * (1 - k);
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + k), 0, TAU); ctx.stroke();
    } else if (f.k === 'coin') {
      f.vy += 420 / 60; f.x += f.vx / 60; f.y += f.vy / 60;
      coin(ctx, f.x, f.y, f.r, f.t * 8, 1 - k * .3);
    } else if (f.k === 'die') {
      const x = lerp(f.x, f.x1, easeOut(k)), y = lerp(f.y, f.y1, easeOut(k)) - Math.sin(k * Math.PI) * 40;
      ctx.fillStyle = f.col; ctx.strokeStyle = '#fff8e0'; ctx.lineWidth = 1;
      ctx.save(); ctx.translate(x, y); ctx.rotate(k * 6);
      ctx.fillRect(-5, -5, 10, 10); ctx.strokeRect(-5, -5, 10, 10); ctx.restore();
    } else if (f.k === 'j7') {
      neonText(ctx, '777', f.x, f.y - k * 40, { font: 'Cinzel', weight: 900, size: 90, color: '#fff3d4', glow: PAL.gold, blur: 40, letter: 4 });
      rays(ctx, f.x, f.y, 16, 260, PAL.gold, .5 * (1 - k), k * 2);
    }
    ctx.restore();
  }
}
function drawFloats() {
  for (let i = S.floats.length - 1; i >= 0; i--) {
    const f = S.floats[i];
    f.t += 1 / 60;
    const k = f.t / f.life;
    if (k >= 1) { S.floats.splice(i, 1); continue; }
    const y = f.y + f.vy * f.t;
    ctx.save(); ctx.globalAlpha = 1 - k * k;
    dmgNum(ctx, f.x, y, f.text, { col: f.col, crit: f.crit, size: f.size * (1 + (1 - Math.min(1, k * 4)) * 0.3) });
    ctx.restore();
  }
}

function drawBossIntro() {
  const k = S.bossIntro / 2.4;
  const a = k > .75 ? (1 - k) / .25 : Math.min(1, k / .25);
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = 'rgba(2,4,10,0.7)'; ctx.fillRect(0, 140, W, 190);
  neonText(ctx, t('battle.boss'), W / 2, 220, { font: 'Cinzel', weight: 900, size: 46, color: '#fff3d4', glow: PAL.gold, blur: 34, letter: ls(4) });
  neonText(ctx, t('battle.boss.sub'), W / 2, 262, { size: 11, color: PAL.goldHi, glow: PAL.gold, blur: 12, letter: ls(4) });
  hairline(ctx, 380, 282, 520, 'rgba(255,205,120,0.4)');
  txt(ctx, t('battle.phase', { n: 1 }), W / 2, 300, { size: 9, color: 'rgba(255,225,180,0.7)', align: 'center', letter: 2 });
  ctx.restore();
}
function drawWaveClear() {
  const k = clamp(S.battle.clearT / 2.2, 0, 1);
  const a = k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 : 1;
  ctx.save(); ctx.globalAlpha = a;
  panel(ctx, 420, 250, 440, 150, { r: 12, stroke: 'rgba(255,205,120,0.6)', glow: 'rgba(255,180,60,0.5)' });
  neonText(ctx, t('battle.clear'), 640, 300, { font: 'Cinzel', weight: 900, size: 32, color: '#fff3d4', glow: PAL.gold, blur: 26, letter: 3 });
  txt(ctx, t('battle.reward', { n: fmt(S.lastReward || 0) }), 640, 338, { size: 16, color: PAL.goldHi, align: 'center', letter: 3 });
  txt(ctx, t('hud.combo', { n: S.combo }), 640, 366, { size: 10, color: 'rgba(200,235,255,0.7)', align: 'center', letter: 2 });
  ctx.restore();
}
function drawDefeatOverlay() {
  const k = clamp(S.battle.defeatT / 1.8, 0, 1);
  ctx.save(); ctx.globalAlpha = clamp(k, 0, 1);
  ctx.fillStyle = 'rgba(20,2,8,0.55)'; ctx.fillRect(0, 0, W, H);
  neonText(ctx, t('battle.defeat'), 640, 330, { font: 'Cinzel', weight: 900, size: 48, color: '#ffc2cc', glow: PAL.crim, blur: 30, letter: 5 });
  ctx.restore();
}
function drawPause() {
  ctx.save();
  ctx.fillStyle = 'rgba(2,5,12,0.72)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 190, 400, 330, { r: 12, stroke: 'rgba(255,205,120,0.5)', glow: 'rgba(255,180,60,0.3)' });
  neonText(ctx, t('menu.paused'), 640, 236, { font: 'Cinzel', weight: 900, size: 30, color: '#fff3d4', glow: PAL.gold, blur: 22, letter: 4 });
  btn('resume', 480, 280, 320, 46, t('menu.resume'), { primary: true, size: 12, letter: 3, onClick: () => { S.paused = false; } });
  btn('poptions', 480, 338, 320, 42, t('menu.options'), { size: 11, onClick: () => { S.paused = true; gotoOptions('battle'); } });
  btn('ptitle', 480, 390, 320, 42, t('menu.quit'), { size: 11, onClick: () => { S.paused = false; gotoTitle(); } });
  txt(ctx, rowText(), 640, 468, { size: 8, color: 'rgba(160,200,235,0.6)', align: 'center', letter: 1 });
  ctx.restore();
}
function rowText() { return 'WAVE ' + S.node + ' · ' + t('hud.spin') + ' ' + S.statsLine.spins + ' · ' + t('hud.combo', { n: S.combo }); }

/* ------------------------------------------------------------------ shop */
function drawShop() {
  drawBackground(ctx, 'bg_vault', T, { zoom: 1.04, dim: .58 });
  dust(ctx, T, 22, .5);
  crHeader(t('shop.title').toUpperCase());

  // velvet
  const vc = S.crew.find(c => DEF[c.id].house) || CREW[3];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, 1110, 500, 300, heroAura(vc), .16);
  ctx.restore();
  stand('velvet', 1112, 726, 470, { col: heroColor(vc), aura: heroAura(vc), glow: .3 });
  panel(ctx, 966, 520, 292, 116, { r: 10, stroke: 'rgba(255,46,166,0.35)' });
  txt(ctx, t('shop.sub'), 1112, 552, { size: 9.6, color: PAL.magHi, align: 'center', letter: ls(1.2) });
  txt(ctx, 'VELVET', 1112, 580, { size: 12, color: '#ffe6f4', align: 'center', letter: ls(3) });
  txt(ctx, t('armory.role.velvet'), 1112, 596, { size: 7.6, color: 'rgba(255,180,220,0.7)', align: 'center', letter: 1.6 });
  txt(ctx, t('shop.gold') + '  ' + fmt(S.gold), 1112, 620, { size: 11, color: PAL.goldHi, align: 'center', letter: 1 });

  txt(ctx, t('shop.title'), 40, 96, { size: 22, color: '#ffeaf4', glow: PAL.mag, blur: 16, align: 'left', letter: ls(2) });
  txt(ctx, t('shop.inspect'), 40, 118, { size: 8.4, color: 'rgba(200,225,245,0.62)', align: 'left', letter: ls(1.2) });

  S.shopStock.forEach((slot, i) => {
    const item = ITEMS.find(it => it.id === slot.id);
    const col = i % 2, row = (i / 2) | 0;
    const x = 40 + col * 458, y = 140 + row * 214, w = 434, h = 196;
    drawShopCard(x, y, w, h, item, slot, i);
    if (!slot.sold && S.relics.indexOf(item.id) < 0) hot('buy' + i, x, y, w, h, () => buyItem(i));
  });

  btn('shopReroll', 40, 588, 300, 46, t('shop.reroll', { n: 40 }), { size: 11, onClick: rerollShop });
  btn('shopLeave', 356, 588, 300, 46, t('shop.leave'), { primary: true, size: 11.5, letter: ls(2.6), onClick: gotoMap });
  txt(ctx, t('shop.stock') + ' ' + S.shopStock.filter(s => !s.sold).length + '/4   ·   ' + t('map.relics') + ' ' + S.relics.length + '/8', 40, 646, { size: 8.4, color: 'rgba(180,215,245,0.6)', align: 'left', letter: 1.4 });
  if (SHOPMSG) {
    txt(ctx, SHOPMSG.text, 640, 620, { size: 10, color: PAL.goldHi, align: 'center', letter: ls(1.4) });
    SHOPMSG.t += 1 / 60;
    if (SHOPMSG.t > 2.5) SHOPMSG = null;
  }
  footer(ctx, { hints: [['CLICK', t('common.buy')], ['ENTER', t('shop.leave')]], right: t('shop.title').toUpperCase() });
}
function drawShopCard(x, y, w, h, item, slot, idx) {
  const col = RAR_COL[item.rar];
  const sold = slot.sold || S.relics.indexOf(item.id) >= 0;
  const afford = S.gold >= item.price;
  const hov = hovered('buy' + idx) && !sold;
  ctx.save(); rrPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = vGrad(ctx, 0, y, h, 0, [[0, sold ? 'rgba(8,12,20,0.85)' : 'rgba(13,22,38,0.95)'], [1, 'rgba(4,9,18,0.97)']]);
  ctx.fill();
  ctx.strokeStyle = sold ? 'rgba(80,100,125,0.3)' : hov ? col : rgba(col, .45);
  ctx.lineWidth = hov ? 2 : 1.2;
  if (hov) { ctx.shadowColor = col; ctx.shadowBlur = 16; }
  ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();

  ctx.save(); ctx.globalAlpha = sold ? .35 : 1;
  // icon
  glowDisc(ctx, x + 58, y + 70, 60, col, .25);
  iconIn(ctx, item.id, x + 58, y + 66, 84);
  // name
  fitText(ctx, itemName(item), x + 110, y + 32, w - 130, { size: 15, color: '#f2f8ff', glow: col, blur: 9, align: 'left', letter: .6 });
  pill(ctx, x + 110, y + 46, 76, 18, t('rar.' + item.rar.toLowerCase()), col, { size: 7, letter: ls(.8) });
  pill(ctx, x + 194, y + 46, 92, 18, t(ITEM_TAG[item.tag] || 'tag.luck'), col, { size: 7, letter: ls(.6) });
  wrapText(t(ITEM_DESC[item.id]), x + 110, y + 82, w - 130, 13, 8.8, { color: 'rgba(190,220,245,0.85)', maxLines: 3 });
  // price
  coinFace(ctx, x + 122, y + h - 30, 8, 1);
  txt(ctx, fmt(item.price), x + 136, y + h - 30, { size: 15, color: afford ? '#ffe6a8' : '#ff8a9a', align: 'left', letter: .5 });
  // buy
  const bw = 132, bh = 34, bx = x + w - bw - 14, by = y + h - bh - 14;
  ctx.save(); rrPath(ctx, bx, by, bw, bh, 6);
  ctx.fillStyle = sold ? 'rgba(20,26,36,0.9)' : afford ? 'rgba(255,206,120,0.92)' : 'rgba(60,30,40,0.9)';
  ctx.fill();
  ctx.strokeStyle = sold ? 'rgba(90,110,130,0.4)' : afford ? '#fff0c8' : 'rgba(255,90,110,0.5)';
  ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
  txt(ctx, sold ? t('common.sold') : afford ? t('common.buy') : t('shop.cant'),
    bx + bw / 2, by + bh / 2 + .5,
    { size: sold ? 9 : 10, color: sold ? 'rgba(150,175,195,0.6)' : afford ? '#211302' : '#ffb3c0', align: 'center', letter: ls(1.8) });
  ctx.restore();

  if (sold) {
    ctx.save(); ctx.globalAlpha = .5;
    txt(ctx, t('common.sold'), x + w / 2, y + h / 2, { size: 30, color: PAL.crimHi, align: 'center', letter: 8 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ altar */
function drawAltar() {
  drawBackground(ctx, 'bg_throne', T, { zoom: 1.05, dim: .66 });
  dust(ctx, T, 26, .6);
  crHeader(t('altar.title').toUpperCase());
  txt(ctx, t('altar.title'), 640, 100, { size: 30, color: '#f6f0ff', glow: PAL.violet, blur: 20, align: 'center', letter: ls(4) });
  txt(ctx, t('altar.sub'), 640, 128, { size: 10, color: 'rgba(210,200,255,0.75)', align: 'center', letter: ls(2) });

  const cards = S.altarCards || ['crimson', 'storm', 'gilded'];
  cards.forEach((id, i) => {
    const def = CARD_DEFS.find(c => c.id === id);
    const x = 128 + i * 348, y = 170, w = 300, h = 356;
    const chosen = S.altarChosen === id;
    const dim = S.altarChosen && !chosen;
    const hov = hovered('card' + id) && !S.altarChosen;
    ctx.save(); ctx.globalAlpha = dim ? .35 : 1;
    rrPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = vGrad(ctx, 0, y, h, 0, [[0, chosen ? rgba(def.col, .28) : 'rgba(14,18,34,0.96)'], [1, 'rgba(4,8,16,0.98)']]);
    ctx.fill();
    ctx.strokeStyle = chosen ? def.col : hov ? def.col : rgba(def.col, .4);
    ctx.lineWidth = chosen ? 2.6 : hov ? 2 : 1.2;
    if (chosen || hov) { ctx.shadowColor = def.col; ctx.shadowBlur = 24; }
    ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
    brackets(ctx, x + 8, y + 8, w - 16, h - 16, 22, rgba(def.col, .7), 1.6, dim ? .3 : 1);

    ctx.save(); ctx.globalAlpha = dim ? .35 : 1;
    // rune
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glowDisc(ctx, x + w / 2, y + 100, 90, def.col, .3);
    ctx.strokeStyle = rgba(def.col, .5); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x + w / 2, y + 100, 52 + Math.sin(T * 1.6 + i) * 3, 0, TAU); ctx.stroke();
    ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.arc(x + w / 2, y + 100, 66, T * .3, T * .3 + TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    drawSymbol(ctx, def.sym, x + w / 2, y + 100, 90, { glowBlur: 12 });
    txt(ctx, t(def.name), x + w / 2, y + 190, { size: 14, color: '#f6f0ff', align: 'center', letter: ls(1.6) });
    txt(ctx, t('altar.lv', { n: S.syn[id] }), x + w / 2, y + 210, { size: 8.4, color: def.col, align: 'center', letter: 1.4 });
    wrapText(t(def.fx), x + w / 2, y + 236, w - 44, 16, 10, { color: 'rgba(215,225,250,0.9)', align: 'center', maxLines: 3 });
    ctx.restore();

    if (!S.altarChosen) {
      btn('pick' + id, x + 40, y + h - 62, w - 80, 40, t('altar.choose'), {
        primary: hov, size: 10.5, letter: ls(1.8)
      });
      hot('pick' + id, x + 40, y + h - 62, w - 80, 40, () => pickPact(id));
    }
  });

  // build gauges
  const bx = 260, by = 566;
  txt(ctx, t('altar.build'), bx, by, { size: 8.4, color: 'rgba(190,210,245,0.7)', align: 'left', letter: ls(2.2) });
  [['crimson', PAL.crim], ['storm', PAL.cyan], ['gilded', PAL.gold]].forEach(([k, col], i) => {
    const px = bx + i * 210;
    txt(ctx, t('hud.syn.' + k), px, by + 22, { size: 8, color: col, align: 'left', letter: ls(1.2) });
    for (let j = 0; j < 5; j++) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = j < S.syn[k] ? col : 'rgba(110,130,160,0.25)';
      ctx.globalAlpha = j < S.syn[k] ? .95 : .5;
      ctx.beginPath(); ctx.arc(px + 84 + j * 13, by + 19, 3.4, 0, TAU); ctx.fill(); ctx.restore();
    }
  });

  if (S.altarChosen) {
    const def = CARD_DEFS.find(c => c.id === S.altarChosen);
    txt(ctx, t('altar.chosen', { name: t(def.name) }), 640, 612, { size: 12, color: def.col, align: 'center', letter: ls(1.6) });
    btn('altarGo', 490, 630, 300, 44, t('altar.continue'), { primary: true, size: 11, letter: ls(2), onClick: gotoMap });
  }
  footer(ctx, { hints: [['1-3', t('altar.choose')], ['ESC', t('common.back')]], right: t('brand.ver') });
}

/* ------------------------------------------------------------------ options */
function drawOptions() {
  drawBackground(ctx, 'bg_arcade', T, { zoom: 1.05, dim: .72 });
  crHeader(t('options.title').toUpperCase());
  txt(ctx, t('options.title'), 64, 94, { size: 30, color: '#f6fbff', glow: PAL.cyan, blur: 18, align: 'left', letter: ls(3) });
  txt(ctx, t('options.hint'), 64, 116, { size: 8.6, color: 'rgba(160,205,240,0.62)', align: 'left', letter: ls(1.6) });

  panel(ctx, 48, 132, 620, 500, { r: 12 });
  // language
  txt(ctx, t('options.language'), 68, 162, { size: 10, color: PAL.gold, align: 'left', letter: ls(2.8) });
  LANGS.forEach((lg, i) => {
    const bx = 68 + i * 146, by = 174, bw = 138, bh = 36;
    const sel = LANG === lg;
    ctx.save(); rrPath(ctx, bx, by, bw, bh, 6);
    ctx.fillStyle = sel ? 'rgba(37,232,255,0.18)' : 'rgba(10,20,34,0.85)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.cyan : 'rgba(95,155,205,0.32)'; ctx.lineWidth = sel ? 1.8 : 1;
    if (sel) { ctx.shadowColor = PAL.cyan; ctx.shadowBlur = 14; }
    ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
    txt(ctx, LANG_LABEL[lg], bx + bw / 2, by + 18, { size: 12, color: sel ? '#eafcff' : 'rgba(205,230,250,0.8)', align: 'center', letter: 0.5 });
    hot('lang' + lg, bx, by, bw, bh, () => {
      applyLang(lg); UIFONT = FONT_STACK[LANG]; sfx('click', 0.7); saveOpts();
    });
  });
  txt(ctx, t('options.lang.hint'), 68, 224, { size: 8, color: 'rgba(150,195,230,0.55)', align: 'left', letter: ls(1) });
  hairline(ctx, 68, 238, 580);

  sliderRow('crt', 68, 268, 400, OPT.crt, t('options.crt'), PAL.cyan);
  // shake toggle
  const sw = 56, sh = 26, sx2 = 468, sy2 = 296;
  txt(ctx, t('options.shake'), 68, 310, { size: 9.5, color: 'rgba(205,232,255,0.92)', align: 'left', letter: ls(1.8) });
  ctx.save(); rrPath(ctx, sx2, sy2, sw, sh, 13);
  ctx.fillStyle = OPT.shake ? 'rgba(20,70,58,0.9)' : 'rgba(12,20,32,0.95)'; ctx.fill();
  ctx.strokeStyle = OPT.shake ? 'rgba(70,235,170,0.75)' : 'rgba(90,140,190,0.35)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  ctx.save(); ctx.fillStyle = OPT.shake ? '#c9ffe4' : 'rgba(160,195,225,0.7)';
  ctx.shadowColor = OPT.shake ? PAL.em : 'transparent'; ctx.shadowBlur = OPT.shake ? 10 : 0;
  ctx.beginPath(); ctx.arc(sx2 + (OPT.shake ? 42 : 14), sy2 + 13, 9, 0, TAU); ctx.fill(); ctx.restore();
  hot('shake', sx2, sy2, sw, sh, () => { OPT.shake = !OPT.shake; saveOpts(); sfx('click', 0.6); });

  sliderRow('bgm', 68, 344, 400, OPT.bgm, t('options.bgm'), PAL.gold);
  sliderRow('sfx', 68, 400, 400, OPT.sfx, t('options.sfx'), PAL.mag);

  btn('erase', 68, 468, 260, 40, t('options.erase'), { size: 10, letter: ls(1.4), onClick: () => { clearRun(); SHOPMSG = { text: t('options.erased'), t: 0 }; sfx('deny', 0.6); } });
  if (SHOPMSG) txt(ctx, SHOPMSG.text, 348, 490, { size: 9, color: PAL.goldHi, align: 'left', letter: ls(1) });

  btn('optBack', 68, 548, 240, 48, t('options.back'), { primary: true, size: 12, letter: ls(3), onClick: () => { SCR = OPT_BACK === 'battle' ? 'battle' : OPT_BACK === 'runmap' ? 'map' : 'title'; if (SCR === 'battle' && S) S.paused = true; } });

  // preview
  panel(ctx, 692, 132, 544, 500, { r: 12, stroke: 'rgba(255,205,120,0.28)' });
  txt(ctx, t('options.preview'), 712, 160, { size: 9, color: 'rgba(255,225,170,0.8)', align: 'left', letter: ls(2.4) });
  // mini CRT
  const px = 716, py = 180, pw = 496, ph = 330;
  ctx.save(); rrPath(ctx, px, py, pw, ph, 10); ctx.clip();
  ctx.fillStyle = '#060b16'; ctx.fillRect(px, py, pw, ph);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, px + pw / 2, py + 120, 220, 'rgba(40,170,255,0.14)', .9);
  ctx.restore();
  neonText(ctx, 'CHEAT REEL', px + pw / 2, py + 70, { font: 'Cinzel', weight: 900, size: 30, color: '#ffe8b4', glow: 'rgba(255,180,70,0.9)', blur: 22, letter: 2 });
  neonText(ctx, t('brand.sub'), px + pw / 2, py + 98, { size: 10, color: PAL.cyanHi, glow: PAL.cyan, blur: 10, letter: ls(4) });
  txt(ctx, t('options.fonthint'), px + pw / 2, py + 130, { size: 17, color: '#dff2ff', align: 'center', letter: 1 });
  // mini reels
  for (let c = 0; c < 3; c++) {
    for (let r = 0; r < 1; r++) {
      const bx = px + 156 + c * 62, by = py + 160, bs = 54;
      rrPath(ctx, bx, by, bs, bs, 6); ctx.fillStyle = 'rgba(255,205,120,0.07)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,214,130,0.35)'; ctx.stroke();
      drawSymbol(ctx, ['sword', 'seven', 'star'][c], bx + bs / 2, by + bs / 2, bs * .66, { glowBlur: 8 });
    }
  }
  txt(ctx, t('hud.rig') + '  ·  ' + t('hud.next') + '  ·  ' + t('hud.nudge'), px + pw / 2, py + 246, { size: 9, color: 'rgba(180,225,255,0.7)', align: 'center', letter: ls(1.4) });
  txt(ctx, t('common.buy') + '  /  ' + t('common.sold') + '  /  ' + t('armory.deploy'), px + pw / 2, py + 268, { size: 9, color: 'rgba(180,225,255,0.55)', align: 'center', letter: ls(1.4) });
  // scanlines preview
  if (scanPat) {
    ctx.globalAlpha = clamp(OPT.crt, 0, 1) * .5;
    ctx.fillStyle = ctx.createPattern(scanPat, 'repeat'); ctx.fillRect(px, py, pw, ph);
    ctx.globalAlpha = 1;
  }
  const vgp = ctx.createRadialGradient(px + pw / 2, py + ph / 2, ph * .3, px + pw / 2, py + ph / 2, pw * .6);
  vgp.addColorStop(0, 'rgba(0,0,0,0)'); vgp.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vgp; ctx.fillRect(px, py, pw, ph);
  ctx.restore();
  txt(ctx, 'OFL: Cinzel · Rajdhani · Noto Sans', 716, 606, { size: 7.4, color: 'rgba(140,180,215,0.45)', align: 'left', letter: .4 });
  footer(ctx, { hints: [['ESC', t('common.back')]], right: t('brand.ver') });
}

/* ------------------------------------------------------------------ end */
function drawEnd() {
  const win = S && S.result === 'victory';
  drawBackground(ctx, win ? 'bg_throne' : 'bg_arcade', T, { zoom: 1.05, dim: .78 });
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (win) glowDisc(ctx, 640, 300, 380, 'rgba(255,200,90,0.22)', .9);
  ctx.restore();
  neonText(ctx, win ? t('end.victory') : t('end.defeat'), 640, 250, {
    font: 'Cinzel', weight: 900, size: 44, color: win ? '#fff3d4' : '#ffc2cc',
    glow: win ? PAL.gold : PAL.crim, blur: 30, letter: ls(3)
  });
  txt(ctx, win ? t('end.victory.sub') : t('end.defeat.sub', { n: S ? S.node : 1 }), 640, 296, {
    size: 11, color: win ? PAL.goldHi : 'rgba(255,180,190,0.85)', align: 'center', letter: ls(2)
  });
  if (S) {
    txt(ctx, t('end.stats', { spins: S.statsLine.spins, matches: S.statsLine.matches, nudges: S.statsLine.nudges }), 640, 334, {
      size: 9, color: 'rgba(200,225,245,0.65)', align: 'center', letter: 1.2
    });
  }
  btn('endNew', 440, 386, 400, 50, t('end.retry'), { primary: true, size: 13, letter: ls(3.5), onClick: () => gotoArmory('run') });
  btn('endTitle', 440, 448, 400, 44, t('end.title'), { size: 11, onClick: gotoTitle });
  footer(ctx, { right: t('brand.ver') });
}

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

  if (S.bossIntro > 0) { S.bossIntro = Math.max(0, S.bossIntro - rawDt); return; }
  if (b.over) {
    b.clearT += rawDt;
    if (b.defeat) {
      b.defeatT += rawDt;
      if (b.defeatT > 1.8) endRun(false);
      return;
    }
    b.enemies.forEach(e => { if (!e.alive) e.deadT += rawDt; });
    if (S.node === 10) {
      if (b.clearT > 2.4) endRun(true);
      return;
    }
    if (b.clearT > 2.2) { gotoMap(); }
    return;
  }
  if (S.hitstop > 0) { S.hitstop = Math.max(0, S.hitstop - rawDt); return; }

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
    e.flash = Math.max(0, e.flash - dt * 4.5);
    e.hit = Math.max(0, e.hit - dt);
    e.lunge = Math.max(0, e.lunge - dt);
    e.timer -= dt;
    if (e.timer <= 0) {
      e.timer = e.interval * (0.9 + Math.random() * 0.2);
      enemyAttack(e);
    }
  });
  if (S.node === 10) bossPhaseCheck();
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
  if (UI) UI.t += dt;
}

/* ------------------------------------------------------------------ render */
function render(dt) {
  HOTS = [];
  HOVER = null;
  const h = hitTest(MOUSE);
  HOVER = h ? h.id : null;
  canvas.style.cursor = h ? 'pointer' : 'default';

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
  get s() { return S; },
  get opts() { return OPT; },
  get lang() { return LANG; },
  get audio() { return { live: AU.live, t: AU.bgm ? AU.bgm.currentTime : 0, paused: AU.bgm ? AU.bgm.paused : true, vol: AU.bgm ? AU.bgm.volume : 0, ready: AU.pools.match ? AU.pools.match[0].readyState : -1 }; },
  newRun: () => { gotoArmory('run'); },
  begin: () => beginFromArmory(),
  travel: (id) => travel(id),
  spin: () => startSpin(),
  nudge: (c, d) => nudgeColumn(c, d || 1),
  reroll: () => rerollPreview(),
  buy: (i) => buyItem(i),
  rerollShop,
  pick: (k) => pickPact(k),
  setLang: (l) => { applyLang(l); },
  gotoOptions: (b) => gotoOptions(b || 'title'),
  gotoMap,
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
  setNudges: (n) => { if (S) S.nudges = n; },
  setGrid: (g) => { if (S) S.reels = g.map(c => c.slice()); },
  evalG: (n) => { if (S && S.battle) evaluateGrid(n ? { c: 0, dir: 1 } : false); },
  fxKinds: () => S ? S.fx.map(f => f.k) : [],
  hots: () => HOTS.map(h => ({ id: h.id, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) })),
  floats: () => S ? S.floats.map(f => f.text) : [],
  hand: () => S && S.battle && S.battle.hand ? S.battle.hand.id : null,
  bossFx: () => S && S.battle ? S.battle.bossFx : null,
  hitBoss: (p) => { if (S && S.battle) { const e = S.battle.enemies[0]; if (e) { e.hp = e.maxhp * p; bossPhaseCheck(); } } },
  state: () => ({
    scr: SCR, lang: LANG, mode: MODE, w: W, h: H, pxs: +PXS.toFixed(3),
    node: S && S.node, gold: S && S.gold, hp: S && S.hp, maxhp: S && S.maxhp,
    relics: S && S.relics.slice(), syn: S && S.syn, nudges: S && S.nudges, rig: S && S.rig,
    combo: S && S.combo, paused: S && S.paused,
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
