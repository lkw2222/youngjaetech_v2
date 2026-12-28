import { categories, products, site } from './products.mjs';
const company = site.company;
const icons = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  upRight: 'M5 19 19 5M6 5h13v13',
  left: 'M20 12H4m7-7-7 7 7 7',
  down: 'M12 2v20m-7-7 7 7 7-7',
  chevron: 'M5 9l7 7 7-7',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  up: 'M12 21V3m-7 7 7-7 7 7',
  close: 'M5 5l14 14M5 19 19 5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  zoom: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M7 10h6m-3-3v6',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
};
export const icon = (name) =>
  `<svg class="icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
export const button = (href, text, style = 'primary', symbol = 'arrow') =>
  `<a class="btn ${style}" href="${href}">${text} ${icon(symbol)}</a>`;
export const label = (text) => `<span class="label" lang="en">${text}</span>`;
export const { email, address } = company;
const telephone = (number) => `<a href="tel:${number.replace(/[^0-9+]/g, '')}">${number}</a>`;
export const tel = telephone(company.tel);
export const phone = telephone(company.phone);
export const mail = `<a href="mailto:${email}">${email}</a>`;
const brand = `<a class="brand" aria-label="${company.name} 홈" href="/"><img src="/mark.svg" width="54" height="36" alt=""><span>${company.name}</span></a>`;
const nav = { company: '회사소개', products: '제품소개', service: '기술지원', location: '오시는 길' };
const categoryLinks = Object.entries({ all: '전체 제품보기', ...categories })
  .map(([id, title]) => {
    const href = id === 'all' ? '/products/' : '/products/?category=' + id;
    const count = id === 'all' ? products.length : products.filter((p) => p.category === id).length;
    return `<li><a href="${href}" data-category-link="${id}">${title}<span>${count}개</span></a></li>`;
  })
  .join('');

function header(page) {
  return `<a href="#main" class="skip">본문 바로가기</a>
<header><div class="wide bar">${brand}
<nav id="nav" aria-label="주 메뉴">
${Object.entries(nav)
  .map(([slug, text]) => {
    const link = `<a href="/${slug}/" ${page === slug ? 'aria-current="page"' : ''}>${text}</a>`;
    if (slug !== 'products') return link;
    return `<div class="product-nav">${link}
      <button class="category-toggle" aria-label="${text} 카테고리" aria-expanded="false" aria-controls="product-categories">
        <span>${text}</span>${icon('chevron')}
      </button>
      <ul id="product-categories" hidden>${categoryLinks}</ul>
    </div>`;
  })
  .join('')}
</nav>
<a class="consult" href="/contact/">상담 및 견적문의 ${icon('upRight')}</a>
<button class="menu" aria-expanded="false" aria-controls="nav" aria-label="메뉴 열기"><span></span><span></span></button>
</div></header>`;
}
const footer = `<footer><div class="wrap">
<div class="row">${brand}<a href="#top" class="circle" aria-label="맨 위로">${icon('up')}</a></div>
<div class="info"><span>대표 ${company.representative}</span><span>사업자등록번호 ${company.registration}</span><a href="/location/">${address}</a></div>
<div class="info"><span>전화 ${tel}</span><span>휴대폰 ${phone}</span><span>팩스 ${company.fax}</span><span>이메일 ${mail}</span></div>
<small>© ${new Date().getFullYear()} Youngjae Tech Co., Ltd. All rights reserved.</small></div></footer>`;
const cta = `<section class="cta"><div class="wrap row"><div>${label('Contact us')}<h2>상담 및 견적문의</h2></div><div class="actions">${tel}${button('/contact/', '문의하기', 'primary', 'upRight')}</div></div></section>`;
export function layout(page, title, body, desc = site.description) {
  return `<!doctype html><html lang="ko" id="top"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | ${company.name}</title><meta name="description" content="${desc}">
<meta name="theme-color" content="#08090b"><link rel="icon" href="/mark.svg">
<link rel="preload" href="/pretendard.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css"><script defer src="/app.js"></script></head>
<body class="${page}">${header(page)}<main id="main">${body}${page === 'contact' ? '' : cta}</main>${footer}</body></html>`;
}
