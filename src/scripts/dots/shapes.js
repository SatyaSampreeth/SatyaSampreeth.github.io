// The big shapes: the portrait, the skills picture, the three steps, the globe and the stream.
import {
  DOTS,
  PI,
  TURN,
  ball,
  between,
  box,
  chartLine,
  cloud,
  curve,
  fill,
  jitter,
  onGlobe,
  pick,
  random,
  roundedRect,
  side,
  spread,
  tone,
} from './kit.js';
import { LAND_MASK } from './land-mask.js';

const loadImage = (name) => {
  const image = new Image();
  image.src = new URL(`../../images/${name}`, import.meta.url);
  return image;
};
const portraits = { face: loadImage('portrait-dark.webp'), faceLight: loadImage('portrait-light.webp') };
/** Waits for both portraits, but never longer than 1.5 seconds. */
export const portraitsReady = () =>
  Promise.race([
    Promise.allSettled(Object.values(portraits).map((image) => image.decode())),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);

/** How the portrait fits the screen. scene.js sets the height and reads the number of dot rows. */
export const portraitSize = { screenPixels: 900, rows: { face: 240, faceLight: 240 } };

/**
 * Turns a portrait into dots. In the image, red is how bright a dot is, green is how amber it is,
 * and blue is how far forward it sits. Black means no dot.
 */
const drawPortrait = (put, name) => {
  const DARKEST = 0.065;
  const image = portraits[name];
  const dotsForFace = Math.floor(DOTS * 0.88);
  const canvas = document.createElement('canvas');
  const paper = canvas.getContext('2d', { willReadFrequently: true });
  const pixels = (width, height) => {
    canvas.width = width;
    canvas.height = height;
    paper.imageSmoothingQuality = 'high';
    if (image.naturalWidth) paper.drawImage(image, 0, 0, width, height);
    return paper.getImageData(0, 0, width, height).data;
  };

  // Count the bright pixels in a small copy, then choose a size that uses all the dots
  // but keeps them far enough apart to stay clean on ordinary screens.
  const small = pixels(200, 240);
  let bright = 1;
  for (let i = 0; i < small.length; i += 4) if (small[i] / 255 >= DARKEST) bright++;
  const rows = Math.floor(Math.min(240 * Math.sqrt(dotsForFace / bright) * 0.99, portraitSize.screenPixels / 2.9));
  const columns = Math.round(rows / 1.2);
  portraitSize.rows[name] = rows;

  const data = pixels(columns, rows);
  let used = 0;
  for (let y = 0; y < rows && used < dotsForFace; y++)
    for (let x = 0; x < columns && used < dotsForFace; x++) {
      const i = (y * columns + x) * 4;
      const brightness = data[i] / 255;
      if (brightness < DARKEST) continue;
      used++;
      put(
        ((x + 0.5 + (y % 2) * 0.5 - columns / 2) / rows) * 2.6,
        (0.5 - (y + 0.5) / rows) * 2.6,
        (data[i + 2] / 255) * 0.36 - 0.18,
        Math.floor(data[i + 1] / 25.6) + Math.min(0.98, brightness),
      );
    }
  // The dots left over float around the portrait. Part -1 is visible, part -2 is hidden.
  for (let extra = 0; used < DOTS; used++, extra++) {
    const angle = random() * TURN;
    const away = 0.95 + random() * random() * 1.5;
    put(Math.cos(angle) * away, between(-1.3, 1.35), Math.sin(angle) * away * 0.9 - 0.3, extra < DOTS * 0.11 ? -1 : -2);
  }
};

/** Is there land here? The mask is one bit for each square of a 240 by 120 world map. */
const mask = atob(LAND_MASK);
const isLand = (latitude, longitude) => {
  const x = Math.min(239, Math.floor(((longitude + 180) / 360) * 240));
  const y = Math.min(119, Math.floor(((90 - latitude) / 180) * 120));
  const square = y * 240 + x;
  return (mask.charCodeAt(square >> 3) >> (square & 7)) & 1;
};

export const shapes = {
  stars(put) {
    for (let i = 0; i < DOTS; i++) put(between(-5, 5), between(-2.8, 2.8), between(-3.5, 1.6), 0);
  },

  face: (put) => drawPortrait(put, 'face'),
  faceLight: (put) => drawPortrait(put, 'faceLight'),

  /** The world, with a line from India to Texas. Part 0 is land, -1 is sea, 1 and up is the line. */
  globe(put) {
    const line = Math.floor(DOTS * 0.05);
    const sea = Math.floor(DOTS * 0.3);
    const land = DOTS - line - sea;
    const tries = Math.floor(land / 0.285); // a little under 29% of the globe is land in the mask
    let placed = 0;
    for (let i = 0; i < tries && placed < land; i++) {
      // spreads points evenly over a ball (a Fibonacci sphere)
      const latitude = (Math.asin(1 - (2 * (i + 0.5)) / tries) * 180) / PI;
      const longitude = ((i * 137.50776) % 360) - 180;
      if (!isLand(latitude, longitude)) continue;
      put(...onGlobe(latitude, longitude), 0);
      placed++;
    }
    for (; placed < land + sea; placed++)
      put(...onGlobe((Math.asin(between(-1, 1)) * 180) / PI, between(-180, 180)), -1);
    for (let i = 0; i < line; i++) {
      const u = i / line;
      const rise = Math.sin(u * PI);
      const [x, y, z] = onGlobe(12.5 + (29.4 - 12.5) * u + rise * 16, 79 + u * 182.5, 1 + rise * 0.16);
      put(x + jitter() * 0.6, y + jitter() * 0.6, z + jitter() * 0.6, 1 + Math.min(0.998, u));
    }
  },

  /**
   * An AI agent sends changes through a gate to production. Parts: 0 the agent, 1 its eyes, 2 the gate,
   * 3 the bar that closes it, 4 the person, 5 production, 6 the track, 20 and up the changes.
   */
  gate(put) {
    const ring = (x, y, radius, part) => {
      const q = random() * TURN;
      return [x + Math.cos(q) * radius + jitter(), y + Math.sin(q) * radius + jitter(), spread() * 0.01, part];
    };
    const moved = ([x, y, z], dx, dy, part) => [x + dx, y + dy, z, part];
    /** Moves a dot `along` the line between the two posts. */
    const slant = ([x, y, z], along, dy, part) => [x + along * 0.72, y + dy, z + along * 0.69, part];
    fill(put, [
      [12, () => moved(box(0.36, 0.32, 0.26, 0.8), -1.1, 0.02, 0)], // head
      [2, () => [-1.1 + jitter(), between(0.18, 0.3), jitter(), 0]], // antenna
      [2, () => ring(-1.1, 0.33, 0.035, 1)],
      [4, () => moved(ring(0, 0, random() * 0.04, 1), -1.1 + side() * 0.085, 0.05, 1)],
      // the gate stands at an angle, so its bars can be seen
      [12, () => slant(box(0.07, 0.86, 0.07, 0.85), side() * 0.29, 0.1, 2)],
      [5, () => { const [x, y, z] = box(0.64, 0.07, 0.07, 0.85); return slant([0, y, z], x, 0.53, 2); }], // prettier-ignore
      [9, () => { const [x, y, z] = box(0.5, 0.06, 0.03, 0.6); return slant([0, y, z], x, -0.16 + pick(3) * 0.17, 3); }], // prettier-ignore
      [3, () => ring(0, 0.78, 0.065, 4)], // the person who decides
      [5, () => { const q = random() * PI; return [Math.cos(q) * 0.12 + jitter(), 0.58 + Math.sin(q) * 0.11, jitter(), 4]; }], // prettier-ignore
      [16, () => moved(box(0.42, 0.2, 0.34, 0.82), 1.1, -0.2 + pick(3) * 0.235, 5)],
      [4, () => [between(-0.9, 0.88), -0.3 + jitter(), side() * 0.14 + jitter(), 6]],
      [26, (_, i) => moved(box(0.13, 0.13, 0.13, 0.62), 0, 0, 20 + (i % 6))],
    ]);
  },

  /**
   * The skills picture. Parts: 0 pipeline, 1 security coil, 2 moving light, 3 team,
   * 3.6 to 4.4 server racks, 5 clouds, 6 padlock, 7 monitor, 20 and up the joints.
   */
  loop(put) {
    const man = [
        [0, -0.03, 1.05, 0.05],
        [-0.185, 0.035, 0.74, -0.05],
        [0.185, 0.035, 0.74, -0.05],
      ],
      CL = [
        [-0.2, 0.0, 0.13],
        [0, 0.07, 0.18],
        [0.2, 0.01, 0.14],
      ];
    fill(put, [
      [23, () => [random(), random() * TURN, 0.018 + random() * 0.022, 0]],
      [
        17,
        () => {
          const u = random();
          return [u, u * TURN * 58 + spread() * 0.05, 0, 1];
        },
      ],
      [4, () => [0, random() * random() * 0.075, 0, 2]],
      [
        9,
        () => {
          if (random() < 0.26) {
            const q = random() * TURN;
            return [Math.cos(q) * 0.33 + jitter() * 0.8, Math.sin(q) * 0.33 + jitter() * 0.8, 0.3, 3];
          }
          const m = man[random() < 0.46 ? 0 : 1 + pick(2)],
            k = m[2],
            q = random() * TURN;
          if (random() < 0.42) {
            const h = Math.sqrt(random()) * 0.07 * k;
            return [m[0] + Math.cos(q) * h, m[1] + 0.1 * k + Math.sin(q) * h, 0.3 + m[3], 3];
          }
          const x = between(-0.125, 0.125),
            h = Math.sqrt(Math.max(0, 1 - (x / 0.125) ** 2)) * 0.12;
          return [m[0] + x * k, m[1] + (-0.12 + random() * h) * k, 0.3 + m[3], 3];
        },
      ],
      [
        23,
        () => {
          const c = pick(17) - 8,
            w = random() < 0.5 ? 0 : 1,
            h = 0.4,
            x = c * 0.27,
            z = w * 0.56 - 0.36,
            k = random();
          if (k < 0.55) {
            const v = box(0.2, h, 0.22, 0.96);
            return [x + v[0], v[1] + h / 2, z + v[2], 4];
          }
          if (k < 0.8) return [x + between(-0.1, 0.1), (pick(5) + 1) * 0.067, z + 0.11, 3.85];
          return [
            x - 0.06 + pick(3) * 0.03 + spread() * 0.004,
            0.035 + pick(6) * 0.067 + spread() * 0.004,
            z + 0.112,
            4.4,
          ];
        },
      ],
      [
        3,
        () => {
          const g = random() < 0.5;
          return [
            g ? between(-2.5, 2.5) : Math.floor(between(-9, 10)) * 0.27,
            0,
            g ? Math.floor(between(-3, 5)) * 0.27 : between(-0.8, 1),
            3.6,
          ];
        },
      ],
      [
        5,
        () => {
          const s = side(),
            q = cloud(CL, -0.07);
          return [s * 2.2 + q[0] * 1.1, 0.68 + q[1] * 1.1, q[2] * 0.8, 5];
        },
      ],
      [
        8,
        () => {
          const k = random();
          if (k < 0.5) {
            const v = random() < 0.62 ? roundedRect(0.44, 0.34, 0.05) : [between(-0.21, 0.21), between(-0.16, 0.16)];
            return [v[0] + jitter() * 0.6, -0.11 + v[1] + jitter() * 0.6, 0.04, 6];
          }
          if (k < 0.82) {
            const q = random() * PI,
              h = 0.135 + jitter() * 1.3,
              u = random();
            return u < 0.72
              ? [Math.cos(q) * h, 0.12 + Math.sin(q) * h, 0.04, 6]
              : [side() * 0.135 + jitter() * 1.3, between(0.05, 0.12), 0.04, 6];
          }
          const q = random() * TURN;
          if (random() < 0.5) {
            const h = Math.sqrt(random()) * 0.042;
            return [Math.cos(q) * h, -0.08 + Math.sin(q) * h, 0.09, 6];
          }
          return [between(-0.015, 0.015), between(-0.19, -0.1), 0.09, 6];
        },
      ],
      [
        9,
        () => {
          const k = random();
          if (k < 0.36) {
            const v = roundedRect(0.68, 0.46, 0.04);
            return [v[0] + jitter() * 0.6, v[1] + 0.03 + jitter() * 0.6, 0.04, 7];
          }
          if (k < 0.42) return [between(-0.02, 0.02), between(-0.27, -0.2), 0.04, 7];
          if (k < 0.48) return [between(-0.13, 0.13), -0.275 + jitter() * 0.5, 0.04, 7];
          const x = between(-0.92, 0.92);
          return [x * 0.32, (chartLine(x) - 0.12) * 0.42 + jitter() * 0.7, 0.06, 7.002 + ((x + 0.92) / 1.84) * 0.99];
        },
      ],
      [
        6,
        (u, i) => {
          const v = ball(0.06 + random() * 0.012);
          return [v[0], v[1], v[2], 20 + (i % 8)];
        },
      ],
    ]);
  },

  /** Three steps up: a hospital, a payment card, and a platform in layers. Step number times 200, plus the tone. */
  steps(put) {
    const X = [-0.86, 0, 0.86],
      T = [-0.48, -0.17, 0.14],
      H = (k, c, v) => k * 200 + tone(c, v);
    fill(put, [
      [
        30,
        () => {
          const k = pick(3),
            h = T[k] + 0.86,
            v = box(0.76, h, 0.62, 0.9);
          return [X[k] + v[0], T[k] - h / 2 + v[1], v[2], H(k, 0)];
        },
      ],
      [
        7,
        () => {
          const k = pick(3);
          return [X[k] + between(-0.37, 0.37), T[k], between(-0.3, 0.3), H(k, 1)];
        },
      ],
      [
        13,
        () => {
          const v = box(0.42, 0.46, 0.32, 0.86);
          return [X[0] + v[0], T[0] + 0.23 + v[1], v[2], H(0, 0)];
        },
      ],
      [
        5,
        () => {
          const a = random() < 0.5;
          return [
            X[0] + (a ? between(-0.09, 0.09) : between(-0.03, 0.03)),
            T[0] + 0.33 + (a ? between(-0.03, 0.03) : between(-0.09, 0.09)),
            0.17,
            H(0, 2),
          ];
        },
      ],
      [
        3,
        () => [
          X[0] - 0.13 + pick(3) * 0.13 + between(-0.03, 0.03),
          T[0] + 0.12 + between(-0.035, 0.035),
          0.17,
          H(0, 5, random()),
        ],
      ],
      [
        9,
        () => {
          const v = roundedRect(0.66, 0.43, 0.05);
          return [X[1] + v[0] + jitter() * 0.5, T[1] + 0.27 + v[1] + jitter() * 0.5, side() * 0.012, H(1, 0)];
        },
      ],
      [5, () => [X[1] + between(-0.32, 0.32), T[1] + 0.37 + between(-0.03, 0.03), 0.012, H(1, 3)]],
      [3, () => [X[1] + between(-0.25, -0.14), T[1] + 0.24 + between(-0.04, 0.04), 0.02, H(1, 2)]],
      [
        2.4,
        () => [
          X[1] - 0.25 + pick(4) * 0.13 + pick(4) * 0.025 + jitter() * 0.3,
          T[1] + 0.14 + between(-0.014, 0.014),
          0.02,
          H(1, 3),
        ],
      ],
      [2.5, () => [X[1] + between(-0.32, 0.32), T[1] + 0.27 + between(-0.2, 0.2), 0, H(1, 1)]],
      [
        15,
        () => {
          const i = pick(3),
            v = box(0.6, 0.05, 0.5, 0.86);
          return [X[2] + v[0], T[2] + 0.09 + i * 0.17 + v[1], v[2], H(2, i === 2 ? 2 : i === 1 ? 3 : 0)];
        },
      ],
      [
        4,
        () => {
          const i = pick(3);
          return [X[2] + between(-0.29, 0.29), T[2] + 0.115 + i * 0.17, between(-0.24, 0.24), H(2, i === 2 ? 2 : 1)];
        },
      ],
      [
        9,
        () => {
          const u = random(),
            k = u < 0.5 ? 0 : 1,
            t = (u - k * 0.5) * 2,
            a = [X[k] + 0.1, T[k] + 0.52],
            b = [X[k + 1] - 0.1, T[k + 1] + 0.53];
          return [
            curve(a[0], a[0] + 0.12, b[0] - 0.16, b[0], t) + jitter(),
            curve(a[1], a[1] + 0.34, b[1] + 0.24, b[1], t) + jitter(),
            jitter(),
            H(k + 1, 4, u),
          ];
        },
      ],
    ]);
  },
};
