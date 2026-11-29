// Lantern Clash — move definitions. Every move is data: reach in pixels,
// damage, and its startup / active / recovery frames. The two fighters
// share the move shapes but each has its own numbers, so the match-up
// is a real choice: Ember is quick and short, Boulder is slow and long.
export const MOVES = {
  jab: {
    label: 'Jab',
    startup: 4,
    active: 3,
    recovery: 8,
    damage: 6,
    range: 78,
    height: 46,
    knockback: 3,
    hitstun: 10,
    blockstun: 6,
    hitstop: 3,
    meter: 12,
  },
  kick: {
    label: 'Sweep Kick',
    startup: 9,
    active: 4,
    recovery: 15,
    damage: 11,
    range: 118,
    height: 34,
    knockback: 7,
    hitstun: 16,
    blockstun: 10,
    hitstop: 5,
    meter: 14,
  },
  special: {
    label: 'Lantern Burst',
    startup: 12,
    active: 2,
    recovery: 20,
    damage: 13,
    range: 70,
    height: 50,
    knockback: 9,
    hitstun: 20,
    blockstun: 12,
    hitstop: 6,
    meter: 0,
    projectile: true,
    projectileSpeed: 9,
    cost: 50,
  },
};

// Per-fighter tuning: same moves, different bodies and numbers.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    title: 'the Fox Spirit',
    color: '#ff7a2e',
    dark: '#c24e12',
    light: '#ffc46b',
    walkSpeed: 4.4,
    jumpSpeed: -15,
    maxHp: 100,
    width: 56,
    height: 118,
    jabRange: 78,
    kickRange: 118,
    jabDamage: 6,
    kickDamage: 10,
    specialDamage: 13,
    specialSpeed: 10,
  },
  boulder: {
    id: 'boulder',
    name: 'Boulder',
    title: 'the Stone Badger',
    color: '#8d97a3',
    dark: '#5b6673',
    light: '#c8d2da',
    walkSpeed: 3.1,
    jumpSpeed: -13.5,
    maxHp: 130,
    width: 74,
    height: 132,
    jabRange: 84,
    kickRange: 128,
    jabDamage: 8,
    kickDamage: 13,
    specialDamage: 16,
    specialSpeed: 7,
  },
};

/** Build a fighter's own copy of a move, with its personal reach/damage. */
export function moveFor(fighter, key) {
  const base = MOVES[key];
  const move = { ...base, key };
  if (key === 'jab') {
    move.range = fighter.jabRange;
    move.damage = fighter.jabDamage;
  } else if (key === 'kick') {
    move.range = fighter.kickRange;
    move.damage = fighter.kickDamage;
  } else if (key === 'special') {
    move.damage = fighter.specialDamage;
    move.projectileSpeed = fighter.specialSpeed;
  }
  return move;
}
