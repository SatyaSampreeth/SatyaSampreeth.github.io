// "Looks fine to me": a round light that shows the problems hidden in a made-up file.
import { find } from './dom.js';
import { motion } from './motion.js';

const beam = find('#beam');
const scanAll = find('#scan-all');
const light = { x: 0, y: 0 };
let lastMoved = -Infinity;
let onScreen = false;

const moveLight = (x, y) => {
  Object.assign(light, { x, y });
  beam.style.setProperty('--x', `${x}px`);
  beam.style.setProperty('--y', `${y}px`);
};

find('#scanner').addEventListener('pointermove', (event) => {
  const { left, top } = beam.getBoundingClientRect();
  lastMoved = performance.now();
  moveLight(event.clientX - left, event.clientY - top);
});

scanAll.addEventListener('click', () => {
  const on = beam.classList.toggle('all');
  scanAll.setAttribute('aria-pressed', on);
  scanAll.textContent = on ? 'Hide the problems' : 'Scan everything';
});

/** When nobody moves the light, it wanders slowly, so visitors see what it does. */
const wander = (now) => {
  if (!onScreen) return;
  if (!motion.paused && now - lastMoved > 1600) {
    const t = (now / 1000) * 0.55;
    const x = beam.clientWidth * (0.27 + 0.22 * Math.sin(t));
    const y = beam.clientHeight * (0.52 + 0.34 * Math.sin(t * 1.7));
    moveLight(light.x + (x - light.x) * 0.06, light.y + (y - light.y) * 0.06);
  }
  requestAnimationFrame(wander);
};
new IntersectionObserver(([entry]) => {
  const starting = entry.isIntersecting && !onScreen;
  onScreen = entry.isIntersecting;
  if (starting) requestAnimationFrame(wander);
}).observe(beam);
