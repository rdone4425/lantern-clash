// Lantern Clash — the match: rounds, timer, projectiles, particles,
// hit detection, and the simple CPU that plays player two when asked.
// One Match owns two Fighters and everything between them.
import { VIEW_W, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, HITSTOP_LIGHT, HITSTOP_HEAVY } from './config.js';
import { FIGHTERS } from './moves.js';
import { Fighter } from './fighter.js';
import { readPlayer, wasPressed, P1_KEYS, P2_KEYS } from './input.js';
import { sfx } from './audio.js';

export class Match {
  constructor() {
    this.p1 = new Fighter(FIGHTERS.ember, 420, 1);
    this.p2 = new Fighter(FIGHTERS.boulder, VIEW_W - 420, -1);
    this.demoFight = false; // screenshot scenes: both fighters drive themselves
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.phaseT = 0;
    this.round = 1;
    this.timer = ROUND_TIME * 60;
    this.timerText = ROUND_TIME;
    this.hitstop = 0;
    this.shake = 0;
    this.projectiles = [];
    this.particles = [];
    this.floaters = []; // floating damage numbers
    this.banner = '';
    this.subBanner = '';
    this.cpuP2 = false;
    this.winner = null;
    this.roundWinner = null;
    this.seed = 1;
  }

  startMatch() {
    this.p1.wins = 0;
    this.p2.wins = 0;
    this.round = 1;
    this.winner = null;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420, 1);
    this.p2.reset(VIEW_W - 420, -1);
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.timer = ROUND_TIME * 60;
    this.timerText = ROUND_TIME;
    this.phase = 'intro';
    this.phaseT = 0;
    this.banner = `ROUND ${this.round}`;
    this.subBanner = 'First to 2 round wins';
    sfx.round();
  }

  endRound(winner, reason) {
    this.roundWinner = winner;
    winner.wins++;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    this.banner = reason === 'time' ? 'TIME UP' : 'K.O.!';
    this.subBanner = `${winner.name} takes round ${this.round}`;
    sfx.ko();
    this.burst(winner.x, winner.y - 90, '#ffe066', 26);
    if (winner.wins >= ROUNDS_TO_WIN) {
      this.phase = 'matchEnd';
      this.winner = winner;
      this.banner = `${winner.name.toUpperCase()} WINS!`;
      this.subBanner = 'Press R to fight again';
    }
  }

  /** Seeded random for deterministic screenshot scenes. */
  rand() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rand() * Math.PI * 2;
      const sp = 2 + this.rand() * 7;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
        life: 14 + this.rand() * 14, max: 28, color, size: 2 + this.rand() * 4,
      });
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 40 });
  }

  /** Push the two bodies apart so they never overlap. */
  separate() {
    const a = this.p1.bodyBox();
    const b = this.p2.bodyBox();
    const overlap = (a.x + a.w / 2) - (b.x + b.w / 2);
    const minDist = (a.w + b.w) / 2 - 4;
    if (Math.abs(overlap) < minDist && Math.abs(this.p1.y - this.p2.y) < 100) {
      const push = (minDist - Math.abs(overlap)) / 2;
      const dir = overlap >= 0 ? 1 : -1;
      this.p1.x += push * dir;
      this.p2.x -= push * dir;
    }
  }

  /** The CPU: walks in, attacks in range, blocks sometimes, jumps rarely. */
  cpuIntent(me, foe) {
    const intent = { move: 0, jump: false, block: false, jab: false, kick: false, special: false };
    if (me.busy) return intent;
    const dist = Math.abs(foe.x - me.x);
    const dir = foe.x > me.x ? 1 : -1;
    const r = this.rand();
    if (foe.state === 'attack' && dist < 160 && r < 0.35) { intent.block = true; return intent; }
    if (dist > 120) { intent.move = dir; if (r < 0.02) intent.jump = true; }
    else if (dist > 80) { intent.jab = r < 0.5; intent.kick = r >= 0.5 && r < 0.8; }
    else { intent.jab = r < 0.6; intent.kick = r >= 0.6 && r < 0.85; }
    if (me.meter >= 50 && dist > 200 && r < 0.06) intent.special = true;
    return intent;
  }

  applyIntent(fighter, foe, intent) {
    if (fighter.state === 'down') return;
    if (intent.block && fighter.onGround && !fighter.busy) {
      fighter.startBlock();
      return;
    }
    if (fighter.state === 'block' && !intent.block) fighter.endBlock();
    if (intent.jump) fighter.jump();
    if (intent.jab) { if (fighter.startAttack('jab')) sfx.jab(); }
    else if (intent.kick) { if (fighter.startAttack('kick')) sfx.kick(); }
    else if (intent.special) { if (fighter.startAttack('special')) sfx.special(); }
    if (intent.move !== 0 && !fighter.busy) fighter.walk(intent.move);
    else if (intent.move === 0) fighter.stopWalk();
  }

  /** Resolve one attack's active hitbox against the other fighter. */
  resolveHits(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || attacker.attackHasHit) return;
    const body = defender.bodyBox();
    const overlap = box.x < body.x + body.w && box.x + box.w > body.x &&
      box.y < body.y + body.h && box.y + box.h > body.y;
    if (!overlap) return;
    attacker.attackHasHit = true;
    const move = attacker.attack;
    // A projectile move deals no melee damage: its fireball is the hit.
    if (move.projectile) return;
    const result = defender.takeHit(move, attacker);
    attacker.meter = Math.min(100, attacker.meter + move.meter);
    const hx = defender.x - defender.facing * 20;
    const hy = defender.y - 70;
    if (result === 'block') {
      sfx.block();
      this.burst(hx, hy, '#9fd8ff', 8);
      this.hitstop = Math.max(this.hitstop, 2);
    } else {
      sfx.hit();
      this.burst(hx, hy, '#ffe066', result === 'ko' ? 30 : 16);
      this.floater(hx, hy - 20, `-${move.damage}`, '#ffd23e');
      this.hitstop = Math.max(this.hitstop, move.key === 'kick' ? HITSTOP_HEAVY : HITSTOP_LIGHT);
      this.shake = result === 'ko' ? 12 : 6;
    }
    if (result === 'ko') this.endRound(attacker, 'ko');
  }

  spawnProjectile(owner, move) {
    const front = owner.x + owner.facing * (owner.width / 2 + 10);
    this.projectiles.push({
      x: front, y: owner.y - 66, vx: owner.facing * move.projectileSpeed,
      damage: move.damage, owner, radius: 16, color: owner.def.id === 'ember' ? '#ff7a2e' : '#b9c4cf',
    });
  }

  /** Fire a projectile move's fireball the moment its startup ends,
   * whether or not the foe is in melee range — a ranged move must
   * work at range, not only point-blank. */
  fireProjectiles() {
    for (const f of [this.p1, this.p2]) {
      if (f.state === 'attack' && f.attack?.projectile && !f.attackFired && f.stateT >= f.attack.startup) {
        f.attackFired = true;
        this.spawnProjectile(f, f.attack);
      }
    }
  }

  updateProjectiles() {
    for (const p of this.projectiles) {
      p.x += p.vx;
      if (this.rand() < 0.6) this.particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 10, max: 10, color: p.color, size: 3 });
    }
    this.projectiles = this.projectiles.filter((p) => {
      if (p.x < 40 || p.x > VIEW_W - 40) return false;
      const foe = p.owner === this.p1 ? this.p2 : this.p1;
      const body = foe.bodyBox();
      const hit = p.x + p.radius > body.x && p.x - p.radius < body.x + body.w &&
        p.y > body.y && p.y < body.y + body.h;
      if (hit) {
        const result = foe.takeHit({ damage: p.damage, knockback: 6, hitstun: 14, blockstun: 8 }, p.owner);
        this.burst(p.x, p.y, '#ffe066', 14);
        if (result === 'block') sfx.block(); else sfx.hit();
        if (result === 'ko') this.endRound(p.owner, 'ko');
        return false;
      }
      return true;
    });
  }

  update() {
    this.phaseT++;
    if (this.hitstop > 0) { this.hitstop--; return; } // hitstop freezes everything
    if (this.shake > 0) this.shake *= 0.85;

    // Particles and floaters always animate.
    for (const pt of this.particles) { pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.25; pt.life--; }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const f of this.floaters) { f.y -= 1.2; f.life--; }
    this.floaters = this.floaters.filter((f) => f.life > 0);

    if (this.phase === 'title') {
      if (wasPressed('Enter') || wasPressed('Space')) this.startMatch();
      // Idle demo: the two fighters sway on the bridge.
      this.p1.update();
      this.p2.update();
      return;
    }
    if (this.phase === 'intro') {
      if (this.phaseT > 80) { this.phase = 'fight'; this.phaseT = 0; this.banner = ''; }
      this.p1.update();
      this.p2.update();
      return;
    }
    if (this.phase === 'roundEnd') {
      this.p1.update();
      this.p2.update();
      this.updateProjectiles();
      if (this.phaseT > 110) {
        if (this.winner) { this.phase = 'matchEnd'; }
        else { this.round++; this.startRound(); }
      }
      return;
    }
    if (this.phase === 'matchEnd') {
      if (wasPressed('KeyR')) this.startMatch();
      this.p1.update();
      this.p2.update();
      return;
    }

    // Fight phase.
    if (wasPressed('KeyC')) this.cpuP2 = !this.cpuP2;
    this.timer--;
    this.timerText = Math.max(0, Math.ceil(this.timer / 60));
    if (this.timer <= 0) {
      const winner = this.p1.hp === this.p2.hp ? (this.p1.x < this.p2.x ? this.p1 : this.p2)
        : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
      this.endRound(winner, 'time');
      return;
    }
    const i1 = this.demoFight ? this.cpuIntent(this.p1, this.p2) : readPlayer(P1_KEYS);
    const i2 = this.demoFight || this.cpuP2 ? this.cpuIntent(this.p2, this.p1) : readPlayer(P2_KEYS);
    this.p1.face(this.p2);
    this.p2.face(this.p1);
    this.applyIntent(this.p1, this.p2, i1);
    this.applyIntent(this.p2, this.p1, i2);
    this.p1.update();
    this.p2.update();
    this.separate();
    this.fireProjectiles();
    this.resolveHits(this.p1, this.p2);
    this.resolveHits(this.p2, this.p1);
    this.updateProjectiles();
  }
}
