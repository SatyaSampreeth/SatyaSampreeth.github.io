// Draws the dots on every frame. It looks at which section is on screen, picks the shape for it,
// and moves all dots from the old shape to the new one.
import { find, findAll, isLight, root } from '../dom.js';
import { motion } from '../motion.js';
import { pages } from '../pages.js';
import { openPicture } from '../projects.js';
import { question } from '../question.js';
import { nextSkillAfter, skills } from '../skills.js';
import { steps } from '../steps.js';
import { DOTS, INDIA, SMALL_SCREEN, TEXAS, random, shuffle } from './kit.js';
import { pictures } from './pictures.js';
import { COLOURS, GATE_NAMES, KIND, SKILL_NAMES, SPOTS, STEP_NAMES, TILTS, kindOf } from './settings.js';
import { DOT_FRAGMENT, DOT_VERTEX, SKY_FRAGMENT, SKY_VERTEX } from './shaders.js';
import { portraitSize, portraitsReady, shapes } from './shapes.js';

const CAMERA = 4.2; // how far the camera is from the dots
const ZOOM = 2.7475; // how strongly it zooms in
const HALF_HEIGHT = CAMERA / ZOOM; // what fits on half the screen height
const drawings = { ...shapes, ...pictures };
const PRELOAD = ['steps', 'loop', 'racks', 'gate', 'faceLight', 'face', 'conveyor', 'branches', 'portal', 'monitor', 'swap', 'ticket', 'papers', 'card', 'hospital', 'lock', 'pipe', 'globe', 'stars', 'cap', 'badge']; // prettier-ignore

const canvas = find('#sky');
const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });

// The page starts with the classes no-dots and plain-skills, so it also works without scripts or WebGL.
root.classList.toggle('no-dots', !gl);
root.classList.toggle('plain-skills', !gl);
let lost = false;
canvas.addEventListener('webglcontextlost', () => {
  lost = true;
  root.classList.add('no-dots', 'plain-skills');
});
export const startDots = () => gl && portraitsReady().then(run);

// --- WebGL helpers ---
const compile = (type, source) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source.trim());
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
};
const createProgram = (vertex, fragment) => {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  const places = {};
  const place = (name) => (places[name] ??= gl.getUniformLocation(program, name));
  return {
    use: () => gl.useProgram(program),
    number: (name, value) => gl.uniform1f(place(name), value),
    vector: (name, values) => gl.uniform3fv(place(name), values),
    matrix: (name, values) => gl.uniformMatrix3fv(place(name), false, values),
    attribute(name, buffer, size) {
      const at = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    },
  };
};
const createBuffer = (numbers) => {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, numbers, gl.STATIC_DRAW);
  return buffer;
};

// --- shapes, each drawn once and then kept ---
const buffers = {};
const bufferOf = (shape) => {
  if (buffers[shape]) return buffers[shape];
  const dots = new Float32Array(DOTS * 4);
  let count = 0;
  drawings[shape]((x, y, z, part) => {
    if (count < DOTS) dots.set([x, y, z, part], 4 * count++);
  });
  return (buffers[shape] = createBuffer(shuffle(dots)));
};

/** Moves a value part of the way to its goal. When motion is paused it jumps there. */
const ease = (from, goal, slowness, seconds) =>
  motion.paused ? goal : from + (goal - from) * (1 - slowness ** seconds);
const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

const rotation = (x, y) => {
  const [cx, sx, cy, sy] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y)];
  return [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
};

