/* ==================================================================
   CHEAT REEL v2.0 — phone portrait layout + render dispatch
   logical width is always 720 on phones; every size below is given in
   CSS px and multiplied by P() so it stays >= 12 CSS px on any handset.
   ================================================================== */

function phoneMetrics() {
  return {
    top: Math.round(H * 0.066),
    enemyFloor: Math.round(H * 0.385),
    cabX: 24, cabY: Math.round(H * 0.392), cabW: W - 48, cabH: Math.round(H * 0.335),
    rigY: Math.round(H * 0.392) + Math.round(H * 0.335) + 12,
    nextY: Math.round(H * 0.762), nextH: Math.round(H * 0.080),
    ctrlY: Math.round(H * 0.850), ctrlH: Math.round(H * 0.112)
  };
}

function drawPhoneBattle() {
  const b = S.battle;
  const B = phoneBands();
  const P = B.P;
  const hudH = B.hudH;

  const bgKey = b.kind === 'boss' ? 'bg_throne' : b.kind === 'elite' ? 'bg_vault' : 'bg_arcade';
  drawBackground(ctx, bgKey, T, { zoom: 1.02, dim: .6 });
  dust(ctx, T, 18, .45);

  /* ---- HUD ---- */
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, P(hudH + 10));
  g.addColorStop(0, 'rgba(3,6,13,0.97)'); g.addColorStop(1, 'rgba(3,6,13,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, P(hudH + 10));
  ctx.restore();
  neonText(ctx, 'CHEAT REEL', P(10), P(26), { font: 'Cinzel', weight: 900, size: P(16), color: '#ffe8b4', glow: 'rgba(255,180,70,0.85)', blur: 10, align: 'left', letter: .6 });

  /* every top chip is a 44px thumb target */
  const chipH = P(44), chipY = P(4);
  const pauseW = P(44), codexW = P(72), langW = P(50), cgap = P(6);
  const pauseX = W - P(8) - pauseW;
  const codexX = pauseX - cgap - codexW;
  const langX = codexX - cgap - langW;
  uChip('p_pause', pauseX, chipY, pauseW, chipH, '||', PAL.steel, () => { S.paused = !S.paused; }, { size: P(12) });
  uChip('p_codex', codexX, chipY, codexW, chipH, t('hud.codex'), PAL.violet, () => { UI.codex = !UI.codex; }, { size: P(11) });
  uChip('p_lang', langX, chipY, langW, chipH, LANG.toUpperCase(), PAL.violet, () => gotoOptions('battle'), { size: P(11) });

  const r2 = P(54);
  if (DEMO) {
    /* v2.2.1 — the demo stamp rides the wave pill; the coin and gold shift right
       to make room instead of shrinking the label. */
    pill(ctx, P(10), r2, P(150), P(24), waveLabel(S.node), PAL.cyan, { size: P(11), color: PAL.cyanHi });
    coinFace(ctx, P(170), r2 + P(12), P(8), 1);
    txt(ctx, fmt(S.gold), P(182), r2 + P(13), { size: P(16), color: '#ffe6a8', align: 'left', letter: .2 });
  } else {
    pill(ctx, P(10), r2, P(98), P(24), waveLabel(S.node), PAL.cyan, { size: P(11) });
    coinFace(ctx, P(120), r2 + P(12), P(8), 1);
    txt(ctx, fmt(S.gold), P(132), r2 + P(13), { size: P(16), color: '#ffe6a8', align: 'left', letter: .2 });
  }
  const hpv = clamp(S.hp / S.maxhp, 0, 1);
  txt(ctx, Math.round(S.hp) + '/' + S.maxhp, W - P(10), r2 + P(2), { size: P(10), color: '#c8ffe6', align: 'right', letter: .2 });
  bar(ctx, W - P(10) - P(116), r2 + P(13), P(116), P(10), hpv, hpv < .3 ? PAL.crim : PAL.em, { r: 4 });

  /* ---- enemy stage ---- */
  b.enemies.forEach(e => uEnemyPhone(e, P));

  /* ---- ally bust-up portrait bar (sits above the cabinet) ---- */
  uAllyRowPhone(P);

  /* ---- reels ---- */
  uCabinet(P(12), P(B.cabY), W - P(24), P(B.cabH));

  /* ---- rig ---- */
  const ready = S.nudges > 0;
  const rigv = clamp(S.rig / 100, 0, 1);
  const rigY = P(B.rigY);
  uLabel(t('hud.rig'), P(12), rigY + P(10), { size: P(11), color: ready ? PAL.goldHi : C_LABEL });
  if (S.hintPulse > 0) {
    const a = 0.6 + 0.4 * Math.sin(T * 9);
    txt(ctx, t('battle.tutorial2'), W / 2, rigY + P(10), { size: P(10), color: rgba(PAL.goldHi, a), align: 'center', letter: .2 });
  } else if (S.combo > 0) {
    txt(ctx, t('hud.combo', { n: S.combo }) + ' ' + t('hud.combobonus', { n: Math.round(Math.min(2, S.combo * 0.07) * 100) }), W / 2, rigY + P(10), { size: P(11), color: PAL.goldHi, align: 'center', letter: .4 });
  } else {
    txt(ctx, t('hud.combo', { n: S.combo }), W / 2, rigY + P(10), { size: P(11), color: 'rgba(160,195,225,0.45)', align: 'center', letter: .4 });
  }
  txt(ctx, ready ? t('hud.rig.ready') + '  ×' + S.nudges : Math.round(S.rig) + '%', W - P(12), rigY + P(10), { size: P(11), color: ready ? PAL.goldHi : C_LABEL, align: 'right', letter: .4 });
  if (S.badge) {
    const bk = S.badge.t / S.badge.life;
    ctx.save(); ctx.globalAlpha = 1 - bk * bk;
    txt(ctx, S.badge.text, W - P(46), rigY - P(2) - bk * P(8), { size: P(14), color: PAL.goldHi, glow: PAL.gold, blur: 10, align: 'center', letter: .4 });
    ctx.restore();
  }
  bar(ctx, P(12), rigY + P(13), W - P(24), P(10), rigv, ready ? PAL.gold : PAL.cyan, { r: 5 });
  if (S.aiming && S.nudges > 0) txt(ctx, t('hud.aim') + ' 0.05×', W / 2, rigY - P(2), { size: P(10), color: PAL.violetHi, align: 'center', letter: .6 });

  /* ---- next spin ---- */
  const nextY = P(B.nextY), nextH = P(B.nextH);
  panel(ctx, P(12), nextY, W - P(24), nextH, { r: 10, stroke: 'rgba(255,205,120,0.36)' });
  uLabel(t('hud.next'), P(22), nextY + nextH / 2 + 1, { size: P(11), color: 'rgba(255,225,170,0.95)' });
  const rerollW = P(64);
  const gapC = P(5);
  const labelW = P(76);
  const bs = Math.min(nextH - P(10), Math.floor((W - P(24) - labelW - rerollW - P(40) - 2 * gapC) / 3));
  const startX = P(12) + labelW + P(2);
  const bf = b.bossFx;
  const mask = bf && bf.mask ? (bf.maskCell === undefined ? (bf.maskCell = (Math.random() * 3) | 0) : bf.maskCell) : -1;
  for (let c = 0; c < 3; c++) {
    const bx = startX + c * (bs + gapC), by = nextY + P(5);
    if (c === mask) {
      ctx.save(); rrPath(ctx, bx, by, bs, bs, 6); ctx.fillStyle = 'rgba(255,60,90,0.12)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,90,120,0.65)'; ctx.setLineDash([6, 6]); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      txt(ctx, '?', bx + bs / 2, by + bs / 2 + 1, { size: P(22), color: PAL.crimHi, align: 'center' });
    } else {
      drawSymbolTile(ctx, S.preview[c], bx, by, bs, bs, { symScale: .62 });
    }
  }
  btn('p_reroll', W - P(12) - rerollW - P(8), nextY + P(5), rerollW, nextH - P(10), t('common.reroll') + '\n' + S.rerolls, { size: P(10), letter: .2, onClick: rerollPreview });

  /* ---- controls (one-hand zone, all ≥44px) ---- */
  const ctrlY = P(B.ctrlY), ctrlH = P(B.ctrlH);
  const nw = P(116);
  btn('p_spin', P(12), ctrlY, W - P(24) - nw - P(10), ctrlH, b.spin.active ? t('hud.spinning') : t('hud.spin'), {
    primary: !b.spin.active && !b.over, size: P(24), letter: ls(2), onClick: startSpin
  });
  const nx2 = W - P(12) - nw;
  const half = (ctrlH - P(9)) / 2;
  uGlyphBtn('p_nup', nx2, ctrlY, nw, half, '▲', PAL.gold, () => nudgeColumn(NUDGESEL, -1), { pulse: S.hintPulse > 0 || ready, aim: true });
  uGlyphBtn('p_ndn', nx2, ctrlY + half + P(9), nw, half, '▼', PAL.gold, () => nudgeColumn(NUDGESEL, 1), { aim: true });

  uFx(UILAST_DT); uFloats(UILAST_DT);
  if (S.jp) uJackpotBanner(W / 2, P(B.hudH + 112), 0.58);
  if (S.bossIntro > 0) drawBossIntroPhone(P);
  if (b.over && !b.defeat) drawClearCardPhone(P);
  if (b.cutinFull && OPT.fx !== 'off') drawSlashCutin(P);
  if (S.cine) drawCinePhone(P);
  if (b.defeat) {
    ctx.save(); ctx.globalAlpha = clamp(b.defeatT / 1.2, 0, 1);
    ctx.fillStyle = 'rgba(20,2,8,0.62)'; ctx.fillRect(0, 0, W, H);
    neonText(ctx, t('battle.defeat'), W / 2, H / 2, { font: 'Cinzel', weight: 900, size: P(34), color: '#ffc2cc', glow: PAL.crim, blur: 26, letter: 2 });
    ctx.restore();
  }
  if (S.paused) drawPausePhone(P);
  drawTelemetryPhone(P);
}

/* v2.1 — 3 bust-up portrait cards.  A matched symbol scales its owner card
   (1.35×) with a neon rim and a one-line bubble for 0.35s. */
