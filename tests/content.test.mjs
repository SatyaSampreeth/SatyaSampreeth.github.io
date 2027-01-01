// Checks the words and the built files. Fast, no browser. Run: npm run test:content
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { checkContent, checkWriting } from '../tools/check-content.mjs';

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

test('stiff or machine-like writing stops the build', () => {
  const problems = copyWith((copy) => (copy.contact.text = 'I leverage seamless tools \u2014 not just pipelines!'));
  assert.equal(problems.length, 4, problems.join('\n'));
});

test('the documents are written plainly too', async () => {
  for (const path of [
    'README.md',
    'SECURITY.md',
    'NOTICE.md',
    'docs/plan.md',
    'docs/architecture.md',
    'docs/runbook.md',
    'docs/roles.md',
  ]) {
    const words = (await read(`../${path}`)).replace(/```[\s\S]*?```/g, '').replace(/!\[|^\|.*\|$/gm, '');
    assert.deepEqual(checkWriting(words), [], path);
  }
});

test('the site links to its own code', () => {
  assert.ok(html.includes(`href="${content.contact.code}"`));
});

test('the page loads nothing from other sites', () => {
  assert.match(html, /default-src 'none'; script-src 'self'/);
  assert.match(html, /require-trusted-types-for 'script'; trusted-types 'none'/);
  const loaded = [...html.matchAll(/<(?:script|img|link|iframe)\b[^>]*?(?:src|href)="([^"]+)"/g)].map(([, url]) => url);
  const outside = loaded.filter((url) => url.startsWith('http') && !url.startsWith(content.site.url));
  assert.deepEqual(outside, []);
  assert.doesNotMatch(html, /\son\w+="|style="/, 'no inline scripts or styles');
});

test('every file the page names exists', async () => {
  const files = new Set(await readdir(new URL('../dist', import.meta.url), { recursive: true }));
  const named = [...html.matchAll(/(?:src|href)="((?:v-\w+|images)\/[^"]+)"/g)].map(([, path]) => path);
  assert.ok(named.length > 4);
  for (const path of [
    ...named,
    'images/share.jpg',
    'images/apple-touch-icon.png',
    'favicon.ico',
    '404.html',
    'robots.txt',
    'sitemap.xml',
  ])
    assert.ok(files.has(path), `${path} is missing`);
});

test('styles and scripts get a new address when they change, so nobody sees a mix of versions', async () => {
  const folders = new Set([...html.matchAll(/"(v-[0-9a-f]{10})\//g)].map(([, folder]) => folder));
  assert.equal(folders.size, 1);
  const loaded = [...html.matchAll(/<(?:script|link)[^>]*(?:src|href)="([^"]+\.(?:js|css|woff2))"/g)].map(
    ([, url]) => url,
  );
  assert.ok(loaded.length > 10);
  assert.ok(loaded.every((url) => url.startsWith('v-')));
});
