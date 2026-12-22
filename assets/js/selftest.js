/* =========================================================================
   SSDC review self-test. Loaded only with ?selftest=1. Review tooling, not
   part of the website: it drives the prototype in the page and reports.
   Combine with ?fixtures=test-subsidiary or ?preview=demo for those modes.
   Output: an on-page report, document.title "SELFTEST PASS|FAIL n/m", and
   JSON in <pre id="selftest-json"> for headless --dump-dom capture.
   ========================================================================= */
(function () {
  'use strict';
  const A = window.SSDC_APP;
  const results = [];
  const metrics = {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const check = (group, name, ok, detail) => { results.push({ group, name, ok: !!ok, detail: detail == null ? '' : String(detail) }); return !!ok; };
  const modeName = A.MODE.test ? 'test-subsidiary' : (A.MODE.demo ? 'demo' : 'public');

  /* ---------- instrumentation: count every request route and storage write ---------- */
  const net = { fetch: 0, xhr: 0, beacon: 0, websocket: 0, formSubmit: 0 };
  const origFetch = window.fetch;
  window.fetch = function () { net.fetch++; return origFetch.apply(this, arguments); };
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function () { net.xhr++; return origOpen.apply(this, arguments); };
  if (navigator.sendBeacon) { const ob = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = function () { net.beacon++; return ob.apply(null, arguments); }; }
  if (window.WebSocket) { const OW = window.WebSocket; window.WebSocket = function (u, p) { net.websocket++; return new OW(u, p); }; }
  const origSubmit = HTMLFormElement.prototype.submit;
  HTMLFormElement.prototype.submit = function () { net.formSubmit++; return origSubmit.apply(this, arguments); };
  document.addEventListener('submit', (e) => { if (!e.defaultPrevented) net.formSubmit++; }, false);
  const storageSnap = () => { const s = {}; try { s.local = localStorage.length; s.session = sessionStorage.length; } catch (e) { s.local = s.session = 'unavailable'; } s.cookie = document.cookie; return JSON.stringify(s); };
  const storageBefore = storageSnap();
  const t0 = performance.now();

  /* ---------- navigation helper ---------- */
  function go(path) {
    return new Promise((resolve) => {
      const target = '#' + path;
      let done = false;
      const on = (e) => { done = true; window.removeEventListener('ssdc:rendered', on); setTimeout(() => resolve(e.detail), 30); };
      window.addEventListener('ssdc:rendered', on);
      if (location.hash === target) { window.dispatchEvent(new HashChangeEvent('hashchange')); }
      else location.hash = target;
      setTimeout(() => { if (!done) { window.removeEventListener('ssdc:rendered', on); resolve(null); } }, 3000);
    });
  }
  const waitRender = () => new Promise((resolve) => {
    const on = (e) => { window.removeEventListener('ssdc:rendered', on); setTimeout(() => resolve(e.detail), 30); };
    window.addEventListener('ssdc:rendered', on);
    setTimeout(() => resolve(null), 3000);
  });
  const internalPath = (a) => { const h = a.getAttribute('href') || ''; return h.startsWith('#/') ? (h.slice(1).split('?')[0].replace(/\/+$/, '') || '/') : null; };
  const resolvesOK = (p) => { try { return !A.resolve(p).notFound; } catch (e) { return false; } };
  const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';

  /* ---------- route list from the registry ---------- */
  function routeList() {
    const list = A.STATIC_PATHS.slice();
    A.Q.companies().forEach((c) => A.COMPANY_PAGES.forEach((p) => list.push(A.companyPath(c, p.key))));
    A.Q.projects().forEach((p) => list.push('/sectors-projects/projects/' + p.slug));
    A.SECTOR_PATHS().forEach((p) => list.push(p));
    A.DISTRICT_PATHS().forEach((p) => list.push(p));
    A.Q.news().forEach((n) => list.push((n.kind === 'release' ? '/news-media/releases/' : '/news-media/news/') + n.slug));
    return Array.from(new Set(list));
  }

  /* ---------- 1. every route ---------- */
  async function testRoutes() {
    const routes = routeList();
    metrics.routesTested = routes.length;
    const linkTargets = new Set();
    const badTargets = [];
    let smallTargets = [];
    for (const path of routes) {
      const d = await go(path);
      const main = $('#main');
      const h1s = $$('h1', document.body).filter((h) => !h.closest('dialog'));
      const text = main.innerText;
      const g = 'Route ' + path;
      check(g, 'renders (not a 404)', d && !d.notFound, d ? (d.notFound ? 'rendered not-found' : 'ok') : 'no render event');
      check(g, 'exactly one h1', h1s.length === 1, h1s.length + ' h1');
      check(g, 'route title set', document.title && !/undefined|null|NaN/.test(document.title) && (path === '/' || document.title !== 'SSDC — Simbu Sustainable Development Corporation'), document.title);
      check(g, 'no undefined/null/NaN text', !/\bundefined\b|\bNaN\b|\[object Object\]/.test(text), '');
      if (path !== '/') check(g, 'breadcrumb present, last item current', $('.crumbs [aria-current="page"]', main), '');
      const ids = $$('[id]').map((e) => e.id);
      const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
      check(g, 'unique element ids', !dup.length, dup.join(', '));
      const noAlt = $$('img', main).filter((i) => !i.hasAttribute('alt'));
      check(g, 'images carry alt attribute', !noAlt.length, noAlt.length + ' missing');
      const nameless = $$('a, button', main).filter((el) => visible(el) && !(el.textContent.trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')));
      check(g, 'links and buttons have accessible names', !nameless.length, nameless.length + ' unnamed');
      // heading order: no skipped levels inside main
      let prev = 1, skip = '';
      $$('h1,h2,h3,h4', main).forEach((h) => { const l = +h.tagName[1]; if (l > prev + 1 && !skip) skip = h.tagName + ' after H' + prev + ': ' + h.textContent.trim().slice(0, 40); prev = l; });
      check(g, 'heading levels not skipped', !skip, skip);
      const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      let culprits = '';
      if (over > 0) {
        const cw = document.documentElement.clientWidth;
        culprits = $$('body *').filter((el) => { const r = el.getBoundingClientRect(); return r.right > cw + 1 && r.width > 0 && !el.closest('dialog'); })
          .slice(0, 4).map((el) => el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' →' + Math.round(el.getBoundingClientRect().right)).join(', ');
      }
      check(g, 'no horizontal overflow at ' + innerWidth + 'px', over <= 0, over + 'px ' + culprits);
      // links on the page
      $$('a[href^="#/"]', main).forEach((a) => linkTargets.add(internalPath(a)));
      // touch targets for standalone controls (inline prose links excluded)
      $$('.btn, .text-link, .chip, .menu-toggle, .icon-btn, .header-contact, .subnav a, .index-list a, .crumbs a, .gallery-item, .filter input, .filter select, .field input, .field select', main.parentNode)
        .filter(visible).forEach((el) => {
          const r = el.getBoundingClientRect();
          // a labelled checkbox: the 24px box plus its clickable label form the target (WCAG 2.5.8 minimum 24px)
          if (el.type === 'checkbox') { if (r.height < 24 || !document.querySelector('label[for="' + el.id + '"]')) smallTargets.push(path + ' checkbox ' + Math.round(r.width) + '×' + Math.round(r.height)); return; }
          if (r.height < 44 || r.width < 24) smallTargets.push(path + ' ' + (el.className || el.tagName) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); });
    }
    // footer and menu links
    $$('#site-footer a[href^="#/"]').forEach((a) => linkTargets.add(internalPath(a)));
    A.openMenu();
    await sleep(60);
    $$('#site-menu a[href^="#/"]').forEach((a) => linkTargets.add(internalPath(a)));
    A.closeMenu(true);
    await sleep(30);
    linkTargets.forEach((p) => { if (!resolvesOK(p)) badTargets.push(p); });
    metrics.internalLinkTargets = linkTargets.size;
    check('Links', 'every internal link target resolves (main, footer, menu)', !badTargets.length, badTargets.length ? badTargets.join(', ') : linkTargets.size + ' unique targets');
    smallTargets = Array.from(new Set(smallTargets));
    check('Touch targets', 'standalone controls at least 44px high', !smallTargets.length, smallTargets.slice(0, 12).join(' | ') + (smallTargets.length > 12 ? ' …+' + (smallTargets.length - 12) : ''));
    // every registry route is linked from somewhere
    const unlinked = routes.filter((r) => !linkTargets.has(r) && r !== '/');
    check('Links', 'every registry route is reachable from a link', !unlinked.length, unlinked.join(', '));
  }

  /* ---------- 2. unknown routes, aliases, deep links, history ---------- */
  async function testRouting() {
    const cases = [
      ['/no-such-page', 'Page not found'],
      ['/companies/no-such-company', 'Company not found'],
      ['/companies/sirox-energy/no-such-section', 'Page not found'],
      ['/sectors-projects/projects/no-such-project', 'Project not found'],
      ['/sectors-projects/sectors/no-such-sector', 'Sector not found'],
      ['/sectors-projects/sectors/energy', 'Sector not found'],
      ['/news-media/news/no-such-article', 'Article not found'],
      ['/news-media/releases/no-such-release', 'Article not found']
    ];
    if (!A.MODE.test) cases.push(['/companies/fixture-test-subsidiary', 'Company not found']);
    for (const [p, title] of cases) {
      const d = await go(p);
      check('Routing', 'unknown ' + p + ' shows “' + title + '”', d && d.notFound && $('h1').textContent.trim() === title, $('h1') && $('h1').textContent.trim());
      check('Routing', 'unknown ' + p + ' offers a way back', $$('#main .actions a').length >= 2, '');
    }
    // aliases from the earlier one-page prototype
    location.hash = '#mandate';
    const d1 = await waitRender();
    check('Routing', 'legacy anchor #mandate redirects to /about/who-we-are', d1 && d1.path === '/about/who-we-are', d1 && d1.path);
    // trailing slash and case-insensitivity
    const d2 = await go('/About/Governance/');
    check('Routing', 'deep link normalises case and trailing slash', d2 && d2.path === '/about/governance' && !d2.notFound, d2 && d2.path);
    // back / forward
    await go('/sectors-projects');
    await go('/contact/careers');
    history.back();
    const b = await waitRender();
    check('Routing', 'browser Back returns to previous route', b && b.path === '/sectors-projects', b && b.path);
    history.forward();
    const f = await waitRender();
    check('Routing', 'browser Forward returns to next route', f && f.path === '/contact/careers', f && f.path);
    check('Routing', 'focus moves to the new page heading', document.activeElement && document.activeElement.tagName === 'H1', document.activeElement && document.activeElement.tagName);
    check('Routing', 'route change announced to assistive tech', /page loaded/.test($('#route-announcer').textContent), $('#route-announcer').textContent);
    // skip link
    const skip = $('.skip-link');
    skip.click();
    check('Routing', 'skip link moves focus to the main heading', document.activeElement && document.activeElement.tagName === 'H1', '');
  }

  /* ---------- 3. menu ---------- */
  async function testMenu() {
    await go('/about/governance');
    const btn = $('[data-menu-open]');
    const menu = $('#site-menu');
    btn.focus();
    btn.click();
    await sleep(80);
    check('Menu', 'opens as a modal dialog', menu.open && menu.matches(':modal'), '');
    check('Menu', 'menu button reports aria-expanded=true', btn.getAttribute('aria-expanded') === 'true', '');
    check('Menu', 'page scroll is locked', document.documentElement.classList.contains('menu-open') && getComputedStyle(document.documentElement).overflow === 'hidden', '');
    check('Menu', 'focus moves into the menu', menu.contains(document.activeElement), document.activeElement && document.activeElement.className);
    check('Menu', 'seven primary categories', $$('.menu-cat', menu).length === 7, $$('.menu-cat', menu).length);
    const cur = $('.menu-cat.is-current', menu);
    const allShut = () => $$('.menu-toggle', menu).every((x) => x.getAttribute('aria-expanded') === 'false') && $$('.menu-sub-wrap', menu).every((w) => w.hidden) && !$('.menu-cat.is-open', menu);
    check('Menu', 'opens with every section closed; the current category and page are only marked', cur && allShut() && $('a[aria-current="page"][href="#/about/governance"]', menu), '');
    const toggles = $$('.menu-toggle', menu);
    check('Menu', 'category toggles are buttons with aria-controls', toggles.length === 7 && toggles.every((t) => t.tagName === 'BUTTON' && document.getElementById(t.getAttribute('aria-controls'))), toggles.length);
    const t = toggles[3];
    const region = document.getElementById(t.getAttribute('aria-controls'));
    const before = t.getAttribute('aria-expanded');
    t.click();
    check('Menu', 'toggle expands a category', before === 'false' && t.getAttribute('aria-expanded') === 'true' && !region.hidden, '');
    t.click();
    check('Menu', 'toggle collapses it again', t.getAttribute('aria-expanded') === 'false' && region.hidden, '');
    check('Menu', 'contains search, companies, quick links and legal links', $('#menu-search-input', menu) && $$('.menu-companies a', menu).length === A.Q.companies().length && $$('.menu-quick a', menu).length > 0 && $$('.menu-legal a', menu).length >= 3, '');
    // phones (portrait, or landscape up to 500px tall): navigation and sub-options only; search is in the header and the
    // companies, quick links, social and legal links are in the footer. Tablets and desktop keep the full menu.
    const phoneMenu = matchMedia('(max-width: 767px), (max-width: 1023px) and (max-height: 500px) and (orientation: landscape)').matches;
    const extras = ['.menu-search-slot', '.menu-aside', '.menu-foot'].map((s) => $(s, menu));
    if (phoneMenu) {
      // phone menu: navigation, then social icons + Email updates, then Privacy / Terms / Accessibility / Sitemap; no search, companies or quick links
      const shown = (s) => $$(s, menu).filter(visible);
      // portrait phones: with every section closed, the whole menu (navigation, Stay connected, legal links) fits the screen
      if (innerWidth < 768 && innerHeight >= 560) {
        const wasOpen = $$('.menu-cat.is-open .menu-toggle', menu);
        wasOpen.forEach((t) => t.click());
        await sleep(60);
        check('Menu', 'phone: everything fits one screen while the sections are closed (no scrolling)', menu.scrollHeight <= menu.clientHeight + 1, menu.scrollHeight + ' vs ' + menu.clientHeight);
        const rowMid = (el) => { const r = el.getBoundingClientRect(); return Math.round(r.top + r.height / 2); };
        check('Menu', 'phone: social icons and Email updates share one row; category rows are at least 44px', new Set([$('[data-menu-subscribe]', menu), ...shown('.menu-social .social-icon')].map(rowMid)).size === 1 && $$('.menu-cat-link', menu).every((a) => a.getBoundingClientRect().height >= 43.5), '');
        wasOpen.forEach((t) => t.click());
        await sleep(60);
      }
      check('Menu', 'phone: no menu search, companies or quick links (search is in the header; the rest in the footer)', getComputedStyle($('.menu-search-slot', menu)).display === 'none' && !shown('.menu-companies a').length && !shown('.menu-quick a').length && visible($('.menu-nav', menu)), '');
      check('Menu', 'phone: social icons and Email updates shown below the navigation', shown('.menu-social .social-icon').length === 4 && shown('[data-menu-subscribe]').length === 1 && $('[data-menu-subscribe]', menu).getBoundingClientRect().top > $('.menu-nav', menu).getBoundingClientRect().bottom, '');
      const legal = shown('.menu-legal a').map((a) => a.textContent.trim());
      check('Menu', 'phone: Privacy, Terms of Use and Disclaimer, Accessibility and Sitemap shown', legal.join('|') === 'Privacy|Terms of Use and Disclaimer|Accessibility|Sitemap' && shown('.menu-legal a').every((a) => a.getBoundingClientRect().height >= 43.5), legal.join('|') + ' h=' + shown('.menu-legal a').map((a) => a.getBoundingClientRect().height.toFixed(2)).join(','));
      check('Menu', 'phone: removed items still reachable in the header or footer', !!$('[data-search-toggle]') && $$('#site-footer [data-footer-company]').length === A.Q.companies().length, '');
    } else {
      check('Menu', 'tablet/desktop: search, side panel and menu foot shown; Sitemap stays under Quick links only', extras.every((el) => getComputedStyle(el).display !== 'none') && !visible($('.menu-legal-phone', menu)), '');
      const mSocial = $$('.menu-social .social-icon', menu);
      check('Menu', 'social icons shown (4, labelled, unlinked until verified)', mSocial.length === 4 && mSocial.every((s) => /not yet verified/.test(s.getAttribute('aria-label'))) && !$$('.menu-social a', menu).length && mSocial.every(visible), mSocial.length);
    }
    const mSub = $('[data-menu-subscribe]', menu);
    mSub.focus();
    mSub.click();
    await sleep(40);
    const sd = $('#subscribe-dialog');
    check('Menu', '“Email updates” in the menu opens the sign-up dialog over the menu', sd.open && menu.open && sd.contains(document.activeElement), '');
    sd.close();
    await sleep(60);
    check('Menu', 'closing the sign-up dialog returns focus to the menu', menu.open && document.activeElement === mSub, document.activeElement && document.activeElement.className);
    // close via close button: focus returns to the menu button; the menu goes back to its initial state
    $$('.menu-toggle', menu).slice(0, 3).forEach((x) => x.click());
    const mIn = $('#menu-search-input', menu);
    if (mIn && visible(mIn)) { mIn.value = 'sirox'; mIn.dispatchEvent(new Event('input', { bubbles: true })); }
    menu.scrollTop = 200;
    await sleep(60);
    const dirty = $$('.menu-cat.is-open', menu).length;
    $('.menu-close', menu).click();
    await sleep(260);
    check('Menu', 'close button closes it', !menu.open, '');
    check('Menu', 'closing resets the menu: sections closed, search cleared, scrolled to the top', dirty === 3 && allShut() && (!mIn || mIn.value === '') && !menu.classList.contains('is-searching') && menu.scrollTop === 0, dirty + ' were open; search="' + (mIn ? mIn.value : '') + '"');
    btn.click(); await sleep(80);
    check('Menu', 'reopening shows the initial state again', menu.open && allShut() && menu.scrollTop === 0, '');
    A.closeMenu(true); await sleep(40);
    check('Menu', 'scroll lock released', !document.documentElement.classList.contains('menu-open'), '');
    check('Menu', 'focus returns to the menu button', document.activeElement === btn, document.activeElement && document.activeElement.className);
    check('Menu', 'menu button reports aria-expanded=false', btn.getAttribute('aria-expanded') === 'false', '');
    // navigating from the menu closes it and lands on the page
    btn.click();
    await sleep(80);
    const link = $('#site-menu a[href="#/invest-partner/faq"]');
    const expandInvest = $('#site-menu .menu-toggle[aria-controls="menu-sub-invest"]');
    if (expandInvest && expandInvest.getAttribute('aria-expanded') === 'false') expandInvest.click();
    const p = waitRender();
    link.click();
    const d = await p;
    await sleep(60);
    check('Menu', 'selecting a menu link navigates and closes the menu', d && d.path === '/invest-partner/faq' && !menu.open && !document.documentElement.classList.contains('menu-open'), (d && d.path) + ' open=' + menu.open + ' lock=' + document.documentElement.classList.contains('menu-open'));
    check('Menu', 'after menu navigation focus is on the new heading', document.activeElement && document.activeElement.tagName === 'H1', '');
  }

  /* ---------- 4. search ---------- */
  async function testSearch() {
    await go('/');
    const toggle = $('[data-search-toggle]');
    const menu = $('#site-menu');
    const panel = $('.menu-search-slot', menu);
    const input = $('#menu-search-input');
    const type = (v) => { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); };
    const openS = async () => { toggle.focus(); toggle.click(); await sleep(80); };
    const closeS = async () => { A.closeMenu(true); await sleep(40); };
    check('Hero', 'no tag above the hero headline (company name is in the ribbon)', !$('.hero .eyebrow') && $('.hero h1').previousElementSibling === null, '');
    check('Search', 'search stays closed until the icon is used; the old header search line is gone', !menu.open && !$('#header-search') && toggle.getAttribute('aria-expanded') === 'false', '');
    await openS();
    check('Search', 'search icon drops the menu sheet in search mode (modal, page scroll locked)', menu.open && menu.matches(':modal') && menu.classList.contains('is-search') && toggle.getAttribute('aria-expanded') === 'true' && $('[data-menu-open]').getAttribute('aria-expanded') === 'false' && document.documentElement.classList.contains('menu-open'), menu.className);
    if (innerWidth >= 1024) {
      const cl = $$('.menu-cat-link', menu).filter(visible);
      const linkPx = cl.length ? parseFloat(getComputedStyle(cl[0]).fontSize) : 0, inPx = parseFloat(getComputedStyle(input).fontSize);
      check('Search', 'desktop: search mode shows the navigation options, all closed, in small type below a larger search line', visible($('.menu-nav', menu)) && cl.length === 7 && !$('.menu-cat.is-open', menu) && linkPx <= 16.5 && inPx >= linkPx * 1.4 && cl.every((a) => a.getBoundingClientRect().height >= 43.5) && input.getBoundingClientRect().bottom < cl[0].getBoundingClientRect().top, linkPx + 'px options / ' + inPx + 'px search');
      check('Search', 'desktop: the search line is pushed down from the top bar', input.getBoundingClientRect().top - $('.menu-top', menu).getBoundingClientRect().bottom >= 24, Math.round(input.getBoundingClientRect().top - $('.menu-top', menu).getBoundingClientRect().bottom) + 'px');
    } else check('Search', 'phone/tablet: search mode leaves out the navigation list', !visible($('.menu-nav', menu)) && !$$('.menu-cat-link, .menu-toggle', menu).some(visible), '');
    check('Search', 'search mode keeps companies, quick links, social icons, Email updates and legal links', $$('.menu-companies a', menu).filter(visible).length === A.Q.companies().length && $$('.menu-quick a', menu).filter(visible).length >= 4 && $$('.menu-social .social-icon', menu).filter(visible).length === 4 && visible($('[data-menu-subscribe]', menu)) && $$('.menu-legal a', menu).filter(visible).length >= 3, '');
    check('Search', 'only the search line takes focus on opening', document.activeElement === input && visible(input), document.activeElement && (document.activeElement.id || document.activeElement.className));
    const hs = getComputedStyle(input);
    check('Search', 'search is a single line: underline only, no box, no icon, “Search…” placeholder', hs.backgroundColor === 'rgba(0, 0, 0, 0)' && hs.borderBottomStyle === 'solid' && parseFloat(hs.borderBottomWidth) === 1 && hs.borderTopStyle === 'none' && hs.borderLeftStyle === 'none' && hs.boxShadow === 'none' && (hs.outlineStyle === 'none' || parseFloat(hs.outlineWidth) === 0) && input.placeholder === 'Search…' && !$('svg', panel), hs.borderBottomWidth + ' / ' + hs.outlineStyle);
    check('Search', 'the sheet is labelled Search and its close button Close search', menu.getAttribute('aria-label') === 'Search' && $('.menu-close', menu).getAttribute('aria-label') === 'Close search', menu.getAttribute('aria-label'));
    check('Search', 'search input is at least 44px tall and the sheet does not scroll sideways', input.getBoundingClientRect().height >= 44 && menu.scrollWidth <= menu.clientWidth + 1, Math.round(input.getBoundingClientRect().height) + 'px');
    type('sirox');
    const hits = $$('.search-results a', panel);
    check('Search', '“sirox” finds the company', hits.some((a) => a.getAttribute('href') === '#/companies/sirox-energy'), hits.length + ' results');
    check('Search', 'matches are highlighted', $('.search-results mark', panel), '');
    check('Search', 'result count announced', /result/.test($('.search-status', panel).textContent), $('.search-status', panel).textContent);
    const chips = $$('.chip', panel);
    check('Search', 'type filter chips shown (with aria-pressed)', chips.length >= 2 && chips[0].getAttribute('aria-pressed') === 'true', chips.map((c) => c.textContent).join(','));
    const coChip = chips.find((c) => c.dataset.type === 'Companies');
    if (coChip) {
      coChip.click();
      const types = $$('.search-type', panel).map((s) => s.textContent);
      check('Search', 'Companies chip filters results to companies', types.length && types.every((t) => t === 'Companies') && $('.chip[data-type="Companies"]', panel).getAttribute('aria-pressed') === 'true', types.join(','));
    }
    const allChip = $('.chip[data-type="All"]', panel);
    if (allChip) allChip.click();
    check('Search', 'using a filter chip keeps the search sheet open', menu.open && menu.classList.contains('is-search'), '');
    type('governance board');
    check('Search', 'multi-word query matches', $$('.search-results a', panel).some((a) => a.getAttribute('href') === '#/about/governance'), '');
    // site-wide: words that appear only in page content are found, and every page gives the same results
    const hitPaths = () => $$('.search-results a', panel).map((a) => a.getAttribute('href')).join(',');
    type('kundiawa');
    const fromHome = hitPaths();
    check('Search', 'finds words inside page content (“Kundiawa” → Why Invest in Simbu)', fromHome.includes('#/invest-partner/why-simbu'), fromHome);
    check('Search', 'content matches show an excerpt with the word highlighted', /kundiawa/i.test(($('.search-results a[href="#/invest-partner/why-simbu"] mark', panel) || {}).textContent || ''), '');
    check('Search', 'status says results cover the whole website', /across the whole website/.test($('.search-status', panel).textContent), $('.search-status', panel).textContent);
    type('qzxv');
    check('Search', 'no-results state with suggestions', /No results/.test($('.search-status', panel).textContent) && $$('.search-suggest a', panel).length >= 3, $('.search-status', panel).textContent);
    type('faq');
    const p = waitRender();
    $('.search-results a', panel).click();
    const d = await p;
    await sleep(60);
    check('Search', 'choosing a result navigates and closes the sheet', d && !d.notFound && !menu.open && !document.documentElement.classList.contains('menu-open'), d && d.path);
    await openS();
    type('energy');
    $('.menu-close', menu).click();
    await sleep(260);
    check('Search', 'closing clears the query, releases the scroll lock and returns focus to the search icon', !menu.open && input.value === '' && !menu.classList.contains('is-search') && !menu.classList.contains('is-searching') && toggle.getAttribute('aria-expanded') === 'false' && !document.documentElement.classList.contains('menu-open') && document.activeElement === toggle, document.activeElement && document.activeElement.className);
    // the hamburger still opens the full menu, with its navigation list, after search mode was used
    A.openMenu();
    await sleep(60);
    check('Search', 'the menu button still opens the full menu with its navigation list', menu.open && !menu.classList.contains('is-search') && visible($('.menu-nav', menu)) && $$('.menu-cat-link', menu).filter(visible).length === 7 && menu.getAttribute('aria-label') === 'Site menu' && $('.menu-close', menu).getAttribute('aria-label') === 'Close menu', '');
    await closeS();
    // the same overall search from interior pages
    for (const p of ['/about', '/contact/careers', '/companies/sirox-energy/news']) {
      await go(p);
      await openS();
      type('kundiawa');
      check('Search', 'on ' + p + ': same site-wide results as from the homepage', menu.classList.contains('is-search') && document.activeElement === input && hitPaths() === fromHome, hitPaths());
      await closeS();
    }
    // from far down a page the sheet still opens over the content
    await go('/');
    window.scrollTo(0, 1600);
    window.dispatchEvent(new Event('scroll'));
    await sleep(60);
    await openS();
    check('Search', 'opens from the body of a page as well as over the hero', menu.open && menu.classList.contains('is-search') && document.activeElement === input, '');
    await closeS();
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event('scroll'));
    await sleep(20);
    metrics.searchIndexSize = A.searchIndex().length;
  }

  /* ---------- 5. forms ---------- */
  function fill(form, values) {
    Object.keys(values).forEach((k) => {
      const el = form.elements[k];
      if (el.type === 'checkbox') { el.checked = !!values[k]; el.dispatchEvent(new Event('change', { bubbles: true })); }
      else { el.value = values[k]; el.dispatchEvent(new Event('input', { bubbles: true })); }
    });
  }
  async function submitForm(form) {
    form.querySelector('[type="submit"]').click();
    await sleep(20);
  }
  async function testForm(path, key, required, good) {
    await go(path);
    const form = $('form[data-form="' + key + '"]');
    const wrap = form.closest('[data-form-wrap]');
    const summary = $('.error-summary', wrap);
    const g = 'Form ' + key;
    check(g, 'has a prototype notice (nothing sent or stored)', /Nothing is sent/.test($('.prototype-note', wrap).textContent), '');
    check(g, 'every control has a label', $$('input, select, textarea', form).every((el) => form.querySelector('label[for="' + el.id + '"]')), '');
    await submitForm(form);
    const errs = $$('li', summary).length;
    check(g, 'empty submit shows error summary', !summary.hidden && errs === required, errs + ' errors (expected ' + required + ')');
    check(g, 'error summary receives focus', document.activeElement === summary, '');
    check(g, 'invalid fields flagged with aria-invalid and inline message', $$('[aria-invalid="true"]', form).length === required && $$('.field-error:not([hidden])', form).length === required, '');
    const firstLink = $('a', summary);
    firstLink.click();
    check(g, 'summary link moves focus to the field', document.activeElement && document.activeElement.id === firstLink.dataset.focus, '');
    if (form.elements.email) {
      fill(form, Object.assign({}, good, { email: 'not-an-email' }));
      await submitForm(form);
      check(g, 'bad email format is rejected with guidance', /correct format/.test($('#' + form.elements.email.id + '-error').textContent), $('#' + form.elements.email.id + '-error').textContent);
    }
    fill(form, good);
    await submitForm(form);
    const done = $('.form-done', wrap);
    check(g, 'valid entry shows “nothing was sent” confirmation', !done.hidden && form.hidden && /nothing was sent/i.test(done.textContent), '');
    check(g, 'confirmation receives focus', document.activeElement === done, '');
    check(g, 'entries cleared after preview', $$('input:not([type=checkbox]), textarea', form).every((el) => el.value === '') , '');
    $('[data-form-restart]', wrap).click();
    check(g, '“Start again” restores the form', !form.hidden && done.hidden, '');
    // reset clears errors
    await submitForm(form);
    form.reset();
    await sleep(20);
    check(g, 'Clear form removes errors', summary.hidden && !$$('[aria-invalid]', form).length, '');
  }
  async function testForms() {
    await testForm('/contact', 'contact', 4, { name: 'Test Person', email: 'test@example.com', topic: 'General enquiry', message: 'Hello' });
    await testForm('/invest-partner/enquiry', 'enquiry', 5, { name: 'Test Person', organisation: 'Example Ltd', email: 'test@example.com', interest: 'Energy', message: 'Interested in energy.' });
    await testForm('/contact/community-feedback', 'feedback', 3, { topic: 'Suggestion', message: 'A suggestion', consent: true });
    const form = $('form[data-form="feedback"]');
    fill(form, { anonymous: true });
    check('Form feedback', 'anonymous option hides name and contact fields', $$('.is-identity', form).every((n) => n.hidden), '');
    fill(form, { anonymous: false });
    check('Form feedback', 'unticking anonymous shows them again', $$('.is-identity', form).every((n) => !n.hidden), '');
    // subscribe dialog from the footer
    const sb = $('[data-subscribe]');
    sb.click();
    await sleep(40);
    const dlg = $('#subscribe-dialog');
    check('Subscribe', 'Connect card “Email updates” opens a modal dialog with focus inside', dlg.open && dlg.contains(document.activeElement), '');
    const sf = $('form', dlg);
    await submitForm(sf);
    check('Subscribe', 'empty email rejected', !$('.error-summary', dlg).hidden, '');
    fill(sf, { email: 'test@example.com' });
    await submitForm(sf);
    check('Subscribe', 'valid email shows non-sending confirmation', !$('.form-done', dlg).hidden, '');
    dlg.close();
    check('Subscribe', 'dialog closes', !dlg.open, '');
  }

  /* ---------- 6. components ---------- */
  async function testComponents() {
    // prospective sectors: every card has a button that opens its own dedicated page
    await go('/sectors-projects/sectors');
    const pros = A.Q.sectors().filter((x) => x.stage === 'prospective');
    const cards = $$('#main .sector-cards > li');
    const cardBtns = cards.map((li) => $('a.btn', li));
    check('Sectors', 'each prospective sector card has a button (' + pros.length + ')', cards.length === pros.length && cardBtns.every((b) => b && /^Explore /.test(b.textContent)), cards.length);
    check('Sectors', 'card buttons point to the dedicated sector pages', pros.every((x, i) => cardBtns[i] && cardBtns[i].getAttribute('href') === '#' + A.sectorPath(x)), cardBtns.map((b) => b && b.getAttribute('href')).join(' '));
    for (const x of pros) {
      await go('/sectors-projects/sectors');
      const b = $$('#main .sector-cards a.btn').find((a) => a.getAttribute('href') === '#' + A.sectorPath(x));
      b.click();
      const d = await waitRender();
      check('Sectors', x.title + ': button opens its dedicated page', d && d.path === A.sectorPath(x) && !d.notFound && $('h1').textContent.trim() === x.title + '.', d && d.path);
      check('Sectors', x.title + ': page marked prospective, with source and no implied activity', !!$('.masthead .tag') && /Prospective/.test($('.masthead .tag').textContent) && $('#main').textContent.includes(x.source) && /not yet active/i.test($('#main').textContent), '');
      check('Sectors', x.title + ': breadcrumb back to Sectors of Focus and links to the other prospective sectors', !!$('.crumbs a[href="#/sectors-projects/sectors"]') && pros.filter((o) => o.id !== x.id).every((o) => $('#main a[href="#' + A.sectorPath(o) + '"]')), '');
      check('Sectors', x.title + ': enquiry and back buttons', !!$('#main a.btn[href="#/invest-partner/enquiry"]') && !!$('#main a.btn[href="#/sectors-projects/sectors"]'), '');
    }
    await go('/');
    check('Sectors', 'homepage prospective sectors link to their dedicated pages', pros.every((x) => $('#main .sector-mini a[href="#' + A.sectorPath(x) + '"]')), '');
    check('Sectors', 'search lists each prospective sector with its dedicated page', pros.every((x) => A.searchIndex().some((i) => i.type === 'Sectors' && i.path === A.sectorPath(x))), '');

    // districts: six dedicated pages, linked from Why Invest in Simbu
    const dps = A.DISTRICT_PATHS();
    check('Districts', 'six district pages are registered and resolve', dps.length === 6 && dps.every(resolvesOK), dps.join(' '));
    await go('/invest-partner/why-simbu');
    const dLinks = $$('#main .district-list a');
    check('Districts', 'Why Invest in Simbu links every district to its page, each with an arrow', dLinks.length === 6 && dLinks.every((a, i) => a.getAttribute('href') === '#' + dps[i] && !!a.querySelector('svg.arrow')), dLinks.map((a) => a.getAttribute('href')).join(' '));
    check('Districts', 'district links are at least 44px tall', dLinks.every((a) => a.getBoundingClientRect().height >= 44), dLinks.map((a) => Math.round(a.getBoundingClientRect().height)).join(' '));
    await go('/sitemap');
    const smLinks = new Set($$('#main .sitemap a').map((a) => a.getAttribute('href')));
    const smWant = A.STATIC_PATHS.concat(A.SECTOR_PATHS(), dps);
    A.Q.companies().forEach((c) => A.COMPANY_PAGES.forEach((k) => smWant.push(A.companyPath(c, k.key))));
    const smMissing = smWant.filter((p) => !smLinks.has('#' + p));
    check('Sitemap', 'lists every standing page, including the six district pages', smMissing.length === 0, smMissing.join(' ') || smLinks.size + ' links');
    const smWhy = $$('#main .sitemap a').find((a) => a.getAttribute('href') === '#/invest-partner/why-simbu');
    const smKids = smWhy ? $$(':scope > ul a', smWhy.parentNode).map((a) => a.getAttribute('href')) : [];
    check('Sitemap', 'the six districts sit under Why Invest in Simbu, in order', smKids.length === 6 && smKids.every((h, i) => h === '#' + dps[i]), smKids.join(' '));
    for (const p of dps) {
      const d = await go(p);
      const secs = $$('#main section.district-section');
      const topics = secs.map((s) => s.querySelector('h2').textContent.trim());
      check('Districts', p + ': opens with six full sections, each labelled by its own heading and holding a content-needed note or an empty state', d && d.path === p && !d.notFound && secs.length === 6 && !$('#main .district-topics') && secs.every((s) => s.getAttribute('aria-labelledby') === s.querySelector('h2').id && !!s.querySelector('.pending, .empty')), topics.join(' | '));
      const jumps = $$('#main .district-jump [data-jump]');
      if (innerWidth < 768) {
        const rows = $$('#main .district-cards, #main .district-pictures');
        const oneRow = (ul) => Array.from(ul.children).every((li) => Math.abs(li.getBoundingClientRect().top - ul.children[0].getBoundingClientRect().top) < 2);
        check('Districts', p + ': on phones every card row and the picture row is a single line that scrolls sideways, and the page itself does not', rows.length === 7 && rows.every((ul) => oneRow(ul) && ul.scrollWidth > ul.clientWidth + 10) && document.documentElement.scrollWidth <= innerWidth + 1, rows.map((ul) => ul.clientWidth + '/' + ul.scrollWidth).join(' '));
        const cds = $$('#main .district-card');
        // looping: copies before and after the real set, hidden from assistive technology and the keyboard; scrolling past either end wraps
        const lp = rows[0];
        const clones = $$(':scope > li.is-clone', lp), real = $$(':scope > li:not(.is-clone)', lp);
        check('Districts', p + ': on phones each row loops: a hidden, inert copy of the set sits before and after the real cards', rows.every((ul) => ul.dataset.loop === '1' && $$(':scope > li.is-clone', ul).length === 2 * $$(':scope > li:not(.is-clone)', ul).length && $$(':scope > li.is-clone', ul).every((c) => c.getAttribute('aria-hidden') === 'true' && c.inert && !c.querySelector('[tabindex]') && !c.hasAttribute('tabindex'))), clones.length + ' copies of ' + real.length);
        const setW = clones.find((c) => c.classList.contains('is-after')).offsetLeft - real[0].offsetLeft;
        lp.style.scrollSnapType = 'none';
        lp.scrollLeft = setW * 1.8; await sleep(140);
        const wrappedFwd = lp.scrollLeft < setW * 1.5;
        lp.scrollLeft = setW * .2; await sleep(140);
        const wrappedBack = lp.scrollLeft >= setW * .5;
        lp.style.scrollSnapType = '';
        check('Districts', p + ': on phones scrolling past the last card arrives at the first, and back past the first arrives at the last', wrappedFwd && wrappedBack, 'forward ' + wrappedFwd + ', back ' + wrappedBack + ', set ' + setW);
        check('Districts', p + ': on phones cards keep the wide 7:4 shape and no card text is cut off', cds.every((c) => Math.abs(c.getBoundingClientRect().width / c.getBoundingClientRect().height - 1.75) < .03 && c.scrollHeight <= c.clientHeight + 1), cds.map((c) => (c.getBoundingClientRect().width / c.getBoundingClientRect().height).toFixed(2)).join(' '));
      }
      check('Districts', p + ': every section has at least three placeholder cards, each with a title and a description that is in the page for assistive technology', secs.every((s) => { const cs = Array.from(s.querySelectorAll('.district-card:not(.is-clone)')); return cs.length >= 3 && cs.every((c) => c.querySelector('h3').textContent.trim() && c.querySelector('.district-card-detail').textContent.trim() && c.tabIndex === 0); }), secs.map((s) => s.querySelectorAll('.district-card:not(.is-clone)').length).join(' '));
      check('Districts', p + ': "On this page" lists the six sections in order, with targets that exist and rows at least 44px tall', jumps.length === 6 && jumps.every((b, i) => document.getElementById(b.dataset.jump) === secs[i].querySelector('h2') && b.getBoundingClientRect().height >= 44), jumps.map((b) => b.dataset.jump).join(' '));
      check('Districts', p + ': breadcrumb back to Why Invest in Simbu and links to the other five districts', !!$('.crumbs a[href="#/invest-partner/why-simbu"]') && dps.filter((o) => o !== p).every((o) => $('#main a[href="#' + o + '"]')), '');
    }
    check('Districts', 'search lists every district page', dps.every((p) => A.searchIndex().some((i) => i.path === p)), '');
    await go('/invest-partner/faq');
    const items = $$('#main details.acc-item');
    check('Accordion', 'FAQ accordion items are details/summary', items.length >= 3, items.length);
    const s = $('summary', items[0]);
    s.click();
    check('Accordion', 'activating a question opens it', items[0].open, '');
    s.click();
    check('Accordion', 'activating again closes it', !items[0].open, '');
    await go('/about/who-we-are');
    const named = $$('#main details[name="values"]');
    if (named.length) {
      $('summary', named[0]).click(); $('summary', named[1]).click();
      check('Accordion', 'values accordion opens one item at a time (exclusive group)', named[1].open && (!named[0].open || !('name' in HTMLDetailsElement.prototype)), named.map((d) => d.open).join(','));
    }
    // lightbox
    await go('/news-media/gallery');
    const g = $$('.gallery-item');
    check('Gallery', 'gallery shows only approved items in this mode', g.length === A.Q.gallery().length, g.length);
    if (g.length) {
      g[0].focus();
      g[0].click();
      await sleep(30);
      const lb = $('#lightbox');
      check('Gallery', 'image opens in a modal viewer with caption and count', lb.open && /1 of/.test($('.lightbox-count', lb).textContent) && $('.lightbox-caption', lb).textContent.length > 0, $('.lightbox-count', lb).textContent);
      if (g.length > 1) {
        $('[data-lb="next"]', lb).click();
        check('Gallery', 'Next moves to the following image', /^2 of/.test($('.lightbox-count', lb).textContent), $('.lightbox-count', lb).textContent);
        $('[data-lb="prev"]', lb).click();
        check('Gallery', 'Previous moves back', /^1 of/.test($('.lightbox-count', lb).textContent), '');
      } else check('Gallery', 'prev/next disabled for a single image', $('[data-lb="next"]', lb).disabled, '');
      lb.close();
      await sleep(100);
      check('Gallery', 'closing returns focus to the thumbnail', document.activeElement === g[0], '');
    }
    // header state
    await go('/');
    const header = $('.site-header');
    check('Header', 'transparent over the hero', !header.classList.contains('is-solid'), header.className);
    window.scrollTo(0, innerHeight * 1.5);
    window.dispatchEvent(new Event('scroll'));
    await sleep(250);
    check('Header', 'blurred overlay after leaving the hero', header.classList.contains('is-solid'), header.className + ' scrollY=' + Math.round(scrollY) + ' heroBottom=' + Math.round($('[data-hero]').getBoundingClientRect().bottom) + ' docH=' + document.documentElement.scrollHeight + ' ov=' + getComputedStyle(document.documentElement).overflow);
    // ribbon: hidden while scrolling down (header moves up to the top), back on a scroll up
    await sleep(250);
    const rib = $('.ribbon'), root = document.documentElement;
    const ribGone = () => rib.getBoundingClientRect().bottom <= 0.5 && header.getBoundingClientRect().top <= 0.5;
    check('Header', 'scrolling down hides the ribbon and the header moves up into its place', root.classList.contains('ribbon-hidden') && ribGone(), root.className + ' ribbonBottom=' + Math.round(rib.getBoundingClientRect().bottom) + ' headerTop=' + Math.round(header.getBoundingClientRect().top));
    window.scrollTo(0, scrollY - 120);
    window.dispatchEvent(new Event('scroll'));
    await sleep(450);
    check('Header', 'scrolling up brings the ribbon back above the header', !root.classList.contains('ribbon-hidden') && Math.abs(rib.getBoundingClientRect().top) < 0.5 && Math.abs(header.getBoundingClientRect().top - rib.offsetHeight) < 0.5, root.className + ' headerTop=' + Math.round(header.getBoundingClientRect().top));
    window.scrollTo(0, 0);
    await sleep(120);
    check('Header', 'ribbon shows company name', /Simbu Sustainable Development Corporation/i.test($('.ribbon').textContent), '');
    check('Header', 'contact pill in header links to /contact', $('.header-contact').getAttribute('href') === '#/contact', '');
    check('Connect card', 'social icons are unlinked “pending verification” labels', $$('#main .contact-card .social a').length === 0 && $$('#main .contact-card .social-icon').length === 4, '');
    check('Footer', 'no Email updates button or social icons (they live in the Connect card)', !$('#site-footer [data-subscribe]') && !$('#site-footer .social'), '');
    // footer groups: disclosure rows on phones, open lists from 768px; every link is present either way
    const fGroups = $$('#site-footer .footer-group').filter((gr) => $$('li a', gr).length);
    const fToggles = fGroups.map((gr) => $('.footer-toggle', gr));
    check('Footer', 'every group with links has a labelled toggle wired to its list', fGroups.length > 0 && fToggles.every((t, i) => t && t.getAttribute('aria-controls') === $('ul', fGroups[i]).id && /links$/.test(t.textContent.trim())), fGroups.length);
    if (innerWidth < 768) {
      check('Footer', 'phone: groups start collapsed (lists hidden, toggles 48px)', fGroups.every((gr) => $('ul', gr).offsetParent === null) && fToggles.every((t) => t.offsetWidth >= 44 && t.offsetHeight >= 44), '');
      fToggles[0].click();
      check('Footer', 'phone: a toggle opens its group and reports it', fToggles[0].getAttribute('aria-expanded') === 'true' && $('ul', fGroups[0]).offsetParent !== null, '');
      fToggles[0].click();
      check('Footer', 'phone: the same toggle closes it again', fToggles[0].getAttribute('aria-expanded') === 'false' && $('ul', fGroups[0]).offsetParent === null, '');
      check('Footer', 'phone: group headings still link to their overview pages', fGroups.every((gr) => $('h2 a', gr).offsetParent !== null), '');
    } else check('Footer', 'tablet/desktop: lists open and toggles hidden', fGroups.every((gr) => $('ul', gr).offsetParent !== null) && fToggles.every((t) => t.offsetParent === null), '');
    check('Contact card', 'shown on non-contact pages', $('#main .contact-card'), '');
    { const cc = $('#main .contact-card'), act = cc && $('.contact-actions', cc);
      check('Contact card', 'carries Email updates and the four social icons, no contact link (the header has Contact)', act && $('[data-subscribe]', act) && $$('.social-icon', act).length === 4 && !cc.querySelector('a[href*="contact"]'), '');
      const bt = act ? $('[data-subscribe]', act).getBoundingClientRect() : { height: 0 };
      check('Contact card', 'Email updates is at least 44px tall', bt.height >= 43.5, Math.round(bt.height));
      // one row on tablets and phones (as on desktop from 1366px; 1024–1365 desktop windows still wrap, unchanged): the button and the four glyphs share a centre line and the last glyph stays inside the card's text edge
      const mids = act ? [$('[data-subscribe]', act), ...$$('.social-icon', act)].map((el) => { const r = el.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }) : [];
      const glyphs = act ? $$('.social-icon svg', act).map((g) => g.getBoundingClientRect()) : [];
      const textRight = cc ? cc.getBoundingClientRect().right - parseFloat(getComputedStyle(cc).paddingRight) : 0;
      if (innerWidth < 1024 || innerWidth >= 1366) check('Contact card', 'Email updates and the social icons sit on one row inside the card', new Set(mids).size === 1 && glyphs.length === 4 && glyphs[3].right <= textRight + .5 && glyphs.every((g, k) => g.width >= 20 && (!k || g.left - glyphs[k - 1].right >= 10)), mids.join(',') + ' | ' + Math.round(textRight - (glyphs[3] ? glyphs[3].right : 0))); }
    // breadcrumbs: every visible crumb link is a 44×44 target; on phones the current page (already the H1) is kept for screen readers only
    await go('/about/governance');
    const crumbLinks = $$('.crumbs a').filter((a) => a.getClientRects().length);
    check('Breadcrumbs', 'crumb links are at least 44×44', crumbLinks.length >= 2 && crumbLinks.every((a) => { const r = a.getBoundingClientRect(); return r.width >= 43.5 && r.height >= 43.5; }), crumbLinks.map((a) => Math.round(a.getBoundingClientRect().width) + 'x' + Math.round(a.getBoundingClientRect().height)).join(' '));
    const curCrumb = $('.crumbs li:last-child');
    if (innerWidth < 768) check('Breadcrumbs', 'phone: current-page crumb visually hidden but still in the accessibility tree', curCrumb.getBoundingClientRect().width <= 1 && getComputedStyle(curCrumb).display !== 'none' && curCrumb.textContent.trim().length > 0, '');
    else check('Breadcrumbs', 'tablet/desktop: full trail visible', curCrumb.getBoundingClientRect().width > 1, '');
    check('Breadcrumbs', 'first crumb aligns with the page gutter', Math.abs($('.crumbs li:first-child a').getBoundingClientRect().left + 7 - $('.masthead-inner').getBoundingClientRect().left - parseFloat(getComputedStyle($('.masthead-inner')).paddingLeft)) <= 1, '');
    await go('/contact');
    check('Contact card', 'also shown on the contact pages (it no longer links to contact)', $('#main .contact-card [data-subscribe]'), '');
    // filters and article copy link only exist when there is data
    if (A.Q.projects().length) {
      await go('/sectors-projects/pipeline');
      const f = $('[data-filter="pipeline"]');
      check('Filters', 'pipeline filter bar and count shown', f && /shown/.test($('[data-count="pipeline"]').textContent), $('[data-count="pipeline"]').textContent);
      f.elements.status.value = 'Completed'; f.dispatchEvent(new Event('change', { bubbles: true }));
      check('Filters', 'non-matching filter shows empty state', /No projects match/.test($('[data-results="pipeline"]').textContent), $('[data-count="pipeline"]').textContent);
      check('Filters', 'applied-filter count names how many selects are set', /^1 applied$/.test($('[data-active="pipeline"]').textContent), $('[data-active="pipeline"]').textContent);
      f.reset(); await sleep(20);
      check('Filters', 'reset restores results', $$('[data-results="pipeline"] .card').length === A.Q.projects().length, '');
      check('Filters', 'reset clears the applied count', $('[data-active="pipeline"]').textContent === '', $('[data-active="pipeline"]').textContent);
      const ft = $('.filters-toggle', f), sel = f.elements.status;
      if (innerWidth < 768) {
        check('Filters', 'phone: selects fold behind a Filters toggle (search stays visible)', ft && ft.offsetHeight >= 44 && sel.offsetParent === null && (!f.elements.q || f.elements.q.offsetParent !== null), ft && ft.offsetHeight);
        ft.click();
        check('Filters', 'phone: toggle opens the panel and reports it', ft.getAttribute('aria-expanded') === 'true' && sel.offsetParent !== null, ft.getAttribute('aria-expanded'));
        ft.click();
        check('Filters', 'phone: toggle closes the panel again', ft.getAttribute('aria-expanded') === 'false' && sel.offsetParent === null, '');
      } else check('Filters', 'tablet/desktop: selects inline, no toggle', (!ft || ft.offsetParent === null) && sel.offsetParent !== null, '');
    } else {
      await go('/sectors-projects/pipeline');
      check('Filters', 'no filter bar when there is nothing to filter (empty state instead)', !$('[data-filter="pipeline"]') && $('#main .empty'), '');
    }
    const n = A.Q.news()[0];
    if (n) {
      await go((n.kind === 'release' ? '/news-media/releases/' : '/news-media/news/') + n.slug);
      $('[data-copy-link]').click();
      await sleep(1500);
      check('Article', 'copy link gives feedback (copied or fallback with URL)', $('.copy-status').textContent.length > 0, $('.copy-status').textContent);
    }
  }

  /* ---------- 7. dynamic company proof ---------- */
  async function testDynamic() {
    const FIX = 'Fixture Test Subsidiary (Fictional)';
    const expect = A.MODE.test ? 1 : 0;
    const g = 'Dynamic company (' + (A.MODE.test ? 'fixture enabled' : 'fixture disabled') + ')';
    const countLinks = (root, href) => root ? $$('a[href="' + href + '"]', root).length : 0;
    const href = '#/companies/fixture-test-subsidiary';
    A.openMenu(); await sleep(60);
    const menuNav = countLinks($('#site-menu .menu-nav'), href);
    const menuAside = countLinks($('#site-menu .menu-companies'), href);
    A.closeMenu(true); await sleep(30);
    // company subnav: one column of full-width rows on phones
    await go(A.companyPath(A.Q.companies()[0], ''));
    { const sn = $$('.subnav a').map((a) => a.getBoundingClientRect());
      if (innerWidth < 768) check('Company subnav', 'phone: links are stacked in a single column, each at least 44px tall', sn.length >= 4 && sn.every((r, k) => r.height >= 43.5 && Math.abs(r.left - sn[0].left) < 1 && (!k || r.top >= sn[k - 1].bottom - 1)) && getComputedStyle($('.subnav')).position === 'static', sn.length + ' links');
      else check('Company subnav', 'tablet/desktop: links sit in a row', sn.length >= 4 && sn[1].left > sn[0].right - 1, ''); }
    await go('/companies');
    const groupDir = $$('#main .card-company .card-link').filter((a) => a.getAttribute('href') === href).length;
    const groupTree = countLinks($('#main .tree'), href);
    await go('/');
    const homeCards = $$('#main .card-company .card-link').filter((a) => a.getAttribute('href') === href).length;
    const homeTree = countLinks($('#main .tree'), href);
    const footer = countLinks($('#site-footer'), href);
    const search = A.searchIndex().filter((i) => i.type === 'Companies' && i.path === '/companies/fixture-test-subsidiary').length;
    await go('/sitemap');
    const sitemap = countLinks($('#main .sitemap'), href);
    const counts = { menuNav, menuAside, groupDirectory: groupDir, groupTree, homeCards, homeTree, footer, search, sitemap };
    metrics.dynamicCounts = counts;
    Object.keys(counts).forEach((k) => check(g, k + ' shows the fixture ' + expect + '×', counts[k] === expect, counts[k]));
    let routesOK = 0;
    for (const p of A.COMPANY_PAGES) {
      const d = await go('/companies/fixture-test-subsidiary' + (p.key ? '/' + p.key : ''));
      if (d && !d.notFound) routesOK++;
    }
    check(g, 'company routes render: ' + routesOK + '/4', A.MODE.test ? routesOK === 4 : routesOK === 0, routesOK);
    // Sirox stays present in either mode
    await go('/companies');
    check(g, 'Sirox Energy Limited remains in the group', countLinks($('#main'), '#/companies/sirox-energy') >= 1, '');
    if (A.MODE.test) check(g, 'group overview switches to directory with filter', $('[data-filter="companies"]'), '');
    else check(g, 'single company shown as a feature (no filter)', $('#main .feature-company') && !$('[data-filter="companies"]'), '');
    check(g, 'normal mode never shows demo fixtures', A.MODE.demo || (!A.Q.projects().length && !A.Q.news().length && !A.Q.resources().length), A.Q.projects().length + ' projects');
  }

  /* ---------- 8. privacy and transport ---------- */
  function testPrivacy() {
    const external = performance.getEntriesByType('resource').filter((e) => !e.name.startsWith(location.origin) && !e.name.startsWith('data:') && !e.name.startsWith('blob:'));
    check('Privacy', 'no fetch / XHR / beacon / WebSocket / form posts', Object.values(net).every((v) => v === 0), JSON.stringify(net));
    check('Privacy', 'no requests to any other origin', !external.length, external.map((e) => e.name).slice(0, 5).join(', '));
    check('Privacy', 'browser storage and cookies unchanged', storageSnap() === storageBefore, storageSnap());
    check('Privacy', 'no third-party scripts or iframes', !$$('script[src]').some((s) => !s.src.startsWith(location.origin)) && !$$('iframe').length, '');
    check('Fonts', 'all fonts self-hosted (no font service requests)', !performance.getEntriesByType('resource').some((e) => /fonts\.(googleapis|gstatic)|typekit|fonts\.com/.test(e.name)), '');
    metrics.network = net;
  }

  /* ---------- report ---------- */
  function report() {
    const pass = results.filter((r) => r.ok).length;
    const fail = results.length - pass;
    const summary = { mode: modeName, viewport: innerWidth + 'x' + innerHeight, passed: pass, failed: fail, total: results.length, ms: Math.round(performance.now() - t0), metrics, failures: results.filter((r) => !r.ok) };
    document.title = 'SELFTEST ' + (fail ? 'FAIL' : 'PASS') + ' ' + pass + '/' + results.length + ' (' + modeName + ')';
    const box = document.createElement('section');
    box.id = 'selftest-report';
    box.setAttribute('aria-label', 'Self-test report');
    box.style.cssText = 'position:fixed;inset:auto 12px 12px auto;z-index:9999;width:min(720px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;color:#18212f;border:2px solid ' + (fail ? '#b00020' : '#1d6b2f') + ';border-radius:8px;padding:14px 16px;font:13px/1.45 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25)';
    const groups = {};
    results.forEach((r) => { (groups[r.group] = groups[r.group] || []).push(r); });
    box.innerHTML = '<h2 style="font-size:16px;margin:0 0 8px">Self-test — ' + modeName + ' — ' + (fail ? fail + ' failed' : 'all passed') + ' (' + pass + '/' + results.length + ')</h2>' +
      Object.keys(groups).map((k) => { const rs = groups[k]; const f = rs.filter((r) => !r.ok); return '<details' + (f.length ? ' open' : '') + '><summary style="cursor:pointer">' + (f.length ? '✗ ' : '✓ ') + k + ' (' + (rs.length - f.length) + '/' + rs.length + ')</summary><ul style="margin:4px 0 8px;padding-left:18px">' + rs.map((r) => '<li style="color:' + (r.ok ? '#1d6b2f' : '#b00020') + '">' + (r.ok ? 'PASS ' : 'FAIL [' + r.group.replace(/</g, '&lt;') + '] ') + r.name.replace(/</g, '&lt;') + (r.detail && !r.ok ? ' — ' + r.detail.replace(/</g, '&lt;') : '') + '</li>').join('') + '</ul></details>'; }).join('');
    const pre = document.createElement('pre');
    pre.id = 'selftest-json';
    pre.hidden = true;
    pre.textContent = JSON.stringify(Object.assign(summary, { results }), null, 1);
    document.body.append(box, pre);
  }

  async function run() {
    const stages = [testRoutes, testRouting, testMenu, testSearch, testForms, testComponents, testDynamic];
    for (const s of stages) {
      try { await s(); } catch (e) { check('Runner', s.name + ' threw', false, e && (e.stack || e.message)); }
    }
    testPrivacy();
    await go('/');
    report();
  }
  setTimeout(run, 300);
})();
