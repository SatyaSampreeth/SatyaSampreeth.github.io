// The pause button. Dots, the skills picture and the scanner all ask this file whether they may move.
import { find } from './dom.js';

const button = find('#motion');
const wantsLess = matchMedia('(prefers-reduced-motion: reduce)');
let saved = null;
try {
  saved = localStorage.getItem('motion');
} catch {
  // Storage can be blocked. The choice then lasts until the page is closed.
}

/** Starts paused for visitors who asked their device for less motion, unless they chose otherwise here. */
export const motion = { paused: saved ? saved === 'paused' : wantsLess.matches };

const show = () => {
  document.documentElement.dataset.motion = motion.paused ? 'paused' : 'playing';
  const name = motion.paused ? 'Play motion' : 'Pause motion';
  button.setAttribute('aria-label', name);
  button.title = name;
};
show();

button.addEventListener('click', () => {
  motion.paused = !motion.paused;
  show();
  try {
    localStorage.setItem('motion', motion.paused ? 'paused' : 'playing');
  } catch {
    // See above.
  }
});