function uAllyRowPhone(P) {
  const B = phoneBands();
  const act = S.crew.filter(c => !DEF[c.id].house);
  const y = P(B.allyY), h = P(B.allyH);
  const w = (W - P(48) - P(16)) / 3;
  const cut = S.battle && S.battle.cutin ? S.battle.cutin : null;
  act.forEach((c, i) => {
    const d = DEF[c.id];
    const x = P(24) + i * (w + P(8));
    const pose = S.battle ? S.battle.heroPose[i] : 0;
    const on = cut && cut.idx === i;
    const kk = on ? 1 + 0.35 * Math.sin(Math.PI * clamp(cut.t / cut.dur, 0, 1)) : (pose > 0 ? 1 + 0.03 * Math.sin(Math.PI * clamp(1 - pose, 0, 1)) : 1);
    const cx = x + w / 2, cy = y + h / 2;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(kk, kk); ctx.translate(-cx, -cy);
    rrPath(ctx, x, y, w, h, 9);
    ctx.fillStyle = 'rgba(6,12,22,0.94)'; ctx.fill();
    ctx.save(); ctx.clip();
    /* bust crop: head + shoulders, drawn bigger than the old full-body strip */
    /* v2.2 — face-anchored bust: the old crop centred on head+chest, which put
       VAULT-BOUND's vault-door shield in the middle of the card. */
    drawFaceCrop(d.key, x, y, w, h, d.face, { span: 0.36, anchorY: 0.44 });
    const lg = ctx.createLinearGradient(0, y + h * 0.55, 0, y + h);
    lg.addColorStop(0, 'rgba(4,9,18,0)'); lg.addColorStop(1, 'rgba(4,9,18,0.94)');
    ctx.fillStyle = lg; ctx.fillRect(x, y + h * 0.55, w, h * 0.45);
    ctx.restore();
    ctx.strokeStyle = on ? PAL.goldHi : rgba(heroColor(c), pose > 0 ? .95 : .55);
    ctx.lineWidth = on ? 2.6 : (pose > 0 ? 2 : 1.2);
    if (on) { ctx.shadowColor = PAL.gold; ctx.shadowBlur = 18; }
    ctx.stroke(); ctx.shadowBlur = 0;
    ctx.restore();
    fitText(ctx, d.name, x + w / 2, y + h - P(22), w - P(8), { size: P(11), color: '#eaf5ff', glow: heroColor(c), blur: 5, align: 'center', letter: 0 });
    const hpv = S ? clamp(S.hp / S.maxhp, 0, 1) : 1;
    bar(ctx, x + P(7), y + h - P(12), w - P(14), P(6), hpv, hpv < .3 ? PAL.crim : PAL.em, { r: 3 });
    if (on) {
      const text = t('cutin.' + d.id + '.match');
      const bubW = Math.min(w * 1.9, P(190));
      const bubH = P(30);
      const bx = clamp(cx - bubW / 2, P(4), W - P(4) - bubW);
      const by = y - bubH - P(5);
      drawBubble(P, bx, by, bubW, bubH, text, PAL.goldHi);
    }
  });
}

function drawBubble(P, x, y, w, h, text, col) {
  ctx.save();
  rrPath(ctx, x, y, w, h, P(8));
  ctx.fillStyle = 'rgba(8,14,26,0.94)'; ctx.fill();
  ctx.strokeStyle = rgba(col, .85); ctx.lineWidth = 1.2; ctx.stroke();
  /* tail */
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5 - P(6), y + h - 1);
  ctx.lineTo(x + w * 0.5, y + h + P(8));
  ctx.lineTo(x + w * 0.5 + P(6), y + h - 1);
  ctx.closePath(); ctx.fillStyle = 'rgba(8,14,26,0.94)'; ctx.fill();
  ctx.strokeStyle = rgba(col, .55); ctx.stroke();
  ctx.restore();
  fitText(ctx, text, x + w / 2, y + h / 2 + 1, w - P(12), { size: P(11), color: col, align: 'center', letter: 0 });
}

/* v2.1 — 0.4s full-height diagonal slash cut-in (777 jackpot / nudge reversal) */
function drawSlashCutin(P) {
  const f = S.battle.cutinFull;
  if (!f) return;
  const k = clamp(f.t / f.dur, 0, 1);
  const a = k < 0.18 ? k / 0.18 : k > 0.72 ? (1 - k) / 0.28 : 1;
  const c = CREW[f.idx] || CREW[0];
  const d = DEF[c.id];
  const bandH = H * 0.44;
  const cx = W / 2;
  const cy = H * 0.44;
  const ang = -0.34;
  const shift = (0.5 - k) * W * 0.7;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = 'rgba(2,4,10,0.5)'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(cx + shift, cy);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.rect(-W * 1.2, -bandH / 2, W * 2.4, bandH);
  ctx.clip();
  /* band plate + speed streaks */
  const bg = ctx.createLinearGradient(0, -bandH / 2, 0, bandH / 2);
  bg.addColorStop(0, 'rgba(255,205,120,0)'); bg.addColorStop(.2, 'rgba(255,205,120,0.18)');
  bg.addColorStop(.5, 'rgba(255,240,200,0.30)'); bg.addColorStop(.8, 'rgba(255,205,120,0.18)'); bg.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = bg; ctx.fillRect(-W * 1.2, -bandH / 2, W * 2.4, bandH);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const yy = -bandH / 2 + (i + 0.5) * bandH / 7 + (h1(i) - .5) * 6;
    ctx.strokeStyle = i % 2 ? rgba(PAL.goldHi, .5) : rgba(PAL.cyanHi, .35);
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-W * 1.2, yy); ctx.lineTo(W * 1.2, yy); ctx.stroke();
  }
  ctx.restore();
  /* full-body hero inside the slash */
  stand(d.key, 0, bandH * 0.5, bandH * 0.96, { col: heroColor(c), aura: heroAura(c), glow: .45, alpha: .96 });
  /* rim lines stay inside the clip so they read as the band edges */
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(PAL.goldHi, .9); ctx.lineWidth = 3;
  [1, -1].forEach(s => { ctx.beginPath(); ctx.moveTo(-W * 1.2, s * bandH / 2); ctx.lineTo(W * 1.2, s * bandH / 2); ctx.stroke(); });
  ctx.restore();
  ctx.restore();
  const text = t(f.key);
  const tx = W / 2;
  const ty = H * 0.625;
  ctx.save();
  ctx.fillStyle = 'rgba(2,4,10,0.8)';
  rrPath(ctx, P(18), ty - P(19), W - P(36), P(38), P(8)); ctx.fill();
  ctx.strokeStyle = rgba(PAL.gold, .75); ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
  fitText(ctx, text, tx, ty + 1, W - P(56), { size: P(15), color: '#fff3d4', glow: PAL.gold, blur: 12, align: 'center', letter: .3 });
  ctx.restore();
}

function uEnemyPhone(e, P) {
  if (!e.alive) {
    if (e.deadT < 0.7) {
      ctx.save(); ctx.globalAlpha = 1 - e.deadT / 0.7;
      const sy = Math.max(0.18, 1 - e.deadT / 0.2 * 0.82);
      stand(e.key, e.x, e.y, e.h, { col: PAL.crim, glow: .1, shadow: false, sy, breathe: false });
      ctx.restore();
    }
    return;
  }
  const lunge = enemyLungePx(e, 14);
  const jit = e.hit > 0 ? (Math.random() - 0.5) * 6 : 0;
  stand(e.key, e.x - lunge + jit, e.y, e.h, { col: e.boss ? PAL.gold : PAL.crim, glow: e.boss ? .3 : .2, flash: e.flash, phase: e.idlePh || 0, sx: e.hit > 0 ? 0.88 : 1, sy: e.hit > 0 ? 1.10 : 1 });
  const py = e.plateY || (e.y - e.h - 92);
  if (e.boss) {
    const bw = W - P(24), bx = P(12);
    const ph = P(44);
    panel(ctx, bx, py, bw, ph, { r: 9, stroke: 'rgba(255,205,120,0.55)', glow: 'rgba(255,180,60,0.3)' });
    txt(ctx, t('enemy.warden'), bx + P(8), py + P(12), { size: P(12), color: '#fff3d4', align: 'left', letter: .4 });
    txt(ctx, t('battle.phase', { n: e.phase }), bx + bw - P(8), py + P(12), { size: P(10), color: PAL.crimHi, align: 'right' });
    bar(ctx, bx + P(8), py + P(18), bw - P(16), P(11), e.hp / e.maxhp, PAL.gold, { r: 4 });
    txt(ctx, fmt(Math.max(0, Math.round(e.hp))) + ' / ' + fmt(e.maxhp), bx + P(8), py + P(39), { size: P(10), color: 'rgba(255,235,200,0.92)', align: 'left' });
    txt(ctx, e.phase === 3 ? t('boss.fx3', { sym: symLabel((S.battle.bossFx || {}).seizeSym || 'chip') }) : e.phase === 2 ? t('boss.fx2') : t('boss.fx1'), bx + bw - P(8), py + P(39), { size: P(10), color: 'rgba(255,190,190,0.9)', align: 'right', letter: .2 });
  } else {
    const bw = P(100), bx = e.x - bw / 2;
    fitText(ctx, t(e.nameKey), e.x, py, bw, { size: P(11), color: '#ffd9dd', align: 'center', letter: .2 });
    bar(ctx, bx, py + P(6), bw, P(12), e.hp / e.maxhp, e.elite ? PAL.mag : PAL.crim, { r: 4 });
    txt(ctx, Math.ceil(Math.max(0, e.hp)) + '/' + e.maxhp, e.x, py + P(34), { size: P(11), color: 'rgba(255,215,220,0.9)', align: 'center' });
    const tv = 1 - e.timer / e.interval;
    bar(ctx, bx + P(16), py + P(40), bw - P(32), P(4), tv, tv > .75 ? PAL.crimHi : 'rgba(255,160,120,0.55)', { r: 2 });
  }
}
function drawBossIntroPhone(P) {
  const k = S.bossIntro / 2.4;
  const a = k > .75 ? (1 - k) / .25 : Math.min(1, k / .25);
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = 'rgba(2,4,10,0.72)'; ctx.fillRect(0, H * 0.3, W, P(180));
  neonText(ctx, t('battle.boss'), W / 2, H * 0.3 + P(52), { font: 'Cinzel', weight: 900, size: P(30), color: '#fff3d4', glow: PAL.gold, blur: 30, letter: 2 });
  neonText(ctx, t('battle.boss.sub'), W / 2, H * 0.3 + P(92), { size: P(12), color: PAL.goldHi, glow: PAL.gold, blur: 10, letter: 1.4 });
  txt(ctx, t('battle.phase', { n: 1 }), W / 2, H * 0.3 + P(126), { size: P(12), color: 'rgba(255,225,180,0.85)', align: 'center', letter: 1 });
  ctx.restore();
}
function drawClearCardPhone(P) {
  const k = clamp(S.battle.clearT / 2.2, 0, 1);
  const a = k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 : 1;
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
  /* v2.1 — the card lives inside the cabinet band so no line can spill below it */
  const w = W - P(40), x = P(20);
  const h = Math.min(P(176), Math.max(P(140), CABLIVE.h * 0.72));
  const y = CABLIVE.y + (CABLIVE.h - h) / 2;
  panel(ctx, x, y, w, h, { r: 14, stroke: 'rgba(255,205,120,0.75)', glow: 'rgba(255,180,60,0.55)' });
  neonText(ctx, t('battle.clear'), x + w / 2, y + h * 0.28, { font: 'Cinzel', weight: 900, size: P(28), color: '#fff3d4', glow: PAL.gold, blur: 24, letter: 2 });
  txt(ctx, t('battle.reward', { n: fmt(S.lastReward || 0) }), x + w / 2, y + h * 0.55, { size: P(21), color: PAL.goldHi, align: 'center' });
  txt(ctx, t('battle.heal', { n: S.lastHeal || 0 }), x + w / 2, y + h * 0.74, { size: P(15), color: PAL.em, align: 'center' });
  txt(ctx, t('hud.combo', { n: S.combo }), x + w / 2, y + h * 0.9, { size: P(13), color: 'rgba(205,235,255,0.85)', align: 'center' });
  ctx.restore();
}
function drawPausePhone(P) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,5,12,0.82)'; ctx.fillRect(0, 0, W, H);
  const w = W - 80, x = 40, h = P(470), y = (H - h) / 2;
  panel(ctx, x, y, w, h, { r: 14, stroke: 'rgba(255,205,120,0.5)' });
  neonText(ctx, t('menu.paused'), W / 2, y + P(56), { font: 'Cinzel', weight: 900, size: P(30), color: '#fff3d4', glow: PAL.gold, blur: 22, letter: 3 });
  const bh = P(78), gap = P(16);
  btn('pp_resume', x + P(24), y + P(96), w - P(48), bh, t('menu.resume'), { primary: true, size: P(18), onClick: () => { S.paused = false; } });
  btn('pp_codex', x + P(24), y + P(96) + (bh + gap), w - P(48), bh, t('hud.codex'), { size: P(16), onClick: () => { UI.codex = true; } });
  btn('pp_options', x + P(24), y + P(96) + 2 * (bh + gap), w - P(48), bh, t('menu.options'), { size: P(16), onClick: () => { S.paused = true; gotoOptions('battle'); } });
  btn('pp_title', x + P(24), y + P(96) + 3 * (bh + gap), w - P(48), bh, t('menu.quit'), { size: P(16), onClick: () => { S.paused = false; gotoTitle(); } });
  ctx.restore();
}

