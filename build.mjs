import { mkdir, writeFile, copyFile, readdir, unlink, rmdir } from 'node:fs/promises';
import sharp from 'sharp';
import home from './src/home.mjs';
import { company, service, contact, location } from './src/pages.mjs';
import { catalog, product } from './src/catalog.mjs';
import { products } from './src/products.mjs';

await mkdir('dist/img', { recursive: true });
await mkdir('dist/thumb', { recursive: true });
await mkdir('dist/catalogs', { recursive: true });
for (const file of ['style.css', 'app.js']) await copyFile('src/' + file, 'dist/' + file);
for (const file of ['mark.svg', 'map.svg']) await copyFile('assets/' + file, 'dist/' + file);
await copyFile(
  'node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
  'dist/pretendard.woff2',
);
await copyFile('node_modules/pretendard/dist/LICENSE.txt', 'dist/pretendard-license.txt');

async function optimize(src, dest, options = {}) {
  const img = sharp(src);
  if (options.mobile) {
    const { width, height } = await img.metadata();
    const left = Math.floor(width * 0.34);
    img.extract({ left, top: 0, width: width - left, height }).resize(900);
  }
  if (options.thumb) img.resize({ width: options.sheet ? 440 : 760, withoutEnlargement: true });
  await img.webp({ quality: options.sheet ? 80 : options.thumb ? 92 : 90 }).toFile(dest);
}
for (const key of ['hero', 'company', 'service']) {
  await optimize('assets/' + key + '.png', 'dist/' + key + '.webp');
  await optimize('assets/' + key + '.png', 'dist/' + key + '-mobile.webp', { mobile: true });
}
for (const p of products) {
  await optimize('제품_에너팩/' + p.thumb, 'dist/thumb/' + p.slug + '.webp', { thumb: true });
  if (p.featuredImage) await copyFile('제품_에너팩/' + p.featuredImage, 'dist/img/' + p.featuredImage);
  if (p.catalogPdf) await copyFile('제품_에너팩/' + p.catalogPdf, 'dist/catalogs/' + p.slug + '.pdf');
  for (const file of p.details) {
    await copyFile('제품_에너팩/' + file, 'dist/img/' + file);
    if (p.catalogTitle)
      await optimize('제품_에너팩/' + file, 'dist/img/' + file + '.webp', { thumb: true, sheet: true });
  }
}

const pages = {
  '': home(),
  company: company(),
  service: service(),
  contact: contact(),
  location: location(),
  products: catalog(),
};
for (const p of products) pages['products/' + p.slug] = product(p);
for (const [route, html] of Object.entries(pages)) {
  const path = 'dist/' + route;
  await mkdir(path, { recursive: true });
  // Keep internal links portable between a domain root and a Pages project subdirectory.
  const root = route ? '../'.repeat(route.split('/').length) : './';
  const output = html.replace(/\b(href|src|srcset|data-full)="\/(?!\/)/g, `$1="${root}`);
  await writeFile(path + '/index.html', output);
}
// Only remove obsolete generated pages and assets under dist/.
const current = new Set(products.map((p) => p.slug));
for (const entry of await readdir('dist/products', { withFileTypes: true })) {
  if (!entry.isDirectory() || current.has(entry.name) || !/^[a-z0-9-]+$/.test(entry.name)) continue;
  const dir = 'dist/products/' + entry.name;
  if ((await readdir(dir)).join() !== 'index.html') continue;
  await unlink(dir + '/index.html');
  await rmdir(dir);
}
const images = new Set(
  products.flatMap((p) => p.details.flatMap((file) => (p.catalogTitle ? [file, file + '.webp'] : [file]))),
);
for (const p of products) if (p.featuredImage) images.add(p.featuredImage);
const thumbs = new Set(products.map((p) => p.slug + '.webp'));
const catalogs = new Set(products.filter((p) => p.catalogPdf).map((p) => p.slug + '.pdf'));
for (const [folder, expected, pattern] of [
  ['dist/img/', images, /\.(?:png|jpe?g|webp)$/i],
  ['dist/thumb/', thumbs, /\.webp$/i],
  ['dist/catalogs/', catalogs, /^[a-z0-9-]+\.pdf$/],
]) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (entry.isFile() && !expected.has(entry.name) && pattern.test(entry.name))
      await unlink(folder + entry.name);
  }
}
console.log('Built ' + Object.keys(pages).length + ' pages in dist/');
