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
  const P = (n) => n / PXS;
  /* ---- vertical bands (logical px) ---- */
  const ctrlH = Math.max(P(96), Math.round(H * 0.118));
  const ctrlY = H - P(14) - ctrlH;
  const nextH = Math.max(P(58), Math.round(H * 0.084));
  const nextY = ctrlY - P(10) - nextH;
  const rigY = nextY - P(22);
  const cabX = P(12), cabW = W - 2 * cabX;
  const cabY = Math.round(H * 0.395);
  const cabH = rigY - cabY - P(4);
  const allyY = P(76), allyH = P(58);
  const floor = cabY - P(6);

  const bgKey = b.kind === 'boss' ? 'bg_throne' : b.kind === 'elite' ? 'bg_vault' : 'bg_arcade';
  drawBackground(ctx, bgKey, T, { zoom: 1.02, dim: .6 });
  dust(ctx, T, 18, .45);

  /* ---- HUD ---- */
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, P(120));
  g.addColorStop(0, 'rgba(3,6,13,0.97)'); g.addColorStop(1, 'rgba(3,6,13,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, P(120));
  ctx.restore();
  neonText(ctx, 'CHEAT REEL', P(12), P(22), { font: 'Cinzel', weight: 900, size: P(17), color: '#ffe8b4', glow: 'rgba(255,180,70,0.85)', blur: 10, align: 'left', letter: .6 });
  uChip('p_pause', W - P(12) - P(32), P(8), P(32), P(26), '❚❚', PAL.steel, () => { S.paused = !S.paused; }, { size: P(11) });
  uChip('p_codex', W - P(12) - P(32) - P(6) - P(74), P(8), P(74), P(26), t('hud.codex'), PAL.violet, () => { UI.codex = !UI.codex; }, { size: P(11) });
  uChip('p_lang', W - P(12) - P(32) - P(6) - P(74) - P(6) - P(42), P(8), P(42), P(26), LANG.toUpperCase(), PAL.violet, () => gotoOptions('battle'), { size: P(11) });

  const r2 = P(40);
  pill(ctx, P(12), r2, P(94), P(26), t('hud.wave', { n: S.node }), PAL.cyan, { size: P(11) });
  coinFace(ctx, P(12) + P(104), r2 + P(13), P(9), 1);
  txt(ctx, fmt(S.gold), P(12) + P(118), r2 + P(14), { size: P(18), color: '#ffe6a8', align: 'left', letter: .2 });
  const hpv = clamp(S.hp / S.maxhp, 0, 1);
  txt(ctx, t('hud.vitality') + ' ' + Math.round(S.hp) + '/' + S.maxhp, W - P(12), r2 + P(2), { size: P(11), color: '#c8ffe6', align: 'right', letter: .2 });
  bar(ctx, W - P(12) - P(122), r2 + P(12), P(122), P(12), hpv, hpv < .3 ? PAL.crim : PAL.em, { r: 4 });

  /* ---- world: enemies, then the squad strip on top ---- */
  b.enemies.forEach(e => uEnemyPhone(e, P));
  uAllyRowPhone(P, allyY, allyH);

  /* ---- reels ---- */
  uCabinet(cabX, cabY, cabW, cabH);

  /* ---- rig ---- */
  const ready = S.nudges > 0;
  const rigv = clamp(S.rig / 100, 0, 1);
  uLabel(t('hud.rig'), cabX, rigY + P(11), { size: P(11), color: ready ? PAL.goldHi : C_LABEL });
  txt(ctx, t('hud.combo', { n: S.combo }), cabX + cabW / 2, rigY + P(11), { size: P(12), color: S.combo > 0 ? PAL.goldHi : 'rgba(160,195,225,0.45)', align: 'center', letter: .4 });
  txt(ctx, ready ? t('hud.rig.ready') + '  ×' + S.nudges : Math.round(S.rig) + '%', cabX + cabW, rigY + P(11), { size: P(12), color: ready ? PAL.goldHi : C_LABEL, align: 'right', letter: .4 });
  bar(ctx, cabX, rigY + P(16), cabW, P(12), rigv, ready ? PAL.gold : PAL.cyan, { r: 5 });
  if (S.aiming && S.nudges > 0) txt(ctx, t('hud.aim'), cabX + cabW / 2, rigY - P(2), { size: P(11), color: PAL.violetHi, align: 'center', letter: .6 });

  /* ---- next spin ---- */
  panel(ctx, cabX, nextY, cabW, nextH, { r: 10, stroke: 'rgba(255,205,120,0.36)' });
  uLabel(t('hud.next'), cabX + P(10), nextY + P(18), { size: P(12), color: 'rgba(255,225,170,0.95)' });
  txt(ctx, t('hud.next.sub'), cabX + P(10), nextY + P(34), { size: P(10), color: 'rgba(255,225,170,0.6)', align: 'left', letter: .2 });
  const rerollW = P(78);
  const bs = nextH - P(12);
  const gapC = P(6);
  const cellsW = 3 * bs + 2 * gapC;
  const startX = cabX + cabW - rerollW - P(10) - P(6) - cellsW;
  const bf = b.bossFx;
  const mask = bf && bf.mask ? (bf.maskCell === undefined ? (bf.maskCell = (Math.random() * 3) | 0) : bf.maskCell) : -1;
  for (let c = 0; c < 3; c++) {
    const bx = startX + c * (bs + gapC), by = nextY + P(6);
    if (c === mask) {
      ctx.save(); rrPath(ctx, bx, by, bs, bs, 6); ctx.fillStyle = 'rgba(255,60,90,0.12)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,90,120,0.65)'; ctx.setLineDash([6, 6]); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      txt(ctx, '?', bx + bs / 2, by + bs / 2 + 1, { size: P(22), color: PAL.crimHi, align: 'center' });
    } else {
      drawSymbolTile(ctx, S.preview[c], bx, by, bs, bs, { symScale: .62 });
    }
  }
  btn('p_reroll', cabX + cabW - rerollW - P(10), nextY + P(6), rerollW, nextH - P(12), t('common.reroll') + '\n' + S.rerolls, { size: P(11), letter: .2, onClick: rerollPreview });

  /* ---- controls ---- */
  const nw = P(116);
  btn('p_spin', cabX, ctrlY, cabW - nw - P(12), ctrlH, b.spin.active ? t('hud.spinning') : t('hud.spin'), {
    primary: !b.spin.active && !b.over, size: P(24), letter: ls(2), onClick: startSpin
  });
  const nx2 = cabX + cabW - nw;
  const half = (ctrlH - P(10)) / 2;
  uGlyphBtn('p_nup', nx2, ctrlY, nw, half, '▲', PAL.gold, () => nudgeColumn(NUDGESEL, -1), { pulse: S.hintPulse > 0 || ready });
  uGlyphBtn('p_ndn', nx2, ctrlY + half + P(10), nw, half, '▼', PAL.gold, () => nudgeColumn(NUDGESEL, 1));
  txt(ctx, t('hud.nudge') + ' ' + (NUDGESEL + 1) + ' ×' + S.nudges, nx2 + nw / 2, ctrlY - P(6), { size: P(11), color: ready ? PAL.goldHi : C_DIM, align: 'center', letter: .2 });

  uFx(UILAST_DT); uFloats(UILAST_DT);
  if (S.bossIntro > 0) drawBossIntroPhone(P);
  if (b.over && !b.defeat) drawClearCardPhone(P);
  if (b.defeat) {
    ctx.save(); ctx.globalAlpha = clamp(b.defeatT / 1.2, 0, 1);
    ctx.fillStyle = 'rgba(20,2,8,0.62)'; ctx.fillRect(0, 0, W, H);
    neonText(ctx, t('battle.defeat'), W / 2, H / 2, { font: 'Cinzel', weight: 900, size: P(34), color: '#ffc2cc', glow: PAL.crim, blur: 26, letter: 2 });
    ctx.restore();
  }
  if (S.paused) drawPausePhone(P);
  if (UI.codex) drawCodexPhone(P);
}

