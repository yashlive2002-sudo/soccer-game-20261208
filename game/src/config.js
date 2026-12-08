// Chainstrike Cup: every tuning number in one place. Distances are metres, times seconds,
// speeds metres per second. The screen is a fixed 1280x720 canvas scaled to fit the window.

export const SCREEN = { width: 1280, height: 720 };

/** A 7-a-side pitch: long axis left to right. */
export const PITCH = {
  length: 96,
  width: 56,
  goalWidth: 7,
  goalHeight: 2.4,
  goalDepth: 2.2,
  boxDepth: 15,
  boxWidth: 34,
  sixDepth: 5,
  sixWidth: 16,
  spot: 10,
  circle: 8,
};

/** The broadcast camera: pixels per metre, and the screen point it centres on the action. */
export const MATCH_VIEW = { scale: 15, anchorX: 640, anchorY: 380 };

/** The strip at the bottom of the screen that lists what the game holds. */
export const BAND_Y = 686;

export const STEP = 1 / 60;

export const PLAYER = {
  radius: 0.75,
  jog: 6.3,
  sprint: 8.5,
  accel: 26,
  reach: 1.05,
  keeperReach: 1.5,
  tackleReach: 1.55,
  dribbleOffset: 0.85,
};

export const BALL = {
  gravity: 9.8,
  groundFriction: 0.82,
  rollDecel: 0.6,
  airDrag: 0.05,
  bounce: 0.48,
  controlHeight: 1.15,
  keeperHeight: 2.7,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 8,
  pressDrain: 3,
  regen: 3.2,
  low: 30,
};

/** The chain: completed passes in a row charge the next shot. */
export const CHAIN = {
  max: 5,
  fadeSeconds: 5,
  powerPerLink: 0.05,
  accuracyPerLink: 0.15,
  savePerLink: 0.07,
};

export const SHOT = {
  minSpeed: 18,
  maxSpeed: 27,
  chargeSeconds: 0.8,
  baseSpread: 0.075,
};

export const MATCH = {
  halfMinutes: 45,
  lengths: [3, 5, 8],
  goalPause: 3.4,
  halfTimePause: 3.5,
  kickoffPause: 0.9,
  restartDelay: 0.7,
  restartDistance: 6,
};

/** Shirt colours for every goalkeeper, picked so they clash with no club kit. */
export const KEEPER_KITS = [
  { shirt: '#b7e534', trim: '#1b1b1b', number: '#1b1b1b' },
  { shirt: '#f06bd0', trim: '#2a1030', number: '#2a1030' },
];
