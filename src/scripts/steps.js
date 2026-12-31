// The three steps on Home. Point at a job and its step lights up.
import { find, findAll } from './dom.js';

const RESTING = [0.85, 0.9, 1.1]; // healthcare, payments, platform: brightest for the current job

/** What the dots need to know. */
export const steps = {
  stage: find('#summary .stage'),
  pins: findAll('.step-pin'),
  selected: -1,
  light: [...RESTING],
  target: (index) => {
    if (steps.selected < 0) return RESTING[index];
    return index === steps.selected ? 1.15 : 0.3;
  },
};

findAll('[data-step]').forEach((link) => {
  const on = () => (steps.selected = Number(link.dataset.step));
  const off = () => (steps.selected = -1);
  link.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && on());
  link.addEventListener('pointerleave', off);
  link.addEventListener('focus', on);
  link.addEventListener('blur', off);
});
