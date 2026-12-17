/* NUDGE · v3 · neon CRT commercial screenshot kit
   base canvas 1280x720, rendered at 2x (2560x1440) */

let W = 1280, H = 720;
let UIFONT = 'Rajdhani, sans-serif';

const PAL = {
  cyan: '#25e8ff', cyanHi: '#c9fbff', cyanDim: '#0a6b86',
  mag: '#ff2ea6', magHi: '#ffb3e0', magDim: '#7d1354',
  gold: '#ffbd4a', goldHi: '#fff0c0', goldDim: '#7d5518',
  violet: '#a274ff', violetHi: '#ded0ff',
  crim: '#ff3d5e', crimHi: '#ffc2cc',
  em: '#3dffa8', emHi: '#c8ffe6',
  ink: '#04060d', ink2: '#070b16',
  steel: '#8fa8c4', steelDim: '#3b4f66',
  cream: '#f4ead5', wine: '#c22545', wineHi: '#ff8095',
  bone: '#efe3c8',
  orange: '#ff9e2c', lime: '#c6ff4d', platinum: '#f6f0ff',
  slate: '#22304a', ink3: '#0b1220'
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const h1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const h2 = (a, b) => h1(a * 57.31 + b * 11.71);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeOutQuint = t => 1 - Math.pow(1 - t, 5);
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ------------------------------------------------------------------ canvas */
function makeCanvas(w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const x = c.getContext('2d'); x.scale(dpr, dpr);
  return { c, x };
}
function rrPath(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function glowDisc(ctx, x, y, r, color, alpha = .5) {
  if (r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha *= alpha; ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
function vGrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  stops.forEach(s => g.addColorStop(s[0], s[1]));
  return g;
}
function hGrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  stops.forEach(s => g.addColorStop(s[0], s[1]));
  return g;
}
function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/* ------------------------------------------------------------------ text */
function neonText(ctx, str, x, y, o = {}) {
  const size = o.size || 24;
  const font = o.font || UIFONT;
  const weight = o.weight || 700;
  const color = o.color || '#fff';
  const align = o.align || 'center';
  const base = o.base || 'middle';
  const alpha = o.alpha === undefined ? 1 : o.alpha;
  if (alpha <= 0) return;
  const blur = o.blur === undefined ? size * .42 : o.blur;
  const glow = o.glow || color;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = base;
  if (o.letter !== undefined) ctx.letterSpacing = o.letter + 'px';
  if (o.stroke) { ctx.lineWidth = o.strokeW || 2; ctx.strokeStyle = o.stroke; ctx.strokeText(str, x, y); }
  if (glow && blur > 0) {
    ctx.shadowColor = glow; ctx.shadowBlur = blur;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}
function txt(ctx, str, x, y, o = {}) {
  neonText(ctx, str, x, y, Object.assign({ glow: null, blur: 0 }, o));
}
/* shrink to fit a width; returns the font size used */
function fitText(ctx, str, x, y, maxW, o = {}) {
  let size = o.size || 20;
  ctx.save();
  ctx.font = `${o.weight || 700} ${size}px ${o.font || UIFONT}`;
  if (o.letter) ctx.letterSpacing = o.letter + 'px';
  const w = ctx.measureText(str).width;
  ctx.restore();
  if (w > maxW) size = Math.max(8, Math.floor(size * maxW / w));
  neonText(ctx, str, x, y, Object.assign({}, o, { size }));
  return size;
}
function pixelText(ctx, str, x, y, size, color, o = {}) {
  neonText(ctx, str, x, y, Object.assign({ font: 'PxFont', weight: 400, size, color, blur: size * .8, letter: 0, glow: color }, o));
}

/* ------------------------------------------------------------------ sprites */
const SPR = {};
const TINT_CACHE = {};

function prepSprite(img) {
  const maxH = 1500;
  let w = img.naturalWidth, h = img.naturalHeight;
  if (h > maxH) { w = w * maxH / h; h = maxH; }
  const { c, x } = makeCanvas(w, h, 1);
  x.drawImage(img, 0, 0, w, h);
  // alpha-derived mask for tinted glows / silhouettes
  const id = x.getImageData(0, 0, w, h);
  const { c: mc, x: mx } = makeCanvas(w, h, 1);
  const out = mx.createImageData(w, h);
  // neon line-art is painted on black, so a luminance mask recovers the glyph
  const { c: lc, x: lx } = makeCanvas(w, h, 1);
  const lut = lx.createImageData(w, h);
  for (let i = 0; i < id.data.length; i += 4) {
    const a = id.data[i + 3];
    out.data[i] = out.data[i + 1] = out.data[i + 2] = 255;
    out.data[i + 3] = a;
    const L = Math.max(id.data[i], id.data[i + 1], id.data[i + 2]) / 255;
    lut.data[i] = lut.data[i + 1] = lut.data[i + 2] = 255;
    lut.data[i + 3] = Math.round(a * L);
  }
  mx.putImageData(out, 0, 0);
  lx.putImageData(lut, 0, 0);
  return { img: c, w, h, aspect: w / h, mask: mc, lum: lc };
}
function tintSprite(spr, color) {
  const { c, x } = makeCanvas(spr.w, spr.h, 1);
  x.drawImage(spr.mask, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, spr.w, spr.h);
  return c;
}
/* metal / enamel finish: mask filled with a top-lit gradient */
function metalSprite(spr, hi, lo, mid) {
  const { c, x } = makeCanvas(spr.w, spr.h, 1);
  x.drawImage(spr.lum || spr.mask, 0, 0);
  x.globalCompositeOperation = 'source-in';
  const g = x.createLinearGradient(0, 0, 0, spr.h);
  g.addColorStop(0, hi); g.addColorStop(mid === undefined ? 0.42 : mid, lo);
  g.addColorStop(1, hi);
  x.fillStyle = g; x.fillRect(0, 0, spr.w, spr.h);
  return c;
}
function tintLum(spr, color) {
  const { c, x } = makeCanvas(spr.w, spr.h, 1);
  x.drawImage(spr.lum || spr.mask, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, spr.w, spr.h);
  return c;
}
function spriteTint(key, color, useLum) {
  const s = SPR[key]; if (!s) return null;
  const ck = (useLum ? 'L|' : 'T|') + key + '|' + color;
  if (!TINT_CACHE[ck]) TINT_CACHE[ck] = useLum ? tintLum(s, color) : tintSprite(s, color);
  return TINT_CACHE[ck];
}
function spriteMetal(key, hi, lo) {
  const s = SPR[key]; if (!s) return null;
  const ck = 'M|' + key + '|' + hi + '|' + lo;
  if (!TINT_CACHE[ck]) TINT_CACHE[ck] = metalSprite(s, hi, lo);
  return TINT_CACHE[ck];
}
async function loadSprites(list) {
  await Promise.all(list.map(([key, path]) => new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => { SPR[key] = prepSprite(im); res(); };
    im.onerror = () => rej(new Error('sprite ' + path));
    im.src = path;
  })));
}

/* x,y = bottom centre */
function drawSprite(ctx, key, x, y, h, o = {}) {
  const s = SPR[key];
  if (!s) return;
  const w = h * s.aspect;
  const alpha = o.alpha === undefined ? 1 : o.alpha;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  if (o.flip) ctx.scale(-1, 1);
  const sx = o.sx === undefined ? 1 : o.sx, sy = o.sy === undefined ? 1 : o.sy;
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  ctx.globalCompositeOperation = o.blend || 'source-over';
  if (o.glow) {
    const tint = o.glowColor || '#ffffff';
    const ck = key + '|' + tint;
    if (!TINT_CACHE[ck]) TINT_CACHE[ck] = tintSprite(s, tint);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= o.glow;
    ctx.filter = `blur(${o.glowBlur || 10}px)`;
    ctx.drawImage(TINT_CACHE[ck], -w / 2, -h, w, h);
    ctx.filter = 'none';
    ctx.restore();
  }
  ctx.drawImage(s.img, -w / 2, -h, w, h);
  if (o.flash) {
    const ck2 = key + '|flash';
    if (!TINT_CACHE[ck2]) TINT_CACHE[ck2] = tintSprite(s, '#ffffff');
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * o.flash;
    ctx.drawImage(TINT_CACHE[ck2], -w / 2, -h, w, h);
  }
  ctx.restore();
}
/* fit a sprite inside a box, bottom centre */
function drawSpriteFit(ctx, key, cx, bottom, h, o = {}) {
  const s = SPR[key]; if (!s) return;
  drawSprite(ctx, key, cx, bottom, h, o);
}
function drawSpriteBox(ctx, key, x, y, w, h, o = {}) {
  const s = SPR[key]; if (!s) return;
  const k = Math.min(w / s.w, h / s.h);
  const dw = s.w * k, dh = s.h * k;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  if (o.rot) ctx.rotate(o.rot);
  ctx.drawImage(s.img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}
function drawSpriteCrop(ctx, key, sx, sy, sw, sh, dx, dy, dw, dh, alpha = 1) {
  const s = SPR[key];
  if (!s) return;
  const ix = sx * s.w, iy = sy * s.h, iw = sw * s.w, ih = sh * s.h;
  const k = Math.max(dw / iw, dh / ih);
  const w = iw * k, h = ih * k;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
  ctx.drawImage(s.img, ix, iy, iw, ih, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
  ctx.restore();
}
function iconIn(ctx, key, cx, cy, size, alpha = 1) {
  const s = SPR[key];
  /* v2.2.2 — relics that ship without painted art get a procedural sigil
     instead of a hole in the card (same silhouette, rarity colour, rune). */
  if (!s) { relicSigil(ctx, key, cx, cy, size, alpha); return; }
  const k = Math.min(size / s.w, size / s.h);
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.drawImage(s.img, cx - s.w * k / 2, cy - s.h * k / 2, s.w * k, s.h * k);
  ctx.restore();
}

const RUNE_FALLBACK = { item_chain_lock: '∞', item_twin_reel: 'Ⅱ', item_gilded_seven: '7', item_last_stand: '✚', item_oracle_lens: '◎', item_blood_pact: '☾', item_star_forge: '★' };
function relicSigil(ctx, key, cx, cy, size, alpha = 1) {
  const it = (typeof ITEMS !== 'undefined') ? ITEMS.find(i => i.id === key) : null;
  if (!it) return;
  const col = it.col, r = size * 0.44;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy);
  /* hex plate */
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 3;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, rgba(col, .28)); g.addColorStop(1, 'rgba(4,8,16,0.92)');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = rgba(col, .9); ctx.lineWidth = Math.max(1, size * 0.035);
  ctx.shadowColor = col; ctx.shadowBlur = size * 0.22; ctx.stroke();
  ctx.shadowBlur = 0;
  /* inner diamond */
  ctx.beginPath();
  ctx.moveTo(0, -r * .52); ctx.lineTo(r * .46, 0); ctx.lineTo(0, r * .52); ctx.lineTo(-r * .46, 0);
  ctx.closePath(); ctx.strokeStyle = rgba(col, .45); ctx.lineWidth = Math.max(1, size * 0.02); ctx.stroke();
  /* v2.2.3 — a drawn glyph instead of a rune character */
  relicGlyph(ctx, key, r, col, size);
  ctx.restore();
}
/* Every synergy relic draws its own mark with paths.  v2.2.2 printed a rune
   character (∞ Ⅱ ✚ ◎ ☾ ★) and the bundled Rajdhani/Noto subsets have no ✚ ◎ ☾ ★,
   so three of the seven showed up as an empty box next to eight painted relics.
   Paths keep all fifteen looking like one set and stay sharp at 22 px (shop
   row), 38 px (phone card) and 76 px (codex). */
function relicGlyph(c, key, r, col, size) {
  const LW = Math.max(1.4, r * 0.16);
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = '#f8fcff'; c.fillStyle = '#f8fcff';
  c.lineWidth = LW;
  c.shadowColor = col; c.shadowBlur = size * 0.16;
  const K = r;   // local radius; 1 unit = K px
  if (key === 'item_chain_lock') {
    /* two links hooked together */
    c.rotate(-0.62);
    [-0.24, 0.24].forEach(dx => {
      c.beginPath();
      c.ellipse(dx * K, 0, K * 0.30, K * 0.50, 0, 0, TAU);
      c.stroke();
    });
  } else if (key === 'item_twin_reel') {
    /* two reels side by side, each with a hit line */
    [-0.30, 0.30].forEach(dx => {
      rrPath(c, dx * K - K * 0.20, -K * 0.46, K * 0.40, K * 0.92, K * 0.09);
      c.stroke();
      c.beginPath(); c.arc(dx * K, 0, K * 0.075, 0, TAU); c.fill();
    });
  } else if (key === 'item_gilded_seven') {
    /* a solid 7 */
    const w = K * 0.80, h = K * 0.90, t = h * 0.30;
    c.beginPath();
    c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, -h / 2); c.lineTo(w / 2, -h / 2 + t * 0.78);
    c.lineTo(w * 0.10, h / 2); c.lineTo(-w * 0.20, h / 2); c.lineTo(w * 0.20, -h / 2 + t * 0.62);
    c.lineTo(-w / 2, -h / 2 + t * 0.62); c.closePath();
    c.fill();
  } else if (key === 'item_last_stand') {
    /* a shield with a cross — hold the line at low HP */
    c.beginPath();
    c.moveTo(0, -K * 0.52); c.lineTo(K * 0.44, -K * 0.34); c.lineTo(K * 0.38, K * 0.16);
    c.quadraticCurveTo(K * 0.30, K * 0.42, 0, K * 0.54);
    c.quadraticCurveTo(-K * 0.30, K * 0.42, -K * 0.38, K * 0.16);
    c.lineTo(-K * 0.44, -K * 0.34); c.closePath();
    c.stroke();
    c.lineWidth = LW * 1.1;
    c.beginPath(); c.moveTo(0, -K * 0.20); c.lineTo(0, K * 0.22);
    c.moveTo(-K * 0.17, K * 0.01); c.lineTo(K * 0.17, K * 0.01); c.stroke();
  } else if (key === 'item_oracle_lens') {
    /* a lens: ring, glint, handle */
    c.beginPath(); c.arc(-K * 0.06, -K * 0.06, K * 0.36, 0, TAU); c.stroke();
    c.beginPath(); c.arc(-K * 0.16, -K * 0.16, K * 0.08, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(K * 0.20, K * 0.20); c.lineTo(K * 0.46, K * 0.46); c.stroke();
  } else if (key === 'item_blood_pact') {
    /* a drop — the pact is paid in HP */
    c.beginPath();
    c.moveTo(0, -K * 0.54);
    c.bezierCurveTo(K * 0.34, -K * 0.10, K * 0.40, K * 0.12, K * 0.34, K * 0.28);
    c.bezierCurveTo(K * 0.26, K * 0.52, -K * 0.26, K * 0.52, -K * 0.34, K * 0.28);
    c.bezierCurveTo(-K * 0.40, K * 0.12, -K * 0.34, -K * 0.10, 0, -K * 0.54);
    c.closePath(); c.fill();
  } else if (key === 'item_star_forge') {
    /* a five-point star */
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 ? K * 0.22 : K * 0.50;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.fill();
  } else {
    c.beginPath(); c.arc(0, 0, K * 0.30, 0, TAU); c.fill();
  }
  c.restore();
}

/* ------------------------------------------------------------------ frames */
function panel(ctx, x, y, w, h, o = {}) {
  const r = o.r === undefined ? 10 : o.r;
  ctx.save();
  if (o.shadow !== false) {
    ctx.shadowColor = o.shadowColor || 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = o.shadowBlur === undefined ? 18 : o.shadowBlur;
    ctx.shadowOffsetY = 3;
  }
  rrPath(ctx, x, y, w, h, r);
  ctx.fillStyle = o.fill || vGrad(ctx, 0, y, 0, h, [[0, o.top || 'rgba(13,23,41,0.92)'], [1, o.bot || 'rgba(4,9,18,0.95)']]);
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  if (o.stroke !== null) {
    ctx.strokeStyle = o.stroke || 'rgba(90,150,200,0.30)';
    ctx.lineWidth = o.lw || 1;
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur || 14; }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  if (o.inner !== false) {
    rrPath(ctx, x + 3.5, y + 3.5, w - 7, h - 7, Math.max(2, r - 3));
    ctx.strokeStyle = o.inner || 'rgba(255,255,255,0.055)';
    ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
}
function brackets(ctx, x, y, w, h, len = 14, color = 'rgba(255,225,170,0.8)', lw = 1.6, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color; ctx.lineWidth = lw;
  [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([bx, by, dx, dy]) => {
    ctx.beginPath(); ctx.moveTo(bx + dx * len, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + dy * len); ctx.stroke();
  });
  ctx.restore();
}
function hairline(ctx, x, y, w, color = 'rgba(120,180,235,0.18)') {
  ctx.save();
  const g = hGrad(ctx, x, 0, w, 0, [[0, 'rgba(0,0,0,0)'], [.5, color], [1, 'rgba(0,0,0,0)']]);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, 1);
  ctx.restore();
}

/* ------------------------------------------------------------------ chrome */
function header(ctx, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, 62);
  g.addColorStop(0, 'rgba(3,6,13,0.96)');
  g.addColorStop(.75, 'rgba(3,6,13,0.60)');
  g.addColorStop(1, 'rgba(3,6,13,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 62);
  const hg = hGrad(ctx, 0, 0, W, 0, [[0, 'rgba(255,205,120,0)'], [.12, 'rgba(255,205,120,0.30)'], [.6, 'rgba(255,205,120,0.10)'], [1, 'rgba(255,205,120,0)']]);
  ctx.fillStyle = hg; ctx.fillRect(0, 50, W, 1);

  neonText(ctx, 'NUDGE', 24, 26, { font: 'Cinzel', weight: 900, size: 19, color: '#ffe8b4', glow: 'rgba(255,180,70,0.85)', blur: 13, align: 'left', letter: 1.5 });
  ctx.save();
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = PAL.cyan;
  ctx.beginPath(); ctx.moveTo(116, 17); ctx.lineTo(122, 26); ctx.lineTo(116, 35); ctx.lineTo(110, 26); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (o.crumb) {
    txt(ctx, o.crumb, 132, 27, { size: 10, color: 'rgba(160,205,240,0.85)', align: 'left', letter: 2.6 });
  }
  if (o.sub) txt(ctx, o.sub, 132, 40, { size: 8.5, color: 'rgba(120,165,210,0.55)', align: 'left', letter: 2 });

  // right cluster
  let x = W - 26;
  txt(ctx, '=', x, 26, { size: 19, color: 'rgba(150,205,245,0.6)', align: 'right' });
  x -= 34;
  if (o.gems !== undefined) {
    txt(ctx, String(o.gems), x, 27, { size: 15, color: '#d6c6ff', align: 'right', weight: 700 });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = PAL.violet;
    ctx.beginPath(); ctx.moveTo(x - 22, 20); ctx.lineTo(x - 15, 27); ctx.lineTo(x - 22, 34); ctx.lineTo(x - 29, 27); ctx.closePath(); ctx.fill();
    ctx.restore();
    x -= 48;
  }
  if (o.gold !== undefined) {
    coinFace(ctx, x - 10, 27, 8.5, 1);
    neonText(ctx, String(o.gold), x + 4, 28, { size: 18, color: '#ffe6a8', glow: 'rgba(255,180,60,0.8)', blur: 9, align: 'right' });
    x -= 88;
  }
  if (o.right) txt(ctx, o.right, x, 27, { size: 9, color: 'rgba(150,200,240,0.6)', align: 'right', letter: 2 });
}
function measure(ctx, str, size, font = UIFONT, weight = 700, letter = 0) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.letterSpacing = letter + 'px';
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}
function footer(ctx, o = {}) {
  const g = ctx.createLinearGradient(0, H - 44, 0, H);
  g.addColorStop(0, 'rgba(2,4,10,0)'); g.addColorStop(1, 'rgba(2,4,10,0.92)');
  ctx.fillStyle = g; ctx.fillRect(0, H - 44, W, 44);
  if (o.hints) {
    let x = 24;
    o.hints.forEach(([k, label]) => {
      const kw = Math.max(24, measure(ctx, k, 8.5, 'Rajdhani', 700, .8) + 14);
      keycap(ctx, x, H - 25, kw, k);
      txt(ctx, label, x + kw + 8, H - 17, { size: 9.5, color: 'rgba(155,200,240,0.72)', align: 'left', letter: 1.6 });
      x += kw + 8 + measure(ctx, label, 9.5, 'Rajdhani', 700, 1.6) + 20;
    });
  }
  if (o.right) txt(ctx, o.right, W - 24, H - 17, { size: 8.5, color: 'rgba(120,165,210,0.5)', align: 'right', letter: 2 });
}
function keycap(ctx, x, y, w, label, o = {}) {
  const h = o.h || 17;
  ctx.save();
  rrPath(ctx, x, y, w, h, 4);
  ctx.fillStyle = 'rgba(10,18,32,0.9)'; ctx.fill();
  ctx.strokeStyle = o.stroke || 'rgba(120,180,235,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
  txt(ctx, label, x + w / 2, y + h / 2 + .5, { size: 8.5, color: o.color || 'rgba(200,230,255,0.9)', align: 'center', letter: .8 });
}
function button(ctx, x, y, w, h, label, o = {}) {
  const hot = o.hot;
  ctx.save();
  rrPath(ctx, x, y, w, h, o.r === undefined ? 6 : o.r);
  if (hot) {
    ctx.fillStyle = vGrad(ctx, 0, y, 0, h, [[0, 'rgba(255,206,120,0.96)'], [.55, 'rgba(240,170,60,0.96)'], [1, 'rgba(196,128,34,0.96)']]);
  } else {
    ctx.fillStyle = vGrad(ctx, 0, y, 0, h, [[0, 'rgba(16,28,48,0.92)'], [1, 'rgba(6,12,22,0.95)']]);
  }
  ctx.fill();
  ctx.strokeStyle = hot ? 'rgba(255,240,200,0.9)' : (o.stroke || 'rgba(95,155,205,0.32)');
  ctx.lineWidth = hot ? 1.4 : 1;
  if (hot) { ctx.shadowColor = 'rgba(255,170,50,0.9)'; ctx.shadowBlur = 16; }
  ctx.stroke(); ctx.shadowBlur = 0;
  ctx.restore();
  if (o.icon) {
    iconIn(ctx, o.icon, x + 16, y + h / 2, h * .55, 1);
  }
  txt(ctx, label, o.icon ? x + 30 : x + w / 2, y + h / 2 + .5, {
    size: o.size || 11.5, color: hot ? '#211302' : (o.color || '#e6f3ff'),
    align: o.icon ? 'left' : 'center', letter: o.letter === undefined ? 2.2 : o.letter, weight: 700
  });
  if (o.key) {
    keycap(ctx, x + w - 26, y + h / 2 - 8, 18, o.key, { h: 16 });
  }
}
function pill(ctx, x, y, w, h, label, color, o = {}) {
  ctx.save();
  rrPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = o.fill || 'rgba(8,16,28,0.85)'; ctx.fill();
  ctx.strokeStyle = rgba(color, o.sa || .7); ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
  txt(ctx, label, x + w / 2, y + h / 2 + .5, { size: o.size || 9, color: o.color || color, align: 'center', letter: o.letter === undefined ? 1.6 : o.letter });
}
function bar(ctx, x, y, w, h, val, color, o = {}) {
  ctx.save();
  rrPath(ctx, x, y, w, h, o.r === undefined ? h / 2 : o.r);
  ctx.fillStyle = o.track || 'rgba(8,16,28,0.92)'; ctx.fill();
  ctx.strokeStyle = o.stroke || 'rgba(90,150,200,0.26)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.save();
  rrPath(ctx, x, y, w, h, o.r === undefined ? h / 2 : o.r); ctx.clip();
  ctx.fillStyle = hGrad(ctx, x, 0, w, 0, [[0, color], [.65, color], [1, '#ffffff']]);
  ctx.globalAlpha = .95;
  ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.fillRect(x, y, w * clamp(val, 0, 1), h);
  ctx.restore();
  ctx.restore();
}
function coin(ctx, x, y, r, rot, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.scale(Math.max(.18, Math.abs(Math.cos(rot * 2.1))), 1);
  ctx.fillStyle = hGrad(ctx, -r, 0, r * 2, 0, [[0, '#6b4a12'], [.35, PAL.gold], [.55, PAL.goldHi], [1, '#a5761f']]);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = r * .18; ctx.stroke();
  ctx.restore();
}

