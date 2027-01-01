// Where each shape sits, how it is tilted, and the colours. Change these to adjust the look.

/** Shapes that need their own movement in the shader. Every other picture uses KIND.picture. */
export const KIND = { globe: 1, gate: 2, face: 3, stars: 4, loop: 5, animated: 6, picture: 7, steps: 8 };
const KIND_OF_SHAPE = {
  globe: KIND.globe,
  gate: KIND.gate,
  face: KIND.face,
  faceLight: KIND.face,
  stars: KIND.stars,
  loop: KIND.loop,
  steps: KIND.steps,
  conveyor: KIND.animated,
  card: KIND.animated,
  hospital: KIND.animated,
};
export const kindOf = (shape) => KIND_OF_SHAPE[shape] ?? KIND.picture;

/** Big shapes have a fixed spot on the screen: [x, y, size]. Phones get their own. */
export const SPOTS = {
  faceRight: { wide: [1.2, -0.1, 1.13], phone: [0, -1.02, 0.6], tilt: 0, turn: -0.06, sway: 0.18 },
  faceLeft: { wide: [-1.22, -0.56, 1], phone: [0, -1.02, 0.54], tilt: 0, turn: 0.1, sway: 0.18 },
  loop: { wide: [0, -0.46, 0.8], phone: [0, -0.58, 0.4], tilt: 0.17, turn: 0, sway: 0.09 },
  globe: { wide: [1.24, -0.02, 1.12], phone: [0, -0.82, 0.56], tilt: 0.36, turn: 0, sway: 0 },
  stars: { wide: [0, 0, 1], phone: [0, 0, 1], tilt: 0, turn: 0, sway: 0 },
};

/** Small pictures sit in a box on the page: [tilt, turn, size]. */
export const TILTS = {
  gate: [0.17, 0.2, 0.88],
  steps: [0.33, -0.34, 0.95],
  conveyor: [0, 0, 1],
  card: [0, 0, 1],
  hospital: [0, 0, 1],
  racks: [0.2, -0.34, 1],
  branches: [0.1, -0.42, 0.94],
  portal: [0.14, 0.42, 0.94],
  monitor: [0.1, -0.36, 0.98],
  swap: [0.14, -0.42, 0.95],
  ticket: [0.2, 0.62, 0.98],
  pipe: [0.22, -0.52, 0.96],
  lock: [0.16, 0.42, 0.94],
  cap: [0.42, 0.3, 1.12],
  papers: [0.14, -0.42, 1.02],
  badge: [0.1, 0.38, 1.04],
};

/** Where the skill names sit around the loop, in the order of content/site.json. */
export const SKILL_NAMES = {
  wide: (ground) => [
    [0, ground - 0.13, 0.75],
    [-0.95, 1.04, 0],
    [-2.42, 0.12, 0],
    [0, -0.52, 0.3],
    [2.42, 0.12, 0],
    [0.95, 1.04, 0],
  ],
  phone: (ground) => [
    [0, ground - 0.2, 0.5],
    [-1.2, 1.62, 0],
    [1.2, 0.98, 0],
    [-1.2, 0, 0],
    [1.2, -0.72, 0],
    [-1.2, -0.72, 0],
  ],
};
export const STEP_NAMES = [
  [-0.86, -0.68, 0.32],
  [0, -0.52, 0.32],
  [0.86, -0.36, 0.32],
];

export const GATE_NAMES = [
  [-1.1, -0.72, 0],
  [0, -0.72, 0],
  [1.1, -0.72, 0],
];

/** [red, green, blue] from 0 to 1, for dark and light mode. */
export const COLOURS = {
  BLUE: { dark: [0.46, 0.57, 1], light: [0.23, 0.3, 0.8] },
  STAR: { dark: [0.9, 0.93, 1], light: [0.05, 0.07, 0.27] },
  AMBER: { dark: [1, 0.66, 0.26], light: [0.8, 0.33, 0] },
  RED: { dark: [1, 0.3, 0.26], light: [0.8, 0.08, 0.14] },
};
