// The top bar: light and dark mode, the phone menu, the progress line. Also the copy button.
import { find, findAll, isLight, root } from './dom.js';

const mode = find('#mode');
const menu = find('#menu');
const links = find('#links');

const nameMode = () => {
  find('meta[name="theme-color"]').content = isLight() ? '#f8f8ff' : '#070b22'; // the bar of a phone browser
  mode.title = isLight() ? 'Switch to dark mode' : 'Switch to light mode';
  mode.setAttribute('aria-label', mode.title);
};
nameMode();
mode.addEventListener('click', () => {
  root.dataset.mode = isLight() ? 'dark' : 'light';
  nameMode();
  try {
    localStorage.setItem('mode', root.dataset.mode);
  } catch {
    // Storage can be blocked. The choice then lasts until the page is closed.
  }
});

export const closeMenu = () => {
  links.classList.remove('open');
  menu.setAttribute('aria-expanded', false);
};
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', links.classList.toggle('open')));
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !links.classList.contains('open')) return;
  closeMenu();
  menu.focus();
});

document.addEventListener('pointerdown', (event) => {
  if (links.classList.contains('open') && !event.target.closest('#header')) closeMenu();
});

const progress = find('#progress');
const header = find('#header');
export const showProgress = () => {
  const scrollable = Math.max(1, root.scrollHeight - innerHeight);
  progress.style.transform = `scaleX(${Math.min(1, scrollY / scrollable)})`;
  header.classList.toggle('scrolled', scrollY > innerHeight * 0.12);
};
addEventListener('scroll', showProgress, { passive: true });
addEventListener('resize', showProgress);
new ResizeObserver(showProgress).observe(document.body); // rows that open make the page longer

findAll('[data-scroll-to]').forEach((button) =>
  button.addEventListener('click', () => document.getElementById(button.dataset.scrollTo).scrollIntoView()),
);

findAll('[data-copy]').forEach((button) =>
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Select it to copy';
    }
    button.nextElementSibling.textContent = button.textContent; // read aloud
    setTimeout(() => {
      button.textContent = 'Copy';
      button.nextElementSibling.textContent = '';
    }, 1800);
  }),
);
