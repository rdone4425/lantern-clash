// Lantern Clash — tuning constants. One place for every number the
// designers (us) tweak when the feel is off, so balance lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 560;
export const GRAVITY = 0.9;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// Arena bounds for the fighters' feet.
export const ARENA_LEFT = 90;
export const ARENA_RIGHT = VIEW_W - 90;

// Hitstop: how many frames the whole game freezes when a blow lands.
export const HITSTOP_LIGHT = 3;
export const HITSTOP_HEAVY = 6;

// Meter: 0..100, gained by landing and taking hits, spent on specials.
export const METER_ON_HIT = 12;
export const METER_ON_TAKE = 8;
export const SPECIAL_COST = 50;

// Colour palette: dusk sky, paper lanterns, ember orange vs stone grey.
export const PALETTE = {
  skyTop: '#1b2340',
  skyMid: '#4a2b52',
  skyLow: '#c65b3c',
  moon: '#f6e7c1',
  bridge: '#5a3a28',
  bridgeDark: '#3e2718',
  plank: '#7a4f30',
  ember: '#ff7a2e',
  emberDark: '#c24e12',
  emberLight: '#ffc46b',
  stone: '#8d97a3',
  stoneDark: '#5b6673',
  stoneLight: '#c8d2da',
  spark: '#ffe066',
  hudBg: '#14101c',
};