function uAllyRowPhone(P, y, h) {
  const act = S.crew.filter(c => !DEF[c.id].house);
  const w = (W - 48 - 16) / 3;
  act.forEach((c, i) => {
    const d = DEF[c.id];
    const x = 24 + i * (w + 8);
    const pose = S.battle ? S.battle.heroPose[i] : 0;
    ctx.save(); rrPath(ctx, x, y, w, h, 9);
    ctx.fillStyle = pose > 0 ? rgba(heroColor(c), .3) : 'rgba(9,17,30,0.86)'; ctx.fill();
    ctx.strokeStyle = rgba(heroColor(c), pose > 0 ? .95 : .5); ctx.lineWidth = pose > 0 ? 2 : 1.2; ctx.stroke();
    ctx.restore();
    ctx.save(); rrPath(ctx, x + 4, y + 4, h - 8, h - 8, 6); ctx.clip();
    ctx.fillStyle = 'rgba(4,9,18,0.9)'; ctx.fillRect(x + 4, y + 4, h - 8, h - 8);
    drawSpriteCrop(ctx, d.key, d.face[0], d.face[2], d.face[1] - d.face[0], d.face[3] - d.face[2], x + 4, y + 4, h - 8, h - 8, 1);
    ctx.restore();
    fitText(ctx, d.name, x + h, y + P(18), w - h - 10, { size: P(12), color: '#eaf5ff', glow: heroColor(c), blur: 5, align: 'left', letter: 0 });
    const hpv = S ? clamp(S.hp / S.maxhp, 0, 1) : 1;
    bar(ctx, x + h, y + P(26), w - h - 12, P(10), hpv, hpv < .3 ? PAL.crim : PAL.em, { r: 3 });
    if (S.battle) S.battle.heroPose[i] = Math.max(0, pose - 0.05);
  });
}

