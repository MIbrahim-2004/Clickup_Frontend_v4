const { escapeHtml } = require('./utils');
const { field } = require('./components');

const TEAM_ROUTES = [
  ['enterprise', '/plans/enterprise/'], ['startup', '/teams/startup/'], ['non-profit', '/teams/non-profit/'],
  ['development', '/teams/software/'], ['software', '/teams/software/'], ['marketing', '/teams/marketing/'],
  ['sales', '/teams/sales/'], ['design', '/teams/design/'], ['product management', '/teams/project-management/'],
  ['project management', '/teams/project-management/'], ['education', '/teams/education/'], ['personal', '/teams/personal/'],
  ['remote work', '/teams/remote-work/'], ['operations', '/teams/operations/'], ['human resources', '/teams/human-resources/'],
  ['engineering', '/teams/software/'], ['healthcare', '/teams/health/'], ['finance', '/templates/'], ['legal', '/templates/'],
  ['hr', '/teams/human-resources/'], ['crm', '/teams/sales/'], ['events', '/events/'], ['media', '/templates/'],
  ['budget', '/templates/'],   ['product', '/teams/software/'], ['it', '/teams/it-pmo/'],
  ['aba', '/teams/aba-practice-operations/'], ['accounting', '/teams/accounting/'], ['agile', '/teams/agile/'],
  ['construction', '/teams/construction/'], ['customer service', '/teams/customer-service/'],
  ['freelancer', '/teams/freelancers/'], ['higher education', '/teams/higher-education/'],
  ['law', '/teams/law/'], ['real estate', '/teams/real-estate/'], ['resource management', '/teams/resource-management/'],
  ['student', '/teams/student/'], ['website', '/teams/website-management/'], ['getting started', '/teams/getting-started/']
];

function e(value) { return escapeHtml(String(value || '')); }
function textOf(html) { return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }
function rich(value) {
  return String(value || '').replace(/href="([^"]*)"/g, (match, href) => `href="${e(href)}"`);
}
function icon(index) {
  return ['fa-layer-group', 'fa-bolt', 'fa-list-check', 'fa-comments', 'fa-chart-simple', 'fa-file-lines', 'fa-robot', 'fa-shield-halved', 'fa-plug', 'fa-users'][index % 10];
}
function routeFor(title, fallback = '/teams/') {
  const key = textOf(title).toLowerCase();
  const found = TEAM_ROUTES.find(([name]) => key === name || key.includes(name));
  return found ? found[1] : (fallback && fallback.startsWith('/') ? fallback : '/teams/');
}
function cardHref(card, page, block) {
  const title = block?.title || '';
  if (page.kind === 'teams' || /works across your whole company/i.test(title)) return routeFor(card.title, card.href || '/teams/');
  if (page.kind === 'integrations') return card.id ? `/integrations/${card.id}/` : '/integrations/';
  if (card.href && card.href.startsWith('/')) return card.href;
  return '/signup/';
}

function buttons(items, fallback = [{ label: "Get started. It's free", href: '/signup/' }, { label: 'Get a demo', href: '/on-demand-demo/' }]) {
  const links = (items && items.length ? items : fallback).slice(0, 2);
  return `<div class="mt-6 flex flex-wrap gap-3">${links.map((item, index) => `<a class="${index === 0 ? 'button-primary' : 'button-secondary'}" href="${e(item.href || '/signup/')}">${e(item.label)}</a>`).join('')}</div>`;
}

function hero(block, eyebrow) {
  if (!block?.title) return '';
  return `<section class="overflow-hidden bg-gradient-to-b from-white via-blue-50 to-purple-50 px-4 py-16 sm:py-20"><div class="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2"><div class="min-w-0"><p class="font-hand text-xl font-semibold text-purple-700">${e(eyebrow)}</p><h1 class="mt-3 max-w-4xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">${e(block.title)}</h1>${block.subtitle ? `<p class="mt-5 max-w-2xl text-lg text-gray-600 sm:text-xl">${rich(block.subtitle)}</p>` : ''}${buttons(block.buttons)}${block.note ? `<p class="mt-4 text-sm text-gray-600">${e(block.note)}</p>` : ''}${block.reviews ? `<p class="mt-4 text-sm font-semibold text-gray-700">${e(block.reviews)}</p>` : ''}</div>${block.image ? `<div class="overflow-hidden rounded-3xl border border-black/10 bg-white p-2 shadow-xl"><img class="max-h-[30rem] w-full rounded-2xl object-cover object-left" src="${e(block.image)}" alt=""></div>` : ''}</div></section>`;
}

function logos(block) {
  const items = (block.logos || []).filter(logo => logo.src && !/sprite|favicon/i.test(logo.src)).slice(0, 12);
  if (!items.length) return '';
  return `<section class="border-y border-black/10 px-4 py-8" aria-label="${e(block.title || 'Customer logos')}"><div class="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-4">${items.map(logo => `<img class="h-8 w-auto max-w-[8rem] object-contain" src="${e(logo.src)}" alt="${e(logo.alt || 'Customer logo')}" loading="lazy">`).join('')}</div></section>`;
}

