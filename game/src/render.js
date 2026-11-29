// Lantern Clash — rendering. One canvas, flat shapes, no images:
// the dusk bridge, the two fighters, the HUD, sparks and banners.
// Everything is drawn from the match state, so a screenshot is
// always a true picture of the game.
import { VIEW_W, VIEW_H, GROUND_Y, PALETTE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, match) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(0.8, PALETTE.skyLow);
  g.addColorStop(1, '#2a1a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Moon.
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1050, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(246,231,193,0.18)';
  ctx.beginPath();
  ctx.arc(1050, 110, 74, 0, Math.PI * 2);
  ctx.fill();

  // Distant mountains.
  ctx.fillStyle = '#2c2140';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(180, 330); ctx.lineTo(360, 470);
  ctx.lineTo(560, 350); ctx.lineTo(760, 470);
  ctx.lineTo(980, 320); ctx.lineTo(1180, 470);
  ctx.lineTo(1280, 420); ctx.lineTo(1280, 560); ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();

  // Paper lanterns strung across the sky, gently swaying.
  ctx.strokeStyle = '#241a20';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 96);
  ctx.quadraticCurveTo(640, 150, 1280, 88);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const lx = t * VIEW_W;
    const ly = 96 + Math.sin(t * Math.PI) * 42 + Math.sin(match.phaseT * 0.02 + i) * 3;
    const lit = i % 3 !== 2;
    ctx.fillStyle = lit ? '#ff9a3d' : '#e05a4e';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 16, 15, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,140,0.85)';
    ctx.fillRect(lx - 2, ly - 2, 4, 6);
    if (lit) {
      ctx.fillStyle = 'rgba(255,170,60,0.14)';
      ctx.beginPath();
      ctx.arc(lx, ly + 16, 44, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The floating bridge: planks, ropes, posts.
  ctx.fillStyle = PALETTE.bridgeDark;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 26);
  ctx.fillStyle = PALETTE.plank;
  for (let x = 0; x < VIEW_W; x += 64) {
    ctx.fillRect(x + 2, GROUND_Y, 60, 22);
    ctx.fillStyle = PALETTE.bridgeDark;
    ctx.fillRect(x + 2, GROUND_Y + 18, 60, 4);
    ctx.fillStyle = PALETTE.plank;
  }
  ctx.strokeStyle = '#8a6a4a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(60, GROUND_Y + 22);
  ctx.lineTo(60, GROUND_Y + 120);
  ctx.moveTo(1220, GROUND_Y + 22);
  ctx.lineTo(1220, GROUND_Y + 120);
  ctx.stroke();
  ctx.fillStyle = PALETTE.bridgeDark;
  ctx.fillRect(48, GROUND_Y + 100, 24, 60);
  ctx.fillRect(1208, GROUND_Y + 100, 24, 60);

  // Mist drifting under the bridge.
  ctx.fillStyle = 'rgba(200,180,220,0.10)';
  for (let i = 0; i < 4; i++) {
    const mx = ((match.phaseT * 0.4 + i * 340) % (VIEW_W + 400)) - 200;
    ctx.beginPath();
    ctx.ellipse(mx, 640 + i * 14, 180, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFighter(ctx, f, match) {
  const bob = f.state === 'idle' ? Math.sin(match.phaseT * 0.08 + f.x) * 2 : 0;
  const lean = f.state === 'hit' ? -0.25 * f.facing : f.state === 'attack' ? 0.18 * f.facing : 0;
  const crouch = f.state === 'block' ? 10 : f.state === 'down' ? 0 : 0;
  ctx.save();
  ctx.translate(f.x, f.y - bob + crouch);
  ctx.rotate(lean);
  ctx.scale(f.facing, 1);
  if (f.flash > 0) ctx.globalAlpha = 0.55;

  const def = f.def;
  const h = f.height;
  const w = f.width;
  const legSwing = f.state === 'walk' ? Math.sin(match.phaseT * 0.35) * 10 : 0;

  if (f.state === 'down') {
    // Lying flat, stars circling.
    ctx.fillStyle = def.dark;
    roundRect(ctx, -w / 2 - 14, -26, w + 28, 26, 10);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(w / 2 + 6, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 3; i++) {
      const a = match.phaseT * 0.1 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(w / 2 + 6 + Math.cos(a) * 22, -30 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Legs.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-14 + legSwing, -34, 12, 34);
  ctx.fillRect(2 - legSwing, -34, 12, 34);
  // Body.
  ctx.fillStyle = def.color;
  roundRect(ctx, -w / 2, -h + 26, w, h - 58, 14);
  ctx.fill();
  // Belly patch.
  ctx.fillStyle = def.light;
  roundRect(ctx, -w / 2 + 8, -h + 44, w - 16, h - 78, 10);
  ctx.fill();

  if (def.id === 'ember') {
    // Fox tail, flicking behind.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 4, -52);
    ctx.quadraticCurveTo(-w / 2 - 44, -70 + Math.sin(match.phaseT * 0.12) * 6, -w / 2 - 52, -34);
    ctx.quadraticCurveTo(-w / 2 - 20, -28, -w / 2 - 4, -38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.arc(-w / 2 - 48, -38, 9, 0, Math.PI * 2);
    ctx.fill();
    // Head with big ears.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-20, -h + 30);
    ctx.lineTo(-24, -h - 2);
    ctx.lineTo(-6, -h + 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, -h + 18);
    ctx.lineTo(12, -h - 4);
    ctx.lineTo(22, -h + 28);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -h + 34, 21, 0, Math.PI * 2);
    ctx.fill();
    // Snout, eye, cheek flame.
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.ellipse(14, -h + 40, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1210';
    ctx.beginPath();
    ctx.arc(9, -h + 28, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5a1f';
    ctx.beginPath();
    ctx.moveTo(-14, -h + 52);
    ctx.quadraticCurveTo(-6, -h + 62, -14, -h + 70);
    ctx.quadraticCurveTo(-20, -h + 60, -14, -h + 52);
    ctx.fill();
  } else {
    // Badger: broad shoulders, white head stripe.
    ctx.fillStyle = def.dark;
    roundRect(ctx, -w / 2 - 6, -h + 22, w + 12, 26, 10);
    ctx.fill();
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.arc(0, -h + 32, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(-20, -h + 14, 7, 0, Math.PI * 2);
    ctx.arc(20, -h + 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.fillRect(-5, -h + 10, 10, 34);
    ctx.fillStyle = '#1c1210';
    ctx.beginPath();
    ctx.arc(10, -h + 26, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.ellipse(18, -h + 38, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms: guard, punch, kick, block.
  const atk = f.state === 'attack' ? f.attack : null;
  ctx.fillStyle = def.dark;
  if (f.state === 'block') {
    // Both forearms up in front, blue shimmer.
    roundRect(ctx, w / 2 - 6, -h + 34, 12, 44, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(159,216,255,0.55)';
    roundRect(ctx, w / 2 - 2, -h + 26, 8, 58, 4);
    ctx.fill();
  } else if (atk && atk.key === 'kick') {
    const ext = f.stateT < atk.startup ? 0.3 : 1;
    ctx.fillRect(w / 2 - 4, -44, 14 + 34 * ext, 12);
    roundRect(ctx, w / 2 - 6, -h + 36, 12, 34, 6);
    ctx.fill();
  } else if (atk) {
    const ext = f.stateT < atk.startup ? 0.25 : 1;
    const armLen = 16 + (atk.range - 40) * 0.55 * ext;
    ctx.fillRect(w / 2 - 4, -h + 44, armLen, 12);
    ctx.fillStyle = atk.key === 'special' ? '#ffe066' : def.light;
    ctx.beginPath();
    ctx.arc(w / 2 - 4 + armLen, -h + 50, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Guard up.
    roundRect(ctx, w / 2 - 8, -h + 40, 12, 30, 6);
    ctx.fill();
    roundRect(ctx, w / 2 - 2, -h + 58, 12, 26, 6);
    ctx.fill();
  }
  ctx.restore();

  // Attack reach arc, drawn faintly while a move is active.
  if (atk && f.stateT >= atk.startup && f.stateT < atk.startup + atk.active) {
    ctx.fillStyle = 'rgba(255,224,102,0.25)';
    const front = f.x + f.facing * (f.width / 2);
    ctx.fillRect(f.facing === 1 ? front : front - atk.range, f.y - atk.height - 18, atk.range, atk.height);
  }
}

function drawHealthBar(ctx, x, y, w, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#3a2b33';
  roundRect(ctx, x, y, w, 16, 6);
  ctx.fill();
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) {
    roundRect(ctx, x + w - fw, y, fw, 16, 6);
  } else {
    roundRect(ctx, x, y, fw, 16, 6);
  }
  ctx.fill();
  // Low-health pulse.
  if (frac < 0.25) {
    ctx.fillStyle = `rgba(255,60,60,${0.25 + 0.2 * Math.sin(Date.now() / 150)})`;
    roundRect(ctx, x, y, w, 16, 6);
    ctx.fill();
  }
}

function drawHUD(ctx, match) {
  const m = match;
  // Top panel.
  ctx.fillStyle = 'rgba(20,16,28,0.72)';
  ctx.fillRect(0, 0, VIEW_W, 96);
  // Player 1 (left).
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER', 40, 30);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#ffb27a';
  ctx.fillText('the Fox Spirit  ·  P1: A/D move · W jump · S block · F/G/H strike', 40, 52);
  drawHealthBar(ctx, 40, 60, 460, m.p1.hp / m.p1.maxHp, '#ff7a2e', false);
  // Meter P1.
  ctx.fillStyle = '#241c2e';
  ctx.fillRect(40, 84, 200, 8);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(40, 84, 200 * (m.p1.meter / 100), 8);

  // Player 2 (right).
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('BOULDER', VIEW_W - 40, 30);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#c8d2da';
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , . / strike  ·  the Stone Badger', VIEW_W - 40, 52);
  drawHealthBar(ctx, VIEW_W - 500, 60, 460, m.p2.hp / m.p2.maxHp, '#8d97a3', true);
  ctx.fillStyle = '#241c2e';
  ctx.fillRect(VIEW_W - 240, 84, 200, 8);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(VIEW_W - 240, 84, 200 * (m.p2.meter / 100), 8);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < m.p1.wins ? '#ff7a2e' : '#3a2b33';
    ctx.beginPath();
    ctx.arc(560 + i * 26, 66, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < m.p2.wins ? '#c8d2da' : '#3a2b33';
    ctx.beginPath();
    ctx.arc(694 - i * 26, 66, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.arc(640, 48, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(m.timerText), 640, 58);

  // CPU indicator.
  if (m.cpuP2) {
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('CPU plays Boulder  (C to take over)', VIEW_W - 40, 118);
  }
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const p of match.projectiles) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of match.floaters) {
    ctx.globalAlpha = Math.min(1, f.life / 20);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  const big = match.phase === 'matchEnd' || match.banner === 'K.O.!' || match.banner === 'TIME UP';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,10,16,0.45)';
  ctx.fillRect(0, 240, VIEW_W, 150);
  ctx.fillStyle = big ? '#ffd23e' : '#fff';
  ctx.font = `bold ${big ? 84 : 56}px system-ui, sans-serif`;
  ctx.fillText(match.banner, VIEW_W / 2, 320);
  if (match.subBanner) {
    ctx.fillStyle = '#fff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(match.subBanner, VIEW_W / 2, 362);
  }
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(16,10,22,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('LANTERN CLASH', VIEW_W / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText('Ember the Fox Spirit  vs  Boulder the Stone Badger', VIEW_W / 2, 292);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a8';
  ctx.fillText('Best of 3 rounds · 60 seconds a round · first to 2 wins', VIEW_W / 2, 330);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press ENTER to fight', VIEW_W / 2, 420);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#c8c0d8';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G sweep · H lantern burst', VIEW_W / 2, 466);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . sweep · / lantern burst', VIEW_W / 2, 492);
  ctx.fillText('C — let the CPU play Boulder · on-screen buttons work with the mouse', VIEW_W / 2, 518);
  ctx.fillText('Block a blow to take only chip damage · land hits to charge your meter', VIEW_W / 2, 544);
}

export function draw(ctx, match) {
  ctx.save();
  if (match.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawBackground(ctx, match);
  // Draw the farther fighter first so they overlap correctly.
  const order = match.p1.y === match.p2.y
    ? (match.p1.x < match.p2.x ? [match.p2, match.p1] : [match.p1, match.p2])
    : [match.p1, match.p2];
  for (const f of order) drawFighter(ctx, f, match);
  drawParticles(ctx, match);
  ctx.restore();
  drawHUD(ctx, match);
  drawBanner(ctx, match);
  if (match.phase === 'title') drawTitle(ctx, match);
}
