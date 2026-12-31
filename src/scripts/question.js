// "Would you let an AI agent deploy to production on its own?"
import { find, findAll, press } from './dom.js';

const buttons = findAll('[data-answer]');

/** What the dots need to know: yes, no or it depends. `mix` blends from one answer to the next. */
export const question = { answer: 2, mix: [0, 0, 1] };

buttons.forEach((button) =>
  button.addEventListener('click', () => {
    question.answer = Number(button.dataset.answer);
    press(buttons, button);
    find('#reply').textContent = button.dataset.reply;
  }),
);