/* ------------------------------------------------------------ codex (phone) */
function drawCodexPhone(P) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,4,10,0.94)'; ctx.fillRect(0, 0, W, H);
  const x = 18, y = 24, w = W - 36, h = H - 48;
  panel(ctx, x, y, w, h, { r: 14, stroke: 'rgba(255,205,120,0.5)' });
  neonText(ctx, t('codex.title'), x + P(18), y + P(30), { font: 'Cinzel', weight: 900, size: P(22), color: '#fff3d4', glow: PAL.gold, blur: 18, align: 'left', letter: 1 });
  uChip('pc_close', x + w - P(60), y + P(12), P(44), P(44), '×', PAL.steel, () => { UI.codex = false; }, { size: P(16) });
  let cy = y + P(62);
  uLabel(t('codex.symbols'), x + P(18), cy, { size: P(13), color: 'rgba(255,225,170,0.95)' });
  cy += P(12);
  SYM_KEYS.forEach((k, i) => {
    const row = (i / 2) | 0, col = i % 2;
    const bx = x + P(18) + col * ((w - P(36)) / 2), by = cy + row * P(54) + P(6);
    drawSymbolTile(ctx, k, bx, by, P(42), P(42), { symScale: .62 });
    txt(ctx, symLabel(k), bx + P(50), by + P(16), { size: P(13), color: SYM[k].color, align: 'left', letter: .3 });
    txt(ctx, t(SYM[k].role), bx + P(50), by + P(32), { size: P(11), color: 'rgba(200,228,250,0.8)', align: 'left', letter: 0 });
  });
  cy += 4 * P(54) + P(18);
  uLabel(t('codex.hands'), x + P(18), cy, { size: P(13), color: 'rgba(255,225,170,0.95)' });
  cy += P(11);
  HANDS.forEach((hh, i) => {
    const by = cy + i * P(46);
    hh.need.forEach((s, j) => drawSymbolTile(ctx, s, x + P(18) + j * P(30), by, P(26), P(26), { symScale: .58 }));
    txt(ctx, t(hh.key + '.name'), x + P(18) + P(100), by + P(11), { size: P(12), color: '#f2f8ff', align: 'left', letter: .2 });
    txt(ctx, t(hh.key + '.fx'), x + P(18) + P(100), by + P(24), { size: P(11), color: 'rgba(190,225,250,0.8)', align: 'left', letter: 0 });
  });
  cy += 3 * P(46) + P(16);
  uLabel(t('codex.relics') + '  ' + S.relics.length + '/' + ITEMS.length, x + P(18), cy, { size: P(13), color: 'rgba(255,225,170,0.95)' });
  const CPER = 8, cpages = Math.max(1, Math.ceil(ITEMS.length / CPER));
  if (CODEX_PG >= cpages) CODEX_PG = 0;
  if (cpages > 1) {
    uChip('pcprev', x + w - P(112), cy - P(12), P(30), P(24), '◀', PAL.steel, () => { CODEX_PG = (CODEX_PG + cpages - 1) % cpages; }, { size: P(11) });
    txt(ctx, (CODEX_PG + 1) + ' / ' + cpages, x + w - P(62), cy - P(6), { size: P(11), color: 'rgba(255,225,170,0.8)', align: 'center', letter: .5 });
    uChip('pcnext', x + w - P(46), cy - P(12), P(30), P(24), '▶', PAL.steel, () => { CODEX_PG = (CODEX_PG + 1) % cpages; }, { size: P(11) });
  }
  cy += P(11);
  ITEMS.slice(CODEX_PG * CPER, CODEX_PG * CPER + CPER).forEach((it, i) => {
    const row = (i / 2) | 0, col = i % 2;
    const bx = x + P(18) + col * ((w - P(36)) / 2), by = cy + row * P(44);
    const owned = S.relics.indexOf(it.id) >= 0;
    ctx.save(); ctx.globalAlpha = owned ? 1 : .55;
    iconIn(ctx, it.id, bx + P(16), by + P(16), P(30));
    txt(ctx, itemName(it), bx + P(38), by + P(12), { size: P(11), color: '#eaf5ff', align: 'left', letter: 0 });
    txt(ctx, (owned ? t('codex.owned') : fmt(it.price) + 'g'), bx + P(38), by + P(28), { size: P(11), color: owned ? PAL.em : PAL.goldHi, align: 'left', letter: .2 });
    ctx.restore();
  });
  ctx.restore();
}

/* ------------------------------------------------------------ phone title */
function drawPhoneTitle() {
  const P = (n) => n / PXS;
  drawBackground(ctx, 'bg_arcade', T, { zoom: 1.04, dim: .56 });
  dust(ctx, T, 26, .6);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, W / 2, H * 0.2, 340, 'rgba(40,170,255,0.12)', .9);
  glowDisc(ctx, W / 2, H * 0.72, 300, 'rgba(255,150,50,0.1)', .9);
  ctx.restore();
  logoText('CHEAT REEL', W / 2, H * 0.14, P(46), { letter: 1.5 });
  neonText(ctx, t('brand.sub'), W / 2, H * 0.14 + P(46), { size: P(13), color: PAL.cyanHi, glow: PAL.cyan, blur: 12, letter: ls(2) });
  neonText(ctx, t('brand.genre'), W / 2, H * 0.14 + P(68), { size: P(11), color: 'rgba(200,232,255,0.8)', align: 'center', letter: .6 });
  if (DEMO) pill(ctx, W / 2 - P(92), H * 0.14 + P(84), P(184), P(24), t('demo.badge'), PAL.gold, { size: P(10), color: PAL.goldHi, sa: .55, letter: .4 });
  /* v2.1 — explicit language switch on the title (44px target) */
  uChip('t_lang', W - P(10) - P(62), P(10), P(62), P(44), LANG.toUpperCase(), PAL.violet, () => gotoOptions('title'), { size: P(12) });

  // crew strip at the bottom, behind the menu
  const xs = [W * 0.16, W * 0.38, W * 0.60, W * 0.82];
  CREW.forEach((c, i) => {
    const d = DEF[c.id];
    stand(d.key, xs[i], H - P(30), P(150) + (i % 2) * P(12), { col: heroColor(c), aura: heroAura(c), glow: .24, alpha: .55 });
  });

  const hasSave = !!localStorage.getItem(RUN_KEY);
  const items = [{ id: 'p_new', label: t('menu.new'), act: () => gotoArmory('run'), primary: true }];
  if (hasSave) items.push({ id: 'p_cont', label: t('menu.continue', { n: saveWave() }), act: continueRun });
  items.push({ id: 'p_armory', label: t('menu.armory'), act: () => gotoArmory('view') });
  items.push({ id: 'p_codex', label: t('menu.codex'), act: () => { UI.codex = true; } });
  items.push({ id: 'p_options', label: t('menu.options'), act: () => gotoOptions('title') });
  let by = H * 0.30;
  const bh = P(62), gap = P(12);
  items.forEach(it => {
    btn(it.id, 40, by, W - 80, bh, it.label, { primary: it.primary, size: P(18), letter: ls(2), onClick: it.act });
    by += bh + gap;
  });
  const hintW = Math.min(W - P(40), P(280));
  ctx.save(); ctx.fillStyle = 'rgba(3,6,13,0.72)';
  rrPath(ctx, W / 2 - hintW / 2, by + P(6), hintW, P(22), P(6)); ctx.fill(); ctx.restore();
  txt(ctx, t('menu.hint.tap'), W / 2, by + P(17), { size: P(11), color: 'rgba(190,222,248,0.9)', align: 'center', letter: .6 });
  txt(ctx, t('brand.ver'), W - 24, H - 20, { size: P(11), color: 'rgba(140,185,220,0.6)', align: 'right', letter: .6 });
}

