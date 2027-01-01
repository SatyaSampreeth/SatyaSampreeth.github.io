// Rows that open (used on Work and About), and the skill filter on the Work page.
import { find, findAll, press } from './dom.js';

const rows = findAll('.row');
const buttonOf = (row) => find('h3 button', row);
const isOpen = (row) => row.classList.contains('open');
const setOpen = (row, open) => {
  row.classList.toggle('open', open);
  buttonOf(row).setAttribute('aria-expanded', open);
};

/** The picture of the open row on this page, and the box it is drawn in. Nothing open means no picture. */
export const openPicture = () => {
  const row = rows.find((one) => isOpen(one) && one.offsetParent);
  return row && { picture: row.dataset.picture, stage: find('.stage', row), key: buttonOf(row).textContent };
};

/** Opens one row and closes the others, without moving the row that was pressed. */
const toggleRow = (row, open = !isOpen(row)) => {
  const before = row.getBoundingClientRect().top;
  for (const other of rows) {
    if (other === row || !isOpen(other)) continue;
    other.classList.add('at-once');
    setOpen(other, false);
  }
  const moved = row.getBoundingClientRect().top - before;
  if (moved) scrollBy({ top: moved, behavior: 'instant' });
  rows.forEach((other) => other.classList.remove('at-once'));
  setOpen(row, open);
};
rows.forEach((row) => buttonOf(row).addEventListener('click', () => toggleRow(row)));

// --- the skill filter ---
const filters = findAll('#filters button');
const status = find('#filter-status');
let afterFilter = () => {};
/** Lets pages.js keep the address in step with the chosen skill. */
export const whenFiltered = (callback) => (afterFilter = callback);
const jobs = findAll('.group[id^="job-"]').map((element) => ({
  id: element.id,
  element,
  rows: findAll('.row', element),
}));

export const isSkill = (name) => Boolean(name) && filters.some((button) => button.dataset.filter === name);
export const isJob = (name) => jobs.some((job) => job.id === name);

/** A link to a job opens its first project, because the visitor chose that job. */
export const openJob = (name) => {
  const job = jobs.find(({ id }) => id === name);
  if (!job.rows.some(isOpen)) toggleRow(job.rows[0], true);
};

export const filterProjects = (skill) => {
  const chosen = filters.find((button) => button.dataset.filter === skill);
  press(filters, chosen);
  // on a phone the filters are one long row, so bring the chosen one into view
  const row = chosen.parentElement;
  row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
  let count = 0;
  jobs.forEach((job) => {
    job.rows.forEach((row) => {
      row.hidden = Boolean(skill) && !row.dataset.skills.split(' ').includes(skill);
      if (row.hidden) setOpen(row, false);
    });
    const visible = job.rows.filter((row) => !row.hidden);
    count += visible.length;
    job.element.hidden = visible.length === 0;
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
