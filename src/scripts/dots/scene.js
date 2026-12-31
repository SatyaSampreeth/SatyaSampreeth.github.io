// Draws the dots on every frame. It looks at which section is on screen, picks the shape for it,
// and moves all dots from the old shape to the new one.
import { calm, find, isLight, root } from '../dom.js';
import { pages } from '../pages.js';
import { pictureOf } from '../projects.js';
import { question } from '../question.js';
import { nextSkillAfter, skills } from '../skills.js';
import { steps } from '../steps.js';
import { DOTS, INDIA, SMALL_SCREEN, TEXAS, random, shuffle } from './kit.js';
import { pictures } from './pictures.js';
import { COLOURS, KIND, SKILL_NAMES, SPOTS, STEP_NAMES, TILTS, kindOf } from './settings.js';
import { DOT_FRAGMENT, DOT_VERTEX, SKY_FRAGMENT, SKY_VERTEX } from './shaders.js';
import { portraitSize, portraitsReady, shapes } from './shapes.js';

const CAMERA = 4.2; // how far the camera is from the dots
const ZOOM = 2.7475; // how strongly it zooms in
const HALF_HEIGHT = CAMERA / ZOOM; // what fits on half the screen height
const drawings = { ...shapes, ...pictures };
const PRELOAD = ['steps', 'loop', 'racks', 'stream', 'faceLight', 'face', 'conveyor', 'branches', 'portal', 'monitor', 'swap', 'ticket', 'papers', 'card', 'hospital', 'lock', 'pipe', 'globe', 'stars', 'cap', 'badge']; // prettier-ignore

const canvas = find('#sky');
const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });

// The page starts with the class no-dots, so it also works without scripts or without WebGL.
// In that case the skills are shown as a plain list.
root.classList.toggle('no-dots', !gl);
let lost = false;
canvas.addEventListener('webglcontextlost', () => {
  lost = true;
  root.classList.add('no-dots');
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
  return (buffers[shape] = createBuffer(shape === 'stream' ? dots : shuffle(dots)));
};

/** Moves a value part of the way to its goal. In calm mode it jumps there. */
const ease = (from, goal, slowness, seconds) => (calm ? goal : from + (goal - from) * (1 - slowness ** seconds));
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

  const screen = { width: 1, height: 1, density: 1, wide: true };
  const resize = () => {
    screen.width = innerWidth;
    screen.height = canvas.clientHeight || innerHeight;
    screen.density = Math.min(devicePixelRatio || 1, SMALL_SCREEN ? 2 : 1.75);
    screen.wide = screen.width > 760;
    canvas.width = screen.width * screen.density;
    canvas.height = screen.height * screen.density;
    gl.viewport(0, 0, canvas.width, canvas.height);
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

  /** Which scene should be on screen now: the last section whose top has passed the middle. */
  const sceneNow = () => {
    let current = pages.scenes[0];
    for (const scene of pages.scenes) {
      if (scene.element.hidden) continue;
      if (current.element.hidden || scene.element.getBoundingClientRect().top < innerHeight * 0.56) current = scene;
    }
    const { element, shape, spot = 'stars', warmth } = current;
    if (shape !== 'picture') return { shape, spot, warmth, key: `${shape} ${spot} ${pages.open}` };
    if (element.dataset.picture) return { shape: element.dataset.picture, stage: steps.stage, warmth, key: element.id };
    const { picture, stage } = pictureOf(element);
    return { shape: picture, stage, warmth, key: `${picture} ${element.id}` };
  };

  /** Where a scene sits: its place [x, y, size] and how it is turned. */
  const poseOf = ({ shape, spot, stage }, time) => {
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
    const [spotX, y, spotSize] = wide ? settings.wide : settings.phone;
    let [x, size] = [spotX, spotSize];
    const halfWidth = HALF_HEIGHT * aspect;
    if (wide && shape === 'stream') size *= Math.max(1, halfWidth / 3);
    else if (wide && shape !== 'stars') {
      const room = shape === 'loop' ? (width < 1250 ? 2.6 : 2.05) : 2.35;
      x = Math.sign(x) * Math.min(Math.abs(x), Math.max(0.55, halfWidth * 0.5));
      size *= Math.min(1, halfWidth / room);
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
      if (pages.open === 'home' && scrollY === 0 && !calm) {
        from = { shape: 'stars', spot: 'stars', warmth: scene.warmth, key: 'start' };
        progress = 0;
      }
    }
    if (scene.key === to.key) to.warmth = scene.warmth;
    else if (progress >= 1) [from, to, progress] = [to, scene, 0];
    else if (scene.key === from.key)
      [from, to, progress] = [to, from, 1 - progress]; // turned back half way
    else progress += seconds * 2.6; // hurry up, a third shape is waiting
    progress = calm ? 1 : Math.min(1, progress + seconds / 1.25);
  };

  const drawSky = (a, b) => {
    const t = smooth(progress);
    const at = (i) => a.place[i] + (b.place[i] - a.place[i]) * t;
    warmth += (to.warmth - warmth) * 0.03;
    gl.disable(gl.BLEND);
    sky.use();
    sky.attribute('corner', corners, 2);
    sky.vector('halo', [at(0), clamp(at(1), -1.6, 1.6), to.shape === 'stars' ? 0.5 : 1]);
    sky.number('aspect', screen.width / screen.height);
    sky.number('warmth', warmth);
    sky.number('grain', calm ? 0 : time % 10);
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
    dots.number('moving', calm ? 0 : 1);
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
    gl.drawArrays(gl.POINTS, 0, DOTS);
  };

  const pinNames = (pose, ground) => {
    const settled = progress > 0.93;

    const onSkills = to.shape === 'loop' && settled;
    skills.box.classList.toggle('placed', onSkills);
    if (onSkills) {
      const spots = (screen.wide ? SKILL_NAMES.wide : SKILL_NAMES.phone)(ground);
      skills.buttons.forEach((button, i) => {
        const pixel = pixelOf(spots[i], pose);
        const half = button.offsetWidth / 2 + (screen.wide ? 16 : 4);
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

    const onGlobe = to.shape === 'globe' && settled;
    for (const [element, city] of cities) {
      const pixel = onGlobe && pixelOf(city.map((v) => v * 1.09), pose); // prettier-ignore
      const facingUs = pixel && pixel.z > 0.3 * pose.place[2];
      element.style.opacity = facingUs ? 1 : 0;
      if (pixel) pin(element, pixel);
    }
  };
  const cities = [
    [find('#pin-india'), INDIA],
    [find('#pin-texas'), TEXAS],
  ];

  const frame = (now) => {
    if (lost) return;
    const seconds = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (!calm) {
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
    if (to.shape === 'loop' && progress > 0.93 && !calm) {
      runner = ((runner + seconds * (0.055 + 0.05 * skills.light[5])) % 1) + 1;
      nextSkillAfter(seconds);
    }

    const ground = screen.wide ? -1 : -1.98;
    const a = poseOf(from, time);
    const b = poseOf(to, time);
    drawSky(a, b);
    drawDots(a, b, ground);
    pinNames(b, ground);
    requestAnimationFrame(frame);
  };

  resize();
  new ResizeObserver(resize).observe(canvas);
  addEventListener('resize', resize);
  portraitSize.screenPixels = 2.6 * poseOf({ shape: 'face', spot: 'faceRight' }, 0).place[2] * 0.3271 * screen.height * screen.density; // prettier-ignore
  PRELOAD.forEach((shape, i) => setTimeout(() => bufferOf(shape), 500 + i * 160));
  requestAnimationFrame(frame);
};
