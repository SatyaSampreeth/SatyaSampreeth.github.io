// The skills picture on Home. Press a part and it lights up. Until then it goes round by itself.
import { find, findAll, press, root } from './dom.js';

const SECONDS_PER_SKILL = 9;
const box = find('#skill-buttons');
const buttons = findAll('button', box);
const words = find('#skill');

/** What the dots need to know. `light` holds how lit each of the six parts is, from 0 to 1. */
export const skills = { box, buttons, asList: false, selected: 0, light: buttons.map((_, i) => (i === 0 ? 1 : 0)) };

let stay = false;
let waited = 0;

const select = (index) => {
  const { skill, line, tools } = buttons[index].dataset;
  skills.selected = index;
  press(buttons, buttons[index]);
  find('#skill-name').textContent = buttons[index].textContent;
  find('#skill-line').textContent = line;
  find('#skill-tools').textContent = tools;
  find('#skill-link').href = `#work/${skill}`;
  find('#skill-link').setAttribute('aria-label', `See this in my work: ${buttons[index].textContent}`);
};
select(0);

buttons.forEach((button, index) =>
  button.addEventListener('click', () => {
    stay = true;
    words.setAttribute('aria-live', 'polite');
    select(index);
  }),
);

/** Called while the picture is on screen. Moves to the next skill until the visitor picks one. */
export const nextSkillAfter = (seconds) => {
  if (stay || words.matches(':hover, :focus-within') || box.matches(':hover, :focus-within')) return;
  waited += seconds;
  if (waited < SECONDS_PER_SKILL) return;
  waited = 0;
  select((skills.selected + 1) % buttons.length);
};

// The names float over the picture and only show once it has settled. Someone who tabs to them
// before that gets the plain list at once, so the keyboard never lands on something invisible.
// Only for the keyboard: moving the page during a mouse press would make the click miss.
box.addEventListener('focusin', (event) => {
  if (!event.target.matches(':focus-visible')) return;
  if (!box.classList.contains('placed') && !root.classList.contains('plain-skills')) {
    skills.asList = true;
    root.classList.add('plain-skills');
  }
  event.target.scrollIntoView({ block: 'center', behavior: 'instant' });
});
