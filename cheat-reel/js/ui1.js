/* ==================================================================
   CHEAT REEL v2.0 — desktop UI layer (1280×720, 12px label floor)
   ================================================================== */
'use strict';

/* ------------------------------------------------------------ type + colour */
const TY = { micro: 12, small: 12.5, body: 13.5, mid: 15, num: 18, h3: 17, h2: 21, h1: 28, big: 36 };
const C_LABEL = 'rgba(182,216,247,0.84)';
const C_DIM = 'rgba(152,192,226,0.62)';
const C_VAL = '#eaf6ff';
/* v2.2.2 — the codex relic shelf pages through the 15-type pool (8 per page),
   shared by the desktop and the handset layouts. */
let CODEX_PG = 0;

function uLabel(str, x, y, o) { txt(ctx, str, x, y, Object.assign({ size: TY.micro, color: C_LABEL, letter: ls(1.5), align: 'left' }, o || {})); }
function uVal(str, x, y, o) { txt(ctx, str, x, y, Object.assign({ size: TY.mid, color: C_VAL, align: 'left' }, o || {})); }
function uStatLine(d) { return t('armory.atk') + ' ' + d.atk + ' · ' + t('armory.crit') + ' ' + Math.round(d.crit * 100) + '%'; }
/* v2.1 — one honest line per character: the equipped aura/headgear already
   folded into the numbers, so the armory never shows a bare base value. */
function uCharLine(c) {
  const s = charStats(c);
  let out;
  if (s.house) {
    out = t('armory.gold') + ' +' + Math.round(s.gold * 100) + '%';
    if (s.crit) out += ' · ' + t('armory.crit') + ' +' + Math.round(s.crit * 100) + '%';
    if (s.hp) out += ' · ' + t('armory.hp') + ' +' + Math.round(s.hp * 100) + '%';
    if (s.skinAtk) out += ' · ' + t('armory.atk') + ' +' + Math.round(s.skinAtk * 100) + '%';
  } else {
    out = t('armory.atk') + ' ' + Math.round(s.atk) + ' · ' + t('armory.crit') + ' ' + Math.round(s.crit * 100) + '%';
    if (s.hp) out += ' · ' + t('armory.hp') + ' +' + Math.round(s.hp * 100) + '%';
    if (s.rerolls) out += ' · ' + t('common.reroll') + ' +' + s.rerolls;
  }
  return out;
}
function uSquadLine(st) {
  return t('armory.atk') + ' ' + Math.round(st.dmgMul * 100) + '% · ' + t('armory.crit') + ' ' + Math.round(st.crit * 100) + '% · '
    + t('armory.hp') + ' ' + st.maxHp + ' · ' + t('armory.gold') + ' ' + Math.round(st.goldMul * 100) + '% · ' + t('common.reroll') + ' ×' + st.rerolls;
}
/* short forms for the narrow phone armory (two short lines instead of one
   unreadably shrunk line) */
function uCharLineShort(c) {
  const s = charStats(c), p = [];
  if (s.house) {
    p.push(t('armory.gold') + ' +' + Math.round(s.gold * 100) + '%');
    if (s.crit) p.push(t('armory.crit') + ' +' + Math.round(s.crit * 100) + '%');
    if (s.hp) p.push(t('armory.hp') + ' +' + Math.round(s.hp * 100) + '%');
  } else {
    p.push(t('armory.atk') + ' ' + Math.round(s.atk));
    p.push(t('armory.crit') + ' ' + Math.round(s.crit * 100) + '%');
  }
  return p.join(' · ');
}
function uSquadLineShort(st) {
  return t('armory.atk') + ' ' + Math.round(st.dmgMul * 100) + '% · ' + t('armory.crit') + ' ' + Math.round(st.crit * 100) + '% · '
    + t('armory.hp') + ' ' + st.maxHp + ' · ' + t('armory.gold') + ' ' + Math.round(st.goldMul * 100) + '%';
}
function uDmg(c, x, y, text, o) {
  o = o || {};
  const size = o.size || 26;
  c.save();
  c.translate(x, y);
  const col = o.crit ? PAL.goldHi : (o.col || '#fff');
  c.font = `italic 900 ${size}px Rajdhani`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 4; c.strokeStyle = 'rgba(5,8,15,0.95)';
  c.strokeText(text, 0, 0);
  c.shadowColor = o.crit ? PAL.gold : (o.glow || col); c.shadowBlur = o.crit ? 20 : (o.glow ? 26 : 10);
  c.fillStyle = col; c.fillText(text, 0, 0);
  c.shadowBlur = 0; c.fillText(text, 0, 0);
  if (o.label) {
    c.font = `900 ${Math.max(12, size * 0.5)}px Rajdhani`;
    c.letterSpacing = '1px';
    c.strokeStyle = 'rgba(5,8,15,0.9)'; c.lineWidth = 3.5;
    c.strokeText(o.label, 0, -size * 0.78);
    c.fillStyle = PAL.goldHi; c.shadowColor = PAL.gold; c.shadowBlur = 12;
    c.fillText(o.label, 0, -size * 0.78);
  }
  /* v2.2 (D2) — the multiplier line under a big hit */
  if (o.sub) {
    c.font = `700 ${Math.max(11, size * 0.44)}px Rajdhani`;
    c.letterSpacing = '0px';
    c.strokeStyle = 'rgba(5,8,15,0.9)'; c.lineWidth = 3.2;
    c.strokeText(o.sub, 0, size * 0.82);
    c.fillStyle = 'rgba(226,244,255,0.92)'; c.shadowColor = 'rgba(90,190,255,0.7)'; c.shadowBlur = 8;
    c.fillText(o.sub, 0, size * 0.82);
    c.shadowBlur = 0;
  }
  c.restore();
}

/* ------------------------------------------------------------ small chrome */
function uChip(id, x, y, w, h, label, col, fn, o) {
  o = o || {};
  const hov = hovered(id);
  ctx.save(); rrPath(ctx, x, y, w, h, Math.min(10, h / 2));
  ctx.fillStyle = hov ? rgba(col, .26) : 'rgba(10,18,32,0.88)'; ctx.fill();
  ctx.strokeStyle = hov ? col : rgba(col, .55); ctx.lineWidth = 1.2;
  if (hov) { ctx.shadowColor = col; ctx.shadowBlur = 12; }
  ctx.stroke(); ctx.restore();
  txt(ctx, label, x + w / 2, y + h / 2 + .5, { size: o.size || TY.micro, color: col, align: 'center', letter: ls(o.letter === undefined ? 1.2 : o.letter) });
  if (fn) hot(id, x, y, w, h, () => { sfx('click', .5); fn(); });
}

function uGlyphBtn(id, x, y, w, h, glyph, col, fn, o) {
  o = o || {};
  const hov = hovered(id);
  ctx.save(); rrPath(ctx, x, y, w, h, o.r === undefined ? 8 : o.r);
  ctx.fillStyle = hov ? rgba(col, .3) : 'rgba(10,18,32,0.9)'; ctx.fill();
  ctx.strokeStyle = hov ? col : rgba(col, .5); ctx.lineWidth = hov ? 1.8 : 1.2;
  if (hov || o.pulse) { ctx.shadowColor = col; ctx.shadowBlur = o.pulse ? 18 : 12; }
  ctx.stroke(); ctx.restore();
  ctx.save();
  ctx.fillStyle = hov ? '#1a1204' : col;
  ctx.font = `900 ${Math.min(w, h) * 0.62}px Rajdhani`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(glyph, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (fn) hot(id, x, y, w, h, () => { sfx('click', .5); fn(); }, o.aim ? { aim: true } : undefined);
}

/* ------------------------------------------------------------ fx + floats */
function uFx(dt) {
  const fx = S.fx;
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.t += dt;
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
    } else if (f.k === 'hitfx') {
      const imp = Math.min(1, k / 0.18), dec = k;
      const rr = (f.small ? 16 : 30) * (1 + dec * 1.6);
      ctx.globalAlpha = (1 - dec) * (0.9 - imp * 0.35);
      ctx.strokeStyle = f.col; ctx.lineWidth = (f.small ? 2 : 3.4) * (1 - dec);
      ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, TAU); ctx.stroke();
      if (k < 0.3) {
        ctx.globalAlpha = 1 - k / 0.3;
        rays(ctx, f.x, f.y, 8, (f.small ? 26 : 46), f.crit ? PAL.gold : f.col, .8 * (1 - k / 0.3), k * 2);
      }
    } else if (f.k === 'coin') {
      f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      coin(ctx, f.x, f.y, f.r, f.t * 8, 1 - k * .3);
    } else if (f.k === 'shard') {
      f.vy += 520 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      ctx.fillStyle = f.col; ctx.globalAlpha = (1 - k) * .85;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(k * 5 + f.r);
      ctx.beginPath(); ctx.moveTo(0, -f.r * 2); ctx.lineTo(f.r, 0); ctx.lineTo(0, f.r * 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (f.k === 'die') {
      const x = lerp(f.x, f.x1, easeOut(k)), y = lerp(f.y, f.y1, easeOut(k)) - Math.sin(k * Math.PI) * 40;
      ctx.fillStyle = f.col; ctx.strokeStyle = '#fff8e0'; ctx.lineWidth = 1;
      ctx.save(); ctx.translate(x, y); ctx.rotate(k * 6);
      ctx.fillRect(-5, -5, 10, 10); ctx.strokeRect(-5, -5, 10, 10); ctx.restore();
    } else if (f.k === 'j7') {
      neonText(ctx, '777', f.x, f.y - k * 40, { font: 'Cinzel', weight: 900, size: 96, color: '#fff', glow: PAL.platinum, blur: 44, letter: 4 });
      rays(ctx, f.x, f.y, 16, 280, PAL.gold, .55 * (1 - k), k * 2);
    }
    ctx.restore();
  }
}
function uFloats(dt) {
  for (let i = S.floats.length - 1; i >= 0; i--) {
    const f = S.floats[i];
    /* v2.2.2 — a chained popup waits its turn before it starts to move */
    if (f.delay > 0) { f.delay -= dt; continue; }
    f.t += dt;
    const k = f.t / f.life;
    if (k >= 1) { S.floats.splice(i, 1); continue; }
    const y = f.y + f.vy * f.t;
    ctx.save(); ctx.globalAlpha = 1 - k * k;
    /* v2.2 (I3) — the number lands big and settles, 1.35× (crit 1.6×) → 1.00 */
    const pop = 1 + (1 - Math.min(1, k * 4)) * (f.crit ? 0.6 : 0.35);
    uDmg(ctx, f.x, y, f.text, { col: f.col, crit: f.crit, size: f.size * pop, label: f.label, sub: f.sub, glow: f.glow });
    ctx.restore();
  }
}

/* ------------------------------------------------------------ enemy / ally */
/* v2.2 — attack shape: 50 ms anticipation (−6px), 90 ms lunge (+28px),
   130 ms recovery.  p is the remaining pose timer (1 → 0). */
function poseOffset(p) {
  const e = clamp(1 - p, 0, 1);
  if (e < 0.19) return -6 * (e / 0.19);
  if (e < 0.52) return lerp(-6, 28, easeOut((e - 0.19) / 0.33));
  return lerp(28, 0, (1 - Math.cos(Math.PI * clamp((e - 0.52) / 0.48, 0, 1))) / 2);
}
/* enemy swing: 40 ms wind-up back, then the body comes forward */
function enemyLungePx(e, amp) {
  if (!(e.lunge > 0)) return 0;
  const k = 1 - e.lunge / 0.45;
  if (k < 0.12) return -4 * (k / 0.12);
  return Math.sin(clamp((k - 0.12) / 0.86, 0, 1) * Math.PI) * amp;
}
function poseSkew(p) {
  const e = clamp(1 - p, 0, 1);
  if (e < 0.19 || e > 0.9) return 0;
  return Math.sin(Math.PI * clamp((e - 0.19) / 0.71, 0, 1)) * 0.105;
}
function uEnemy(e) {
  if (!e.alive) {
    if (e.deadT < 0.7) {
      ctx.save(); ctx.globalAlpha = 1 - e.deadT / 0.7;
      const sy = Math.max(0.18, 1 - e.deadT / 0.2 * 0.82);
      stand(e.key, e.x, e.y, e.h, { col: PAL.crim, glow: .1, shadow: false, sy, breathe: false });
      ctx.restore();
    }
    return;
  }
  const lunge = enemyLungePx(e, 18);
  const jit = e.hit > 0 ? (Math.random() - 0.5) * 6 : 0;
  stand(e.key, e.x - lunge + jit, e.y, e.h, { col: e.boss ? PAL.gold : PAL.crim, glow: e.boss ? .3 : .2, flash: e.flash, phase: e.idlePh || 0, sx: e.hit > 0 ? 0.88 : 1, sy: e.hit > 0 ? 1.10 : 1 });
  if (e.boss) {
    const bw = 320, bx = e.x - bw / 2, by = (e.plateY || e.y - e.h - 34);
    panel(ctx, bx, by, bw, 70, { r: 10, stroke: 'rgba(255,205,120,0.55)', glow: 'rgba(255,180,60,0.32)' });
    txt(ctx, t('enemy.warden'), bx + bw / 2, by + 18, { size: 14, color: '#fff3d4', align: 'center', letter: ls(1.4) });
    txt(ctx, t('battle.phase', { n: e.phase }), bx + 14, by + 18, { size: TY.micro, color: PAL.crimHi, align: 'left', letter: 1.2 });
    bar(ctx, bx + 14, by + 28, bw - 28, 14, e.hp / e.maxhp, PAL.gold, { r: 4 });
    txt(ctx, fmt(Math.max(0, Math.round(e.hp))) + ' / ' + fmt(e.maxhp), bx + bw - 14, by + 53, { size: TY.small, color: 'rgba(255,235,200,0.92)', align: 'right' });
    txt(ctx, e.phase === 3 ? t('boss.fx3', { sym: symLabel((S.battle.bossFx || {}).seizeSym || 'chip') }) : e.phase === 2 ? t('boss.fx2') : t('boss.fx1'), bx + 14, by + 53, { size: TY.micro, color: 'rgba(255,190,190,0.9)', align: 'left', letter: .6 });
  } else {
    const py = e.plateY || (e.y - e.h - 34);
    txt(ctx, t(e.nameKey), e.x, py, { size: TY.body, color: '#ffd9dd', align: 'center', letter: ls(.6) });
    txt(ctx, t(e.role), e.x, py + 16, { size: TY.micro, color: 'rgba(255,175,185,0.75)', align: 'center', letter: 1 });
    const bw = 132;
    bar(ctx, e.x - bw / 2, py + 24, bw, 14, e.hp / e.maxhp, e.elite ? PAL.mag : PAL.crim, { r: 3 });
    txt(ctx, Math.ceil(Math.max(0, e.hp)) + '/' + e.maxhp, e.x, py + 46, { size: TY.micro, color: 'rgba(255,215,220,0.85)', align: 'center' });
    const tv = 1 - e.timer / e.interval;
    bar(ctx, e.x - bw / 2 + 20, py + 52, bw - 40, 5, tv, tv > .75 ? PAL.crimHi : 'rgba(255,160,120,0.5)', { r: 2 });
  }
}
function uAlly(c, i, x, floor, h) {
  const b = S.battle;
  const pose = b ? b.heroPose[i] : 0;
  const off = pose > 0 ? poseOffset(pose) : 0;
  const lean = pose > 0 ? poseSkew(pose) : 0;
  const d = DEF[c.id];
  stand(d.key, x + off, floor, h, {
    col: heroColor(c), aura: heroAura(c), glow: .26, flash: pose > .9 ? .45 : 0, rot: lean, phase: i * 1.35
  });
}

