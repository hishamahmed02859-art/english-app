// Writes one small HTML file per public page after `vite build`, so each public URL
// ships its own title, description and canonical instead of the homepage's.
// A crawler that does not run JavaScript reads these; the app itself still boots
// from the same bundle and router, because the file is a copy of dist/index.html.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://english-app-hisham-fff5.vercel.app';
const dist = join(root, 'dist');
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const seo = JSON.parse(readFileSync(join(root, 'src/locales/ar.json'), 'utf8')).seo;

const pages = [
  { path: '/', title: seo.homeTitle, description: seo.homeDescription },
  { path: '/about', title: seo.aboutTitle, description: seo.aboutDescription },
  { path: '/privacy', title: seo.privacyTitle, description: seo.privacyDescription },
  { path: '/terms', title: seo.termsTitle, description: seo.termsDescription },
  { path: '/contact', title: seo.contactTitle, description: seo.contactDescription },
  { path: '/register', title: seo.registerTitle, description: seo.registerDescription },
];

function escapeAttr(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function build(page) {
  const title = escapeAttr(page.title);
  const description = escapeAttr(page.description);
  const url = `${SITE}${page.path}`;
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${description}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${title}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${description}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`);
  return html;
}

for (const page of pages) {
  if (page.path === '/') {
    writeFileSync(join(dist, 'index.html'), build(page));
    continue;
  }
  const dir = join(dist, page.path.slice(1));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), build(page));
}

console.log(`prerender: wrote ${pages.length} public pages`);
