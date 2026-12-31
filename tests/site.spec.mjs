// Uses the built site the way a visitor does, on a computer and on a phone. Run: npm run test:site
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = ['home', 'work', 'about'];
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const visibleContact = (page) => page.locator('.view:not([hidden]) .contact');

/** Opens a page and fails the test if anything breaks or anything is loaded from another site. */
const open = async (page, address = '/') => {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('request', (request) => {
    if (!/^(http:\/\/localhost:4173|data:|blob:)/.test(request.url())) problems.push(`outside call: ${request.url()}`);
  });
  await page.goto(address);
  await page.waitForFunction(() => document.querySelector('.view[hidden]'));
  // jump, don't glide, so positions can be checked
  await page.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto'));
  return problems;
};
const openMenuOnPhone = async (page) => {
  const menu = page.getByRole('button', { name: 'Menu' });
  if (await menu.isVisible()) await menu.click();
};
const goTo = async (page, name) => {
  await openMenuOnPhone(page);
  await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
};

test('says who I am and what I do on the first screen', async ({ page }) => {
  const problems = await open(page);
  await expect(page.locator('#hello h1')).toBeInViewport();
  await expect(page.locator('#hello .role')).toHaveText('DevSecOps Platform Engineer');
  await expect(page.locator('#hello .role')).toBeInViewport();
  await page.waitForTimeout(2500); // let the dots start
  expect(problems).toEqual([]);
});

test('the menu opens each page, and Back returns to the same place', async ({ page }) => {
  const problems = await open(page);
  await page.evaluate(() => scrollTo(0, 900));
  await goTo(page, 'Work');
  await expect(heading(page, 'My work')).toBeInViewport();
  await goTo(page, 'About');
  await expect(heading(page, 'About me')).toBeInViewport();
  await page.goBack();
  await expect(heading(page, 'My work')).toBeVisible();
  await page.goBack();
  await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(900);
  expect(problems).toEqual([]);
});

test('Contact goes to the end of the page I am on', async ({ page }) => {
  await open(page);
  for (const name of PAGES) {
    await page.goto(`/#${name}`);
    await goTo(page, 'Contact');
    await expect(visibleContact(page).getByRole('heading', { name: "Let's talk" })).toBeInViewport();
    await expect(page).toHaveURL(new RegExp(`#${name}/contact$`));
    await expect(visibleContact(page).getByRole('link', { name: 'Email me' })).toHaveAttribute('href', /^mailto:/);
  }
});

test('the two buttons on Home lead to Work and About', async ({ page }) => {
  await open(page);
  await page.getByRole('link', { name: 'See my work', exact: true }).click();
  await expect(heading(page, 'My work')).toBeInViewport();
  await page.goBack();
  await page.getByRole('link', { name: 'More about me' }).click();
  await expect(heading(page, 'About me')).toBeInViewport();
});

test('a skill on Home opens Work with only the projects that show it', async ({ page }) => {
  await open(page);
  await page.locator('#skills').scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, document.querySelector('#skills').offsetTop + 60));
  const skill = page.getByRole('button', { name: 'Monitoring and observability' }).first();
  await expect(skill).toHaveCSS('opacity', '1', { timeout: 20_000 });
  await skill.click();
  await expect(page.locator('#skill-name')).toHaveText('Monitoring and observability');
  await page.locator('#skill-link').click();
  await expect(page).toHaveURL(/#work\/monitoring$/);
  await expect(page.locator('.view:not([hidden]) .row:visible')).toHaveCount(2);
  await expect(page.locator('[data-filter="monitoring"]')).toHaveAttribute('aria-pressed', 'true');
});

test('every filter shows only matching projects, and All brings them back', async ({ page }) => {
  await open(page, '/#work');
  const rows = page.locator('[id^="job-"] .row:visible');
  const all = await rows.count();
  for (const filter of await page.locator('#filters button').all()) {
    const skill = await filter.getAttribute('data-filter');
    await filter.click();
    const shown = await rows.evaluateAll((list) => list.map((row) => row.dataset.skills.split(' ')));
    expect(shown.length).toBeGreaterThan(0);
    if (skill) expect(shown.every((skills) => skills.includes(skill))).toBe(true);
  }
  await page.locator('#filters button').first().click();
  await expect(rows).toHaveCount(all);
});

test('projects open and close', async ({ page }) => {
  await open(page, '/#work');
  const row = page.locator('#job-payments .row').nth(1);
  const button = row.getByRole('button');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(row.locator('dd').first()).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(row.locator('dd').first()).toBeHidden();
});

test('light mode is remembered', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
});

test('the question answers back, and the scanner shows everything', async ({ page }) => {
  await open(page, '/#work');
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await expect(page.locator('#reply')).toContainText('not on its own');
  await page.getByRole('button', { name: 'Scan everything' }).click();
  await expect(page.locator('#beam')).toHaveClass(/all/);
});

test('nothing sticks out sideways', async ({ page }) => {
  await open(page);
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const name of PAGES) {
      await page.goto(`/#${name}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${name} at ${width}`).toBe(width);
    }
  }
});

for (const mode of ['dark', 'light'])
  test(`accessibility, ${mode} mode`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('mode', value), mode);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    for (const name of PAGES) {
      await page.goto(`/#${name}`);
      await page.waitForTimeout(400);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => `${name}: ${id} at ${nodes[0].target}`)).toEqual([]);
    }
  });

test('works without WebGL', async ({ page }) => {
  await page.addInitScript(() => (HTMLCanvasElement.prototype.getContext = () => null));
  const problems = await open(page);
  await page.getByRole('button', { name: 'Reliability (SRE)' }).first().click();
  await expect(page.locator('#skill-name')).toHaveText('Reliability (SRE)');
  expect(problems).toEqual([]);
});

test('the words are all there without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://localhost:4173/');
  for (const name of ['My work', 'About me']) await expect(heading(page, name)).toBeVisible();
  await context.close();
});

test('an unknown address shows a helpful page', async ({ page }) => {
  const response = await page.goto('/nothing-here');
  expect(response.status()).toBe(404);
  await page.getByRole('link', { name: 'Go to the home page' }).click();
  await expect(page.locator('#hello h1')).toBeVisible();
});

test('the page stays light: under 400 KB for the first visit', async ({ page }) => {
  let bytes = 0;
  page.on('response', async (response) => (bytes += (await response.body().catch(() => '')).length));
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(bytes).toBeGreaterThan(50_000);
  expect(bytes).toBeLessThan(400_000);
});