function coinFace(ctx, x, y, r, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.fillStyle = hGrad(ctx, x - r, 0, r * 2, 0, [[0, '#8a5f16'], [.35, PAL.gold], [.55, PAL.goldHi], [1, '#a5761f']]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = Math.max(1, r * .16);
  ctx.beginPath(); ctx.arc(x, y, r * .98, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,70,10,0.55)'; ctx.lineWidth = Math.max(.8, r * .12);
  ctx.beginPath(); ctx.arc(x, y, r * .58, 0, TAU); ctx.stroke();
  ctx.restore();
}
/* ------------------------------------------------------------------ symbols */
/* v2.0 — 8 symbols, 8 distinct signal colours (1:1, no duplicates) */
const SYM = {
  sword: { key: 'sym_sword', color: '#29e7ff', label: 'BLADE', role: 'symrole.sword', power: 1.25 },
  shield: { key: 'sym_shield', color: '#b07cff', label: 'AEGIS', role: 'symrole.shield', power: 0.80 },
  star: { key: 'sym_star', color: '#ffd25a', label: 'SIGIL', role: 'symrole.star', power: 0.95 },
  goblet: { key: 'sym_goblet', color: '#ff3d5e', label: 'GRAIL', role: 'symrole.goblet', power: 1.15 },
  bolt: { key: 'sym_bolt', color: '#ff9e2c', label: 'STORM', role: 'symrole.bolt', power: 1.10 },
  dice: { key: 'sym_dice', color: '#ff2ea6', label: 'DICE', role: 'symrole.dice', power: 1.00 },
  chip: { key: 'sym_chip', color: '#c6ff4d', label: 'CHIP', role: 'symrole.chip', power: 0.85 },
  seven: { key: null, color: '#f6f0ff', label: 'SEVEN', role: 'symrole.seven', power: 1.90 }
};
function drawSymbol(ctx, name, cx, cy, size, o = {}) {
  const d = SYM[name]; if (!d) return;
  const alpha = o.alpha === undefined ? 1 : o.alpha;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (o.halo !== false) glowDisc(ctx, cx, cy, size * .80, d.color, .26);
  if (d.key) {
    const s = SPR[d.key];
    if (s) {
      const hh = size, ww = hh * s.aspect;
      const tint = spriteTint(d.key, d.color, true);
      if (tint) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha *= .55;
        ctx.filter = `blur(${o.glowBlur || 8}px)`;
        ctx.drawImage(tint, cx - ww * .52, cy - hh * .52, ww * 1.04, hh * 1.04);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(tint, cx - ww / 2, cy - hh / 2, ww, hh);
        ctx.restore();
      } else {
        ctx.drawImage(s.img, cx - ww / 2, cy - hh / 2, ww, hh);
      }
    }
  } else if (name === 'seven') {
    const f = size * .46;
    ctx.font = `900 ${f}px Cinzel`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.letterSpacing = (-f * .06) + 'px';
    ctx.shadowColor = d.color; ctx.shadowBlur = size * .38;
    ctx.fillStyle = d.color;
    ctx.fillText('777', cx, cy + f * .02);
    ctx.shadowBlur = size * .12;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('777', cx, cy + f * .02);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

/* v2.0 — enamel + metal symbol tile (reels, preview, codex) */
function drawSymbolTile(ctx, name, x, y, w, h, o = {}) {
  const d = SYM[name]; if (!d) return;
  const alpha = o.alpha === undefined ? 1 : o.alpha;
  if (alpha <= 0) return;
  const hot = o.hot || 0;
  ctx.save();
  ctx.globalAlpha *= alpha;
  rrPath(ctx, x, y, w, h, Math.min(10, h * .1));
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, hot ? 'rgba(58,44,22,0.98)' : o.pay ? 'rgba(28,38,52,0.98)' : 'rgba(22,33,52,0.98)');
  g.addColorStop(.55, hot ? 'rgba(34,24,12,0.99)' : o.pay ? 'rgba(14,21,34,0.99)' : 'rgba(11,18,31,0.99)');
  g.addColorStop(1, 'rgba(4,8,15,1)');
  ctx.fillStyle = g; ctx.fill();
  // enamel rim in the symbol's own colour
  ctx.strokeStyle = hot ? 'rgba(255,226,160,0.95)' : rgba(d.color, .55);
  ctx.lineWidth = hot ? 2.2 : 1.5;
  ctx.stroke();
  // top bevel light
  rrPath(ctx, x + 2, y + 2, w - 4, h - 4, Math.min(8, h * .08));
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, x + w / 2, y + h * .52, Math.min(w, h) * .58, d.color, hot ? .22 : .12);
  ctx.restore();
  ctx.restore();

  const size = Math.min(w, h) * (o.symScale || .62);
  const cx = x + w / 2, cy = y + h * .52;
  if (d.key) {
    const s = SPR[d.key];
    const metal = s ? spriteMetal(d.key, '#ffffff', d.color) : null;
    if (metal) {
      const hh = size, ww = hh * s.aspect;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.shadowColor = d.color; ctx.shadowBlur = o.blur === undefined ? 14 : o.blur;
      ctx.drawImage(metal, cx - ww / 2, cy - hh / 2, ww, hh);
      ctx.shadowBlur = 0;
      // emboss: ring of offset copies thickens the thin neon line art into cast metal
      ctx.globalAlpha *= .4;
      const dd = Math.max(1, size * 0.022);
      for (let a = 0; a < 8; a++) {
        const ang = a / 8 * Math.PI * 2;
        ctx.drawImage(metal, cx - ww / 2 + Math.cos(ang) * dd, cy - hh / 2 + Math.sin(ang) * dd, ww, hh);
      }
      ctx.restore();
    }
  } else {
    const f = size * .62;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `900 ${f}px Cinzel`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.letterSpacing = (-f * .05) + 'px';
    const tg = ctx.createLinearGradient(0, cy - f * .5, 0, cy + f * .5);
    tg.addColorStop(0, '#ffffff'); tg.addColorStop(.45, d.color); tg.addColorStop(1, '#b9afc9');
    ctx.shadowColor = d.color; ctx.shadowBlur = 16;
    ctx.fillStyle = tg;
    ctx.fillText('777', cx, cy);
    ctx.restore();
  }
  if (o.mark) {
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.strokeStyle = PAL.goldHi; ctx.lineWidth = 3;
    ctx.shadowColor = PAL.gold; ctx.shadowBlur = 16;
    rrPath(ctx, x + 1.5, y + 1.5, w - 3, h - 3, Math.min(9, h * .09)); ctx.stroke();
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ product data */
const HEROES = [
  { key: 'indie_knight', name: 'VAULT-BOUND', role: 'VANGUARD', tag: 'SHIELD OF THE HOUSE', lv: 6, col: PAL.gold, aura: PAL.cyan, face: [.24, .70, .02, .34], hp: .82 },
  { key: 'indie_ranger', name: 'RIGGED JESTER', role: 'TRICKSTER', tag: 'CROSSBOW OF CHANCE', lv: 5, col: PAL.crim, aura: PAL.mag, face: [.22, .62, .15, .46], hp: .68 },
  { key: 'indie_arcanist', name: 'CRT ORACLE', role: 'ORACLE', tag: 'SIGNAL FROM THE REELS', lv: 7, col: PAL.cyan, aura: PAL.violet, face: [.24, .68, .04, .34], hp: .93 },
  { key: 'velvet', name: 'VELVET', role: 'CROUPIER', tag: 'THE HOUSE ALWAYS COLLECTS', lv: 4, col: PAL.wine, aura: PAL.gold, face: [.12, .52, .02, .30], hp: .74 }
];
const HERO_BY_KEY = Object.fromEntries(HEROES.map(h => [h.key, h]));

const ITEMS = [
  { id: 'item_golden_dice', name: 'GOLDEN DICE', rar: 'RARE', col: PAL.cyan, price: 140, lines: ['Roll twice on the first', 'spin of each wave.'], tag: '+1 REROLL' },
  { id: 'item_rigged_coin', name: 'RIGGED COIN', rar: 'EPIC', col: PAL.violet, price: 260, lines: ['First miss each wave', 'flips into a match.'], tag: 'SAFE MISS' },
  { id: 'item_crown777', name: '777 CROWN', rar: 'LEGENDARY', col: PAL.gold, price: 480, lines: ['Triple sevens pay', '3x and heal 12%.'], tag: 'JACKPOT' },
  { id: 'item_hourglass', name: 'BROKEN HOURGLASS', rar: 'CURSED', col: PAL.crim, price: 190, lines: ['+40% reel speed.', 'Enemies act 1 beat', 'sooner. No refunds.'], tag: 'RISK' },
  { id: 'item_cursed_chip', name: 'CURSED CHIP', rar: 'EPIC', col: PAL.mag, price: 240, lines: ['Lose 3 HP per spin.', 'Gain +2 RIG charge.'], tag: 'BLOOD RIG' },
  { id: 'item_neon_magnet', name: 'NEON MAGNET', rar: 'RARE', col: PAL.cyan, price: 150, lines: ['Coins curve to you', 'from across the floor.'], tag: 'GREED' },
  { id: 'item_lucky_clover', name: 'LUCKY CLOVER', rar: 'COMMON', col: PAL.em, price: 90, lines: ['+8% crit chance', 'for the whole squad.'], tag: 'LUCK' },
  { id: 'item_thunder_battery', name: 'THUNDER CELL', rar: 'RARE', col: PAL.violet, price: 160, lines: ['Awakening charges', 'one wave earlier.'], tag: 'CHARGE' },
  /* v2.2.2 — the synergy wave.  Each of these only turns broken when it sits
     next to something else (combo, pairs, sevens, low HP, the preview, HP for
     damage), so the shop draws a different run every time instead of the same
     four staples. */
  { id: 'item_chain_lock', name: 'CHAIN LOCK', rar: 'EPIC', col: PAL.orange, price: 210, lines: ['+5% damage for every', 'step of the combo.'], tag: 'COMBO', rune: '∞' },
  { id: 'item_twin_reel', name: 'TWIN REEL', rar: 'RARE', col: PAL.cyan, price: 180, lines: ['Pairs strike again', 'at 70% damage.'], tag: 'DOUBLE', rune: 'Ⅱ' },
  { id: 'item_gilded_seven', name: 'GILDED SEVEN', rar: 'LEGENDARY', col: PAL.gold, price: 430, lines: ['Sevens hit +40%.', '777 pays +25% gold.'], tag: 'JACKPOT', rune: '7' },
  { id: 'item_last_stand', name: 'LAST STAND', rar: 'CURSED', col: PAL.crim, price: 200, lines: ['Under 30% HP:', '+20% crit, +40% sevens.'], tag: 'LAST HP', rune: '✚' },
  { id: 'item_oracle_lens', name: 'ORACLE LENS', rar: 'RARE', col: PAL.violet, price: 170, lines: ['First preview each wave', 'is a guaranteed pair.'], tag: 'SCOUT', rune: '◎' },
  { id: 'item_blood_pact', name: 'BLOOD PACT', rar: 'EPIC', col: PAL.wine, price: 230, lines: ['−8 HP per battle,', '+25% damage that wave.'], tag: 'PACT', rune: '☾' },
  { id: 'item_star_forge', name: 'STAR FORGE', rar: 'RARE', col: PAL.lime, price: 190, lines: ['SIGIL hits 1.5×', 'and pays +50% gold.'], tag: 'FORGE', rune: '★' }
];
const RAR_COL = { COMMON: PAL.steel, RARE: PAL.cyan, EPIC: PAL.violet, CURSED: PAL.crim, LEGENDARY: PAL.gold };

/* ------------------------------------------------------------------ fx */
function noiseSpeck(ctx, x, y, r, color, alpha) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= alpha;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
function boltPath(ctx, x0, y0, x1, y1, seed, segs = 9, jag = 18) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const k = i / segs;
    const jx = (h2(seed, i) - .5) * jag * Math.sin(Math.PI * k);
    const jy = (h2(seed + 3, i) - .5) * jag * .45 * Math.sin(Math.PI * k);
    pts.push([lerp(x0, x1, k) + jx, lerp(y0, y1, k) + jy]);
  }
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
}
function rays(ctx, cx, cy, n, len, color, alpha, rot = 0) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= alpha;
  for (let i = 0; i < n; i++) {
    const ang = rot + i / n * TAU;
    const wdt = .012 + h1(i * 3.3) * .02;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, len);
    g.addColorStop(0, rgba(color, .55)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang - wdt) * len, cy + Math.sin(ang - wdt) * len);
    ctx.lineTo(cx + Math.cos(ang + wdt) * len, cy + Math.sin(ang + wdt) * len);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function dust(ctx, t, n = 40, alpha = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const sp = .12 + h1(i) * .3;
    const y = ((h1(i * 3.1) * H) - t * 9 * sp + H * 2) % H;
    const x = (h1(i * 7.7) * W + Math.sin(t * .35 + i) * 18) % W;
    ctx.globalAlpha = (.10 + .18 * h1(i * 11.3)) * alpha;
    ctx.fillStyle = i % 5 === 0 ? PAL.magHi : (i % 3 === 0 ? PAL.cyanHi : '#ffe3b0');
    ctx.beginPath(); ctx.arc(x, y, .8 + h1(i * 2) * 1.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function drawBackground(ctx, key, t, o = {}) {
  const s = SPR[key]; if (!s) return;
  const zoom = o.zoom || 1.04;
  // cover-fit: keep the art's aspect, fill the whole logical canvas
  const k = Math.max(W / s.w, H / s.h) * zoom;
  const w = s.w * k, h = s.h * k;
  ctx.drawImage(s.img, (W - w) / 2 + (o.px || 0), (H - h) / 2 + (o.py || 0), w, h);
  ctx.save();
  ctx.fillStyle = `rgba(3,5,12,${o.dim === undefined ? .42 : o.dim})`; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, 300, 80, W / 2, 340, 720);
  g.addColorStop(0, 'rgba(2,4,10,0.02)');
  g.addColorStop(.55, 'rgba(2,4,10,0.35)');
  g.addColorStop(1, 'rgba(2,4,10,0.85)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/* ------------------------------------------------------------------ slot reel console */
function reelConsole(ctx, x, y, w, h, o = {}) {
  // brass-rimmed CRT console with 3x3 reels
  ctx.save();
  // outer body
  rrPath(ctx, x - 10, y - 10, w + 20, h + 20, 14);
  ctx.fillStyle = vGrad(ctx, 0, y - 10, 0, h + 20, [[0, '#161d2e'], [.5, '#0a101d'], [1, '#05080f']]);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = hGrad(ctx, x - 10, 0, w + 20, 0, [[0, '#7a5722'], [.16, '#d8ad62'], [.5, '#f6dda0'], [.84, '#c79a4d'], [1, '#6d4d1e']]);
  ctx.stroke();
  rrPath(ctx, x - 4, y - 4, w + 8, h + 8, 10);
  ctx.strokeStyle = 'rgba(140,195,255,0.14)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();

  // glass
  ctx.save();
  rrPath(ctx, x, y, w, h, 7); ctx.clip();
  const bg = ctx.createRadialGradient(x + w / 2, y + h / 2, 30, x + w / 2, y + h / 2, w * .72);
  bg.addColorStop(0, '#0b1526'); bg.addColorStop(.6, '#070e1b'); bg.addColorStop(1, '#040810');
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);

  const colw = w / 3, cellh = h / 3;
  ctx.strokeStyle = 'rgba(60,130,190,0.09)'; ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * colw, y); ctx.lineTo(x + i * colw, y + h); ctx.stroke(); }
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x, y + i * cellh); ctx.lineTo(x + w, y + i * cellh); ctx.stroke(); }

  const cols = o.cols || [['goblet', 'sword', 'star'], ['star', 'sword', 'goblet'], ['bolt', 'shield', 'sword']];
  const hl = o.hl || [];
  for (let c = 0; c < 3; c++) {
    for (let r = 0; r < 3; r++) {
      const cx = x + c * colw + colw / 2, cy = y + r * cellh + cellh / 2;
      const on = hl.some(([cc, rr]) => cc === c && rr === r);
      rrPath(ctx, x + c * colw + 8, y + r * cellh + 7, colw - 16, cellh - 14, 7);
      ctx.fillStyle = on ? 'rgba(255,205,120,0.10)' : 'rgba(96,168,228,0.05)'; ctx.fill();
      ctx.strokeStyle = on ? 'rgba(255,214,130,0.6)' : 'rgba(120,190,245,0.13)';
      ctx.lineWidth = on ? 1.4 : 1; ctx.stroke();
      drawSymbol(ctx, cols[c][r], cx, cy, Math.min(colw, cellh) * .70, { alpha: on ? 1 : .92, glowBlur: on ? 11 : 7 });
    }
  }
  // payline
  if (o.payline !== false) {
    const py = y + cellh * 1.5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const col = o.payHot ? PAL.gold : PAL.cyan;
    ctx.globalAlpha = .55; ctx.strokeStyle = col; ctx.lineWidth = 1.4;
    ctx.shadowColor = col; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(x + 6, py); ctx.lineTo(x + w - 6, py); ctx.stroke();
    ctx.restore();
    [[x + 13, 1], [x + w - 13, -1]].forEach(([xx, dir]) => {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col; ctx.globalAlpha = .6;
      ctx.beginPath(); ctx.moveTo(xx, py); ctx.lineTo(xx + dir * 9, py - 4.5); ctx.lineTo(xx + dir * 9, py + 4.5); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
  }
  // scanlines
  if (scanPat) { ctx.globalAlpha = .26; ctx.fillStyle = ctx.createPattern(scanPat, 'repeat'); ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
  // rolling band
  const bandY = y + ((o.t || 0) * 46 % (h + 120)) - 60;
  const gb = ctx.createLinearGradient(0, bandY, 0, bandY + 60);
  gb.addColorStop(0, 'rgba(140,220,255,0)'); gb.addColorStop(.5, 'rgba(140,220,255,0.06)'); gb.addColorStop(1, 'rgba(140,220,255,0)');
  ctx.fillStyle = gb; ctx.fillRect(x, bandY, w, 60);
  // vignette + glare
  const vg = ctx.createRadialGradient(x + w / 2, y + h / 2, h * .3, x + w / 2, y + h / 2, w * .62);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .08;
  ctx.fillStyle = hGrad(ctx, x, 0, w, 0, [[0, 'rgba(255,255,255,0.9)'], [.3, 'rgba(255,255,255,0)']]);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * .36, y); ctx.lineTo(x + w * .1, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ post */
let scanPat = null, grain = null, OUT, octx, SC, sctx, DPR = 2, READY = false;

function buildScanlinePattern() {
  const { c } = makeCanvas(4, 3, 1);
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,0.55)';
  x.fillRect(0, 2, 4, 1);
  return c;
}
function grainCanvas(size) {
  const { c, x } = makeCanvas(size, size, 1);
  const id = x.createImageData(c.width, c.height);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = Math.random() * 255;
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
    id.data[i + 3] = 26;
  }
  x.putImageData(id, 0, 0);
  return c;
}
function post(ctx, o = {}) {
  const scan = o.scan === undefined ? .10 : o.scan;
  if (scanPat && scan > 0) {
    ctx.save(); ctx.globalAlpha = scan;
    ctx.fillStyle = ctx.createPattern(scanPat, 'repeat');
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * .38, W / 2, H / 2, H * .95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${o.vig === undefined ? .55 : o.vig})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (grain && o.grain !== 0) {
    ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = o.grain === undefined ? .11 : o.grain;
    ctx.drawImage(grain, -Math.random() * 60, -Math.random() * 60, W + 60, H + 60);
    ctx.restore();
  }
  if (o.flash > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(.8, o.flash);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
}

/* ------------------------------------------------------------------ face crops */
/* v2.2 — a face-anchored bust crop.  The character's face box decides WHAT we
   look at and the anchor decides WHERE it sits, so a 218×110 phone band and a
   46×82 armory thumbnail both land on the face instead of the chest. */
function drawFaceCrop(key, x, y, w, h, face, o) {
  o = o || {};
  const s = SPR[key];
  if (!s || !face) return;
  const fcx = (face[0] + face[1]) / 2 * s.w;
  const fcy = (face[2] + face[3]) / 2 * s.h;
  const span = o.span === undefined ? 0.34 : o.span;
  const k = w / (span * s.w);
  const dw = s.w * k, dh = s.h * k;
  const ax = o.anchorX === undefined ? 0.5 : o.anchorX;
  const ay = o.anchorY === undefined ? 0.46 : o.anchorY;
  const dx = x + w * ax - fcx * k;
  const dy = y + h * ay - fcy * k;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.drawImage(s.img, dx, dy, dw, dh);
  ctx.restore();
}
