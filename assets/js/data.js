/* =========================================================================
   SSDC frontend content fixtures — the single local source of truth.
   No database, CMS or API. Every view (menu, homepage, group overview,
   footer, search, sitemap, company pages) reads from these records.

   visibility: 'public' = normal preview
               'test'   = only with ?fixtures=test-subsidiary (dynamic-group proof)
               'demo'   = only with ?preview=demo (fictional UI demonstration fixtures)
   status:     'verified' (evidence supplied) | 'draft' | 'missing' | 'demonstration'
   source:     provenance note for the content inventory.
   ========================================================================= */
window.SSDC_DATA = {
  org: {
    shortName: 'SSDC',
    displayName: 'Simbu Sustainable Development Corporation',
    // Earlier prototype copy read "SIMBU Sustainable Development Cooperation Limited".
    // The owner brief (21 Dec 2026) uses "Corporation"; the registered legal name is unconfirmed.
    legalNameStatus: 'pending',
    statement: 'A corporate group for Simbu Province, building enterprises that support economic growth, sound management and sustainable development.',
    objectives: [
      { title: 'Economic growth', text: 'Create commercial activity and value that can be retained in Simbu Province.' },
      { title: 'Effective management', text: 'Run provincial business interests with clear accountability and commercial discipline.' },
      { title: 'Sustainable development', text: 'Pursue opportunities that respect the land, its people and long-term prosperity.' },
      { title: 'Service delivery', text: 'Support the services and infrastructure that communities depend on.' }
    ],
    objectivesSource: 'Owner execution brief §7.1, summarising the business plan. Wording paraphrased for review; verify against the business plan.',
    social: [
      { id: 'facebook', label: 'Facebook' },
      { id: 'linkedin', label: 'LinkedIn' },
      { id: 'x', label: 'X' },
      { id: 'youtube', label: 'YouTube' }
    ] // No verified URLs supplied: rendered as unavailable, never as links.
  },

  companies: [
    {
      id: 'sirox-energy',
      slug: 'sirox-energy',
      displayName: 'Sirox Energy Limited',
      shortName: 'Sirox Energy',
      sectorSlugs: ['energy'],
      shortSummary: 'The first subsidiary in the SSDC group, focused on the energy sector.',
      overview: [
        'Sirox Energy Limited is the first company presented in the SSDC group structure. Its focus is the energy sector.',
        'Approved company information — purpose statement, services, leadership and contacts — has not yet been supplied. This page shows how that information will be presented once confirmed.'
      ],
      approvedLogo: null,
      services: [],
      team: [],
      contact: null,
      sortOrder: 1,
      visibility: 'public',
      status: 'draft',
      source: 'Owner sitemap, 21 Dec 2026 (name and energy focus only).'
    },
    {
      id: 'fixture-test-subsidiary',
      slug: 'fixture-test-subsidiary',
      displayName: 'Fixture Test Subsidiary (Fictional)',
      shortName: 'Fixture Test',
      sectorSlugs: ['agribusiness'],
      shortSummary: 'A fictional, local-only record used to prove that a second company appears everywhere automatically. Not a real company.',
      overview: [
        'FICTIONAL TEST FIXTURE. This record exists only to demonstrate that the frontend group pattern scales to more than one subsidiary.',
        'It is excluded from the normal preview and must never be published.'
      ],
      approvedLogo: null,
      services: [],
      team: [],
      contact: null,
      sortOrder: 2,
      visibility: 'test',
      status: 'demonstration',
      source: 'Self-authored test fixture.'
    }
  ],

  sectors: [
    {
      id: 'energy', slug: 'energy', title: 'Energy',
      stage: 'focus',
      summary: 'The group’s first area of focus, led by Sirox Energy Limited. Includes conventional and renewable energy opportunities.',
      detail: 'Energy is the sector named in the owner sitemap alongside Sirox Energy Limited. Specific services, projects and capacity have not been confirmed.',
      visibility: 'public', status: 'draft', source: 'Owner sitemap; business plan (renewable energy) per brief §7.4.'
    },
    {
      id: 'agribusiness', slug: 'agribusiness', title: 'Agribusiness',
      stage: 'prospective',
      summary: 'Identified in the business plan as a potential area for provincial enterprise.',
      detail: 'Prospective only. No active investment or programme is implied.',
      visibility: 'public', status: 'draft', source: 'Business plan per brief §7.4; pending confirmation.'
    },
    {
      id: 'infrastructure', slug: 'infrastructure', title: 'Infrastructure',
      stage: 'prospective',
      summary: 'Identified in the business plan as a potential area, linked to connectivity and access.',
      detail: 'Prospective only. No active investment or programme is implied.',
      visibility: 'public', status: 'draft', source: 'Business plan per brief §7.4; pending confirmation.'
    },
    {
      id: 'tourism', slug: 'tourism', title: 'Tourism',
      stage: 'prospective',
      summary: 'Identified in the business plan as a potential area, drawing on Simbu’s highland landscape.',
      detail: 'Prospective only. No active investment or programme is implied.',
      visibility: 'public', status: 'draft', source: 'Business plan per brief §7.4; pending confirmation.'
    }
  ],

  projectStatuses: ['Proposed', 'Feasibility', 'Approved', 'In progress', 'Completed'],

  projects: [
    {
      id: 'ui-demonstration-project',
      slug: 'ui-demonstration-project',
      title: 'UI Demonstration Project (Fictional)',
      companyId: null,
      sectorId: 'energy',
      status: 'Feasibility',
      summary: 'A fictional record that demonstrates the project detail template. Not a real or planned project.',
      objective: 'Show how a verified project’s objective will be presented in one or two plain sentences.',
      scope: ['Scope item one, as it would appear once approved.', 'Scope item two, as it would appear once approved.'],
      progress: [
        { label: 'Demonstration step: concept recorded', done: true },
        { label: 'Demonstration step: feasibility review', done: false }
      ],
      location: null,
      visibility: 'demo',
      status_note: 'demonstration',
      source: 'Self-authored UI demonstration fixture.'
    }
  ],

  news: [
    {
      id: 'ui-demonstration-update',
      slug: 'ui-demonstration-update',
      kind: 'news',
      companyId: null,
      category: 'Corporate',
      title: 'UI demonstration article (fictional)',
      summary: 'Demonstrates the article layout, related stories and the copy-link action. Not real news.',
      body: [
        'This is fictional demonstration copy. It shows how a verified news article will be laid out: a clear headline, a short standfirst, readable body text and related stories.',
        'Dates, bylines and images appear only when they have been approved. None are shown here.'
      ],
      verifiedDate: null,
      visibility: 'demo',
      source: 'Self-authored UI demonstration fixture.'
    },
    {
      id: 'ui-demonstration-release',
      slug: 'ui-demonstration-release',
      kind: 'release',
      companyId: null,
      category: 'Media release',
      title: 'UI demonstration media release (fictional)',
      summary: 'Demonstrates the media release layout. Not a real release.',
      body: [
        'This is fictional demonstration copy for the media release template.',
        'A real release would carry an approved date, contact and boilerplate.'
      ],
      verifiedDate: null,
      visibility: 'demo',
      source: 'Self-authored UI demonstration fixture.'
    }
  ],

  gallery: [
    {
      id: 'nera-fall',
      src: 'assets/nera-fall.jpeg',
      alt: 'Aerial view of a tall waterfall running down a forested cliff face',
      caption: 'Nera Fall. Owner-supplied photograph used in this prototype; location, credit and publication rights to be confirmed.',
      kind: 'photo',
      visibility: 'public',
      source: 'Owner-supplied asset (assets/nera-fall.jpeg).'
    },
    {
      id: 'demo-ridges',
      art: 'ridges',
      alt: 'Illustration of layered highland ridges at dusk',
      caption: 'UI demonstration only: original illustration, not photography.',
      kind: 'illustration',
      visibility: 'demo',
      source: 'Self-authored illustration.'
    },
    {
      id: 'demo-lines',
      art: 'lines',
      alt: 'Illustration of flowing energy lines over a valley',
      caption: 'UI demonstration only: original illustration, not photography.',
      kind: 'illustration',
      visibility: 'demo',
      source: 'Self-authored illustration.'
    }
  ],

  resourceCategories: [
    { id: 'annual-reports', title: 'Annual Reports', path: '/resources/annual-reports', summary: 'Yearly reports on performance and governance, once approved for publication.' },
    { id: 'policies', title: 'Corporate Policies and Governance Documents', path: '/resources/policies', summary: 'Approved policies, charters and governance documents.' },
    { id: 'tenders', title: 'Tenders and Procurement Notices', path: '/resources/tenders', summary: 'Confirmed procurement notices with status and closing dates.' },
    { id: 'downloads', title: 'Downloads Library', path: '/resources/downloads', summary: 'Authorised public files in one place.' }
  ],

  resources: [
    {
      id: 'ui-demonstration-download',
      slug: 'ui-demonstration-download',
      category: 'downloads',
      title: 'UI DEMONSTRATION ONLY — sample download',
      summary: 'A harmless self-authored text file that demonstrates the download workflow.',
      format: 'TXT',
      size: 'under 1 KB',
      year: null,
      file: 'assets/demo/ui-demonstration-only.txt',
      visibility: 'demo',
      source: 'Self-authored UI demonstration file.'
    }
  ],

  tenders: [],
  careers: [],
  leadership: [],
  board: [],
  milestones: [],
  demoMilestones: [
    { when: 'Year to be confirmed', title: 'Demonstration milestone one', text: 'Fictional entry showing how an approved milestone is presented.' },
    { when: 'Year to be confirmed', title: 'Demonstration milestone two', text: 'Fictional entry showing the vertical timeline on small screens.' }
  ],

  partnership: [
    { title: 'Public–private partnership', text: 'Long-term arrangements in which a private partner shares investment, delivery and risk with the public side.' },
    { title: 'Joint venture', text: 'A jointly owned venture in which SSDC or a subsidiary and a partner share ownership and governance.' },
    { title: 'Commercial collaboration', text: 'Supply, service or offtake arrangements that do not involve shared ownership.' }
  ],
  partnershipSource: 'Approaches named in the business plan per brief §7.5. These are possible channels, not active invitations.',

  province: {
    summary: 'Simbu (also spelt Chimbu) is a highlands province of Papua New Guinea. Its capital is Kundiawa, and Mount Wilhelm, the country’s highest peak, rises on its northern boundary.',
    districts: ['Chuave', 'Gumine', 'Karimui-Nomane', 'Kerowagi', 'Kundiawa-Gembogl', 'Sinasina-Yonggomugl'],
    /* One profile page per district. Only the district's position within the province is stated, from public
       geographic reference. Economic, resource, investment, infrastructure and project content is not written here:
       it is shown on each page as awaiting approved material. */
    districtPages: [
      { slug: 'chuave', name: 'Chuave', summary: 'In the east of Simbu Province, on the boundary with Eastern Highlands Province. The Highlands Highway passes through the district.' },
      { slug: 'gumine', name: 'Gumine', summary: 'South of Kundiawa, in the central part of Simbu Province.' },
      { slug: 'karimui-nomane', name: 'Karimui-Nomane', summary: 'The southernmost district of Simbu Province and its largest by area, at lower altitude than the rest of the province, with extensive forest and limited road access.' },
      { slug: 'kerowagi', name: 'Kerowagi', summary: 'In the west of Simbu Province, on the boundary with Jiwaka Province. The Highlands Highway passes through the district.' },
      { slug: 'kundiawa-gembogl', name: 'Kundiawa-Gembogl', summary: 'Includes Kundiawa, the provincial capital, and the Gembogl area on the approach to Mount Wilhelm, the country’s highest peak.' },
      { slug: 'sinasina-yonggomugl', name: 'Sinasina-Yonggomugl', summary: 'In the centre of Simbu Province, between Kundiawa and Chuave. The Highlands Highway passes through the district.' }
    ],
    /* Each section carries placeholder cards: a title that names a sub-topic and a description of what the card will
       hold. They state no facts about any district. */
    districtTopics: [
      { id: 'geography', title: 'Geographical features', text: 'Terrain, altitude, rivers and landmarks of the district.', cards: [
        ['Terrain and altitude', 'Will describe the lie of the land and the range of altitude across the district.', 'assets/sitemap-hero.jpg'],
        ['Rivers and catchments', 'Will name the main rivers and the areas they drain.', 'assets/nera-fall.jpeg'],
        ['Landmarks', 'Will present the peaks, valleys and other features the district is known for.', 'assets/tourism-hero.jpg']
      ] },
      { id: 'economy', title: 'Economic potential', text: 'The district’s main economic activities and where growth could come from.', cards: [
        ['Agriculture', 'Will cover the crops and livestock the district produces and their scope to grow.', 'assets/agribusiness-hero.jpg'],
        ['Trade and markets', 'Will describe local markets and how goods reach buyers.', 'assets/companies-hero-2.jpg'],
        ['Enterprise and jobs', 'Will set out business activity and the employment it could support.', 'assets/projects-hero.jpg']
      ] },
      { id: 'resources', title: 'Natural resources', text: 'Land, water, forest and mineral resources, as recorded in approved sources.', cards: [
        ['Land', 'Will describe how land is used and what it is suited to.', 'assets/agribusiness-hero.jpg'],
        ['Water', 'Will cover rivers, springs and their potential uses.', 'assets/nera-fall.jpeg'],
        ['Forest and minerals', 'Will list forest and mineral resources recorded in approved sources.', 'assets/sitemap-hero.jpg']
      ] },
      { id: 'investment', title: 'Investment opportunities', text: 'Opportunities open to investors and development partners, and the partnership routes available.', cards: [
        ['Priority opportunities', 'Will present the opportunities approved for promotion in the district.', 'assets/investor-hero.jpg'],
        ['Partnership routes', 'Will explain how a partner can take part alongside SSDC.', 'assets/companies-hero-2.jpg'],
        ['Support for investors', 'Will describe the help available to investors and who to contact.', 'assets/contact-hero.jpg']
      ] },
      { id: 'infrastructure', title: 'Existing infrastructure', text: 'Roads, airstrips, power, water, communications and public facilities.', cards: [
        ['Roads and transport', 'Will describe road access, airstrips and transport links.', 'assets/infrastructure-hero.jpg'],
        ['Power and water', 'Will cover electricity and water supply in the district.', 'assets/sirox-hero.jpg'],
        ['Communications and public facilities', 'Will cover mobile and internet coverage, health facilities and schools.', 'assets/contact-hero.jpg']
      ] },
      { id: 'projects', title: 'Prospective development projects', text: 'Approved projects planned for the district, linked to the project pipeline.', cards: [
        ['Near-term projects', 'Will list projects approved to start first.', 'assets/projects-hero.jpg'],
        ['Projects in feasibility', 'Will list projects being studied before a decision.', 'assets/resources-hero.jpg'],
        ['Longer-term proposals', 'Will list ideas put forward for later consideration.', 'assets/sitemap-hero.jpg']
      ] }
    ],
    /* Stand-in photographs reused from other pages until district photographs are supplied. They do not show the district. */
    districtPictures: [
      ['Landscape', 'assets/nera-fall.jpeg', 'Nera Fall waterfall. Stand-in image, not of this district.', 'Photograph: owner-supplied. Credit to be confirmed.'],
      ['People and communities', 'assets/tourism-hero.jpg', 'Traditional dress. Stand-in image, not of this district.', 'Photograph: © Nondiyei Photography. Permission to be confirmed.'],
      ['Infrastructure and enterprise', 'assets/infrastructure-hero.jpg', 'Construction work. Stand-in image, not of this district.', 'Photograph: credit to be confirmed.']
    ],
    districtSource: 'Location summary from public geographic reference. Verify against the business plan and provincial sources before publication.',
    source: 'Public geographic reference. Verify against the business plan and provincial sources before publication.'
  },

  faq: [
    { q: 'What is SSDC?', a: 'Simbu Sustainable Development Corporation (SSDC) is a corporate group for Simbu Province. It is being established to manage provincial business interests with commercial discipline, supporting economic growth, effective management, sustainable development and service delivery.' },
    { q: 'Which companies are part of the group?', a: 'Sirox Energy Limited is the first subsidiary presented on this website. Further companies will be added only once they are approved.' },
    { q: 'Is SSDC currently inviting investment proposals?', a: 'No formal invitation has been published. The partnership approaches on this website describe possible channels only. Use the enquiry page to register general interest once enquiries open.' },
    { q: 'Where can I find reports and procurement notices?', a: 'Approved documents will be published under Reports and Resources. None have been published yet.' },
    { q: 'How do I ask a question that is not answered here?', a: 'Use the investor enquiry form or the Contact page. In this preview, forms do not send or store anything.' }
  ]
};
