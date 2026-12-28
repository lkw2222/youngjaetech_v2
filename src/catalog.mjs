import { icon, label, button, layout } from './layout.mjs';
import { categories, products } from './products.mjs';

function preview(p, home = false) {
  const field = home && p.featuredImage;
  const src = field ? '/img/' + encodeURIComponent(field) : '/thumb/' + p.slug + '.webp';
  const style = field ? ' field' : p.fillThumb ? ' photo' : '';
  return `<div class="preview${style}"><img loading="lazy" src="${src}" alt="${p.title}${field ? ' 사용 현장' : ''}"></div>`;
}
export const grid = (items, { home = false } = {}) =>
  `<div class="grid">${items
    .map(
      (p) => `
  <a class="card" data-category="${p.category}" data-keywords="${p.slug} ${categories[p.category]} ${p.title} ${p.model} ${p.keywords || ''}" href="/products/${p.slug}/">
  ${preview(p, home)}
  <div class="card-copy"><span>${p.model}</span><h3>${p.title}</h3>${icon('upRight')}</div></a>`,
    )
    .join('')}</div>`;

export function catalog() {
  return layout(
    'products',
    '에너팩 제품소개',
    `<section class="wrap section">
    ${label('Enerpac products')}<h1>에너팩 제품소개</h1>
    <div class="tools row">
      <div class="filters">${Object.entries({ all: '전체', ...categories })
        .map(([id, title]) => `<button aria-pressed="${id === 'all'}" data-filter="${id}">${title}</button>`)
        .join('')}</div>
      <label class="search">${icon('search')}<input type="search" aria-label="제품명, 시리즈, 모델명 검색" placeholder="제품명, 시리즈, 모델명 검색"></label>
    </div>
    <p class="count" aria-live="polite">전체 ${products.length}개</p>
    ${grid(products)}
    <div class="empty" hidden>검색 결과가 없습니다. <button type="button">전체 제품보기</button></div>
  </section>`,
  );
}
function catalogDownload(p) {
  if (!p.catalogPdf) return '';
  const size = p.pdfBytes < 1e6 ? Math.ceil(p.pdfBytes / 1000) + ' KB' : (p.pdfBytes / 1e6).toFixed(1) + ' MB';
  return `<a class="btn dark pdf-download" href="/catalogs/${p.slug}.pdf" download="에너팩 ${p.title}.pdf">
    ${icon('download')} 원본 PDF 다운로드 <small>${size}</small>
  </a>`;
}
export function product(p) {
  const sheets = p.details
    .map(
      (file, i) => `<button class="sheet" aria-label="${p.title} 자료 ${i + 1} 확대">
    <img draggable="false" loading="lazy" data-full="/img/${encodeURIComponent(file)}" src="/img/${encodeURIComponent(file)}${p.catalogTitle ? '.webp' : ''}" alt="${p.title} 상세 자료 ${i + 1}"><span>${icon('zoom')}</span>
  </button>`,
    )
    .join('');
  return layout(
    'products',
    p.title,
    `<section class="wrap section detail">
    <a class="back" href="/products/" data-category="${p.category}">${icon('left')} 전체 제품보기</a>
    <div class="split">${preview(p)}
      <div>${label('Enerpac')}<h1>${p.title}</h1><strong>${p.model}</strong>
        <p>${p.description}</p>
        ${!sheets && !p.catalogPdf ? '<p>모델별 규격은 영재기술에 문의해 주세요.</p>' : ''}
        ${button('/contact/?product=' + p.slug, '이 제품 견적문의', 'primary', 'upRight')}
      </div>
    </div>
    ${
      sheets || p.catalogPdf
        ? `<div class="sheets ${p.catalogTitle ? 'brochure' : ''}">
      <div class="row sheet-header"><div><h2>${p.catalogTitle || '제품 상세 자료'}</h2>
      ${sheets ? '<p>이미지를 누르면 크게 볼 수 있습니다.</p>' : ''}</div>
      ${catalogDownload(p)}</div>
      ${sheets ? `<div class="sheet-list">${sheets}</div>` : ''}</div>`
        : ''
    }
    ${
      sheets
        ? `<dialog aria-label="제품 자료 확대"><div class="viewer-bar">
    <button class="circle prev" aria-label="이전 자료">${icon('left')}</button><span aria-live="polite"></span><button class="circle next" aria-label="다음 자료">${icon('arrow')}</button>
    <button class="circle zoom" aria-label="확대 또는 축소" aria-pressed="false">${icon('zoom')}</button>
    <button class="circle close" aria-label="닫기">${icon('close')}</button></div>
    <div class="viewer"><img draggable="false" alt=""></div></dialog>`
        : ''
    }
  </section>`,
    p.title + ' | ' + p.model + ' — ' + p.description,
  );
}
