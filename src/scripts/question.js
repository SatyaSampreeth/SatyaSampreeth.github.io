// "Would you let an AI agent deploy to production on its own?"
import { find, findAll, press } from './dom.js';

const buttons = findAll('[data-answer]');

/** What the dots need to know: yes, no, it depends, or nothing yet (-1). `mix` blends between them. */
export const question = { answer: -1, mix: [0, 0, 0] };

buttons.forEach((button) =>
  button.addEventListener('click', () => {
    question.answer = Number(button.dataset.answer);
    press(buttons, button);
    find('#reply').textContent = button.dataset.reply;
  }),
);