function certs(items) {
  if (!items?.length) return '';
  return `<section class="px-4 py-10" aria-label="Certifications"><div class="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-6">${items.map(item => item.src ? `<img class="h-14 w-auto" src="${e(item.src)}" alt="${e(item.name)}" loading="lazy">` : `<span class="rounded-full border border-gray-200 px-4 py-2 text-sm font-bold">${e(item.name)}</span>`).join('')}</div></section>`;
}

function cta(block) {
  const primary = block.buttons?.[0] || { label: "Get started. It's free", href: '/signup/' };
  const secondary = block.buttons?.[1] || { label: 'Get a demo', href: '/on-demand-demo/' };
  return `<section class="px-4 py-16 sm:py-20"><div class="mx-auto flex max-w-7xl flex-col overflow-hidden rounded-3xl bg-black text-white md:flex-row md:items-center"><div class="flex flex-1 flex-col items-start gap-5 p-8 md:p-12"><img src="/assets/images/logo-v3-clickup-white.svg" alt="" width="110" height="32" loading="lazy"><h2 class="max-w-xl text-4xl font-bold leading-tight md:text-5xl">${e(block.title || 'Supercharge your productivity')}</h2>${block.subtitle ? `<p class="text-xl font-medium text-gray-300">${rich(block.subtitle)}</p>` : ''}<div class="flex flex-wrap gap-3"><a class="button-primary bg-white text-black hover:bg-gray-200" href="${e(primary.href)}">${e(primary.label)}</a><a class="button-secondary border-white/30 text-white hover:bg-white/10" href="${e(secondary.href)}">${e(secondary.label)}</a></div><p class="text-sm text-gray-400">Free forever. No credit card. This demo keeps the request on this page.</p></div><div class="relative min-h-72 flex-1 self-stretch overflow-hidden bg-[radial-gradient(circle_at_center,_#7e22ce,_#ec4899,_#f97316)]"><img class="absolute bottom-0 right-0 w-full max-w-md" src="/assets/images/supercharge-your-productivity.webp" alt="" width="827" height="1020" loading="lazy"></div></div></section>`;
}

function player(poster, label) {
  return `<div class="mt-5 overflow-hidden rounded-2xl bg-gray-950" data-local-player><button class="relative block min-h-44 w-full" type="button" data-play aria-label="Play ${e(label)} preview">${poster ? `<img class="h-52 w-full object-cover opacity-80" src="${e(poster)}" alt="">` : '<span class="block h-52 bg-gradient-to-br from-purple-700 to-blue-600"></span>'}<span class="absolute inset-0 flex items-center justify-center"><span class="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white text-xl text-black"><i class="fa-solid fa-play" aria-hidden="true"></i></span></span></button><video class="h-52 w-full" hidden playsinline preload="metadata" poster="${e(poster || '')}" aria-label="${e(label)} preview"><source src="/assets/videos/FINASTRA.mp4" type="video/mp4"></video></div>`;
}

function cardGrid(block, page) {
  const cards = block.cards || [];
  if (!cards.length) return block.title ? prose(block) : '';
  const wide = cards.length > 3;
  return `<section class="px-4 py-14"><div class="mx-auto max-w-7xl min-w-0">${block.title ? `<h2 class="max-w-4xl text-3xl font-bold sm:text-4xl">${e(block.title)}</h2>` : ''}${block.subtitle ? `<p class="mt-3 max-w-3xl text-lg text-gray-600">${rich(block.subtitle)}</p>` : ''}<div class="mt-8 grid gap-4 sm:grid-cols-2 ${wide ? 'lg:grid-cols-3' : ''}">${cards.map((card, index) => {
    const href = cardHref(card, page, block);
    const inner = `${card.image ? `<img class="mb-4 h-36 w-full rounded-2xl object-cover" src="${e(card.image)}" alt="" loading="lazy">` : `<span class="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-700"><i class="fa-solid ${icon(index)}" aria-hidden="true"></i></span>`}<h3 class="text-xl font-bold">${e(card.title)}</h3>${card.body ? `<div class="mt-2 text-sm leading-6 text-gray-600">${rich(card.body)}</div>` : ''}${card.bullets?.length ? `<ul class="mt-3 space-y-2 text-sm text-gray-700">${card.bullets.map(item => `<li class="flex gap-2"><i class="fa-solid fa-check mt-1 text-purple-700" aria-hidden="true"></i><span>${rich(item)}</span></li>`).join('')}</ul>` : ''}<span class="mt-4 inline-block font-bold text-purple-700">Learn more</span>`;
    const play = page.kind === 'demo' && /^(teams|executives|managers)$/i.test(card.title) ? player(card.image, card.title) : '';
    return `<article class="min-w-0 rounded-3xl border border-gray-200 bg-white p-6 hover:border-purple-500"${card.id ? ` id="${e(card.id)}"` : ''}>${href ? `<a class="block" href="${e(href)}">${inner}</a>` : inner}${play}</article>`;
  }).join('')}</div></div></section>`;
}

