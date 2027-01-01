// Home, Work and About are three views in one file, so the dots can flow from one to the next.
// The address says what to show:
//   #work                 a page
//   #work/security        the Work page with only the projects for one skill
//   #work/job-payments    a job on the Work page
//   #about/contact        the contact section of a page
import { closeMenu, showProgress } from './header.js';
import { filterProjects, isJob, isSkill, openJob, whenFiltered } from './projects.js';
import { find, findAll } from './dom.js';

const PAGES = ['home', 'work', 'about'];

/** What the dots need to know: which page is open, and which scenes it has. */
export const pages = { open: '', scenes: [] };

const views = findAll('.view');
const contactLink = find('#contact-link');
const siteTitle = document.title;
const siteName = siteTitle.split(',')[0];
const lastPosition = {}; // where the visitor was, per address, so Back returns there
let address = '';
let clicked = ''; // the address of the link just pressed. Any other change is Back or Forward
let started = false;

const scrollToY = (y, smooth) => {
  scrollTo({ top: y, behavior: smooth ? 'auto' : 'instant' }); // auto follows the style sheet, which glides
};

/** Moves the keyboard and screen reader to a heading, so they continue from there and hear where they are. */
const focusOn = (heading) => {
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
};

const openView = (page) => {
  pages.open = page;
  views.forEach((view) => (view.hidden = view.dataset.view !== page));
  findAll('#links [data-page]').forEach((link) =>
    link.dataset.page === page ? link.setAttribute('aria-current', 'page') : link.removeAttribute('aria-current'),
  );
  contactLink.href = `#${page}/contact`;
  const title = find('.view:not([hidden]) h1').textContent;
  document.title = page === 'home' ? siteTitle : `${title}, ${siteName}`;
  pages.scenes = findAll('.view:not([hidden]) [data-scene]').map((element) => ({
    element,
    shape: element.dataset.scene,
    spot: element.dataset.spot,
    warmth: Number(element.dataset.warmth),
  }));
};

const show = () => {
  const next = location.hash || '#home';
  const [name, place] = next.slice(1).split('/');
  const page = PAGES.includes(name) ? name : 'home';
  const samePage = page === pages.open;
  const goingBack = started && next !== clicked;

  if (address) lastPosition[address] = scrollY;
  address = next;
  if (!goingBack) clicked = '';
  closeMenu();
  if (!samePage) openView(page);
  if (page === 'work' && place !== 'contact') filterProjects(isSkill(place) ? place : '');

  let target = null;
  if (place === 'contact') target = find('.view:not([hidden]) [data-place="contact"]');
  else if (page === 'work' && isJob(place)) {
    if (!goingBack) openJob(place);
    target = document.getElementById(place);
  }

  const top = target ? target.getBoundingClientRect().top + scrollY : 0;
  scrollToY(goingBack ? (lastPosition[next] ?? 0) : top, samePage && !goingBack);
  showProgress();
  if (started) focusOn(find('h1, h2', target ?? find('.view:not([hidden])')));
  started = true;
};

/** The skill filter on Work changes the address without moving the page. */
const renameAddress = (next) => {
  address = next;
  history.replaceState(null, '', next);
};

export const startPages = () => {
  whenFiltered(renameAddress);
  history.scrollRestoration = 'manual';
  addEventListener('hashchange', show);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    if (link.hash === '#main') {
      event.preventDefault(); // "Skip to content" moves the keyboard, not the address
      focusOn(find('.view:not([hidden]) h1'));
      return;
    }
    clicked = link.hash;
    if (link.hash !== (location.hash || '#home')) return;
    event.preventDefault(); // same address again: the browser would do nothing, so go there ourselves
    show();
  });
  show();
};