const run = () => {
  const dots = createProgram(DOT_VERTEX, DOT_FRAGMENT);
  const sky = createProgram(SKY_VERTEX, SKY_FRAGMENT);
  const corners = createBuffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const chances = createBuffer(Float32Array.from({ length: DOTS * 4 }, random));

  const screen = { width: 1, height: 1, density: 1, wide: true, low: false };
  // Slow devices get fewer pixels first, then fewer dots. See slowDown().
  const quality = { density: SMALL_SCREEN ? 2 : 1.75, dots: DOTS };

  /** The skills picture gets the room that the words above it leave. Too little room means a plain list. */
  const loop = { x: 0, y: 0, size: 1 };
  const heading = find('#skills .heading');
  const highContrast = matchMedia('(forced-colors: active)'); // Windows hides the picture then
  let tallest = 0; // the words change with each skill, so leave room for the longest seen so far
  const fitLoop = () => {
    root.classList.remove('plain-skills');
    tallest = Math.max(tallest, heading.offsetHeight);
    const wordsEnd = parseFloat(getComputedStyle(heading).top) + tallest;
    const room = ((screen.height - wordsEnd) / screen.height) * 2 * HALF_HEIGHT;
    // how tall the picture is with its names, its largest size, and where its lowest point sits
    const [tall, largest, smallest, low, bottom] = screen.wide
      ? [2.52, 0.8, 0.44, 1.13, -1.364]
      : [4.2, 0.4, 0.282, 2.18, -1.45];
    loop.size = Math.min(largest, room / tall, screen.wide ? (HALF_HEIGHT * screen.width) / screen.height / 3.1 : 1);
    loop.y = bottom + low * loop.size;
    root.classList.toggle('plain-skills', skills.asList || highContrast.matches || room / tall < smallest);
  };
  const resize = () => {
    screen.width = innerWidth;
    screen.height = canvas.clientHeight || innerHeight;
    screen.density = Math.min(devicePixelRatio || 1, quality.density);
    screen.wide = screen.width > 760;
    screen.low = screen.height <= 560;
    canvas.width = screen.width * screen.density;
    canvas.height = screen.height * screen.density;
    gl.viewport(0, 0, canvas.width, canvas.height);
    tallest = 0;
    if (pages.open === 'home') fitLoop();
  };

  // the shapes lean a little towards the mouse
  const mouse = { x: 0, y: 0, goalX: 0, goalY: 0 };
  addEventListener(
    'pointermove',
    (event) => {
      mouse.goalX = (event.clientX / innerWidth) * 2 - 1;
      mouse.goalY = (event.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );

  /** How far up the screen a section must be before its picture starts. The skills wait for their words to settle. */
  const startsAt = ({ shape, spot }) => innerHeight * (shape === 'loop' ? 0.2 : spot === 'faceLeft' ? 0.72 : 0.56);

  /** A picture in a box on the page shows while enough of its box is on screen. */
  const onScreen = (stage) => {
    const { top, bottom, height } = stage.getBoundingClientRect();
    return height > 0 && Math.min(bottom, innerHeight) - Math.max(top, 0) > Math.min(height, innerHeight) * 0.3;
  };

  /** Which scene should be on screen now: the last section that has come up far enough. */
  const sceneNow = () => {
    let current = pages.scenes[0];
    for (const scene of pages.scenes) {
      if (scene.element.hidden) continue;
      if (current.element.hidden || scene.element.getBoundingClientRect().top < startsAt(scene)) current = scene;
    }
    const { element, shape, spot = 'stars', warmth } = current;
    // when the picture would sit behind the words, show only stars
    const crowded =
      (shape === 'loop' && root.classList.contains('plain-skills')) ||
      (screen.low && !screen.wide && shape !== 'picture');
    const stars = { shape: 'stars', spot: 'stars', warmth, key: `stars ${pages.open}` };
    if (crowded) return stars;
    if (shape !== 'picture') return { shape, spot, warmth, key: `${shape} ${spot} ${pages.open}`, section: element };
    if (element.dataset.picture) {
      const stage = find('.stage', element);
      return onScreen(stage) ? { shape: element.dataset.picture, stage, warmth, key: element.id } : stars;
    }
    const open = openPicture();
    return open && onScreen(open.stage) ? { shape: open.picture, stage: open.stage, warmth, key: open.key } : stars;
  };

  /** Where a scene sits: its place [x, y, size] and how it is turned. */
  const poseOf = ({ shape, spot, stage, section }, time) => {
    const { width, height, wide } = screen;
    const aspect = width / height;
    if (stage) {
      const area = stage.getBoundingClientRect();
      const [tilt, turn, size] = TILTS[shape];
      const fit = Math.min(
        (area.height / height) * 2 * (HALF_HEIGHT / 1.72),
        (area.width / height) * 2 * (HALF_HEIGHT / 2.62),
      );
      return {
        place: [
          (((area.left + area.width / 2) / width) * 2 - 1) * aspect * HALF_HEIGHT,
          (1 - ((area.top + area.height / 2) / height) * 2) * HALF_HEIGHT,
          fit * size,
        ],
        turn:
          kindOf(shape) === KIND.animated
            ? rotation(mouse.y * 0.08, mouse.x * 0.12)
            : rotation(tilt + mouse.y * 0.09, turn + Math.sin(time * 0.4) * 0.13 + mouse.x * 0.16),
      };
    }
    const settings = SPOTS[spot];
    let [x, y, size] = wide ? settings.wide : settings.phone;
    if (shape === 'loop') ({ x, y, size } = loop);
    const halfWidth = HALF_HEIGHT * aspect;
    // the contact portrait belongs to its section and scrolls with it
    if (spot === 'faceLeft') y -= ((section.getBoundingClientRect().bottom - height) / height) * 2 * HALF_HEIGHT;
    if (wide && shape !== 'stars' && shape !== 'loop') {
      x = Math.sign(x) * Math.min(Math.abs(x), Math.max(0.55, halfWidth * 0.5));
      size *= Math.min(1, halfWidth / 2.35);
      if (shape === 'globe') size = Math.min(size, (halfWidth - x - 0.05) / 1.26); // the line to Texas fits too
    }
    const lean = shape === 'stars' ? 0.03 : 0.09;
    const leanSideways = shape === 'stars' ? 0.03 : shape === 'loop' ? 0.1 : 0.15;
    const turn = shape === 'globe' ? -1.38 - time * 0.16 : settings.turn + Math.sin(time * 0.25) * settings.sway;
    return { place: [x, y, size], turn: rotation(settings.tilt + mouse.y * lean, turn + mouse.x * leanSideways) };
  };

  /** Finds the pixel for a point in a shape, so names on the page can sit next to it. */
  const pixelOf = (point, { place, turn }) => {
    const [x, y, z] = [0, 1, 2].map(
      (row) => (turn[row] * point[0] + turn[3 + row] * point[1] + turn[6 + row] * point[2]) * place[2],
    );
    const near = ZOOM / (CAMERA - z);
    const across = ((x + place[0]) * near) / (screen.width / screen.height);
    return { x: (across * 0.5 + 0.5) * screen.width, y: (0.5 - (y + place[1]) * near * 0.5) * screen.height, z };
  };
  const pin = (element, { x, y }) => {
    element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
  };

  // --- state ---
  let from = null; // the scene we are leaving
  let to = null; // the scene we are going to
  let progress = 1; // 0 is all in the old shape, 1 is all in the new one
  let last = 0;
  let time = 0;
  let warmth = 0.5;
  let light = isLight() ? 1 : 0;
  let runner = 0.135; // where the moving light is on the skills loop

  const chooseScene = (seconds) => {
    const scene = sceneNow();
    if (!to) {
      from = to = scene;
      // on a first visit the portrait gathers out of the stars
      if (pages.open === 'home' && scrollY === 0 && !motion.paused) {
        from = { shape: 'stars', spot: 'stars', warmth: scene.warmth, key: 'start' };
        progress = 0;
      }
    }
    if (scene.key === to.key) to.warmth = scene.warmth;
    else if (progress >= 1) [from, to, progress] = [to, scene, 0];
    else if (scene.key === from.key)
      [from, to, progress] = [to, from, 1 - progress]; // turned back half way
    else progress += seconds * 2.6; // hurry up, a third shape is waiting
    progress = motion.paused ? 1 : Math.min(1, progress + seconds / 1.25);
  };

  const drawSky = (a, b) => {
    const t = smooth(progress);
    const at = (i) => a.place[i] + (b.place[i] - a.place[i]) * t;
    warmth = motion.paused ? to.warmth : warmth + (to.warmth - warmth) * 0.03;
    gl.disable(gl.BLEND);
    sky.use();
    sky.attribute('corner', corners, 2);
    sky.vector('halo', [at(0), clamp(at(1), -1.6, 1.6), to.shape === 'stars' ? 0.5 : 1]);
    sky.number('aspect', screen.width / screen.height);
    sky.number('warmth', warmth);
    sky.number('grain', motion.paused ? 0 : time % 10);
    sky.number('light', light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const drawDots = (a, b, ground) => {
    const { height, density, wide } = screen;
    const inMode = (shape) => (shape === 'face' && light > 0.5 ? 'faceLight' : shape);
    const faceSize = (from.shape === 'face' ? a : b).place[2];
    const faceRows = portraitSize.rows[light > 0.5 ? 'faceLight' : 'face'];
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    dots.use();
    dots.attribute('from', bufferOf(inMode(from.shape)), 4);
    dots.attribute('to', bufferOf(inMode(to.shape)), 4);
    dots.attribute('chance', chances, 4);
    dots.number('fromKind', kindOf(from.shape));
    dots.number('toKind', kindOf(to.shape));
    dots.number('sameKind', from.shape === to.shape ? 1 : 0);
    dots.number('progress', progress);
    dots.number('time', time + 4);
    dots.number('aspect', screen.width / height);
    dots.number('moving', motion.paused ? 0 : 1);
    dots.number('phone', wide ? 0 : 1);
    dots.number('ground', ground);
    dots.number('runner', runner);
    dots.number('light', light);
    dots.number('lightMode', light);
    dots.number('dotSize', ((density * height) / 900) * (wide ? 1 : 1.05) * (1 + light * 0.12));
    dots.number('faceDotSize', ((1.2 * 2.6 * faceSize * 0.3271 * 900) / faceRows) * (wide ? 1 : 0.96));
    for (const [name, { dark, light: day }] of Object.entries(COLOURS))
      dots.vector(name, dark.map((value, i) => value + (day[i] - value) * light)); // prettier-ignore
    dots.vector('fromPlace', a.place);
    dots.vector('toPlace', b.place);
    dots.matrix('fromTurn', a.turn);
    dots.matrix('toTurn', b.turn);
    dots.vector('answer', question.mix);
    dots.vector('skillsA', skills.light.slice(0, 3));
    dots.vector('skillsB', skills.light.slice(3));
    dots.vector('steps', steps.light);
    // a portrait always gets all its dots, because gaps in a face look wrong
    const portrait = from.shape === 'face' || to.shape === 'face';
    gl.drawArrays(gl.POINTS, 0, portrait ? DOTS : quality.dots);
  };

  /** The names may show only while the words above them stand still and the next section is still below. */
  const skillsAlone = () => {
    const { top } = heading.getBoundingClientRect();
    const { bottom } = heading.closest('section').getBoundingClientRect();
    return top <= parseFloat(getComputedStyle(heading).top) + 2 && bottom > innerHeight - 40;
  };

  const pinNames = (pose, ground) => {
    const settled = progress > 0.93;

    const onSkills = to.shape === 'loop' && settled && skillsAlone();
    skills.box.classList.toggle('placed', onSkills);
    if (onSkills) {
      const spots = (screen.wide ? SKILL_NAMES.wide : SKILL_NAMES.phone)(ground);
      skills.buttons.forEach((button, i) => {
        const pixel = pixelOf(spots[i], pose);
        const half = button.offsetWidth / 2 + (screen.wide ? 16 : 4);
        // names at the left and right stay clear of the loop itself
        if (screen.wide && spots[i][0] < -2) pixel.x = Math.min(pixel.x, pixelOf([-1.76, 0.1, 0], pose).x - half + 8);
        if (screen.wide && spots[i][0] > 2) pixel.x = Math.max(pixel.x, pixelOf([1.76, 0.1, 0], pose).x + half - 8);
        pixel.x = clamp(pixel.x, half, screen.width - half);
        pixel.y = Math.min(pixel.y, screen.height - button.offsetHeight / 2 - 4);
        pin(button, pixel);
      });
    }

    const onSteps = to.shape === 'steps' && settled;
    steps.pins.forEach((element, i) => {
      element.style.opacity = !onSteps ? 0 : steps.selected < 0 || steps.selected === i ? 1 : 0.45;
      if (onSteps) pin(element, pixelOf(STEP_NAMES[i], pose));
    });

    const onGate = to.shape === 'gate' && settled;
    const places = onGate ? GATE_NAMES.map((name) => pixelOf(name, pose)) : [];
    const lowest = Math.max(...places.map(({ y }) => y)); // all three names on one line
    gatePins.forEach((element, i) => {
      element.style.opacity = onGate ? 1 : 0;
      if (onGate) pin(element, { x: places[i].x, y: lowest });
    });

    const onGlobe = to.shape === 'globe' && settled;
    for (const [element, city] of cities) {
      const pixel = onGlobe && pixelOf(city.map((v) => v * 1.09), pose); // prettier-ignore
      const facingUs = pixel && pixel.z > 0.3 * pose.place[2];
      element.style.opacity = facingUs ? 1 : 0;
      if (pixel) pin(element, pixel);
    }
  };
  const gatePins = findAll('.gate-pin');
  const cities = [
    [find('#pin-india'), INDIA],
    [find('#pin-texas'), TEXAS],
  ];

  /** If the last 50 frames were slower than 24 a second, draw less. */
  const pace = { frames: 0, since: 0 };
  const slowDown = (now) => {
    if (!pace.since || now - last > 500) Object.assign(pace, { frames: 0, since: now }); // just started, or was hidden
    if (++pace.frames <= 50) return;
    const slow = (now - pace.since) / 50 > 42;
    Object.assign(pace, { frames: 0, since: now });
    if (!slow) return;
    if (quality.density > 1) {
      quality.density = 1;
      resize();
    } else quality.dots = Math.max(DOTS * 0.4, quality.dots * 0.7) | 0;
  };

  // While motion is paused, draw only for a moment after the visitor does something. That saves battery.
  let awakeUntil = Infinity;
  const wake = () => (awakeUntil = performance.now() + 600);
  for (const event of ['scroll', 'resize', 'click', 'keydown', 'pointerover', 'focusin', 'hashchange'])
    addEventListener(event, wake, { passive: true, capture: true });

  const frame = (now) => {
    if (lost) return;
    requestAnimationFrame(frame);
    if (motion.paused && now > awakeUntil) return;
    if (!motion.paused) slowDown(now);
    const seconds = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (!motion.paused) {
      time += seconds;
      mouse.x += (mouse.goalX - mouse.x) * 0.05;
      mouse.y += (mouse.goalY - mouse.y) * 0.05;
    }
    chooseScene(seconds);

    const goal = isLight() ? 1 : 0;
    light = Math.abs(light - goal) < 0.004 ? goal : ease(light, goal, 0.004, seconds);
    question.mix = question.mix.map((v, i) => ease(v, i === question.answer ? 1 : 0, 0.04, seconds));
    skills.light = skills.light.map((v, i) => ease(v, i === skills.selected ? 1 : 0, 0.012, seconds));
    steps.light = steps.light.map((v, i) => ease(v, steps.target(i), 0.01, seconds));
    if (to.shape === 'loop' && progress > 0.93 && !motion.paused) {
      runner = ((runner + seconds * (0.055 + 0.05 * skills.light[5])) % 1) + 1;
      nextSkillAfter(seconds);
    }

    const ground = screen.wide ? -1 : -1.98;
    const a = poseOf(from, time);
    const b = poseOf(to, time);
    drawSky(a, b);
    drawDots(a, b, ground);
    pinNames(b, ground);
  };

  resize();
  new ResizeObserver(resize).observe(canvas);
  new ResizeObserver(() => {
    const plain = root.classList.contains('plain-skills');
    if (pages.open === 'home' && !plain && heading.offsetHeight > tallest) fitLoop();
  }).observe(heading);
  addEventListener('resize', resize);
  addEventListener('hashchange', resize); // the skills picture can only be measured while Home is open
  document.fonts.ready.then(resize);
  setTimeout(wake, 5000); // everything is loaded by then
  portraitSize.screenPixels = 2.6 * poseOf({ shape: 'face', spot: 'faceRight' }, 0).place[2] * 0.3271 * screen.height * screen.density; // prettier-ignore
  PRELOAD.forEach((shape, i) => setTimeout(() => bufferOf(shape), 500 + i * 160));
  requestAnimationFrame(frame);
};