function compare(block) {
  const columns = block.columns || [];
  return `<section class="px-4 py-14"><div class="mx-auto max-w-6xl"><h2 class="text-3xl font-bold sm:text-4xl">${e(block.title)}</h2>${block.subtitle ? `<p class="mt-3 max-w-3xl text-lg text-gray-600">${rich(block.subtitle)}</p>` : ''}<div class="mt-8 grid gap-4 md:grid-cols-2">${columns.map((column, index) => `<article class="rounded-3xl p-7 ${index === 0 ? 'bg-gray-100' : 'bg-purple-50'}"><h3 class="text-2xl font-bold">${e(column.title)}</h3><ul class="mt-5 space-y-3">${(column.bullets || []).map(item => `<li class="flex gap-3"><i class="fa-solid ${index === 0 ? 'fa-xmark text-gray-500' : 'fa-check text-purple-700'} mt-1" aria-hidden="true"></i><span>${rich(item)}</span></li>`).join('')}</ul></article>`).join('')}</div><div class="mt-6">${buttons([{ label: "Get started. It's free", href: '/signup/' }])}</div></div></section>`;
}

function tabs(block) {
  const id = e((block.title || 'tabs').toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 40);
  return `<section class="px-4 py-14" data-tabs><div class="mx-auto max-w-7xl min-w-0">${block.eyebrow ? `<p class="font-hand text-xl text-purple-700">${e(block.eyebrow)}</p>` : ''}<h2 class="max-w-4xl text-3xl font-bold sm:text-4xl">${e(block.title)}</h2>${block.subtitle ? `<p class="mt-3 max-w-3xl text-lg text-gray-600">${e(block.subtitle)}</p>` : ''}<div class="mt-6 flex w-full max-w-full gap-2 overflow-x-auto pb-2" role="tablist" aria-label="${e(block.title)}">${(block.tabs || []).map((tab, index) => `<button class="filter-chip shrink-0" type="button" role="tab" id="${id}-tab-${index}" data-tab aria-selected="${index === 0}" aria-controls="${id}-panel-${index}" tabindex="${index === 0 ? '0' : '-1'}">${e(tab.label)}</button>`).join('')}</div>${(block.tabs || []).map((tab, index) => `<div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" role="tabpanel" id="${id}-panel-${index}" data-tab-panel aria-labelledby="${id}-tab-${index}" ${index === 0 ? '' : 'hidden'}><div class="min-w-0 rounded-3xl bg-gray-50 p-6"><h3 class="text-2xl font-bold">${e(tab.heading)}</h3>${tab.body ? `<p class="mt-3 text-gray-600">${e(tab.body)}</p>` : ''}${tab.replaces?.length ? `<h4 class="mt-6 text-xs font-bold uppercase tracking-widest text-gray-500">Replaces</h4><ul class="mt-3 flex flex-wrap gap-2">${tab.replaces.map(name => `<li class="rounded-full border border-gray-200 bg-white px-3 py-1 text-sm font-semibold">${e(name)}</li>`).join('')}</ul>` : ''}${tab.bullets?.length ? `<ul class="mt-5 space-y-2">${tab.bullets.map(item => `<li class="flex gap-2"><i class="fa-solid fa-check mt-1 text-purple-700" aria-hidden="true"></i><span>${e(item)}</span></li>`).join('')}</ul>` : ''}</div><ul class="grid min-w-0 gap-3 sm:grid-cols-2">${(tab.agents || []).map(agent => `<li class="rounded-2xl border border-gray-200 p-4"><p class="font-bold">${e(agent.name)}</p>${agent.body ? `<p class="mt-1 text-sm text-gray-600">${e(agent.body)}</p>` : ''}</li>`).join('')}</ul></div>`).join('')}</div></section>`;
}

function quotes(block) {
  const items = block.items || [];
  if (!items.length) return '';
  const cards = items.map(item => `<blockquote class="w-80 shrink-0 rounded-3xl border border-gray-200 bg-white p-6"><p class="text-lg font-medium">“${e(textOf(item.quote))}”</p><footer class="mt-4 text-sm text-gray-600">${e(item.name)}${item.role ? `, ${e(item.role)}` : ''}</footer></blockquote>`).join('');
  return `<section class="px-4 py-14" aria-label="${e(block.title || 'Reviews')}"><div class="mx-auto max-w-7xl"><h2 class="text-3xl font-bold">${e(block.title || 'Reviews')}</h2><div class="mq mt-8"><div class="mq-track">${cards}${cards}</div></div></div></section>`;
}

