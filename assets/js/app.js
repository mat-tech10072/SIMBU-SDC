/* =========================================================================
   SSDC frontend review prototype — application
   Dependency-free single-page app with hash routing (#/about/who-we-are).
   Hash routing keeps deep links, refresh and back/forward working on any
   static host or straight from disk, with no server configuration.
   FRONTEND ONLY: no network requests, no storage, no submissions.
   ========================================================================= */
(function () {
  'use strict';

  const D = window.SSDC_DATA;
  const params = new URLSearchParams(location.search);
  const MODE = {
    test: params.get('fixtures') === 'test-subsidiary',
    demo: params.get('preview') === 'demo'
  };
  const isVisible = (r) => r.visibility === 'public' || (r.visibility === 'test' && MODE.test) || (r.visibility === 'demo' && MODE.demo);

  /* ---------- small utilities ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const href = (p) => '#' + p;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  let uid = 0;
  const nextId = (p) => (p || 'id') + '-' + (++uid);

  /* ---------- selectors over the single content source ---------- */
  const Q = {
    companies: () => D.companies.filter(isVisible).sort((a, b) => a.sortOrder - b.sortOrder),
    company: (slug) => Q.companies().find((c) => c.slug === slug),
    companyById: (id) => Q.companies().find((c) => c.id === id),
    sectors: () => D.sectors.filter(isVisible),
    sector: (id) => D.sectors.find((s) => s.id === id),
    projects: () => D.projects.filter(isVisible),
    project: (slug) => Q.projects().find((p) => p.slug === slug),
    news: (kind) => D.news.filter(isVisible).filter((n) => !kind || n.kind === kind),
    article: (kind, slug) => Q.news(kind).find((n) => n.slug === slug),
    resources: (cat) => D.resources.filter(isVisible).filter((r) => !cat || r.category === cat),
    gallery: () => D.gallery.filter(isVisible),
    companyProjects: (id) => Q.projects().filter((p) => p.companyId === id),
    companyNews: (id) => Q.news().filter((n) => n.companyId === id),
    sectorCompanies: (sid) => Q.companies().filter((c) => c.sectorSlugs.includes(sid)),
    sectorProjects: (sid) => Q.projects().filter((p) => p.sectorId === sid)
  };

  const COMPANY_PAGES = [
    { key: '', label: 'Overview' },
    { key: 'services-projects', label: 'Services and Projects' },
    { key: 'team-contact', label: 'Team and Contact' },
    { key: 'news', label: 'News' }
  ];
  const companyPath = (c, key) => '/companies/' + c.slug + (key ? '/' + key : '');
  /* Each prospective sector has its own page; the focus sector (Energy) is presented in full on Sectors of Focus. */
  const sectorPath = (s) => (s.stage === 'prospective' ? '/sectors-projects/sectors/' + s.slug : '/sectors-projects/sectors');
  const SECTOR_PATHS = () => Q.sectors().filter((s) => s.stage === 'prospective').map(sectorPath);
  const districtPath = (d) => '/invest-partner/districts/' + d.slug;
  const DISTRICT_PATHS = () => D.province.districtPages.map(districtPath);
  const SECTOR_ART = { agribusiness: 'ridges', infrastructure: 'grid', tourism: 'rings', energy: 'energy' };
  const SECTOR_HERO = { energy: { src: 'assets/sirox-hero.jpg', w: 736, h: 538, pos: 'center 45%' }, agribusiness: { src: 'assets/agribusiness-hero.jpg', w: 736, h: 736 }, infrastructure: { src: 'assets/infrastructure-hero.jpg', w: 735, h: 544, pos: 'center 38%' }, tourism: { src: 'assets/tourism-hero.jpg', w: 736, h: 1104, pos: 'center 74%', credit: 'Photograph: © Nondiyei Photography. Permission to be confirmed.' } };   // owner-supplied sector hero photographs

  /* ---------- route registry: navigation, footer, search and sitemap all derive from this ---------- */
  function navTree() {
    return [
      {
        id: 'about', label: 'About SSDC', path: '/about',
        summary: 'Who we are, how SSDC is owned and governed, and the people and history behind it.',
        children: [
          { label: 'Who We Are', path: '/about/who-we-are', summary: 'Corporate overview, vision, mission and values.' },
          { label: 'Ownership and Trust Structure', path: '/about/ownership-and-trust', summary: 'How SSDC is owned and who it answers to.' },
          { label: 'Governance and Board of Directors', path: '/about/governance', summary: 'Governance principles, board structure and policies.' },
          { label: 'Leadership and Management', path: '/about/leadership', summary: 'The executive team and how management is organised.' },
          { label: 'Our History and Milestones', path: '/about/history', summary: 'Key dates in the development of SSDC.' }
        ]
      },
      {
        id: 'companies', label: 'Our Companies', path: '/companies',
        summary: 'The SSDC group structure and its subsidiary companies.',
        children: [{ label: 'Group Overview', path: '/companies', summary: 'The group structure and subsidiary directory.' }].concat(
          Q.companies().map((c) => ({
            label: c.displayName, path: companyPath(c), summary: c.shortSummary, company: c,
            children: COMPANY_PAGES.map((p) => ({ label: p.label, path: companyPath(c, p.key) }))
          }))
        )
      },
      {
        id: 'sectors', label: 'Sectors and Projects', path: '/sectors-projects',
        summary: 'The sectors SSDC focuses on and the project pipeline.',
        children: [
          { label: 'Sectors of Focus', path: '/sectors-projects/sectors', summary: 'Energy first, with prospective sectors identified.',
            children: Q.sectors().filter((s) => s.stage === 'prospective').map((s) => ({ label: s.title + ' (prospective)', path: sectorPath(s), summary: s.summary })) },
          { label: 'Project Pipeline', path: '/sectors-projects/pipeline', summary: 'Projects by sector, company and status.' }
        ]
      },
      {
        id: 'invest', label: 'Invest and Partner', path: '/invest-partner',
        summary: 'Why Simbu, how to partner with SSDC, and how to make an enquiry.',
        children: [
          { label: 'Why Invest in Simbu', path: '/invest-partner/why-simbu', summary: 'The province, its districts and its opportunities.',
            children: D.province.districtPages.map((d) => ({ label: d.name + ' District', path: districtPath(d), summary: d.summary })) },
          { label: 'Partnership Opportunities', path: '/invest-partner/opportunities', summary: 'Public–private partnership, joint venture and collaboration.' },
          { label: 'Investor Enquiry', path: '/invest-partner/enquiry', summary: 'Register an enquiry (preview only).' },
          { label: 'Frequently Asked Questions', path: '/invest-partner/faq', summary: 'Answers to common questions.' }
        ]
      },
      {
        id: 'news', label: 'News and Media', path: '/news-media',
        summary: 'News, media releases, photography and resources for journalists.',
        children: [
          { label: 'News and Updates', path: '/news-media/news', summary: 'The latest approved news.' },
          { label: 'Media Releases', path: '/news-media/releases', summary: 'Official statements and releases.' },
          { label: 'Photo and Video Gallery', path: '/news-media/gallery', summary: 'Approved photography and video.' },
          { label: 'Media Kit and Press Contact', path: '/news-media/media-kit', summary: 'Approved logos and the press contact.' }
        ]
      },
      {
        id: 'resources', label: 'Reports and Resources', path: '/resources',
        summary: 'Annual reports, policies, tenders and downloads.',
        children: D.resourceCategories.map((r) => ({ label: r.title, path: r.path, summary: r.summary }))
      },
      {
        id: 'contact', label: 'Contact', path: '/contact',
        summary: 'Contact SSDC, careers and community feedback.',
        children: [
          { label: 'Contact Us', path: '/contact', summary: 'How to reach SSDC.' },
          { label: 'Careers', path: '/contact/careers', summary: 'Current vacancies.' },
          { label: 'Community Feedback', path: '/contact/community-feedback', summary: 'Share feedback with SSDC.' }
        ]
      }
    ];
  }
  const UTILITY = [
    { label: 'Privacy', path: '/privacy' },
    { label: 'Terms of Use and Disclaimer', path: '/terms' },
    { label: 'Accessibility', path: '/accessibility' },
    { label: 'Sitemap', path: '/sitemap' }
  ];
  const findCategory = (path) => navTree().find((c) => path === c.path || path.startsWith(c.path + '/'));

  /* Redirects from the earlier single-page prototype's in-page anchors. */
  const ALIASES = {
    top: '/', mandate: '/about/who-we-are', focus: '/sectors-projects/sectors', approach: '/about',
    principles: '/about/who-we-are', governance: '/about/governance', publications: '/resources', contact: '/contact'
  };

  /* ---------- original illustrations (self-authored SVG, not photography) ---------- */
  function art(kind, label) {
    const a11y = label ? 'role="img" aria-label="' + esc(label) + '"' : 'aria-hidden="true" focusable="false"';
    const svgs = {
      ridges: '<svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" ' + a11y + '><rect width="800" height="520" fill="#c9d6cf"/><circle cx="590" cy="150" r="62" fill="#d9874f"/><path d="M0 300 140 220 250 270 380 170 520 260 640 200 800 280V520H0Z" fill="#7c9b8e"/><path d="M0 360 120 300 260 350 400 260 560 340 700 290 800 330V520H0Z" fill="#46706a"/><path d="M0 430 160 370 300 420 460 350 620 410 800 370V520H0Z" fill="#234a48"/><path d="M0 480 200 440 420 480 600 450 800 470V520H0Z" fill="#0f2a27"/></svg>',
      lines: '<svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" ' + a11y + '><rect width="800" height="520" fill="#0d2a23"/><g fill="none" stroke-linecap="round"><path d="M-20 400C160 300 260 460 420 340S680 240 820 300" stroke="#4f9318" stroke-width="10"/><path d="M-20 440C150 360 300 500 450 390S690 300 820 350" stroke="#7fae8f" stroke-width="6"/><path d="M-20 360C170 250 280 410 430 290S660 190 820 240" stroke="#d9874f" stroke-width="4"/><path d="M-20 320C160 220 300 360 440 250S660 150 820 190" stroke="#e9eef1" stroke-width="2" opacity=".55"/></g><path d="M0 470 180 430 380 470 560 440 800 465V520H0Z" fill="#06140e"/></svg>',
      rings: '<svg viewBox="0 0 800 560" preserveAspectRatio="xMidYMid slice" ' + a11y + '><rect width="800" height="560" fill="#d9d4c6"/><g fill="none" stroke-width="26"><ellipse cx="260" cy="360" rx="300" ry="190" transform="rotate(-18 260 360)" stroke="#315c5a"/><ellipse cx="470" cy="230" rx="280" ry="180" transform="rotate(-18 470 230)" stroke="#759b8c"/><ellipse cx="600" cy="420" rx="260" ry="170" transform="rotate(-18 600 420)" stroke="#d98a55"/></g></svg>',
      grid: '<svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" ' + a11y + '><rect width="800" height="520" fill="#14243b"/><g stroke="#2d4566" stroke-width="1">' + Array.from({ length: 17 }, (_, i) => '<path d="M' + i * 50 + ' 0V520"/>').join('') + Array.from({ length: 11 }, (_, i) => '<path d="M0 ' + i * 50 + 'H800"/>').join('') + '</g><path d="M50 420 200 330 330 360 470 230 600 260 750 120" fill="none" stroke="#d9874f" stroke-width="5"/><g fill="#f8f7f3"><circle cx="200" cy="330" r="7"/><circle cx="470" cy="230" r="7"/><circle cx="750" cy="120" r="7"/></g></svg>',
      energy: '<svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" ' + a11y + '><rect width="800" height="520" fill="#e9eef1"/><circle cx="620" cy="140" r="70" fill="#f5b800"/><g fill="#14243b"><rect x="120" y="230" width="34" height="230"/><rect x="190" y="170" width="34" height="290"/><rect x="260" y="110" width="34" height="350"/></g><path d="M330 460 420 300 470 360 560 220 640 300 800 250V520H330Z" fill="#46706a"/><path d="M0 460H800V520H0Z" fill="#0f2a27"/></svg>'
    };
    return svgs[kind] || svgs.ridges;
  }

  // Owner-supplied hero photographs per company (22 Dec). Licence and credit to be confirmed before any publication.
  const COMPANY_HERO = { 'sirox-energy': { src: 'assets/sirox-hero.jpg', w: 736, h: 538 } };
  const PROJECT_HERO = { src: 'assets/projects-hero.jpg', w: 736, h: 414 };   // project pipeline and project pages
  // Owner direction (22 Dec): every hero has a photograph. A page without its own image reuses its section's image
  // (matched on the first breadcrumb); About pages reuse the Nera Fall photograph; anything else uses the sitemap image.
  const SECTION_HERO = {
    'About SSDC': null,
    'Our Companies': { src: 'assets/companies-hero-2.jpg', w: 736, h: 491, pos: 'center 62%' },
    'Sectors and Projects': Object.assign({ pos: 'center 50%' }, PROJECT_HERO),
    'Invest and Partner': { src: 'assets/investor-hero.jpg', w: 736, h: 920, zoom: 1.12, pos: 'center 47%' },
    'News and Media': { src: 'assets/news-hero.jpg', w: 736, h: 552, pos: 'center 50%' },
    'Reports and Resources': { src: 'assets/resources-hero.jpg', w: 736, h: 736, pos: 'center 86%' },
    'Contact': { src: 'assets/contact-hero.jpg', w: 736, h: 441, pos: 'center 60%' }
  };
  const FALLBACK_HERO = { src: 'assets/sitemap-hero.jpg', w: 735, h: 490, pos: 'center 55%' };
  function photo(cls, alt, pos, img) {
    return '<img class="' + cls + '" src="' + (img ? img.src : 'assets/nera-fall.jpeg') + '" alt="' + esc(alt || '') + '" width="' + (img ? img.w : 1600) + '" height="' + (img ? img.h : 1000) + '" loading="lazy" decoding="async"' + (pos ? ' style="object-position:' + pos + (img && img.zoom ? ';transform:scale(' + img.zoom + ')' : '') + '"' : '') + '>';
  }

  /* ---------- shared components ---------- */
  const arrow = '<svg class="arrow" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function crumbs(list) {
    if (!list || !list.length) return '';
    const items = [{ label: 'Home', path: '/' }].concat(list);
    return '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + items.map((c, i) =>
      i === items.length - 1
        ? '<li><span aria-current="page">' + esc(c.label) + '</span></li>'
        : '<li><a href="' + href(c.path) + '">' + esc(c.label) + '</a></li>'
    ).join('') + '</ol></nav>';
  }

  function masthead(o) {
    if (o.art !== 'photo') {
      const first = o.crumbs && o.crumbs[0] ? o.crumbs[0].label : '';
      const im = first in SECTION_HERO ? SECTION_HERO[first] : FALLBACK_HERO;
      o = Object.assign({}, o, { art: 'photo', img: im || undefined, pos: im ? im.pos : 'center 40%' });
    }
    // Owner direction (22 Dec): one undivided hero. The side art panel (text one side, artwork the other) is no longer
    // rendered; a full background image will be introduced later. Photo mastheads already are a single hero.
    const media = o.art === 'photo'
      ? '<div class="masthead-media">' + photo('masthead-img', '', o.pos || 'center 40%', o.img) + '</div>'
      : '';
    return '<header class="masthead' + (o.art === 'photo' ? ' has-media' : '') + (o.art === 'photo' ? ' is-photo' : '') + '" data-hero>' +
      '<div class="masthead-inner">' + crumbs(o.crumbs) +
      '<div class="masthead-copy">' +
      (o.eyebrow ? '<p class="eyebrow">' + esc(o.eyebrow) + '</p>' : '') +
      '<h1 tabindex="-1">' + o.title + '</h1>' +
      (o.lead ? '<p class="masthead-lead">' + o.lead + '</p>' : '') +
      (o.meta ? '<div class="masthead-meta">' + o.meta + '</div>' : '') +
      (o.actions ? '<div class="actions">' + o.actions + '</div>' : '') +
      (o.img && o.img.credit ? '<p class="masthead-credit">' + esc(o.img.credit) + '</p>' : '') +
      '</div></div>' + media + '</header>';
  }

  function head(o) {
    return '<div class="section-head' + (o.split ? ' is-split' : '') + '">' +
      '<div>' + (o.eyebrow ? '<p class="eyebrow">' + esc(o.eyebrow) + '</p>' : '') +
      '<h2' + (o.id ? ' id="' + o.id + '"' : '') + '>' + o.title + '</h2></div>' +
      (o.intro ? '<p class="section-intro">' + o.intro + '</p>' : '') + '</div>';
  }

  const btn = (label, path, variant) => '<a class="btn' + (variant ? ' btn-' + variant : '') + '" href="' + href(path) + '">' + esc(label) + '</a>';
  const textLink = (label, path) => '<a class="text-link" href="' + href(path) + '">' + esc(label) + arrow + '</a>';

  function indexList(items, opts) {
    opts = opts || {};
    return '<ol class="index-list' + (opts.compact ? ' is-compact' : '') + '">' + items.map((it, i) =>
      '<li><a href="' + href(it.path) + '"><span class="index-mark is-dot" aria-hidden="true"></span>' +
      '<span class="index-body"><span class="index-title">' + esc(it.label || it.title) + '</span>' +
      (it.summary ? '<span class="index-summary">' + esc(it.summary) + '</span>' : '') + '</span>' +
      (it.meta ? '<span class="index-meta">' + esc(it.meta) + '</span>' : '') + arrow + '</a></li>'
    ).join('') + '</ol>';
  }

  const pending = (text, label) => '<p class="pending"><span class="pending-tag">' + esc(label || 'Pending confirmation') + '</span><span>' + text + '</span></p>';

  function empty(o) {
    return '<div class="empty" role="status"><p class="empty-title">' + esc(o.title) + '</p>' +
      (o.text ? '<p>' + o.text + '</p>' : '') +
      (o.actions ? '<div class="actions">' + o.actions + '</div>' : '') + '</div>';
  }

  const tag = (label, tone) => '<span class="tag' + (tone ? ' tag-' + tone : '') + '">' + esc(label) + '</span>';
  const statusTone = (s) => ({ Proposed: 'neutral', Feasibility: 'ochre', Approved: 'blue', 'In progress': 'green', Completed: 'ink' }[s] || 'neutral');

  function accordion(items, group) {
    return '<div class="accordion">' + items.map((it) =>
      '<details class="acc-item"' + (group ? ' name="' + group + '"' : '') + '><summary><h3>' + esc(it.title) + '</h3><span class="pm" aria-hidden="true"></span></summary>' +
      '<div class="acc-body">' + (Array.isArray(it.body) ? it.body.map((p) => '<p>' + esc(p) + '</p>').join('') : '<p>' + esc(it.body) + '</p>') + '</div></details>'
    ).join('') + '</div>';
  }

  const demoNote = (what) => '<p class="demo-note" role="note"><span>UI demonstration</span>' + esc(what || 'Fictional content shown only in preview fixture mode. Not for publication.') + '</p>';

  function section(inner, cls, label) {
    return '<section class="section' + (cls ? ' ' + cls : '') + '"' + (label ? ' aria-labelledby="' + label + '"' : '') + '><div class="container">' + inner + '</div></section>';
  }

  function factList(rows) {
    return '<dl class="facts">' + rows.map((r) => '<div><dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd></div>').join('') + '</dl>';
  }

  /* Group structure: a semantic nested list styled as a chart, so the chart is its own text alternative. */
  function groupTree(opts) {
    opts = opts || {};
    const cos = Q.companies();
    return '<figure class="tree-figure' + (opts.uniform ? ' tree-uniform' : '') + '"><ul class="tree" aria-label="SSDC group structure">' +
      '<li><div class="node node-owner"><span class="node-kind">Owner</span><span class="node-name">Simbu Provincial Government</span><span class="node-note">Arrangement to be confirmed</span></div>' +
      (opts.trust ? '<ul><li><div class="node node-trust"><span class="node-kind">Trust arrangement</span><span class="node-name">Trust or holding structure</span><span class="node-note">To be confirmed</span></div>' : '') +
      '<ul><li><div class="node node-group"><span class="node-kind">Parent company</span><span class="node-name">SSDC</span><span class="node-note">Simbu Sustainable Development Corporation</span></div>' +
      (cos.length ? '<ul>' + cos.map((c) => '<li><a class="node node-company" href="' + href(companyPath(c)) + '"><span class="node-kind">Subsidiary</span><span class="node-name">' + esc(c.displayName) + '</span><span class="node-note">' + esc(c.sectorSlugs.map((s) => (Q.sector(s) || {}).title).join(', ')) + '</span></a></li>').join('') + '</ul>' : '') +
      '</li></ul>' + (opts.trust ? '</li></ul>' : '') + '</li></ul>' +
      '<figcaption>' + (opts.caption || 'Conceptual group structure. Ownership and legal relationships are awaiting confirmation; this is not a legal statement.') + '</figcaption></figure>';
  }

  function companySubnav(c, activeKey) {
    return '<nav class="subnav" aria-label="' + esc(c.displayName) + ' sections"><div class="container"><ul>' +
      COMPANY_PAGES.map((p) => '<li><a href="' + href(companyPath(c, p.key)) + '"' + (p.key === activeKey ? ' aria-current="page"' : '') + '>' + esc(p.label) + '</a></li>').join('') +
      '</ul></div></nav>';
  }

  /* ---------- forms: validated locally, never sent, never stored ---------- */
  const FORMS = {
    enquiry: {
      title: 'Investor enquiry',
      fields: [
        { name: 'name', label: 'Full name', type: 'text', required: true, autocomplete: 'off' },
        { name: 'organisation', label: 'Organisation', type: 'text', required: true, autocomplete: 'off' },
        { name: 'email', label: 'Email address', type: 'email', required: true, autocomplete: 'off' },
        { name: 'region', label: 'Country or region', type: 'text', hint: 'Optional', autocomplete: 'off' },
        { name: 'interest', label: 'Area of interest', type: 'select', required: true, options: ['Energy', 'Agribusiness (prospective)', 'Infrastructure (prospective)', 'Tourism (prospective)', 'General partnership enquiry'] },
        { name: 'message', label: 'Your enquiry', type: 'textarea', required: true, max: 1000, hint: 'Up to 1,000 characters.' }
      ]
    },
    contact: {
      title: 'Contact form',
      fields: [
        { name: 'name', label: 'Full name', type: 'text', required: true, autocomplete: 'off' },
        { name: 'email', label: 'Email address', type: 'email', required: true, autocomplete: 'off' },
        { name: 'topic', label: 'Topic', type: 'select', required: true, options: ['General enquiry', 'Media', 'Partnerships', 'Website feedback'] },
        { name: 'message', label: 'Message', type: 'textarea', required: true, max: 1000, hint: 'Up to 1,000 characters.' }
      ]
    },
    feedback: {
      title: 'Community feedback',
      fields: [
        { name: 'topic', label: 'Feedback topic', type: 'select', required: true, options: ['Community concern', 'Suggestion', 'Compliment', 'Other'] },
        { name: 'anonymous', label: 'Give feedback anonymously', type: 'checkbox', hint: 'Your name and contact fields will be hidden.' },
        { name: 'name', label: 'Name', type: 'text', hint: 'Optional', autocomplete: 'off', identity: true },
        { name: 'contactDetail', label: 'Email or phone', type: 'text', hint: 'Optional, if you would like a reply', autocomplete: 'off', identity: true },
        { name: 'message', label: 'Your feedback', type: 'textarea', required: true, max: 1500, hint: 'Up to 1,500 characters. Please do not include sensitive personal information.' },
        { name: 'consent', label: 'I understand this is a preview and nothing I enter will be sent or kept.', type: 'checkbox', required: true, requiredMsg: 'Please confirm you understand this is a preview.' }
      ]
    },
    subscribe: {
      title: 'Email updates',
      fields: [{ name: 'email', label: 'Email address', type: 'email', required: true, autocomplete: 'off' }]
    }
  };

  function formHTML(key) {
    const f = FORMS[key];
    const fid = 'form-' + key;
    const fields = f.fields.map((fl) => {
      const id = fid + '-' + fl.name;
      const hint = fl.hint ? '<span class="hint" id="' + id + '-hint">' + esc(fl.hint) + '</span>' : '';
      const describedby = [(fl.hint ? id + '-hint' : ''), id + '-error'].filter(Boolean).join(' ');
      const req = fl.required ? ' required aria-required="true"' : '';
      const err = '<span class="field-error" id="' + id + '-error" hidden></span>';
      if (fl.type === 'checkbox') {
        return '<div class="field field-check' + (fl.identity ? ' is-identity' : '') + '" data-field="' + fl.name + '"><input type="checkbox" id="' + id + '" name="' + fl.name + '" aria-describedby="' + describedby + '"' + req + '><label for="' + id + '">' + esc(fl.label) + '</label>' + hint + err + '</div>';
      }
      let control;
      if (fl.type === 'select') {
        control = '<select id="' + id + '" name="' + fl.name + '" aria-describedby="' + describedby + '"' + req + '><option value="">Choose an option</option>' + fl.options.map((o) => '<option>' + esc(o) + '</option>').join('') + '</select>';
      } else if (fl.type === 'textarea') {
        control = '<textarea id="' + id + '" name="' + fl.name + '" rows="5" maxlength="' + (fl.max || 1000) + '" aria-describedby="' + describedby + '"' + req + '></textarea>';
      } else {
        control = '<input id="' + id + '" name="' + fl.name + '" type="' + fl.type + '" autocomplete="' + (fl.autocomplete || 'off') + '" spellcheck="false" aria-describedby="' + describedby + '"' + req + '>';
      }
      return '<div class="field' + (fl.identity ? ' is-identity' : '') + '" data-field="' + fl.name + '"><label for="' + id + '">' + esc(fl.label) + (fl.required ? ' <span class="req">(required)</span>' : '') + '</label>' + hint + err + control + '</div>';
    }).join('');
    return '<div class="form-wrap" data-form-wrap="' + key + '">' +
      '<p class="prototype-note" role="note"><span>Prototype form</span>Please do not enter real personal information. Nothing is sent, saved or stored; the form is cleared when you leave this page.</p>' +
      '<div class="error-summary" tabindex="-1" role="alert" hidden><h3>There is a problem</h3><ul></ul></div>' +
      '<form class="form" id="' + fid + '" data-form="' + key + '" novalidate>' + fields +
      '<div class="form-actions"><button class="btn btn-solid" type="submit">Check and preview</button><button class="btn btn-ghost" type="reset">Clear form</button></div></form>' +
      '<div class="form-done" tabindex="-1" hidden><h3>Preview complete: nothing was sent</h3><p>Your entries passed the checks. In the launched website this would be sent to SSDC. In this preview nothing was sent, saved or stored, and the form has been cleared.</p><button class="btn btn-ghost" type="button" data-form-restart>Start again</button></div>' +
      '</div>';
  }

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function validateForm(form) {
    const key = form.dataset.form;
    const errors = [];
    const anon = form.elements.anonymous && form.elements.anonymous.checked;
    FORMS[key].fields.forEach((fl) => {
      const el = form.elements[fl.name];
      const wrap = el.closest('.field');
      const msgEl = $('#' + el.id + '-error');
      let msg = '';
      const val = fl.type === 'checkbox' ? el.checked : el.value.trim();
      if (fl.identity && anon) { /* hidden when anonymous */ } else if (fl.required && !val) {
        msg = fl.requiredMsg || (fl.type === 'select' ? 'Choose ' + fl.label.toLowerCase() : 'Enter your ' + fl.label.toLowerCase());
      } else if (fl.type === 'email' && val && !EMAIL_RE.test(val)) {
        msg = 'Enter an email address in the correct format, like name@example.com';
      } else if (fl.max && val && val.length > fl.max) {
        msg = fl.label + ' must be ' + fl.max + ' characters or fewer';
      }
      el.toggleAttribute('aria-invalid', !!msg);
      if (msg) el.setAttribute('aria-invalid', 'true');
      wrap.classList.toggle('has-error', !!msg);
      msgEl.hidden = !msg;
      msgEl.textContent = msg ? 'Error: ' + msg : '';
      if (msg) errors.push({ id: el.id, msg: msg });
    });
    return errors;
  }

  function bindForms(root) {
    $$('form[data-form]', root).forEach((form) => {
      const wrap = form.closest('[data-form-wrap]');
      const summary = $('.error-summary', wrap);
      const done = $('.form-done', wrap);
      const anon = form.elements.anonymous;
      const syncAnon = () => $$('.is-identity', form).forEach((n) => { n.hidden = !!(anon && anon.checked); });
      if (anon) { anon.addEventListener('change', syncAnon); syncAnon(); }
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const errors = validateForm(form);
        if (errors.length) {
          $('ul', summary).innerHTML = errors.map((er) => '<li><a href="#' + er.id + '" data-focus="' + er.id + '">' + esc(er.msg) + '</a></li>').join('');
          summary.hidden = false;
          summary.focus();
          return;
        }
        summary.hidden = true;
        form.reset();
        syncAnon();
        form.hidden = true;
        done.hidden = false;
        done.focus();
      });
      form.addEventListener('reset', () => {
        setTimeout(() => {
          summary.hidden = true;
          $$('.field', form).forEach((f) => f.classList.remove('has-error'));
          $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
          $$('.field-error', form).forEach((el) => { el.hidden = true; el.textContent = ''; });
          syncAnon();
        });
      });
      summary.addEventListener('click', (e) => {
        const a = e.target.closest('[data-focus]');
        if (!a) return;
        e.preventDefault();
        const el = document.getElementById(a.dataset.focus);
        if (el) el.focus();
      });
      $('[data-form-restart]', wrap).addEventListener('click', () => {
        done.hidden = true;
        form.hidden = false;
        const first = form.querySelector('input, select, textarea');
        if (first) first.focus();
      });
    });
  }

  /* ---------- list filtering (rendered only when there is data to filter) ---------- */
  /* Search fields stay in view; on phones the select filters sit behind a "Filters" disclosure that
     shows how many are applied (the toggle is display:none from 768px, where all controls show inline). */
  function filterBar(id, controls) {
    const ctl = (c) => {
      const cid = id + '-' + c.name;
      if (c.type === 'search') return '<div class="filter"><label for="' + cid + '">' + esc(c.label) + '</label><input id="' + cid + '" name="' + c.name + '" type="search" autocomplete="off"></div>';
      return '<div class="filter"><label for="' + cid + '">' + esc(c.label) + '</label><select id="' + cid + '" name="' + c.name + '"><option value="">All</option>' + c.options.map((o) => '<option value="' + esc(o.value) + '">' + esc(o.label) + '</option>').join('') + '</select></div>';
    };
    const searches = controls.filter((c) => c.type === 'search'), selects = controls.filter((c) => c.type !== 'search');
    return '<form class="filters" data-filter="' + id + '" role="search" aria-label="Filter results">' + searches.map(ctl).join('') +
      (selects.length ? '<button class="filters-toggle" type="button" aria-expanded="false" aria-controls="' + id + '-panel"><span>Filters</span><span class="filters-active" data-active="' + id + '"></span><span class="pm" aria-hidden="true"></span></button>' : '') +
      '<div class="filters-panel" id="' + id + '-panel">' + selects.map(ctl).join('') + '<button class="btn btn-ghost btn-small" type="reset">Reset filters</button></div></form>' +
      '<h2 class="sr-only">Results</h2><p class="result-count" aria-live="polite" data-count="' + id + '"></p>';
  }

  function bindFilter(root, id, items, match, renderItems, noun) {
    const form = $('[data-filter="' + id + '"]', root);
    const out = $('[data-results="' + id + '"]', root);
    const count = $('[data-count="' + id + '"]', root);
    if (!form || !out) return;
    const toggle = $('.filters-toggle', form);
    if (toggle) toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      form.classList.toggle('is-open', open);
    });
    const apply = () => {
      const vals = Object.fromEntries(new FormData(form).entries());
      const list = items.filter((it) => match(it, vals));
      count.textContent = list.length + ' ' + noun + (list.length === 1 ? '' : 's') + ' shown';
      const active = $$('.filters-panel select', form).filter((s) => s.value).length;
      const badge = $('[data-active="' + id + '"]', form);
      if (badge) badge.textContent = active ? active + ' applied' : '';
      out.innerHTML = list.length ? renderItems(list) : empty({ title: 'No ' + noun + 's match these filters', text: 'Try a different combination, or reset the filters.' });
    };
    form.addEventListener('input', apply);
    form.addEventListener('change', apply);
    form.addEventListener('reset', () => setTimeout(apply));
    form.addEventListener('submit', (e) => e.preventDefault());
    apply();
  }

  /* ---------- cards ---------- */
  function projectCard(p) {
    const s = Q.sector(p.sectorId);
    const c = Q.companyById(p.companyId);
    return '<article class="card"><div class="card-media">' + art('grid') + '</div><div class="card-body">' +
      '<div class="card-tags">' + tag(p.status, statusTone(p.status)) + (s ? tag(s.title) : '') + '</div>' +
      '<h3><a class="card-link" href="' + href('/sectors-projects/projects/' + p.slug) + '">' + esc(p.title) + '</a></h3>' +
      '<p>' + esc(p.summary) + '</p>' + (c ? '<p class="card-meta">' + esc(c.displayName) + '</p>' : '') + '</div></article>';
  }
  function newsCard(n) {
    const base = n.kind === 'release' ? '/news-media/releases/' : '/news-media/news/';
    return '<article class="card card-text"><div class="card-body"><div class="card-tags">' + tag(n.category) + (n.visibility === 'demo' ? tag('Demonstration', 'ochre') : '') + '</div>' +
      '<h3><a class="card-link" href="' + href(base + n.slug) + '">' + esc(n.title) + '</a></h3><p>' + esc(n.summary) + '</p>' +
      '<p class="card-meta">' + (n.verifiedDate ? esc(n.verifiedDate) : 'Date shown once approved') + '</p></div></article>';
  }
  function companyCard(c) {
    return '<article class="card card-company"><div class="card-body"><p class="eyebrow">' + esc(c.sectorSlugs.map((s) => (Q.sector(s) || {}).title).join(' · ')) + '</p>' +
      '<h3><a class="card-link" href="' + href(companyPath(c)) + '">' + esc(c.displayName) + '</a></h3><p>' + esc(c.shortSummary) + '</p>' +
      (c.visibility === 'test' ? '<p class="card-meta">' + tag('Test fixture', 'ochre') + '</p>' : '') + '</div></article>';
  }

  /* =======================================================================
     PAGES
     ======================================================================= */
  const P = {};

  /* ----- Home ----- */
  P.home = () => {
    const cos = Q.companies();
    const sectors = Q.sectors();
    const projects = Q.projects();
    const news = Q.news();
    const focus = sectors.filter((s) => s.stage === 'focus');
    const prospective = sectors.filter((s) => s.stage === 'prospective');
    const companiesBlock = cos.length === 1
      ? '<div class="feature-company"><div class="feature-company-art">' + (COMPANY_HERO[cos[0].id] ? photo('feature-company-img', '', 'center 50%', COMPANY_HERO[cos[0].id]) : art('lines')) + '</div><div class="feature-company-copy">' +
        '<p class="eyebrow">First subsidiary · ' + esc(cos[0].sectorSlugs.map((s) => (Q.sector(s) || {}).title).join(', ')) + '</p>' +
        '<h3>' + esc(cos[0].displayName) + '</h3><p>' + esc(cos[0].shortSummary) + '</p>' +
        '<div class="actions">' + btn('Company overview', companyPath(cos[0]), 'solid') + textLink('Services and projects', companyPath(cos[0], 'services-projects')) + '</div></div></div>'
      : '<p class="result-count">' + cos.length + ' companies in the group</p><div class="card-grid">' + cos.map(companyCard).join('') + '</div>';

    return {
      title: '',
      section: null,
      hero: true,
      html:
        '<section class="hero" data-hero aria-labelledby="hero-title">' +
        '<div class="hero-media">' + photo('hero-img', '', 'center 45%').replace('loading="lazy"', 'loading="eager" fetchpriority="high"') + '</div>' +
        '<div class="hero-copy container">' +
        '<h1 id="hero-title" tabindex="-1">Progress Made <em>with</em> Place.</h1>' +
        '<div class="hero-row"><p class="hero-lead">' + esc(D.org.statement) + ' Our group begins with Sirox Energy Limited.</p>' +
        '<div class="hero-actions">' + btn('Explore our companies', '/companies', 'glass') + '<a class="text-link text-link-light" href="' + href('/about/who-we-are') + '">Who we are' + arrow + '</a></div></div></div>' +
        '<p class="photo-credit">Photograph: Nera Fall, owner-supplied. Credit to be confirmed.</p></section>' +

        section(
          '<div class="split split-mandate"><div>' + head({ eyebrow: 'Our mandate', title: 'Clear purpose.<br><em>Grounded decisions.</em>' }) + '</div>' +
          '<div><p class="lead">SSDC brings provincial business interests together under one accountable corporate group. Its work is guided by four objectives.</p>' +
          '<ol class="objectives">' + D.org.objectives.map((o, i) => '<li><span class="index-mark" aria-hidden="true"></span><div><h3>' + esc(o.title) + '</h3><p>' + esc(o.text) + '</p></div></li>').join('') + '</ol>' +
          textLink('Who we are', '/about/who-we-are') + '</div></div>', 'section-mandate'
        ) +

        section(
          '<div class="split split-identity"><div>' + head({ eyebrow: 'Ownership and governance', title: 'A structure that can be understood.', intro: 'SSDC is presented as a business arm of the Simbu Provincial Government. The exact ownership, trust and board arrangements are awaiting confirmation; these pages show how they will be explained.' }) +
          '<div class="actions">' + btn('Ownership and trust', '/about/ownership-and-trust', 'outline-light') + btn('Governance', '/about/governance', 'outline-light') + '</div></div>' +
          '<div>' + groupTree({ uniform: true, caption: 'Conceptual group structure, pending confirmation.' }) + '</div></div>', 'section-dark'
        ) +

        section(
          head({ eyebrow: 'Our companies', title: 'One group, built to grow.', intro: 'Every subsidiary is presented through the same structure, so new companies can be added without redesigning the site.', split: true }) +
          companiesBlock + '<div class="section-foot">' + textLink('Group overview', '/companies') + '</div>', 'section-white'
        ) +

        section(
          head({ eyebrow: 'Sectors and projects', title: 'Energy first. <em>Room to widen.</em>', split: true, intro: 'Energy is the group’s first focus. Other sectors named in the business plan are shown as prospective until approved.' }) +
          '<div class="sector-band">' +
          focus.map((s) => '<a class="sector-feature" href="' + href('/sectors-projects/sectors') + '"><div class="sector-feature-art">' + photo('sector-feature-img', '', 'center 50%', PROJECT_HERO) + '</div><div><p class="eyebrow">' + tag('Focus', 'green') + '</p><h3>' + esc(s.title) + '</h3><p>' + esc(s.summary) + '</p></div></a>').join('') +
          '<ul class="sector-mini">' + prospective.map((s) => '<li><a href="' + href(sectorPath(s)) + '"><span class="sector-mini-title">' + esc(s.title) + '</span><span class="sector-mini-end">' + tag('Prospective') + arrow + '</span></a></li>').join('') + '</ul></div>' +
          '<div class="pipeline-strip"><p><strong>Project pipeline.</strong> ' + (projects.length ? projects.length + ' project' + (projects.length === 1 ? '' : 's') + ' shown in this preview mode.' : 'No projects have been published yet.') + '</p>' +
          '<div class="actions">' + textLink('Sectors of focus', '/sectors-projects/sectors') + textLink('Project pipeline', '/sectors-projects/pipeline') + '</div></div>'
        ) +

        section(
          '<div class="split split-media"><div class="split-media-img">' + photo('cover-img', 'Forested cliffs and a waterfall in highland Papua New Guinea', 'center 30%') + '</div>' +
          '<div>' + head({ eyebrow: 'Invest and partner', title: 'Partner with purpose.', intro: 'Simbu offers highland land, people and connections waiting for responsible investment. SSDC intends to work with partners through recognised channels.' }) +
          accordion(D.partnership.map((p) => ({ title: p.title, body: p.text })), 'home-partner') +
          '<p class="source-note">' + esc(D.partnershipSource) + '</p>' +
          '<div class="actions">' + textLink('Why invest in Simbu', '/invest-partner/why-simbu') + textLink('Partnership opportunities', '/invest-partner/opportunities') + '</div></div></div>', 'section-ivory'
        ) +

        section(
          '<div class="split split-news"><div>' + head({ eyebrow: 'News and media', title: 'Latest from SSDC' }) + '</div><div>' +
          (news.length ? '<div class="card-grid card-grid-2">' + news.slice(0, 2).map(newsCard).join('') + '</div>' :
            empty({ title: 'No news has been published yet', text: 'Approved news and media releases will appear here.', actions: textLink('News and media', '/news-media') + textLink('Media kit', '/news-media/media-kit') })) +
          '</div></div>', 'section-white'
        ) +

        section(
          head({ eyebrow: 'Reports and resources', title: 'Documents, published with care.', split: true, intro: 'Reports, policies, tenders and downloads will be published here once approved.' }) +
          indexList(D.resourceCategories.map((r) => ({ title: r.title, summary: r.summary, path: r.path, meta: Q.resources(r.id).length ? Q.resources(r.id).length + ' item(s)' : 'None published yet' })))
        )
    };
  };

  /* ----- generic category overview ----- */
  function categoryPage(id, o) {
    const cat = navTree().find((c) => c.id === id);
    const kids = cat.children.filter((k) => k.path !== cat.path);
    return {
      title: cat.label, section: id,
      html: masthead({ eyebrow: o.eyebrow || 'Overview', title: esc(cat.label), lead: o.lead, crumbs: [{ label: cat.label }], art: o.art, pos: o.pos, img: o.img }) +
        section((o.before || '') + head({ eyebrow: 'In this section', title: o.listTitle || 'Explore ' + esc(cat.label) }) + indexList(kids)) + (o.after || '')
    };
  }

  /* ----- About ----- */
  P.about = () => categoryPage('about', {
    lead: 'SSDC is a corporate group for Simbu Province. Learn who we are, how we are owned and governed, and who leads the organisation.',
    art: 'rings',
    after: section('<div class="split split-media"><div class="split-media-img art-frame has-photo">' + photo('art-frame-img', '', 'center 47%', SECTION_HERO['Invest and Partner']) + '</div><div>' + head({ eyebrow: 'How we work', title: 'Listen closely.<br>Work openly.<br><em>Build what lasts.</em>', intro: 'Clarity is the standard: understandable intent, meaningful participation, accountable delivery and careful learning.' }) + textLink('Our values', '/about/who-we-are') + '</div></div>', 'section-pale')
  });

  P.whoWeAre = () => ({
    title: 'Who We Are', section: 'about',
    html: masthead({ eyebrow: 'About SSDC', title: 'Who we are', lead: esc(D.org.statement), crumbs: [{ label: 'About SSDC', path: '/about' }, { label: 'Who We Are' }], art: 'photo', pos: 'center 35%' }) +
      section('<div class="split"><div>' + head({ eyebrow: 'Corporate overview', title: 'A group for Simbu, run like a business.' }) + '</div><div class="prose">' +
        '<p>Simbu Sustainable Development Corporation (SSDC) brings provincial business interests together under one corporate group. It is designed to manage those interests with commercial discipline and clear accountability, so that the value they create supports the province.</p>' +
        '<p>SSDC works through subsidiary companies. The first is Sirox Energy Limited, focused on the energy sector.</p>' +
        pending('The registered legal name, establishing instrument and formal mandate are awaiting confirmation.') + '</div></div>') +
      section('<div class="vm-grid"><div class="vm"><p class="eyebrow">Vision</p><p class="vm-text">A prosperous Simbu where provincial enterprise creates <em>lasting value</em> for its people.</p></div>' +
        '<div class="vm"><p class="eyebrow">Mission</p><p class="vm-text">To build and manage commercially sound enterprises that support economic growth, effective management, sustainable development and service delivery.</p></div></div>' +
        '<p class="source-note">Proposed wording for review, paraphrased from the business plan summary in the owner brief. Not yet approved.</p>', 'section-pale') +
      section(head({ eyebrow: 'Objectives', title: 'Four objectives guide our work.' }) +
        '<ol class="objectives objectives-grid">' + D.org.objectives.map((o, i) => '<li><span class="index-mark" aria-hidden="true"></span><div><h3>' + esc(o.title) + '</h3><p>' + esc(o.text) + '</p></div></li>').join('') + '</ol>' +
        '<p class="source-note">' + esc(D.org.objectivesSource) + '</p>') +
      section('<div class="split split-media is-reversed"><div class="split-media-img">' + photo('cover-img', 'Forested cliffs and a waterfall', 'center 60%') + '</div><div>' +
        head({ eyebrow: 'Proposed values', title: 'Principles that shape every decision.', intro: 'Three working principles, proposed for owner review. Open each one to see what it means in practice.' }) +
        accordion([
          { title: 'Community-informed', body: 'Start with context and shared priorities. Decisions are shaped with the people they affect, not presented to them afterwards.' },
          { title: 'Transparent by design', body: 'Make plans, roles and progress understandable. Information is shared in plain language, at the points where it matters.' },
          { title: 'Built for continuity', body: 'Favour capability and relationships that endure. Work is designed so its value continues after a single initiative ends.' }
        ], 'values') + '</div></div>', 'section-ivory')
  });

  P.ownership = () => ({
    title: 'Ownership and Trust Structure', section: 'about',
    html: masthead({ eyebrow: 'About SSDC', title: 'Ownership and trust structure', lead: 'How SSDC is owned, and who it is accountable to, explained in plain language.', crumbs: [{ label: 'About SSDC', path: '/about' }, { label: 'Ownership and Trust Structure' }] }) +
      section('<div class="split"><div>' + head({ eyebrow: 'In plain language', title: 'Owned for the province.' }) + '</div><div class="prose">' +
        '<p>SSDC is presented as a business arm of the Simbu Provincial Government. In a structure like this, the province is the owner, SSDC is the parent company that manages the group, and each subsidiary runs its own business within that framework.</p>' +
        '<p>The diagram below shows that relationship conceptually. It will be replaced with the confirmed structure once the legal instruments are approved.</p></div></div>') +
      section(head({ eyebrow: 'Group structure', title: 'How the pieces fit.' }) + groupTree({ trust: true, uniform: true, caption: 'Conceptual diagram only. It shows the intended relationship and is not a statement of legal ownership.' }), 'section-pale') +
      section(head({ eyebrow: 'Accountability', title: 'Who answers to whom.' }) +
        '<ol class="steps"><li><h3>Owner</h3><p>Sets expectations and receives reports on performance.</p></li><li><h3>Board</h3><p>Oversees strategy, risk and management on the owner’s behalf.</p></li><li><h3>Management</h3><p>Runs SSDC day to day and oversees subsidiaries.</p></li><li><h3>Subsidiaries</h3><p>Operate their businesses and report to SSDC.</p></li></ol>' +
        '<p class="source-note">Illustrative accountability chain for review. Actual reporting lines are awaiting confirmation.</p>') +
      section(head({ eyebrow: 'Awaiting confirmation', title: 'Information still to be supplied.' }) +
        factList([['Shareholding', pending('Not yet supplied.')], ['Trust or holding instrument', pending('Not yet supplied.')], ['Legal registration', pending('Not yet supplied.')], ['Reporting obligations', pending('Not yet supplied.')]]), 'section-white')
  });

  P.governance = () => ({
    title: 'Governance and Board of Directors', section: 'about',
    html: masthead({ eyebrow: 'About SSDC', title: 'Governance and Board of Directors', lead: 'How SSDC is overseen, and the principles that guide its board.', crumbs: [{ label: 'About SSDC', path: '/about' }, { label: 'Governance and Board of Directors' }], art: 'grid' }) +
      section(head({ eyebrow: 'Governance principles', title: 'Oversight that can be seen.', intro: 'Proposed principles for owner review.' }) +
        '<ul class="principle-grid">' + [
          ['Accountability', 'Clear responsibility for decisions, with reporting to the owner.'],
          ['Transparency', 'Plans, roles and results explained in plain language.'],
          ['Commercial discipline', 'Investment decisions tested on sound commercial grounds.'],
          ['Integrity', 'Conflicts of interest declared and managed openly.']
        ].map((p) => '<li><h3>' + esc(p[0]) + '</h3><p>' + esc(p[1]) + '</p></li>').join('') + '</ul>') +
      section(head({ eyebrow: 'Board of Directors', title: 'Board composition.' }) +
        empty({ title: 'Board appointments have not been confirmed', text: 'Directors’ names, roles and profiles will be published once appointments are confirmed. No names or photographs are shown until then.' }) +
        pending('The business plan refers to a Board of Trustees, while the latest sitemap uses Board of Directors. The relationship between the two is awaiting confirmation.', 'Decision needed') +
        '<h3 class="subhead">Committees</h3><p>Board committees will be listed here only once they are confirmed.</p>', 'section-pale') +
      section('<div class="split"><div>' + head({ eyebrow: 'Policies', title: 'Governance documents.' }) + '</div><div><p class="lead">Approved charters and corporate policies will be published in the resources library.</p>' + textLink('Corporate policies and governance documents', '/resources/policies') + '</div></div>')
  });

  P.leadership = () => ({
    title: 'Leadership and Management', section: 'about',
    html: masthead({ eyebrow: 'About SSDC', title: 'Leadership and management', lead: 'The people responsible for running SSDC day to day.', crumbs: [{ label: 'About SSDC', path: '/about' }, { label: 'Leadership and Management' }] }) +
      section(head({ eyebrow: 'Executive team', title: 'Management structure.' }) +
        (D.leadership.length ? '' : empty({ title: 'Leadership profiles have not been published', text: 'Approved executive roles, portraits and short biographies will appear here once supplied.' })) +
        (MODE.demo ? demoNote('Profile template shown with fictional placeholder content.') +
          '<div class="card-grid">' + [1, 2, 3].map((n) => '<article class="card profile"><div class="profile-portrait" aria-hidden="true"></div><div class="card-body"><p class="eyebrow">Role title ' + n + '</p><h3>Name withheld (demonstration)</h3><p>A two-sentence approved biography would appear here.</p></div></article>').join('') + '</div>' : ''))
  });

  P.history = () => {
    const items = D.milestones.length ? D.milestones : (MODE.demo ? D.demoMilestones : []);
    return {
      title: 'Our History and Milestones', section: 'about',
      html: masthead({ eyebrow: 'About SSDC', title: 'Our history and milestones', lead: 'Key moments in the development of SSDC.', crumbs: [{ label: 'About SSDC', path: '/about' }, { label: 'Our History and Milestones' }], art: 'ridges' }) +
        section(head({ eyebrow: 'Timeline', title: 'Milestones.' }) +
          (MODE.demo && !D.milestones.length ? demoNote('Fictional milestones demonstrating the timeline layout.') : '') +
          (items.length ? '<ol class="timeline">' + items.map((m) => '<li><p class="timeline-when">' + esc(m.when) + '</p><div><h3>' + esc(m.title) + '</h3><p>' + esc(m.text) + '</p></div></li>').join('') + '</ol>'
            : empty({ title: 'No milestones have been confirmed', text: 'Approved dates and events will be shown here in order. Nothing is shown until it is confirmed.' })))
    };
  };

  /* ----- Companies ----- */
  P.companies = () => {
    const cos = Q.companies();
    const one = cos.length === 1;
    return {
      title: 'Our Companies', section: 'companies',
      html: masthead({ eyebrow: 'Our Companies', title: 'Group overview', lead: 'SSDC manages provincial business interests through subsidiary companies. Each one appears here automatically once it is approved.', crumbs: [{ label: 'Our Companies' }], art: 'photo', img: { src: 'assets/companies-hero-2.jpg', w: 736, h: 491 }, pos: 'center 62%' }) +
        section('<div class="split"><div>' + head({ eyebrow: 'Group structure', title: 'How the group is organised.', intro: 'SSDC is the parent company. Subsidiaries carry out business in their sectors and report to SSDC.' }) + '</div><div>' + groupTree({ uniform: true }) + '</div></div>', 'section-pale') +
        section(head({ eyebrow: 'Subsidiary directory', title: one ? 'Our first subsidiary.' : 'Subsidiary directory', split: true, intro: cos.length + ' compan' + (cos.length === 1 ? 'y' : 'ies') + ' in the group.' }) +
          (one
            ? '<div class="feature-company"><div class="feature-company-art">' + art('lines') + '</div><div class="feature-company-copy"><p class="eyebrow">' + esc(cos[0].sectorSlugs.map((s) => (Q.sector(s) || {}).title).join(', ')) + '</p><h3>' + esc(cos[0].displayName) + '</h3><p>' + esc(cos[0].shortSummary) + '</p><ul class="link-list link-list-stacked">' + COMPANY_PAGES.map((p) => '<li>' + textLink(p.label, companyPath(cos[0], p.key)) + '</li>').join('') + '</ul></div></div>'
            : filterBar('companies', [{ name: 'q', label: 'Search companies', type: 'search' }, { name: 'sector', label: 'Sector', options: Q.sectors().map((s) => ({ value: s.id, label: s.title })) }]) + '<div data-results="companies"></div>') +
          '<p class="source-note">Further subsidiaries will be listed only once approved. No placeholder companies are shown.</p>'),
      after: (root) => {
        if (!one) bindFilter(root, 'companies', cos, (c, v) => (!v.q || (c.displayName + ' ' + c.shortSummary).toLowerCase().includes(v.q.toLowerCase())) && (!v.sector || c.sectorSlugs.includes(v.sector)), (list) => '<div class="card-grid">' + list.map(companyCard).join('') + '</div>', 'company');
      }
    };
  };

  function companyShell(c, key, title, body) {
    const label = COMPANY_PAGES.find((p) => p.key === key).label;
    const crumbList = [{ label: 'Our Companies', path: '/companies' }].concat(key ? [{ label: c.displayName, path: companyPath(c) }, { label: label }] : [{ label: c.displayName }]);
    return {
      title: (key ? label + ' — ' : '') + c.displayName, section: 'companies',
      html: masthead({ eyebrow: 'Subsidiary' + (key ? ' · ' + label : ''), title: esc(title), lead: esc(c.shortSummary), crumbs: crumbList, art: COMPANY_HERO[c.id] ? 'photo' : 'lines', img: COMPANY_HERO[c.id], pos: 'center 45%', meta: c.visibility === 'test' ? tag('Fictional test fixture', 'ochre') : '' }) +
        companySubnav(c, key) + body
    };
  }

  P.company = (c) => companyShell(c, '', c.displayName,
    section('<div class="split"><div>' + head({ eyebrow: 'Company overview', title: 'About ' + esc(c.shortName) + '.' }) + '</div><div class="prose">' + c.overview.map((p) => '<p>' + esc(p) + '</p>').join('') + '</div></div>') +
    section(head({ eyebrow: 'At a glance', title: 'Company facts.' }) + factList([
      ['Sector', esc(c.sectorSlugs.map((s) => (Q.sector(s) || {}).title).join(', '))],
      ['Parent company', '<a href="' + href('/companies') + '">SSDC — Simbu Sustainable Development Corporation</a>'],
      ['Approved logo', c.approvedLogo ? 'Supplied' : pending('Not yet supplied. No logo is shown until it is approved.')],
      ['Content status', c.status === 'demonstration' ? 'Fictional test fixture' : pending('Company content is awaiting approval.')]
    ]), 'section-pale') +
    section(head({ eyebrow: 'Explore', title: 'More about ' + esc(c.shortName) + '.' }) + indexList(COMPANY_PAGES.filter((p) => p.key).map((p) => ({ label: p.label, path: companyPath(c, p.key) })).concat([{ label: 'Back to the group overview', path: '/companies', summary: 'All SSDC companies and the group structure.' }]))));

  P.companyServices = (c) => {
    const projects = Q.companyProjects(c.id);
    return companyShell(c, 'services-projects', 'Services and projects',
      section(head({ eyebrow: 'Services', title: 'What ' + esc(c.shortName) + ' offers.' }) +
        (c.services.length ? '' : empty({ title: 'Services have not been published', text: 'Approved services will be listed here. None are shown until confirmed.' }))) +
      section(head({ eyebrow: 'Projects', title: 'Company projects.' }) +
        (projects.length ? '<div class="card-grid">' + projects.map(projectCard).join('') + '</div>'
          : empty({ title: 'No projects have been published for this company', text: 'Approved projects will appear here and in the group project pipeline.', actions: textLink('Project pipeline', '/sectors-projects/pipeline') })), 'section-pale'));
  };

  P.companyTeam = (c) => companyShell(c, 'team-contact', 'Team and contact',
    section(head({ eyebrow: 'Team', title: 'People.' }) + (c.team.length ? '' : empty({ title: 'Team details have not been published', text: 'Verified roles and contacts will appear here once approved.' }))) +
    section('<div class="split"><div>' + head({ eyebrow: 'Contact', title: 'Reaching ' + esc(c.shortName) + '.' }) + '</div><div><p class="lead">Until company contact details are confirmed, please use the SSDC contact page.</p>' + btn('Contact SSDC', '/contact', 'solid') + '</div></div>', 'section-pale'));

  P.companyNews = (c) => {
    const news = Q.companyNews(c.id);
    return companyShell(c, 'news', 'News',
      section(head({ eyebrow: 'Company news', title: 'News from ' + esc(c.shortName) + '.' }) +
        (news.length ? '<div class="card-grid">' + news.map(newsCard).join('') + '</div>'
          : empty({ title: 'No company news has been published', text: 'Approved news about this company will appear here.', actions: textLink('All SSDC news', '/news-media/news') }))));
  };

  /* ----- Sectors and projects ----- */
  P.sectorsHome = () => categoryPage('sectors', {
    lead: 'Energy is the group’s first focus. Other sectors are shown as prospective until approved, and projects appear only once confirmed.',
    art: 'energy',
    before: '<div class="stat-row"><div><p class="stat">' + Q.sectors().filter((s) => s.stage === 'focus').length + '</p><p>sector of focus</p></div><div><p class="stat">' + Q.sectors().filter((s) => s.stage === 'prospective').length + '</p><p>prospective sectors</p></div><div><p class="stat">' + Q.projects().length + '</p><p>published projects' + (MODE.demo ? ' (demonstration mode)' : '') + '</p></div></div>' +
      '<p class="source-note">Counts are derived from the records in this preview.</p>'
  });

  P.sectors = () => {
    const focus = Q.sectors().filter((s) => s.stage === 'focus');
    const prospective = Q.sectors().filter((s) => s.stage === 'prospective');
    return {
      title: 'Sectors of Focus', section: 'sectors',
      html: masthead({ eyebrow: 'Sectors and Projects', title: 'Sectors of focus', lead: 'Where SSDC is concentrating first, and where it may look next.', crumbs: [{ label: 'Sectors and Projects', path: '/sectors-projects' }, { label: 'Sectors of Focus' }] }) +
        focus.map((s) => section('<div class="split split-media"><div class="split-media-img art-frame has-photo">' + photo('art-frame-img', '', 'center 50%', COMPANY_HERO['sirox-energy']) + '</div><div>' +
          head({ eyebrow: 'Focus sector', title: esc(s.title) + '.', intro: esc(s.summary) }) + '<p>' + esc(s.detail) + '</p>' +
          '<h3 class="subhead">Related companies</h3><ul class="link-list">' + Q.sectorCompanies(s.id).map((c) => '<li>' + textLink(c.displayName, companyPath(c)) + '</li>').join('') + '</ul>' +
          '<h3 class="subhead">Related projects</h3>' + (Q.sectorProjects(s.id).length ? '<ul class="link-list">' + Q.sectorProjects(s.id).map((p) => '<li>' + textLink(p.title, '/sectors-projects/projects/' + p.slug) + '</li>').join('') + '</ul>' : '<p>No projects have been published yet.</p>') +
          '</div></div>')).join('') +
        section(head({ eyebrow: 'Prospective sectors', title: 'Identified, <em>not yet active.</em>', intro: 'Named in the business plan as potential areas. No active investment or programme is implied.', split: true }) +
          '<ul class="principle-grid sector-cards">' + prospective.map((s) => '<li><p>' + tag('Prospective') + '</p><h3>' + esc(s.title) + '</h3><p>' + esc(s.summary) + '</p>' +
            '<a class="btn btn-ghost btn-small" href="' + href(sectorPath(s)) + '">Explore ' + esc(s.title) + '<span class="sr-only"> (prospective sector)</span></a></li>').join('') + '</ul>', 'section-pale')
    };
  };

  /* Dedicated page for a prospective sector. Only what the records state is shown;
     everything else is marked as awaiting approval, so nothing is implied as active. */
  P.sector = (s) => {
    const others = Q.sectors().filter((x) => x.stage === 'prospective' && x.id !== s.id);
    const cos = Q.sectorCompanies(s.id);
    const projects = Q.sectorProjects(s.id);
    return {
      title: s.title + ' (Prospective Sector)', section: 'sectors',
      html: masthead({ eyebrow: 'Prospective sector', title: esc(s.title) + '.', lead: esc(s.summary), crumbs: [{ label: 'Sectors and Projects', path: '/sectors-projects' }, { label: 'Sectors of Focus', path: '/sectors-projects/sectors' }, { label: s.title }], art: SECTOR_HERO[s.id] ? 'photo' : (SECTOR_ART[s.id] || 'ridges'), img: SECTOR_HERO[s.id], pos: (SECTOR_HERO[s.id] && SECTOR_HERO[s.id].pos) || 'center 42%', meta: tag('Prospective') }) +
        section('<div class="split"><div>' + head({ eyebrow: 'Status', title: 'Identified, <em>not yet active.</em>' }) + '</div><div class="prose"><p class="lead">' + esc(s.detail) + '</p>' +
          factList([
            ['Stage', tag('Prospective')],
            ['Responsible company', cos.length ? cos.map((c) => '<a href="' + href(companyPath(c)) + '">' + esc(c.displayName) + '</a>').join(', ') : 'None assigned. A company is named here only once approved.'],
            ['Published projects', projects.length ? projects.map((p) => '<a href="' + href('/sectors-projects/projects/' + p.slug) + '">' + esc(p.title) + '</a>').join(', ') : 'None yet. Projects appear only once approved.'],
            ['Source', esc(s.source)]
          ]) + '</div></div>') +
        section(head({ eyebrow: 'Page structure', title: 'What this page will cover <em>once approved.</em>', intro: 'The sections below are prepared so the page can be completed from approved material without redesign.', split: true }) +
          '<ul class="principle-grid">' + [
            ['Opportunity overview', 'The case for ' + s.title.toLowerCase() + ' in Simbu Province.'],
            ['Provincial context', 'Relevant local conditions, drawn from the approved business plan.'],
            ['Approach and partners', 'How SSDC would take part and the partnership routes available.'],
            ['Projects', 'Approved projects in this sector, linked to the project pipeline.']
          ].map((r) => '<li><p>' + tag('Awaiting approval') + '</p><h3>' + esc(r[0]) + '</h3><p>' + esc(r[1]) + '</p></li>').join('') + '</ul>', 'section-pale') +
        section('<div class="split"><div>' + head({ eyebrow: 'Get involved', title: 'Interested in ' + esc(s.title.toLowerCase()) + '?', intro: 'Prospective partners can register interest. This preview does not send anything.' }) +
          '<div class="actions">' + btn('Make a partnership enquiry', '/invest-partner/enquiry', 'solid') + btn('Back to sectors of focus', '/sectors-projects/sectors', 'ghost') + '</div></div>' +
          '<div><h2 class="h3">Other prospective sectors</h2>' + indexList(others.map((x) => ({ label: x.title, path: sectorPath(x), summary: x.summary })), { compact: true }) + '</div></div>')
    };
  };

  P.pipeline = () => {
    const projects = Q.projects();
    return {
      title: 'Project Pipeline', section: 'sectors',
      html: masthead({ eyebrow: 'Sectors and Projects', title: 'Project pipeline', lead: 'Projects by sector, company and status. Only approved projects are listed.', crumbs: [{ label: 'Sectors and Projects', path: '/sectors-projects' }, { label: 'Project Pipeline' }], art: 'photo', img: PROJECT_HERO, pos: 'center 50%' }) +
        section(
          (projects.length
            ? (MODE.demo ? demoNote('The project below is fictional and shown only in preview fixture mode. It is excluded from normal counts.') : '') +
              filterBar('pipeline', [
                { name: 'q', label: 'Search projects', type: 'search' },
                { name: 'sector', label: 'Sector', options: Q.sectors().map((s) => ({ value: s.id, label: s.title })) },
                { name: 'company', label: 'Company', options: Q.companies().map((c) => ({ value: c.id, label: c.displayName })) },
                { name: 'status', label: 'Status', options: D.projectStatuses.map((s) => ({ value: s, label: s })) }
              ]) + '<div data-results="pipeline"></div>'
            : empty({ title: 'No projects have been published yet', text: 'Approved projects will be listed here with their sector, responsible company and status. Statuses are assigned only from approved data.', actions: textLink('Sectors of focus', '/sectors-projects/sectors') + textLink('Our companies', '/companies') })) +
          '<div class="status-legend"><p class="eyebrow">Status labels</p><ul>' + D.projectStatuses.map((s) => '<li>' + tag(s, statusTone(s)) + '</li>').join('') + '</ul></div>'),
      after: (root) => bindFilter(root, 'pipeline', projects, (p, v) =>
        (!v.q || (p.title + ' ' + p.summary).toLowerCase().includes(v.q.toLowerCase())) && (!v.sector || p.sectorId === v.sector) && (!v.company || p.companyId === v.company) && (!v.status || p.status === v.status),
      (list) => '<div class="card-grid">' + list.map(projectCard).join('') + '</div>', 'project')
    };
  };

  P.project = (p) => {
    const s = Q.sector(p.sectorId);
    const c = Q.companyById(p.companyId);
    const related = Q.projects().filter((x) => x.id !== p.id && x.sectorId === p.sectorId);
    return {
      title: p.title, section: 'sectors',
      html: masthead({ eyebrow: 'Project', title: esc(p.title), lead: esc(p.summary), crumbs: [{ label: 'Sectors and Projects', path: '/sectors-projects' }, { label: 'Project Pipeline', path: '/sectors-projects/pipeline' }, { label: p.title }], art: 'photo', img: PROJECT_HERO, pos: 'center 50%', meta: tag(p.status, statusTone(p.status)) + (s ? tag(s.title) : '') }) +
        section((p.visibility === 'demo' ? demoNote('This project is fictional. It demonstrates the project detail template and is excluded from the public directory and counts.') : '') +
          '<div class="split"><div>' + head({ eyebrow: 'Overview', title: 'Objective.' }) + '</div><div class="prose"><p class="lead">' + esc(p.objective) + '</p>' +
          factList([['Status', tag(p.status, statusTone(p.status))], ['Sector', s ? esc(s.title) : '—'], ['Responsible company', c ? '<a href="' + href(companyPath(c)) + '">' + esc(c.displayName) + '</a>' : 'Not applicable (demonstration)'], ['Location', p.location ? esc(p.location) : pending('Shown only once verified.')]]) + '</div></div>') +
        section('<div class="split"><div><h2 class="h3">Scope</h2><ul class="tick-list">' + p.scope.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div><div><h2 class="h3">Progress</h2><ol class="progress-list">' + p.progress.map((x) => '<li class="' + (x.done ? 'is-done' : '') + '"><span class="sr-only">' + (x.done ? 'Done: ' : 'Not yet done: ') + '</span>' + esc(x.label) + '</li>').join('') + '</ol></div></div>', 'section-pale') +
        section('<div class="split"><div>' + head({ eyebrow: 'Related', title: 'Related projects.' }) + (related.length ? '<div class="card-grid">' + related.map(projectCard).join('') + '</div>' : '<p>No related projects.</p>') + '</div><div><h2 class="h3">Questions about this project?</h2><p>Contact SSDC for more information.</p>' + btn('Contact SSDC', '/contact', 'solid') + ' ' + textLink('Back to the pipeline', '/sectors-projects/pipeline') + '</div></div>')
    };
  };

  /* ----- Invest and partner ----- */
  P.investHome = () => categoryPage('invest', {
    lead: 'Simbu offers land, people and connections for responsible investment. Learn why, how SSDC intends to partner, and how to get in touch.',
    art: 'photo', pos: 'center 55%'
  });

  /* Dedicated page for a district. The location summary is the only stated content; each of the six topics is
     prepared as a section that is completed from approved material, so nothing is implied about the district. */
  P.district = (d) => {
    const others = D.province.districtPages.filter((x) => x.slug !== d.slug);
    const topics = D.province.districtTopics;
    // what each section can honestly show today; everything else waits for approved material
    const body = {
      geography: '<p class="lead">' + esc(d.summary) + '</p>' +
        pending('Terrain, altitude, rivers and landmarks will be added from approved provincial sources.', 'Content needed') +
        '<p class="source-note">' + esc(D.province.districtSource) + '</p>',
      economy: pending('The district’s main economic activities and growth areas will be added from the approved business plan.', 'Content needed') +
        '<div class="actions">' + textLink('Sectors of focus', '/sectors-projects/sectors') + '</div>',
      resources: pending('Land, water, forest and mineral resources will be listed only as recorded in approved sources.', 'Content needed'),
      investment: pending('Opportunities specific to ' + esc(d.name) + ' will be published once approved. No invitation is implied until then.', 'Content needed') +
        '<div class="actions">' + textLink('Partnership opportunities', '/invest-partner/opportunities') + textLink('Make an enquiry', '/invest-partner/enquiry') + '</div>',
      infrastructure: pending('Roads, airstrips, power, water, communications and public facilities will be described from approved provincial records.', 'Content needed'),
      projects: empty({ title: 'No projects have been published for this district', text: 'Approved projects planned for ' + esc(d.name) + ' will be listed here and in the group project pipeline.', actions: textLink('Project pipeline', '/sectors-projects/pipeline') })
    };
    return {
      title: d.name + ' District', section: 'invest',
      html: masthead({ eyebrow: 'District of Simbu Province', title: esc(d.name) + '.', lead: esc(d.summary), crumbs: [{ label: 'Invest and Partner', path: '/invest-partner' }, { label: 'Why Invest in Simbu', path: '/invest-partner/why-simbu' }, { label: d.name + ' District' }], art: 'photo', pos: 'center 30%', meta: tag('Draft profile') }) +
        // 1. orientation: the facts on one side, the page's six sections as a jump list on the other
        section('<div class="split district-intro"><div>' + head({ eyebrow: 'District profile', title: esc(d.name) + ' at a glance.' }) +
          factList([
            ['Province', '<a href="' + href('/invest-partner/why-simbu') + '">Simbu Province</a>'],
            ['Districts in the province', String(D.province.districtPages.length)],
            ['Profile status', tag('Draft profile')]
          ]) + '</div>' +
          '<nav class="district-jump" aria-label="On this page"><h2 class="h3">On this page</h2><ul>' +
          topics.map((t) => '<li><button type="button" data-jump="district-' + t.id + '"><span>' + esc(t.title) + '</span>' + arrow + '</button></li>').join('') + '</ul></nav></div>') +
        // 2. the six sections, in the order a reader builds a picture: the place, what it has, what could be done there
        topics.map((t, i) => section('<div class="split district-topic"><div>' +
          head({ eyebrow: d.name + ' District', title: esc(t.title) + '.', id: 'district-' + t.id }) +
          '<p class="section-intro">' + esc(t.text) + '</p></div><div>' + body[t.id] + '</div></div>' +
          // placeholder cards: the title is always shown; the description appears on hover or keyboard focus (always on touch screens)
          '<ul class="district-cards" aria-label="' + esc(t.title) + ': topics to be covered">' + t.cards.map((c) => '<li class="district-card" tabindex="0"><img class="district-card-img" src="' + c[2] + '" alt="" loading="lazy" decoding="async"><p class="district-card-tag">Placeholder</p><h3>' + esc(c[0]) + '</h3><p class="district-card-detail">' + esc(c[1]) + '</p></li>').join('') + '</ul>',
          'district-section' + (i % 2 === 0 ? ' section-pale' : ''), 'district-' + t.id)).join('') +
        // 3. the district in pictures: frames are held for owner-supplied photographs; no stand-in images are shown as the district
        section(head({ eyebrow: 'Gallery', title: esc(d.name) + ' <em>in pictures.</em>', id: 'district-pictures' }) +
          '<ul class="district-pictures" aria-label="Stand-in photographs">' + D.province.districtPictures.map((c) => '<li><div class="district-picture-frame has-photo" tabindex="0"><img src="' + c[1] + '" alt="Stand-in photograph: ' + esc(c[0].toLowerCase()) + '" loading="lazy" decoding="async">' +
            '<div class="district-picture-mark"><p>' + esc(c[2]) + '</p><p class="district-picture-credit">' + esc(c[3]) + '</p></div></div></li>').join('') + '</ul>',
          'district-gallery section-pale', 'district-pictures') +
        // 4. next steps
        section('<div class="split"><div>' + head({ eyebrow: 'Get involved', title: 'Interested in ' + esc(d.name) + '?', intro: 'Investors and development partners can register interest. This preview does not send anything.' }) +
          '<div class="actions">' + btn('Make a partnership enquiry', '/invest-partner/enquiry', 'solid') + btn('Back to Why invest in Simbu', '/invest-partner/why-simbu', 'ghost') + '</div></div>' +
          '<div><h2 class="h3">Other districts</h2><ul class="district-list is-single">' + others.map((x) => '<li><a href="' + href(districtPath(x)) + '"><span>' + esc(x.name) + '<span class="sr-only"> District</span></span>' + arrow + '</a></li>').join('') + '</ul></div></div>')
    };
  };

  P.whySimbu = () => ({
    title: 'Why Invest in Simbu', section: 'invest',
    html: masthead({ eyebrow: 'Invest and Partner', title: 'Why invest in <em>Simbu</em>', lead: 'A highland province with natural assets, a young population and room for responsible enterprise.', crumbs: [{ label: 'Invest and Partner', path: '/invest-partner' }, { label: 'Why Invest in Simbu' }], art: 'photo', pos: 'center 20%' }) +
      section('<div class="split"><div>' + head({ eyebrow: 'The province', title: 'Simbu at a glance.' }) + '</div><div class="prose"><p class="lead">' + esc(D.province.summary) + '</p>' +
        '<h3 class="subhead">Six districts</h3><ul class="district-list">' + D.province.districtPages.map((d) => '<li><a href="' + href(districtPath(d)) + '"><span>' + esc(d.name) + '<span class="sr-only"> District</span></span>' + arrow + '</a></li>').join('') + '</ul>' +
        '<p class="source-note">' + esc(D.province.source) + '</p></div></div>') +
      section(head({ eyebrow: 'Opportunity', title: 'Where opportunity lies.', intro: 'Opportunity areas identified in the business plan. These describe potential, not guaranteed returns or active programmes.', split: true }) +
        '<ul class="principle-grid">' + Q.sectors().map((s) => '<li><p>' + tag(s.stage === 'focus' ? 'Focus' : 'Prospective', s.stage === 'focus' ? 'green' : '') + '</p><h3>' + esc(s.title) + '</h3><p>' + esc(s.summary) + '</p></li>').join('') + '</ul>', 'section-pale') +
      section('<div class="split"><div>' + head({ eyebrow: 'Access and infrastructure', title: 'Connectivity.' }) + '</div><div>' +
        pending('Connectivity, access and infrastructure context will be drawn from the business plan (pages 11–17), which has not been supplied for this review.', 'Content needed') +
        '<div class="actions">' + btn('Partnership opportunities', '/invest-partner/opportunities', 'solid') + textLink('Make an enquiry', '/invest-partner/enquiry') + '</div></div></div>')
  });

  P.opportunities = () => ({
    title: 'Partnership Opportunities', section: 'invest',
    html: masthead({ eyebrow: 'Invest and Partner', title: 'Partnership opportunities', lead: 'The ways SSDC intends to work with partners. These are possible channels, not active invitations.', crumbs: [{ label: 'Invest and Partner', path: '/invest-partner' }, { label: 'Partnership Opportunities' }], art: 'rings' }) +
      section(head({ eyebrow: 'Approaches', title: 'Three ways to partner.' }) +
        '<ol class="partner-list">' + D.partnership.map((p, i) => '<li><span class="index-mark" aria-hidden="true"></span><div><h3>' + esc(p.title) + '</h3><p>' + esc(p.text) + '</p></div></li>').join('') + '</ol>' +
        '<p class="source-note">' + esc(D.partnershipSource) + '</p>') +
      section('<div class="split"><div>' + head({ eyebrow: 'Current opportunities', title: 'Open invitations.' }) + '</div><div>' + empty({ title: 'No partnership invitations are open', text: 'Formal invitations will be published here once approved.', actions: btn('Register interest', '/invest-partner/enquiry', 'solid') + textLink('Read the FAQ', '/invest-partner/faq') }) + '</div></div>', 'section-pale')
  });

  P.enquiry = () => ({
    title: 'Investor Enquiry', section: 'invest',
    html: masthead({ eyebrow: 'Invest and Partner', title: 'Investor enquiry', lead: 'Tell us about your interest. In this preview the form checks your entries but sends nothing.', crumbs: [{ label: 'Invest and Partner', path: '/invest-partner' }, { label: 'Investor Enquiry' }], art: 'photo', img: { src: 'assets/investor-hero.jpg', w: 736, h: 920, zoom: 1.12 }, pos: 'center 47%' }) +
      section('<div class="split split-form"><div>' + head({ eyebrow: 'Before you start', title: 'What happens next.' }) + '<p>Once enquiries open, SSDC will review each enquiry and respond to those that match its priorities.</p>' + pending('Enquiry handling and response times are awaiting confirmation. Sending is deferred until a backend is authorised.', 'Integration deferred') + textLink('Frequently asked questions', '/invest-partner/faq') + '</div><div>' + formHTML('enquiry') + '</div></div>'),
    after: bindForms
  });

  P.faq = () => ({
    title: 'Frequently Asked Questions', section: 'invest',
    html: masthead({ eyebrow: 'Invest and Partner', title: 'Frequently asked questions', lead: 'Answers drawn from approved source material only.', crumbs: [{ label: 'Invest and Partner', path: '/invest-partner' }, { label: 'Frequently Asked Questions' }] }) +
      section('<div class="split"><div>' + head({ eyebrow: 'FAQ', title: 'Common questions.' }) + '<p>Can’t find your answer?</p>' + btn('Make an enquiry', '/invest-partner/enquiry', 'solid') + '</div><div>' +
        accordion(D.faq.map((f) => ({ title: f.q, body: f.a }))) + '</div></div>')
  });

  /* ----- News and media ----- */
  P.newsHome = () => categoryPage('news', { lead: 'News, media releases, photography and resources for journalists. Only approved material is published.', art: 'photo', img: { src: 'assets/news-hero.jpg', w: 736, h: 552 }, pos: 'center 50%' });

  function newsListing(kind, title, crumb) {
    const items = Q.news(kind);
    const cats = Array.from(new Set(items.map((n) => n.category)));
    return {
      title: crumb, section: 'news',
      html: masthead({ eyebrow: 'News and Media', title: title, lead: kind === 'release' ? 'Official statements issued by SSDC.' : 'Updates from SSDC and its companies.', crumbs: [{ label: 'News and Media', path: '/news-media' }, { label: crumb }] }) +
        section(items.length
          ? (MODE.demo ? demoNote() : '') + filterBar('news-' + kind, [{ name: 'q', label: 'Search', type: 'search' }, { name: 'category', label: 'Category', options: cats.map((c) => ({ value: c, label: c })) }]) + '<div data-results="news-' + kind + '"></div>'
          : empty({ title: kind === 'release' ? 'No media releases have been published' : 'No news has been published yet', text: 'Approved items will appear here, with dates and categories once verified.', actions: textLink('Media kit and press contact', '/news-media/media-kit') })),
      after: (root) => bindFilter(root, 'news-' + kind, items, (n, v) => (!v.q || (n.title + ' ' + n.summary).toLowerCase().includes(v.q.toLowerCase())) && (!v.category || n.category === v.category), (list) => '<div class="card-grid">' + list.map(newsCard).join('') + '</div>', kind === 'release' ? 'release' : 'article')
    };
  }
  P.news = () => newsListing('news', 'News and updates', 'News and Updates');
  P.releases = () => newsListing('release', 'Media releases', 'Media Releases');

  P.article = (n) => {
    const list = n.kind === 'release' ? { label: 'Media Releases', path: '/news-media/releases' } : { label: 'News and Updates', path: '/news-media/news' };
    const related = Q.news().filter((x) => x.id !== n.id);
    return {
      title: n.title, section: 'news',
      html: masthead({ eyebrow: n.category, title: esc(n.title), lead: esc(n.summary), crumbs: [{ label: 'News and Media', path: '/news-media' }, list, { label: n.title }], meta: '<span class="meta-item">' + (n.verifiedDate ? esc(n.verifiedDate) : 'Date shown once approved') + '</span>' }) +
        section('<article class="article">' + (n.visibility === 'demo' ? demoNote() : '') + '<div class="prose">' + n.body.map((p) => '<p>' + esc(p) + '</p>').join('') + '</div>' +
          '<div class="article-actions"><button class="btn btn-ghost btn-small" type="button" data-copy-link>Copy link to this page</button><span class="copy-status" role="status" aria-live="polite"></span></div></article>') +
        section(head({ eyebrow: 'Related', title: 'More stories.' }) + (related.length ? '<div class="card-grid">' + related.map(newsCard).join('') + '</div>' : '<p>No related stories.</p>') + textLink('Back to ' + list.label.toLowerCase(), list.path), 'section-pale'),
      after: (root) => {
        const b = $('[data-copy-link]', root);
        const status = $('.copy-status', root);
        b.addEventListener('click', () => {
          let settled = false;
          const done = (ok) => { if (settled) return; settled = true; status.textContent = ok ? 'Link copied.' : 'Copy not available. The link is: ' + location.href; };
          if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(location.href).then(() => done(true), () => done(false));
            setTimeout(() => done(false), 1200); // clipboard permission never answered
          } else done(false);
        });
      }
    };
  };

  P.gallery = () => {
    const items = Q.gallery();
    return {
      title: 'Photo and Video Gallery', section: 'news',
      html: masthead({ eyebrow: 'News and Media', title: 'Photo and video gallery', lead: 'Approved photography and video. Every image is labelled with its source.', crumbs: [{ label: 'News and Media', path: '/news-media' }, { label: 'Photo and Video Gallery' }] }) +
        section((MODE.demo ? demoNote('Illustrations below are original artwork added in preview fixture mode to demonstrate gallery navigation.') : '') +
          (items.length ? '<ul class="gallery">' + items.map((g, i) => '<li><button type="button" class="gallery-item" data-index="' + i + '" aria-label="Open image: ' + esc(g.alt) + '">' +
            (g.src ? '<img src="' + esc(g.src) + '" alt="" loading="lazy" decoding="async" width="1600" height="1000">' : '<span class="gallery-art">' + art(g.art) + '</span>') +
            '</button><p class="gallery-caption">' + esc(g.caption) + '</p></li>').join('') + '</ul>'
            : empty({ title: 'No media has been published', text: 'Approved photography and video will appear here.' })) +
          '<p class="source-note">Video will be added only once approved. No external video players are embedded in this preview.</p>'),
      after: (root) => $$('.gallery-item', root).forEach((b) => b.addEventListener('click', () => openLightbox(items, +b.dataset.index, b)))
    };
  };

  P.mediaKit = () => ({
    title: 'Media Kit and Press Contact', section: 'news',
    html: masthead({ eyebrow: 'News and Media', title: 'Media kit and press contact', lead: 'Approved brand assets and the press contact for journalists.', crumbs: [{ label: 'News and Media', path: '/news-media' }, { label: 'Media Kit and Press Contact' }] }) +
      section(head({ eyebrow: 'Media kit', title: 'Downloads for media.' }) +
        '<ul class="file-list">' + ['SSDC logo pack', 'Sirox Energy Limited logo pack', 'Corporate fact sheet', 'Approved photography'].map((t) => '<li><div><h3>' + esc(t) + '</h3><p>Not yet approved for release.</p></div><span class="file-unavailable">Unavailable</span></li>').join('') + '</ul>') +
      section('<div class="split"><div>' + head({ eyebrow: 'Press contact', title: 'Media enquiries.' }) + '</div><div>' + pending('A press contact has not been confirmed. Until then, please use the general contact page.') + btn('Contact SSDC', '/contact', 'solid') + '</div></div>', 'section-pale')
  });

  /* ----- Reports and resources ----- */
  P.resourcesHome = () => categoryPage('resources', { lead: 'Reports, policies, tenders and downloads. Documents appear only once approved for public release.', art: 'photo', img: { src: 'assets/resources-hero.jpg', w: 736, h: 736 }, pos: 'center 86%' });

  function resourcePage(id) {
    const cat = D.resourceCategories.find((r) => r.id === id);
    const items = Q.resources(id);
    const notes = {
      'annual-reports': 'Annual reports will be published once approved. No financial figures are shown before then.',
      policies: 'Approved corporate policies and governance documents will be listed here.',
      tenders: 'Procurement notices will appear here with their status and closing dates only once confirmed. No submissions are accepted through this website.',
      downloads: 'Authorised public files will be collected here. Internal planning documents are not published.'
    };
    return {
      title: cat.title, section: 'resources',
      html: masthead({ eyebrow: 'Reports and Resources', title: esc(cat.title), lead: esc(cat.summary), crumbs: [{ label: 'Reports and Resources', path: '/resources' }, { label: cat.title }] }) +
        section(items.length
          ? (MODE.demo ? demoNote() : '') + filterBar('res-' + id, [{ name: 'q', label: 'Search', type: 'search' }, { name: 'format', label: 'Format', options: Array.from(new Set(items.map((r) => r.format))).map((f) => ({ value: f, label: f })) }]) + '<div data-results="res-' + id + '"></div>'
          : empty({ title: 'Nothing has been published yet', text: esc(notes[id]), actions: textLink('All reports and resources', '/resources') })),
      after: (root) => bindFilter(root, 'res-' + id, items, (r, v) => (!v.q || r.title.toLowerCase().includes(v.q.toLowerCase())) && (!v.format || r.format === v.format),
        (list) => '<ul class="file-list">' + list.map((r) => '<li><div><h3>' + esc(r.title) + '</h3><p>' + esc(r.summary) + '</p><p class="card-meta">' + esc(r.format) + ' · ' + esc(r.size) + '</p></div><a class="btn btn-ghost btn-small" href="' + esc(r.file) + '" download>Download<span class="sr-only"> ' + esc(r.title) + '</span></a></li>').join('') + '</ul>', 'document')
    };
  }

  /* ----- Contact ----- */
  P.contact = () => ({
    title: 'Contact Us', section: 'contact',
    html: masthead({ eyebrow: 'Contact', title: 'Contact us', lead: 'How to reach SSDC. Contact details will be published once verified.', crumbs: [{ label: 'Contact' }], art: 'photo', img: { src: 'assets/contact-hero.jpg', w: 736, h: 441 }, pos: 'center 60%' }) +
      section('<div class="split split-form"><div>' + head({ eyebrow: 'Contact channels', title: 'Get in touch.' }) +
        factList([['Office address', pending('Awaiting verification.')], ['Telephone', pending('Awaiting verification.')], ['Email', pending('Awaiting verification.')], ['Postal address', pending('Awaiting verification.')]]) +
        '<div class="map-placeholder" role="img" aria-label="Map unavailable until the office location is verified"><span>Map unavailable</span><p>A map will be added once the office location is verified and a map service is authorised.</p></div>' +
        '<ul class="link-list link-list-stacked">' + '<li>' + textLink('Careers', '/contact/careers') + '</li><li>' + textLink('Community feedback', '/contact/community-feedback') + '</li><li>' + textLink('Investor enquiry', '/invest-partner/enquiry') + '</li></ul>' +
        '</div><div>' + head({ eyebrow: 'Send a message', title: 'Contact form.' }) + formHTML('contact') + '</div></div>'),
    after: bindForms
  });

  P.careers = () => ({
    title: 'Careers', section: 'contact',
    html: masthead({ eyebrow: 'Contact', title: 'Careers', lead: 'Work with SSDC and its companies.', crumbs: [{ label: 'Contact', path: '/contact' }, { label: 'Careers' }] }) +
      section(head({ eyebrow: 'Vacancies', title: 'Current opportunities.' }) +
        (D.careers.length ? '' : empty({ title: 'There are no vacancies at the moment', text: 'Approved roles will be listed here with their category and location. Applications are not accepted through this preview.', actions: textLink('Contact SSDC', '/contact') })))
  });

  P.feedback = () => ({
    title: 'Community Feedback', section: 'contact',
    html: masthead({ eyebrow: 'Contact', title: 'Community feedback', lead: 'Share a concern, suggestion or compliment. You can choose to stay anonymous.', crumbs: [{ label: 'Contact', path: '/contact' }, { label: 'Community Feedback' }] }) +
      section('<div class="split split-form"><div>' + head({ eyebrow: 'How feedback works', title: 'Your voice matters.' }) + '<p>Feedback helps SSDC understand community priorities. In this preview the form demonstrates the experience only.</p>' +
        pending('Draft consent notice: feedback would be used only to respond and to improve SSDC’s work. Final wording awaits approval. No uploads are accepted.', 'Draft') + '</div><div>' + formHTML('feedback') + '</div></div>'),
    after: bindForms
  });

  /* ----- Utility pages ----- */
  function draftPage(title, crumb, sections) {
    return {
      title: crumb, section: null,
      html: masthead({ eyebrow: 'Draft for approval', title: esc(title), lead: 'This page contains draft copy awaiting approval. It is not an established policy and makes no claim of compliance or certification.', crumbs: [{ label: crumb }], art: 'photo', img: { src: 'assets/legal-hero.jpg', w: 736, h: 552 }, pos: 'center 55%' }) +
        section('<div class="prose prose-wide">' + sections.map((s) => '<h2 class="h3">' + esc(s[0]) + '</h2><p>' + esc(s[1]) + '</p>').join('') + '</div>')
    };
  }
  P.privacy = () => draftPage('Privacy', 'Privacy', [
    ['Draft status', 'SSDC’s privacy statement has not been approved. The headings below show the intended structure.'],
    ['Information we collect', 'To be confirmed. This preview collects no information: forms are not sent or stored and no analytics or cookies are used.'],
    ['How information is used', 'To be confirmed once enquiry handling is approved.'],
    ['Contact', 'Privacy questions will be directed to a contact to be confirmed.']
  ]);
  P.terms = () => draftPage('Terms of use and disclaimer', 'Terms of Use and Disclaimer', [
    ['Draft status', 'These terms have not been approved and do not yet apply.'],
    ['Use of this website', 'To be confirmed.'],
    ['Disclaimer', 'Content in this preview is for design review. Statements about plans describe intentions, not achieved outcomes.'],
    ['Third-party links', 'To be confirmed.']
  ]);
  P.accessibility = () => draftPage('Accessibility', 'Accessibility', [
    ['Draft status', 'This statement is a draft. No accessibility certification is claimed.'],
    ['Our approach', 'The website is being designed against WCAG 2.2 AA as a target: readable contrast, keyboard access, visible focus, clear headings, labelled forms and support for reduced motion.'],
    ['Known limitations', 'To be documented after formal testing.'],
    ['Feedback', 'Accessibility feedback will be directed to a contact to be confirmed.']
  ]);

  P.sitemap = () => {
    const tree = navTree();
    const list = (items) => '<ul>' + items.map((it) => '<li><a href="' + href(it.path) + '">' + esc(it.label) + '</a>' + (it.children ? list(it.children.filter((k) => k.path !== it.path)) : '') + '</li>').join('') + '</ul>';
    return {
      title: 'Sitemap', section: null,
      html: masthead({ eyebrow: 'Website', title: 'Sitemap', lead: 'Every page on the SSDC website, generated from the route registry.', crumbs: [{ label: 'Sitemap' }], art: 'photo', img: { src: 'assets/sitemap-hero.jpg', w: 735, h: 490 }, pos: 'center 55%' }) +
        section('<div class="sitemap"><div><h2 class="h3"><a href="' + href('/') + '">Home</a></h2></div>' +
          tree.map((c) => '<div><h2 class="h3"><a href="' + href(c.path) + '">' + esc(c.label) + '</a></h2>' + list(c.children.filter((k) => k.path !== c.path)) + '</div>').join('') +
          '<div><h2 class="h3">Website information</h2>' + list(UTILITY) + '</div></div>')
    };
  };

  P.notFound = (o) => {
    o = o || {};
    return {
      title: o.title || 'Page not found', section: null, notFound: true,
      html: masthead({ eyebrow: 'Error 404', title: esc(o.title || 'Page not found'), lead: esc(o.text || 'The page you were looking for does not exist or has moved.'), crumbs: [{ label: o.title || 'Page not found' }] }) +
        section('<div class="actions">' + btn('Go to the homepage', '/', 'solid') + (o.back ? btn(o.back.label, o.back.path, 'ghost') : '') + btn('View the sitemap', '/sitemap', 'ghost') + '</div>')
    };
  };

  /* ---------- route table ---------- */
  const STATIC = {
    '/': P.home,
    '/about': P.about, '/about/who-we-are': P.whoWeAre, '/about/ownership-and-trust': P.ownership, '/about/governance': P.governance, '/about/leadership': P.leadership, '/about/history': P.history,
    '/companies': P.companies,
    '/sectors-projects': P.sectorsHome, '/sectors-projects/sectors': P.sectors, '/sectors-projects/pipeline': P.pipeline,
    '/invest-partner': P.investHome, '/invest-partner/why-simbu': P.whySimbu, '/invest-partner/opportunities': P.opportunities, '/invest-partner/enquiry': P.enquiry, '/invest-partner/faq': P.faq,
    '/news-media': P.newsHome, '/news-media/news': P.news, '/news-media/releases': P.releases, '/news-media/gallery': P.gallery, '/news-media/media-kit': P.mediaKit,
    '/resources': P.resourcesHome, '/resources/annual-reports': () => resourcePage('annual-reports'), '/resources/policies': () => resourcePage('policies'), '/resources/tenders': () => resourcePage('tenders'), '/resources/downloads': () => resourcePage('downloads'),
    '/contact': P.contact, '/contact/careers': P.careers, '/contact/community-feedback': P.feedback,
    '/privacy': P.privacy, '/terms': P.terms, '/accessibility': P.accessibility, '/sitemap': P.sitemap
  };

  function resolve(path) {
    if (STATIC[path]) return STATIC[path]();
    let m = path.match(/^\/companies\/([a-z0-9-]+)(?:\/([a-z-]+))?$/);
    if (m) {
      const c = Q.company(m[1]);
      if (!c) return P.notFound({ title: 'Company not found', text: 'We could not find that company in the SSDC group.', back: { label: 'Back to our companies', path: '/companies' } });
      const sub = { undefined: P.company, 'services-projects': P.companyServices, 'team-contact': P.companyTeam, news: P.companyNews }[m[2]];
      return sub ? sub(c) : P.notFound({ title: 'Page not found', text: 'That section does not exist for ' + c.displayName + '.', back: { label: 'Back to ' + c.displayName, path: companyPath(c) } });
    }
    m = path.match(/^\/sectors-projects\/sectors\/([a-z0-9-]+)$/);
    if (m) {
      const s = Q.sectors().find((x) => x.slug === m[1] && x.stage === 'prospective');
      return s ? P.sector(s) : P.notFound({ title: 'Sector not found', text: 'We could not find that sector.', back: { label: 'Back to sectors of focus', path: '/sectors-projects/sectors' } });
    }
    m = path.match(/^\/invest-partner\/districts\/([a-z0-9-]+)$/);
    if (m) {
      const d = D.province.districtPages.find((x) => x.slug === m[1]);
      return d ? P.district(d) : P.notFound({ title: 'District not found', text: 'We could not find that district.', back: { label: 'Back to Why invest in Simbu', path: '/invest-partner/why-simbu' } });
    }
    m = path.match(/^\/sectors-projects\/projects\/([a-z0-9-]+)$/);
    if (m) {
      const p = Q.project(m[1]);
      return p ? P.project(p) : P.notFound({ title: 'Project not found', text: 'We could not find that project. It may not have been published.', back: { label: 'Back to the project pipeline', path: '/sectors-projects/pipeline' } });
    }
    m = path.match(/^\/news-media\/(news|releases)\/([a-z0-9-]+)$/);
    if (m) {
      const kind = m[1] === 'releases' ? 'release' : 'news';
      const n = Q.article(kind, m[2]);
      const back = kind === 'release' ? { label: 'Back to media releases', path: '/news-media/releases' } : { label: 'Back to news', path: '/news-media/news' };
      return n ? P.article(n) : P.notFound({ title: 'Article not found', text: 'We could not find that article. It may not have been published.', back: back });
    }
    return P.notFound();
  }

  /* =======================================================================
     SHELL: header, menu, search, footer, contact card, lightbox
     ======================================================================= */
  const header = $('.site-header');
  const menuBtn = $('[data-menu-open]');
  const menu = $('#site-menu');
  const main = $('#main');
  const footer = $('#site-footer');
  const announcer = $('#route-announcer');

  /* ----- site-wide search: one index for the whole website, the same from every page -----
     Built once from the registry, the visible records and the full text of every page
     (rendered into an inert <template>, so nothing loads or runs). */
  let pageTextCache = null;
  function pageTexts() {
    if (pageTextCache) return pageTextCache;
    const paths = Object.keys(STATIC).filter((p) => p !== '/sitemap') // the sitemap lists everything; indexing it would match every query
      .concat(Q.companies().flatMap((c) => COMPANY_PAGES.map((p) => companyPath(c, p.key))))
      .concat(Q.projects().map((p) => '/sectors-projects/projects/' + p.slug))
      .concat(SECTOR_PATHS())
      .concat(DISTRICT_PATHS())
      .concat(Q.news().map((n) => (n.kind === 'release' ? '/news-media/releases/' : '/news-media/news/') + n.slug));
    const tpl = document.createElement('template');
    const plain = document.createElement('template');
    pageTextCache = {};
    paths.forEach((p) => {
      try {
        tpl.innerHTML = '<div>' + resolve(p).html + '</div>';
        const root = tpl.content.firstChild;
        $$('.crumbs, form, .prototype-note, .error-summary, .form-done, .index-mark, .sr-only, svg', root).forEach((n) => n.remove());
        // every tag becomes a space so words from neighbouring elements never run together; entities are then decoded
        plain.innerHTML = root.innerHTML.replace(/<[^>]*>/g, ' ');
        pageTextCache[p] = plain.content.textContent.replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
      } catch (e) { /* a page that fails to render is simply not indexed */ }
    });
    return pageTextCache;
  }
  function snippet(body, terms) {
    const low = body.toLowerCase();
    const at = terms.map((t) => low.indexOf(t)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
    if (at == null) return '';
    const start = Math.max(0, at - 50);
    const end = Math.min(body.length, at + 90);
    return (start > 0 ? '…' : '') + body.slice(start, end).replace(/^\S*\s/, start > 0 ? '' : '$&') + (end < body.length ? '…' : '');
  }

  function searchIndex() {
    const idx = baseIndex();
    const texts = pageTexts();
    const covered = new Set(idx.map((i) => i.path));
    idx.forEach((i) => { if (texts[i.path] && (i.type === 'Pages' || i.type === 'Companies' || (i.type === 'Sectors' && i.path !== '/sectors-projects/sectors')) && !i.faq) i.body = texts[i.path]; });
    // any page not otherwise listed (e.g. project or article details) is still searchable by its content
    Object.keys(texts).forEach((p) => { if (!covered.has(p)) idx.push({ type: 'Pages', title: (resolve(p).title || p), path: p, text: '', body: texts[p] }); });
    return idx;
  }

  function baseIndex() {
    const idx = [{ type: 'Pages', title: 'Home', path: '/', text: D.org.statement }];
    navTree().forEach((c) => {
      idx.push({ type: 'Pages', title: c.label, path: c.path, text: c.summary });
      c.children.forEach((k) => {
        if (k.company) {
          idx.push({ type: 'Companies', title: k.label, path: k.path, text: k.summary, keywords: k.company.sectorSlugs.join(' ') + ' company subsidiary' });
          k.children.filter((x) => x.path !== k.path).forEach((x) => idx.push({ type: 'Pages', title: x.label + ' — ' + k.company.shortName, path: x.path, text: k.label }));
        } else if (k.path !== c.path) idx.push({ type: 'Pages', title: k.label, path: k.path, text: k.summary || c.label, keywords: c.label });
      });
    });
    UTILITY.forEach((u) => idx.push({ type: 'Pages', title: u.label, path: u.path, text: 'Website information', keywords: 'legal policy' }));
    Q.sectors().forEach((s) => idx.push({ type: 'Sectors', title: s.title, path: sectorPath(s), text: s.summary, keywords: s.stage + ' sector' }));
    D.province.districtPages.forEach((d) => idx.push({ type: 'Pages', title: d.name + ' District', path: districtPath(d), text: d.summary, keywords: 'district Simbu Chimbu province invest' }));
    Q.projects().forEach((p) => idx.push({ type: 'Projects', title: p.title, path: '/sectors-projects/projects/' + p.slug, text: p.summary }));
    Q.news().forEach((n) => idx.push({ type: 'News', title: n.title, path: (n.kind === 'release' ? '/news-media/releases/' : '/news-media/news/') + n.slug, text: n.summary }));
    Q.resources().forEach((r) => idx.push({ type: 'Resources', title: r.title, path: '/resources/' + r.category, text: r.summary }));
    D.faq.forEach((f) => idx.push({ type: 'Pages', title: f.q, path: '/invest-partner/faq', text: f.a, faq: true }));
    return idx;
  }
  const SUGGEST = [{ label: 'Who We Are', path: '/about/who-we-are' }, { label: 'Group Overview', path: '/companies' }, { label: 'Sectors of Focus', path: '/sectors-projects/sectors' }, { label: 'Contact Us', path: '/contact' }, { label: 'Sitemap', path: '/sitemap' }];

  function mountSearch(root, opts) {
    const input = $('input[type="search"]', root);
    const chips = $('.search-chips', root);
    const status = $('.search-status', root);
    const results = $('.search-results', root);
    let filter = 'All';
    const types = ['All', 'Pages', 'Companies', 'Sectors', 'Projects', 'News', 'Resources'];
    const run = () => {
      const q = input.value.trim().toLowerCase();
      const idx = searchIndex();
      const present = types.filter((t) => t === 'All' || idx.some((i) => i.type === t));
      if (!present.includes(filter)) filter = 'All';
      chips.innerHTML = q.length >= 2 ? present.map((t) => '<button type="button" class="chip" aria-pressed="' + (t === filter) + '" data-type="' + t + '">' + t + '</button>').join('') : '';
      results.innerHTML = '';
      if (opts && opts.onActive) opts.onActive(q.length >= 2);
      if (q.length < 2) { status.textContent = q.length ? 'Keep typing…' : ''; return; }
      const terms = q.split(/\s+/);
      const seen = new Set();
      // rank: whole query in title, then every term in title/summary, then page content only
      const score = (i) => {
        const t = i.title.toLowerCase();
        if (t.includes(q)) return 3;
        if (terms.every((x) => (t + ' ' + i.text).toLowerCase().includes(x))) return 2;
        return 1;
      };
      const hits = idx.filter((i) => {
        const hay = (i.title + ' ' + i.text + ' ' + (i.keywords || '') + ' ' + (i.body || '')).toLowerCase();
        return terms.every((t) => hay.includes(t)) && (filter === 'All' || i.type === filter);
      }).map((i) => Object.assign({}, i, { score: score(i) })).sort((a, b) => b.score - a.score)
        // one result per page; FAQ answers and sectors share a page, so they stay separate by title
        .filter((i) => { const k = i.path + '|' + (i.faq || i.type === 'Sectors' ? i.title : ''); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 10);
      if (!hits.length) {
        status.textContent = 'No results for “' + input.value.trim() + '”.';
        results.innerHTML = '<li class="search-suggest"><p>Try one of these pages:</p><ul>' + SUGGEST.map((s) => '<li><a href="' + href(s.path) + '">' + esc(s.label) + '</a></li>').join('') + '</ul></li>';
        return;
      }
      status.textContent = hits.length + (hits.length === 1 ? ' result' : ' results') + ' across the whole website';
      const mark = (t) => { let out = esc(t); terms.forEach((term) => { if (term.length > 1) out = out.replace(new RegExp('(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); }); return out; };
      const blurb = (h) => {
        // show where the words were found: the summary if it matches, otherwise an excerpt of the page
        const inSummary = terms.some((t) => h.text.toLowerCase().includes(t));
        const s = (inSummary || !h.body) ? (h.text.length > 120 ? h.text.slice(0, 120) + '…' : h.text) : snippet(h.body, terms);
        return mark(s);
      };
      results.innerHTML = hits.map((h) => '<li><a href="' + href(h.path) + '"><span class="search-type">' + esc(h.type) + '</span><strong>' + mark(h.title) + '</strong><span>' + blurb(h) + '</span></a></li>').join('');
    };
    input.addEventListener('input', run);
    chips.addEventListener('click', (e) => { const b = e.target.closest('[data-type]'); if (!b) return; filter = b.dataset.type; run(); const again = $('[data-type="' + filter + '"]', chips); if (again) again.focus(); });
    root.addEventListener('submit', (e) => { e.preventDefault(); const first = $('.search-results a', root); if (first) first.click(); });
    return { run, clear: () => { input.value = ''; filter = 'All'; run(); }, input };
  }

  function searchMarkup(id, placeholder) {
    return '<form class="search" role="search" data-search><label class="sr-only" for="' + id + '">Search the SSDC website</label>' +
      '<input id="' + id + '" type="search" placeholder="' + esc(placeholder) + '" autocomplete="off" spellcheck="false" aria-describedby="' + id + '-status">' +
      '<div class="search-drop"><div class="search-chips" role="group" aria-label="Filter results by type"></div>' +
      '<p class="search-status" id="' + id + '-status" role="status" aria-live="polite"></p><ul class="search-results" aria-label="Search results"></ul></div></form>';
  }

  /* The header search line has no backing, so its ink follows whatever is behind it:
     white over photographs and dark sections, dark over light sections. */
  function searchTone() {
    if (searchPanel.hidden) return;
    const r = headerSearch.input.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.bottom - 2;
    const under = document.elementsFromPoint(x, y).find((el) => !el.closest('#header-search, .site-header, .ribbon'));
    let light = false;
    for (let el = under; el && el !== document.documentElement; el = el.parentElement) {
      if (el.tagName === 'IMG' || el.tagName === 'VIDEO') break;
      const cs = getComputedStyle(el);
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) break;
      const m = cs.backgroundColor.match(/[\d.]+/g);
      if (m && (m[3] === undefined || +m[3] > .5)) {
        const [R, G, B] = m.slice(0, 3).map((v) => { v = v / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
        light = .2126 * R + .7152 * G + .0722 * B > .35;
        break;
      }
      if (el === document.body) { light = true; break; }
    }
    searchPanel.classList.toggle('on-light', light);
  }

  /* ----- header search panel ----- */
  const searchToggle = $('[data-search-toggle]');
  const searchPanel = $('#header-search');
  searchPanel.innerHTML = searchMarkup('header-search-input', 'Search…');
  const headerSearch = mountSearch(searchPanel, { onActive: (on) => searchPanel.classList.toggle('has-results', on) });
  function openSearch() {
    header.classList.add('search-open');
    document.documentElement.classList.add('search-open');
    searchPanel.hidden = false;
    searchToggle.setAttribute('aria-expanded', 'true');
    searchToggle.setAttribute('aria-label', 'Close search');
    headerSearch.input.focus();
    searchTone();
  }
  window.addEventListener('scroll', searchTone, { passive: true });
  window.addEventListener('resize', searchTone);
  function closeSearch(returnFocus) {
    if (searchPanel.hidden) return;
    header.classList.remove('search-open');
    document.documentElement.classList.remove('search-open');
    searchPanel.hidden = true;
    searchToggle.setAttribute('aria-expanded', 'false');
    searchToggle.setAttribute('aria-label', 'Open search');
    headerSearch.clear();
    if (returnFocus) searchToggle.focus();
  }
  searchToggle.addEventListener('click', () => (searchPanel.hidden ? openSearch() : closeSearch(true)));
  searchPanel.addEventListener('click', (e) => { if (e.target.closest('a[href^="#/"]')) closeSearch(false); });
  document.addEventListener('click', (e) => {
    // ignore clicks on nodes the search itself just re-rendered (e.g. filter chips)
    if (!searchPanel.hidden && e.target.isConnected && !e.target.closest('#header-search, [data-search-toggle]')) closeSearch(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !searchPanel.hidden && !menu.open) { closeSearch(true); } });

  /* ----- full-screen menu ----- */
  let menuSearch = null;
  function renderMenu(path) {
    const tree = navTree();
    const cat = findCategory(path || '/');
    const sub = (items, depth) => '<ul class="menu-sub' + (depth ? ' menu-sub-deep' : '') + '">' + items.map((k) =>
      '<li><a href="' + href(k.path) + '"' + (k.path === path ? ' aria-current="page"' : '') + '>' + esc(k.label) + '</a>' +
      // the company name itself is the link to its overview, so the deep list carries the other destinations only (no duplicate link)
      (k.children ? sub(k.children.filter((x) => x.path !== k.path), 1) : '') + '</li>').join('') + '</ul>';
    $('.menu-cats', menu).innerHTML = tree.map((c) => {
      // every section starts closed, the current one included; it is only marked as current
      const open = false;
      const id = 'menu-sub-' + c.id;
      return '<li class="menu-cat' + (cat && cat.id === c.id ? ' is-current' : '') + '"><div class="menu-cat-row">' +
        '<a class="menu-cat-link" href="' + href(c.path) + '"' + (path === c.path ? ' aria-current="page"' : '') + '>' + esc(c.label) + '</a>' +
        '<button class="menu-toggle" type="button" aria-expanded="' + open + '" aria-controls="' + id + '"><span class="pm" aria-hidden="true"></span><span class="sr-only">' + esc(c.label) + ' pages</span></button></div>' +
        '<div class="menu-sub-wrap" id="' + id + '"' + (open ? '' : ' hidden') + '>' + sub(c.children, 0) + '</div></li>';
    }).join('');
    $('.menu-companies', menu).innerHTML = Q.companies().map((c) => '<li><a href="' + href(companyPath(c)) + '"><strong>' + esc(c.displayName) + '</strong><span>' + esc(c.sectorSlugs.map((s) => (Q.sector(s) || {}).title).join(', ')) + '</span></a></li>').join('');
  }
  $('.menu-search-slot', menu).innerHTML = searchMarkup('menu-search-input', 'Search…');
  menuSearch = mountSearch($('.menu-search-slot', menu), { onActive: (on) => menu.classList.toggle('is-searching', on) });
  menu.addEventListener('click', (e) => {
    const t = e.target.closest('.menu-toggle');
    if (t) {
      const open = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', String(open));
      document.getElementById(t.getAttribute('aria-controls')).hidden = !open;
      t.closest('.menu-cat').classList.toggle('is-open', open);
      return;
    }
    if (e.target.closest('a[href^="#/"]')) closeMenu(false);
  });
  let menuReturn = null;
  function openMenu() {
    if (menu.open) return;
    closeSearch(false);
    menuReturn = document.activeElement;
    renderMenu(currentPath);
    menu.classList.remove('is-closing');
    menu.showModal();
    menuCleaned = false;
    menu.scrollTop = 0;
    document.documentElement.classList.add('menu-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    $('.menu-close', menu).focus();
  }
  function closeMenu(instant) {
    if (!menu.open) return;
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { menu.close(); menuClosed(); return; }
    menu.classList.add('is-closing');
    setTimeout(() => { if (menu.open) { menu.close(); menuClosed(); } }, 180);
  }
  /* Runs straight after close() and again on the native close event (Escape); safe to repeat. */
  let menuCleaned = true;
  function menuClosed() {
    if (menuCleaned) return;
    menuCleaned = true;
    menu.classList.remove('is-closing', 'is-searching');
    document.documentElement.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuSearch.clear();
    // back to the initial state: every section closed, scrolled to the top
    renderMenu(currentPath);
    menu.scrollTop = 0;
    $$('.menu-panel, .menu-main, .menu-aside', menu).forEach((el) => { el.scrollTop = 0; });
    if (menuReturn && document.contains(menuReturn) && !navigatedSinceMenu) menuReturn.focus();
    navigatedSinceMenu = false;
  }
  menu.addEventListener('close', menuClosed);
  menuBtn.addEventListener('click', openMenu);
  $('.menu-close', menu).addEventListener('click', () => closeMenu(false));
  let navigatedSinceMenu = false;

  /* ----- social (unverified: shown as unavailable, never linked) ----- */
  const SOCIAL_ICONS = {
    facebook: '<path d="M13.6 21v-7.6h2.5l.4-3h-2.9V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8.1v3h2.5V21z"/>',
    linkedin: '<path d="M3.8 9.5h2.8V20H3.8zM5.2 4.2a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zM9.8 9.5h2.7v1.4c.5-.9 1.6-1.7 3.2-1.7 2.7 0 4.5 1.7 4.5 5V20h-2.8v-5.4c0-1.7-.7-2.7-2.2-2.7s-2.6 1.1-2.6 2.7V20H9.8z"/>',
    x: '<path d="M17.7 4h2.9l-6.3 7.2L21.7 20h-5.8l-4.5-5.3L6.2 20H3.3l6.7-7.7L2.9 4h5.9l4.1 4.9zm-1 14.3h1.6L7.9 5.6H6.2z"/>',
    youtube: '<path fill-rule="evenodd" d="M21.6 7.3a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.5a2.5 2.5 0 0 0-1.8 1.8C2 8.9 2 12 2 12s0 3.1.4 4.7a2.5 2.5 0 0 0 1.8 1.8c1.6.5 7.8.5 7.8.5s6.2 0 7.8-.5a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.7.4-4.7s0-3.1-.4-4.7zM10 15V9l5.2 3z"/>'
  };
  const socialHTML = () => '<ul class="social" aria-label="Social media (links pending verification)">' + D.org.social.map((s) => '<li><span class="social-icon" role="img" aria-label="' + esc(s.label) + ': link not yet verified" title="' + esc(s.label) + ': link not yet verified"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + SOCIAL_ICONS[s.id] + '</svg></span></li>').join('') + '</ul>';

  /* ----- footer ----- */
  function renderFooter() {
    const tree = navTree();
    footer.innerHTML = '<div class="container">' +
      '<div class="footer-top"><div class="footer-brand"><a class="brand brand-footer" href="' + href('/') + '" aria-label="SSDC home"><img class="brand-mark" src="assets/ssdc-logo.png" alt="" width="240" height="264" decoding="async"></a><p>' + esc(D.org.displayName) + '. ' + esc(D.org.statement) + '</p></div>' +
      '</div>' +
      // On phones each group collapses behind its own toggle (the toggle is display:none from 768px, where every list shows);
      // the category name stays a link to its overview page, separate from the toggle.
      '<nav class="footer-groups" aria-label="Footer">' + tree.map((c) => {
        const items = c.children.filter((k) => k.path !== c.path && !k.company).map((k) => '<li><a href="' + href(k.path) + '">' + esc(k.label) + '</a></li>').join('') +
          (c.id === 'companies' ? Q.companies().map((co) => '<li><a href="' + href(companyPath(co)) + '" data-footer-company>' + esc(co.displayName) + '</a></li>').join('') : '');
        return '<div class="footer-group"><h2><a href="' + href(c.path) + '">' + esc(c.label) + '</a>' +
          (items ? '<button class="footer-toggle" type="button" aria-expanded="false" aria-controls="footer-list-' + c.id + '"><span class="pm" aria-hidden="true"></span><span class="sr-only">' + esc(c.label) + ' links</span></button>' : '') +
          '</h2><ul id="footer-list-' + c.id + '">' + items + '</ul></div>';
      }).join('') + '</nav>' +
      '<div class="footer-legal"><ul>' + UTILITY.map((u) => '<li><a href="' + href(u.path) + '">' + esc(u.label) + '</a></li>').join('') + '</ul>' +
      '<p>© ' + new Date().getFullYear() + ' SSDC. Frontend review prototype — content, names and branding require owner approval. Social links are not yet verified.</p></div></div>';
  }
  footer.addEventListener('click', (e) => {
    const t = e.target.closest('.footer-toggle');
    if (!t) return;
    const open = t.getAttribute('aria-expanded') !== 'true';
    t.setAttribute('aria-expanded', String(open));
    t.closest('.footer-group').classList.toggle('is-open', open);
  });

  /* Red "Connect" card above the footer, on every page (contact pages included). The contact page itself is reached
     from the header's Contact button, so the card carries Email updates and the social placeholders instead. */
  function contactCard() {
    return '<section class="contact-band" aria-labelledby="contact-band-title"><div class="contact-card"><div><p class="eyebrow">Connect</p><h2 id="contact-band-title">Let’s make the next step clear.</h2></div>' +
      '<div><p>Follow SSDC’s progress and sign up for email updates. Social channels will be linked once they are verified.</p>' +
      '<div class="contact-actions"><button class="btn btn-yellow" type="button" data-subscribe>Email updates</button>' + socialHTML() + '</div></div></div></section>';
  }

  /* ----- dialogs: subscribe and lightbox ----- */
  const subscribe = $('#subscribe-dialog');
  function openSubscribe() {
    $('.dialog-body', subscribe).innerHTML = '<p class="eyebrow">Email updates</p><h2 id="subscribe-title">Get SSDC updates</h2><p>Email updates are planned but not yet available. You can try the sign-up form below; in this preview it checks your entry and sends nothing.</p>' + formHTML('subscribe');
    bindForms(subscribe);
    subscribe.showModal();
    $('input', subscribe).focus();
  }
  $('.dialog-close', subscribe).addEventListener('click', () => subscribe.close());
  // "Email updates" in the Connect card is re-rendered with every page, so one delegated listener serves it
  document.addEventListener('click', (e) => { if (e.target.closest('[data-subscribe]')) openSubscribe(); });
  /* Menu "Stay connected": same social placeholders as the Connect card; the email dialog opens over the menu
     and focus returns to the menu button when it closes. */
  $('.menu-social', menu).innerHTML = socialHTML();
  $('[data-menu-subscribe]', menu).addEventListener('click', openSubscribe);
  subscribe.addEventListener('click', (e) => { if (e.target === subscribe) subscribe.close(); });

  const lightbox = $('#lightbox');
  let lbItems = [], lbIndex = 0, lbReturn = null;
  function drawLightbox() {
    const g = lbItems[lbIndex];
    $('.lightbox-media', lightbox).innerHTML = g.src ? '<img src="' + esc(g.src) + '" alt="' + esc(g.alt) + '">' : '<div class="lightbox-art">' + art(g.art, g.alt) + '</div>';
    $('.lightbox-caption', lightbox).textContent = g.caption;
    $('.lightbox-count', lightbox).textContent = (lbIndex + 1) + ' of ' + lbItems.length;
    $('[data-lb="prev"]', lightbox).disabled = lbItems.length < 2;
    $('[data-lb="next"]', lightbox).disabled = lbItems.length < 2;
  }
  function openLightbox(items, i, from) {
    lbItems = items; lbIndex = i; lbReturn = from;
    drawLightbox();
    lightbox.showModal();
    $('.dialog-close', lightbox).focus();
  }
  lightbox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lb]');
    if (b) { lbIndex = (lbIndex + (b.dataset.lb === 'next' ? 1 : -1) + lbItems.length) % lbItems.length; drawLightbox(); }
    if (e.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener('keydown', (e) => {
    if (lbItems.length < 2) return;
    if (e.key === 'ArrowRight') { lbIndex = (lbIndex + 1) % lbItems.length; drawLightbox(); }
    if (e.key === 'ArrowLeft') { lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length; drawLightbox(); }
  });
  $('.dialog-close', lightbox).addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('close', () => { if (lbReturn && document.contains(lbReturn)) lbReturn.focus(); });

  /* ----- header state over heroes ----- */
  /* Transparent while the header sits over the hero/masthead; blurred overlay once the hero is behind it. */
  let heroEl = null;
  function updateHeader() {
    const solid = !heroEl || heroEl.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom;
    header.classList.toggle('is-solid', solid);
    // still over the hero but scrolled: a soft tint keeps the logo and controls legible over passing text
    header.classList.toggle('is-scrolled', !solid && window.scrollY > 16);
  }
  function observeHero() {
    heroEl = $('[data-hero]', main);
    updateHeader();
  }
  // scroll events already fire at most once per frame; the check is one layout read
  window.addEventListener('scroll', updateHeader, { passive: true });
  /* The logo is not pinned: it travels up with the page as it scrolls, while the controls stay in place. */
  const brandEl = $('.brand', header);
  function updateBrand() {
    const y = Math.max(0, window.scrollY);
    const gone = y > 200;   // fully off screen: stop moving it, take it out of the tab order
    brandEl.style.transform = 'translateY(' + (-Math.min(y, 200)) + 'px)';
    brandEl.style.visibility = gone ? 'hidden' : '';
    header.classList.toggle('is-logo-away', gone);
  }
  window.addEventListener('scroll', updateBrand, { passive: true });

  /* ----- district carousels (phones): the row loops, so swiping past the last card arrives at the first -----
     A copy of the set sits before and after the real cards. When the row is scrolled into a copy it is moved back by
     exactly one set width, which lands on the identical card, so the jump is not seen. The copies are hidden from
     assistive technology and from the keyboard; on wider screens they are removed. */
  const loopQuery = window.matchMedia('(max-width: 767px)');
  function loopSetWidth(ul) { const real = $$(':scope > li:not(.is-clone)', ul); const after = $(':scope > li.is-clone.is-after', ul); return real.length && after ? after.offsetLeft - real[0].offsetLeft : 0; }
  function loopOn(ul) {
    if (ul.dataset.loop) return;
    const real = Array.from(ul.children);
    if (real.length < 2) return;
    const copy = (cls) => real.map((li) => { const c = li.cloneNode(true); c.classList.add('is-clone', cls); c.setAttribute('aria-hidden', 'true'); c.inert = true; [c].concat($$('[tabindex]', c)).forEach((n) => n.removeAttribute('tabindex')); return c; });
    ul.prepend.apply(ul, copy('is-before'));
    ul.append.apply(ul, copy('is-after'));
    ul.dataset.loop = '1';
    const snap = ul.style.scrollSnapType;
    ul.style.scrollSnapType = 'none';            // place the row on the real set without a visible slide
    ul.scrollLeft = loopSetWidth(ul);
    ul.style.scrollSnapType = snap;
    let ticking = false;
    ul._loopScroll = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { ticking = false; const w = loopSetWidth(ul); if (!w) return;
        if (ul.scrollLeft < w * .5) ul.scrollLeft += w; else if (ul.scrollLeft >= w * 1.5) ul.scrollLeft -= w; });
    };
    ul.addEventListener('scroll', ul._loopScroll, { passive: true });
  }
  function loopOff(ul) {
    if (!ul.dataset.loop) return;
    $$(':scope > li.is-clone', ul).forEach((n) => n.remove());
    ul.removeEventListener('scroll', ul._loopScroll);
    delete ul.dataset.loop; ul.scrollLeft = 0;
  }
  function syncLoops() { $$('.district-cards, .district-pictures', main).forEach((ul) => (loopQuery.matches ? loopOn(ul) : loopOff(ul))); }
  window.addEventListener('ssdc:rendered', syncLoops);
  loopQuery.addEventListener('change', syncLoops);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-jump]');
    const t = b && document.getElementById(b.dataset.jump);
    if (!t) return;
    t.setAttribute('tabindex', '-1');
    t.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    t.focus({ preventScroll: true });
  });
  updateBrand();
  // the header slides when the ribbon hides or returns: re-check the hero edge once it settles
  header.addEventListener('transitionend', (e) => { if (e.target === header && e.propertyName === 'top') updateHeader(); });

  /* ----- ribbon: hidden while scrolling down, shown again on any scroll up and at the top ----- */
  let ribbonY = Math.max(0, window.scrollY);
  function updateRibbon() {
    const y = Math.max(0, window.scrollY);   // ignore iOS overscroll bounce
    const d = y - ribbonY;
    if (y <= 8) document.documentElement.classList.remove('ribbon-hidden');
    else if (d > 6) document.documentElement.classList.add('ribbon-hidden');
    else if (d < -6) document.documentElement.classList.remove('ribbon-hidden');
    else return;   // small movements accumulate until they show a clear direction
    ribbonY = y;
  }
  window.addEventListener('scroll', updateRibbon, { passive: true });

  /* ----- review-mode banner ----- */
  if (MODE.test || MODE.demo) {
    const b = document.createElement('p');
    b.className = 'review-banner';
    b.setAttribute('role', 'note');
    b.innerHTML = '<span>Review mode</span>' + (MODE.test ? 'Fictional test subsidiary enabled. ' : '') + (MODE.demo ? 'Fictional demonstration fixtures enabled. ' : '') + '<a href="' + location.pathname + '#/' + '">Return to normal preview</a>';
    document.body.append(b);
    // reserve room at the end of the page so the fixed note never covers the footer's last lines
    const reserve = () => { document.body.style.paddingBottom = (b.offsetHeight + 24) + 'px'; };
    reserve();
    window.addEventListener('resize', reserve);
  }

  /* =======================================================================
     ROUTER
     ======================================================================= */
  let currentPath = null;
  let firstRender = true;

  function parse() {
    const h = location.hash;
    if (!h || h === '#' || h === '#/') return '/';
    if (!h.startsWith('#/')) return null;
    let p = h.slice(1).split('?')[0];
    try { p = decodeURIComponent(p); } catch (e) { /* keep raw */ }
    p = p.toLowerCase().replace(/\/+$/, '');
    return p || '/';
  }

  function render() {
    const raw = location.hash.slice(1);
    if (raw && !raw.startsWith('/') && ALIASES[raw]) { location.replace('#' + ALIASES[raw]); return; }
    const path = parse();
    if (path === null) return; // an in-page anchor such as the skip link
    const page = resolve(path);
    currentPath = path;
    if (menu.open) { navigatedSinceMenu = true; closeMenu(true); }
    closeSearch(false);
    main.innerHTML = page.html + contactCard();
    document.title = page.title ? page.title + ' — SSDC' : 'SSDC — Simbu Sustainable Development Corporation';
    document.body.dataset.route = path;
    document.body.classList.toggle('is-home', path === '/');
    header.classList.toggle('on-photo', !!(page.hero || $('.masthead.is-photo', main)));
    window.scrollTo(0, 0);
    if (page.after) page.after(main);
    observeHero();
    if (!firstRender) {
      const h1 = $('h1', main);
      if (h1) h1.focus({ preventScroll: true });
      announcer.textContent = (page.title || 'Home') + ' page loaded';
    }
    firstRender = false;
    window.dispatchEvent(new CustomEvent('ssdc:rendered', { detail: { path: path, notFound: !!page.notFound } }));
  }

  $('.skip-link').addEventListener('click', (e) => { e.preventDefault(); const h1 = $('h1', main); (h1 || main).focus(); });
  window.addEventListener('hashchange', render);
  window.addEventListener('resize', () => observeHero());
  renderFooter();
  render();

  /* Expose read-only helpers for the review self-test. */
  window.SSDC_APP = { MODE, Q, navTree, UTILITY, resolve: (p) => resolve(p), searchIndex, STATIC_PATHS: Object.keys(STATIC), COMPANY_PAGES, companyPath, sectorPath, SECTOR_PATHS, districtPath, DISTRICT_PATHS, openMenu, closeMenu };
})();
