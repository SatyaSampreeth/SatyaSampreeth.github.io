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

test('says who I am and what I do on the first screen', { tag: '@everywhere' }, async ({ page }) => {
  const problems = await open(page);
  await expect(page.locator('#hello h1')).toBeInViewport();
  await expect(page.locator('#hello .role')).toHaveText('DevSecOps Platform Engineer');
  await expect(page.locator('#hello .role')).toBeInViewport();
  await page.waitForTimeout(2500); // let the dots start
  expect(problems).toEqual([]);
});

test('the menu opens each page, and Back returns to the same place', { tag: '@everywhere' }, async ({ page }) => {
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

test('Contact goes to the end of the page I am on', { tag: '@everywhere' }, async ({ page }) => {
  await open(page);
  for (const name of PAGES) {
    await page.goto(`/#${name}`);
    await goTo(page, 'Contact');
    await expect(visibleContact(page).getByRole('heading', { name: "Let's talk" })).toBeInViewport();
    await expect(page).toHaveURL(new RegExp(`#${name}/contact$`));
    await expect(visibleContact(page).getByRole('link', { name: 'Email me' })).toHaveAttribute('href', /^mailto:/);
  }
});

test('Contact still works when another address change arrives in between', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    addEventListener('click', () => dispatchEvent(new HashChangeEvent('hashchange')), { once: true });
    document.querySelector('#contact-link').click();
  });
  await page.waitForTimeout(500);
  await expect(visibleContact(page).getByRole('heading', { name: "Let's talk" })).toBeInViewport();
});

test('the two buttons on Home lead to Work and About', async ({ page }) => {
  await open(page);
  await page.getByRole('link', { name: 'See my work', exact: true }).click();
  await expect(heading(page, 'My work')).toBeInViewport();
  await page.goBack();
  await page.getByRole('link', { name: 'More about me' }).click();
  await expect(heading(page, 'About me')).toBeInViewport();
});

test('a skill on Home opens Work with only the projects that show it', { tag: '@everywhere' }, async ({ page }) => {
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
  await expect(page.locator('[data-filter="monitoring"]')).toBeInViewport({ ratio: 0.9 });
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

test('projects open and close', { tag: '@everywhere' }, async ({ page }) => {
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

test('light mode is remembered', { tag: '@everywhere' }, async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
});

test('the question waits for an answer, then replies', async ({ page }) => {
  await open(page, '/#work');
  await expect(page.locator('[data-answer][aria-pressed="true"]')).toHaveCount(0);
  await expect(page.locator('#reply')).toContainText('Pick an answer');
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await expect(page.locator('#reply')).toContainText('suggest the fix');
});

test('one project is open at a time, and none at the start', { tag: '@everywhere' }, async ({ page }) => {
  await open(page, '/#work');
  const opened = page.locator('.row.open');
  await expect(opened).toHaveCount(0);
  await page.locator('#job-platform .row button').first().click();
  const next = page.locator('#job-payments .row button').first();
  await next.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const before = (await next.boundingBox()).y;
  await next.click();
  await expect(opened).toHaveCount(1);
  expect(Math.abs((await next.boundingBox()).y - before)).toBeLessThan(3); // the pressed row stays in place
  await next.click();
  await expect(opened).toHaveCount(0);
});

test('a job on Home opens its first project', async ({ page }) => {
  await open(page);
  await page.locator('#summary .jobs a').nth(1).click();
  await expect(page.locator('#job-payments .row.open')).toHaveCount(1);
  await expect(heading(page, 'DevOps Engineer').last()).toBeInViewport();
});

test('links to other sites open in a new tab', async ({ page }) => {
  await open(page);
  const links = page.locator('a[href^="http"]');
  expect(await links.count()).toBeGreaterThan(6);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener');
    await expect(link).toContainText('opens in a new tab');
  }
});

test('the keyboard never lands on an invisible skill', async ({ page }) => {
  await open(page);
  await page.getByRole('link', { name: 'More about me' }).focus();
  await page.keyboard.press('Tab');
  const skill = page.locator('#skill-buttons button').first();
  await expect(skill).toBeFocused();
  await expect(skill).toBeInViewport();
  await expect(skill).toHaveCSS('opacity', '1', { timeout: 1500 });
});

test('the phone menu closes when I press outside it', { tag: '@everywhere' }, async ({ page }) => {
  await open(page);
  const menu = page.getByRole('button', { name: 'Menu' });
  test.skip(!(await menu.isVisible()), 'only phones have this menu');
  await menu.click();
  await page.mouse.click(150, 600);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('the pause button stops everything, and is remembered', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await page.evaluate(() => scrollTo(0, document.querySelector('#skills').offsetTop + 60));
  await page.waitForTimeout(1500);
  const before = await page.screenshot();
  await page.waitForTimeout(10_000); // longer than one skill would stay on screen
  expect(before.equals(await page.screenshot())).toBe(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play motion' })).toBeVisible();
});

test('the skill names never sit on other words while the page scrolls', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(1500);
  const placed = async (where) => {
    await page.evaluate((spot) => {
      document.documentElement.style.scrollBehavior = 'auto';
      const skills = document.querySelector('#skills').offsetTop;
      const contact = document.querySelector('[data-view="home"] .contact').offsetTop;
      scrollTo(
        0,
        { before: skills - innerHeight * 0.25, during: skills + 60, after: contact - innerHeight * 0.8 }[spot],
      );
    }, where);
    const box = page.locator('#skill-buttons');
    if (where === 'during') await expect(box).toHaveClass(/placed/, { timeout: 20_000 });
    else await expect(box).not.toHaveClass(/placed/);
  };
  await placed('before');
  await placed('during');
  await placed('after');
});

test('high contrast mode shows the skills as a list', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await open(page);
  await expect(page.locator('html')).toHaveClass(/plain-skills/);
});

test('starts paused for visitors who asked for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.getByRole('button', { name: 'Play motion' })).toBeVisible();
});

test('a new page has its own title, and screen readers continue from its heading', async ({ page }) => {
  await open(page);
  await goTo(page, 'Work');
  await expect(page).toHaveTitle('My work, Satya Boppudi');
  await expect(heading(page, 'My work')).toBeFocused();
  await goTo(page, 'Contact');
  await expect(visibleContact(page).getByRole('heading', { name: "Let's talk" })).toBeFocused();
});

test('the keyboard reaches everything, and the focused item is always in view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  for (const name of PAGES) {
    await page.goto(`/#${name}`);
    await page.locator('.skip').focus();
    let stops = 0;
    for (; stops < 80; stops++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(name === 'home' ? 350 : 60);
      const now = await page.evaluate(() => {
        const element = document.activeElement;
        const { top, bottom, left, right, width, height } = element.getBoundingClientRect();
        return {
          done: element === document.body || element.matches('.skip'),
          name: element.getAttribute('aria-label') ?? element.textContent.trim(),
          inView: bottom > 0 && top < innerHeight && right > 0 && left < innerWidth,
          outlined: getComputedStyle(element).outlineStyle !== 'none',
          bigEnough: width >= 24 && height >= 24,
        };
      });
      if (now.done) break;
      expect(now, `${name}: ${now.name}`).toMatchObject({ inView: true, outlined: true, bigEnough: true });
    }
    expect(stops).toBeGreaterThan(12);
    expect(stops).toBeLessThan(80);
  }
});

