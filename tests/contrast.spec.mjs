// Measures text contrast against the pixels that are really behind it. The usual tools skip this,
// because they can't see what the dots draw. It takes a picture with invisible text and compares.
import { expect, test } from '@playwright/test';

const HIDE_TEXT =
  '*{color:transparent!important;text-decoration-color:transparent!important;transition:none!important}';

/** Every visible line of text: its words, colour, needed contrast and place. */
const readText = () => {
  const lines = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const element = node.parentElement;
    if (!node.textContent.trim() || element.closest('[aria-hidden="true"]')) continue;
    if (!element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const style = getComputedStyle(element);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const { left, top, width, height, right, bottom } of range.getClientRects()) {
      const underBar = top < 74 && !element.closest('#header');
      if (width < 4 || underBar || left < 0 || right > innerWidth || top < 0 || bottom > innerHeight) continue;
      const colour = style.color.match(/[\d.]+/g).slice(0, 3).map(Number); // prettier-ignore
      lines.push({
        text: node.textContent.trim().slice(0, 40),
        colour,
        need: large ? 3 : 4.5,
        left,
        top,
        width,
        height,
      });
    }
  }
  return lines;
};

/** Runs in an empty page, because the site itself forbids pictures from anywhere else. */
const measure = async ({ png, lines, scale }) => {
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const canvas = new OffscreenCanvas(image.width, image.height);
  const paper = canvas.getContext('2d', { willReadFrequently: true });
  paper.drawImage(image, 0, 0);
  const light = (rgb) => {
    const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  return lines.flatMap(({ text, colour, need, left, top, width, height }) => {
    const { data } = paper.getImageData(
      left * scale,
      (top + height * 0.15) * scale,
      width * scale,
      height * 0.7 * scale,
    );
    const own = light(colour);
    const ratios = [];
    for (let i = 0; i < data.length; i += 4) {
      const behind = light([data[i], data[i + 1], data[i + 2]]);
      ratios.push((Math.max(own, behind) + 0.05) / (Math.min(own, behind) + 0.05));
    }
    ratios.sort((a, b) => a - b);
    const middle = ratios[ratios.length >> 1];
    return middle < need ? [`${text}: ${middle.toFixed(1)}, needs ${need}`] : [];
  });
};

for (const mode of ['dark', 'light'])
  test(`text stands out from the dots, ${mode} mode`, async ({ page, context }) => {
    test.setTimeout(480_000);
    await page.addInitScript((value) => {
      localStorage.setItem('mode', value);
      localStorage.setItem('motion', 'paused');
    }, mode);
    const lab = await context.newPage();
    await page.bringToFront();
    const problems = new Set();
    let checked = 0;
    for (const name of ['home', 'work', 'about']) {
      await page.goto(`/#${name}`);
      await page.waitForTimeout(1500);
      const { height, scale, total } = await page.evaluate(() => ({
        height: innerHeight,
        scale: devicePixelRatio,
        total: document.documentElement.scrollHeight,
      }));
      for (let y = 0; y < total - 10; y += height * 0.8) {
        await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
        await page.waitForTimeout(700);
        const before = await page.evaluate(readText);
        await page.evaluate((css) => {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(css);
          document.adoptedStyleSheets = [sheet];
        }, HIDE_TEXT);
        const png = (await page.screenshot()).toString('base64');
        await page.evaluate(() => (document.adoptedStyleSheets = []));
        // names on the picture can come or go while a slow machine takes the photo: measure only what stayed
        const place = ({ text, left, top }) => `${text} ${Math.round(left)} ${Math.round(top)}`;
        const after = new Set((await page.evaluate(readText)).map(place));
        const lines = before.filter((line) => after.has(place(line)));
        checked += lines.length;
        for (const problem of await lab.evaluate(measure, { png, lines, scale })) problems.add(`${name}: ${problem}`);
      }
    }
    expect(checked).toBeGreaterThan(100);
    expect([...problems]).toEqual([]);
  });
