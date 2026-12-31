// Builds the site into dist/. Run: npm run build
// It checks the content, turns it into pages, and copies the rest as it is.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderNotFound, renderPage } from '../src/page.mjs';
import { checkContent } from './check-content.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const content = JSON.parse(await readFile(join(root, 'content/site.json'), 'utf8'));

const problems = checkContent(content);
if (problems.length) {
  console.error(`content/site.json has ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

// GitHub Pages lets browsers keep files for ten minutes. If file names stayed the same, a visitor could get
// the new page with old styles or scripts. So these files live in a folder named after what is inside them.
const FOLDERS = ['styles', 'scripts', 'images', 'fonts'];
const filesIn = async (folder) =>
  (await readdir(folder, { recursive: true, withFileTypes: true }))
    .filter((file) => file.isFile())
    .map((file) => join(file.parentPath, file.name))
    .sort();
const fingerprint = createHash('sha256');
for (const folder of FOLDERS)
  for (const file of await filesIn(join(root, 'src', folder)))
    fingerprint.update(relative(root, file)).update(await readFile(file));
const assets = `v-${fingerprint.digest('hex').slice(0, 10)}`;
for (const folder of FOLDERS) await cp(join(root, 'src', folder), join(dist, assets, folder), { recursive: true });
// These two keep one address for good, because other sites remember them.
for (const file of ['favicon.svg', 'share.jpg']) await cp(join(root, 'src/images', file), join(dist, 'images', file));

const scripts = join(root, 'src/scripts');
const modules = (await filesIn(scripts))
  .map((file) => relative(scripts, file).replaceAll('\\', '/'))
  .filter((name) => !['theme.js', 'main.js'].includes(name));
if (content.contact.resume) await cp(join(root, 'content', content.contact.resume), join(dist, content.contact.resume));

const { url } = content.site;
await writeFile(join(dist, 'index.html'), renderPage(content, { assets, modules }));
await writeFile(join(dist, '404.html'), renderNotFound(content, { assets }));
// says which commit this build came from, so the pipeline can check what is really live
await writeFile(join(dist, 'version.txt'), `${process.env.GITHUB_SHA ?? 'local'}\n`);
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`);
await writeFile(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc></url></urlset>\n`,
);

console.log(`Built ${(await filesIn(dist)).length} files into dist/, version ${assets}`);