function uEnemyPhone(e, P) {
  if (!e.alive) {
    if (e.deadT < 0.7) {
      ctx.save(); ctx.globalAlpha = 1 - e.deadT / 0.7;
      stand(e.key, e.x, e.y, e.h * (1 - e.deadT * 0.2), { col: PAL.crim, glow: .1, shadow: false });
      ctx.restore();
    }
    return;
  }
  const lunge = e.lunge > 0 ? Math.sin((1 - e.lunge / 0.45) * Math.PI) * 14 : 0;
  const jit = e.hit > 0 ? (Math.random() - 0.5) * 6 : 0;
  stand(e.key, e.x - lunge + jit, e.y, e.h, { col: e.boss ? PAL.gold : PAL.crim, glow: e.boss ? .3 : .2, flash: e.flash });
  const py = e.plateY || (e.y - e.h - 92);
  if (e.boss) {
    const bw = W - P(24), bx = P(12);
    panel(ctx, bx, py, bw, P(50), { r: 9, stroke: 'rgba(255,205,120,0.55)', glow: 'rgba(255,180,60,0.3)' });
    txt(ctx, t('enemy.warden'), bx + P(8), py + P(13), { size: P(13), color: '#fff3d4', align: 'left', letter: .4 });
    txt(ctx, t('battle.phase', { n: e.phase }), bx + bw - P(8), py + P(13), { size: P(11), color: PAL.crimHi, align: 'right' });
    bar(ctx, bx + P(8), py + P(20), bw - P(16), P(12), e.hp / e.maxhp, PAL.gold, { r: 4 });
    txt(ctx, fmt(Math.max(0, Math.round(e.hp))) + ' / ' + fmt(e.maxhp), bx + P(8), py + P(44), { size: P(11), color: 'rgba(255,235,200,0.92)', align: 'left' });
    txt(ctx, e.phase === 3 ? t('boss.fx3', { sym: symLabel((S.battle.bossFx || {}).seizeSym || 'chip') }) : e.phase === 2 ? t('boss.fx2') : t('boss.fx1'), bx + bw - P(8), py + P(44), { size: P(11), color: 'rgba(255,190,190,0.9)', align: 'right', letter: .2 });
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
  const w = W - P(40), x = P(20), h = P(150), y = CABLIVE.y + CABLIVE.h + P(56);
  panel(ctx, x, y, w, h, { r: 14, stroke: 'rgba(255,205,120,0.75)', glow: 'rgba(255,180,60,0.55)' });
  neonText(ctx, t('battle.clear'), x + w / 2, y + P(52), { font: 'Cinzel', weight: 900, size: P(30), color: '#fff3d4', glow: PAL.gold, blur: 24, letter: 2 });
  txt(ctx, t('battle.reward', { n: fmt(S.lastReward || 0) }), x + w / 2, y + P(100), { size: P(22), color: PAL.goldHi, align: 'center' });
  txt(ctx, t('battle.heal', { n: S.lastHeal || 0 }), x + w / 2, y + P(132), { size: P(16), color: PAL.em, align: 'center' });
  txt(ctx, t('hud.combo', { n: S.combo }), x + w / 2, y + P(164), { size: P(15), color: 'rgba(205,235,255,0.85)', align: 'center' });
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
  uChip('pc_close', x + w - P(60), y + P(14), P(44), P(36), '✕', PAL.steel, () => { UI.codex = false; }, { size: P(16) });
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
  cy += P(10);
  HANDS.forEach((hh, i) => {
    const by = cy + i * P(46);
    hh.need.forEach((s, j) => drawSymbolTile(ctx, s, x + P(18) + j * P(30), by, P(26), P(26), { symScale: .58 }));
    txt(ctx, t(hh.key + '.name'), x + P(18) + P(100), by + P(10), { size: P(12), color: '#f2f8ff', align: 'left', letter: .2 });
    txt(ctx, t(hh.key + '.fx'), x + P(18) + P(100), by + P(24), { size: P(11), color: 'rgba(190,225,250,0.8)', align: 'left', letter: 0 });
  });
  cy += 3 * P(46) + P(16);
  uLabel(t('codex.relics') + '  ' + S.relics.length + '/8', x + P(18), cy, { size: P(13), color: 'rgba(255,225,170,0.95)' });
  cy += P(10);
  ITEMS.forEach((it, i) => {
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
  txt(ctx, t('menu.hint.tap'), W / 2, by + P(16), { size: P(12), color: 'rgba(170,210,242,0.7)', align: 'center', letter: .8 });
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
    drawSpriteCrop(ctx, d.key, d.face[0], d.face[2], d.face[1] - d.face[0], d.face[3] - d.face[2], 25, y + P(4), P(44), rowH - P(8), 1);
    ctx.restore();
    fitText(ctx, d.name, 25 + P(54), y + P(20), W - 130, { size: P(13), color: '#eaf5ff', glow: heroColor(c), blur: 6, align: 'left', letter: .2 });
    txt(ctx, t(d.role) + ' · ' + uStatLine(d), 25 + P(54), y + P(37), { size: P(11), color: heroColor(c), align: 'left', letter: .2 });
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
    ctx.save(); rrPath(ctx, bx, y, bw - P(8), P(38), 7);
    ctx.fillStyle = sel ? rgba(a.col, .2) : 'rgba(10,20,34,0.8)'; ctx.fill();
    ctx.strokeStyle = sel ? a.col : 'rgba(90,150,200,0.28)'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke(); ctx.restore();
    txt(ctx, t(a.key), bx + P(8), y + P(15), { size: P(11), color: '#e6f2ff', align: 'left', letter: .2 });
    txt(ctx, t(a.fx), bx + P(8), y + P(30), { size: P(10), color: 'rgba(170,212,240,0.8)', align: 'left', letter: 0 });
    hot('pa' + i, bx, y, bw - P(8), P(38), () => { c.aura = i; saveCrew(); sfx('click', .5); });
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
    fitText(ctx, t(sk.key), bx + bw / 2, y + P(17), bw - P(10), { size: P(11), color: '#e6f2ff', align: 'center', letter: 0 });
    fitText(ctx, t(sk.fx), bx + bw / 2, y + P(32), bw - P(10), { size: P(10), color: 'rgba(170,212,240,0.8)', align: 'center', letter: 0 });
    hot('ps' + i, bx, y, bw, P(40), () => { c.skin = i; saveCrew(); sfx('click', .5); });
  });
  y += P(50);

  const st = crewStats();
  fitText(ctx, t('armory.squad') + '  ' + t('armory.atk') + ' ' + Math.round(st.dmgMul * 100) + '% · ' + t('armory.crit') + ' ' + Math.round(st.crit * 100) + '% · ' + t('armory.hp') + ' ' + st.maxHp + ' · ' + t('armory.gold') + ' ' + Math.round(st.goldMul * 100) + '%',
    24, y + P(10), W - 48, { size: P(11), color: 'rgba(200,230,250,0.85)', align: 'left', letter: .2 });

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

  let y = P(52);
  panel(ctx, 20, y, W - 40, P(118), { r: 10 });
  txt(ctx, t('map.title'), 34, y + P(20), { size: P(16), color: '#f2f8ff', glow: PAL.cyan, blur: 8, align: 'left', letter: .4 });
  txt(ctx, t('map.relics') + ' ' + S.relics.length + '/8', W - 34, y + P(20), { size: P(11), color: 'rgba(190,225,250,0.85)', align: 'right' });
  coinFace(ctx, 40, y + P(44), P(9), 1);
  txt(ctx, fmt(S.gold), 56, y + P(45), { size: P(16), color: '#ffe6a8', align: 'left' });
  txt(ctx, Math.round(S.hp) + ' / ' + S.maxhp, 150, y + P(45), { size: P(12), color: '#c8ffe6', align: 'left' });
  bar(ctx, 34, y + P(56), W - 68, P(12), S.hp / S.maxhp, S.hp / S.maxhp < .3 ? PAL.crim : PAL.em, { r: 4 });
  [['crimson', PAL.crim], ['storm', PAL.orange], ['gilded', PAL.gold]].forEach(([k, col], i) => {
    pill(ctx, 34 + i * P(96), y + P(76), P(88), P(22), t('hud.syn.' + k) + ' ' + S.syn[k], col, { size: P(10) });
  });
  y += P(130);

  // graph — start at the bottom, boss at the top
  const mapTop = y + P(18);
  const mapH = Math.min(H * 0.52, H - mapTop - P(120));
  const gx = (x) => W / 2 + (x - 640) / 344 * (W / 2 - P(40));
  const gy = (yy) => mapTop + (592 - yy) / 500 * mapH;
  const flip = (yy) => mapTop + mapH - (592 - yy) / 500 * mapH;
  MAP_EDGES.forEach(([a, b]) => {
    const na = nodeById(a), nb = nodeById(b);
    const visited = S.visited.indexOf(a) >= 0 && S.visited.indexOf(b) >= 0;
    const can = a === S.node && nextNodes(a).indexOf(b) >= 0;
    ctx.save();
    ctx.lineWidth = can ? 3 : visited ? 2 : 1.2;
    ctx.strokeStyle = can ? 'rgba(140,235,255,0.85)' : visited ? 'rgba(255,205,120,0.4)' : 'rgba(100,150,190,0.18)';
    if (can) { ctx.shadowColor = PAL.cyan; ctx.shadowBlur = 10; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -T * 30; }
    ctx.beginPath(); ctx.moveTo(gx(na.x), flip(na.y)); ctx.lineTo(gx(nb.x), flip(nb.y)); ctx.stroke();
    ctx.restore();
  });
  const R = P(20);
  MAP_NODES.forEach(n => {
    const x = gx(n.x), yy = flip(n.y);
    const visited = S.visited.indexOf(n.id) >= 0;
    const can = isReachable(n.id);
    const cur = n.id === S.node;
    const col = NODE_COL[n.type];
    const rr = n.id === 10 ? R * 1.22 : R;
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
    txt(ctx, t(NODE_LABEL[n.type]), x, yy + rr + P(14), { size: P(10), color: cur ? '#fff3d4' : can ? col : 'rgba(165,200,230,0.6)', align: 'center', letter: .2 });
    if (can) hot('pn' + n.id, x - rr - P(10), yy - rr - P(10), rr * 2 + P(20), rr * 2 + P(20), () => travel(n.id));
  });

  const ab = S.abandonArm;
  btn('p_abandon', 24, H - P(112), W / 2 - 32, P(58), ab ? t('map.abandon2') : t('map.abandon'), { size: P(12), onClick: () => { if (!S.abandonArm) { S.abandonArm = true; } else endRun(false); } });
  txt(ctx, t('map.hint'), 24, H - P(30), { size: P(11), color: 'rgba(170,210,242,0.8)', align: 'left', letter: .2 });
  txt(ctx, 'WAVE ' + S.node + ' / 10', W - 24, H - P(30), { size: P(11), color: 'rgba(170,210,242,0.7)', align: 'right', letter: .4 });
}

/* ------------------------------------------------------------ phone shop */
function drawPhoneShop() {
  const P = (n) => n / PXS;
  drawBackground(ctx, 'bg_vault', T, { zoom: 1.02, dim: .62 });
  dust(ctx, T, 14, .4);
  drawPhoneCrumbs(P, t('shop.title'));
  let y = P(62);
  txt(ctx, t('shop.title'), 24, y + P(16), { size: P(18), color: '#ffeaf4', glow: PAL.mag, blur: 12, align: 'left', letter: .6 });
  coinFace(ctx, W - 24 - P(90), y + P(10), P(10), 1);
  txt(ctx, fmt(S.gold), W - 24 - P(66), y + P(11), { size: P(17), color: '#ffe6a8', align: 'left' });
  y += P(34);
  const gap = P(8);
  const cardH = Math.floor((H - y - P(152) - 3 * gap) / 4);
  S.shopStock.forEach((slot, i) => {
    const item = ITEMS.find(it => it.id === slot.id);
    const cy = y + i * (cardH + gap);
    drawShopCardP(24, cy, W - 48, cardH, item, slot, i, P);
    if (!slot.sold && S.relics.indexOf(item.id) < 0) hot('pbuy' + i, 24, cy, W - 48, cardH, () => buyItem(i));
  });
  const by = H - P(112);
  btn('p_shopreroll', 24, by, W / 2 - 32, P(66), S.shopRerolled ? t('shop.reroll', { n: 40 }) : t('shop.freereroll'), { size: P(13), onClick: rerollShop });
  btn('p_shopleave', W / 2 + 8, by, W / 2 - 32, P(66), t('shop.leave'), { primary: true, size: P(15), onClick: gotoMap });
  if (SHOPMSG) txt(ctx, SHOPMSG.text, W / 2, by - P(10), { size: P(12), color: PAL.goldHi, align: 'center' });
}
function drawShopCardP(x, y, w, h, item, slot, idx, P) {
  const col = RAR_COL[item.rar];
  const sold = slot.sold || S.relics.indexOf(item.id) >= 0;
  const afford = S.gold >= item.price;
  ctx.save(); rrPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = vGrad(ctx, 0, y, h, 0, [[0, 'rgba(13,22,38,0.97)'], [1, 'rgba(4,9,18,0.98)']]); ctx.fill();
  ctx.strokeStyle = sold ? 'rgba(80,100,125,0.35)' : rgba(col, .55); ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
  ctx.save(); ctx.globalAlpha = sold ? .42 : 1;
  glowDisc(ctx, x + P(40), y + P(52), P(42), col, .25);
  iconIn(ctx, item.id, x + P(40), y + P(50), P(62));
  fitText(ctx, itemName(item), x + P(80), y + P(24), w - P(100), { size: P(14), color: '#f2f8ff', glow: col, blur: 6, align: 'left', letter: .2 });
  pill(ctx, x + P(80), y + P(34), P(84), P(24), t('rar.' + item.rar.toLowerCase()), col, { size: P(11) });
  pill(ctx, x + P(172), y + P(34), P(102), P(24), t(ITEM_TAG[item.tag] || 'tag.luck'), col, { size: P(11) });
  wrapText(t(ITEM_DESC[item.id]), x + P(80), y + P(78), w - P(100), P(18), P(12), { color: 'rgba(200,228,250,0.9)', maxLines: 2 });
  coinFace(ctx, x + P(88), y + h - P(28), P(9), 1);
  txt(ctx, fmt(item.price), x + P(104), y + h - P(28), { size: P(15), color: afford ? '#ffe6a8' : '#ff8a9a', align: 'left' });
  const bw = P(112), bh = P(48), bx = x + w - bw - P(14), by = y + h - bh - P(14);
  ctx.save(); rrPath(ctx, bx, by, bw, bh, 7);
  ctx.fillStyle = sold ? 'rgba(20,26,36,0.9)' : afford ? 'rgba(255,206,120,0.94)' : 'rgba(60,30,40,0.9)'; ctx.fill();
  ctx.strokeStyle = sold ? 'rgba(90,110,130,0.4)' : afford ? '#fff0c8' : 'rgba(255,90,110,0.5)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
  txt(ctx, sold ? t('common.sold') : afford ? t('common.buy') : t('shop.cant'), bx + bw / 2, by + bh / 2 + 1,
    { size: P(12), color: sold ? 'rgba(160,185,205,0.7)' : afford ? '#211302' : '#ffb3c0', align: 'center', letter: .4 });
  ctx.restore();
  if (sold) {
    ctx.save(); ctx.globalAlpha = .45;
    txt(ctx, t('common.sold'), x + w / 2, y + h / 2, { size: P(28), color: PAL.crimHi, align: 'center', letter: 6 });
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
  const cardH = (H - y - P(150)) / 3 - P(10);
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
  txt(ctx, t('options.language'), 24, y, { size: P(13), color: PAL.gold });
  y += P(12);
  LANGS.forEach((lg, i) => {
    const bw = (W - 60) / 2, bh = P(56), bx = 24 + (i % 2) * (bw + P(12)), by = y + ((i / 2) | 0) * (bh + P(10));
    const sel = LANG === lg;
    ctx.save(); rrPath(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = sel ? 'rgba(37,232,255,0.2)' : 'rgba(10,20,34,0.88)'; ctx.fill();
    ctx.strokeStyle = sel ? PAL.cyan : 'rgba(95,155,205,0.35)'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke(); ctx.restore();
    txt(ctx, LANG_LABEL[lg], bx + bw / 2, by + bh / 2 + 1, { size: P(15), color: sel ? '#eafcff' : 'rgba(210,235,252,0.85)', align: 'center' });
    hot('pl' + lg, bx, by, bw, bh, () => { applyLang(lg); saveOpts(); sfx('click', .6); });
  });
  y += 2 * (P(56) + P(10)) + P(10);
  hairline(ctx, 24, y, W - 48);
  y += P(28);
  uSlider('pcrt', 24, y, W - 120, OPT.crt, t('options.crt'), PAL.cyan);
  y += P(54);
  uToggle('pshake', 24, y, t('options.shake'), OPT.shake, v => { OPT.shake = v; });
  y += P(54);
  uSlider('pbgm', 24, y, W - 120, OPT.bgm, t('options.bgm'), PAL.gold);
  y += P(54);
  uSlider('psfx', 24, y, W - 120, OPT.sfx, t('options.sfx'), PAL.mag);
  y += P(54);
  if (HAPTIC_OK) uToggle('phaptic', 24, y, t('options.haptic'), OPT.haptic, v => { OPT.haptic = v; if (v) vibrate(20); });
  else txt(ctx, t('options.haptic.off'), 24, y + P(20), { size: P(12), color: 'rgba(160,200,235,0.6)', align: 'left' });
  y += P(60);
  btn('p_erase', 24, y, W - 48, P(56), t('options.erase'), { size: P(13), onClick: () => { clearRun(); SHOPMSG = { text: t('options.erased'), t: 0 }; sfx('deny', .6); } });
  if (SHOPMSG) txt(ctx, SHOPMSG.text, W / 2, y + P(76), { size: P(12), color: PAL.goldHi, align: 'center' });
  btn('p_optback', 24, H - P(96), W - 48, P(72), t('options.back'), { primary: true, size: P(17), onClick: () => { SCR = OPT_BACK === 'battle' ? 'battle' : OPT_BACK === 'runmap' ? 'map' : 'title'; if (SCR === 'battle' && S) S.paused = true; } });
}

/* ------------------------------------------------------------ phone end */
function drawPhoneEnd() {
  const P = (n) => n / PXS;
  const win = S && S.result === 'victory';
  drawBackground(ctx, win ? 'bg_throne' : 'bg_arcade', T, { zoom: 1.03, dim: .82 });
  neonText(ctx, win ? t('end.victory') : t('end.defeat'), W / 2, H * 0.30, {
    font: 'Cinzel', weight: 900, size: P(30), color: win ? '#fff3d4' : '#ffc2cc', glow: win ? PAL.gold : PAL.crim, blur: 28, letter: 2
  });
  txt(ctx, win ? t('end.victory.sub') : t('end.defeat.sub', { n: S ? S.node : 1 }), W / 2, H * 0.30 + P(46), {
    size: P(13), color: win ? PAL.goldHi : 'rgba(255,185,195,0.9)', align: 'center', letter: .6
  });
  if (S) txt(ctx, t('end.stats', { spins: S.statsLine.spins, matches: S.statsLine.matches, nudges: S.statsLine.nudges }), W / 2, H * 0.30 + P(76), {
    size: P(12), color: 'rgba(205,230,250,0.75)', align: 'center'
  });
  btn('pe_new', 40, H * 0.56, W - 80, P(76), t('end.retry'), { primary: true, size: P(18), letter: ls(2), onClick: () => gotoArmory('run') });
  btn('pe_title', 40, H * 0.56 + P(90), W - 80, P(68), t('end.title'), { size: P(15), onClick: gotoTitle });
  txt(ctx, t('brand.ver'), W - 24, H - 20, { size: P(11), color: 'rgba(140,185,220,0.6)', align: 'right' });
}

/* ------------------------------------------------------------ phone crumbs */
function drawPhoneCrumbs(P, title) {
  const g = ctx.createLinearGradient(0, 0, 0, P(60));
  g.addColorStop(0, 'rgba(3,6,13,0.96)'); g.addColorStop(1, 'rgba(3,6,13,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, P(60));
  neonText(ctx, 'CHEAT REEL', 20, P(36), { font: 'Cinzel', weight: 900, size: P(14), color: '#ffe8b4', glow: 'rgba(255,180,70,0.85)', blur: 10, align: 'left', letter: .6 });
  txt(ctx, title, W - 20, P(36), { size: P(11), color: 'rgba(170,215,245,0.85)', align: 'right', letter: .4 });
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
      case 'armory': drawPhoneArmory(); break;
      case 'options': drawPhoneOptions(); break;
      case 'map': drawPhoneMap(); break;
      case 'battle': drawPhoneBattle(); break;
      case 'shop': drawPhoneShop(); break;
      case 'altar': drawPhoneAltar(); break;
      case 'end': drawPhoneEnd(); break;
      default: drawPhoneTitle();
    }
  } else {
    switch (scr) {
      case 'title': drawDeskTitle(); break;
      case 'armory': drawDeskArmory(); break;
      case 'options': drawDeskOptions(); break;
      case 'map': drawDeskMap(); break;
      case 'battle': drawDeskBattle(); break;
      case 'shop': drawDeskShop(); break;
      case 'altar': drawDeskAltar(); break;
      case 'end': drawDeskEnd(); break;
      default: drawDeskTitle();
    }
  }
  // tooltip overlay (desktop only — phone uses the codex)
  if (MODE !== 'phone' && UI.tip && !UI.codex) uTooltip();
}

let UILAST_DT = 0.016;
