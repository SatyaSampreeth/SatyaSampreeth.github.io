// Small helpers used by every other file.
export const find = (selector, from = document) => from.querySelector(selector);
export const findAll = (selector, from = document) => [...from.querySelectorAll(selector)];
export const root = document.documentElement;

export const isLight = () => root.dataset.mode === 'light';

/** Marks one button in a set as the pressed one. */
export const press = (buttons, chosen) =>
  buttons.forEach((button) => button.setAttribute('aria-pressed', button === chosen));
