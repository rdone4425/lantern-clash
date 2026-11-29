// Lantern Clash — one fighter: physics, state machine, hitboxes.
// A fighter is always in exactly one state; attacks, blocks and hits
// move it between them, and the match code reads the state to decide
// what a blow does.
import { GRAVITY, GROUND_Y, ARENA_LEFT, ARENA_RIGHT } from './config.js';
import { moveFor } from './moves.js';

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = def.maxHp;
    this.maxHp = def.maxHp;
    this.meter = 0;
    this.wins = 0;
    this.state = 'idle'; // idle | walk | jump | attack | block | hit | down
    this.stateT = 0; // frames spent in this state
    this.attack = null; // current move object while attacking
    this.attackHasHit = false;
    this.onGround = true;
    this.flash = 0; // white flash frames after taking a hit
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get busy() { return this.state === 'attack' || this.state === 'hit' || this.state === 'down'; }
  get alive() { return this.hp > 0; }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = this.maxHp;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null;
    this.flash = 0;
  }

  face(opponent) {
    if (this.state === 'attack' || this.state === 'hit' || this.state === 'down') return;
    this.facing = opponent.x >= this.x ? 1 : -1;
  }

  /** Horizontal body box, used for push-apart and hurt detection. */
  bodyBox() {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  /** The active hitbox of the current attack, or null outside active frames. */
  attackBox() {
    if (this.state !== 'attack' || !this.attack) return null;
    const t = this.stateT;
    const m = this.attack;
    if (t < m.startup || t >= m.startup + m.active) return null;
    const reach = m.range;
    const front = this.x + (this.facing * this.width) / 2;
    return {
      x: this.facing === 1 ? front : front - reach,
      y: this.y - m.height - 18,
      w: reach,
      h: m.height,
    };
  }

  startAttack(key) {
    if (!this.onGround || this.busy) return false;
    if (key === 'special' && this.meter < 50) return false;
    const move = moveFor(this.def, key);
    if (key === 'special') this.meter -= move.cost;
    this.attack = move;
    this.attackHasHit = false;
    this.attackFired = false; // projectile moves fire once, at startup end
    this.setState('attack');
    return true;
  }

  startBlock() {
    if (!this.onGround || this.busy) return false;
    this.setState('block');
    return true;
  }

  endBlock() {
    if (this.state === 'block') this.setState('idle');
  }

  jump() {
    if (!this.onGround || this.busy) return false;
    this.vy = this.def.jumpSpeed;
    this.onGround = false;
    this.setState('jump');
    return true;
  }

  walk(dir) {
    if (!this.onGround || this.busy) return;
    this.vx = dir * this.def.walkSpeed;
    if (this.state !== 'walk') this.setState('walk');
  }

  stopWalk() {
    this.vx = 0;
    if (this.state === 'walk') this.setState('idle');
  }

  /** Take a hit: returns 'hit' | 'block' | 'ko'. */
  takeHit(move, attacker) {
    const blocking = this.state === 'block' && this.onGround && this.facing === -attacker.facing;
    if (blocking) {
      this.hp = Math.max(0, this.hp - 1); // chip damage
      this.meter = Math.min(100, this.meter + 4);
      this.setState('hit');
      this.stateT = 0;
      this.hitstunLeft = move.blockstun;
      this.blockedHit = true;
      return 'block';
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.meter = Math.min(100, this.meter + 8);
    this.flash = 5;
    this.vx = attacker.facing * move.knockback;
    if (this.hp <= 0) {
      this.setState('down');
      return 'ko';
    }
    this.setState('hit');
    this.hitstunLeft = move.hitstun;
    this.blockedHit = false;
    return 'hit';
  }

  setState(state) {
    this.state = state;
    this.stateT = 0;
  }

  update() {
    this.stateT++;
    if (this.flash > 0) this.flash--;
    // Gravity and landing.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.setState('idle');
      }
    }
    // Attack timeline: when the move ends, back to idle.
    if (this.state === 'attack' && this.attack) {
      const m = this.attack;
      if (this.stateT >= m.startup + m.active + m.recovery) {
        this.attack = null;
        this.setState('idle');
      }
    }
    // Hitstun counts down, then back to idle.
    if (this.state === 'hit') {
      this.hitstunLeft = (this.hitstunLeft ?? 0) - 1;
      if (this.hitstunLeft <= 0) this.setState('idle');
    }
    // Horizontal motion: walk velocity decays in the air, knockback fades.
    if (this.state !== 'walk') this.vx *= 0.8;
    this.x += this.vx;
    if (this.state === 'walk') this.vx = 0; // walk sets vx fresh each frame
    this.x = Math.max(ARENA_LEFT + this.width / 2, Math.min(ARENA_RIGHT - this.width / 2, this.x));
  }
}