/* ------------------------------------------------------------ cabinet */
function uCabinet(x, y, w, h) {
  CABLIVE = { x, y, w, h };
  const b = S.battle;
  const colw = w / 3, cellh = h / 3;
  ctx.save();
  rrPath(ctx, x - 12, y - 12, w + 24, h + 24, 16);
  ctx.fillStyle = vGrad(ctx, 0, y - 12, h + 24, 0, [[0, '#1b2336'], [.5, '#0a101d'], [1, '#05080f']]);
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = hGrad(ctx, x - 12, 0, w + 24, 0, [[0, '#6d4d1e'], [.16, '#d8ad62'], [.5, '#f6dda0'], [.84, '#c79a4d'], [1, '#6d4d1e']]);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  rrPath(ctx, x, y, w, h, 8); ctx.clip();
  const bg = ctx.createRadialGradient(x + w / 2, y + h / 2, 30, x + w / 2, y + h / 2, w * .7);
  bg.addColorStop(0, '#0c1728'); bg.addColorStop(.62, '#070e1b'); bg.addColorStop(1, '#03070e');
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);

  for (let c = 0; c < 3; c++) {
    const gx = x + (c + .5) * colw;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(gx, y + h / 2, 10, gx, y + h / 2, h * .62);
    g.addColorStop(0, 'rgba(90,170,255,0.12)'); g.addColorStop(1, 'rgba(20,60,120,0)');
    ctx.fillStyle = g; ctx.fillRect(x + c * colw, y, colw, h);
    ctx.restore();
    ctx.strokeStyle = 'rgba(70,140,200,0.14)'; ctx.lineWidth = 1;
    if (c) { ctx.beginPath(); ctx.moveTo(x + c * colw, y); ctx.lineTo(x + c * colw, y + h); ctx.stroke(); }
  }
  ctx.strokeStyle = 'rgba(70,140,200,0.14)';
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x, y + i * cellh); ctx.lineTo(x + w, y + i * cellh); ctx.stroke(); }

  for (let c = 0; c < 3; c++) {
    const na = b.nudgeAnim && b.nudgeAnim.c === c ? b.nudgeAnim : null;
    const spin = b.spin;
    let strip, pos = 0, wrap = false;
    if (spin && spin.active && !spin.stopped[c]) {
      strip = b.spinStrip ? b.spinStrip[c] : S.reels[c];
      const p = clamp(spin.t / spin.stops[c], 0, 1);
      pos = (1 - easeOutQuint(p)) * Math.max(0, strip.length - 3);
    } else if (na) {
      strip = na.strip;
      const p = clamp(na.t / na.dur, 0, 1);
      pos = (na.dir > 0 ? 1 : -1) * easeOutBack(p);
      wrap = true;
    } else {
      strip = S.reels[c];
    }
    uReelColumn(c, x + c * colw, y, colw, h, strip, pos, wrap);
  }

  const py = y + cellh * 1.5;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const pcol = b.matchOn > 0 ? PAL.gold : PAL.cyan;
  ctx.globalAlpha = b.matchOn > 0 ? .85 : .45;
  ctx.strokeStyle = pcol; ctx.lineWidth = 1.6;
  ctx.shadowColor = pcol; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.moveTo(x + 6, py); ctx.lineTo(x + w - 6, py); ctx.stroke();
  ctx.restore();
  [[x + 14, 1], [x + w - 14, -1]].forEach(([xx, dir]) => {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = pcol; ctx.globalAlpha = .7;
    ctx.beginPath(); ctx.moveTo(xx, py); ctx.lineTo(xx + dir * 10, py - 5); ctx.lineTo(xx + dir * 10, py + 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  });

  if (scanPat) { ctx.globalAlpha = .18; ctx.fillStyle = ctx.createPattern(scanPat, 'repeat'); ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
  const vg = ctx.createRadialGradient(x + w / 2, y + h / 2, h * .34, x + w / 2, y + h / 2, w * .62);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
  ctx.restore();

  // selected column outline (nudge targeting)
  if (S.nudges > 0 && !b.over) {
    const cx = x + NUDGESEL * colw;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,215,140,0.75)'; ctx.lineWidth = 2;
    ctx.shadowColor = PAL.gold; ctx.shadowBlur = 14;
    rrPath(ctx, cx + 3, y + 3, colw - 6, h - 6, 7); ctx.stroke();
    ctx.restore();
  }
}

function uReelColumn(c, x, y, w, h, strip, pos, wrap) {
  const b = S.battle;
  const cellh = h / 3;
  const i0 = Math.floor(pos), fr = pos - i0;
  const bounce = b.stopBounce && b.stopBounce[c] > 0 ? 1 + (b.stopBounce[c] / 0.06) * 0.12 : 1;
  ctx.save();
  rrPath(ctx, x, y, w, h, 6); ctx.clip();
  if (bounce !== 1) { ctx.translate(x + w / 2, y + h / 2); ctx.scale(1, bounce); ctx.translate(-(x + w / 2), -(y + h / 2)); }
  for (let r = -1; r <= 3; r++) {
    const idx = i0 + r;
    let s;
    if (wrap) s = strip[((idx % strip.length) + strip.length) % strip.length];
    else { if (idx < 0 || idx >= strip.length) continue; s = strip[idx]; }
    const cy = y + (r - fr) * cellh + cellh / 2;
    if (cy < y - cellh * .6 || cy > y + h + cellh * .6) continue;
    const matched = b.matchOn > 0 && b.matchCells.some(([cc, rr]) => cc === c && rr === r);
    drawSymbolTile(ctx, s, x + 7, cy - (cellh - 14) / 2, w - 14, cellh - 14, { mark: matched, hot: matched ? 1 : 0, pay: r === 1, symScale: .72 });
  }
  ctx.restore();
  const pick = () => { NUDGESEL = c; if (S) { S.kbAim = true; S.aiming = S.nudges > 0; } sfx('click', .35); };
  hot('reel' + c, x, y, w, h, pick);
  /* v2.1 — per-symbol hotspots so hover / tap names the symbol instantly */
  for (let r = 0; r < 3; r++) hot('sym' + c + r, x + 4, y + r * cellh + 4, w - 8, cellh - 8, pick, { sym: S.reels[c][r] });
}

