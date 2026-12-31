// The small pictures beside each project, paper and certificate. Each one looks like its topic.
// Every entry reads: [share of the dots, how to place one dot as x, y, z, part].
import {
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
  pick,
  random,
  roundedRect,
  side,
  spread,
  tone,
} from './kit.js';

const RACK_X = [-0.76, 0, 0.76];
/** Where the six screens sit at the end of the branches. */
const SCREENS = [
  [0.72, 0.6, 0.32],
  [0.72, 0, 0.32],
  [0.72, -0.6, 0.32],
  [1.0, 0.6, -0.5],
  [1.0, 0, -0.5],
  [1.0, -0.6, -0.5],
];
/** Places a dot on one of three stacked, slightly turned sheets. */
const onSheet = (k, x, y, z = 0) => {
  const a = [0.16, 0.04, -0.08][k],
    c = Math.cos(a),
    s = Math.sin(a);
  return [x * c - y * s + (k - 1) * 0.12, x * s + y * c, z + (k - 1) * 0.17];
};
/** The ten corners of a star. */
const STAR = [...Array(10)].map((_, i) => {
  const a = PI / 2 + (i * PI) / 5,
    q = i % 2 ? 0.13 : 0.31;
  return [Math.cos(a) * q, Math.sin(a) * q];
});

