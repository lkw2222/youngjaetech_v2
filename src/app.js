const one = (selector, root = document) => root.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const menu = one('.menu');
const productNav = one('.product-nav');
const categoryToggle = one('.category-toggle');
const categoryList = one('#product-categories');
const compactNav = matchMedia('(max-width: 960px)');
let closeCategories;
function categoryState(open) {
  clearTimeout(closeCategories);
  categoryToggle.setAttribute('aria-expanded', String(open));
  categoryList.hidden = !open;
}
productNav.addEventListener('pointerenter', (e) => {
  if (e.pointerType === 'mouse' && !compactNav.matches) categoryState(true);
});
productNav.addEventListener('pointerleave', (e) => {
  if (e.pointerType !== 'mouse' || compactNav.matches) return;
  // Allow diagonal movement from the narrow trigger to the wider list.
  closeCategories = setTimeout(() => {
    if (!productNav.querySelector(':focus-visible')) categoryState(false);
  }, 180);
});
categoryToggle.addEventListener('click', () => categoryState(categoryList.hidden));
productNav.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' && !categoryList.contains(e.target)) {
    e.preventDefault();
    categoryState(true);
    one('a', categoryList).focus();
  }
});
productNav.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !productNav.contains(e.relatedTarget)) categoryState(false);
});
function menuState(open) {
  if (!open) categoryState(false);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  one('header').classList.toggle('open', open);
}
menu.addEventListener('click', (e) => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menuState(open);
  if (open && e.detail === 0) one('nav a').focus();
});
compactNav.addEventListener('change', () => menuState(false));
window.addEventListener('pagehide', () => menuState(false));
document.addEventListener('click', (e) => {
  if (!e.target.closest('header')) menuState(false);
  else if (!productNav.contains(e.target)) categoryState(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!categoryList.hidden) {
    if (productNav.contains(document.activeElement)) categoryToggle.focus();
    categoryState(false);
  } else if (menu.getAttribute('aria-expanded') === 'true') {
    menuState(false);
    menu.focus();
  }
});
one('header').addEventListener('focusout', (e) => {
  if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) menuState(false);
});

const hero = one('.showcase');
if (hero) {
  const slides = all('.slide');
  let index = 0;
  function change(delta) {
    const old = slides[index];
    old.inert = true;
    old.classList.remove('active');
    index = (index + delta + slides.length) % slides.length;
    slides[index].inert = false;
    slides[index].classList.add('active');
    one('.pagination b').textContent = String(index + 1).padStart(2, '0');
    one('.pagination i').style.transform = 'translateX(' + index * 100 + '%)';
  }
  one('.prev').onclick = () => change(-1);
  one('.next').onclick = () => change(1);
  hero.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (e.target.closest('.slide')) one('.next').focus({ preventScroll: true });
      change(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let start;
  hero.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  hero.addEventListener('touchend', (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX,
      dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6) change(dx < 0 ? 1 : -1);
    start = null;
  });
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add('entered');
          observer.unobserve(entry.target);
        }
    },
    { threshold: 0.08 },
  );
  all('[data-reveal]').forEach((el) => observer.observe(el));
}