function stats(block) {
  return `<section class="bg-gray-50 px-4 py-14"><div class="mx-auto max-w-7xl"><h2 class="text-3xl font-bold">${e(block.title)}</h2><dl class="mt-8 grid gap-4 sm:grid-cols-3">${(block.items || []).map(item => `<div class="rounded-3xl bg-white p-6"><dt class="text-4xl font-bold text-purple-700">${e(item.value)}</dt><dd class="mt-2 text-gray-600">${e(item.label)}</dd></div>`).join('')}</dl></div></section>`;
}

function faq(block, prefix) {
  if (!block.items?.length) return '';
  return `<section class="bg-gray-50 px-4 py-16"><div class="mx-auto max-w-3xl"><h2 class="mb-8 text-center text-3xl font-bold">${e(block.title || 'Frequently asked questions')}</h2><div class="divide-y divide-gray-200 rounded-2xl border border-gray-200 bg-white px-5">${block.items.map((item, index) => `<div><h3><button class="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left font-bold" type="button" aria-expanded="false" aria-controls="${prefix}-${index}" data-accordion-button>${e(item.q)}<i class="fa-solid fa-plus shrink-0" aria-hidden="true"></i></button></h3><div id="${prefix}-${index}" class="pb-5 leading-7 text-gray-600" hidden>${rich(item.a)}</div></div>`).join('')}</div></div></section>`;
}

function split(block) {
  return `<section class="px-4 py-14"><div class="mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-2"><div class="min-w-0">${block.title ? `<h2 class="text-3xl font-bold sm:text-4xl">${e(block.title)}</h2>` : ''}${block.subtitle ? `<p class="mt-4 text-lg text-gray-600">${rich(block.subtitle)}</p>` : ''}${(block.paragraphs || []).map(paragraph => `<p class="mt-3 text-gray-600">${rich(paragraph)}</p>`).join('')}${block.bullets?.length ? `<ul class="mt-5 space-y-2">${block.bullets.map(item => `<li class="flex gap-2"><i class="fa-solid fa-check mt-1 text-purple-700" aria-hidden="true"></i><span>${rich(item)}</span></li>`).join('')}</ul>` : ''}${block.href ? `<a class="mt-5 inline-flex min-h-11 items-center font-bold text-purple-700" href="${e(block.href)}">Learn more</a>` : ''}</div>${block.image ? `<img class="w-full rounded-3xl border border-gray-200 object-cover" src="${e(block.image)}" alt="" loading="lazy">` : ''}</div></section>`;
}

function prose(block) {
  const paragraphs = block.paragraphs || [];
  const images = (block.images || []).filter(image => image.src && !/sprite|favicon/i.test(image.src));
  if (!block.title && !block.subtitle && !paragraphs.length && !images.length) return '';
  return `<section class="px-4 py-12"><div class="mx-auto max-w-4xl min-w-0">${block.title ? `<h2 class="text-3xl font-bold sm:text-4xl">${e(block.title)}</h2>` : ''}${block.subtitle ? `<p class="mt-4 text-lg text-gray-600">${rich(block.subtitle)}</p>` : ''}${paragraphs.map(paragraph => `<div class="mt-4 text-gray-700">${rich(paragraph)}</div>`).join('')}${(block.lists || []).map(list => `<ul class="mt-4 list-disc space-y-2 pl-5 text-gray-700">${list.map(item => `<li>${rich(item)}</li>`).join('')}</ul>`).join('')}${images[0] ? `<img class="mt-6 w-full rounded-3xl" src="${e(images[0].src)}" alt="${e(images[0].alt || '')}" loading="lazy">` : ''}</div></section>`;
}

function stories(block) {
  const cards = (block.cards || []).slice(0, 3);
  return `<section class="px-4 py-14"><div class="mx-auto max-w-5xl" data-carousel><div class="mb-6 flex items-center justify-between gap-4"><h2 class="text-3xl font-bold">${e(block.title)}</h2><div class="flex gap-2"><button class="h-11 w-11 rounded-full border border-gray-300" type="button" aria-label="Previous story" data-carousel-prev><i class="fa-solid fa-arrow-left" aria-hidden="true"></i></button><button class="h-11 w-11 rounded-full border border-gray-300" type="button" aria-label="Next story" data-carousel-next><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button></div></div>${block.subtitle ? `<p class="mb-6 text-lg text-gray-600">${e(block.subtitle)}</p>` : ''}${cards.map(card => `<article class="rounded-3xl bg-gray-50 p-8" data-slide><h3 class="text-3xl font-bold text-purple-700">${e(card.title)}</h3><p class="mt-4 text-lg">${rich(card.body)}</p><a class="mt-5 inline-flex min-h-11 items-center font-bold text-purple-700" href="/customers/">Read the story</a></article>`).join('')}<p class="mt-3 text-center text-sm text-gray-600" aria-live="polite" data-carousel-status></p></div></section>`;
}

