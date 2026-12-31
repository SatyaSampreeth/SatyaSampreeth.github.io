// Rows that open (used on Work and About), and the skill filter on the Work page.
import { find, findAll, press } from './dom.js';

const narrow = matchMedia('(max-width: 900px)');
const groups = findAll('.group').map((element) => ({
  element,
  stage: find('.stage', element), // the box the picture is drawn in
  rows: findAll('.row', element),
  current: find('.row.open', element),
}));

/** The picture for a group is the one of the row opened last. */
export const pictureOf = (element) => {
  const group = groups.find((g) => g.element === element);
  return { picture: group.current.dataset.picture, stage: group.stage };
};

/** On a wide screen the picture sits beside the rows. On a phone it sits inside the open row. */
const placeStage = ({ element, stage, current }) =>
  (narrow.matches ? find('.slot', current) : find('.rail', element)).append(stage);

const openRow = (group, row) => {
  group.rows.forEach((other) => {
    other.classList.toggle('open', other === row);
    find('button', other).setAttribute('aria-expanded', other === row);
  });
  if (row) group.current = row;
  placeStage(group);
};

groups.forEach((group) => {
  placeStage(group);
  group.rows.forEach((row) =>
    find('h3 button', row).addEventListener('click', () => openRow(group, row.classList.contains('open') ? null : row)),
  );
});
narrow.addEventListener('change', () => groups.forEach(placeStage));

// --- the skill filter ---
const filters = findAll('#filters button');
const status = find('#filter-status');
let afterFilter = () => {};
/** Lets pages.js keep the address in step with the chosen skill. */
export const whenFiltered = (callback) => (afterFilter = callback);
const jobs = groups.filter((group) => group.element.id.startsWith('job-'));

export const isSkill = (name) => Boolean(name) && filters.some((button) => button.dataset.filter === name);
export const isJob = (name) => jobs.some((job) => job.element.id === name);

export const filterProjects = (skill) => {
  const chosen = filters.find((button) => button.dataset.filter === skill);
  press(filters, chosen);
  // on a phone the filters are one long row, so bring the chosen one into view
  const row = chosen.parentElement;
  row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
  let count = 0;
  jobs.forEach((job) => {
    job.rows.forEach((row) => (row.hidden = Boolean(skill) && !row.dataset.skills.split(' ').includes(skill)));
    const visible = job.rows.filter((row) => !row.hidden);
    count += visible.length;
    job.element.hidden = visible.length === 0;
    if (visible.length) openRow(job, visible.find((row) => row.classList.contains('open')) ?? visible[0]);
  });
  status.textContent = skill ? `${count} projects shown for ${chosen.textContent}` : '';
};

filters.forEach((button) =>
  button.addEventListener('click', () => {
    const skill = button.dataset.filter;
    filterProjects(skill);
    afterFilter(skill ? `#work/${skill}` : '#work');
  }),
);
