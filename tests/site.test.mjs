import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import express from 'express';
import { createApp } from '../server.mjs';
import { categories, products, site, validateCatalog } from '../src/products.mjs';

test('제품 JSON 추가·숨김 및 잘못된 입력', async () => {
  const source = JSON.parse(await readFile('content/products.json', 'utf8'));
  const demo = {
    ...source.products.find((p) => p.visible !== false),
    slug: 'test-added',
    title: 'A & B',
    featured: true,
  };
  source.products.push(demo);
  const added = validateCatalog(source);
  assert.equal(added.products.at(-1).title, 'A &amp; B');
  assert.equal(added.products.length, products.length + 1);
  demo.visible = false;
  assert.equal(validateCatalog(source).products.length, products.length);
  demo.visible = true;
  const thumb = demo.thumb;
  demo.thumb = 'missing-test-img.jpg';
  assert.throws(() => validateCatalog(source), /이미지/);
  demo.thumb = thumb;
  demo.featuredImage = '../test.png';
  assert.throws(() => validateCatalog(source), /이미지/);
  delete demo.featuredImage;
  for (const file of ['../other.pdf', 'missing-catalog.pdf', thumb]) {
    demo.catalogPdf = file;
    assert.throws(() => validateCatalog(source), /PDF/);
  }
  delete demo.catalogPdf;
  demo.slug = source.products[0].slug;
  assert.throws(() => validateCatalog(source), /중복/);
});
test('영재기술 홈페이지', { timeout: 120000 }, async (t) => {
  const prefix = '/youngjaetech_v2';
  const server = express().use(prefix, createApp()).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const base = origin + prefix;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.location().url.startsWith('https://formspree.io/')) errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().startsWith('https://formspree.io/')) errors.push(r.url());
  });
  const el = (sel) => page.locator(sel);
  const click = (sel) => el(sel).click();

  await t.test('모바일 슬라이드, 내비게이션과 필터', async () => {
    await page.goto(base + '/');
    assert.equal(await el('.active h1 strong').innerText(), site.home.slides[0].accent);
    for (const p of products.filter((p) => p.featured && p.featuredImage)) {
      const photo = el(`.range a[href$="/products/${p.slug}/"] img`);
      assert.equal(await photo.evaluate((img) => img.src), base + '/img/' + encodeURIComponent(p.featuredImage));
      await photo.evaluate((img) => img.decode());
    }
    await click('.next');
    assert.equal(await el('.active h2 strong').innerText(), site.home.slides[1].accent);
    await click('.prev');
    await el('.menu').tap();
    await el('.category-toggle').tap();
    await el('[data-category-link="all"]').tap();
    await page.waitForURL(base + '/products/');
    assert.equal(await el('.card:visible').count(), products.length);
    const first = products[0];
    for (const category of Object.keys(categories)) {
      await click('[data-filter="' + category + '"]');
      assert.equal(
        await el('.card:visible').count(),
        products.filter((p) => p.category === category).length,
      );
    }
    await click('[data-filter="' + first.category + '"]');
    await page.fill('.search input', first.slug);
    assert.ok((await el('.card:visible').count()) >= 1);
    await page.fill('.search input', '없는제품');
    await click('.empty button');
    assert.equal(await el('.card:visible').count(), products.length);
  });

  await t.test('제품소개 카테고리 메뉴와 목록 필터 연동', async () => {
    const dropdown = el('#product-categories');
    const toggle = el('.category-toggle');
    const productLink = el('.product-nav > a');
    const categoryLink = (id) => el('[data-category-link="' + id + '"]');
    const checkCategory = async (id) => {
      const items = products.filter((p) => p.category === id);
      await page.waitForURL(base + '/products/?category=' + id);
      assert.equal(await el('[data-filter="' + id + '"]').getAttribute('aria-pressed'), 'true');
      assert.equal(await categoryLink(id).getAttribute('aria-current'), 'true');
      assert.equal(await el('.card:visible').count(), items.length);
      assert.equal(await el('.card:visible[data-category="' + id + '"]').count(), items.length);
    };
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(base + '/products/' + products[0].slug + '/');
    await el('.menu').tap();
    await toggle.tap();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    const last = Object.keys(categories).at(-1);
    await categoryLink(last).tap();
    await checkCategory(last);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(base + '/');
    assert.ok(await dropdown.isHidden());
    await productLink.hover();
    assert.ok(await dropdown.isVisible());
    await el('.brand').first().hover();
    await dropdown.waitFor({ state: 'hidden' });
    await productLink.focus();
    await page.keyboard.press('ArrowDown');
    assert.ok(await categoryLink('all').evaluate((link) => document.activeElement === link));
    await page.keyboard.press('Escape');
    assert.ok(await dropdown.isHidden());
    assert.ok(await toggle.evaluate((button) => document.activeElement === button));

    for (const id of Object.keys(categories)) {
      await productLink.hover();
      assert.equal(
        await categoryLink(id).locator('span').innerText(),
        products.filter((p) => p.category === id).length + '개',
      );
      await categoryLink(id).click();
      await checkCategory(id);
    }
    await click('[data-filter="all"]');
    assert.equal(await categoryLink('all').getAttribute('aria-current'), 'true');
    await productLink.click();
    await page.waitForURL(base + '/products/');
    assert.equal(await el('.card:visible').count(), products.length);
  });

  await t.test('상세 페이지에서 전체 제품보기로 돌아갈 때 선택한 분류 유지', async () => {
    const list = base + '/products/';
    const back = el('.detail .back');
    const card = el('.card:visible').first();
    await page.goto(list);
    for (const id of Object.keys(categories)) {
      const items = products.filter((p) => p.category === id);
      if (!items.length) continue;
      await click('[data-filter="' + id + '"]');
      await card.click();
      assert.equal(page.url(), list + items[0].slug + '/?category=' + id);
      await back.click();
      assert.equal(page.url(), list + '?category=' + id);
      assert.equal(await el('.filters [aria-pressed=true]').getAttribute('data-filter'), id);
      assert.equal(await el('.card:visible').count(), items.length);
    }

    await click('[data-filter="all"]');
    await card.click();
    assert.equal(await back.evaluate((a) => a.href), list);

    const item = products[0];
    const filtered = list + '?category=' + item.category;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(filtered);
    await card.tap();
    await page.waitForURL(list + item.slug + '/?category=' + item.category);
    await page.reload();
    await back.tap();
    await page.waitForURL(filtered);
    assert.equal(await el('.filters [aria-pressed=true]').getAttribute('data-filter'), item.category);
    for (const suffix of ['', '?category=invalid']) {
      await page.goto(list + item.slug + '/' + suffix);
      assert.equal(await back.evaluate((a) => a.href), list);
    }
  });

  await t.test('카탈로그 선택 방지와 클릭 확대·드래그·축소', async (t) => {
    const book = products.find((p) => p.catalogTitle && p.details.length > 1);
    if (!book) return t.skip('등록된 카탈로그가 없습니다.');
    await page.goto(base + '/products/' + book.slug + '/');
    const selection = (selector) => el(selector).first().evaluate((node) => getComputedStyle(node).userSelect);
    assert.notEqual(await selection('.detail h1'), 'none');
    assert.equal(await selection('.sheet-list'), 'none');
    assert.equal(await el('.sheet img').first().evaluate((img) => img.draggable), false);
    await click('.sheet:first-child');
    assert.equal(await selection('.viewer-bar'), 'none');
    assert.equal(await selection('.viewer'), 'none');
    await el('.viewer img').evaluate((img) => img.decode());
    assert.equal(await el('.viewer img').evaluate((img) => img.draggable), false);
    await click('.viewer img');
    const offset = await el('.viewer.zoomed').evaluate((viewer) => {
      viewer.scrollTo(60, 80);
      return [viewer.scrollLeft, viewer.scrollTop];
    });
    assert.deepEqual(offset, [60, 80]);
    await page.mouse.move(250, 400);
    await page.mouse.down();
    await page.mouse.move(150, 260, { steps: 8 });
    await page.mouse.up();
    assert.equal(await el('.viewer.zoomed').count(), 1);
    assert.equal(await el('.panning').count(), 0);
    assert.deepEqual(
      await el('.viewer').evaluate((viewer) => [viewer.scrollLeft, viewer.scrollTop]),
      [160, 220],
    );
    await page.mouse.click(150, 260);
    assert.equal(await el('.viewer.zoomed').count(), 0);
    await el('.viewer img').tap();
    assert.equal(await el('.viewer.zoomed').count(), 1);
    const touch = await page.context().newCDPSession(page);
    const top = await el('.viewer').evaluate((viewer) => viewer.scrollTop);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 180, y: 400 }] });
    for (let y = 380; y >= 250; y -= 20) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 180, y }] });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.detach();
    await page.waitForFunction((y) => document.querySelector('.viewer.zoomed')?.scrollTop > y, top);
    await click('dialog .next');
    assert.equal(await el('.viewer.zoomed').count(), 0);
    assert.equal(await page.evaluate(() => window.getSelection().toString()), '');
    await page.keyboard.press('Escape');
  });

  await t.test('자료 확대 및 제품별 Formspree 전송과 오류 복구', async () => {
    const item = products.find((p) => p.details.length);
    await page.goto(base + '/products/' + item.slug + '/');
    assert.equal(await el('.sheet').count(), item.details.length);
    await click('.sheet:first-child');
    if (item.details.length > 1) await click('dialog .prev');
    assert.equal(
      await el('.viewer img').evaluate((img) => img.src),
      base + '/img/' + encodeURIComponent(item.details.at(-1)),
    );
    await click('.zoom');
    assert.equal(await el('.viewer.zoomed').count(), 1);
    await page.keyboard.press('Escape');
    await click('.detail a[href*="contact/?product="]');
    assert.equal(await el('select').inputValue(), item.slug);
    assert.equal(await el('optgroup option').count(), products.length);
    assert.equal(await el('option:checked').evaluate((option) => option.parentElement.label), categories[item.category]);
    const endpoint = 'https://formspree.io/f/' + site.formspreeId;
    const requests = [];
    // Intercept every external request, including ordinary form navigation.
    await page.route('**/*', async (route) => {
      const req = route.request();
      if (new URL(req.url()).origin === origin) return route.continue();
      if (req.url() !== endpoint) return route.abort();
      requests.push(req);
      const rejected = requests.length === 1;
      await route.fulfill({
        status: rejected ? 422 : 200,
        headers: { 'Access-Control-Allow-Origin': origin },
        json: rejected ? { errors: [{ message: 'Invalid input' }] } : { ok: true },
      });
    });
    assert.equal(await el('form').getAttribute('action'), endpoint);
    assert.equal(await el('form').getAttribute('method'), 'post');
    await click('[type=submit]');
    assert.equal(requests.length, 0);
    await page.fill('[name=name]', '테스트');
    await page.fill('[name=phone]', '010-0000-0000');
    await page.fill('[name=email]', 'test@example.com');
    await page.fill('[name=message]', '테스트 & 견적');
    await click('[type=submit]');
    await el('[role=alert]').waitFor();
    assert.equal(await el('[name=message]').inputValue(), '테스트 & 견적');
    assert.ok(await el('[type=submit]').isEnabled());
    await click('[type=submit]');
    await el('.sent').waitFor();
    assert.equal(requests.length, 2);
    assert.ok(await el('form').isHidden());
    const request = requests[1];
    assert.equal(request.method(), 'POST');
    assert.equal(request.headers().accept, 'application/json');
    const payload = await new Response(request.postDataBuffer(), {
      headers: { 'Content-Type': request.headers()['content-type'] },
    }).formData();
    assert.equal(payload.get('name'), '테스트');
    assert.equal(payload.get('email'), 'test@example.com');
    assert.equal(payload.get('phone'), '010-0000-0000');
    assert.equal(payload.get('message'), '테스트 & 견적');
    assert.ok(payload.get('product').includes(item.title));
    assert.ok(payload.get('subject').includes(item.title));
  });
  await t.test('PC와 모바일 카탈로그 원본 PDF 다운로드', async (t) => {
    const item = products.find((p) => p.catalogPdf);
    if (!item) return t.skip('등록된 PDF가 없습니다.');
    const original = await readFile('제품_에너팩/' + item.catalogPdf);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base + '/products/' + item.slug + '/');
      const link = el('.detail a[download]');
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        width === 390 ? link.tap() : link.click(),
      ]);
      assert.equal(download.suggestedFilename(), '에너팩 ' + (await el('.detail h1').innerText()) + '.pdf');
      assert.ok(original.equals(await readFile(await download.path())));
    }
  });
  await t.test('정적 페이지, 링크 및 모바일 오버플로', async () => {
    const routes = [
      '/',
      '/products/',
      '/company/',
      '/contact/',
      '/service/',
      '/location/',
      ...products.map((p) => '/products/' + p.slug + '/'),
    ];
    for (const route of routes) {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto(base + route);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        assert.equal(scrollWidth, width, route + ' at ' + width + 'px has width ' + scrollWidth);
      }
      const item = products.find((p) => route === '/products/' + p.slug + '/');
      const downloads = el('a[download]');
      assert.equal(await downloads.count(), item?.catalogPdf ? 1 : 0, route);
      if (item?.catalogPdf) {
        const path = '/catalogs/' + item.slug + '.pdf';
        assert.equal(await downloads.evaluate((a) => a.href), base + path);
        const original = await readFile('제품_에너팩/' + item.catalogPdf);
        assert.equal(original.toString('ascii', 0, 5), '%PDF-');
        assert.ok(original.equals(await readFile('dist' + path)), item.slug);
      }
      const links = await el('a:not([download])').evaluateAll((links) => links.map((a) => a.href));
      for (const link of links)
        if (link.startsWith(origin)) assert.ok(routes.some((path) => base + path === link.split(/[?#]/)[0]), link);
    }
    assert.deepEqual(errors, []);
  });
});
