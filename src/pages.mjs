import { icon, label, button, layout, address, tel, phone, mail } from './layout.mjs';
import { categories, products, site, lines, mapQuery } from './products.mjs';

const { company: info, about } = site;
const banner = (image, english, title) =>
  `<section class="banner ${image}-banner"><div class="wrap">${label(english)}<h1>${title}</h1></div></section>`;
export function company() {
  return layout(
    'company',
    '회사소개',
    `${banner('company', 'About us', '회사소개')}
  <section class="wrap section split story">
    <div>${label('Youngjae Tech')}<h2>${lines(about.title)}</h2></div>
    <div class="prose">${about.paragraphs.map((text) => `<p>${lines(text)}</p>`).join('')}<strong>${about.signature}</strong></div>
  </section>
  <section class="range section"><div class="wrap split"><img class="feature" loading="lazy" src="/hero.webp" alt="에너팩 유압 실린더">
  <div>${label('Enerpac')}<h2>${about.dealerTitle}</h2><p>${about.dealerText}</p>${button('/products/', '제품 살펴보기', 'dark')}</div></div></section>`,
  );
}
export function service() {
  return layout(
    'service',
    '기술지원',
    `${banner('service', 'Technical service', '기술지원')}
    <section class="wrap section services">${label('Our expertise')}<h2>현장 기술지원 분야</h2>
    ${site.services.map(({ title, text }, i) => `<article data-reveal><span>0${i + 1}</span><h3>${title}</h3><p>${text}</p></article>`).join('')}</section>`,
  );
}
export function location() {
  return layout(
    'location',
    '오시는 길',
    `<section class="wrap section">${label('Location')}<h1>오시는 길</h1>
    <div class="split map"><img src="/map.svg" alt="${info.mapAlt}">
    <div><h2>${info.name}</h2><p id="address">${address}</p>
    <button class="copy" data-copy="address">${icon('copy')} 주소 복사</button>
    <dl><dt>대표전화</dt><dd>${tel}</dd><dt>휴대폰</dt><dd>${phone}</dd><dt>팩스</dt><dd>${info.fax}</dd></dl>
    <div class="actions">${['https://map.naver.com/p/search/', 'https://map.kakao.com/?q='].map((url, i) => `<a class="btn ${i ? 'light' : 'dark'}" target="_blank" rel="noopener" href="${url + mapQuery}">${i ? '카카오맵' : '네이버 지도'}${icon('upRight')}</a>`).join('')}</div></div></div>
  </section>`,
  );
}

export function contact() {
  const productOptions = Object.entries(categories)
    .map(([id, name]) => {
      const options = products
        .filter((p) => p.category === id)
        .map((p) => `<option value="${p.slug}">${p.title} (${p.model})</option>`)
        .join('');
      return options ? `<optgroup label="${name}">${options}</optgroup>` : '';
    })
    .join('');
  return layout(
    'contact',
    '상담 및 견적문의',
    `<section class="wrap section contact-grid">
    <div>${label('Contact us')}<h1>상담 및 견적문의</h1><p>제품 선정, 구매·임대, 현장 기술지원에 대해<br>문의하시면 남겨 주신 연락처로 답변드립니다.</p>
      <dl><dt>대표전화</dt><dd>${tel}</dd><dt>휴대폰</dt><dd>${phone}</dd><dt>이메일</dt><dd>${mail}</dd><dt>팩스</dt><dd>${info.fax}</dd></dl>
    </div>
    <form action="https://formspree.io/f/${site.formspreeId}" method="post">
    <input type="text" name="_gotcha" hidden tabindex="-1" autocomplete="off">
    <div class="fields">
      <label>고객명<input name="name" required maxlength="80" autocomplete="name" placeholder="이름 또는 회사명"></label>
      <label>연락처<input name="phone" type="tel" autocomplete="tel" pattern="[0-9 +\\-\\(\\)]{7,24}" maxlength="24" required placeholder="010-0000-0000"></label>
    </div>
    <label>이메일 <small>(선택)</small><input name="email" type="email" autocomplete="email" maxlength="150" placeholder="example@company.com"></label>
    <label>문의 제품<select name="product"><option value="">일반 상담 및 기술지원</option>${productOptions}</select></label>
    <label>제목<input name="subject" required maxlength="120" placeholder="문의 제목을 입력해 주세요"></label>
    <label>내용<textarea name="message" required maxlength="1500" rows="6" placeholder="제품 모델, 수량, 작업 환경 등을 알려주시면 상담에 도움이 됩니다."></textarea></label>
    <div class="mail-note">입력하신 정보는 상담 및 견적 회신을 위해 Formspree를 통해 ${info.name}에 전달됩니다. 도면이나 사진은 ${mail}으로 보내 주세요.</div>
    <div class="actions"><button class="btn primary" type="submit"><span>문의 보내기</span> ${icon('arrow')}</button></div>
    <div role="alert"></div>
    </form>
    <div class="sent" tabindex="-1" hidden>
      <h2>문의가 접수되었습니다.</h2>
      <p>내용을 확인한 뒤 남겨 주신 연락처로 답변드리겠습니다.</p>
      ${button('/contact/', '새 문의 작성', 'dark')}
    </div>
  </section>`,
  );
}
