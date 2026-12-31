// Builds the site into dist/. Run: npm run build
// It checks the content, turns it into pages, and copies the rest as it is.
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
for (const folder of ['styles', 'scripts', 'images', 'fonts']) {
  await cp(join(root, 'src', folder), join(dist, folder), { recursive: true });
}
if (content.contact.resume) await cp(join(root, 'content', content.contact.resume), join(dist, content.contact.resume));

const { url } = content.site;
await writeFile(join(dist, 'index.html'), renderPage(content));
await writeFile(join(dist, '404.html'), renderNotFound(content));
// says which commit this build came from, so the pipeline can check what is really live
await writeFile(join(dist, 'version.txt'), `${process.env.GITHUB_SHA ?? 'local'}\n`);
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`);
await writeFile(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc></url></urlset>\n`,
);

const files = await readdir(dist, { recursive: true, withFileTypes: true });
const names = files.filter((f) => f.isFile()).map((f) => relative(dist, join(f.parentPath, f.name)));
console.log(`Built ${names.length} files into dist/`);
