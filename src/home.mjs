import { icon, label, button, layout } from './layout.mjs';
import { grid } from './catalog.mjs';
import { products, site, lines } from './products.mjs';

const { home: copy } = site;
const links = [
  button('/products/', '에너팩 제품보기') + button('/company/', '회사소개', 'outline', 'upRight'),
  button('/company/', '회사소개') + button('/location/', '오시는 길', 'outline', 'upRight'),
  button('/service/', '기술지원 보기') + button('/contact/', '견적문의', 'outline', 'upRight'),
];
const featured = products.filter((p) => p.featured);
function slide({ image, label: tag, title, accent, text }, i) {
  const heading = i === 0 ? 'h1' : 'h2';
  return `<article class="slide ${image}${i === 0 ? ' active' : ''}" aria-label="${i + 1} / 3" ${i === 0 ? '' : 'inert'}>
  <div class="stage"><div class="visual"><picture>
    <source media="(max-width: 760px)" srcset="/${image}-mobile.webp">
    <img src="/${image}.webp" alt="" fetchpriority="${i === 0 ? 'high' : 'low'}">
  </picture></div></div>
  <div class="hero-inner wrap">
    ${label(tag)}
    <${heading}><span>${title}</span><strong>${accent}</strong></${heading}>
    <p>${lines(text)}</p><div class="actions">${links[i]}</div>
  </div></article>`;
}
export default function home() {
  return layout(
    'home',
    copy.title,
    `
  <section class="showcase" aria-label="영재기술 주요 소식" aria-roledescription="슬라이드 쇼">
    <div aria-live="polite">${copy.slides.map(slide).join('')}</div>
    <div class="hero-controls wrap">
      <div class="slider-controls">
        <button class="circle prev" aria-label="이전 슬라이드">${icon('left')}</button>
        <button class="circle next" aria-label="다음 슬라이드">${icon('arrow')}</button>
        <div class="pagination" aria-hidden="true"><b>01</b><span><i></i></span>03</div>
      </div>
      <a href="#about" class="scroll" aria-label="회사소개로 스크롤">Scroll down ${icon('down')}</a>
    </div>
  </section>
  <section class="wrap intro section split" id="about">
    <div data-reveal>${label('About us')}<h2>${lines(copy.aboutTitle)}</h2>
    <p>${copy.aboutText}</p>
    ${button('/company/', '영재기술 소개', 'dark')}</div>
    <img data-reveal class="feature" loading="lazy" src="/company.webp" alt="산업 현장을 살펴보는 기술자">
  </section>
  <section class="range section"><div class="wrap" data-reveal><div class="row">
    <div>${label('Products')}<h2>${copy.productsTitle}</h2></div>${button('/products/', '전체 제품보기', 'plain')}
  </div>${grid(featured.length ? featured : products.slice(0, 3), { home: true })}</div></section>`,
  );
}