/* ------------------------------------------------------------ phone armory */
function drawPhoneArmory() {
  const P = (n) => n / PXS;
  drawBackground(ctx, 'bg_arcade', T, { zoom: 1.04, dim: .66 });
  dust(ctx, T, 16, .4);
  drawPhoneCrumbs(P, t('armory.title'));
  let y = P(58);
  txt(ctx, t('armory.sub'), 24, y + P(12), { size: P(11), color: 'rgba(175,215,245,0.85)', align: 'left', letter: .2 });
  y += P(24);

  const rowH = P(52), rowGap = P(5);
  CREW.forEach((c, i) => {
    const d = DEF[c.id];
    const sel = i === ARMORY.sel;
    ctx.save(); rrPath(ctx, 20, y, W - 40, rowH, 9);
    ctx.fillStyle = sel ? 'rgba(22,42,66,0.96)' : 'rgba(10,20,36,0.9)'; ctx.fill();
    ctx.strokeStyle = sel ? heroColor(c) : 'rgba(90,150,200,0.26)'; ctx.lineWidth = sel ? 2 : 1;
    if (sel) { ctx.shadowColor = heroColor(c); ctx.shadowBlur = 14; }
    ctx.stroke(); ctx.restore();
    ctx.save(); rrPath(ctx, 25, y + P(4), P(44), rowH - P(8), 6); ctx.clip();
    ctx.fillStyle = 'rgba(4,9,18,0.9)'; ctx.fillRect(25, y + P(4), P(44), rowH - P(8));
    drawFaceCrop(d.key, 25, y + P(4), P(44), rowH - P(8), d.face, { span: 0.3, anchorY: 0.44 });
    ctx.restore();
    fitText(ctx, d.name, 25 + P(54), y + P(20), W - 130, { size: P(13), color: '#eaf5ff', glow: heroColor(c), blur: 6, align: 'left', letter: .2 });
    fitText(ctx, uCharLineShort(c), 25 + P(54), y + P(37), W - 130, { size: P(11), color: heroColor(c), align: 'left', letter: .2 });
    hot('pc' + i, 20, y, W - 40, rowH, () => { ARMORY.sel = i; sfx('click', .5); });
    y += rowH + rowGap;
  });

  // stage
  const c = CREW[ARMORY.sel], d = DEF[c.id];
  const stageH = P(112);
  stand(d.key, W / 2, y + stageH, stageH, { col: heroColor(c), aura: heroAura(c), glow: .3 });
  drawHeadgear(c, W / 2, y + stageH, stageH, d);
  drawSash(c, W / 2, y + stageH, stageH);
  y += stageH + P(4);

  // palette
  uLabel(t('armory.palette'), 24, y, { size: P(11) });
  y += P(6);
  PALETTES.forEach((p, i) => {
    const bw = (W - 60) / 6, bx = 24 + i * bw;
    const sel = c.palette === i;
    ctx.save(); rrPath(ctx, bx, y, bw - P(8), P(30), 6);
    ctx.fillStyle = vGrad(ctx, 0, y, 0, P(30), [[0, rgba(p.col, .98)], [1, rgba(p.col, .55)]]); ctx.fill();
    ctx.strokeStyle = sel ? '#fff3d4' : 'rgba(120,170,210,0.35)'; ctx.lineWidth = sel ? 2 : 1;
    if (sel) { ctx.shadowColor = p.col; ctx.shadowBlur = 12; }
    ctx.stroke(); ctx.restore();
    hot('pp' + i, bx, y, bw - P(8), P(30), () => { c.palette = i; saveCrew(); sfx('click', .5); });
  });
  y += P(40);

  // aura
  uLabel(t('armory.aura'), 24, y, { size: P(11) });
  y += P(6);
  AURAS.forEach((a, i) => {
    const bw = (W - 60) / 3, bx = 24 + i * bw;
    const sel = c.aura === i;
    const ok = auraValid(c, i);
    ctx.save(); rrPath(ctx, bx, y, bw - P(8), P(38), 7);
    ctx.fillStyle = sel ? rgba(a.col, .2) : 'rgba(10,20,34,0.8)'; ctx.fill();
    ctx.strokeStyle = sel ? a.col : 'rgba(90,150,200,0.28)'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalAlpha = ok ? 1 : .38;
    txt(ctx, t(a.key), bx + P(8), y + P(15), { size: P(11), color: '#e6f2ff', align: 'left', letter: .2 });
    /* v2.2.1 — the red HOUSE ONLY tag used to sit on top of the aura title on
       this 3-across row; it takes the second line instead of the stat. */
    if (ok) txt(ctx, t(a.fx), bx + P(8), y + P(30), { size: P(10), color: 'rgba(170,212,240,0.8)', align: 'left', letter: 0 });
    else txt(ctx, t('armory.houseonly'), bx + P(8), y + P(30), { size: P(10), color: 'rgba(255,140,160,0.95)', align: 'left', letter: 0 });
    ctx.restore();
    hot('pa' + i, bx, y, bw - P(8), P(38), () => {
      if (!ok) { sfx('deny', .6); SHOPMSG = { text: t('armory.noaura'), t: 0 }; return; }
      c.aura = i; saveCrew(); SHOPMSG = { text: t('armory.bought'), t: 0 }; sfx('click', .5);
    });
  });
  y += P(48);

  // headgear
  uLabel(t('armory.skin'), 24, y, { size: P(11) });
  y += P(6);
  SKINS.forEach((sk, i) => {
    const bw = (W - 70) / 4, bx = 24 + i * (bw + P(6));
    const sel = c.skin === i;
    ctx.save(); rrPath(ctx, bx, y, bw, P(40), 7);
    ctx.fillStyle = sel ? 'rgba(37,232,255,0.18)' : 'rgba(10,20,34,0.8)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.cyan : 'rgba(90,150,200,0.28)'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke(); ctx.restore();
    fitText(ctx, t(sk.key), bx + bw / 2, y + P(17), bw - P(11), { size: P(11), color: '#e6f2ff', align: 'center', letter: 0 });
    fitText(ctx, t(sk.fx), bx + bw / 2, y + P(32), bw - P(11), { size: P(11), color: 'rgba(170,212,240,0.8)', align: 'center', letter: 0 });
    hot('ps' + i, bx, y, bw, P(40), () => { c.skin = i; saveCrew(); sfx('click', .5); });
  });
  y += P(50);

  const st = crewStats();
  const lineY = y + P(2);
  fitText(ctx, t('armory.stats') + '  ' + uCharLineShort(c), 24, lineY + P(11), W - 48, { size: P(11), color: 'rgba(255,225,170,0.95)', align: 'left', letter: .2 });
  fitText(ctx, t('armory.squad') + '  ' + uSquadLineShort(st), 24, lineY + P(26), W - 48, { size: P(11), color: 'rgba(200,230,250,0.85)', align: 'left', letter: .2 });
  if (SHOPMSG) fitText(ctx, SHOPMSG.text, 24, lineY + P(41), W - 48, { size: P(11), color: PAL.goldHi, align: 'left', letter: .2 });

  const by = H - P(80);
  if (ARMORY.mode === 'run') {
    btn('pd', 24, by, W - 48 - P(120), P(66), t('armory.deploy'), { primary: true, size: P(18), letter: ls(2), onClick: beginFromArmory });
    btn('pb', W - 24 - P(108), by, P(108), P(66), t('armory.back'), { size: P(13), onClick: () => { SCR = 'title'; } });
  } else {
    btn('pb', 24, by, W - 48, P(66), t('common.back'), { size: P(15), onClick: () => { SCR = 'title'; } });
  }
}