export const pictures = {
  /** Software supply chain: packages on a belt pass a scanner. Animated in shaders.js. */
  conveyor(put) {
    fill(put, [
      [
        20,
        () => {
          const v = box(2.5, 0.08, 0.62, 0.85);
          return [v[0], v[1] - 0.42, v[2], 0];
        },
      ],
      [10, () => [(pick(16) / 16) * 2.5 - 1.25, -0.378, between(-0.3, 0.3), 1]],
      [
        6,
        () => {
          const v = box(0.05, 0.36, 0.05, 0.8);
          return [v[0] + side() * 1.02, v[1] - 0.64, v[2] + side() * 0.24, 0];
        },
      ],
      [
        14,
        () => {
          if (random() < 0.7) {
            const v = box(0.09, 1.02, 0.07, 0.7);
            return [v[0], v[1] + 0.1, v[2] + side() * 0.44, 2];
          }
          const v = box(0.09, 0.1, 0.95, 0.7);
          return [v[0], v[1] + 0.62, v[2], 2];
        },
      ],
      [7, () => [jitter(), between(-0.36, 0.56), between(-0.4, 0.4), 3]],
      [
        43,
        () => {
          const v = random() < 0.12 ? [between(-0.18, 0.18), 0.171, spread() * 0.025] : box(0.36, 0.34, 0.36, 0.74);
          return [v[0], v[1], v[2], 10 + pick(4)];
        },
      ],
    ]);
  },

  /** Payments: a bank card with a heartbeat running across it. Animated in shaders.js. */
  card(put) {
    fill(put, [
      [
        30,
        () => {
          const v = roundedRect(1.9, 1.2, 0.13);
          return [v[0] + jitter(), v[1] + jitter(), side() * 0.022, 100];
        },
      ],
      [14, () => [between(-0.93, 0.93), between(-0.58, 0.58), 0, 101]],
      [
        10,
        () => {
          const v =
            random() < 0.6
              ? roundedRect(0.32, 0.24, 0.05)
              : random() < 0.5
                ? [pick(3) * 0.1 - 0.1, between(-0.12, 0.12)]
                : [between(-0.16, 0.16), 0];
          return [-0.62 + v[0], 0.16 + v[1], 0.03, 102];
        },
      ],
      [12, () => [-0.74 + pick(4) * 0.4 + pick(4) * 0.075 + spread() * 0.016, -0.2 + between(-0.04, 0.04), 0.03, 103]],
      [4, () => [between(-0.76, -0.2), -0.42 + spread() * 0.012, 0.03, 103]],
      [
        3,
        () => {
          const k = pick(3) * 0.07 + 0.07,
            q = between(-0.85, 0.85);
          return [0.55 + Math.cos(q) * k, 0.18 + Math.sin(q) * k, 0.03, 102];
        },
      ],
      [27, () => [between(-1.38, 1.38), -0.06 + jitter(), jitter(), 104]],
    ]);
  },

  /** Healthcare: a hospital sends its parts up into the cloud. Animated in shaders.js. */
  hospital(put) {
    const C = [
      [0.32, 0.42, 0.2],
      [0.62, 0.56, 0.29],
      [0.95, 0.45, 0.23],
      [0.64, 0.36, 0.22],
    ];
    fill(put, [
      [
        25,
        () => {
          const v = box(0.86, 0.95, 0.5, 0.82);
          return [v[0] - 0.62, v[1] - 0.2, v[2], 200];
        },
      ],
      [
        15,
        () => {
          let x, y;
          do {
            x = pick(4);
            y = pick(4);
          } while (y === 3 && (x === 1 || x === 2));
          return [-0.62 + (x - 1.5) * 0.2 + between(-0.05, 0.05), -0.55 + y * 0.2 + between(-0.055, 0.055), 0.255, 201];
        },
      ],
      [
        9,
        () => {
          const h = random() < 0.5;
          return [
            -0.62 + (h ? between(-0.13, 0.13) : between(-0.045, 0.045)),
            0.12 + (h ? between(-0.045, 0.045) : between(-0.13, 0.13)),
            0.27 + random() * 0.03,
            202,
          ];
        },
      ],
      [28, () => [...cloud(C, 0.24), 203]],
      [
        23,
        () => {
          const v = box(0.17, 0.17, 0.17, 0.8);
          return [v[0], v[1], v[2], 210 + pick(6)];
        },
      ],
    ]);
  },

  /** Cloud and infrastructure: three server racks feeding a cloud. */
  racks(put) {
    const C = [
      [-0.4, 0.58, 0.21],
      [-0.02, 0.7, 0.31],
      [0.4, 0.6, 0.24],
      [0.05, 0.52, 0.22],
    ];
    fill(put, [
      [
        30,
        () => {
          const v = box(0.54, 0.98, 0.44, 0.9);
          return [v[0] + RACK_X[pick(3)], v[1] - 0.36, v[2], tone(0)];
        },
      ],
      [13, () => [RACK_X[pick(3)] + between(-0.27, 0.27), -0.85 + (pick(5) + 1) * 0.163, 0.22, tone(0)]],
      [
        9,
        () => {
          const r = pick(3),
            s = pick(6),
            k = pick(4);
          return [
            RACK_X[r] - 0.18 + k * 0.06 + spread() * 0.013,
            -0.768 + s * 0.163 + spread() * 0.013,
            0.225,
            tone(5, ((r * 7 + s * 3 + k * 5) % 17) / 17),
          ];
        },
      ],
      [27, () => [...cloud(C, 0.44), tone(3)]],
      [
        11,
        () => {
          const r = RACK_X[pick(3)],
            u = random();
          return [curve(r * 0.42, r * 0.42, r, r, u) + jitter(), curve(0.43, 0.3, 0.28, 0.13, u), jitter(), tone(4, u)];
        },
      ],
      [
        10,
        () => {
          const g = random() < 0.5;
          return [
            g ? between(-1.25, 1.25) : Math.round(between(-5, 5)) * 0.25,
            -0.86,
            g ? Math.round(between(-2, 2)) * 0.25 : between(-0.5, 0.5),
            tone(1),
          ];
        },
      ],
    ]);
  },

  /** Shared pipelines: one pipe that branches into many screens, each with a tick. */
  branches(put) {
    fill(put, [
      [
        17,
        () => {
          const u = random(),
            q = random() * TURN;
          return [-1.3 + u * 0.98, Math.cos(q) * 0.1, Math.sin(q) * 0.1, tone(4, u * 0.4)];
        },
      ],
      [
        9,
        () => {
          const q = random() * TURN;
          return [-1.12 + pick(3) * 0.28 + jitter(), Math.cos(q) * 0.21, Math.sin(q) * 0.21, tone(3)];
        },
      ],
      [
        7,
        () => {
          const v = ball(0.16);
          return [v[0] - 0.24, v[1], v[2], tone(2)];
        },
      ],
      [
        21,
        () => {
          const s = SCREENS[pick(6)],
            u = random(),
            q = random() * TURN,
            k = 0.016;
          return [
            curve(-0.12, 0.2, 0.1, s[0] - 0.3, u) + Math.cos(q) * k,
            curve(0, 0, s[1], s[1], u) + Math.sin(q) * k,
            curve(0, 0, s[2], s[2], u),
            tone(4, 0.42 + u * 0.57),
          ];
        },
      ],
      [
        27,
        () => {
          const s = SCREENS[pick(6)],
            k = random();
          const v =
            k < 0.8
              ? roundedRect(0.56, 0.4, 0.04)
              : k < 0.9
                ? [between(-0.28, 0.28), 0.12]
                : [between(-0.1, 0.1), -0.26];
          return [s[0] + v[0] + jitter() * 0.5, s[1] + v[1] + jitter() * 0.5, s[2], tone(3)];
        },
      ],
      [
        9,
        () => {
          const s = SCREENS[pick(6)],
            u = random(),
            a =
              u < 0.35
                ? [-0.1 + (u / 0.35) * 0.07, -0.03 - (u / 0.35) * 0.07]
                : [-0.03 + ((u - 0.35) / 0.65) * 0.14, -0.1 + ((u - 0.35) / 0.65) * 0.16];
          return [s[0] + a[0] + jitter(), s[1] + a[1] + jitter(), s[2] + 0.01, tone(2)];
        },
      ],
      [
        8,
        () => {
          const s = SCREENS[pick(6)];
          return [s[0] + between(-0.27, 0.27), s[1] + between(-0.19, 0.19), s[2], tone(1)];
        },
      ],
    ]);
  },

  /** API onboarding: a self-service window with a "new" tile and a pointer. */
  portal(put) {
    const T = (i, v, z, w) => [((i % 3) - 1) * 0.62 + v[0], 0.12 - ((i / 3) | 0) * 0.46 + v[1], z, w];
    fill(put, [
      [
        27,
        () => {
          const v = roundedRect(2.05, 1.4, 0.09);
          return [v[0] + jitter(), v[1] + jitter(), side() * 0.03, tone(0)];
        },
      ],
      [6, () => [between(-1.02, 1.02), 0.46 + jitter() * 0.5, 0, tone(0)]],
      [
        3,
        () => {
          const q = random() * TURN,
            k = pick(3);
          return [-0.9 + k * 0.1 + Math.cos(q) * 0.028, 0.58 + Math.sin(q) * 0.028, 0, tone(2)];
        },
      ],
      [
        24,
        () => {
          const i = [0, 1, 2, 3, 5][pick(5)];
          return T(i, roundedRect(0.5, 0.34, 0.05), 0.01, tone(3));
        },
      ],
      [
        8,
        () => {
          const i = [0, 1, 2, 3, 5][pick(5)];
          return T(i, [between(-0.17, random() < 0.5 ? 0.16 : 0.02), pick(3) * 0.08 - 0.08], 0.01, tone(0));
        },
      ],
      [
        14,
        () => {
          const v =
            random() < 0.66
              ? roundedRect(0.54, 0.38, 0.05)
              : random() < 0.5
                ? [between(-0.08, 0.08), jitter()]
                : [jitter(), between(-0.08, 0.08)];
          return T(4, v, 0.03, tone(6));
        },
      ],
      [5, () => T(4, [between(-0.26, 0.26), between(-0.18, 0.18)], 0.03, tone(6))],
      [
        5,
        () => {
          const u = random(),
            v = random();
          return [0.12 + u * 0.16 * (1 - v) + v * 0.02, -0.4 - u * 0.14 - v * 0.17, 0.5, tone(3)];
        },
      ],
      [8, () => [between(-1, 1), between(-0.68, 0.68), 0, tone(1)]],
    ]);
  },

  /** Monitoring: a screen with a line chart, bars and a dial. */
  monitor(put) {
    fill(put, [
      [
        25,
        () => {
          const v = roundedRect(2.05, 1.3, 0.07);
          return [v[0] + jitter(), v[1] + 0.08 + jitter(), side() * 0.035, tone(0)];
        },
      ],
      [
        6,
        () =>
          random() < 0.4
            ? [between(-0.05, 0.05), between(-0.76, -0.57), jitter(), tone(0)]
            : [between(-0.34, 0.34), -0.77 + jitter(), between(-0.12, 0.12), tone(0)],
      ],
      [
        27,
        () => {
          const x = between(-0.92, 0.92);
          return [x, chartLine(x) + jitter(), 0.02, tone(4, (x + 0.92) / 1.84)];
        },
      ],
      [
        9,
        () => {
          const x = between(-0.92, 0.92);
          return [x, chartLine(x) + jitter() * 0.6, 0.02, tone(3)];
        },
      ],
      [9, () => [between(-0.92, 0.92), 0.02 + pick(5) * 0.13, 0, tone(1)]],
      [
        14,
        () => {
          const i = pick(7),
            h = [0.12, 0.2, 0.15, 0.26, 0.18, 0.3, 0.22][i],
            v = random() < 0.75 ? roundedRect(0.085, h, 0.008) : [between(-0.04, 0.04), between(-h / 2, h / 2)];
          return [-0.84 + i * 0.13 + v[0], -0.46 + h / 2 + v[1], 0.02, tone(5, i / 7)];
        },
      ],
      [
        9,
        () => {
          if (random() < 0.75) {
            const q = between(-0.1, PI + 0.1),
              k = 0.2 + jitter();
            return [0.5 + Math.cos(q) * k, -0.42 + Math.sin(q) * k, 0.02, tone(2)];
          }
          const u = random() * 0.17;
          return [0.5 + Math.cos(1.05) * u, -0.42 + Math.sin(1.05) * u, 0.02, tone(3)];
        },
      ],
    ]);
  },

  /** Blue/green release: traffic moves from the old racks to the new ones. */
  swap(put) {
    const Y = [0.44, -0.44],
      rack = (s) => {
        const k = random();
        if (k < 0.74) {
          const v = box(0.84, 0.62, 0.44, 0.9);
          return [0.72 + v[0], Y[s] + v[1], v[2], tone(s ? 11 : 10)];
        }
        if (k < 0.9) return [0.72 + between(-0.42, 0.42), Y[s] - 0.31 + (pick(3) + 1) * 0.155, 0.22, tone(s ? 11 : 10)];
        return [
          0.38 + pick(3) * 0.07 + spread() * 0.014,
          Y[s] - 0.23 + pick(4) * 0.155 + spread() * 0.014,
          0.225,
          tone(s ? 11 : 10),
        ];
      };
    fill(put, [
      [29, () => rack(0)],
      [29, () => rack(1)],
      [
        9,
        () => {
          const v = ball(0.17);
          return [v[0] - 0.82, v[1], v[2], tone(2)];
        },
      ],
      [
        10,
        () => {
          const u = random(),
            q = random() * TURN;
          return [-1.38 + u * 0.4, Math.cos(q) * 0.045, Math.sin(q) * 0.045, tone(4, u * 0.3)];
        },
      ],
      [
        24,
        () => {
          const s = random() < 0.5 ? 0 : 1,
            u = random(),
            q = random() * TURN,
            k = 0.026;
          return [
            curve(-0.66, -0.25, -0.25, 0.28, u) + Math.cos(q) * k,
            curve(0, 0, Y[s], Y[s], u) + Math.sin(q) * k,
            Math.cos(q) * k,
            tone(9, s * 0.5 + u * 0.49),
          ];
        },
      ],
    ]);
  },

  /** Change record: a checklist that gets stamped. */
  ticket(put) {
    fill(put, [
      [
        28,
        () => {
          const v = roundedRect(1.12, 1.5, 0.07);
          return [v[0] + jitter(), v[1] + jitter(), side() * 0.02, tone(0)];
        },
      ],
      [6, () => [between(-0.4, 0.16), 0.56 + spread() * 0.02, 0.02, tone(3)]],
      [
        15,
        () => {
          const i = pick(5);
          return [between(-0.24, [0.4, 0.3, 0.38, 0.22, 0.1][i]), 0.36 - i * 0.16 + jitter() * 0.6, 0.02, tone(0)];
        },
      ],
      [
        9,
        () => {
          const i = pick(5),
            u = random(),
            a =
              u < 0.35
                ? [(u / 0.35) * 0.035, (-u / 0.35) * 0.04]
                : [0.035 + ((u - 0.35) / 0.65) * 0.07, -0.04 + ((u - 0.35) / 0.65) * 0.09];
          return [-0.42 + a[0] + jitter() * 0.4, 0.36 - i * 0.16 + a[1] + jitter() * 0.4, 0.02, tone(2)];
        },
      ],
      [10, () => [between(-0.54, 0.54), between(-0.72, 0.72), 0, tone(1)]],
      [
        16,
        () => {
          const k = random();
          if (k < 0.65) {
            const q = random() * TURN,
              h = k < 0.4 ? 0.23 : 0.19;
            return [0.24 + Math.cos(q) * h + jitter() * 0.5, -0.42 + Math.sin(q) * h + jitter() * 0.5, 0.03, tone(8)];
          }
          const u = random(),
            a =
              u < 0.35
                ? [-0.09 + (u / 0.35) * 0.07, (-u / 0.35) * 0.07]
                : [-0.02 + ((u - 0.35) / 0.65) * 0.13, -0.07 + ((u - 0.35) / 0.65) * 0.15];
          return [0.24 + a[0] + jitter(), -0.42 + a[1] + jitter(), 0.03, tone(8)];
        },
      ],
      [
        18,
        () => {
          const k = random(),
            q = random() * TURN;
          if (k < 0.5) {
            const z = random() < 0.6 ? (random() < 0.5 ? 0.05 : 0.16) : between(0.05, 0.16);
            return [0.24 + Math.cos(q) * 0.25, -0.42 + Math.sin(q) * 0.25, z, tone(7)];
          }
          if (k < 0.8) return [0.24 + Math.cos(q) * 0.05, -0.42 + Math.sin(q) * 0.05, between(0.16, 0.46), tone(7)];
          const v = ball(0.1);
          return [0.24 + v[0], -0.42 + v[1], 0.54 + v[2], tone(7)];
        },
      ],
    ]);
  },

  /** Automated release: a pipe with four gates. */
  pipe(put) {
    fill(put, [
      [
        40,
        () => {
          const u = random(),
            q = random() * TURN;
          return [-1.3 + u * 2.6, Math.cos(q) * 0.17, Math.sin(q) * 0.17, tone(4, u)];
        },
      ],
      [
        36,
        () => {
          const q = random() * TURN,
            k = random() < 0.6 ? 0.4 : 0.34;
          return [-0.95 + pick(4) * 0.633 + between(-0.03, 0.03), Math.cos(q) * k, Math.sin(q) * k, tone(3)];
        },
      ],
      [
        9,
        () => {
          const v = box(0.05, 0.36, 0.05, 0.85);
          return [-0.95 + pick(4) * 0.633 + v[0], -0.58 + v[1], v[2], tone(0)];
        },
      ],
      [8, () => [between(-1.35, 1.35), -0.76, pick(4) * 0.2 - 0.3, tone(1)]],
    ]);
  },

  /** Protected data: a padlock with a ring of light around it. */
  lock(put) {
    fill(put, [
      [
        34,
        () => {
          const v = box(1.05, 0.82, 0.42, 0.74);
          return [v[0], v[1] - 0.32, v[2], tone(0)];
        },
      ],
      [
        24,
        () => {
          const q = random() * TURN,
            k = 0.075;
          const u = random() * 1.5;
          if (u < 1) {
            const a = u * PI,
              h = 0.33 + Math.cos(q) * k;
            return [Math.cos(a) * h, 0.24 + Math.sin(a) * h, Math.sin(q) * k, tone(3)];
          }
          const s = side();
          return [s * 0.33 + Math.cos(q) * k, between(0.09, 0.24), Math.sin(q) * k, tone(3)];
        },
      ],
      [
        10,
        () => {
          if (random() < 0.55) {
            const q = random() * TURN,
              h = Math.sqrt(random()) * 0.095;
            return [Math.cos(q) * h, -0.25 + Math.sin(q) * h, 0.215, tone(2)];
          }
          const v = random();
          return [between(-1, 1) * (0.035 + v * 0.035), -0.32 - v * 0.2, 0.215, tone(2)];
        },
      ],
      [
        18,
        () => {
          const u = random(),
            q = u * TURN,
            k = 1.12 + jitter() * 2;
          return [Math.cos(q) * k, -0.28 + Math.sin(q) * 0.22, Math.sin(q) * k * 0.9, tone(4, u)];
        },
      ],
      [7, () => [between(-0.52, 0.52), between(-0.73, 0.09), 0.21, tone(1)]],
    ]);
  },

  /** Education: a graduation cap. */
  cap(put) {
    const rot = (x, z) => [(x - z) * 0.7071, (x + z) * 0.7071];
    fill(put, [
      [
        30,
        () => {
          const h = 0.72,
            s = pick(4),
            u = between(-h, h),
            v = s < 2 ? [u, s ? h : -h] : [s === 2 ? h : -h, u],
            q = rot(...v);
          return [q[0], 0.2 + side() * 0.025, q[1], tone(3)];
        },
      ],
      [
        17,
        () => {
          const q = rot(between(-0.72, 0.72), between(-0.72, 0.72));
          return [q[0], 0.2, q[1], tone(0)];
        },
      ],
      [
        25,
        () => {
          const q = random() * TURN,
            y = random(),
            k = 0.46 - 0.03 * y;
          return [Math.cos(q) * k, random() < 0.3 ? -0.3 : 0.17 - y * 0.47, Math.sin(q) * k, tone(0)];
        },
      ],
      [
        13,
        () => {
          const u = random();
          if (u < 0.35) {
            const t = u / 0.35;
            return [t * 0.98, 0.235 + jitter(), t * 0.1, tone(2)];
          }
          if (u < 0.62) return [0.98 + jitter(), 0.235 - ((u - 0.35) / 0.27) * 0.42, 0.1 + jitter(), tone(2)];
          const t = random();
          return [0.98 + spread() * 0.05 * (0.5 + t), -0.19 - t * 0.22, 0.1 + spread() * 0.05 * (0.5 + t), tone(2)];
        },
      ],
      [
        3,
        () => {
          const v = ball(0.04);
          return [v[0], 0.25 + v[1], v[2], tone(2)];
        },
      ],
    ]);
  },

  /** Research and guides: three sheets, the front one with a chart. */
  papers(put) {
    fill(put, [
      [
        34,
        () => {
          const k = pick(3),
            v = roundedRect(1.02, 1.34, 0.05);
          return [...onSheet(k, v[0] + jitter() * 0.6, v[1] + jitter() * 0.6), tone(k === 2 ? 3 : 0)];
        },
      ],
      [6, () => [...onSheet(2, between(-0.38, 0.2), 0.5 + spread() * 0.02, 0.01), tone(3)]],
      [
        17,
        () => {
          const i = pick(4);
          return [
            ...onSheet(2, between(-0.38, [0.38, 0.34, 0.38, 0.1][i]), 0.34 - i * 0.11 + jitter() * 0.5, 0.01),
            tone(0),
          ];
        },
      ],
      [
        6,
        () => {
          const a = random() < 0.5;
          return [...onSheet(2, a ? -0.36 : between(-0.36, 0.36), a ? between(-0.52, -0.12) : -0.52, 0.01), tone(0)];
        },
      ],
      [
        11,
        () => {
          const u = random();
          return [...onSheet(2, -0.32 + u * 0.64, -0.46 + u * 0.27 + 0.05 * Math.sin(u * 9), 0.02), tone(4, u)];
        },
      ],
      [
        4,
        () => {
          const u = random();
          return [...onSheet(2, -0.32 + u * 0.64, -0.46 + u * 0.27 + 0.05 * Math.sin(u * 9), 0.02), tone(2)];
        },
      ],
      [
        12,
        () => {
          const k = pick(3);
          return [...onSheet(k, between(-0.5, 0.5), between(-0.66, 0.66)), tone(1)];
        },
      ],
    ]);
  },

  /** Certificates: a rosette with a star and two ribbons. */
  badge(put) {
    fill(put, [
      [
        27,
        () => {
          const q = random() * TURN,
            k = 0.58 + 0.035 * Math.cos(q * 16);
          return [Math.cos(q) * k + jitter() * 0.5, 0.2 + Math.sin(q) * k + jitter() * 0.5, side() * 0.05, tone(0)];
        },
      ],
      [
        12,
        () => {
          const q = random() * TURN;
          return [Math.cos(q) * 0.45, 0.2 + Math.sin(q) * 0.45 + jitter() * 0.5, 0.05, tone(3)];
        },
      ],
      [
        20,
        () => {
          const i = pick(10),
            u = random(),
            a = STAR[i],
            b = STAR[(i + 1) % 10],
            k = random() < 0.55 ? 1 : Math.sqrt(random());
          return [(a[0] + (b[0] - a[0]) * u) * k, 0.2 + (a[1] + (b[1] - a[1]) * u) * k, 0.06, tone(2)];
        },
      ],
      [
        22,
        () => {
          const s = side(),
            e = random() < 0.6,
            u = e ? (random() < 0.5 ? 0 : 1) : random(),
            v = random();
          return [s * (0.1 + v * 0.22 + u * 0.24), -0.32 - v * 0.62 + u * 0.08 * (v > 0.98 ? 1 : 0), -0.02, tone(0)];
        },
      ],
      [
        8,
        () => {
          const s = side(),
            u = random();
          return [s * (0.32 + u * 0.24), -0.94 + Math.abs(u - 0.5) * -0.12 + 0.06, -0.02, tone(3)];
        },
      ],
      [
        8,
        () => {
          const q = random() * TURN,
            k = Math.sqrt(random()) * 0.56;
          return [Math.cos(q) * k, 0.2 + Math.sin(q) * k, 0, tone(1)];
        },
      ],
    ]);
  },
};