/* ------------------------------------------------------------ header */
function uHeader(crumb, opts) {
  opts = opts || {};
  const g = ctx.createLinearGradient(0, 0, 0, 70);
  g.addColorStop(0, 'rgba(3,6,13,0.97)'); g.addColorStop(.72, 'rgba(3,6,13,0.66)'); g.addColorStop(1, 'rgba(3,6,13,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 70);
  neonText(ctx, 'CHEAT REEL', 18, 30, { font: 'Cinzel', weight: 900, size: 19, color: '#ffe8b4', glow: 'rgba(255,180,70,0.85)', blur: 12, align: 'left', letter: 1 });
  if (crumb) txt(ctx, crumb, 176, 30, { size: TY.micro, color: 'rgba(160,210,245,0.85)', align: 'left', letter: ls(1.8) });
  const hg = hGrad(ctx, 0, 0, W, 0, [[0, 'rgba(255,205,120,0)'], [.2, 'rgba(255,205,120,0.28)'], [1, 'rgba(255,205,120,0.05)']]);
  ctx.fillStyle = hg; ctx.fillRect(0, 54, W, 1);

  uChip('pausechip', 1224, 10, 40, 30, '||', PAL.steel, opts.noPause ? null : () => { if (S) S.paused = !S.paused; }, { size: 12 });
  uChip('codexchip', 1128, 10, 86, 30, t('hud.codex'), PAL.violet, () => { UI.codex = !UI.codex; }, { size: TY.micro });
  uChip('langchip', 1060, 10, 58, 30, LANG.toUpperCase(), PAL.violet, () => gotoOptions(SCR === 'battle' ? 'battle' : (SCR === 'shop' || SCR === 'altar' || SCR === 'map') ? 'runmap' : 'title'), { size: TY.micro });

  if (S && !opts.noStats) {
    /* v2.2.1 — the demo build says so in the HUD itself: the wave pill carries
       the DEMO tag and counts to 5, and it widens left instead of crowding the
       gold/HP cluster. */
    const wx = DEMO ? 660 : 700, ww = DEMO ? 156 : 120;
    pill(ctx, wx, 12, ww, 26, waveLabel(S.node), PAL.cyan, { size: TY.micro, letter: ls(1) , color: DEMO ? PAL.cyanHi : undefined });
    coinFace(ctx, 856, 25, 9, 1);
    txt(ctx, fmt(S.gold), 872, 26, { size: 18, color: '#ffe6a8', align: 'left', letter: .4 });
    const hpv = clamp(S.hp / S.maxhp, 0, 1);
    txt(ctx, t('hud.vitality'), 946, 18, { size: TY.micro, color: C_DIM, align: 'left', letter: ls(1) });
    txt(ctx, Math.round(S.hp) + ' / ' + S.maxhp, 1048, 18, { size: TY.small, color: '#c8ffe6', align: 'right' });
    bar(ctx, 946, 26, 102, 12, hpv, hpv < .3 ? PAL.crim : PAL.em, { r: 3 });
  }
}

function uFooter(hints, right) {
  const g = ctx.createLinearGradient(0, H - 40, 0, H);
  g.addColorStop(0, 'rgba(2,4,10,0)'); g.addColorStop(1, 'rgba(2,4,10,0.94)');
  ctx.fillStyle = g; ctx.fillRect(0, H - 40, W, 40);
  if (hints) {
    let x = 18;
    hints.forEach(([k, label]) => {
      const kw = Math.max(26, measure(ctx, k, TY.micro, 'Rajdhani', 700, .8) + 16);
      keycap(ctx, x, H - 27, kw, k, { h: 20, color: 'rgba(210,235,255,0.92)' });
      txt(ctx, label, x + kw + 8, H - 17, { size: TY.micro, color: 'rgba(160,205,242,0.8)', align: 'left', letter: ls(1.2) });
      x += kw + 8 + measure(ctx, label, TY.micro, 'Rajdhani', 700, 1.2) + 22;
    });
  }
  if (right) txt(ctx, right, W - 18, H - 17, { size: TY.micro, color: 'rgba(140,185,220,0.6)', align: 'right', letter: 1.6 });
}

/* ------------------------------------------------------------ desktop battle */
const DL = { left: 10, leftW: 178, cabX: 196, cabY: 80, cabW: 600, cabH: 286, rightX: 812, rightW: 456, actY: 400, floor: 690 };

function drawDeskBattle() {
  const b = S.battle;
  const bgKey = b.kind === 'boss' ? 'bg_throne' : b.kind === 'elite' ? 'bg_vault' : 'bg_arcade';
  drawBackground(ctx, bgKey, T, { zoom: 1.04, dim: .58 });
  dust(ctx, T, 30, .6);
  uHeader('WAVE ' + S.node + ' · ' + (b.kind === 'boss' ? t('enemy.warden') : b.kind === 'elite' ? t('role.elite') : t('map.node.battle')));

  uLabel(t('common.squad'), DL.left, 74, { size: 12 });
  const act = S.crew.filter(c => !DEF[c.id].house);
  act.forEach((c, i) => uHeroCard(DL.left, 82 + i * 100, DL.leftW, 92, c, i));
  uLabel(t('common.relics') + '  ' + S.relics.length + '/' + ITEMS.length, DL.left, 396, { size: 12 });
  ITEMS.filter(it => S.relics.indexOf(it.id) >= 0).forEach((it, i) => {
    const bx = DL.left + (i % 4) * 44, by = 404 + ((i / 4) | 0) * 42;
    ctx.save(); rrPath(ctx, bx, by, 38, 38, 6); ctx.fillStyle = 'rgba(8,16,28,0.92)'; ctx.fill();
    ctx.strokeStyle = rgba(RAR_COL[it.rar], .6); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    iconIn(ctx, it.id, bx + 19, by + 19, 30);
    hot('relic' + i, bx, by, 38, 38, () => { UI.tip = { relic: it.id, x: bx + 40, y: by }; UI.tipT = 2.6; });
  });
  uLabel(t('hud.synergy'), DL.left, 486, { size: 12 });
  [['crimson', PAL.crim], ['storm', PAL.orange], ['gilded', PAL.gold]].forEach(([k, col], i) => {
    pill(ctx, DL.left + i * 60, 492, 60, 20, t('hud.syn.' + k) + ' ' + S.syn[k], col, { size: 11, letter: 0 });
  });
  txt(ctx, t('hud.combo', { n: S.combo }), DL.left, 536, { size: 20, color: S.combo > 0 ? PAL.goldHi : 'rgba(140,180,215,0.55)', align: 'left', letter: 2 });
  if (S.combo > 0) {
    /* v2.2 (D1) — the combo is a multiplier; say how much it adds. */
    const pct = Math.round(Math.min(2.0, S.combo * 0.07) * 100);
    txt(ctx, t('hud.combobonus', { n: pct }), DL.left + 2, 556, { size: TY.micro, color: PAL.gold, align: 'left', letter: .8 });
  }
  if (S.relics.indexOf('item_rigged_coin') >= 0) {
    const safeOn = !b.safeUsed;
    txt(ctx, t('hud.safe') + (safeOn ? ' •' : ' ·'), DL.left, 560, { size: TY.micro, color: safeOn ? PAL.cyanHi : 'rgba(140,180,215,0.4)', align: 'left', letter: 1 });
  }

  b.enemies.forEach(e => uEnemy(e));
  act.forEach((c, i) => uAlly(c, i, 300 + i * 132, DL.floor, 186 + (i === 0 ? 8 : 0)));

  uCabinet(DL.cabX, DL.cabY, DL.cabW, DL.cabH);

  const rigv = clamp(S.rig / 100, 0, 1);
  const ready = S.nudges > 0;
  uLabel(t('hud.rig'), DL.cabX, 392, { size: 12, color: ready ? PAL.goldHi : C_LABEL });
  txt(ctx, ready ? t('hud.rig.ready') + '  ×' + S.nudges : Math.round(S.rig) + '%', DL.cabX + DL.cabW, 392, { size: TY.small, color: ready ? PAL.goldHi : C_LABEL, align: 'right', letter: 1 });
  bar(ctx, DL.cabX, 402, DL.cabW, 12, rigv, ready ? PAL.gold : PAL.cyan, { r: 4 });
  if (S.aiming && S.nudges > 0) {
    txt(ctx, t('hud.aim') + ' 0.05×', DL.cabX + DL.cabW / 2, 392, { size: TY.micro, color: PAL.violetHi, align: 'center', letter: 2 });
  }

  const spinY = 424, spinH = 58;
  btn('spin', DL.cabX, spinY, 232, spinH, b.spin.active ? t('hud.spinning') : t('hud.spin'), {
    primary: !b.spin.active && !b.over, size: 22, letter: ls(5), onClick: startSpin
  });
  btn('reroll', DL.cabX + 240, spinY, 132, spinH, t('hud.reroll') + ' ' + S.rerolls, { size: TY.small, letter: ls(.6), onClick: rerollPreview });
  const npx = DL.cabX + 380, npw = DL.cabW - 380;
  uLabel(t('hud.nudge') + '  ×' + S.nudges, npx, spinY + 14, { size: 12, color: ready ? PAL.goldHi : C_DIM });
  if (S.badge) {
    const bk = S.badge.t / S.badge.life;
    ctx.save(); ctx.globalAlpha = 1 - bk * bk;
    txt(ctx, S.badge.text, npx + 96, spinY + 8 - bk * 8, { size: 15, color: PAL.goldHi, glow: PAL.gold, blur: 12, align: 'center', letter: .5 });
    ctx.restore();
  }
  txt(ctx, t('hud.sel') + ' ' + (NUDGESEL + 1), npx + npw, spinY + 14, { size: TY.micro, color: C_DIM, align: 'right' });
  [0, 1, 2].forEach(c => {
    const sel = NUDGESEL === c;
    const bx = npx + c * 34;
    ctx.save(); rrPath(ctx, bx, spinY + 20, 30, 22, 5);
    ctx.fillStyle = sel ? 'rgba(255,205,120,0.9)' : 'rgba(10,18,32,0.9)'; ctx.fill();
    ctx.strokeStyle = sel ? '#fff3d4' : 'rgba(140,180,220,0.4)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    txt(ctx, String(c + 1), bx + 15, spinY + 31, { size: TY.micro, color: sel ? '#1a1204' : C_LABEL, align: 'center' });
    hot('nsel' + c, bx, spinY + 20, 30, 22, () => { NUDGESEL = c; sfx('click', .4); }, { aim: true });
  });
  uGlyphBtn('npadUp', npx + 108, spinY + 8, 52, 28, '▲', PAL.gold, () => nudgeColumn(NUDGESEL, -1), { pulse: S.hintPulse > 0, aim: true });
  uGlyphBtn('npadDn', npx + 108, spinY + 38, 52, 28, '▼', PAL.gold, () => nudgeColumn(NUDGESEL, 1), { aim: true });

  const rx = DL.rightX, rw = DL.rightW;
  uPreviewPanel(rx, 76, rw, 76);
  uMatchPanel(rx, 158, rw, 72);
  if (!(b.over && !b.defeat)) {
    uLogPanel(rx, 236, rw, 66);
    uHandPanel(rx, 308, rw, 74);
  }

  uFx(UILAST_DT); uFloats(UILAST_DT);

  if (S.jp) uJackpotBanner(496, 314, 1);
  if (S.bossIntro > 0) uBossIntro();
  if (b.over && !b.defeat) uClearCard(rx, 236, rw, 200);
  if (b.defeat) uDefeatOverlay();
  if (S.paused) drawPauseMenu();
  if (S.cine) drawCineDesk();
  drawTelemetry();

  const sp = S.relics.indexOf('item_hourglass') >= 0 ? t('hud.speed.fast') : t('hud.speed');
  uFooter([['SPACE', t('hud.spin')], ['R', t('common.reroll')], ['1-3 ↑↓', t('hud.nudge')], ['C', t('hud.codex')], ['ESC', t('menu.pause')]], sp);
}

function uHeroCard(x, y, w, h, c, i) {
  const d = DEF[c.id];
  const col = heroColor(c);
  const hpv = S ? clamp(S.hp / S.maxhp, 0, 1) : 1;
  const hov = hovered('hero' + i);
  ctx.save(); rrPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = vGrad(ctx, 0, y, h, 0, [[0, 'rgba(12,24,42,0.94)'], [1, 'rgba(5,10,20,0.96)']]); ctx.fill();
  ctx.strokeStyle = hov ? col : 'rgba(90,150,200,0.28)'; ctx.lineWidth = hov ? 1.6 : 1;
  if (hov) { ctx.shadowColor = col; ctx.shadowBlur = 12; }
  ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
  const pw = 46;
  ctx.save(); rrPath(ctx, x + 5, y + 5, pw, h - 10, 5); ctx.clip();
  ctx.fillStyle = 'rgba(6,12,22,0.95)'; ctx.fillRect(x + 5, y + 5, pw, h - 10);
  glowDisc(ctx, x + 5 + pw / 2, y + h * .48, pw, heroAura(c), .3);
  drawFaceCrop(d.key, x + 5, y + 5, pw, h - 10, d.face, { span: 0.3, anchorY: 0.44 });
  ctx.restore();
  const tx = x + pw + 12;
  fitText(ctx, d.name, tx, y + 17, w - pw - 18, { size: 13, color: '#eaf5ff', glow: col, blur: 6, align: 'left', letter: .4 });
  txt(ctx, t(d.role), tx, y + 33, { size: 12, color: col, align: 'left', letter: ls(1.2) });
  fitText(ctx, uCharLine(c), tx, y + 48, w - pw - 18, { size: 11, color: 'rgba(175,212,242,0.75)', align: 'left', letter: 0 });
  bar(ctx, tx, y + h - 22, w - pw - 16, 7, hpv, hpv < .3 ? PAL.crim : PAL.em, { r: 3 });
  hot('hero' + i, x, y, w, h, () => { UI.tip = { hero: c.id, x: x + w + 8, y: y }; UI.tipT = 2.6; });
}

function uPreviewPanel(x, y, w, h) {
  panel(ctx, x, y, w, h, { r: 8, stroke: 'rgba(255,205,120,0.34)' });
  uLabel(t('hud.next'), x + 12, y + 22, { size: 12, color: 'rgba(255,225,170,0.95)' });
  txt(ctx, t('common.reroll') + ' ×' + S.rerolls, x + 12, y + 42, { size: 12, color: 'rgba(255,235,190,0.8)', align: 'left', letter: .2 });
  txt(ctx, t('hud.nudge') + ' ×' + S.nudges, x + 12, y + 60, { size: 12, color: S.nudges > 0 ? PAL.goldHi : 'rgba(160,195,225,0.5)', align: 'left', letter: .2 });
  const bf = S.battle.bossFx;
  const mask = bf && bf.mask ? (bf.maskCell === undefined ? (bf.maskCell = (Math.random() * 3) | 0) : bf.maskCell) : -1;
  for (let c = 0; c < 3; c++) {
    const bx = x + 148 + c * 62, by = y + 10, bs = 56;
    if (c === mask) {
      ctx.save(); rrPath(ctx, bx, by, bs, bs, 6); ctx.fillStyle = 'rgba(255,60,90,0.10)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,90,120,0.6)'; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      txt(ctx, '?', bx + bs / 2, by + bs / 2 + 1, { size: 26, color: PAL.crimHi, align: 'center' });
    } else {
      drawSymbolTile(ctx, S.preview[c], bx, by, bs, bs, { symScale: .64 });
    }
  }
}

function uMatchPanel(x, y, w, h) {
  panel(ctx, x, y, w, h, { r: 8 });
  uLabel(t('hud.callout'), x + 12, y + 20, { size: 12 });
  const last = S.battle.last;
  if (last) {
    const label = last.tier === 'triple'
      ? (last.sym === 'seven' ? t('battle.jackpot') : t('battle.triple', { sym: symLabel(last.sym) }))
      : t('battle.pair', { sym: symLabel(last.sym) });
    neonText(ctx, label, x + 12, y + 48, { size: 19, color: '#fff3d4', glow: SYM[last.sym].color, blur: 12, align: 'left', letter: ls(.8) });
    txt(ctx, t('hud.combo', { n: S.combo }), x + w - 12, y + 48, { size: 16, color: PAL.goldHi, align: 'right', letter: 1.6 });
  } else if (S.hintPulse > 0) {
    const a = 0.65 + 0.35 * Math.sin(T * 9);
    txt(ctx, t('battle.tutorial'), x + 12, y + 50, { size: 13.5, color: rgba(PAL.goldHi, a), align: 'left', letter: ls(.4) });
  } else {
    txt(ctx, t('hud.callout.empty'), x + 12, y + 50, { size: TY.body, color: 'rgba(170,210,240,0.7)', align: 'left', letter: ls(.8) });
  }
}

function uLogPanel(x, y, w, h) {
  panel(ctx, x, y, w, h, { r: 8 });
  uLabel(t('hud.log'), x + 12, y + 17, { size: 12 });
  (S.log || []).slice(0, 3).forEach((l, i) => {
    txt(ctx, '› ' + l.text, x + 12, y + 35 + i * 15, { size: TY.micro, color: l.col, align: 'left', letter: ls(.3) });
  });
}

function uHandPanel(x, y, w, h) {
  panel(ctx, x, y, w, h, { r: 8, stroke: 'rgba(255,205,120,0.28)' });
  uLabel(t('codex.hands'), x + 12, y + 18, { size: 12, color: 'rgba(255,225,170,0.9)' });
  const hand = S.battle.hand;
  if (hand) {
    txt(ctx, t(hand.key + '.name'), x + 12, y + 42, { size: TY.body, color: PAL.goldHi, align: 'left', letter: ls(.4) });
    txt(ctx, t(hand.key + '.fx'), x + 12, y + 60, { size: 12, color: 'rgba(255,230,190,0.8)', align: 'left', letter: .2 });
  } else {
    wrapText(t('codex.empty.hand'), x + 12, y + 42, w - 24, 15, 11.5, { color: 'rgba(160,200,235,0.6)', maxLines: 2, align: 'left' });
  }
  hot('handpanel', x, y, w, h, () => { UI.codex = true; });
}

function uClearCard(x, y, w, h) {
  const k = clamp(S.battle.clearT / 2.2, 0, 1);
  const a = k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 : 1;
  ctx.save(); ctx.globalAlpha = a;
  panel(ctx, x, y, w, h, { r: 12, stroke: 'rgba(255,205,120,0.75)', glow: 'rgba(255,180,60,0.5)' });
  neonText(ctx, t('battle.clear'), x + w / 2, y + 48, { font: 'Cinzel', weight: 900, size: 30, color: '#fff3d4', glow: PAL.gold, blur: 24, letter: 2 });
  txt(ctx, t('battle.reward', { n: fmt(S.lastReward || 0) }), x + w / 2, y + 94, { size: 22, color: PAL.goldHi, align: 'center', letter: 1.4 });
  txt(ctx, t('battle.heal', { n: S.lastHeal || 0 }), x + w / 2, y + 122, { size: 16, color: PAL.em, align: 'center' });
  txt(ctx, t('hud.combo', { n: S.combo }), x + w / 2, y + 150, { size: 15, color: 'rgba(200,235,255,0.8)', align: 'center', letter: 1 });
  ctx.restore();
}
/* v2.2.2 — the jackpot banner.  One band, one line, an outward ray burst and a
   short scale pop; it sits in the enemy stage so no reel or button is covered,
   and it fades itself out (S.jp owns the clock). */
function uJackpotBanner(cx, cy, scale) {
  const jp = S && S.jp;
  if (!jp) return;
  const s = scale || 1;
  const tIn = clamp(jp.t / 0.14, 0, 1);
  const tOut = clamp((jp.t - (jp.dur - 0.24)) / 0.24, 0, 1);
  const a = Math.min(tIn, 1 - tOut);
  if (a <= 0.002) return;
  const pop = 0.90 + 0.10 * easeOutBack(clamp(jp.t / 0.24, 0, 1));
  const w = 500 * s * pop, h = 100 * s * pop;
  const boss = jp.kind === 'boss';
  const col = boss ? PAL.crimHi : PAL.goldHi;
  const glow = boss ? PAL.crim : PAL.gold;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  rays(ctx, cx, cy, boss ? 20 : 14, w * (0.75 + Math.sin(jp.t * 9) * 0.04), glow, .45, jp.t * 0.7);
  ctx.restore();
  panel(ctx, cx - w / 2, cy - h / 2, w, h, {
    r: 10, top: boss ? 'rgba(34,8,14,0.93)' : 'rgba(30,20,6,0.93)', bot: 'rgba(8,5,2,0.95)',
    stroke: rgba(glow, .85), glow: rgba(glow, .55), glowBlur: 30, shadow: false
  });
  brackets(ctx, cx - w / 2 + 8 * s, cy - h / 2 + 8 * s, w - 16 * s, h - 16 * s, 20 * s, rgba(glow, .55), Math.max(1, 1.6 * s));
  neonText(ctx, jp.title, cx, cy - 14 * s, {
    font: 'Cinzel', weight: 900, size: 34 * s * pop, color: boss ? '#ffe1e7' : '#fff6df',
    glow, blur: 32, letter: ls(4)
  });
  /* v2.2.2 — the golden chain ticks up one step at a time inside the band */
  const seq = jp.chain || [];
  if (seq.length) {
    const step = 0.09, gap = 52 * s;
    const tw = seq.length * gap;
    seq.forEach((m, i) => {
      const t0 = 0.10 + i * step;
      if (jp.t < t0) return;
      const age = clamp((jp.t - t0) / 0.18, 0, 1);
      const last = i === seq.length - 1;
      const sz = (last ? 27 : 19) * s * (0.72 + 0.28 * easeOutBack(age));
      txt(ctx, m, cx - tw / 2 + gap * i + gap / 2, cy + 24 * s, {
        size: sz, color: last ? '#fffdf2' : PAL.goldHi, glow: PAL.gold, blur: last ? 22 : 12,
        align: 'center', weight: 900, letter: .5
      });
    });
  }
  /* the running line under the chain says what the chain is */
  if (jp.sub) txt(ctx, jp.sub, cx + w / 2 - 16 * s, cy - h / 2 + 16 * s, {
    size: 11 * s, color: boss ? PAL.crimHi : PAL.goldHi, align: 'right', letter: ls(1.6)
  });
  /* v2.2.3 — the fever is the moment worth posting, so the band itself is the
     save hook: tap it and the build card opens over the battle.  A 0.22 s grace
     keeps the spin that caused the fever from opening it by itself, and the boss
     kill is left out because that already walks into the result panel. */
  if (jp.kind !== 'boss' && jp.t > 0.22) {
    const fs = Math.max(9, 10.5 * s);
    txt(ctx, t('jp.save'), cx - w / 2 + 16 * s, cy - h / 2 + 15 * s, {
      size: fs, color: rgba(PAL.gold, .95), align: 'left', letter: ls(1.2)
    });
    hot('jp_save', cx - w / 2, cy - h / 2, w, h, () => { S.jp = null; openCard({ live: true }); });
  }
  ctx.restore();
}
function uBossIntro() {
  const k = S.bossIntro / 2.4;
  const a = k > .75 ? (1 - k) / .25 : Math.min(1, k / .25);
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = 'rgba(2,4,10,0.7)'; ctx.fillRect(0, 150, W, 190);
  neonText(ctx, t('battle.boss'), W / 2, 228, { font: 'Cinzel', weight: 900, size: 48, color: '#fff3d4', glow: PAL.gold, blur: 34, letter: ls(4) });
  neonText(ctx, t('battle.boss.sub'), W / 2, 268, { size: 14, color: PAL.goldHi, glow: PAL.gold, blur: 12, letter: ls(3) });
  hairline(ctx, 380, 288, 520, 'rgba(255,205,120,0.4)');
  txt(ctx, t('battle.phase', { n: 1 }), W / 2, 306, { size: 12, color: 'rgba(255,225,180,0.8)', align: 'center', letter: 2 });
  ctx.restore();
}
function uDefeatOverlay() {
  const k = clamp(S.battle.defeatT / 1.8, 0, 1);
  ctx.save(); ctx.globalAlpha = clamp(k, 0, 1);
  ctx.fillStyle = 'rgba(20,2,8,0.6)'; ctx.fillRect(0, 0, W, H);
  neonText(ctx, t('battle.defeat'), W / 2, H / 2 - 40, { font: 'Cinzel', weight: 900, size: 52, color: '#ffc2cc', glow: PAL.crim, blur: 30, letter: 4 });
  ctx.restore();
}
function drawPauseMenu() {
  ctx.save();
  ctx.fillStyle = 'rgba(2,5,12,0.78)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 450, 150, 380, 400, { r: 12, stroke: 'rgba(255,205,120,0.5)', glow: 'rgba(255,180,60,0.3)' });
  neonText(ctx, t('menu.paused'), 640, 200, { font: 'Cinzel', weight: 900, size: 34, color: '#fff3d4', glow: PAL.gold, blur: 22, letter: 4 });
  btn('resume', 480, 240, 320, 50, t('menu.resume'), { primary: true, size: 14, letter: 3, onClick: () => { S.paused = false; } });
  btn('pcodex', 480, 300, 320, 44, t('hud.codex'), { size: 13, onClick: () => { UI.codex = true; } });
  btn('poptions', 480, 352, 320, 44, t('menu.options'), { size: 13, onClick: () => { S.paused = true; gotoOptions('battle'); } });
  btn('ptitle', 480, 404, 320, 44, t('menu.quit'), { size: 13, onClick: () => { S.paused = false; gotoTitle(); } });
  txt(ctx, 'WAVE ' + S.node + ' · ' + t('hud.spin') + ' ' + S.statsLine.spins + ' · ' + t('hud.combo', { n: S.combo }), 640, 486, { size: TY.micro, color: 'rgba(170,210,240,0.7)', align: 'center', letter: .8 });
  ctx.restore();
}

/* ------------------------------------------------------------ codex */
/* v2.2 — the codex is an overlay of the whole shell (uiRender), not of the
   battle draw call, and it degrades gracefully when no run is loaded. */
function drawCodex() {
  const relics = S ? (S.relics || []) : [];
  ctx.save();
  ctx.fillStyle = 'rgba(2,4,10,0.9)'; ctx.fillRect(0, 0, W, H);
  const x = 64, y = 40, w = W - 128, h = H - 80;
  panel(ctx, x, y, w, h, { r: 14, stroke: 'rgba(255,205,120,0.5)', glow: 'rgba(255,180,60,0.3)' });
  neonText(ctx, t('codex.title'), x + 28, y + 40, { font: 'Cinzel', weight: 900, size: 28, color: '#fff3d4', glow: PAL.gold, blur: 20, align: 'left', letter: 2 });
  txt(ctx, t('codex.hint'), x + w - 92, y + 40, { size: TY.micro, color: 'rgba(180,210,240,0.7)', align: 'right', letter: 1 });
  uChip('codexClose', x + w - 60, y + 22, 36, 32, '×', PAL.steel, () => { UI.codex = false; }, { size: 14 });

  uLabel(t('codex.symbols'), x + 28, y + 76, { size: 12, color: 'rgba(255,225,170,0.95)' });
  SYM_KEYS.forEach((k, i) => {
    const col = i % 4, row = (i / 4) | 0;
    const bx = x + 28 + col * 284, by = y + 88 + row * 104;
    drawSymbolTile(ctx, k, bx, by, 84, 84, { symScale: .66 });
    txt(ctx, symLabel(k), bx + 96, by + 24, { size: 16, color: SYM[k].color, align: 'left', letter: .8 });
    txt(ctx, t(SYM[k].role), bx + 96, by + 46, { size: TY.micro, color: 'rgba(200,228,250,0.82)', align: 'left', letter: .2 });
    txt(ctx, t('sympow', { n: SYM[k].power.toFixed(2) }), bx + 96, by + 66, { size: TY.micro, color: 'rgba(160,200,235,0.7)', align: 'left', letter: .6 });
  });

  uLabel(t('codex.hands'), x + 28, y + 316, { size: 12, color: 'rgba(255,225,170,0.95)' });
  HANDS.forEach((hh, i) => {
    const bx = x + 28 + i * 376, by = y + 326;
    panel(ctx, bx, by, 364, 74, { r: 8, stroke: rgba(i === 0 ? PAL.gold : i === 1 ? PAL.em : PAL.violet, .5) });
    hh.need.forEach((s, j) => drawSymbolTile(ctx, s, bx + 10 + j * 44, by + 15, 40, 40, { symScale: .6 }));
    txt(ctx, t(hh.key + '.name'), bx + 152, by + 26, { size: 13, color: '#f2f8ff', align: 'left', letter: .2 });
    txt(ctx, t(hh.key + '.fx'), bx + 152, by + 46, { size: TY.micro, color: 'rgba(190,225,250,0.8)', align: 'left', letter: .2 });
  });

  /* v2.2.3 — 15 relics, so the shelf reads "owned / pool" instead of the old
     /8 page size, which told players the pool was only eight long. */
  uLabel(t('codex.relics') + '  ' + relics.length + '/' + ITEMS.length, x + 28, y + 434, { size: 12, color: 'rgba(255,225,170,0.95)' });
  const PER = 8, pages = Math.max(1, Math.ceil(ITEMS.length / PER));
  if (CODEX_PG >= pages) CODEX_PG = 0;
  if (pages > 1) {
    uChip('codexPrev', x + w - 176, y + 420, 32, 22, '◀', PAL.steel, () => { CODEX_PG = (CODEX_PG + pages - 1) % pages; }, { size: 11 });
    txt(ctx, (CODEX_PG + 1) + ' / ' + pages, x + w - 128, y + 435, { size: 12, color: 'rgba(255,225,170,0.8)', align: 'center', letter: 1 });
    uChip('codexNext', x + w - 84, y + 420, 32, 22, '▶', PAL.steel, () => { CODEX_PG = (CODEX_PG + 1) % pages; }, { size: 11 });
  }
  ITEMS.slice(CODEX_PG * PER, CODEX_PG * PER + PER).forEach((it, i) => {
    const bx = x + 28 + i * 140, by = y + 444;
    const owned = relics.indexOf(it.id) >= 0;
    ctx.save(); ctx.globalAlpha = owned ? 1 : .55;
    panel(ctx, bx, by, 132, 74, { r: 8, stroke: rgba(RAR_COL[it.rar], owned ? .8 : .3) });
    iconIn(ctx, it.id, bx + 26, by + 30, 40);
    txt(ctx, itemName(it), bx + 48, by + 24, { size: 12, color: '#eaf5ff', align: 'left', letter: 0 });
    txt(ctx, t('rar.' + it.rar.toLowerCase()), bx + 48, by + 42, { size: 12, color: RAR_COL[it.rar], align: 'left', letter: .4 });
    txt(ctx, owned ? t('codex.owned') : fmt(it.price) + 'g', bx + 48, by + 60, { size: 12, color: owned ? PAL.em : PAL.goldHi, align: 'left', letter: .4 });
    ctx.restore();
  });
  ctx.restore();
}

function uTooltip() {
  if (!UI.tip) return;
  const tip = UI.tip;
  let title = '', lines = [], col = PAL.gold;
  if (tip.sym) {
    const d = SYM[tip.sym];
    title = symLabel(tip.sym); col = d.color;
    lines = [t(d.role), t('sympow', { n: d.power.toFixed(2) })];
  } else if (tip.relic) {
    const it = ITEMS.find(i => i.id === tip.relic);
    title = itemName(it); col = RAR_COL[it.rar];
    lines = [t(ITEM_DESC[it.id])];
  } else if (tip.hero) {
    const d = DEF[tip.hero];
    title = d.name; col = PAL.cyan;
    lines = [t(d.role) + ' · ' + t('tag.' + d.id), uCharLine(CREW.find(cc => cc.id === tip.hero) || CREW[0])];
  }
  const w = 250, lh = 17, h = 34 + lines.length * lh;
  let x = Math.min(W - w - 8, tip.x + 12), y = Math.min(H - h - 8, Math.max(8, tip.y - h / 2));
  ctx.save();
  ctx.globalAlpha = 0.98;
  panel(ctx, x, y, w, h, { r: 8, stroke: rgba(col, .8), glow: rgba(col, .4), shadowBlur: 20 });
  txt(ctx, title, x + 12, y + 20, { size: 14, color: col, align: 'left', letter: .6 });
  lines.forEach((l, i) => wrapText(l, x + 12, y + 38 + i * lh, w - 24, lh, 11.5, { color: 'rgba(210,232,250,0.9)', maxLines: 2 }));
  ctx.restore();
}

/* ------------------------------------------------------------ title */
function drawDeskTitle() {
  drawBackground(ctx, 'bg_arcade', T, { zoom: 1.06, dim: .54 });
  dust(ctx, T, 40, .8);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, 560, 300, 420, 'rgba(40,170,255,0.10)', .9);
  glowDisc(ctx, 1000, 520, 320, 'rgba(255,150,50,0.10)', .9);
  ctx.restore();

  logoText('CHEAT REEL', 640, 132, 78, { letter: 3 });
  neonText(ctx, t('brand.sub'), 640, 190, { size: 15, color: PAL.cyanHi, glow: PAL.cyan, blur: 14, letter: ls(6) });
  neonText(ctx, t('brand.genre'), 640, 214, { size: 13, color: 'rgba(200,232,255,0.85)', align: 'center', letter: ls(1.6) });
  hairline(ctx, 440, 232, 400, 'rgba(120,200,255,0.25)');

  const hasSave = !!localStorage.getItem(RUN_KEY);
  if (DEMO) {
    /* v2.2.1 — free demo stamp */
    pill(ctx, 18, 12, 150, 24, t('demo.badge'), PAL.gold, { size: TY.micro, color: PAL.goldHi, sa: .55, letter: ls(1.6) });
  }
  uChip('t_lang', 1198, 10, 64, 32, LANG.toUpperCase(), PAL.violet, () => gotoOptions('title'), { size: 12 });
  const items = [{ id: 'new', label: t('menu.new'), act: () => gotoArmory('run'), primary: true }];
  if (hasSave) items.push({ id: 'continue', label: t('menu.continue', { n: saveWave() }), act: continueRun });
  items.push({ id: 'armory', label: t('menu.armory'), act: () => gotoArmory('view') });
  items.push({ id: 'codexbtn', label: t('menu.codex'), act: () => { UI.codex = true; } });
  items.push({ id: 'options', label: t('menu.options'), act: () => gotoOptions('title') });
  let by = 256;
  items.forEach(it => {
    btn(it.id, 200, by, 300, 46, it.label, { primary: it.primary, size: 15, letter: ls(2.6), onClick: it.act });
    by += 54;
  });
  txt(ctx, t('menu.hint'), 200, by + 12, { size: TY.micro, color: 'rgba(160,205,240,0.7)', align: 'left', letter: ls(1.8) });

  const xs = [742, 878, 1010, 1140], hs = [300, 276, 288, 308];
  CREW.forEach((c, i) => {
    const d = DEF[c.id];
    stand(d.key, xs[i], 722, hs[i], { col: heroColor(c), aura: heroAura(c), glow: .26, alpha: .98 });
  });
  uFooter([['SPACE', t('menu.new')], ['C', t('menu.codex')]], t('brand.ver'));
}