if (one('.filters')) {
  const buttons = all('[data-filter]'),
    categoryLinks = all('[data-category-link]'),
    cards = all('.card'),
    search = one('.search input');
  const clean = (s) => s.toLowerCase().replace(/[\s·-]/g, '');
  const params = new URLSearchParams(location.search);
  let active = buttons.find((el) => el.dataset.filter === params.get('category'))?.dataset.filter || 'all';
  search.value = params.get('q') || '';
  function filter() {
    buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.filter === active)));
    for (const link of categoryLinks) {
      if (link.dataset.categoryLink === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    const query = clean(search.value);
    const categorySearch = active === 'all' ? '' : '?category=' + active;
    let count = 0;
    for (const card of cards) {
      card.hidden =
        (active !== 'all' && active !== card.dataset.category) ||
        !clean(card.dataset.keywords).includes(query);
      if (card.hidden) continue;
      if (card.search !== categorySearch) card.search = categorySearch;
      count++;
    }
    one('.count').textContent = (active === 'all' && !search.value ? '전체 ' : '검색 결과 ') + count + '개';
    one('.empty').hidden = !!count;
    const url = new URL(location.href);
    if (active === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', active);
    if (search.value) url.searchParams.set('q', search.value);
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  }
  for (const btn of buttons)
    btn.onclick = () => {
      active = btn.dataset.filter;
      filter();
    };
  search.oninput = filter;
  one('.empty button').onclick = () => {
    active = 'all';
    search.value = '';
    filter();
  };
  filter();
}

const backToProducts = one('.detail .back');
if (backToProducts) {
  // Keep each tab's return path independent, including after a reload.
  const category = new URLSearchParams(location.search).get('category');
  if (category === backToProducts.dataset.category) backToProducts.search = '?category=' + category;
}

const dialog = one('dialog');
if (dialog) {
  let current = 0;
  const images = all('.sheet img'),
    viewer = one('.viewer'),
    full = one('img', viewer);
  let pan = null;
  let dragged = false;
  function stopPan() {
    if (!pan) return;
    const { id } = pan;
    pan = null;
    viewer.classList.remove('panning');
    if (full.hasPointerCapture(id)) full.releasePointerCapture(id);
  }
  full.onpointerdown = (event) => {
    dragged = false;
    // Touchscreens already pan the scroll container natively.
    if (event.pointerType !== 'mouse' || event.button !== 0 || !viewer.classList.contains('zoomed')) return;
    full.setPointerCapture(event.pointerId);
    pan = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: viewer.scrollLeft,
      top: viewer.scrollTop,
    };
    viewer.classList.add('panning');
  };
  full.onpointermove = (event) => {
    if (pan?.id !== event.pointerId) return;
    const dx = event.clientX - pan.x;
    const dy = event.clientY - pan.y;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    viewer.scrollTo(pan.left - dx, pan.top - dy);
  };
  full.onpointerup = full.onpointercancel = full.onlostpointercapture = (event) => {
    if (pan?.id === event.pointerId) stopPan();
  };
  dialog.onclose = stopPan;
  function zoom(on, point) {
    stopPan();
    const before = full.getBoundingClientRect();
    viewer.classList.toggle('zoomed', on);
    one('.zoom').setAttribute('aria-pressed', String(on));
    viewer.scrollTo(0, 0);
    // Keep the clicked detail under the pointer when magnifying.
    if (on && point && before.width && before.height) {
      const after = full.getBoundingClientRect();
      viewer.scrollTo(
        after.left + ((point.clientX - before.left) / before.width) * after.width - point.clientX,
        after.top + ((point.clientY - before.top) / before.height) * after.height - point.clientY,
      );
    }
  }
  function show(index) {
    current = (index + images.length) % images.length;
    full.src = images[current].dataset.full;
    full.alt = images[current].alt;
    one('.viewer-bar span').textContent = current + 1 + ' / ' + images.length;
    zoom(false);
  }
  all('.sheet').forEach(
    (btn, i) =>
      (btn.onclick = () => {
        show(i);
        dialog.showModal();
      }),
  );
  one('.prev').onclick = () => show(current - 1);
  one('.next').onclick = () => show(current + 1);
  if (images.length === 1) one('.prev').hidden = one('.next').hidden = true;
  one('.zoom').onclick = () => zoom(!viewer.classList.contains('zoomed'));
  full.onclick = (event) => {
    if (!dragged) zoom(!viewer.classList.contains('zoomed'), event);
  };
  one('.close').onclick = () => dialog.close();
  dialog.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  };
}

const copy = one('.copy');
if (copy)
  copy.onclick = async () => {
    const address = one('#address');
    try {
      await navigator.clipboard.writeText(address.textContent);
      copy.textContent = '주소를 복사했습니다';
    } catch {
      const r = document.createRange();
      r.selectNodeContents(address);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      copy.textContent = '선택한 주소를 복사해 주세요';
    }
  };
const form = one('form');
if (form) {
  const fields = form.elements;
  const alert = one('[role=alert]', form);
  const submit = one('[type=submit]', form);
  const buttonLabel = one('span', submit);
  const sent = one('.sent');
  const product = new URLSearchParams(location.search).get('product');
  if (product && all('option').some((option) => option.value === product)) fields.product.value = product;
  const selection = () => fields.product.selectedOptions[0].text;
  let suggested = '';
  function suggestSubject() {
    if (fields.subject.value && fields.subject.value !== suggested) return;
    suggested = fields.product.value ? selection() + ' 견적 문의' : '';
    fields.subject.value = suggested;
  }
  suggestSubject();
  fields.product.onchange = suggestSubject;
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (submit.disabled || form.hidden) return;
    const data = new FormData(form);
    data.set('product', selection());
    if (!data.get('email')) data.delete('email');

    alert.textContent = '';
    submit.disabled = true;
    buttonLabel.textContent = '보내는 중…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) {
        if (response.status === 429) {
          alert.textContent = '현재 문의가 많습니다. 잠시 후 다시 시도하거나 전화로 문의해 주세요.';
        } else if (response.status === 422) {
          alert.textContent = '입력하신 연락처와 이메일, 문의 내용을 확인하고 다시 보내 주세요.';
        } else {
          alert.textContent = '문의를 보내지 못했습니다. 다시 시도하거나 전화 또는 이메일로 문의해 주세요.';
        }
        return;
      }
      const result = await response.json();
      if (result.ok === false || result.errors?.length) throw new Error('Submission not confirmed');
      form.reset();
      form.hidden = true;
      sent.hidden = false;
      sent.focus();
    } catch {
      alert.textContent = '접수 여부를 확인할 수 없습니다. 인터넷 연결을 확인하거나 대표전화로 문의해 주세요.';
    } finally {
      clearTimeout(timer);
      submit.disabled = false;
      buttonLabel.textContent = '문의 보내기';
    }
  };
}