function logoBand(block) {
  return `<section class="bg-gray-50 px-4 py-14"><div class="mx-auto max-w-7xl"><h2 class="text-3xl font-bold">${e(block.title || 'Bring your tools into ClickUp')}</h2>${block.subtitle ? `<p class="mt-3 max-w-3xl text-lg text-gray-600">${e(block.subtitle)}</p>` : ''}<div class="mt-8 flex flex-wrap items-center gap-4">${(block.logos || []).slice(0, 12).map(logo => `<img class="h-10 w-10 object-contain" src="${e(logo.src)}" alt="${e(logo.alt || 'Integration')}" loading="lazy">`).join('')}</div><a class="mt-6 inline-flex min-h-11 items-center font-bold text-purple-700" href="/integrations/">See integrations</a></div></section>`;
}

function dataTable(block) {
  const headers = block.headers || [];
  const rows = block.rows || [];
  return `<section class="px-4 py-14"><div class="mx-auto max-w-6xl min-w-0"><h2 class="text-3xl font-bold">${e(block.title || 'Comparison')}</h2>${block.subtitle ? `<p class="mt-3 text-gray-600">${e(block.subtitle)}</p>` : ''}<div class="mt-6 overflow-x-auto rounded-2xl border border-gray-200"><table class="w-full min-w-[640px] border-collapse text-left text-sm"><thead class="bg-gray-50"><tr>${headers.map(header => `<th class="p-3 font-bold" scope="col">${e(header)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr class="border-t border-gray-200">${row.map((cell, index) => `<${index === 0 ? 'th' : 'td'} class="p-3 align-top ${index === 0 ? 'font-semibold' : ''}" ${index === 0 ? 'scope="row"' : ''}>${e(cell)}</${index === 0 ? 'th' : 'td'}>`).join('')}</tr>`).join('')}</tbody></table></div>${block.note ? `<p class="mt-3 text-sm text-gray-500">${e(block.note)}</p>` : ''}</div></section>`;
}

function exampleSwitcher(block) {
  const id = 'brain-examples';
  const examples = block.examples || [];
  return `<section class="px-4 py-14" data-examples><div class="mx-auto max-w-6xl min-w-0"><h2 class="text-3xl font-bold">${e(block.title || 'Watch the same prompt, side by side')}</h2><div class="mt-6 flex gap-2 overflow-x-auto" role="tablist" aria-label="Example prompts">${examples.map((example, index) => `<button class="filter-chip shrink-0" type="button" role="tab" data-example id="${id}-${index}" aria-selected="${index === 0}" aria-controls="${id}-panel-${index}" tabindex="${index === 0 ? '0' : '-1'}">${e(example.prompt)}</button>`).join('')}</div>${examples.map((example, index) => `<div class="mt-6 grid gap-4 md:grid-cols-2" id="${id}-panel-${index}" data-example-panel role="tabpanel" ${index ? 'hidden' : ''}><article class="min-w-0 rounded-3xl bg-gray-100 p-6"><h3 class="text-lg font-bold">Generic model</h3><p class="mt-3 text-gray-700">${e(example.generic || 'A general answer with no workspace context.')}</p></article><article class="min-w-0 rounded-3xl bg-purple-50 p-6"><h3 class="text-lg font-bold">Brain²</h3><p class="mt-3 text-gray-800">${e(example.brain || 'An answer grounded in your work.')}</p></article></div>`).join('')}</div></section>`;
}

function localForm({ id, title, subtitle, fields, submit, success }) {
  return `<section id="${id}" class="px-4 py-16"><div class="mx-auto max-w-xl rounded-3xl border border-gray-200 bg-white p-6 sm:p-8"><h2 class="text-3xl font-bold">${e(title)}</h2><p class="mt-3 text-gray-600">${e(subtitle)}</p><form class="mt-6 space-y-4" data-demo-form>${fields.map(item => field(item)).join('')}<button class="button-primary w-full" type="submit">${e(submit)}</button><div class="rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-800" role="status" tabindex="-1" data-form-success hidden>${e(success)}</div></form></div></section>`;
}

function renderBlock(block, page, index) {
  if (!block) return '';
  if (block.type === 'hero') return '';
  if (block.type === 'compare') return compare(block);
  if (block.type === 'tabs') return tabs(block);
  if (block.type === 'quotes') return quotes(block);
  if (block.type === 'stats') return stats(block);
  if (block.type === 'faq') return faq(block, `faq-${index}`);
  if (block.type === 'split') return split(block);
  if (block.type === 'stories') return stories(block);
  if (block.type === 'logo-band') return logoBand(block);
  if (block.type === 'logos') return logos(block);
  if (block.type === 'cta') return /join |get started|start free|supercharge|system of action/i.test(block.title || '') ? cta(block) : prose(block);
  if (block.type === 'certs') return `<section class="px-4 py-14"><div class="mx-auto max-w-7xl"><h2 class="text-3xl font-bold">${e(block.title)}</h2>${block.subtitle ? `<p class="mt-3 text-lg text-gray-600">${e(block.subtitle)}</p>` : ''}<ul class="mt-6 flex flex-wrap gap-2">${(block.items || block.chips || []).map(item => `<li class="rounded-full border border-gray-200 px-3 py-2 text-sm font-semibold">${e(item.name || item)}</li>`).join('')}</ul></div></section>`;
  if (block.type === 'cards') {
    let html = cardGrid(block, page);
    if (page.kind === 'demo' && /1:1|demo instead/i.test(block.title || '')) html += demoForm();
    if (page.route === '/teams/startup/' && /love clickup/i.test(block.title || '')) html += creditForm();
    if (page.route === '/teams/non-profit/' && /non-profit/i.test(block.title || '')) html += nonprofitForm();
    if (page.route === '/plans/enterprise/' && /system of action/i.test(block.title || '')) html += enterpriseForm();
    return html;
  }
  if (block.type === 'table') return dataTable(block);
  if (block.type === 'switcher') return exampleSwitcher(block);
  if (block.type === 'prose') {
    let html = prose(block);
    if (page.route === '/plans/enterprise/' && /system of action/i.test(block.title || '')) html += enterpriseForm();
    if (page.route === '/teams/startup/' && /love clickup/i.test(block.title || '')) html += creditForm();
    return html;
  }
  return '';
}

function demoForm() {
  return localForm({ id: 'demo-form', title: 'Want a 1:1 demo instead?', subtitle: 'Leave your details and this page confirms the request locally.', fields: [
    { id: 'demo-name', label: 'Full name', autocomplete: 'name', placeholder: 'Your name' },
    { id: 'demo-email', label: 'Work email', type: 'email', autocomplete: 'email', placeholder: 'you@company.com' },
    { id: 'demo-company', label: 'Company', autocomplete: 'organization', placeholder: 'Company' }
  ], submit: 'Request a demo', success: 'Request saved on this page. Nothing was sent.' });
}
function creditForm() {
  return localForm({ id: 'startup-credit', title: 'Claim startup credit', subtitle: 'Eligible startups can review a $3,000 credit. This form stays on the page.', fields: [
    { id: 'su-name', label: 'Full name', autocomplete: 'name' },
    { id: 'su-email', label: 'Work email', type: 'email', autocomplete: 'email' },
    { id: 'su-company', label: 'Company', autocomplete: 'organization' }
  ], submit: 'Check eligibility', success: 'Credit request saved on this page. Nothing was sent.' });
}
function nonprofitForm() {
  return localForm({ id: 'nonprofit-discount', title: 'Claim your non-profit discount', subtitle: 'Tell us about your organization. The confirmation stays on this page.', fields: [
    { id: 'np-org', label: 'Organization', autocomplete: 'organization' },
    { id: 'np-email', label: 'Work email', type: 'email', autocomplete: 'email' }
  ], submit: 'Claim discount', success: 'Discount request saved on this page. Nothing was sent.' });
}
function enterpriseForm() {
  return localForm({ id: 'enterprise-walkthrough', title: 'See the System of Action in action', subtitle: 'Get a tailored walkthrough built around how your teams work. The request stays on this page.', fields: [
    { id: 'ent-name', label: 'Full name', autocomplete: 'name' },
    { id: 'ent-email', label: 'Work email', type: 'email', autocomplete: 'email' },
    { id: 'ent-company', label: 'Company', autocomplete: 'organization' }
  ], submit: 'Request a walkthrough', success: 'Walkthrough request saved on this page. Nothing was sent.' });
}

function pageShell(page, body) {
  const heroBlock = page.hero || (page.blocks || []).find(block => block.type === 'hero');
  const eyebrow = { features: 'PRODUCT', integrations: 'INTEGRATIONS', download: 'DOWNLOAD', demo: 'ON-DEMAND DEMO', teams: 'SOLUTIONS', enterprise: 'ENTERPRISE', suite: 'SMALL BUSINESS', agent: 'TEAMS', long: 'TEAMS' }[page.kind] || 'CLICKUP';
  return `<main id="main-content" class="min-w-0 overflow-x-hidden">${hero(heroBlock, eyebrow)}${body}${page.certs?.length ? certs(page.certs) : ''}</main>`;
}

function featuresPage(page) {
  const known = new Set();
  const grouped = (page.areas || []).map(area => {
    const links = (area.links || []).map(link => {
      const category = (page.categories || []).find(item => item.id === link.id || item.title === link.label);
      if (category) known.add(category.id);
      return category || { id: link.id, title: link.label, count: link.count };
    });
    return { name: area.name, links };
  });
  const rest = (page.categories || []).filter(category => !known.has(category.id));
  if (rest.length) grouped.push({ name: grouped.length ? 'More' : 'Categories', links: rest.map(category => ({ id: category.id, title: category.title, count: category.count })) });
  const linkHtml = link => `<a class="flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 py-1 text-sm font-semibold hover:bg-purple-50" href="#${e(link.id)}"><span class="min-w-0 break-words">${e(link.title)}</span><span class="shrink-0 text-xs text-gray-500">${e(String(link.count || '').replace(/features/i, '').trim())}</span></a>`;
  const index = `<div class="flex w-full max-w-full gap-2 overflow-x-auto lg:hidden">${(page.categories || []).map(category => `<a class="filter-chip shrink-0" href="#${e(category.id)}">${e(category.title)} <span class="ml-2 text-xs">${e(String(category.count || '').replace(/features/i, '').trim())}</span></a>`).join('')}</div><div class="hidden lg:block">${grouped.map(area => `<div class="mb-4"><p class="px-2 text-xs font-bold uppercase tracking-widest text-gray-500">${e(area.name)}</p><ul class="mt-1">${area.links.map(link => `<li>${linkHtml(link)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  const groups = (page.categories || []).map(category => `<section id="${e(category.id)}" class="scroll-mt-24 border-t border-gray-100 py-8" data-feature-group><div class="flex flex-wrap items-end justify-between gap-3"><h2 class="text-2xl font-bold">${e(category.title)}</h2><p class="text-sm font-semibold text-purple-700">${e(category.count)}</p></div>${category.description ? `<p class="mt-2 max-w-3xl text-gray-600">${e(category.description)}</p>` : ''}<div class="mt-4 divide-y divide-gray-100">${category.features.map(feature => `<article class="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start" data-collection-item data-search="${e(`${feature.name} ${feature.description}`)}"><div class="min-w-0"><h3 class="font-bold">${e(feature.name)}</h3><p class="mt-1 text-sm leading-6 text-gray-600">${e(feature.description)}</p>${feature.surface ? `<p class="mt-1 text-xs font-semibold uppercase tracking-wide text-gray-500">${e(feature.surface)}</p>` : ''}</div><div class="flex flex-wrap gap-2">${feature.badge ? `<span class="plan-badge">${e(feature.badge)}</span>` : ''}${feature.plan ? `<span class="plan-badge">${e(feature.plan)}</span>` : ''}</div></article>`).join('')}</div></section>`).join('');
  const directory = `<section class="px-4 py-8" data-directory data-collection><div class="mx-auto max-w-7xl"><p data-loading-state role="status" class="rounded-2xl bg-gray-50 p-6 font-semibold">Loading features…</p><div data-directory-body hidden><label class="form-label" for="feature-search">Search features</label><input class="form-input mb-4" id="feature-search" type="search" placeholder="Search by feature or description" data-search-input><p class="mb-3 text-sm font-semibold text-gray-600" data-result-count aria-live="polite"></p><div class="grid w-full min-w-0 gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]"><nav class="sticky top-16 z-20 min-w-0 max-w-full self-start rounded-2xl border border-gray-200 bg-white/95 p-3 backdrop-blur lg:max-h-[calc(100vh-4.5rem)] lg:overflow-auto" aria-label="Feature categories">${index}</nav><div class="min-w-0">${groups}<div class="rounded-2xl bg-gray-50 p-10 text-center" data-empty-state hidden><h2 class="text-2xl font-bold">No matching features</h2><p class="mt-2 text-gray-600">Try another name or description.</p></div><div class="rounded-2xl bg-gray-50 p-10 text-center" data-empty-catalog hidden><h2 class="text-2xl font-bold">No features in this catalog</h2></div></div></div>${page.support ? cta({ title: page.support, subtitle: 'Talk to the team or start on the free plan.', buttons: [{ label: 'Contact sales', href: '/contact/contact-sales/' }, { label: "Get started. It's free", href: '/signup/' }] }) : ''}</div></div></section>`;
  return pageShell(page, directory);
}

function integrationsPage(page) {
  const groups = (page.blocks || []).filter(block => block.type === 'cards' && block.cards?.length);
  const intro = (page.blocks || []).filter(block => block.type !== 'cards' && block.type !== 'hero');
  const filters = [['all', 'All'], ['native', 'Native'], ['import', 'Import'], ['third-party', 'Third-party'], ['mcp', 'MCP'], ['api', 'API']];
  const body = `<section class="px-4 py-8" data-directory data-collection><div class="mx-auto max-w-7xl"><p data-loading-state role="status" class="rounded-2xl bg-gray-50 p-6 font-semibold">Loading integrations…</p><div data-directory-body hidden><label class="form-label" for="integration-search">Search integrations</label><input class="form-input" id="integration-search" type="search" placeholder="Search tools" data-search-input><div class="mt-4 flex w-full max-w-full gap-2 overflow-x-auto pb-2" role="group" aria-label="Integration category">${filters.map(([value, label], index) => `<button class="filter-chip shrink-0" type="button" data-filter-button="${value}" aria-pressed="${index === 0}">${label}</button>`).join('')}</div><p class="mb-4 mt-3 text-sm font-semibold text-gray-600" data-result-count aria-live="polite"></p>${groups.map(group => `<section class="mt-10" data-feature-group><h2 class="text-3xl font-bold">${e(group.title)}</h2>${group.subtitle ? `<p class="mt-2 max-w-3xl text-gray-600">${e(group.subtitle)}</p>` : ''}<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${group.cards.map(card => `<article id="${e(card.id)}" class="min-w-0 rounded-3xl border border-gray-200 p-5" data-collection-item data-category="${e(card.category || 'native')}" data-search="${e(`${card.title} ${textOf(card.body)}`)}"><a class="block h-full" href="${e(card.id ? `/integrations/${card.id}/` : '/integrations/')}">${card.image ? `<img class="mb-4 h-12 w-12 object-contain" src="${e(card.image)}" alt="" loading="lazy">` : ''}<h3 class="text-xl font-bold">${e(card.title)}</h3><p class="mt-2 text-sm leading-6 text-gray-600">${rich(card.body)}</p></a></article>`).join('')}</div></section>`).join('')}<div class="mt-8 rounded-2xl bg-gray-50 p-10 text-center" data-empty-state hidden><h2 class="text-2xl font-bold">No matching integrations</h2><p class="mt-2 text-gray-600">Try another search or category.</p></div><div class="rounded-2xl bg-gray-50 p-10 text-center" data-empty-catalog hidden><h2 class="text-2xl font-bold">No integrations in this catalog</h2></div></div></div></section>${intro.map((block, index) => renderBlock(block, page, index)).join('')}`;
  return pageShell(page, body);
}

function downloadPage(page) {
  const dialog = `<dialog class="platform-dialog" data-platform-dialog aria-labelledby="platform-dialog-title"><h2 id="platform-dialog-title" class="text-2xl font-bold" data-platform-title>Download</h2><p class="mt-3 text-gray-600">This stays in the local demo. Confirm to record it on this page. No store is opened.</p><div class="mt-6 flex flex-wrap gap-3"><button class="button-primary" type="button" data-platform-confirm>Confirm</button><button class="button-secondary" type="button" data-platform-close>Close</button></div><p class="mt-4 rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-800" tabindex="-1" role="status" data-platform-success hidden>Confirmed for <span data-platform-name></span>. Nothing left this site.</p></dialog>`;
  const usedAnchors = new Set();
  const groups = (page.groups || []).map(group => `<section id="${e(group.id)}" class="px-4 py-12"><div class="mx-auto max-w-7xl"><h2 class="text-3xl font-bold">${e(group.title)}</h2>${group.subtitle ? `<p class="mt-3 max-w-3xl text-lg text-gray-600">${e(group.subtitle)}</p>` : ''}<div class="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">${group.cards.map(card => {
    const platform = card.platform || card.title;
    const anchor = /ios/i.test(platform) ? 'ios' : /android/i.test(platform) ? 'android' : /desktop|windows|mac/i.test(platform) ? 'desktop' : /chrome/i.test(platform) ? 'chrome' : /outlook/i.test(platform) ? 'outlook' : '';
    const idAttr = anchor && !usedAnchors.has(anchor) ? (usedAnchors.add(anchor), ` id="${anchor}"`) : '';
    return `<article class="flex min-w-0 flex-col rounded-3xl border border-gray-200 p-6"${idAttr}><h3 class="text-2xl font-bold">${e(card.title)}</h3>${card.body ? `<p class="mt-3 text-gray-600">${e(textOf(card.body))}</p>` : ''}${card.bullets?.length ? `<ul class="mt-4 space-y-2 text-sm">${card.bullets.map(item => `<li class="flex gap-2"><i class="fa-solid fa-check mt-0.5 text-purple-700" aria-hidden="true"></i><span>${e(item)}</span></li>`).join('')}</ul>` : ''}${card.image ? `<img class="mt-4 max-h-56 w-full rounded-2xl object-contain" src="${e(card.image)}" alt="" loading="lazy">` : ''}<button class="button-primary mt-5" type="button" data-platform-open="${e(platform)}">Download</button></article>`;
  }).join('')}</div></div></section>`).join('');
  return pageShell(page, groups + dialog);
}

function renderMarketing(page) {
  if (page.kind === 'features') return featuresPage(page);
  if (page.kind === 'integrations') return integrationsPage(page);
  if (page.kind === 'download') return downloadPage(page);
  const body = (page.blocks || []).map((block, index) => renderBlock(block, page, index)).join('');
  const needsDemo = page.kind === 'demo' && !body.includes('id="demo-form"');
  return pageShell(page, body + (needsDemo ? demoForm() : ''));
}

module.exports = { renderMarketing };
