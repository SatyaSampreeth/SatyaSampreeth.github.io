// Checks the words and the built files. Fast, no browser. Run: npm run test:content
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { checkContent } from '../tools/check-content.mjs';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const content = JSON.parse(await read('../content/site.json'));
const html = await read('../dist/index.html');
const copyWith = (change) => {
  const copy = structuredClone(content);
  change(copy);
  return checkContent(copy);
};

test('the content follows the rules', () => assert.deepEqual(checkContent(content), []));

test('a phone number stops the build', () => {
  const problems = copyWith((copy) => (copy.contact.text = 'Call me on (555) 010-9999'));
  assert.match(problems.join(), /phone number/);
});

test('a secret stops the build', () => {
  const problems = copyWith((copy) => (copy.contact.text = `key AKIA${'A'.repeat(16)}`));
  assert.match(problems.join(), /AWS key/);
});

test('a wrong skill or job name stops the build', () => {
  assert.match(copyWith((copy) => (copy.work.jobs[0].projects[0].skills = ['magic'])).join(), /unknown skill: magic/);
  assert.match(copyWith((copy) => (copy.summary.steps[0].job = 'job-moon')).join(), /doesn't exist: job-moon/);
});

test('the résumé button only shows when there is a file', () => {
  assert.equal(html.includes('Résumé'), Boolean(content.contact.resume));
});

test('the page loads nothing from other sites', () => {
  assert.match(html, /default-src 'none'; script-src 'self'/);
  const loaded = [...html.matchAll(/<(?:script|img|link|iframe)\b[^>]*?(?:src|href)="([^"]+)"/g)].map(([, url]) => url);
  const outside = loaded.filter((url) => url.startsWith('http') && !url.startsWith(content.site.url));
  assert.deepEqual(outside, []);
  assert.doesNotMatch(html, /\son\w+="|style="/, 'no inline scripts or styles');
});

test('every file the page names exists', async () => {
  const files = new Set(await readdir(new URL('../dist', import.meta.url), { recursive: true }));
  const named = [...html.matchAll(/(?:src|href)="((?:styles|scripts|images|fonts)\/[^"]+)"/g)].map(([, path]) => path);
  assert.ok(named.length > 4);
  for (const path of [...named, 'images/share.jpg', '404.html', 'robots.txt', 'sitemap.xml'])
    assert.ok(files.has(path), `${path} is missing`);
});