/* ------------------------------------------------------------ phone map */
function drawPhoneMap() {
  const P = (n) => n / PXS;
  drawBackground(ctx, 'bg_vault', T, { zoom: 1.02, dim: .66 });
  dust(ctx, T, 14, .4);
  drawPhoneCrumbs(P, t('map.stage') + ' · NODE ' + S.node);

  let y = P(50);
  panel(ctx, P(16), y, W - P(32), P(112), { r: 10 });
  txt(ctx, t('map.title'), P(28), y + P(20), { size: P(15), color: '#f2f8ff', glow: PAL.cyan, blur: 8, align: 'left', letter: .4 });
  txt(ctx, t('map.relics') + ' ' + S.relics.length + '/' + ITEMS.length, W - P(28), y + P(20), { size: P(10), color: 'rgba(190,225,250,0.85)', align: 'right' });
  coinFace(ctx, P(32), y + P(44), P(8), 1);
  txt(ctx, fmt(S.gold), P(46), y + P(44), { size: P(15), color: '#ffe6a8', align: 'left' });
  txt(ctx, Math.round(S.hp) + ' / ' + S.maxhp, P(150), y + P(44), { size: P(11), color: '#c8ffe6', align: 'left' });
  bar(ctx, P(28), y + P(54), W - P(56), P(10), S.hp / S.maxhp, S.hp / S.maxhp < .3 ? PAL.crim : PAL.em, { r: 4 });
  [['crimson', PAL.crim], ['storm', PAL.orange], ['gilded', PAL.gold]].forEach(([k, col], i) => {
    pill(ctx, P(28) + i * P(102), y + P(72), P(94), P(24), t('hud.syn.' + k) + ' ' + S.syn[k], col, { size: P(10) });
  });
  y += P(120);

  /* 11-node graph — boss on top, start at the bottom, every route ≥4 fights */
  const mapTop = y + P(8);
  const mapBottom = H - P(136);
  const mapH = mapBottom - mapTop;
  const gx = (x) => W / 2 + (x - 640) / 344 * (W / 2 - P(48));
  const gy = (yy) => mapTop + (yy - 86) / (612 - 86) * mapH;
  MAP_EDGES.forEach(([a, b]) => {
    const na = nodeById(a), nb = nodeById(b);
    const visited = S.visited.indexOf(a) >= 0 && S.visited.indexOf(b) >= 0;
    const can = a === S.node && nextNodes(a).indexOf(b) >= 0 && !(DEMO && b > DEMO_LAST_WAVE);
    ctx.save();
    ctx.lineWidth = can ? 3 : visited ? 2 : 1.2;
    ctx.strokeStyle = can ? 'rgba(140,235,255,0.85)' : visited ? 'rgba(255,205,120,0.4)' : 'rgba(100,150,190,0.18)';
    if (can) { ctx.shadowColor = PAL.cyan; ctx.shadowBlur = 10; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -T * 30; }
    ctx.beginPath(); ctx.moveTo(gx(na.x), gy(na.y)); ctx.lineTo(gx(nb.x), gy(nb.y)); ctx.stroke();
    ctx.restore();
  });
  const R = P(19);
  MAP_NODES.forEach(n => {
    const x = gx(n.x), yy = gy(n.y);
    const visited = S.visited.indexOf(n.id) >= 0;
    const locked = DEMO && n.id > DEMO_LAST_WAVE;
    const can = isReachable(n.id) && !locked;
    const cur = n.id === S.node;
    const col = NODE_COL[n.type];
    const rr = n.id === BOSS_NODE ? R * 1.25 : R;
    ctx.save();
    if (can) { ctx.globalCompositeOperation = 'lighter'; glowDisc(ctx, x, yy, rr * 2.4, col, .3); }
    ctx.beginPath(); ctx.arc(x, yy, rr, 0, TAU);
    ctx.fillStyle = cur ? rgba(col, .26) : can ? 'rgba(10,22,38,0.96)' : 'rgba(6,12,22,0.92)';
    ctx.fill();
    ctx.strokeStyle = cur ? '#fff3d4' : can ? col : visited ? rgba(col, .45) : 'rgba(95,140,180,0.32)';
    ctx.lineWidth = cur ? 3 : can ? 2.4 : 1.4;
    if (can || cur) { ctx.shadowColor = col; ctx.shadowBlur = 14; }
    ctx.stroke(); ctx.restore();
    drawSymbol(ctx, NODE_SYM[n.type], x, yy, rr * 1.02, { alpha: cur || can || visited ? 1 : .35 });
    txt(ctx, t(NODE_LABEL[n.type]), x, yy + rr + P(12), { size: P(10), color: cur ? '#fff3d4' : can ? col : 'rgba(165,200,230,0.6)', align: 'center', letter: .2 });
    if (visited && !cur) txt(ctx, '*', x - rr + P(2), yy - rr + P(2), { size: P(12), color: PAL.gold, align: 'center' });
    if (locked) {
      ctx.save();
      ctx.setLineDash([P(3), P(3)]); ctx.lineDashOffset = -T * 12;
      ctx.beginPath(); ctx.arc(x, yy, rr + P(4), 0, TAU);
      ctx.strokeStyle = 'rgba(255,205,120,0.42)'; ctx.lineWidth = P(1); ctx.stroke();
      ctx.restore();
      if (nextNodes(S.node).indexOf(n.id) >= 0) {
        pill(ctx, x - P(26), yy + rr + P(15), P(52), P(13), t('demo.locked'), PAL.gold, { size: P(8), color: 'rgba(255,225,170,0.85)', sa: .4 });
      }
    }
    if (can) hot('pn' + n.id, x - rr - P(12), yy - rr - P(12), rr * 2 + P(24), rr * 2 + P(24), () => travel(n.id));
    else if (locked) hot('pn' + n.id, x - rr - P(12), yy - rr - P(12), rr * 2 + P(24), rr * 2 + P(24) + P(18), () => { demoTapLocked(n.id); });
  });

  const ab = S.abandonArm;
  btn('p_abandon', P(12), H - P(112), W / 2 - P(18), P(58), ab ? t('map.abandon2') : t('map.abandon'), { size: P(11), onClick: () => { if (!S.abandonArm) { S.abandonArm = true; } else endRun(false); } });
  txt(ctx, t('map.hint'), P(12), H - P(30), { size: P(10), color: 'rgba(170,210,242,0.8)', align: 'left', letter: .2 });
  txt(ctx, 'WAVE ' + S.node + ' / ' + waveTotal(), W - P(12), H - P(30), { size: P(10), color: 'rgba(170,210,242,0.7)', align: 'right', letter: .4 });
  if (LOCK_MSG && T < LOCK_MSG.until) {
    const la = clamp((LOCK_MSG.until - T) / 0.5, 0, 1);
    ctx.save(); ctx.globalAlpha = la;
    pill(ctx, P(24), H - P(186), W - P(48), P(30), LOCK_MSG.text, PAL.gold, { size: P(11), color: PAL.goldHi, fill: 'rgba(20,14,6,0.92)', sa: .6 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------ phone shop */
/* v2.1 — black market: fixed 35% dealer stage (VELVET bust + dialogue) over a
   65% relic grid.  Tapping a card makes the house react; BUY spends the gold. */
function drawPhoneShop() {
  const P = (n) => n / PXS;
  const cssH = H * PXS;
  drawBackground(ctx, 'bg_vault', T, { zoom: 1.02, dim: .62 });
  dust(ctx, T, 14, .4);
  const stageTop = P(0), stageH = P(Math.round(clamp(cssH * 0.35, 210, 430)));
  const vc = S.crew.find(c => DEF[c.id].house) || CREW[3];

  /* ---- dealer stage (top 35%) ---- */
  ctx.save();
  rrPath(ctx, 0, 0, W, stageH, 0); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, stageH);
  g.addColorStop(0, 'rgba(20,4,18,0.2)'); g.addColorStop(1, 'rgba(3,6,13,0.96)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, stageH);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, W * 0.5, stageH * 0.5, W * 0.55, heroAura(vc), .22);
  ctx.restore();
  /* bust close-up: head + shoulders, height-fit so the face is never cropped */
  const bx0 = P(6), by0 = P(6), bw = W - P(12), bh = stageH - P(74);
  drawBust('velvet', bx0, by0, bw, bh, .22, .02, .42, .32, .56);
  const fade = ctx.createLinearGradient(0, bh * 0.55, 0, bh);
  fade.addColorStop(0, 'rgba(3,6,13,0)'); fade.addColorStop(1, 'rgba(3,6,13,0.98)');
  ctx.fillStyle = fade; ctx.fillRect(0, bh * 0.55, W, bh * 0.45);
  ctx.restore();
  neonText(ctx, 'VELVET', P(16), P(28), { font: 'Cinzel', weight: 900, size: P(18), color: '#ffe8f4', glow: PAL.mag, blur: 14, align: 'left', letter: 1 });
  fitText(ctx, t('armory.role.velvet') + ' · ' + t('shop.title'), P(16), P(48), W - P(32), { size: P(10), color: 'rgba(255,190,225,0.9)', align: 'left', letter: .4 });
  /* dialogue box */
  const dlgH = P(58), dlgY = stageH - dlgH - P(6);
  panel(ctx, P(12), dlgY, W - P(24), dlgH, { r: 10, stroke: 'rgba(255,46,166,0.55)', glow: 'rgba(255,46,166,0.25)' });
  const sel = S.shopSel >= 0 ? S.shopStock[S.shopSel] : null;
  const selItem = sel ? ITEMS.find(it => it.id === sel.id) : null;
  const line = selItem ? t('shop.velvet.' + selItem.rar.toLowerCase()) : t('shop.velvet.idle');
  wrapText(line, P(22), dlgY + P(20), W - P(44), P(17), P(11), { color: '#ffd7ec', maxLines: 2, align: 'left' });
  txt(ctx, t('shop.gold') + ' ' + fmt(S.gold), W - P(22), dlgY + dlgH - P(10), { size: P(10), color: PAL.goldHi, align: 'right', letter: .2 });

  /* ---- relic grid (bottom 65%) ---- */
  const ctrlH = P(58);
  const btY = H - P(10) - ctrlH;
  const gridTop = stageH + P(6);
  const gap = P(7);
  const cardW = (W - P(24) - gap) / 2;
  const cardH = (btY - P(8) - gridTop - gap) / 2;
  S.shopStock.forEach((slot, i) => {
    const item = ITEMS.find(it => it.id === slot.id);
    const col = i % 2, row = (i / 2) | 0;
    const x = P(12) + col * (cardW + gap), y = gridTop + row * (cardH + gap);
    drawShopCardP(x, y, cardW, cardH, item, slot, i, P);
    hot('psel' + i, x, y, cardW, cardH - P(46), () => { S.shopSel = i; SHOPMSG = null; sfx('click', .4); });
  });
  btn('p_shopreroll', P(12), btY, W / 2 - P(18), ctrlH, S.shopRerolled ? t('shop.reroll', { n: 40 }) : t('shop.freereroll'), { size: P(12), onClick: rerollShop });
  btn('p_shopleave', W / 2 + P(6), btY, W / 2 - P(18), ctrlH, t('shop.leave'), { primary: true, size: P(15), onClick: gotoMap });
  if (SHOPMSG) txt(ctx, SHOPMSG.text, W / 2, btY - P(10), { size: P(11), color: PAL.goldHi, align: 'center' });
}
/* bust crop that fits the requested height and anchors the face, instead of
   cover-cropping into the chest (drawSpriteCrop centres both axes) */
function drawBust(key, x, y, w, h, sx0, sy0, sw, sh, cxFrac) {
  const s = SPR[key]; if (!s) return;
  const ix = sx0 * s.w, iy = sy0 * s.h, iw = sw * s.w, ih = sh * s.h;
  const k = h / ih;
  const dw = iw * k, dh = ih * k;
  const dx = x + (w - dw) * (cxFrac === undefined ? 0.5 : cxFrac);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(s.img, ix, iy, iw, ih, dx, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

function drawShopCardP(x, y, w, h, item, slot, idx, P) {
  const col = RAR_COL[item.rar];
  const sold = slot.sold || S.relics.indexOf(item.id) >= 0;
  const afford = S.gold >= item.price;
  const picked = S.shopSel === idx && !sold;
  ctx.save(); rrPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = vGrad(ctx, 0, y, h, 0, [[0, picked ? 'rgba(28,20,44,0.98)' : 'rgba(13,22,38,0.97)'], [1, 'rgba(4,9,18,0.98)']]); ctx.fill();
  ctx.strokeStyle = sold ? 'rgba(80,100,125,0.35)' : picked ? '#fff3d4' : rgba(col, .55);
  ctx.lineWidth = picked ? 2.4 : 1.4;
  if (picked) { ctx.shadowColor = col; ctx.shadowBlur = 16; }
  ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();
  ctx.save(); ctx.globalAlpha = sold ? .42 : 1;
  glowDisc(ctx, x + P(26), y + P(28), P(26), RAR_COL[item.rar], .25);
  iconIn(ctx, item.id, x + P(26), y + P(26), P(38));
  fitText(ctx, itemName(item), x + P(50), y + P(16), w - P(58), { size: P(12), color: '#f2f8ff', glow: col, blur: 6, align: 'left', letter: .2 });
  txt(ctx, t('rar.' + item.rar.toLowerCase()) + ' · ' + t(ITEM_TAG[item.tag] || 'tag.luck'), x + P(50), y + P(32), { size: P(9), color: col, align: 'left', letter: .2 });
  wrapText(t(ITEM_DESC[item.id]), x + P(10), y + P(50), w - P(20), P(15), P(10), { color: 'rgba(200,228,250,0.9)', maxLines: 2 });
  const pl = shopProjLine(item);
  if (pl) txt(ctx, pl, x + P(10), y + h - P(74), { size: P(9), color: PAL.violetHi, align: 'left', letter: .2 });
  hairline(ctx, x + P(8), y + h - P(64), w - P(16), 'rgba(255,215,150,0.18)');
  coinFace(ctx, x + P(18), y + h - P(58), P(7), 1);
  txt(ctx, fmt(item.price), x + P(30), y + h - P(58), { size: P(13), color: afford ? '#ffe6a8' : '#ff8a9a', align: 'left' });
  /* 44px buy target */
  const bh = P(44), bw = w - P(20), bbx = x + P(10), bby = y + h - bh - P(4);
  ctx.save(); rrPath(ctx, bbx, bby, bw, bh, 7);
  ctx.fillStyle = sold ? 'rgba(20,26,36,0.9)' : afford ? 'rgba(255,206,120,0.94)' : 'rgba(60,30,40,0.9)'; ctx.fill();
  ctx.strokeStyle = sold ? 'rgba(90,110,130,0.4)' : afford ? '#fff0c8' : 'rgba(255,90,110,0.5)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
  txt(ctx, sold ? t('common.sold') : afford ? t('common.buy') : t('shop.cant'), bbx + bw / 2, bby + bh / 2 + 1,
    { size: P(12), color: sold ? 'rgba(160,185,205,0.7)' : afford ? '#211302' : '#ffb3c0', align: 'center', letter: .4 });
  ctx.restore();
  if (!sold && S.gold >= item.price) hot('pbuy' + idx, bbx, bby, bw, bh, () => buyItem(idx));
  if (sold) {
    ctx.save(); ctx.globalAlpha = .45;
    txt(ctx, t('common.sold'), x + w / 2, y + h / 2 - P(8), { size: P(24), color: PAL.crimHi, align: 'center', letter: 5 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------ phone altar */
function drawPhoneAltar() {
  const P = (n) => n / PXS;
  drawBackground(ctx, 'bg_throne', T, { zoom: 1.02, dim: .68 });
  dust(ctx, T, 14, .4);
  drawPhoneCrumbs(P, t('altar.title'));
  let y = P(64);
  txt(ctx, t('altar.title'), W / 2, y + P(18), { size: P(20), color: '#f6f0ff', glow: PAL.violet, blur: 14, align: 'center', letter: .8 });
  txt(ctx, t('altar.sub'), W / 2, y + P(40), { size: P(12), color: 'rgba(215,205,255,0.85)', align: 'center', letter: .4 });
  y += P(58);
  const cards = S.altarCards || ['crimson', 'storm', 'gilded'];
  const cardH = (H - y - P(150)) / 3 - P(11);
  cards.forEach((id, i) => {
    const def = CARD_DEFS.find(c => c.id === id);
    const cy = y + i * (cardH + P(12));
    const chosen = S.altarChosen === id;
    const dim = S.altarChosen && !chosen;
    ctx.save(); ctx.globalAlpha = dim ? .4 : 1;
    rrPath(ctx, 20, cy, W - 40, cardH, 12);
    ctx.fillStyle = vGrad(ctx, 0, cy, cardH, 0, [[0, chosen ? rgba(def.col, .3) : 'rgba(14,18,34,0.97)'], [1, 'rgba(4,8,16,0.98)']]);
    ctx.fill();
    ctx.strokeStyle = chosen ? def.col : rgba(def.col, .45); ctx.lineWidth = chosen ? 2.6 : 1.4; ctx.stroke();
    ctx.restore();
    drawSymbol(ctx, def.sym, 20 + P(56), cy + cardH / 2, P(74), { glowBlur: 12, alpha: dim ? .4 : 1 });
    txt(ctx, t(def.name), 20 + P(112), cy + P(30), { size: P(15), color: '#f6f0ff', align: 'left', letter: .3 });
    txt(ctx, t('altar.lv', { n: S.syn[id] }), 20 + P(112), cy + P(50), { size: P(11), color: def.col, align: 'left' });
    wrapText(t(def.fx), 20 + P(112), cy + P(72), W - 40 - P(230), P(18), P(12), { color: 'rgba(222,230,252,0.92)', maxLines: 2 });
    if (!S.altarChosen) {
      const bw = P(110), bh = P(56), bx = W - 20 - bw - P(12), by = cy + cardH / 2 - bh / 2;
      btn('pk' + id, bx, by, bw, bh, t('altar.choose'), { primary: true, size: P(12), letter: .2, onClick: () => pickPact(id) });
    }
    y = cy;
  });
  if (S.altarChosen) {
    btn('p_altargo', 24, H - P(96), W - 48, P(72), t('altar.continue'), { primary: true, size: P(17), onClick: gotoMap });
  }
}

/* ------------------------------------------------------------ phone options */
function drawPhoneOptions() {
  const P = (n) => n / PXS;
  drawBackground(ctx, 'bg_arcade', T, { zoom: 1.03, dim: .74 });
  drawPhoneCrumbs(P, t('options.title'));
  let y = P(70);
  txt(ctx, t('options.language'), P(24), y, { size: P(13), color: PAL.gold });
  y += P(12);
  LANGS.forEach((lg, i) => {
    const bw = (W - P(48) - P(12)) / 2, bh = P(40), bx = P(24) + (i % 2) * (bw + P(12)), by = y + ((i / 2) | 0) * (bh + P(8));
    const sel = LANG === lg;
    ctx.save(); rrPath(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = sel ? 'rgba(37,232,255,0.2)' : 'rgba(10,20,34,0.88)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.cyan : 'rgba(95,155,205,0.35)'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke(); ctx.restore();
    txt(ctx, LANG_LABEL[lg], bx + bw / 2, by + bh / 2 + 1, { size: P(14), color: sel ? '#eafcff' : 'rgba(210,235,252,0.85)', align: 'center' });
    hot('pl' + lg, bx, by, bw, bh, () => { applyLang(lg); saveOpts(); sfx('click', .6); });
  });
  y += 2 * (P(40) + P(8));
  uSlider('pcrt', P(24), y, W - P(48), OPT.crt, t('options.crt'), PAL.cyan, P(12));
  y += P(44);
  uSlider('pbgm', P(24), y, W - P(48), OPT.bgm, t('options.bgm'), PAL.gold, P(12));
  y += P(44);
  uSlider('psfx', P(24), y, W - P(48), OPT.sfx, t('options.sfx'), PAL.mag, P(12));
  y += P(44);
  uToggle('pshake', P(24), y, W - P(48), t('options.shake'), OPT.shake, v => { OPT.shake = v; }, P(12));
  y += P(44);
  if (HAPTIC_OK) uToggle('phaptic', P(24), y, W - P(48), t('options.haptic'), OPT.haptic, v => { OPT.haptic = v; if (v) vibrate(20); }, P(12));
  else txt(ctx, t('options.haptic.off'), P(24), y + P(16), { size: P(11), color: 'rgba(160,200,235,0.6)', align: 'left' });
  y += P(48);

  /* v2.2 — presentation: cut-in level, animation speed, timing overlay */
  txt(ctx, t('options.fx'), P(24), y, { size: P(12), color: PAL.gold });
  y += P(10);
  FX_LEVELS.forEach((lv, i) => {
    const bw = (W - P(48) - P(16)) / 3, bh = P(38), bx = P(24) + i * (bw + P(8)), by = y;
    const sel = (OPT.fx || 'full') === lv;
    ctx.save(); rrPath(ctx, bx, by, bw, bh, 7);
    ctx.fillStyle = sel ? 'rgba(255,205,120,0.22)' : 'rgba(10,20,34,0.85)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.gold : 'rgba(95,155,205,0.35)'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke(); ctx.restore();
    txt(ctx, t('options.fx.' + lv), bx + bw / 2, by + bh / 2 + 1, { size: P(12), color: sel ? PAL.goldHi : 'rgba(205,232,252,0.82)', align: 'center' });
    hot('pfx' + lv, bx, by, bw, bh, () => { OPT.fx = lv; saveOpts(); sfx('click', .6); });
  });
  y += P(54);
  txt(ctx, t('options.anim'), P(24), y, { size: P(12), color: PAL.gold });
  [1, 1.5].forEach((v, i) => {
    const bw = P(64), bh = P(38), bx = P(24) + i * (bw + P(8)), by = y + P(8);
    const sel = (OPT.anim || 1) === v;
    ctx.save(); rrPath(ctx, bx, by, bw, bh, 7);
    ctx.fillStyle = sel ? 'rgba(37,232,255,0.18)' : 'rgba(10,20,34,0.85)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.cyan : 'rgba(95,155,205,0.35)'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke(); ctx.restore();
    txt(ctx, '×' + (v === 1 ? '1' : '1.5'), bx + bw / 2, by + bh / 2 + 1, { size: P(12), color: sel ? '#eafcff' : 'rgba(205,232,252,0.82)', align: 'center' });
    hot('panim' + v, bx, by, bw, bh, () => { OPT.anim = v; saveOpts(); sfx('click', .6); });
  });
  uToggle('ptele', W / 2 + P(10), y + P(16), W / 2 - P(36), t('options.tele'), OPT.tele, v => { OPT.tele = v; }, P(10));
  y += P(56);

  const halfW = (W - P(48) - P(12)) / 2;
  btn('p_erase', P(24), y, halfW, P(44), t('options.erase'), { size: P(12), onClick: () => { clearRun(); SHOPMSG = { text: t('options.erased'), t: 0 }; sfx('deny', .6); } });
  btn('p_tut', P(24) + halfW + P(12), y, halfW, P(44), t('options.tut'), { size: P(12), onClick: () => gotoTutorial('menu') });
  if (SHOPMSG) txt(ctx, SHOPMSG.text, W / 2, y + P(56), { size: P(11), color: PAL.goldHi, align: 'center' });
  btn('p_optback', 24, H - P(88), W - 48, P(66), t('options.back'), { primary: true, size: P(16), onClick: () => { SCR = OPT_BACK === 'battle' ? 'battle' : OPT_BACK === 'runmap' ? 'map' : 'title'; if (SCR === 'battle' && S) S.paused = true; } });
}

/* ------------------------------------------------------------ phone end */
function drawPhoneEnd() {
  const P = (n) => n / PXS;
  const win = S && S.result === 'victory';
  drawBackground(ctx, win ? 'bg_throne' : 'bg_arcade', T, { zoom: 1.03, dim: .82 });
  fitText(ctx, win ? t('end.victory') : t('end.defeat'), W / 2, H * 0.30, W - P(28), {
    font: 'Cinzel', weight: 900, size: P(30), color: win ? '#fff3d4' : '#ffc2cc', glow: win ? PAL.gold : PAL.crim, blur: 28, letter: 2, align: 'center'
  });
  txt(ctx, win ? t('end.victory.sub') : t('end.defeat.sub', { n: S ? S.node : 1 }), W / 2, H * 0.30 + P(46), {
    size: P(13), color: win ? PAL.goldHi : 'rgba(255,185,195,0.9)', align: 'center', letter: .6
  });
  if (S) txt(ctx, t('end.stats', { spins: S.statsLine.spins, matches: S.statsLine.matches, nudges: S.statsLine.nudges }), W / 2, H * 0.30 + P(76), {
    size: P(12), color: 'rgba(205,230,250,0.75)', align: 'center'
  });
  btn('pe_save', 40, H * 0.455, (W - 80 - P(10)) / 2, P(46), t('share.save'), { size: P(12), letter: .5, onClick: saveCard });
  btn('pe_copy', 40 + (W - 80 - P(10)) / 2 + P(10), H * 0.455, (W - 80 - P(10)) / 2, P(46), t('share.copy'), { size: P(12), letter: .5, onClick: copyCard });
  btn('pe_new', 40, H * 0.56, W - 80, P(70), t('end.retry'), { primary: true, size: P(18), letter: ls(2), onClick: () => gotoArmory('run') });
  btn('pe_title', 40, H * 0.56 + P(82), W - 80, P(62), t('end.title'), { size: P(15), onClick: gotoTitle });
  txt(ctx, t('brand.ver'), W - 24, H - 20, { size: P(11), color: 'rgba(140,185,220,0.6)', align: 'right' });
}

/* ------------------------------------------------------------ phone demo gate */
/* v2.2.1 — same panel as the desktop, one column, scaled to the handset: the
   whole block shrinks (f) on short screens instead of spilling off the canvas. */
function drawPhoneDemo() {
  const st = S || {};
  const cssH = H * PXS;
  const f = clamp(cssH / 800, 0.74, 1.06);
  const P = (n) => n * f / PXS;
  const a = clamp((T - DEMO_T0) / 0.45, 0, 1);
  drawBackground(ctx, 'bg_throne', T, { zoom: 1.02, dim: .86 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowDisc(ctx, W / 2, H * 0.3, W * 0.52, 'rgba(255,190,80,0.2)', .9);
  ctx.restore();
  dust(ctx, T, 16, .4);

  const px = P(14), ph = Math.min(P(620), H * 0.92), py = Math.round(Math.max(H * 0.03, (H - ph) / 2)), pw = W - P(28);
  ctx.save(); ctx.globalAlpha = a;
  panel(ctx, px, py, pw, ph, {
    r: 12, stroke: 'rgba(255,205,120,0.55)', glow: 'rgba(255,170,50,0.4)', glowBlur: 22,
    top: 'rgba(20,15,10,0.94)', bot: 'rgba(5,7,12,0.97)'
  });
  brackets(ctx, px + P(8), py + P(8), pw - P(16), ph - P(16), P(26), 'rgba(255,225,170,0.5)', P(1.6));
  ctx.restore();

  let y = py + P(20);
  neonText(ctx, t('demo.kicker'), W / 2, y, { size: P(10), color: 'rgba(255,222,164,0.85)', glow: 'rgba(255,180,70,0.5)', blur: P(8), letter: .8 });
  y += P(34);
  fitText(ctx, t('demo.title'), W / 2, y, pw - P(40), { font: 'Cinzel', weight: 900, size: P(28), color: '#fff4d8', glow: PAL.gold, blur: P(26), letter: 1, align: 'center' });
  y += P(26);
  fitText(ctx, t('demo.sub'), W / 2, y, pw - P(40), { size: P(13), color: PAL.goldHi, glow: 'rgba(255,180,70,0.55)', blur: P(10), letter: 1.2, align: 'center' });
  y += P(20);
  fitText(ctx, t('demo.stats', { w: DEMO_LAST_WAVE, g: fmt(st.gold || 0), r: (st.relics || []).length }), W / 2, y, pw - P(40), { size: P(10), color: 'rgba(214,232,250,0.72)', align: 'center', letter: .4 });
  y += P(14);
  hairline(ctx, px + P(34), y, pw - P(68), 'rgba(255,205,120,0.28)');
  y += P(20);

  const cells = [
    ['01', t('demo.f1'), t('demo.f1.d')],
    ['02', t('demo.f2'), t('demo.f2.d')],
    ['03', t('demo.f3'), t('demo.f3.d')],
    ['04', t('demo.f4'), t('demo.f4.d')]
  ];
  cells.forEach(([num, head, desc]) => {
    const cx = px + P(26);
    ctx.save();
    ctx.translate(cx - P(12), y - P(5)); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = PAL.gold; ctx.globalAlpha = .85; ctx.fillRect(-P(2.6), -P(2.6), P(5.2), P(5.2));
    ctx.restore();
    txt(ctx, num, cx + P(2), y, { size: P(8.5), color: 'rgba(255,205,120,0.62)', align: 'left', letter: .8 });
    fitText(ctx, head, cx + P(22), y, pw - P(80), { size: P(14), color: '#f6ead2', align: 'left', letter: .3 });
    fitText(ctx, desc, cx + P(22), y + P(16), pw - P(80), { size: P(10.5), color: 'rgba(198,220,242,0.78)', align: 'left', letter: .1, weight: 600 });
    y += P(42);
  });

  y += P(4);
  hairline(ctx, px + P(34), y, pw - P(68), 'rgba(255,205,120,0.22)');
  y += P(20);
  fitText(ctx, t('demo.price'), W / 2, y, pw - P(40), { size: P(15), color: '#ffd98a', glow: 'rgba(255,170,40,0.6)', blur: P(12), letter: .8, align: 'center' });
  y += P(26);
  /* v2.2.2 — build card handoff, two taps, no account */
  const hw = (pw - P(44) - P(10)) / 2;
  btn('pd_save', px + P(22), y, hw, P(38), t('share.save'), { size: P(11), letter: .4, onClick: saveCard });
  btn('pd_copy', px + P(22) + hw + P(10), y, hw, P(38), t('share.copy'), { size: P(11), letter: .4, onClick: copyCard });
  y += P(46);
  btn('pd_again', px + P(22), y, pw - P(44), P(54), t('demo.play'), { primary: true, size: P(16), letter: 1.2, onClick: demoAgain });
  y += P(62);
  fitText(ctx, t('demo.wish'), W / 2, y, pw - P(44), { size: P(10), color: 'rgba(255,226,176,0.8)', align: 'center', letter: .2 });
  y += P(16);
  btn('pd_title', W / 2 - P(80), y, P(160), P(34), t('demo.titlebtn'), { size: P(11), onClick: gotoTitle });
  txt(ctx, t('brand.ver'), W - P(20), H - P(16), { size: P(9), color: 'rgba(140,185,220,0.55)', align: 'right', letter: .2 });
}

/* ------------------------------------------------------------ phone build card */
/* v2.2.2 — the card on one column: image on top at full width, the two actions
   under it, close at the bottom.  Sized in CSS px so a 374-wide handset gets
   the same layout as a 430-wide one. */
function drawCardPhone() {
  const img = S && S.cardImg;
  if (!img) return;
  const P = (n) => n / PXS;
  ctx.save();
  ctx.fillStyle = '#02040a'; ctx.fillRect(0, 0, W, H);
  const cw = Math.min(W - P(32), P(340));
  const ch = cw * 1350 / 1080;
  const cx0 = (W - cw) / 2;
  const blockCss = (ch + P(150)) * PXS;
  const cy0 = P(Math.max(10, (H * PXS - blockCss) / 2));
  ctx.save();
  ctx.shadowColor = 'rgba(255,180,60,0.4)'; ctx.shadowBlur = P(26);
  ctx.drawImage(img, cx0, cy0, cw, ch);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,205,120,0.5)'; ctx.lineWidth = P(1.4);
  ctx.strokeRect(cx0, cy0, cw, ch);

  let y = cy0 + ch + P(16);
  fitText(ctx, t('share.hint'), W / 2, y, cw, { size: P(10), color: 'rgba(198,224,248,0.82)', align: 'center', letter: .2 });
  y += P(18);
  const hw = (cw - P(10)) / 2;
  btn('pc_save', cx0, y, hw, P(46), t('share.save'), { primary: true, size: P(11), letter: .4, onClick: saveCard });
  btn('pc_copy', cx0 + hw + P(10), y, hw, P(46), t('share.copy'), { size: P(11), letter: .4, onClick: copyCard });
  y += P(54);
  btn('pc_close', cx0, y, cw, P(40), t('share.close'), { size: P(11), onClick: closeCard });
  if (SHARE_MSG) txt(ctx, SHARE_MSG.text, W / 2, y + P(54), { size: P(10), color: PAL.goldHi, align: 'center', letter: .3 });
  ctx.restore();
}

/* ------------------------------------------------------------ phone crumbs */
function drawPhoneCrumbs(P, title) {
  const g = ctx.createLinearGradient(0, 0, 0, P(60));
  g.addColorStop(0, 'rgba(3,6,13,0.96)'); g.addColorStop(1, 'rgba(3,6,13,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, P(60));
  neonText(ctx, 'CHEAT REEL', P(14), P(36), { font: 'Cinzel', weight: 900, size: P(14), color: '#ffe8b4', glow: 'rgba(255,180,70,0.85)', blur: 10, align: 'left', letter: .6 });
  /* v2.2 — the codex button exists on every phone screen, not only in battle */
  const cw = P(46);
  uChip('pc_codex', W - P(14) - cw, P(8), cw, P(34), t('hud.codex'), PAL.violet, () => { UI.codex = !UI.codex; }, { size: P(9) });
  txt(ctx, title, W - P(14) - cw - P(8), P(30), { size: P(10), color: 'rgba(170,215,245,0.85)', align: 'right', letter: .2 });
}

/* ------------------------------------------------------------ phone symbol tip */
function uPhoneTip() {
  if (!UI.tip || !UI.tip.sym) return;
  const P = (n) => n / PXS;
  const d = SYM[UI.tip.sym]; if (!d) return;
  const w = Math.min(W - P(24), P(250)), h = P(46);
  const x = (W - w) / 2, y = CABLIVE.y + CABLIVE.h - h - P(6);
  panel(ctx, x, y, w, h, { r: 8, stroke: rgba(d.color, .7), glow: rgba(d.color, .3) });
  drawSymbolTile(ctx, UI.tip.sym, x + P(6), y + P(6), P(34), P(34), { symScale: .6 });
  txt(ctx, symLabel(UI.tip.sym), x + P(48), y + P(16), { size: P(12), color: d.color, align: 'left', letter: .4 });
  fitText(ctx, t(d.role) + ' · ' + t('sympow', { n: d.power.toFixed(2) }), x + P(48), y + P(32), w - P(58), { size: P(10), color: 'rgba(200,228,250,0.85)', align: 'left', letter: 0 });
}

/* ------------------------------------------------------------ dispatch */
function uiRender(dt) {
  UILAST_DT = Math.min(0.05, dt || 0.016);
  UI.t += UILAST_DT;
  UI.tipT = Math.max(0, (UI.tipT || 0) - UILAST_DT);
  if (UI.tipT <= 0) UI.tip = null;
  if (SHOPMSG) { SHOPMSG.t += UILAST_DT; if (SHOPMSG.t > 2.5) SHOPMSG = null; }

  const scr = SCR;
  if (MODE === 'phone') {
    switch (scr) {
      case 'title': drawPhoneTitle(); break;
      case 'tutorial': drawPhoneTutorial(); break;
      case 'armory': drawPhoneArmory(); break;
      case 'options': drawPhoneOptions(); break;
      case 'map': drawPhoneMap(); break;
      case 'battle': drawPhoneBattle(); break;
      case 'shop': drawPhoneShop(); break;
      case 'altar': drawPhoneAltar(); break;
      case 'end': drawPhoneEnd(); break;
      case 'demo': drawPhoneDemo(); break;
      default: drawPhoneTitle();
    }
  } else {
    switch (scr) {
      case 'title': drawDeskTitle(); break;
      case 'tutorial': drawDeskTutorial(); break;
      case 'armory': drawDeskArmory(); break;
      case 'options': drawDeskOptions(); break;
      case 'map': drawDeskMap(); break;
      case 'battle': drawDeskBattle(); break;
      case 'shop': drawDeskShop(); break;
      case 'altar': drawDeskAltar(); break;
      case 'end': drawDeskEnd(); break;
      case 'demo': drawDeskDemo(); break;
      default: drawDeskTitle();
    }
  }
  /* v2.2 — the codex is drawn once, above whatever screen is up (battle, map,
     shop, armory, options, title), instead of only inside the battle pass. */
  if (S && S.cardOpen) { if (MODE === 'phone') drawCardPhone(); else drawCardDesk(); }
  if (UI.codex) {
    if (MODE === 'phone') drawCodexPhone((n) => n / PXS);
    else drawCodex();
  }
  if (SHARE_MSG && !(S && S.cardOpen)) uShareToast();
  // tooltip overlay (desktop hover / phone tap)
  if (!UI.codex && UI.tip) { if (MODE === 'phone') uPhoneTip(); else uTooltip(); }
}

let UILAST_DT = 0.016;

/* ==================================================================
   v2.2 — cinematic cut-in (phone)
   Major triggers take a front band (y 8–92%, 12 px letterboxes) with the face
   at 1.6× and a dialogue strip at 72–82%; the two low-priority triggers (cross
   hand, nudge reversal) only get a compact card in the top-right corner.
   Touch passes straight through: the band is drawn, never hit-tested.
   ================================================================== */
function drawCinePhone(P) {
  const c = S && S.cine;
  if (!c) return;
  const { tIn, tOut } = cinePhases(c);
  const a = Math.min(tIn, 1 - tOut);
  if (a <= 0.001) return;
  const compact = !c.big;
  if (compact) {
    const w = Math.round(W * 0.34), h = Math.round(H * 0.16);
    const x = W - P(12) - w + (1 - easeOut(tIn)) * (w + P(20)) - easeInPow(tOut, 3) * (w + P(20));
    const y = P(96);
    ctx.save();
    ctx.globalAlpha = a;
    panel(ctx, x, y, w, h, { r: 10, stroke: 'rgba(255,205,120,0.8)', glow: 'rgba(255,170,50,0.45)' });
    ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, h - 4); ctx.clip();
    drawCineArt(CINE_ART[c.who], x + 2, y + 2, w - 4, (h - 4) * 0.82, { zoom: 1.06, cx: 0.5, cy: 0.3 });
    ctx.restore();
    const cover = ctx.createLinearGradient(0, y + h * 0.5, 0, y + h);
    cover.addColorStop(0, 'rgba(3,6,13,0)'); cover.addColorStop(1, 'rgba(3,6,13,0.95)');
    ctx.fillStyle = cover; ctx.fillRect(x + 2, y + h * 0.5, w - 4, h * 0.5 - 2);
    fitText(ctx, cineTagText(c), x + P(10), y + h - P(24), w - P(20), { size: P(10), color: PAL.goldHi, align: 'left', letter: .8 * PXS });
    fitText(ctx, c.line, x + P(10), y + h - P(9), w - P(20), { size: P(12), color: '#eaf6ff', align: 'left', letter: 0 });
    ctx.restore();
    return;
  }
  const bandTop = Math.round(H * 0.08), bandBot = Math.round(H * 0.92);
  const bh = bandBot - bandTop;
  const bx = P(12), bw = W - P(24);
  const slide = (1 - easeOut(tIn)) * (W - bx + P(14)) - easeInPow(tOut, 3) * (W - bx + P(14));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(2,4,10,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath(); ctx.rect(bx, bandTop, bw, bh); ctx.clip();
  /* the stage slides in from the right as one plate */
  ctx.translate(slide, 0);
  ctx.fillStyle = '#04070f';
  ctx.fillRect(bx, bandTop, bw, bh);
  drawCineArt(CINE_ART[c.who], bx, bandTop, bw, bh, { zoom: 1.6, cx: 0.5, cy: 0.38 });
  /* letterbox + dialogue plate */
  /* dialogue strip sits exactly in the 72–82% band the board specified */
  const plateH = Math.round(H * 0.10);
  const plateY = Math.round(H * 0.72);
  const pg = ctx.createLinearGradient(0, plateY - plateH * 0.8, 0, plateY + plateH);
  pg.addColorStop(0, 'rgba(3,6,13,0)');
  pg.addColorStop(0.4, 'rgba(3,6,13,0.88)');
  pg.addColorStop(1, 'rgba(3,6,13,0.98)');
  ctx.fillStyle = pg;
  /* the shade runs to the bottom edge so no bright art sits under the line */
  ctx.fillRect(bx, plateY - plateH * 0.8, bw, (bandTop + bh) - (plateY - plateH * 0.8));
  fitText(ctx, cineTagText(c), bx + P(16), plateY + P(6), bw - P(32), { size: P(10), color: PAL.goldHi, align: 'left', letter: 1.4 * PXS });
  const nameMap = { knight: DEF.knight.name, jester: DEF.jester.name, oracle: DEF.oracle.name, warden: t('enemy.warden'), duelist: t('role.elite') };
  fitText(ctx, nameMap[c.who] || '', bx + P(16), plateY + P(32), bw - P(32), { font: 'Cinzel', size: P(19), weight: 900, color: '#fff6e2', glow: PAL.gold, blur: 12, align: 'left', letter: 1 });
  if (c.line) fitText(ctx, c.line, bx + P(16), plateY + P(58), bw - P(32), { size: P(15), color: '#eaf6ff', align: 'left', letter: 0.2 });
  /* frame edges */
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255,205,120,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx, bandTop); ctx.lineTo(bx + bw, bandTop); ctx.moveTo(bx, bandBot); ctx.lineTo(bx + bw, bandBot); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

/* ------------------------------------------------------------------ telemetry (phone) */
function drawTelemetryPhone(P) {
  if (!OPT.tele || !S || !S.battle) return;
  const b = S.battle;
  const lines = [
    t('tele.aim', { n: Math.max(0, 4.5 - (S.aimT || 0)).toFixed(1) }) + ' · ' + (S.enemyScale || 1).toFixed(2) + '×',
    t('tele.nudge', { n: b.nudgeAnim ? Math.round(b.nudgeAnim.t / b.nudgeAnim.dur * 140) : 0 }),
    t('tele.hi', { n: Math.round(Math.max(0, b.matchOn) / 0.35 * 350) }),
    t('tele.cine', { n: S.cine ? Math.round(S.cine.t * 1000) : 0 }) + ' · ' + CINE_COUNT,
    t('tele.combo', { n: (1 + Math.min(2, S.combo * 0.07)).toFixed(2) })
  ];
  const x = P(12), y = P(96), w = P(150), h = P(12) + lines.length * P(11);
  if (y + h > CABLIVE.y) return;
  ctx.save(); ctx.globalAlpha = 0.9;
  panel(ctx, x, y, w, h, { r: 6, stroke: 'rgba(120,255,220,0.45)', shadowBlur: 4 });
  lines.forEach((l, i) => txt(ctx, l, x + P(6), y + P(10) + i * P(11), { size: P(9), color: 'rgba(170,255,230,0.92)', align: 'left', letter: 0 }));
  ctx.restore();
}

/* ------------------------------------------------------------------ tutorial (phone) */
function drawPhoneTutorial() {
  const P = (n) => n / PXS;
  drawBackground(ctx, 'bg_vault', T, { zoom: 1.03, dim: .78 });
  dust(ctx, T, 14, .4);
  drawPhoneCrumbs(P, t('tut.title'));
  let y = P(70);
  neonText(ctx, t('tut.title'), P(24), y, { font: 'Cinzel', weight: 900, size: P(24), color: '#fff3d4', glow: PAL.gold, blur: 16, align: 'left', letter: 1 });
  y += P(20);
  wrapText(t('tut.lead'), P(24), y, W - P(48), P(18), P(12), { color: 'rgba(208,232,252,0.9)', maxLines: 2 });
  y += P(46);
  const rows = [['tut.s1.t', 'tut.s1.d'], ['tut.s2.t', 'tut.s2.d'], ['tut.s3.t', 'tut.s3.d']];
  const rowH = P(86);
  rows.forEach(([tk, dk], i) => {
    ctx.save(); rrPath(ctx, P(16), y, W - P(32), rowH, 10);
    ctx.fillStyle = 'rgba(10,20,36,0.82)'; ctx.fill();
    ctx.strokeStyle = i === 1 ? 'rgba(255,205,120,0.6)' : 'rgba(90,150,200,0.28)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    txt(ctx, t(tk), P(30), y + P(22), { size: P(12), color: i === 1 ? PAL.goldHi : PAL.cyanHi, align: 'left', letter: .4 });
    wrapText(t(dk), P(30), y + P(42), W - P(60), P(16), P(11), { color: 'rgba(200,228,250,0.9)', maxLines: 2 });
    y += rowH + P(8);
  });
  /* reel 3 is the one that is set */
  const dx = P(24), dy = y + P(6);
  for (let cc = 0; cc < 3; cc++) {
    for (let r = 0; r < 3; r++) {
      const sym = cc === 2 ? (r === 0 ? 'chip' : 'seven') : ['sword', 'bolt', 'star', 'dice', 'goblet', 'chip'][(cc * 3 + r) % 6];
      drawSymbolTile(ctx, sym, dx + cc * P(46), dy + r * P(32), P(40), P(28), { symScale: .48, pay: r === 1 });
    }
  }
  ctx.save();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.2; ctx.shadowColor = PAL.gold; ctx.shadowBlur = 14;
  rrPath(ctx, dx + 2 * P(46) - 2, dy - 2, P(44), P(96), 6); ctx.stroke();
  ctx.restore();
  txt(ctx, '▲', dx + 2 * P(46) + P(20), dy + P(112), { size: P(18), color: PAL.goldHi, align: 'center', glow: PAL.gold, blur: 8 });
  wrapText(t('tut.fxnote'), P(196), dy + P(14), W - P(220), P(16), P(11), { color: 'rgba(160,200,235,0.82)', maxLines: 3 });
  btn('p_tutgo', P(16), H - P(150), W - P(32), P(72), t('tut.go'), { primary: true, size: P(18), letter: ls(2), onClick: tutorialGo });
  btn('p_tutback', P(16), H - P(72), W - P(32), P(56), TUT_FROM === 'run' ? t('armory.back') : t('tut.back'), { size: P(13), onClick: () => { SCR = TUT_FROM === 'run' ? 'armory' : 'title'; } });
}