/* ------------------------------------------------------------ armory */
function drawDeskArmory() {
  drawBackground(ctx, 'bg_arcade', T, { zoom: 1.06, dim: .64 });
  dust(ctx, T, 22, .5);
  uHeader(t('armory.title').toUpperCase(), { noStats: true, noPause: true });
  txt(ctx, t('armory.title'), 26, 98, { size: 30, color: '#f2f8ff', glow: PAL.cyan, blur: 12, align: 'left', letter: ls(2) });
  txt(ctx, t('armory.sub'), 26, 122, { size: TY.body, color: 'rgba(170,215,245,0.85)', align: 'left', letter: ls(1.2) });

  CREW.forEach((c, i) => {
    const d = DEF[c.id];
    const y = 142 + i * 100;
    const hov = hovered('crew' + i);
    const sel = i === ARMORY.sel;
    ctx.save(); rrPath(ctx, 24, y, 250, 92, 9);
    ctx.fillStyle = sel ? 'rgba(22,42,66,0.96)' : 'rgba(10,20,36,0.9)'; ctx.fill();
    ctx.strokeStyle = sel ? heroColor(c) : hov ? 'rgba(130,200,240,0.6)' : 'rgba(90,150,200,0.24)';
    ctx.lineWidth = sel ? 1.8 : 1;
    if (sel) { ctx.shadowColor = heroColor(c); ctx.shadowBlur = 14; }
    ctx.stroke(); ctx.restore();
    ctx.save(); rrPath(ctx, 30, y + 5, 68, 82, 6); ctx.clip();
    ctx.fillStyle = 'rgba(4,9,18,0.9)'; ctx.fillRect(30, y + 5, 68, 82);
    glowDisc(ctx, 64, y + 46, 46, heroAura(c), .3);
    drawFaceCrop(d.key, 30, y + 5, 68, 82, d.face, { span: 0.3, anchorY: 0.44 });
    ctx.restore();
    fitText(ctx, d.name, 108, y + 24, 156, { size: 15, color: '#eaf5ff', glow: heroColor(c), blur: 8, align: 'left', letter: .4 });
    txt(ctx, t(d.role), 108, y + 42, { size: TY.micro, color: heroColor(c), align: 'left', letter: ls(1) });
    fitText(ctx, uCharLine(c), 108, y + 62, 156, { size: 12, color: 'rgba(180,215,245,0.8)', align: 'left', letter: 0 });
    txt(ctx, i === 3 ? t('armory.house') : t('armory.active'), 108, y + 80, { size: 12, color: 'rgba(160,200,235,0.6)', align: 'left', letter: .8 });
    hot('crew' + i, 24, y, 250, 92, () => { ARMORY.sel = i; sfx('click', .5); });
  });

  const c = CREW[ARMORY.sel], d = DEF[c.id];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, 540, 400, 220, heroAura(c), .16);
  for (let i = 0; i < 3; i++) {
    const rr = 120 + i * 30 + Math.sin(T * 1.2 + i) * 5;
    ctx.strokeStyle = rgba(heroAura(c), .14 - i * .03); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(540, 660, rr, rr * .18, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
  stand(d.key, 540, 690, 430, { col: heroColor(c), aura: heroAura(c), glow: .3 });
  drawHeadgear(c, 540, 690, 430, d);
  drawSash(c, 540, 690, 430);
  txt(ctx, d.name, 540, 108, { size: 22, color: '#f2f8ff', glow: heroColor(c), blur: 14, align: 'center', letter: ls(1.6) });
  txt(ctx, t(d.role) + ' · ' + t('tag.' + c.id), 540, 130, { size: TY.micro, color: heroColor(c), align: 'center', letter: ls(1) });
  if (d.house) wrapText(t('armory.velvet'), 540, 600, 300, 15, 12, { color: 'rgba(200,225,248,0.85)', align: 'center', maxLines: 2 });

  const px = 700, pw = 556;
  panel(ctx, px, 88, pw, 512, { r: 10, stroke: 'rgba(110,175,225,0.3)' });
  uLabel(t('armory.palette'), px + 18, 112, { size: 12 });
  PALETTES.forEach((p, i) => {
    const bx = px + 18 + i * 82, by = 120;
    const sel = c.palette === i;
    ctx.save(); rrPath(ctx, bx, by, 72, 40, 6);
    ctx.fillStyle = vGrad(ctx, 0, by, 0, 40, [[0, rgba(p.col, .98)], [1, rgba(p.col, .5)]]); ctx.fill();
    ctx.strokeStyle = sel ? '#fff3d4' : 'rgba(120,170,210,0.35)'; ctx.lineWidth = sel ? 2 : 1;
    if (sel) { ctx.shadowColor = p.col; ctx.shadowBlur = 14; }
    ctx.stroke(); ctx.restore();
    txt(ctx, p.name, bx + 36, by + 50, { size: 12, color: sel ? p.col : 'rgba(170,205,235,0.6)', align: 'center', letter: .4 });
    hot('pal' + i, bx, by, 72, 40, () => { c.palette = i; saveCrew(); sfx('click', .55); });
  });

  uLabel(t('armory.aura'), px + 18, 186, { size: 12 });
  AURAS.forEach((a, i) => {
    const y = 196 + i * 34, sel = c.aura === i;
    const ok = auraValid(c, i);
    ctx.save(); rrPath(ctx, px + 18, y, pw - 36, 30, 6);
    ctx.fillStyle = sel ? rgba(a.col, .18) : 'rgba(10,20,34,0.75)'; ctx.fill();
    ctx.strokeStyle = sel ? a.col : 'rgba(90,150,200,0.25)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalAlpha = ok ? 1 : .35; ctx.globalCompositeOperation = 'lighter'; glowDisc(ctx, px + 34, y + 15, 14, a.col, .85); ctx.restore();
    ctx.save(); ctx.globalAlpha = ok ? 1 : .4;
    txt(ctx, t(a.key), px + 50, y + 14, { size: 12, color: '#e6f2ff', align: 'left', letter: .4 });
    txt(ctx, t(a.fx), px + 150, y + 14, { size: 12, color: 'rgba(160,205,235,0.8)', align: 'left', letter: 0 });
    ctx.restore();
    if (!ok) txt(ctx, t('armory.houseonly'), px + pw - 34, y + 15, { size: 11, color: 'rgba(255,140,160,0.9)', align: 'right', letter: .2 });
    else if (sel) txt(ctx, '•', px + pw - 34, y + 15, { size: 12, color: a.col, align: 'center' });
    hot('aura' + i, px + 18, y, pw - 36, 30, () => {
      if (!ok) { sfx('deny', .6); SHOPMSG = { text: t('armory.noaura'), t: 0 }; return; }
      c.aura = i; saveCrew(); SHOPMSG = { text: t('armory.bought'), t: 0 }; sfx('click', .55);
    });
  });

  uLabel(t('armory.skin'), px + 18, 306, { size: 12 });
  SKINS.forEach((s, i) => {
    const col = i % 2, row = (i / 2) | 0;
    const bx = px + 18 + col * 262, by = 316 + row * 36;
    const sel = c.skin === i;
    ctx.save(); rrPath(ctx, bx, by, 250, 30, 6);
    ctx.fillStyle = sel ? 'rgba(37,232,255,0.16)' : 'rgba(10,20,34,0.75)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.cyan : 'rgba(90,150,200,0.25)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    txt(ctx, t(s.key), bx + 12, by + 13, { size: 12, color: '#e6f2ff', align: 'left', letter: .2 });
    txt(ctx, t(s.fx), bx + 130, by + 13, { size: 12, color: 'rgba(160,205,235,0.8)', align: 'left', letter: 0 });
    hot('skin' + i, bx, by, 250, 30, () => { c.skin = i; saveCrew(); SHOPMSG = { text: t('armory.bought'), t: 0 }; sfx('click', .55); });
  });

  const st = crewStats();
  hairline(ctx, px + 18, 404, pw - 36, 'rgba(120,180,235,0.22)');
  uLabel(t('armory.stats'), px + 18, 424, { size: 12, color: PAL.gold });
  fitText(ctx, uCharLine(c), px + 18, 446, pw - 36, { size: 14, color: '#eaf6ff', align: 'left', letter: .2 });
  uLabel(t('armory.squad'), px + 18, 466, { size: 12, color: 'rgba(190,225,250,0.9)' });
  fitText(ctx, uSquadLine(st), px + 86, 466, pw - 104, { size: 13, color: 'rgba(220,240,255,0.9)', align: 'left', letter: .2 });
  txt(ctx, t('armory.honest'), px + 18, 488, { size: 11, color: 'rgba(150,190,225,0.7)', align: 'left', letter: .2 });
  if (SHOPMSG) txt(ctx, SHOPMSG.text, px + 18, 506, { size: 12, color: PAL.goldHi, align: 'left', letter: .2 });

  if (ARMORY.mode === 'run') {
    btn('deploy', px + 18, 534, 250, 50, t('armory.deploy'), { primary: true, size: 16, letter: ls(3.4), onClick: beginFromArmory });
    btn('back', px + 282, 534, 256, 50, t('armory.back'), { size: 13, onClick: () => { SCR = 'title'; } });
  } else {
    btn('back', px + 18, 534, 520, 50, t('common.back'), { size: 13, onClick: () => { SCR = 'title'; } });
  }
  uFooter([['1-4', 'CREW'], ['ESC', t('common.back')]], t('brand.ver'));
}

function drawHeadgear(c, x, floor, h, d) {
  const b = SPR[d.key]; if (!b) return;
  const hd = d.head || { y: .885, w: .13 };
  const hx = x + h * (hd.cx || 0);
  const hy = floor - h * hd.y;
  const hw = h * hd.w;
  const col = heroColor(c);
  ctx.save();
  if (c.skin === 0) {
    /* visor mask across the eyes */
    ctx.fillStyle = 'rgba(8,12,20,0.92)';
    rrPath(ctx, hx - hw * .52, hy - hw * .26, hw * 1.04, hw * .52, hw * .16); ctx.fill();
    ctx.strokeStyle = 'rgba(130,160,190,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = 10;
    ctx.fillRect(hx - hw * .34, hy - hw * .06, hw * .2, hw * .06);
    ctx.fillRect(hx + hw * .14, hy - hw * .06, hw * .2, hw * .06);
    ctx.restore();
  } else if (c.skin === 1) {
    /* horned helm */
    ctx.fillStyle = 'rgba(18,14,24,0.95)';
    ctx.beginPath(); ctx.moveTo(hx - hw * .56, hy - hw * .1); ctx.quadraticCurveTo(hx, hy - hw * .6, hx + hw * .56, hy - hw * .1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(hx - hw * .5, hy - hw * .16); ctx.lineTo(hx - hw * .82, hy - hw * .62); ctx.lineTo(hx - hw * .34, hy - hw * .26); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + hw * .5, hy - hw * .16); ctx.lineTo(hx + hw * .82, hy - hw * .62); ctx.lineTo(hx + hw * .34, hy - hw * .26); ctx.closePath(); ctx.fill();
  } else if (c.skin === 2) {
    /* v2.1 veil — symmetric hood falling from the crown to the shoulders,
       centred on the measured head anchor so it never covers one cheek */
    const veil = ctx.createLinearGradient(hx, hy - hw * .5, hx, hy + hw * 1.7);
    veil.addColorStop(0, rgba(heroAura(c), .42));
    veil.addColorStop(.55, rgba(heroAura(c), .22));
    veil.addColorStop(1, rgba(heroAura(c), .04));
    ctx.fillStyle = veil;
    ctx.beginPath();
    ctx.moveTo(hx, hy - hw * .52);
    ctx.quadraticCurveTo(hx + hw * .62, hy - hw * .30, hx + hw * .58, hy + hw * .35);
    ctx.quadraticCurveTo(hx + hw * .52, hy + hw * 1.35, hx + hw * .22, hy + hw * 1.62);
    ctx.lineTo(hx - hw * .22, hy + hw * 1.62);
    ctx.quadraticCurveTo(hx - hw * .52, hy + hw * 1.35, hx - hw * .58, hy + hw * .35);
    ctx.quadraticCurveTo(hx - hw * .62, hy - hw * .30, hx, hy - hw * .52);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(heroAura(c), .85); ctx.lineWidth = 1.1; ctx.stroke();
    if (b) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35;
      ctx.strokeStyle = rgba(heroAura(c), .5); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx - hw * .3, hy + hw * .2); ctx.quadraticCurveTo(hx, hy + hw * .9, hx + hw * .3, hy + hw * .2); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}
function drawSash(c, x, floor, h) {
  /* house badge — the palette choice is painted on the hero itself */
  const col = heroColor(c);
  const y = floor - h * 0.60;
  const r = h * 0.042;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.25); ctx.lineTo(r, 0); ctx.lineTo(0, r * 1.25); ctx.lineTo(-r, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.45, col); g.addColorStop(1, rgba(col, .55));
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .55;
  ctx.shadowColor = col; ctx.shadowBlur = 18;
  ctx.fillStyle = col; ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------ map */
function drawDeskMap() {
  drawBackground(ctx, 'bg_vault', T, { zoom: 1.05, dim: .64 });
  dust(ctx, T, 20, .45);
  uHeader(t('map.stage').toUpperCase() + ' · NODE ' + S.node);

  panel(ctx, 22, 82, 292, 330, { r: 10 });
  txt(ctx, t('map.title'), 40, 112, { size: 21, color: '#f2f8ff', glow: PAL.cyan, blur: 10, align: 'left', letter: ls(1.4) });
  txt(ctx, t('map.sub', { n: S.node, stage: t('map.stage') }), 40, 136, { size: TY.micro, color: 'rgba(170,210,240,0.8)', align: 'left', letter: ls(1) });
  hairline(ctx, 38, 152, 260);
  uLabel(t('map.status'), 40, 174, { size: 12 });
  txt(ctx, t('common.gold'), 40, 202, { size: 12, color: 'rgba(195,225,250,0.85)', align: 'left', letter: 1 });
  txt(ctx, fmt(S.gold), 296, 202, { size: 17, color: '#ffe6a8', align: 'right' });
  txt(ctx, t('common.hp'), 40, 230, { size: 12, color: 'rgba(195,225,250,0.85)', align: 'left', letter: 1 });
  txt(ctx, Math.round(S.hp) + ' / ' + S.maxhp, 296, 230, { size: 14, color: '#c8ffe6', align: 'right' });
  bar(ctx, 40, 238, 256, 9, S.hp / S.maxhp, S.hp / S.maxhp < .3 ? PAL.crim : PAL.em, { r: 3 });
  uLabel(t('map.relics'), 40, 270, { size: 12 });
  txt(ctx, S.relics.length + ' / ' + ITEMS.length, 296, 270, { size: 12, color: 'rgba(180,215,245,0.8)', align: 'right' });
  ITEMS.filter(it => S.relics.indexOf(it.id) >= 0).forEach((it, i) => {
    const bx = 40 + (i % 4) * 46, by = 280 + ((i / 4) | 0) * 44;
    ctx.save(); rrPath(ctx, bx, by, 40, 40, 5); ctx.fillStyle = 'rgba(8,16,28,0.92)'; ctx.fill();
    ctx.strokeStyle = rgba(RAR_COL[it.rar], .6); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    iconIn(ctx, it.id, bx + 20, by + 20, 32);
  });
  uLabel(t('map.synergy'), 40, 378, { size: 12 });
  [['crimson', PAL.crim], ['storm', PAL.orange], ['gilded', PAL.gold]].forEach(([k, col], i) => {
    pill(ctx, 40 + i * 86, 386, 80, 22, t('hud.syn.' + k) + ' ' + S.syn[k], col, { size: 12 });
  });

  panel(ctx, 992, 82, 266, 120, { r: 10 });
  txt(ctx, t('map.hint'), 1010, 110, { size: TY.body, color: 'rgba(205,232,255,0.9)', align: 'left', letter: ls(.8) });
  txt(ctx, t('map.node.boss') + ' · WAVE ' + LAST_NODE, 1010, 136, { size: 13, color: PAL.gold, align: 'left', letter: ls(.6) });
  txt(ctx, t('brand.ver'), 1010, 178, { size: 12, color: 'rgba(150,190,225,0.6)', align: 'left', letter: 1 });

  MAP_EDGES.forEach(([a, b]) => {
    const na = nodeById(a), nb = nodeById(b);
    const visited = S.visited.indexOf(a) >= 0 && S.visited.indexOf(b) >= 0;
    const can = a === S.node && nextNodes(a).indexOf(b) >= 0 && !(DEMO && b > DEMO_LAST_WAVE);
    ctx.save();
    ctx.lineWidth = can ? 2.4 : visited ? 1.7 : 1;
    ctx.strokeStyle = can ? 'rgba(140,235,255,0.85)' : visited ? 'rgba(255,205,120,0.4)' : 'rgba(100,150,190,0.18)';
    if (can) { ctx.shadowColor = PAL.cyan; ctx.shadowBlur = 10; ctx.setLineDash([7, 7]); ctx.lineDashOffset = -T * 30; }
    ctx.beginPath(); ctx.moveTo(na.x, na.y); ctx.lineTo(nb.x, nb.y); ctx.stroke();
    ctx.restore();
  });

  MAP_NODES.forEach(n => {
    const visited = S.visited.indexOf(n.id) >= 0;
    const locked = DEMO && n.id > DEMO_LAST_WAVE;
    const can = isReachable(n.id) && !locked;
    const cur = n.id === S.node;
    const col = NODE_COL[n.type];
    const hov = hovered('node' + n.id);
    const R = n.id === BOSS_NODE ? 36 : 29;
    ctx.save();
    if (can) { ctx.globalCompositeOperation = 'lighter'; glowDisc(ctx, n.x, n.y, R * 2.6 + Math.sin(T * 2) * 6, col, .28); }
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.arc(n.x, n.y, R, 0, TAU);
    ctx.fillStyle = cur ? rgba(col, .24) : can ? 'rgba(10,22,38,0.96)' : 'rgba(6,12,22,0.92)';
    ctx.fill();
    ctx.strokeStyle = cur ? '#fff3d4' : can ? col : visited ? rgba(col, .45) : 'rgba(95,140,180,0.32)';
    ctx.lineWidth = cur ? 2.8 : can ? 2 : 1.2;
    if (can || cur) { ctx.shadowColor = col; ctx.shadowBlur = 16; }
    ctx.stroke(); ctx.shadowBlur = 0;
    if (hov && can) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(n.x, n.y, R + 7, 0, TAU); ctx.stroke(); }
    ctx.restore();
    drawSymbol(ctx, NODE_SYM[n.type], n.x, n.y, R * 1.1, { alpha: cur || can || visited ? 1 : .35 });
    txt(ctx, t(NODE_LABEL[n.type]), n.x, n.y + R + 17, {
      size: TY.micro, color: cur ? '#fff3d4' : can ? col : 'rgba(160,195,225,0.55)',
      align: 'center', letter: ls(1)
    });
    if (visited && !cur) txt(ctx, '*', n.x - R + 6, n.y - R + 6, { size: 13, color: PAL.gold, align: 'center' });
    /* v2.2.1 — waves 6–11 are the paid game: they stay on the map as a promise,
       dimmed and tagged, and tapping one explains instead of loading it. */
    if (locked) {
      ctx.save();
      ctx.setLineDash([4, 4]); ctx.lineDashOffset = -T * 12;
      ctx.beginPath(); ctx.arc(n.x, n.y, R + 5, 0, TAU);
      ctx.strokeStyle = 'rgba(255,205,120,0.42)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
      /* the tag only rides the node the player can actually reach, so the map
         says where the demo ends without stamping every locked node */
      if (nextNodes(S.node).indexOf(n.id) >= 0) {
        pill(ctx, n.x - 33, n.y + R + 22, 66, 16, t('demo.locked'), PAL.gold, { size: 8.5, color: 'rgba(255,225,170,0.85)', sa: .4, letter: ls(1) });
      }
    }
    if (can) hot('node' + n.id, n.x - R - 6, n.y - R - 6, R * 2 + 12, R * 2 + 12, () => travel(n.id));
    else if (locked) hot('node' + n.id, n.x - R - 6, n.y - R - 6, R * 2 + 12, R * 2 + 12 + 22, () => { demoTapLocked(n.id); });
  });

  const ab = S.abandonArm;
  txt(ctx, ab ? t('map.abandon2') : t('map.abandon'), 40, 600, { size: 12, color: ab ? PAL.crimHi : 'rgba(160,195,230,0.65)', align: 'left', letter: ls(1) });
  hot('abandon', 36, 584, 250, 26, () => {
    if (!S.abandonArm) { S.abandonArm = true; sfx('deny', .4); }
    else { endRun(false); }
  });
  uFooter([['CLICK', t('map.hint')]], 'WAVE ' + S.node + ' / ' + waveTotal());
  if (LOCK_MSG && T < LOCK_MSG.until) {
    const la = clamp((LOCK_MSG.until - T) / 0.5, 0, 1);
    ctx.save(); ctx.globalAlpha = la;
    pill(ctx, 420, 662, 440, 26, LOCK_MSG.text, PAL.gold, { size: 11, color: PAL.goldHi, fill: 'rgba(20,14,6,0.92)', sa: .6, letter: ls(1.4) });
    ctx.restore();
  }
}

