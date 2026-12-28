import { readFileSync, statSync } from 'node:fs';

function read(name) {
  try {
    return JSON.parse(readFileSync('content/' + name + '.json', 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    throw new Error('content/' + name + '.json 확인 필요 — ' + error.message);
  }
}
function required(obj, keys, where) {
  for (const key of keys)
    if (typeof obj?.[key] !== 'string' || !obj[key].trim())
      throw new Error(where + ' — ' + key + ' 항목에 문자를 입력하세요.');
}
// All editable copy is plain text, including captions used in HTML attributes.
function escapeText(value) {
  if (Array.isArray(value)) return value.map(escapeText);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, escapeText(v)]));
  return typeof value === 'string'
    ? value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    : value;
}
export const lines = (text) => text.replaceAll('\n', '<br>');
const data = read('site');
required(data, ['description', 'formspreeId'], 'site.json');
if (!/^[a-zA-Z0-9_-]+$/.test(data.formspreeId))
  throw new Error('site.json의 formspreeId에 주소 마지막의 폼 ID만 입력하세요.');
required(
  data.company,
  ['name', 'representative', 'registration', 'address', 'tel', 'phone', 'email', 'fax', 'mapAlt'],
  'company',
);
if (!/^[\w.+-]+@[\w.-]+\.\w+$/.test(data.company.email)) throw new Error('company.email 주소를 확인하세요.');
required(data.home, ['title', 'aboutTitle', 'aboutText', 'productsTitle'], 'home');
if (data.home.slides.map((s) => s.image).join() !== 'hero,company,service')
  throw new Error('home.slides 이미지 순서는 hero, company, service입니다.');
for (const s of data.home.slides) required(s, ['title', 'accent', 'label', 'text'], 'home.slides');
required(data.about, ['title', 'signature', 'dealerTitle', 'dealerText'], 'about');
for (const s of data.services) required(s, ['title', 'text'], 'services');
export const site = escapeText(data);
export const mapQuery = encodeURIComponent(data.company.address);

export function validateCatalog({ categories, products }) {
  const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const used = new Set();
  const visible = [];
  for (const id of Object.keys(categories)) {
    if (!slug.test(id) || id === 'all') throw new Error('사용할 수 없는 분류 코드 — ' + id);
    required(categories, [id], 'categories');
  }
  for (const [i, p] of products.entries()) {
    const where = 'products.json 제품 ' + (i + 1) + ' (' + p.slug + ')';
    required(p, ['slug', 'title', 'category', 'model', 'description', 'thumb'], where);
    if (!slug.test(p.slug) || used.has(p.slug))
      throw new Error(where + ' — slug 형식 또는 중복을 확인하세요.');
    used.add(p.slug);
    if (!Object.hasOwn(categories, p.category))
      throw new Error(where + ' — 등록되지 않은 분류 ' + p.category);
    if (!Array.isArray(p.details))
      throw new Error(where + ' — 상세 자료가 없으면 details에 []를 입력하세요.');
    for (const key of ['featured', 'visible', 'fillThumb'])
      if (key in p && typeof p[key] !== 'boolean')
        throw new Error(where + ' — ' + key + '는 true 또는 false로 입력하세요.');
    if (p.visible === false) continue;
    const files = [p.thumb, ...p.details];
    if ('featuredImage' in p) files.push(p.featuredImage);
    for (const file of files) {
      if (
        typeof file !== 'string' ||
        !/^[-\w가-힣 .]+\.(?:png|jpe?g|webp)$/i.test(file) ||
        !statSync('제품_에너팩/' + file, { throwIfNoEntry: false })?.isFile()
      )
        throw new Error(where + ' — 제품_에너팩 폴더의 이미지 파일명을 확인하세요. ' + file);
    }
    if ('catalogPdf' in p) {
      const file = p.catalogPdf;
      const pdf = typeof file === 'string' && /^[-\w가-힣 .]+\.pdf$/i.test(file)
        ? statSync('제품_에너팩/' + file, { throwIfNoEntry: false })
        : undefined;
      if (!pdf?.isFile() || !pdf.size)
        throw new Error(where + ' — 제품_에너팩 폴더의 PDF 파일명을 확인하세요. ' + file);
      visible.push({ ...p, pdfBytes: pdf.size });
    } else {
      visible.push(p);
    }
  }
  return escapeText({ categories, products: visible });
}
export const { categories, products } = validateCatalog(read('products'));