test('the skills stay readable on small and low windows', async ({ page }) => {
  test.setTimeout(480_000);
  await open(page);
  for (const [width, height] of [
    [320, 256], // 1280 by 1024 at 400% zoom
    [844, 390], // a phone on its side
    [1366, 650], // a small laptop
    [375, 667], // a small phone
    [820, 1180], // a tablet
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const section = document.querySelector('#skills');
      scrollTo({ top: section.offsetTop + Math.min(60, section.offsetHeight), behavior: 'instant' });
    });
    await expect(page.locator('#skill-buttons button').first()).toHaveCSS('opacity', '1', { timeout: 20_000 });
    for (const skill of await page.locator('#skill-buttons button').all()) {
      await skill.click();
      await page.waitForTimeout(500);
      const findOverlaps = () => {
        const boxes = [...document.querySelectorAll('#skill-buttons button, #skill > *, #skills h2')]
          .filter((element) => element.checkVisibility())
          .map((element) => {
            const range = document.createRange();
            range.selectNodeContents(element); // the words, not the space around them
            return [element.textContent, range.getBoundingClientRect()];
          });
        return boxes.flatMap(([a, p], i) =>
          boxes
            .slice(i + 1)
            .filter(
              ([, q]) => p.left < q.right - 2 && q.left < p.right - 2 && p.top < q.bottom - 2 && q.top < p.bottom - 2,
            )
            .map(([b]) => `${a} / ${b}`),
        );
      };
      // on a slow machine the names need a moment to find their new place
      await expect
        .poll(() => page.evaluate(findOverlaps), `${width} by ${height}, ${await skill.textContent()}`)
        .toEqual([]);
    }
  }
});

test('very large letters still fit', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('html { font-size: 32px }'); // twice the usual size, as set in the browser
    document.adoptedStyleSheets = [sheet];
  });
  for (const name of PAGES) {
    await page.goto(`/#${name}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
  }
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
  const sizes = [];
  page.on('response', (response) => sizes.push(response.body().then(({ length }) => length)));
  await page.goto('/', { waitUntil: 'networkidle' });
  const bytes = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0);
  console.log(`First visit: ${Math.round(bytes / 1000)} KB in ${sizes.length} files, before compression`);
  expect(bytes).toBeGreaterThan(50_000);
  expect(bytes).toBeLessThan(400_000);
});