/* ------------------------------------------------------------ demo gate */
/* v2.2.1 — the free demo stops at wave 5: this panel sells the rest without
   ever asking the player to pay here.  Gold on black, same neon as the house. */
function drawDeskDemo() {
  const st = S || {};
  const a = clamp((T - DEMO_T0) / 0.45, 0, 1);
  drawBackground(ctx, 'bg_throne', T, { zoom: 1.04, dim: .84 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, 640, 300, 430, 'rgba(255,190,80,0.20)', .9);
  ctx.restore();
  dust(ctx, T, 22, .45);

  const px = 236, py = 56, pw = 808, ph = 604;
  ctx.save(); ctx.globalAlpha = a;
  panel(ctx, px, py, pw, ph, {
    r: 14, stroke: 'rgba(255,205,120,0.55)', glow: 'rgba(255,170,50,0.4)', glowBlur: 26,
    top: 'rgba(20,15,10,0.94)', bot: 'rgba(5,7,12,0.97)'
  });
  brackets(ctx, px + 10, py + 10, pw - 20, ph - 20, 34, 'rgba(255,225,170,0.5)', 1.8);
  ctx.restore();

  neonText(ctx, t('demo.kicker'), 640, py + 36, { size: 11, color: 'rgba(255,222,164,0.85)', glow: 'rgba(255,180,70,0.5)', blur: 8, letter: ls(3.2) });
  neonText(ctx, t('demo.title'), 640, py + 84, {
    font: 'Cinzel', weight: 900, size: 40, color: '#fff4d8', glow: PAL.gold, blur: 34, letter: ls(2.4)
  });
  neonText(ctx, t('demo.sub'), 640, py + 122, { size: 17, color: PAL.goldHi, glow: 'rgba(255,180,70,0.55)', blur: 12, letter: ls(2.6) });
  hairline(ctx, px + 150, py + 144, pw - 300, 'rgba(255,205,120,0.3)');
  txt(ctx, t('demo.stats', { w: DEMO_LAST_WAVE, g: fmt(st.gold || 0), r: (st.relics || []).length }), 640, py + 166, {
    size: 12, color: 'rgba(214,232,250,0.72)', align: 'center', letter: ls(1.2)
  });

  /* 2 × 2 — what the paid build adds */
  panel(ctx, px + 56, py + 186, pw - 112, 204, {
    r: 10, fill: 'rgba(255,205,120,0.045)', stroke: 'rgba(255,205,120,0.20)', inner: null, shadow: false
  });
  const cells = [
    ['01', t('demo.f1'), t('demo.f1.d')],
    ['02', t('demo.f2'), t('demo.f2.d')],
    ['03', t('demo.f3'), t('demo.f3.d')],
    ['04', t('demo.f4'), t('demo.f4.d')]
  ];
  cells.forEach(([num, head, desc], i) => {
    const cx = i % 2 === 0 ? 316 : 676;
    const cy = py + 230 + ((i / 2) | 0) * 86;
    ctx.save();
    ctx.translate(cx - 20, cy - 5); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = PAL.gold; ctx.globalAlpha = .85; ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
    txt(ctx, num, cx + 2, cy, { size: 10, color: 'rgba(255,205,120,0.62)', align: 'left', letter: 1.6 });
    fitText(ctx, head, cx + 26, cy, 300, { size: 16, color: '#f6ead2', align: 'left', letter: ls(1.2) });
    fitText(ctx, desc, cx + 26, cy + 21, 306, { size: 12, color: 'rgba(198,220,242,0.78)', align: 'left', letter: ls(.6), weight: 600 });
  });

  neonText(ctx, t('demo.price'), 640, py + 414, { size: 19, color: '#ffd98a', glow: 'rgba(255,170,40,0.6)', blur: 14, letter: ls(1.6) });
  /* v2.2.2 — the build card sits on the clear screen itself: the player has just
     done the thing they want to post, so the two buttons are right here. */
  btn('demo_save', 402, py + 430, 226, 40, t('share.save'), { size: 12, letter: ls(1.6), onClick: saveCard });
  btn('demo_copy', 652, py + 430, 226, 40, t('share.copy'), { size: 12, letter: ls(1.6), onClick: copyCard });
  btn('demo_again', 420, py + 482, 440, 52, t('demo.play'), { primary: true, size: 16, letter: ls(3), onClick: demoAgain });
  txt(ctx, t('demo.wish'), 640, py + 556, { size: 11.5, color: 'rgba(255,226,176,0.8)', align: 'center', letter: ls(1) });
  btn('demo_title', 540, py + 566, 200, 28, t('demo.titlebtn'), { size: 11, onClick: gotoTitle });
  uFooter(null, t('brand.ver'));
}

/* ------------------------------------------------------------ shop */
function drawDeskShop() {
  drawBackground(ctx, 'bg_vault', T, { zoom: 1.04, dim: .6 });
  dust(ctx, T, 18, .4);
  uHeader(t('shop.title').toUpperCase());
  const vc = S.crew.find(c => DEF[c.id].house) || CREW[3];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, 1150, 470, 280, heroAura(vc), .14);
  ctx.restore();
  stand('velvet', 1150, 700, 400, { col: heroColor(vc), aura: heroAura(vc), glow: .28 });
  panel(ctx, 1004, 74, 252, 92, { r: 10, stroke: 'rgba(255,46,166,0.38)' });
  wrapText(t('shop.sub'), 1018, 100, 224, 18, 13, { color: PAL.magHi, maxLines: 2, align: 'left' });
  txt(ctx, 'VELVET · ' + t('armory.role.velvet'), 1018, 150, { size: 12, color: 'rgba(255,190,225,0.8)', align: 'left', letter: .6 });

  txt(ctx, t('shop.title'), 30, 100, { size: 24, color: '#ffeaf4', glow: PAL.mag, blur: 16, align: 'left', letter: ls(1.6) });
  txt(ctx, t('shop.inspect'), 30, 124, { size: TY.body, color: 'rgba(210,230,248,0.8)', align: 'left', letter: ls(.8) });

  S.shopStock.forEach((slot, i) => {
    const item = ITEMS.find(it => it.id === slot.id);
    const col = i % 2, row = (i / 2) | 0;
    const x = 30 + col * 364, y = 146 + row * 214, w = 344, h = 196;
    uShopCard(x, y, w, h, item, slot, i);
    if (!slot.sold && S.relics.indexOf(item.id) < 0) hot('buy' + i, x, y, w, h, () => buyItem(i));
  });

  panel(ctx, 760, 440, 236, 110, { r: 10 });
  coinFace(ctx, 780, 470, 9, 1);
  txt(ctx, fmt(S.gold), 796, 471, { size: 18, color: PAL.goldHi, align: 'left' });
  txt(ctx, t('shop.gold'), 780, 494, { size: TY.micro, color: C_DIM, align: 'left', letter: .8 });
  txt(ctx, t('shop.stock') + ' ' + S.shopStock.filter(s => !s.sold).length + '/4', 780, 516, { size: 12, color: 'rgba(200,228,250,0.85)', align: 'left', letter: .4 });
  txt(ctx, t('map.relics') + ' ' + S.relics.length + '/' + ITEMS.length, 780, 536, { size: 12, color: 'rgba(200,228,250,0.7)', align: 'left', letter: .4 });

  btn('shopReroll', 30, 600, 300, 48, S.shopRerolled ? t('shop.reroll', { n: 40 }) : t('shop.freereroll'), { size: TY.small, onClick: rerollShop });
  btn('shopLeave', 340, 600, 300, 48, t('shop.leave'), { primary: true, size: 14, letter: ls(1.8), onClick: gotoMap });
  if (SHOPMSG) txt(ctx, SHOPMSG.text, 640, 630, { size: 14, color: PAL.goldHi, align: 'center', letter: ls(.8) });
  uFooter([['CLICK', t('common.buy')], ['ENTER', t('shop.leave')]], t('shop.title').toUpperCase());
}
function uShopCard(x, y, w, h, item, slot, idx) {
  const col = RAR_COL[item.rar];
  const sold = slot.sold || S.relics.indexOf(item.id) >= 0;
  const afford = S.gold >= item.price;
  const hov = hovered('buy' + idx) && !sold;
  ctx.save(); rrPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = vGrad(ctx, 0, y, h, 0, [[0, sold ? 'rgba(8,12,20,0.88)' : 'rgba(13,22,38,0.96)'], [1, 'rgba(4,9,18,0.98)']]);
  ctx.fill();
  ctx.strokeStyle = sold ? 'rgba(80,100,125,0.35)' : hov ? col : rgba(col, .5);
  ctx.lineWidth = hov ? 2 : 1.2;
  if (hov) { ctx.shadowColor = col; ctx.shadowBlur = 16; }
  ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
  ctx.save(); ctx.globalAlpha = sold ? .4 : 1;
  glowDisc(ctx, x + 52, y + 66, 54, col, .25);
  iconIn(ctx, item.id, x + 52, y + 64, 76);
  fitText(ctx, itemName(item), x + 100, y + 30, w - 116, { size: 16, color: '#f2f8ff', glow: col, blur: 8, align: 'left', letter: .5 });
  pill(ctx, x + 100, y + 42, 86, 20, t('rar.' + item.rar.toLowerCase()), col, { size: 12, letter: ls(.4) });
  pill(ctx, x + 194, y + 42, 104, 20, t(ITEM_TAG[item.tag] || 'tag.luck'), col, { size: 12, letter: ls(.4) });
  wrapText(t(ITEM_DESC[item.id]), x + 100, y + 84, w - 122, 17, 13, { color: 'rgba(200,228,250,0.9)', maxLines: 2 });
  /* v2.2 (D5) — what the relic does to the squad's crit multiplier right now */
  const proj = shopProjLine(item);
  if (proj) txt(ctx, proj, x + 100, y + 132, { size: 12.5, color: PAL.violetHi, align: 'left', letter: .3 });
  coinFace(ctx, x + 106, y + h - 28, 9, 1);
  txt(ctx, fmt(item.price), x + 122, y + h - 28, { size: 17, color: afford ? '#ffe6a8' : '#ff8a9a', align: 'left', letter: .3 });
  const bw = 120, bh = 36, bx = x + w - bw - 14, by = y + h - bh - 14;
  ctx.save(); rrPath(ctx, bx, by, bw, bh, 6);
  ctx.fillStyle = sold ? 'rgba(20,26,36,0.9)' : afford ? 'rgba(255,206,120,0.94)' : 'rgba(60,30,40,0.9)';
  ctx.fill();
  ctx.strokeStyle = sold ? 'rgba(90,110,130,0.4)' : afford ? '#fff0c8' : 'rgba(255,90,110,0.5)';
  ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
  txt(ctx, sold ? t('common.sold') : afford ? t('common.buy') : t('shop.cant'),
    bx + bw / 2, by + bh / 2 + .5,
    { size: 12, color: sold ? 'rgba(160,185,205,0.7)' : afford ? '#211302' : '#ffb3c0', align: 'center', letter: ls(1.2) });
  ctx.restore();
  if (sold) {
    ctx.save(); ctx.globalAlpha = .5;
    txt(ctx, t('common.sold'), x + w / 2, y + h / 2, { size: 30, color: PAL.crimHi, align: 'center', letter: 8 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------ altar */
function drawDeskAltar() {
  drawBackground(ctx, 'bg_throne', T, { zoom: 1.05, dim: .66 });
  dust(ctx, T, 22, .5);
  uHeader(t('altar.title').toUpperCase());
  txt(ctx, t('altar.title'), W / 2, 104, { size: 30, color: '#f6f0ff', glow: PAL.violet, blur: 20, align: 'center', letter: ls(3) });
  txt(ctx, t('altar.sub'), W / 2, 130, { size: TY.body, color: 'rgba(215,205,255,0.85)', align: 'center', letter: ls(1.4) });

  const cards = S.altarCards || ['crimson', 'storm', 'gilded'];
  cards.forEach((id, i) => {
    const def = CARD_DEFS.find(c => c.id === id);
    const x = 128 + i * 348, y = 162, w = 300, h = 372;
    const chosen = S.altarChosen === id;
    const dim = S.altarChosen && !chosen;
    const hov = hovered('card' + id) && !S.altarChosen;
    ctx.save(); ctx.globalAlpha = dim ? .38 : 1;
    rrPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = vGrad(ctx, 0, y, h, 0, [[0, chosen ? rgba(def.col, .3) : 'rgba(14,18,34,0.97)'], [1, 'rgba(4,8,16,0.98)']]);
    ctx.fill();
    ctx.strokeStyle = chosen || hov ? def.col : rgba(def.col, .45);
    ctx.lineWidth = chosen ? 2.6 : hov ? 2 : 1.2;
    if (chosen || hov) { ctx.shadowColor = def.col; ctx.shadowBlur = 24; }
    ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
    brackets(ctx, x + 8, y + 8, w - 16, h - 16, 22, rgba(def.col, .7), 1.6, dim ? .3 : 1);
    ctx.save(); ctx.globalAlpha = dim ? .38 : 1;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glowDisc(ctx, x + w / 2, y + 96, 90, def.col, .3);
    ctx.strokeStyle = rgba(def.col, .55); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x + w / 2, y + 96, 54 + Math.sin(T * 1.6 + i) * 3, 0, TAU); ctx.stroke();
    ctx.restore();
    drawSymbol(ctx, def.sym, x + w / 2, y + 96, 92, { glowBlur: 12 });
    txt(ctx, t(def.name), x + w / 2, y + 190, { size: 18, color: '#f6f0ff', align: 'center', letter: ls(1.2) });
    txt(ctx, t('altar.lv', { n: S.syn[id] }), x + w / 2, y + 214, { size: 12, color: def.col, align: 'center', letter: 1 });
    wrapText(t(def.fx), x + w / 2, y + 242, w - 48, 20, 14, { color: 'rgba(222,230,252,0.95)', align: 'center', maxLines: 3 });
    ctx.restore();
    if (!S.altarChosen) {
      btn('pick' + id, x + 34, y + h - 66, w - 68, 44, t('altar.choose'), { primary: hov, size: 13, letter: ls(1.4) });
      hot('pick' + id, x + 34, y + h - 66, w - 68, 44, () => pickPact(id));
    }
  });

  uLabel(t('altar.build'), 260, 566, { size: 12 });
  [['crimson', PAL.crim], ['storm', PAL.orange], ['gilded', PAL.gold]].forEach(([k, col], i) => {
    const px = 260 + i * 210;
    txt(ctx, t('hud.syn.' + k), px, 590, { size: 12, color: col, align: 'left', letter: .6 });
    for (let j = 0; j < 5; j++) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = j < S.syn[k] ? col : 'rgba(110,130,160,0.3)';
      ctx.beginPath(); ctx.arc(px + 94 + j * 14, 586, 4, 0, TAU); ctx.fill(); ctx.restore();
    }
  });
  if (S.altarChosen) {
    const def = CARD_DEFS.find(c => c.id === S.altarChosen);
    txt(ctx, t('altar.chosen', { name: t(def.name) }), W / 2, 620, { size: 15, color: def.col, align: 'center', letter: ls(1) });
    btn('altarGo', 490, 636, 300, 44, t('altar.continue'), { primary: true, size: 13, letter: ls(1.6), onClick: gotoMap });
  }
  uFooter([['1-3', t('altar.choose')], ['ESC', t('common.back')]], t('brand.ver'));
}

/* ------------------------------------------------------------ options */
function drawDeskOptions() {
  drawBackground(ctx, 'bg_arcade', T, { zoom: 1.05, dim: .72 });
  uHeader(t('options.title').toUpperCase(), { noStats: true, noPause: true });
  txt(ctx, t('options.title'), 48, 104, { size: 30, color: '#f6fbff', glow: PAL.cyan, blur: 18, align: 'left', letter: ls(2.4) });
  txt(ctx, t('options.hint'), 48, 128, { size: TY.micro, color: 'rgba(170,210,245,0.75)', align: 'left', letter: ls(1.2) });

  panel(ctx, 40, 146, 600, 490, { r: 12 });
  uLabel(t('options.language'), 60, 176, { size: 12, color: PAL.gold });
  LANGS.forEach((lg, i) => {
    const bx = 60 + i * 142, by = 186, bw = 132, bh = 38;
    const sel = LANG === lg;
    ctx.save(); rrPath(ctx, bx, by, bw, bh, 6);
    ctx.fillStyle = sel ? 'rgba(37,232,255,0.2)' : 'rgba(10,20,34,0.88)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.cyan : 'rgba(95,155,205,0.35)'; ctx.lineWidth = sel ? 1.8 : 1;
    if (sel) { ctx.shadowColor = PAL.cyan; ctx.shadowBlur = 14; }
    ctx.stroke(); ctx.restore();
    txt(ctx, LANG_LABEL[lg], bx + bw / 2, by + 19, { size: 14, color: sel ? '#eafcff' : 'rgba(210,235,252,0.85)', align: 'center', letter: .3 });
    hot('lang' + lg, bx, by, bw, bh, () => { applyLang(lg); sfx('click', .7); saveOpts(); });
  });
  txt(ctx, t('options.lang.hint'), 60, 242, { size: 12, color: 'rgba(160,200,235,0.7)', align: 'left', letter: .4 });
  hairline(ctx, 60, 258, 560);

  uSlider('crt', 60, 282, 380, OPT.crt, t('options.crt'), PAL.cyan);
  uSlider('bgm', 60, 340, 380, OPT.bgm, t('options.bgm'), PAL.gold);
  uSlider('sfx', 60, 398, 380, OPT.sfx, t('options.sfx'), PAL.mag);
  /* v2.1 — toggles moved inside the left panel (the preview panel used to be
     painted over them, leaving two empty switches) */
  uToggle('shake', 60, 438, 240, t('options.shake'), OPT.shake, v => { OPT.shake = v; });
  if (HAPTIC_OK) uToggle('haptic', 320, 438, 240, t('options.haptic'), OPT.haptic, v => { OPT.haptic = v; if (v) vibrate(20); });
  else txt(ctx, t('options.haptic.off'), 320, 458, { size: 12, color: 'rgba(160,200,235,0.55)', align: 'left', letter: .2 });

  /* v2.2 — presentation controls the store reviews asked for: cut-ins on three
     levels, a global animation speed, and the timing overlay for QA. */
  uLabel(t('options.fx'), 60, 486, { size: 12, color: PAL.gold });
  FX_LEVELS.forEach((lv, i) => {
    const bx = 60 + i * 88, by = 496, bw = 80, bh = 30;
    const sel = (OPT.fx || 'full') === lv;
    ctx.save(); rrPath(ctx, bx, by, bw, bh, 5);
    ctx.fillStyle = sel ? 'rgba(255,205,120,0.22)' : 'rgba(10,20,34,0.85)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.gold : 'rgba(95,155,205,0.35)'; ctx.lineWidth = sel ? 1.8 : 1; ctx.stroke(); ctx.restore();
    txt(ctx, t('options.fx.' + lv), bx + bw / 2, by + 15, { size: 12, color: sel ? PAL.goldHi : 'rgba(205,232,252,0.8)', align: 'center', letter: .4 });
    hot('fx' + lv, bx, by, bw, bh, () => { OPT.fx = lv; saveOpts(); sfx('click', .6); });
  });
  uLabel(t('options.anim'), 332, 486, { size: 12, color: PAL.gold });
  [1, 1.5].forEach((v, i) => {
    const bx = 332 + i * 66, by = 496, bw = 60, bh = 30;
    const sel = (OPT.anim || 1) === v;
    ctx.save(); rrPath(ctx, bx, by, bw, bh, 5);
    ctx.fillStyle = sel ? 'rgba(37,232,255,0.18)' : 'rgba(10,20,34,0.85)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.cyan : 'rgba(95,155,205,0.35)'; ctx.lineWidth = sel ? 1.8 : 1; ctx.stroke(); ctx.restore();
    txt(ctx, '×' + (v === 1 ? '1' : '1.5'), bx + bw / 2, by + 15, { size: 12, color: sel ? '#eafcff' : 'rgba(205,232,252,0.8)', align: 'center', letter: .4 });
    hot('anim' + v, bx, by, bw, bh, () => { OPT.anim = v; saveOpts(); sfx('click', .6); });
  });
  uToggle('tele', 472, 496, 168, t('options.tele'), OPT.tele, v => { OPT.tele = v; }, 11.5);

  btn('erase', 60, 540, 176, 36, t('options.erase'), { size: 12, letter: ls(.6), onClick: () => { clearRun(); SHOPMSG = { text: t('options.erased'), t: 0 }; sfx('deny', .6); } });
  btn('opttut', 246, 540, 130, 36, t('options.tut'), { size: 12, onClick: () => gotoTutorial('menu') });
  if (SHOPMSG) txt(ctx, SHOPMSG.text, 388, 562, { size: 12, color: PAL.goldHi, align: 'left', letter: .4 });
  btn('optBack', 60, 588, 240, 40, t('options.back'), { primary: true, size: 13, letter: ls(2.4), onClick: () => { SCR = OPT_BACK === 'battle' ? 'battle' : OPT_BACK === 'runmap' ? 'map' : 'title'; if (SCR === 'battle' && S) S.paused = true; } });

  panel(ctx, 664, 146, 576, 490, { r: 12, stroke: 'rgba(255,205,120,0.3)' });
  uLabel(t('options.preview'), 684, 176, { size: 12, color: 'rgba(255,225,170,0.9)' });
  const px = 684, py = 190, pw = 536, ph = 330;
  ctx.save(); rrPath(ctx, px, py, pw, ph, 10); ctx.clip();
  ctx.fillStyle = '#060b16'; ctx.fillRect(px, py, pw, ph);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, px + pw / 2, py + 110, 220, 'rgba(40,170,255,0.14)', .9);
  ctx.restore();
  neonText(ctx, 'CHEAT REEL', px + pw / 2, py + 64, { font: 'Cinzel', weight: 900, size: 30, color: '#ffe8b4', glow: 'rgba(255,180,70,0.9)', blur: 22, letter: 1.6 });
  neonText(ctx, t('brand.sub'), px + pw / 2, py + 92, { size: 12, color: PAL.cyanHi, glow: PAL.cyan, blur: 10, letter: ls(3) });
  txt(ctx, t('options.fonthint'), px + pw / 2, py + 126, { size: 20, color: '#dff2ff', align: 'center', letter: .6 });
  for (let c = 0; c < 3; c++) {
    const bs = 62, bx = px + 172 + c * 72, by = py + 152;
    drawSymbolTile(ctx, ['sword', 'seven', 'star'][c], bx, by, bs, bs, { symScale: .6 });
  }
  txt(ctx, t('hud.rig') + ' · ' + t('hud.next') + ' · ' + t('hud.nudge'), px + pw / 2, py + 244, { size: 13, color: 'rgba(190,228,255,0.8)', align: 'center', letter: ls(1) });
  txt(ctx, t('common.buy') + ' · ' + t('common.sold') + ' · ' + t('armory.deploy'), px + pw / 2, py + 268, { size: 12, color: 'rgba(190,228,255,0.6)', align: 'center', letter: ls(.8) });
  if (scanPat) {
    ctx.globalAlpha = clamp(OPT.crt, 0, 1) * .5;
    ctx.fillStyle = ctx.createPattern(scanPat, 'repeat'); ctx.fillRect(px, py, pw, ph);
    ctx.globalAlpha = 1;
  }
  const vgp = ctx.createRadialGradient(px + pw / 2, py + ph / 2, ph * .3, px + pw / 2, py + ph / 2, pw * .6);
  vgp.addColorStop(0, 'rgba(0,0,0,0)'); vgp.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vgp; ctx.fillRect(px, py, pw, ph);
  ctx.restore();
  txt(ctx, 'OFL: Cinzel · Rajdhani · Noto Sans', 684, 600, { size: 12, color: 'rgba(150,190,225,0.55)', align: 'left', letter: .2 });
  uFooter([['ESC', t('common.back')]], t('brand.ver'));
}
function uSlider(id, x, y, w, val, label, color, fs) {
  fs = fs || 13;
  txt(ctx, label, x, y, { size: fs, color: 'rgba(210,235,255,0.92)', align: 'left', letter: ls(1) });
  txt(ctx, Math.round(val * 100) + '%', x + w, y, { size: fs, color: color || '#ffe6a8', align: 'right' });
  const th = Math.max(6, fs * 0.5);
  const ty = y + fs * 0.95;
  ctx.save();
  rrPath(ctx, x, ty, w, th, th / 2); ctx.fillStyle = 'rgba(8,16,28,0.95)'; ctx.fill();
  rrPath(ctx, x, ty, w * val, th, th / 2);
  ctx.fillStyle = hGrad(ctx, x, 0, w, 0, [[0, rgba(color, .55)], [1, color]]);
  ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.fill();
  ctx.restore();
  const hx = x + w * val;
  const kr = Math.max(7, fs * 0.62);
  ctx.save();
  ctx.fillStyle = '#0b1220'; ctx.strokeStyle = color; ctx.lineWidth = 1.8;
  ctx.shadowColor = color; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(hx, ty + th / 2, kr, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.restore();
  const set = (px) => {
    const v = clamp((px - x) / w, 0, 1);
    if (id === 'crt' || id === 'pcrt') OPT.crt = v;
    if (id === 'bgm' || id === 'pbgm') { OPT.bgm = v; applyAudio(); }
    if (id === 'sfx' || id === 'psfx') OPT.sfx = v;
    saveOpts();
  };
  const hotH = Math.max(fs * 2.4, 44 / PXS);
  hot(id, x, ty + th / 2 - hotH / 2, w, hotH, () => { }, { slider: set });
}
function uToggle(id, x, y, w, label, val, set, fs) {
  fs = fs || 13;
  txt(ctx, label, x, y + fs * 0.6, { size: fs, color: 'rgba(210,235,255,0.92)', align: 'left', letter: ls(.8) });
  const sw = Math.max(62, fs * 4.6), sh = Math.max(28, fs * 2.2);
  const sx = x + w - sw, sy = y - (sh - fs * 1.6) / 2;
  ctx.save(); rrPath(ctx, sx, sy, sw, sh, sh / 2);
  ctx.fillStyle = val ? 'rgba(20,70,58,0.92)' : 'rgba(12,20,32,0.95)'; ctx.fill();
  ctx.strokeStyle = val ? 'rgba(70,235,170,0.8)' : 'rgba(90,140,190,0.4)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  const kr = sh * 0.34;
  ctx.save(); ctx.fillStyle = val ? '#c9ffe4' : 'rgba(160,195,225,0.75)';
  ctx.shadowColor = val ? PAL.em : 'transparent'; ctx.shadowBlur = val ? 10 : 0;
  ctx.beginPath(); ctx.arc(val ? sx + sw - sh / 2 : sx + sh / 2, sy + sh / 2, kr, 0, TAU); ctx.fill(); ctx.restore();
  const hotH = Math.max(sh, 44 / PXS);
  hot(id, sx - 6, sy + sh / 2 - hotH / 2, sw + 12, hotH, () => { set(!val); saveOpts(); sfx('click', .6); });
}

/* ------------------------------------------------------------ end */
function drawDeskEnd() {
  const win = S && S.result === 'victory';
  drawBackground(ctx, win ? 'bg_throne' : 'bg_arcade', T, { zoom: 1.05, dim: .8 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (win) glowDisc(ctx, W / 2, 300, 380, 'rgba(255,200,90,0.22)', .9);
  ctx.restore();
  neonText(ctx, win ? t('end.victory') : t('end.defeat'), W / 2, 240, {
    font: 'Cinzel', weight: 900, size: 46, color: win ? '#fff3d4' : '#ffc2cc',
    glow: win ? PAL.gold : PAL.crim, blur: 30, letter: ls(2.4)
  });
  txt(ctx, win ? t('end.victory.sub') : t('end.defeat.sub', { n: S ? S.node : 1 }), W / 2, 288, {
    size: 15, color: win ? PAL.goldHi : 'rgba(255,185,195,0.9)', align: 'center', letter: ls(1.2)
  });
  if (S) txt(ctx, t('end.stats', { spins: S.statsLine.spins, matches: S.statsLine.matches, nudges: S.statsLine.nudges }), W / 2, 322, {
    size: 13, color: 'rgba(205,230,250,0.75)', align: 'center', letter: .6
  });
  if (S) btn('end_save', 340, 348, 190, 34, t('share.save'), { size: 11, letter: ls(1.2), onClick: saveCard });
  if (S) btn('end_copy', 548, 348, 190, 34, t('share.copy'), { size: 11, letter: ls(1.2), onClick: copyCard });
  btn('endNew', 440, 392, 400, 50, t('end.retry'), { primary: true, size: 15, letter: ls(3), onClick: () => gotoArmory('run') });
  btn('endTitle', 440, 450, 400, 44, t('end.title'), { size: 13, onClick: gotoTitle });
  uFooter(null, t('brand.ver'));
}

/* ------------------------------------------------------------ build card overlay */
/* v2.2.2 — the card, big enough to read before it is posted: the generated
   1080×1350 image on the left, the same text that goes to the clipboard on the
   right, and the two actions plus close. */
function drawCardDesk() {
  const img = S && S.cardImg;
  if (!img) return;
  ctx.save();
  ctx.fillStyle = '#02040a'; ctx.fillRect(0, 0, W, H);
  const ch = 560, cw = ch * 1080 / 1350;
  const cx0 = 74, cy0 = 80;
  ctx.save();
  ctx.shadowColor = 'rgba(255,180,60,0.45)'; ctx.shadowBlur = 46;
  ctx.drawImage(img, cx0, cy0, cw, ch);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,205,120,0.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(cx0, cy0, cw, ch);

  const bx = 620, bw = 600;
  neonText(ctx, t('share.title'), bx, 136, { font: 'Cinzel', weight: 900, size: 26, color: '#fff4d8', glow: PAL.gold, blur: 22, align: 'left', letter: ls(2) });
  wrapText(t('share.hint'), bx, 172, bw, 20, 12.5, { color: 'rgba(198,224,248,0.82)', maxLines: 2, align: 'left' });

  /* the clipboard text, line for line */
  panel(ctx, bx - 14, 214, bw + 14, 216, { r: 10, top: 'rgba(10,18,32,0.95)', bot: 'rgba(4,8,16,0.96)', stroke: 'rgba(120,180,235,0.28)', shadow: false });
  const lines = summaryText(S).split('\n');
  lines.forEach((ln, i) => {
    wrapText(ln, bx, 240 + i * 30, bw - 16, 17, 12, { color: i === 0 ? PAL.goldHi : 'rgba(210,232,252,0.9)', maxLines: 1, align: 'left' });
  });

  btn('card_save', bx - 14, 456, 296, 54, t('share.save'), { primary: true, size: 14, letter: ls(2), onClick: saveCard });
  btn('card_copy', bx + 294, 456, 292, 54, t('share.copy'), { size: 14, letter: ls(2), onClick: copyCard });
  btn('card_close', bx - 14, 524, 600, 42, t('share.close'), { size: 12, onClick: closeCard });
  if (SHARE_MSG) txt(ctx, SHARE_MSG.text, bx + bw / 2 - 7, 594, { size: 12.5, color: PAL.goldHi, align: 'center', letter: .6 });
  ctx.restore();
}

/* v2.2.2 — one-line confirmation for the build card actions, on every screen */
function uShareToast() {
  if (!SHARE_MSG) return;
  const phone = MODE === 'phone';
  const P = (n) => n / PXS;
  const w = phone ? W - P(40) : 460;
  const h = phone ? P(44) : 44;
  const x = phone ? P(20) : (W - w) / 2;
  const y = phone ? H - P(150) : H - 88;
  const a = clamp(Math.min(SHARE_MSG.t / 0.2, (3.2 - SHARE_MSG.t) / 0.4), 0, 1);
  ctx.save(); ctx.globalAlpha = a;
  panel(ctx, x, y, w, h, { r: 8, top: 'rgba(20,16,6,0.95)', bot: 'rgba(8,6,2,0.96)', stroke: 'rgba(255,205,120,0.6)', shadow: false });
  txt(ctx, SHARE_MSG.text, x + w / 2, y + h / 2 + 1, { size: phone ? P(11) : 12.5, color: PAL.goldHi, align: 'center', letter: .4 });
  ctx.restore();
}

/* ==================================================================
   v2.2 — cinematic cut-in (desktop)
   A single sliding stage panel on the right: 26% × 68% at 1280×720, clear of
   the 3×3 cabinet (x 15–62%), entering from +120 px with ease-out cubic and
   leaving with ease-in cubic.  It never takes input.
   ================================================================== */
function cinePhases(c) {
  const tIn = clamp(c.t / Math.max(0.001, c.enter), 0, 1);
  const tOut = clamp((c.t - (c.dur - c.exit)) / Math.max(0.001, c.exit), 0, 1);
  return { tIn, tOut };
}
function drawCineArt(key, x, y, w, h, o) {
  o = o || {};
  const s = SPR[key];
  if (!s) return;
  const k = Math.max(w / s.w, h / s.h) * (o.zoom || 1);
  const dw = s.w * k, dh = s.h * k;
  const dx = x + (w - dw) * (o.cx === undefined ? 0.5 : o.cx);
  const dy = y + (h - dh) * (o.cy === undefined ? 0.42 : o.cy);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(s.img, dx, dy, dw, dh);
  /* colour grade: cool shadow at the left, warm rim at the right */
  const lg = ctx.createLinearGradient(x, 0, x + w, 0);
  lg.addColorStop(0, 'rgba(4,8,18,0.55)');
  lg.addColorStop(0.55, 'rgba(4,8,18,0.06)');
  lg.addColorStop(1, 'rgba(120,60,10,0.16)');
  ctx.fillStyle = lg; ctx.fillRect(x, y, w, h);
  const vg = ctx.createRadialGradient(x + w * 0.5, y + h * 0.42, h * 0.15, x + w * 0.5, y + h * 0.45, h * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
  if (scanPat) {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = ctx.createPattern(scanPat, 'repeat');
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
  }
  /* speed streaks read as camera motion */
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const yy = y + h * (0.12 + i * 0.18) + Math.sin(T * 3 + i) * 3;
    ctx.strokeStyle = 'rgba(255,240,200,' + (0.05 + (i % 2) * 0.05) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}
function cineTagText(c) {
  if (c.cat === 'phase') return t('battle.phase', { n: c.phase });
  return t('cine.' + c.cat + '.tag');
}
function drawCineDesk() {
  const c = S && S.cine;
  if (!c) return;
  const { tIn, tOut } = cinePhases(c);
  const a = Math.min(tIn, 1 - tOut);
  if (a <= 0.001) return;
  const slideIn = (1 - easeOut(tIn)) * 120;
  const slideOut = easeInPow(tOut, 3) * 120;
  const pw = Math.round(W * 0.26);
  const ph = Math.round(H * 0.68);
  const px = W - pw + slideIn + slideOut;
  const py = Math.round((H - ph) / 2);
  ctx.save();
  ctx.globalAlpha = a;
  /* the reels stay readable: only a 40% dim behind the stage */
  ctx.fillStyle = 'rgba(2,4,10,0.40)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, px, py, pw, ph, { r: 6, stroke: 'rgba(255,205,120,0.75)', glow: 'rgba(255,170,50,0.5)', glowBlur: 22, inner: 'rgba(255,255,255,0.07)' });
  drawCineArt(CINE_ART[c.who], px + 2, py + 2, pw - 4, ph - 4, { zoom: 1.0, cx: 0.5, cy: 0.38 });
  /* text plate */
  const plateH = Math.round(ph * 0.34);
  const plateY = py + ph - plateH;
  const pg = ctx.createLinearGradient(0, plateY - 26, 0, plateY + plateH);
  pg.addColorStop(0, 'rgba(3,6,13,0)');
  pg.addColorStop(0.35, 'rgba(3,6,13,0.86)');
  pg.addColorStop(1, 'rgba(3,6,13,0.97)');
  ctx.fillStyle = pg; ctx.fillRect(px + 2, plateY - 26, pw - 4, plateH + 24);
  const ix = px + 18, iw = pw - 36;
  const nameMap = { knight: DEF.knight.name, jester: DEF.jester.name, oracle: DEF.oracle.name, warden: t('enemy.warden'), duelist: t('role.elite') };
  txt(ctx, cineTagText(c), ix, plateY + 12, { size: 11, color: PAL.goldHi, align: 'left', letter: 2.4 });
  neonText(ctx, nameMap[c.who] || '', ix, plateY + 42,
    { font: 'Cinzel', weight: 900, size: 21, color: '#fff6e2', glow: PAL.gold, blur: 14, align: 'left', letter: 1.2 });
  hairline(ctx, ix, plateY + 56, iw, 'rgba(255,205,120,0.45)');
  if (c.line) wrapText(c.line, ix, plateY + 80, iw, 21, 17, { color: '#eaf6ff', maxLines: 2, weight: 600 });
  brackets(ctx, px + 6, py + 6, pw - 12, ph - 12, 18, 'rgba(255,225,170,0.55)', 1.4, 1);
  ctx.restore();
}
function easeInPow(t, p) { return Math.pow(clamp(t, 0, 1), p); }

/* ------------------------------------------------------------------ telemetry */
function drawTelemetry() {
  if (!OPT.tele || !S) return;
  const b = S.battle;
  const lines = [];
  lines.push(t('tele.aim', { n: Math.max(0, 4.5 - (S.aimT || 0)).toFixed(1) }) + ' · ' + (S.enemyScale || 1).toFixed(2) + '×');
  lines.push(t('tele.nudge', { n: b && b.nudgeAnim ? Math.round(b.nudgeAnim.t / b.nudgeAnim.dur * 140) : 0 }));
  lines.push(t('tele.hi', { n: b ? Math.round(Math.max(0, b.matchOn) / 0.35 * 350) : 0 }));
  lines.push(t('tele.cine', { n: S.cine ? Math.round(S.cine.t * 1000) : 0 }) + ' · ' + CINE_COUNT);
  lines.push(t('tele.combo', { n: (1 + Math.min(2, S.combo * 0.07)).toFixed(2) }));
  const w = 176, h = 14 + lines.length * 13;
  const x = DL.left, y = Math.min(H - 74 - h, 578);
  ctx.save();
  ctx.globalAlpha = 0.92;
  panel(ctx, x, y, w, h, { r: 6, stroke: 'rgba(120,255,220,0.45)', shadowBlur: 6 });
  lines.forEach((l, i) => txt(ctx, l, x + 8, y + 15 + i * 13, { size: 10.5, color: 'rgba(170,255,230,0.9)', align: 'left', letter: .2 }));
  ctx.restore();
}

/* ------------------------------------------------------------------ tutorial */
function drawDeskTutorial() {
  drawBackground(ctx, 'bg_vault', T, { zoom: 1.05, dim: .74 });
  dust(ctx, T, 18, .5);
  uHeader(t('tut.title').toUpperCase(), { noStats: true, noPause: true });
  panel(ctx, 180, 76, 920, 570, { r: 14, stroke: 'rgba(255,205,120,0.5)', glow: 'rgba(255,180,60,0.3)' });
  neonText(ctx, t('tut.title'), 220, 128, { font: 'Cinzel', weight: 900, size: 34, color: '#fff3d4', glow: PAL.gold, blur: 20, align: 'left', letter: 2 });
  wrapText(t('tut.lead'), 220, 166, 700, 20, 15, { color: 'rgba(208,232,252,0.9)', maxLines: 2 });
  const rows = [
    ['tut.s1.t', 'tut.s1.d'],
    ['tut.s2.t', 'tut.s2.d'],
    ['tut.s3.t', 'tut.s3.d']
  ];
  rows.forEach(([tk, dk], i) => {
    const y = 214 + i * 88;
    ctx.save(); rrPath(ctx, 214, y - 6, 852, 76, 10); ctx.fillStyle = 'rgba(10,20,36,0.72)'; ctx.fill();
    ctx.strokeStyle = i === 1 ? 'rgba(255,205,120,0.6)' : 'rgba(90,150,200,0.28)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    txt(ctx, t(tk), 238, y + 20, { size: 14, color: i === 1 ? PAL.goldHi : PAL.cyanHi, align: 'left', letter: 1.2 });
    wrapText(t(dk), 238, y + 42, 812, 17, 12.5, { color: 'rgba(200,228,250,0.9)', maxLines: 2 });
  });
  /* the one picture that matters: reel 3 is pre-set, ▲ rigs it */
  const dx = 232, dy = 486;
  for (let cc = 0; cc < 3; cc++) {
    for (let r = 0; r < 3; r++) {
      const sym = cc === 2 && r === 1 ? 'seven' : (cc === 2 && r === 2 ? 'seven' : ['sword', 'bolt', 'star', 'dice', 'goblet', 'chip'][(cc * 3 + r) % 6]);
      drawSymbolTile(ctx, sym, dx + cc * 46, dy + r * 34, 40, 30, { symScale: .5, pay: r === 1 });
    }
  }
  ctx.save();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.4; ctx.shadowColor = PAL.gold; ctx.shadowBlur = 16;
  rrPath(ctx, dx + 2 * 46 - 2, dy - 2, 44, 102, 6); ctx.stroke();
  ctx.restore();
  txt(ctx, '▲', dx + 2 * 46 + 20, dy + 120, { size: 20, color: PAL.goldHi, align: 'center', glow: PAL.gold, blur: 10 });
  wrapText(t('tut.fxnote'), 420, 512, 500, 18, 12.5, { color: 'rgba(160,200,235,0.8)', maxLines: 2 });
  btn('tutGo', 420, 560, 300, 56, t('tut.go'), { primary: true, size: 16, letter: ls(3), onClick: tutorialGo });
  btn('tutBack', 736, 560, 180, 56, TUT_FROM === 'run' ? t('armory.back') : t('tut.back'), { size: 13, onClick: () => { SCR = TUT_FROM === 'run' ? 'armory' : 'title'; } });
  uFooter([['SPACE', t('tut.go')], ['ESC', t('common.back')]], t('brand.ver'));
}
