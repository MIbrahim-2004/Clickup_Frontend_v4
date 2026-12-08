const { renderMarketing } = require('./marketing-pages');
const { escapeHtml } = require('./utils');
const { field } = require('./components');
const { withSlash } = require('./local-links');

function e(value) { return escapeHtml(String(value || '')); }
function slugify(value) {
  return String(value || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 72) || 'item';
}
function text(value) { return String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }

function cardRoute(card, prefix) {
  const source = card.sourcePath || '';
  if (/^\/(teams|p|customers|blog|videos|webinars|partners|events|press|research|careers|features|general-resources)\//.test(source)) return withSlash(source);
  return `${prefix}${slugify(card.title)}/`;
}

function form({ id, title, subtitle, fields, submit, success }) {
  return `<section id="${id}" class="px-4 py-12"><div class="mx-auto max-w-xl rounded-3xl border border-gray-200 p-6"><h2 class="text-2xl font-bold">${e(title)}</h2><p class="mt-2 text-gray-600">${e(subtitle)}</p><form class="mt-5 space-y-4" data-demo-form>${fields.map(item => field(item)).join('')}<button class="button-primary w-full" type="submit">${e(submit)}</button><div class="rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-800" role="status" tabindex="-1" data-form-success hidden>${e(success)}</div></form></div></section>`;
}

function directory(page, groups, placeholder) {
  const items = groups.flatMap(group => group.cards.map(card => ({ ...card, group: group.title })));
  return `<main id="main-content" class="min-w-0 overflow-x-hidden"><section class="bg-gradient-to-b from-white to-purple-50 px-4 py-16"><div class="mx-auto max-w-7xl"><p class="font-hand text-xl font-semibold text-purple-700">${e(page.slug.toUpperCase())}</p><h1 class="mt-3 max-w-4xl text-4xl font-bold sm:text-6xl">${e((page.blocks.find(block => block.type === 'hero') || page.blocks.find(block => block.title) || {}).title || page.title)}</h1><p class="mt-4 max-w-3xl text-lg text-gray-600">${e(page.description)}</p></div></section><section class="px-4 py-10" data-directory data-collection><div class="mx-auto max-w-7xl"><p data-loading-state role="status" class="rounded-2xl bg-gray-50 p-6 font-semibold">Loading…</p><div data-directory-body hidden><label class="form-label" for="${e(page.slug)}-search">Search</label><input class="form-input" id="${e(page.slug)}-search" type="search" placeholder="${e(placeholder)}" data-search-input><div class="mt-4 flex w-full max-w-full gap-2 overflow-x-auto" role="group" aria-label="Category">${['all', ...new Set(groups.map(group => group.title).filter(Boolean))].map((name, index) => `<button class="filter-chip shrink-0" type="button" data-filter-group="category" data-filter-field="category" data-filter-button="${e(slugify(name))}" aria-pressed="${index === 0}">${e(name === 'all' ? 'All' : name)}</button>`).join('')}</div>${[...new Set(groups.flatMap(group => group.cards.map(card => card.type)).filter(Boolean))].length ? `<div class="mt-2 flex w-full max-w-full gap-2 overflow-x-auto" role="group" aria-label="Type">${['all', ...new Set(groups.flatMap(group => group.cards.map(card => card.type)).filter(Boolean))].map((name, index) => `<button class="filter-chip shrink-0" type="button" data-filter-group="type" data-filter-field="type" data-filter-button="${e(slugify(name))}" aria-pressed="${index === 0}">${e(name === 'all' ? 'All types' : name)}</button>`).join('')}</div>` : ''}<p class="mt-3 text-sm font-semibold text-gray-600" data-result-count aria-live="polite"></p>${groups.map(group => `<section class="mt-10" data-feature-group><h2 class="text-3xl font-bold">${e(group.title)}</h2><div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${group.cards.map(card => `<article class="min-w-0 rounded-3xl border border-gray-200 p-5" data-collection-item data-category="${e(card.category || slugify(group.title))}" data-type="${e(slugify(card.type || 'all'))}" data-search="${e(`${card.title} ${text(card.body)} ${card.tier || ''} ${card.type || ''}`)}"><a class="block h-full" href="${e(card.route)}">${card.image ? `<img class="mb-4 h-28 w-full rounded-2xl object-cover" src="${e(card.image)}" alt="">` : ''}<h3 class="text-xl font-bold">${e(card.title)}</h3>${card.when ? `<p class="mt-1 text-sm font-semibold text-purple-700">${e(card.when)}</p>` : ''}${card.tier ? `<p class="mt-1 text-xs font-bold uppercase tracking-wide text-purple-700">${e(card.tier)}${card.type ? ` · ${e(card.type)}` : ''}${card.rating ? ` · ${e(card.rating)}` : ''}</p>` : ''}<p class="mt-2 text-sm leading-6 text-gray-600">${e(text(card.body).slice(0, 220))}</p></a></article>`).join('')}</div></section>`).join('')}<div class="mt-8 rounded-2xl bg-gray-50 p-10 text-center" data-empty-state hidden><h2 class="text-2xl font-bold">No matching results</h2><p class="mt-2 text-gray-600">Try another search or category.</p></div><div data-empty-catalog hidden class="rounded-2xl bg-gray-50 p-10 text-center"><h2 class="text-2xl font-bold">Nothing is listed yet</h2></div></div></div></section></main>`;
}

function detailPage({ eyebrow, title, description, summary, meta = [], back, backLabel, formHtml, extra = '' }) {
  return `<main id="main-content" class="min-w-0 overflow-x-hidden"><article class="mx-auto max-w-3xl px-4 py-16"><p class="font-hand text-xl text-purple-700">${e(eyebrow)}</p><h1 class="mt-3 text-4xl font-bold">${e(title)}</h1>${meta.length ? `<p class="mt-3 text-sm font-semibold text-gray-500">${meta.map(e).join(' · ')}</p>` : ''}<p class="mt-6 text-lg leading-8 text-gray-700">${e(summary || description)}</p>${extra}<p class="mt-8"><a class="font-bold text-purple-700" href="${e(back)}">${e(backLabel)}</a></p></article>${formHtml || ''}</main>`;
}

function player() {
  return `<div class="mt-6 overflow-hidden rounded-2xl bg-gray-950" data-local-player><button class="relative block min-h-40 w-full" type="button" data-play aria-label="Play"><span class="block h-48 bg-gradient-to-br from-purple-700 to-blue-600"></span><span class="absolute inset-0 flex items-center justify-center"><span class="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white"><i class="fa-solid fa-play" aria-hidden="true"></i></span></span></button><video class="h-48 w-full" hidden controls playsinline preload="metadata"><source src="/assets/videos/FINASTRA.mp4" type="video/mp4"></video></div>`;
}

function cardsOf(page, pattern) {
  return (page.blocks || []).filter(block => block.type === 'cards' && (!pattern || pattern.test(block.title || ''))).flatMap(block => (block.cards || []).map(card => ({ ...card, group: block.title || 'All' })));
}

function prepare(page) {
  if (page.slug === 'industries') {
    const block = (page.blocks || []).find(item => /every industry, one platform/i.test(item.title || ''));
    for (const card of block?.cards || []) {
      if (/retail/i.test(card.title)) card.href = '/p/task-management-software/retail-chains/';
      else if (card.sourcePath) card.href = withSlash(card.sourcePath);
    }
  }
  return page;
}

function ensureHero(page) {
  if ((page.blocks || []).some(block => block.type === 'hero' && block.title)) return page;
  const title = (page.blocks || []).find(block => block.title)?.title || page.title;
  page.blocks = [{ type: 'hero', title, subtitle: page.description || '' }, ...(page.blocks || [])];
  return page;
}

function renderHub(page) {
  page = ensureHero(prepare(page));
  if (page.slug === 'videos') {
    const groups = (page.blocks || []).filter(block => block.type === 'cards' && block.cards?.length).map(block => ({ title: block.title, cards: block.cards.map(card => ({ ...card, route: `/videos/${slugify(card.title)}/` })) }));
    return directory(page, groups, 'Search videos');
  }
  if (page.slug === 'blog') {
    const groups = (page.blocks || []).filter(block => block.type === 'cards' && block.cards?.length).map(block => ({ title: block.title, cards: block.cards.map(card => ({ ...card, route: cardRoute(card, '/blog/') })) }));
    return directory({ ...page, blocks: [{ type: 'hero', title: 'Project management tips & trends, delivered.' }, ...page.blocks] }, groups, 'Search articles');
  }
  if (page.slug === 'webinars') {
    const groups = [
      { title: 'The lineup', cards: (page.sessions || []).map(card => ({ ...card, route: `/webinars/${slugify(card.title)}/` })) },
      { title: 'Replays', cards: (page.replays || []).map(card => ({ ...card, route: `/webinars/${slugify(card.title)}/` })) }
    ].filter(group => group.cards.length);
    return directory(page, groups, 'Search webinars');
  }
  if (page.slug === 'partners') {
    const tiers = [...new Set((page.partners || []).map(card => card.tier).filter(Boolean))];
    const groups = (tiers.length ? tiers : ['Partners']).map(tier => ({ title: tier, cards: (page.partners || []).filter(card => !tiers.length || card.tier === tier).map(card => ({ ...card, route: `/partners/${slugify(card.title)}/` })) }));
    return directory(page, groups, 'Search partners');
  }
  if (page.slug === 'customers') {
    const quotes = (page.blocks || []).find(block => block.type === 'quotes');
    const stories = (quotes?.items || []).map(item => ({ title: item.name || item.role || 'Customer story', body: item.quote, route: /cartoon|sarah lively/i.test(`${item.name} ${item.role}`) ? '/customers/cartoon-network/' : `/customers/${slugify(item.name || item.role)}/` }));
    const extra = cardsOf(page).map(card => ({ ...card, route: cardRoute(card, '/customers/') }));
    return directory(page, [{ title: 'Stories', cards: [...stories, ...extra] }], 'Search stories');
  }
  if (page.slug === 'guides' || page.slug === 'research' || page.slug === 'press') {
    const prefix = page.slug === 'guides' ? '/general-resources/guides-and-reports/' : page.slug === 'press' ? '/press/' : '/research/';
    const groups = (page.blocks || []).filter(block => block.cards?.length || block.type === 'split' || block.type === 'prose').map(block => ({
      title: block.title || 'More',
      cards: (block.cards?.length ? block.cards : [{ title: block.title, body: block.subtitle }]).filter(card => card.title).map(card => ({ ...card, route: `${prefix}${slugify(card.title)}/` }))
    })).filter(group => group.cards.length);
    return directory(page, groups, 'Search');
  }
  if (page.slug === 'support-services') return `${renderMarketing(page)}${form({ id: 'support-form', title: 'Contact support', subtitle: 'This request stays on the page.', fields: [{ id: 'support-name', label: 'Full name', autocomplete: 'name' }, { id: 'support-email', label: 'Work email', type: 'email', autocomplete: 'email' }, { id: 'support-message', label: 'How can we help?', type: 'textarea' }], submit: 'Send', success: 'Support request saved on this page. Nothing was sent.' })}`;
  if (page.slug === 'affiliates') return `${renderMarketing(page)}${form({ id: 'affiliate-form', title: 'Join the affiliate program', subtitle: 'Name, email, and site. Confirmation stays on this page.', fields: [{ id: 'aff-name', label: 'Full name', autocomplete: 'name' }, { id: 'aff-email', label: 'Email', type: 'email', autocomplete: 'email' }, { id: 'aff-site', label: 'Site', placeholder: 'https://yoursite.example' }], submit: 'Join', success: 'Affiliate request saved on this page. Nothing was sent.' })}`;
  return renderMarketing(page);
}

function detailRecords(pages) {
  const records = [];
  const seen = new Set(pages.map(page => page.route));
  const add = record => {
    const route = withSlash(record.route);
    if (!route || route === '/' || seen.has(route)) return;
    seen.add(route);
    records.push({ ...record, route });
  };
  const industries = pages.find(page => page.slug === 'industries');
  for (const card of (industries?.blocks || []).find(block => /every industry, one platform/i.test(block.title || ''))?.cards || []) {
    const route = /retail/i.test(card.title) ? '/p/task-management-software/retail-chains/' : withSlash(card.sourcePath || '/industries/');
    if (['/teams/health/', '/teams/creative-agencies/', '/teams/construction/', '/teams/non-profit/', '/p/task-management-software/government/', '/p/task-management-software/retail-chains/'].includes(route)) continue;
    add({ route, title: card.title, description: text(card.body), eyebrow: 'INDUSTRY', summary: text(card.body), back: '/industries/', backLabel: 'All industries' });
  }
  const videos = pages.find(page => page.slug === 'videos');
  for (const block of videos?.blocks || []) {
    for (const card of block.cards || []) add({ route: `/videos/${slugify(card.title)}/`, title: card.title, description: text(card.body), eyebrow: block.title || 'VIDEO', summary: text(card.body), meta: card.bullets || [], back: '/videos/', backLabel: 'All videos', player: true });
  }
  const webinars = pages.find(page => page.slug === 'webinars');
  for (const card of [...(webinars?.sessions || []), ...(webinars?.replays || [])]) add({ route: `/webinars/${slugify(card.title)}/`, title: card.title, description: text(card.body), eyebrow: 'WEBINAR', summary: text(card.body), meta: [card.when].filter(Boolean), back: '/webinars/', backLabel: 'All webinars', player: true, register: true });
  const blog = pages.find(page => page.slug === 'blog');
  for (const card of cardsOf({ blocks: blog?.blocks })) add({ route: cardRoute(card, '/blog/'), title: card.title, description: text(card.body), eyebrow: 'BLOG', summary: text(card.body), back: '/blog/', backLabel: 'All posts' });
  const customers = pages.find(page => page.slug === 'customers');
  for (const item of (customers?.blocks || []).find(block => block.type === 'quotes')?.items || []) {
    if (/cartoon|sarah lively/i.test(`${item.name} ${item.role}`)) continue;
    add({ route: `/customers/${slugify(item.name || item.role)}/`, title: item.name || 'Customer story', description: item.quote, eyebrow: 'CUSTOMER STORY', summary: item.quote, meta: [item.role].filter(Boolean), back: '/customers/', backLabel: 'All stories' });
  }
  for (const card of (pages.find(page => page.slug === 'guides')?.blocks || []).flatMap(block => block.cards || (block.title ? [{ title: block.title, body: block.subtitle }] : []))) add({ route: `/general-resources/guides-and-reports/${slugify(card.title)}/`, title: card.title, description: text(card.body || card.subtitle), eyebrow: 'GUIDE', summary: text(card.body || card.subtitle), back: '/general-resources/guides-and-reports/', backLabel: 'All guides' });
  for (const card of (pages.find(page => page.slug === 'research')?.blocks || []).flatMap(block => block.cards?.length ? block.cards : (block.title ? [{ title: block.title, body: block.subtitle }] : []))) add({ route: `/research/${slugify(card.title)}/`, title: card.title, description: text(card.body || card.subtitle), eyebrow: 'RESEARCH', summary: text(card.body || card.subtitle), back: '/research/', backLabel: 'All research' });
  for (const card of (pages.find(page => page.slug === 'press')?.blocks || []).flatMap(block => block.cards || [])) add({ route: `/press/${slugify(card.title)}/`, title: card.title, description: text(card.body), eyebrow: 'PRESS', summary: text(card.body), back: '/press/', backLabel: 'All press' });
  for (const card of pages.find(page => page.slug === 'partners')?.partners || []) add({ route: `/partners/${slugify(card.title)}/`, title: card.title, description: text(card.body), eyebrow: 'PARTNER', summary: text(card.body), meta: [card.tier, card.type, card.rating].filter(Boolean), back: '/partners/', backLabel: 'All partners', contact: true });
  for (const card of cardsOf(pages.find(page => page.slug === 'careers') || { blocks: [] }, /roles|chapter/i)) add({ route: `/careers/${slugify(card.title)}/`, title: card.title, description: text(card.body), eyebrow: 'CAREERS', summary: text(card.body), back: '/careers/', backLabel: 'All roles', apply: true });
  add({ route: '/events/the-table/', title: 'The Table', description: 'Twenty-four seats, no slides, and a conversation with the people building the work.', eyebrow: 'EVENT', summary: 'The Table is a small-room ClickUp community event. Twenty-four seats, no slides, and time to talk through how work actually gets done.', back: '/events/', backLabel: 'All events', rsvp: true });
  add({ route: '/events/brain-food/', title: 'Brain Food', description: 'A workshop series for teams learning ClickUp together.', eyebrow: 'EVENT', summary: 'Brain Food is a workshop series. Bring a workflow, leave with a setup you can use the same day.', back: '/events/', backLabel: 'All events', rsvp: true });
  for (const card of cardsOf(pages.find(page => page.slug === 'events') || { blocks: [] })) add({ route: `/events/${slugify(card.title)}/`, title: card.title, description: text(card.body), eyebrow: 'EVENT', summary: text(card.body), back: '/events/', backLabel: 'All events', rsvp: true });
  return records;
}

function renderDetail(record) {
  const formHtml = record.register ? form({ id: `reg-${slugify(record.title)}`, title: 'Register', subtitle: 'Name and work email. Success stays on this page.', fields: [{ id: `reg-name-${slugify(record.title)}`, label: 'Full name', autocomplete: 'name' }, { id: `reg-email-${slugify(record.title)}`, label: 'Work email', type: 'email', autocomplete: 'email' }], submit: 'Register', success: 'You are registered on this page. Nothing was sent.' })
    : record.rsvp ? form({ id: `rsvp-${slugify(record.title)}`, title: 'RSVP', subtitle: 'Save your seat on this page.', fields: [{ id: `rsvp-name-${slugify(record.title)}`, label: 'Full name', autocomplete: 'name' }, { id: `rsvp-email-${slugify(record.title)}`, label: 'Work email', type: 'email', autocomplete: 'email' }], submit: 'RSVP', success: 'RSVP saved on this page. Nothing was sent.' })
    : record.apply ? form({ id: `apply-${slugify(record.title)}`, title: 'Apply', subtitle: 'Name, email, a short note, and a video link. Success stays on this page.', fields: [{ id: `apply-name-${slugify(record.title)}`, label: 'Full name', autocomplete: 'name' }, { id: `apply-email-${slugify(record.title)}`, label: 'Email', type: 'email', autocomplete: 'email' }, { id: `apply-note-${slugify(record.title)}`, label: 'Short note', type: 'textarea' }, { id: `apply-video-${slugify(record.title)}`, label: 'Video link', required: false }], submit: 'Submit application', success: 'Application saved on this page. Nothing was sent.' })
    : record.contact ? form({ id: `partner-${slugify(record.title)}`, title: 'Contact this partner', subtitle: 'Your note stays on this page.', fields: [{ id: `partner-name-${slugify(record.title)}`, label: 'Full name', autocomplete: 'name' }, { id: `partner-email-${slugify(record.title)}`, label: 'Work email', type: 'email', autocomplete: 'email' }], submit: 'Contact', success: 'Message saved on this page. Nothing was sent.' })
    : '';
  return detailPage({ ...record, extra: record.player ? player() : '', formHtml });
}

module.exports = { renderHub, detailRecords, renderDetail };
