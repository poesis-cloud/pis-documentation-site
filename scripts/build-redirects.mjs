// build-redirects.mjs — docs.poesis.cloud forwards to https://poesis.cloud/docs/, where the documentation lives since
// 29 November 2026 (pis-corporate-site, src/content/docs). GitHub Pages sends no 301, so each address it served gets a
// page that forwards at once, with the new address as its canonical: an instant forward, which search engines read as a
// permanent redirect. Any other address forwards by its path, from 404.html.
//
// The forwarding pages are Jekyll pages of the collection `redirects` (each its permalink, no layout, out of the sitemap),
// so that the workflow of the repository builds them as it built the documentation, whose sources _config.yml now
// excludes.
//
// Usage: node scripts/build-redirects.mjs  — writes _redirects/ and 404.html from redirects.tsv; commit them.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SITE = 'https://poesis.cloud';
const OUT = '_redirects';
const front = (permalink) => `---\npermalink: ${permalink}\nlayout: null\nsitemap: false\n---\n`;
const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const page = (target) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The Poesis documentation moved to poesis.cloud/docs</title>
<link rel="canonical" href="${escape(target.split('#')[0])}">
<meta http-equiv="refresh" content="0; url=${escape(target)}">
<script>var to = new URL(${JSON.stringify(target)}); if (location.search) to.search = location.search; if (location.hash) to.hash = location.hash; location.replace(to.href);</script>
</head>
<body>
<p>The Poesis documentation moved: <a href="${escape(target)}">${escape(target)}</a>.</p>
</body>
</html>
`;

rmSync(OUT, { recursive: true, force: true });
const write = (path, content) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, content); };
const rows = readFileSync('redirects.tsv', 'utf8').split('\n').filter((line) => line && !line.startsWith('#')).map((line) => line.split('\t'));
// An address with no extension is a folder (/saf/quickstart, /saf/quickstart/), written once.
const permalinkOf = (path) => (/\.[a-z]+$/.test(path) || path.endsWith('/') ? path : `${path}/`);
const slug = (path) => path.split('/').filter(Boolean).join('--').replace(/\.html$/, '') || 'home';
const written = new Set();
for (const [from, to] of rows) {
  const permalink = permalinkOf(from);
  if (written.has(permalink)) continue;
  written.add(permalink);
  write(join(OUT, `${slug(permalink)}.html`), front(permalink) + page(`${SITE}${to}`));
}
// Any other address: the same path under /docs/, kept with its query and its anchor.
write('404.html', `${front('/404.html')}<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The Poesis documentation moved to poesis.cloud/docs</title>
<script>location.replace(${JSON.stringify(`${SITE}/docs`)} + location.pathname.replace(/\/index\.html$/, '/') + location.search + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url=${SITE}/docs/"></noscript>
</head>
<body>
<p>The Poesis documentation moved: <a href="${SITE}/docs/">${SITE}/docs/</a>.</p>
</body>
</html>
`);
console.log(`${written.size} addresses forwarded`);
