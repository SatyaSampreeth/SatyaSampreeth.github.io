// Drawing helpers. Every shape is a cloud of dots, and these place dots on boxes, balls, curves and so on.

export const PI = Math.PI;
export const TURN = 2 * PI;

/** Phones draw fewer dots, so the page stays smooth and saves battery. */
export const SMALL_SCREEN = innerWidth <= 760;
export const DOTS = SMALL_SCREEN ? 20000 : 42000;

// --- random numbers. The seed is fixed, so every visitor gets the same drawing. ---
let seed = 7;
export const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const between = (low, high) => low + (high - low) * random();
/** Around zero, mostly small. */
export const spread = () => (random() + random() + random() - 1.5) / 1.5;
/** Either -1 or 1. */
export const side = () => (random() < 0.5 ? -1 : 1);
/** A tiny nudge, so lines look drawn and not printed. */
export const jitter = () => spread() * 0.007;
/** A whole number from 0 up to, not including, `count`. */
export const pick = (count) => (random() * count) | 0;

/** The "part" number for a small picture. See toned() in shaders.js for what each tone does. */
export const tone = (number, along = 0) => number * 10 + Math.min(0.999, Math.max(0, along)) * 9.9;

/** Shares the dots out. Each entry is [share, how to place one dot]. */
export const fill = (put, entries) => {
  const total = entries.reduce((sum, [share]) => sum + share, 0);
  entries.forEach(([share, dot], index) => {
    const count = index === entries.length - 1 ? DOTS : Math.round((DOTS * share) / total);
    for (let i = 0; i < count; i++) put(...dot(i / count, i));
  });
};

// --- places for one dot ---

/** On a box. `edges` is how many of the dots sit on its edges, the rest are on its sides. */
export const box = (width, height, depth, edges = 0.72) => {
  const half = [width / 2, height / 2, depth / 2];
  const dot = half.map((h) => h * side());
  const axis = pick(3);
  if (random() < edges) dot[axis] = between(-half[axis], half[axis]);
  else for (let i = 0; i < 3; i++) if (i !== axis) dot[i] = between(-half[i], half[i]);
  return dot;
};

/** On the skin of a ball. */
export const ball = (radius) => {
  const y = between(-1, 1);
  const angle = random() * TURN;
  const ring = Math.sqrt(1 - y * y);
  return [Math.cos(angle) * ring * radius, y * radius, Math.sin(angle) * ring * radius];
};

/** On the outline of a rectangle with round corners. */
export const roundedRect = (width, height, corner) => {
  const w = width / 2 - corner;
  const h = height / 2 - corner;
  let walk = random() * (4 * w + 4 * h + TURN * corner);
  if (walk < 2 * w) return [-w + walk, height / 2];
  walk -= 2 * w;
  if (walk < 2 * h) return [width / 2, h - walk];
  walk -= 2 * h;
  if (walk < 2 * w) return [w - walk, -height / 2];
  walk -= 2 * w;
  if (walk < 2 * h) return [-width / 2, -h + walk];
  walk -= 2 * h;
  const x = Math.cos(walk / corner);
  const y = Math.sin(walk / corner);
  return [(x > 0 ? w : -w) + x * corner, (y > 0 ? h : -h) + y * corner];
};

/** A smooth curve from a to d, pulled towards b and c. t goes from 0 to 1. */
export const curve = (a, b, c, d, t) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

/** On a cloud made of balls, each [x, y, radius], with a flat bottom at `floor`. */
export const cloud = (balls, floor) => {
  let dot;
  const hidden = () => balls.some(([x, y, r]) => Math.hypot(dot[0] - x, dot[1] - y, dot[2]) < r * 0.96);
  for (let tries = 0; tries < 9; tries++) {
    const [x, y, r] = balls[pick(balls.length)];
    const [bx, by, bz] = ball(r);
    dot = [x + bx, Math.max(floor, y + by), bz];
    if (!hidden()) break;
  }
  return dot;
};

/** On a globe. Latitude and longitude in degrees. */
export const onGlobe = (latitude, longitude, height = 1) => {
  const la = (latitude * PI) / 180;
  const lo = (longitude * PI) / 180;
  return [Math.cos(la) * Math.sin(lo) * height, Math.sin(la) * height, Math.cos(la) * Math.cos(lo) * height];
};
export const INDIA = onGlobe(12.5, 79);
export const TEXAS = onGlobe(29.4, -98.5);

/** A line chart with one sharp peak, used on both monitors. */
export const chartLine = (x) =>
  0.12 + 0.07 * Math.sin(x * 6) + 0.05 * Math.sin(x * 13 + 1) + 0.42 * Math.exp(-(((x - 0.28) / 0.055) ** 2));

/** Puts the dots in a random order, so shapes melt into each other instead of sliding in lines. */
export const shuffle = (dots) => {
  for (let i = DOTS - 1; i > 0; i--) {
    const j = pick(i + 1);
    for (let k = 0; k < 4; k++) [dots[i * 4 + k], dots[j * 4 + k]] = [dots[j * 4 + k], dots[i * 4 + k]];
  }
  return dots;
};
