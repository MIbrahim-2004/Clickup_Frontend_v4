const fs = require('fs');
const path = require('path');
const { field } = require('./components');
const { addKnown } = require('./local-links');
const featureCatalog = require('../data/marketing/features');
const integrationCatalog = require('../data/marketing/integrations');
const { customers } = require('../data/collections');
const { press } = require('../data/company');

function e(value) {
  return String(value || '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function slugify(name) {
  return String(name || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function titleFrom(route) {
  const slug = route.split('/').filter(Boolean).pop();
  return slug.split('-').map(word => (word.length <= 3 ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1))).join(' ');
}

const featureBySlug = new Map();
for (const category of featureCatalog.categories || []) {
  for (const feature of category.features || []) {
    featureBySlug.set(slugify(feature.name), { ...feature, category: category.title });
  }
}
const FEATURE_ALIAS = {
  '2fa': 'two-factor-authentication-2fa',
  sso: 'single-sign-on-sso',
  wiki: 'wikis-as-brain-s-source-of-truth',
  'task-tags': 'tags',
  'task-priorities': 'priority',
  'task-checklists': 'checklists',
  'multiple-assignees': 'assignee',
  'custom-task-statuses': 'statuses',
  timesheets: 'timesheets',
  home: 'home-view'
};

const integrationCards = (integrationCatalog.blocks || []).filter(block => block.type === 'cards').flatMap(block => block.cards || []);
const integrationById = new Map(integrationCards.map(card => [card.id, card]));
const INTEGRATION_ALIAS = {
  'box-cloud-storage': 'box',
  'cloud-storage-google-drive': 'google-drive',
  'dropbox-cloud-storage': 'dropbox',
  'onedrive-cloud-storage': 'onedrive',
  'hangouts-chat': 'google-hangouts-chat',
  timedoctor: 'time-doctor',
  'easy-insight': 'easyinsight',
  'clickup-basecamp-project-management': 'basecamp',
  'clickup-monday-project-management': 'monday',
  'google-calendar-task-sync': 'sync-with-calendars',
  'google-calendar': 'google-calendar',
  zapier: 'zapier',
  zoominfo: 'zoominfo',
  'morgen-calendar': 'morgen'
};

function shell({ eyebrow, title, lead, sections, extra = '' }) {
  const blocks = (sections || []).map(section => `<section class="px-4 py-12"><div class="mx-auto max-w-4xl min-w-0"><h2 class="text-3xl font-bold">${e(section.heading)}</h2><p class="mt-4 text-lg leading-8 text-gray-700">${e(section.body)}</p></div></section>`).join('');
  return `<main id="main-content"><section class="overflow-hidden bg-gradient-to-b from-white via-blue-50 to-purple-50 px-4 py-16 sm:py-20"><div class="mx-auto max-w-4xl min-w-0"><p class="font-hand text-xl font-semibold text-purple-700">${e(eyebrow)}</p><h1 class="mt-3 text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">${e(title)}</h1><p class="mt-5 text-lg leading-8 text-gray-600">${e(lead)}</p><div class="mt-6 flex flex-wrap gap-3"><a class="button-primary" href="/signup/">Get started. It's free</a><a class="button-secondary" href="/on-demand-demo/">Get a demo</a></div></div></section>${blocks}${extra}{{cta}}</main>`;
}

function formBlock(prefix, title, subtitle, success) {
  const fields = [
    field({ id: `${prefix}-name`, label: 'Full name', autocomplete: 'name', placeholder: 'Ada Lovelace' }),
    field({ id: `${prefix}-email`, label: 'Work email', type: 'email', autocomplete: 'email', placeholder: 'ada@company.com' }),
    field({ id: `${prefix}-company`, label: 'Company', autocomplete: 'organization', placeholder: 'Company' }),
    field({ id: `${prefix}-message`, label: 'How can we help?', type: 'textarea', placeholder: 'Tell us what you want to see' })
  ].join('');
  return `<section class="px-4 py-16"><div class="mx-auto max-w-xl rounded-3xl border border-gray-200 bg-white p-6 sm:p-8"><h2 class="text-3xl font-bold">${e(title)}</h2><p class="mt-3 text-gray-600">${e(subtitle)}</p><form class="mt-6 space-y-4" data-demo-form>${fields}<button class="button-primary w-full" type="submit">Submit</button><div class="rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-800" role="status" tabindex="-1" data-form-success hidden>${e(success)}</div></form></div></section>`;
}

function featurePage(route) {
  const slug = route.split('/').filter(Boolean).pop();
  const match = featureBySlug.get(FEATURE_ALIAS[slug] || slug);
  const title = match ? match.name : titleFrom(route);
  const lead = match ? match.description : `${title} is a ClickUp feature you can open from the features directory, with its own statuses, owners, and views.`;
  return {
    title: `${title} | ClickUp`,
    description: lead,
    content: shell({
      eyebrow: match ? match.category : 'FEATURE',
      title,
      lead,
      sections: [
        { heading: `How ${title} fits the work`, body: match ? `${title} lives in ${match.surface || 'the workspace'}${match.plan ? ` and is marked ${match.plan}` : ''}. ${match.description}` : `Use ${title} on the task, doc, or view where that work already lives, instead of a separate tool.` },
        { heading: `What changes with ${title}`, body: match?.badge ? `${title} is marked ${match.badge}. Turn it on for the spaces that need it and leave the rest of the workspace alone.` : `Teams use ${title} to keep the next step, the owner, and the status on the same record.` }
      ],
      extra: `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/features/">Browse every feature</a></div></section>`
    })
  };
}

function teamPage(route) {
  const title = titleFrom(route);
  return {
    title: `ClickUp for ${title}`,
    description: `Plan, assign, and report ${title.toLowerCase()} work in ClickUp.`,
    content: shell({
      eyebrow: 'TEAMS',
      title: `ClickUp for ${title}`,
      lead: `${title} teams run requests, delivery, and reporting in one workspace, with views that match how that group already works.`,
      sections: [
        { heading: `${title} requests in one list`, body: `Capture incoming ${title.toLowerCase()} work as tasks with an owner, a due date, and the status your group already uses.` },
        { heading: `Views for ${title}`, body: `Switch that same list to Board, Calendar, or Gantt when the ${title.toLowerCase()} workflow needs a different picture. The tasks do not move.` },
        { heading: `Reporting for ${title}`, body: `Dashboards roll up workload and deadlines for ${title.toLowerCase()} without a separate spreadsheet.` }
      ],
      extra: `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/teams/">See all teams</a></div></section>`
    })
  };
}

function solutionPage(route) {
  const title = titleFrom(route).replace(/\bAI\b/, 'AI').replace(/\bSaaS\b/, 'SaaS').replace(/\bHVAC\b/, 'HVAC');
  const pretty = titleFrom(route);
  return {
    title: `${pretty} | ClickUp`,
    description: `Run ${pretty.toLowerCase()} in ClickUp with tasks, docs, and automations.`,
    content: shell({
      eyebrow: 'SOLUTIONS',
      title: pretty,
      lead: `${pretty} keeps the client work, the internal handoff, and the status in ClickUp so the team is not chasing updates across tools.`,
      sections: [
        { heading: `The ${pretty} workflow`, body: `Start from the request, assign the owner, and keep files, comments, and deadlines on that ${pretty.toLowerCase()} record.` },
        { heading: `Automations for ${pretty}`, body: `When a status changes, ClickUp can assign the next person, post an update, or set the following date for this ${pretty.toLowerCase()} process.` }
      ],
      extra: `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/teams/">Browse solutions</a></div></section>`
    })
  };
}

function integrationPage(route, card) {
  const title = card?.title || titleFrom(route);
  const body = card?.body || `Connect ${title} with tasks in ClickUp so updates stay on the work instead of in another inbox.`;
  const image = card?.image ? `<img class="mt-8 h-16 w-16 object-contain" src="${e(card.image)}" alt="">` : '';
  return {
    title: `${title} integration | ClickUp`,
    description: body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    content: shell({
      eyebrow: 'INTEGRATION',
      title: `${title} and ClickUp`,
      lead: body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      sections: [
        { heading: `What ${title} shares with a task`, body: `Comments, files, and status changes from ${title} can sit on the ClickUp task the team already uses.` },
        { heading: `Where to turn on ${title}`, body: `Open this integration from the directory, then connect it inside the workspace. This page does not call an outside service.` }
      ],
      extra: `<section class="px-4 pb-8"><div class="mx-auto max-w-4xl">${image}<p class="mt-6"><a class="font-bold text-purple-700" href="/integrations/">Back to all integrations</a></p></div></section>`
    })
  };
}

const GANTT = {
  'app-development': ['Discovery and scope', 'Design and architecture', 'Build', 'QA', 'Release'],
  'business-planning': ['Goals', 'Budget', 'Owners', 'Quarterly milestones', 'Review'],
  'design-projects': ['Brief', 'Concepts', 'Critique', 'Production', 'Handoff'],
  'event-planning': ['Venue', 'Program', 'Vendors', 'Run of show', 'Follow-up'],
  'it-department': ['Intake', 'Change window', 'Implementation', 'Validation', 'Close'],
  'marketing-campaign-plan': ['Brief', 'Channels', 'Creative', 'Launch', 'Report'],
  'product-launch': ['Positioning', 'Build', 'Enablement', 'Launch day', 'Retro'],
  'project-proposal': ['Research', 'Estimate', 'Review', 'Approval', 'Kickoff'],
  'software-development': ['Backlog', 'Sprint plan', 'Build', 'Release', 'Measure']
};

function ganttPage(route) {
  const slug = route.split('/').filter(Boolean).pop();
  const title = titleFrom(route);
  const phases = GANTT[slug] || ['Start', 'Build', 'Review'];
  const list = phases.map(phase => `<li class="rounded-2xl border border-gray-200 p-4"><h3 class="font-bold">${e(phase)}</h3><p class="mt-1 text-sm text-gray-600">A row on the ${e(title)} Gantt, with a start, a finish, and the owner.</p></li>`).join('');
  return {
    title: `${title} Gantt template | ClickUp`,
    description: `A Gantt template for ${title.toLowerCase()} with phases, owners, and dates.`,
    content: shell({
      eyebrow: 'GANTT TEMPLATE',
      title: `${title} Gantt template`,
      lead: `Lay out ${title.toLowerCase()} as phases on a Gantt chart, with dependencies between the rows.`,
      sections: [],
      extra: `<section class="px-4 py-12"><div class="mx-auto max-w-4xl"><h2 class="text-3xl font-bold">Phases in this template</h2><ul class="mt-6 grid gap-3">${list}</ul><button class="button-primary mt-8" type="button" data-template-apply aria-controls="template-applied-${e(slug)}">Use this template</button><p id="template-applied-${e(slug)}" class="mt-4 rounded-xl bg-green-50 p-4 font-semibold text-green-800" role="status" tabindex="-1" hidden>This template is ready in the local preview. Open Gantt view to place the phases on dates.</p><p class="mt-6"><a class="font-bold text-purple-700" href="/templates/">Back to templates</a></p></div></section>`
    })
  };
}

function contactPage(route, title, lead) {
  const prefix = route.split('/').filter(Boolean).pop();
  return {
    title: `${title} | ClickUp`,
    description: lead,
    content: `<main id="main-content"><section class="bg-gradient-to-b from-white via-blue-50 to-purple-50 px-4 py-16"><div class="mx-auto max-w-3xl"><p class="font-hand text-xl font-semibold text-purple-700">CONTACT</p><h1 class="mt-3 text-4xl font-bold sm:text-6xl">${e(title)}</h1><p class="mt-5 text-lg text-gray-600">${e(lead)}</p></div></section>${formBlock(prefix, title, 'The form stays on this page.', 'Thanks. This request is recorded on the page. Nobody was contacted.')}</main>`
  };
}

function simple(route, eyebrow, title, lead, sections, extra) {
  return { title: `${title} | ClickUp`, description: lead, content: shell({ eyebrow, title, lead, sections, extra }) };
}

const STATIC = {
  '/customers/all': null,
  '/ai': simple('/ai', 'AI', 'ClickUp AI, by product', 'Start from the AI product you need. Each one is its own page, with its own workflow.', [
    { heading: 'Brain²', body: 'Company context, answers, and actions across tasks, docs, and chat.' },
    { heading: 'Agents', body: 'Super Agents, ambient agents, cloud agents, and subagents each have a page under Brain.' }
  ], `<section class="px-4 pb-16"><ul class="mx-auto grid max-w-4xl gap-3 sm:grid-cols-2">${['/brain/', '/brain/agents/', '/brain/ai-notetaker/', '/brain/enterprise-search/', '/brain/creative-studio/', '/brain/workflows/'].map(href => `<li><a class="block rounded-2xl border border-gray-200 p-4 font-bold hover:border-purple-500" href="${href}">${e(titleFrom(href))}</a></li>`).join('')}</ul></section>`),
  '/news': null,
  '/faqs': simple('/faqs', 'FAQS', 'Frequently asked questions', 'Answers about the free plan, demos, and where work lives in ClickUp.', [
    { heading: 'Is there a free plan?', body: 'Yes. Get started free, with no credit card, from the sign-up page.' },
    { heading: 'Can I see a demo?', body: 'Open Get a Demo. The form confirms on that page.' },
    { heading: 'Where do I start?', body: 'The features directory lists every product area. Teams and solutions group those features by the work.' }
  ]),
  '/guides': simple('/guides', 'GUIDES', 'Guides', 'Playbooks and reports live in the guides library.', [
    { heading: 'Guides and reports', body: 'Open the guides library for the full set of playbooks.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="button-primary" href="/general-resources/guides-and-reports/">Open guides and reports</a></div></section>`),
  '/startup-program': simple('/startup-program', 'STARTUPS', 'ClickUp for startups', 'Startups get the same workspace, with a path to startup pricing.', [
    { heading: 'What you set up first', body: 'A space for the product, a list for the backlog, and docs for the decisions the team keeps repeating.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/teams/startup/">Startup teams page</a></div></section>`),
  '/chrome-extension': simple('/chrome-extension', 'DOWNLOAD', 'ClickUp Chrome extension', 'Save a page or create a task without leaving the browser tab.', [
    { heading: 'What it does', body: 'Clip a page into a task, with the link attached, and assign it from the browser.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="button-primary" href="/download/#chrome">Get the extension</a></div></section>`),
  '/onboarding': simple('/onboarding', 'ONBOARDING', 'Onboarding', 'Set up the workspace, invite the team, and move the first list in.', [
    { heading: 'First session', body: 'Create a space, add the people who own the work, and import or type the first tasks.' }
  ]),
  '/team-onboarding': simple('/team-onboarding', 'ONBOARDING', 'Team onboarding', 'Bring a team into an existing workspace with the views and permissions they need.', [
    { heading: 'Invite and assign', body: 'Invite people, give them a home list, and assign the tasks that were waiting on a name.' }
  ]),
  '/clickapps': simple('/clickapps', 'CLICKAPPS', 'ClickApps', 'Turn extra capabilities on per space: time tracking, sprints, priorities, tags, and more.', [
    { heading: 'Turn on only what you need', body: 'Each ClickApp is optional. Enable it for the space that uses it.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/features/">See the feature directory</a></div></section>`),
  '/about/zeb-evans': simple('/about/zeb-evans', 'ABOUT', 'Zeb Evans', 'Zeb Evans is the founder and CEO of ClickUp.', [
    { heading: 'Company', body: 'The company story, the product, and the team live on the About page.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/about/">About ClickUp</a></div></section>`),
  '/about/gaurav-agarwal': simple('/about/gaurav-agarwal', 'ABOUT', 'Gaurav Agarwal', 'Gaurav Agarwal is part of the ClickUp leadership team.', [
    { heading: 'Company', body: 'Read the company story on the About page and open roles on Careers.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl flex gap-4"><a class="font-bold text-purple-700" href="/about/">About ClickUp</a><a class="font-bold text-purple-700" href="/careers/">Careers</a></div></section>`),
  '/accessibility': simple('/accessibility', 'ACCESSIBILITY', 'Accessibility', 'Pages use semantic headings, visible focus, and controls that work from the keyboard.', [
    { heading: 'On this site', body: 'Menus, drawers, tabs, accordions, and forms are operable without a pointer. The accessibility statement has the longer note.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/terms/accessibility/">Accessibility statement</a></div></section>`),
  '/agency-resources': simple('/agency-resources', 'RESOURCES', 'Agency resources', 'Templates, client views, and the agency solution for service teams.', [
    { heading: 'Start here', body: 'Use the agency solution for client work and the template gallery for a ready-made setup.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto flex max-w-4xl gap-4"><a class="font-bold text-purple-700" href="/solutions/agency-management/">Agency management</a><a class="font-bold text-purple-700" href="/templates/">Templates</a></div></section>`),
  '/brand/trademark-guidelines': simple('/brand/trademark-guidelines', 'BRAND', 'Trademark guidelines', 'Use the ClickUp name and logo as shown in the brand assets.', [
    { heading: 'Assets', body: 'Download marks and read the usage notes on the brand page.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/brand/">Brand assets</a></div></section>`),
  '/clickup-experts': simple('/clickup-experts', 'PARTNERS', 'ClickUp experts', 'Find a partner who implements ClickUp for a team.', [
    { heading: 'Directory', body: 'The partner directory lists consultants and solution partners.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/partners/">Partner directory</a></div></section>`),
  '/clickup-inspiration': simple('/clickup-inspiration', 'CUSTOMERS', 'Inspiration', 'Customer stories show how teams replaced a stack of tools.', [
    { heading: 'Stories', body: 'Open a customer story for the workflow, the quote, and the result.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/customers/">Customer stories</a></div></section>`),
  '/events/levelup': simple('/events/levelup', 'EVENTS', 'LevelUp', 'LevelUp is a ClickUp community event. Sessions and replays are listed with the other events.', [
    { heading: 'Other events', body: 'The events page lists live sessions and community programs.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/events/">All events</a></div></section>`),
  '/global-trade-compliance': simple('/global-trade-compliance', 'LEGAL', 'Global trade compliance', 'Trade and compliance notes sit with the other legal pages.', [
    { heading: 'Related', body: 'Security, privacy, and terms are linked from the footer.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/security/">Security</a></div></section>`),
  '/newsletter': null,
  '/partners/channel': simple('/partners/channel', 'PARTNERS', 'Channel partners', 'Channel partners resell and implement ClickUp.', [
    { heading: 'Apply', body: 'Tell the partnerships team what you sell and who you serve. The form confirms on this page.' }
  ], formBlock('channel', 'Become a channel partner', 'Share your company and focus.', 'Thanks. This partner request is saved on the page.')),
  '/press/100-million-series-b': simple('/press/100-million-series-b', 'PRESS', '$100 million Series B', 'Coverage of the ClickUp Series B round lives with the rest of the press library.', [
    { heading: 'Press library', body: 'More stories are on the press page.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/press/">All press</a></div></section>`),
  '/reviews/fans': simple('/reviews/fans', 'REVIEWS', 'Fans', 'Stories from people who use ClickUp every day.', [
    { heading: 'Reviews', body: 'The reviews page collects ratings and longer stories.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/reviews/">All reviews</a></div></section>`),
  '/security': simple('/security', 'SECURITY', 'Security', 'ClickUp publishes SOC 2, ISO 27001, GDPR, and HIPAA notes with the product.', [
    { heading: 'Advisories and disclosures', body: 'Security advisories and the disclosure program each have a page.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto flex max-w-4xl flex-wrap gap-4"><a class="font-bold text-purple-700" href="/security/SecurityAdvisory/">Security advisories</a><a class="font-bold text-purple-700" href="/security/disclosures/">Disclosures</a><a class="font-bold text-purple-700" href="/vulnerability-disclosure/">Report a vulnerability</a></div></section>`),
  '/security/SecurityAdvisory': simple('/security/SecurityAdvisory', 'SECURITY', 'Security advisories', 'Advisories describe a fixed or in-progress security issue and the product area it affects.', [
    { heading: 'Current list', body: 'There are no open advisories published on this page. Check back with the security overview.' }
  ]),
  '/security/disclosures': simple('/security/disclosures', 'SECURITY', 'Security disclosures', 'Disclosures record issues that were reported and addressed.', [
    { heading: 'How to report', body: 'Use the vulnerability disclosure form. It confirms on the page.' }
  ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/vulnerability-disclosure/">Report a vulnerability</a></div></section>`),
  '/vulnerability-disclosure': null
};

const LANDING_COPY = {
  '/asana-project-management': ['Asana project management', 'Move boards, lists, and owners into ClickUp without losing the project.'],
  '/clickup-meetings': ['Meetings', 'Keep the agenda, the notes, and the tasks from a meeting on one page.'],
  '/completely-customizable': ['Completely customizable', 'Fields, statuses, and views change per space so the tool matches the work.'],
  '/consultants': ['Consultants', 'Run client work, retainers, and delivery in one workspace.'],
  '/favorites': ['Favorites', 'Pin the lists, docs, and views you open every day.'],
  '/github-and-clickup': ['GitHub and ClickUp', 'Pull requests and commits can sit on the task they belong to.'],
  '/intuitively-customizable': ['Intuitively customizable', 'Change a status, a field, or a view from the screen you are already on.'],
  '/manage-your-notifications': ['Notifications', 'Choose what reaches Inbox, email, and mobile.'],
  '/online-to-do-list': ['Online to-do list', 'A list with assignees, dates, and priorities, free to start.'],
  '/product-management-guide': ['Product management guide', 'A path through roadmaps, specs, and launch tasks.'],
  '/product-planning': ['Product planning', 'Keep the roadmap, the specs, and the sprint on the same work items.'],
  '/spaces': ['Spaces', 'Spaces group the lists, docs, and people for one team or one product.'],
  '/sso': ['Single sign-on', 'Enterprise workspaces can require SSO for every member.'],
  '/station-all-in-one-app': ['Station', 'Station brings the apps a person uses into one desktop view, next to ClickUp.'],
  '/team-and-personal-views': ['Team and personal views', 'Share a view with the team or keep a personal one that only you see.'],
  '/zapier': ['Zapier', 'Send a task to another tool, or create a task when something happens elsewhere.']
};

function customersAll() {
  const cards = customers.map(item => `<li><a class="block rounded-2xl border border-gray-200 p-5 hover:border-purple-500" href="${e(item.href)}"><h2 class="text-xl font-bold">${e(item.title)}</h2><p class="mt-2 text-sm text-gray-600">${e(item.description || '')}</p></a></li>`).join('');
  return simple('/customers/all', 'CUSTOMERS', 'All customer stories', 'Every customer story in this library.', [], `<section class="px-4 pb-16"><ul class="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2">${cards}</ul></section>`);
}

function newsPage() {
  const items = (press || []).map(item => `<li class="rounded-2xl border border-gray-200 p-5"><h2 class="text-xl font-bold">${e(item.title)}</h2><p class="mt-2 text-sm text-gray-600">${e(item.description || '')}</p><a class="mt-3 inline-block font-bold text-purple-700" href="/press/">Read in press</a></li>`).join('');
  return simple('/news', 'NEWS', 'News', 'Press stories and product news.', [], `<section class="px-4 pb-16"><ul class="mx-auto grid max-w-6xl gap-4">${items}</ul></section>`);
}

function newsletterPage() {
  return {
    title: 'Newsletter | ClickUp',
    description: 'Get product notes in your inbox. The form confirms on this page.',
    content: `<main id="main-content"><section class="bg-gradient-to-b from-white via-blue-50 to-purple-50 px-4 py-16"><div class="mx-auto max-w-xl"><h1 class="text-4xl font-bold sm:text-6xl">Newsletter</h1><p class="mt-4 text-lg text-gray-600">Product notes and the occasional story. This form does not send email.</p>${formBlock('newsletter', 'Subscribe', 'Use the email you want the notes sent to.', 'You are on the list in this preview. No email was sent.')}</div></section></main>`
  };
}

function vulnerabilityPage() {
  return {
    title: 'Vulnerability disclosure | ClickUp',
    description: 'Report a security issue. The form confirms on this page.',
    content: `<main id="main-content"><section class="px-4 py-16"><div class="mx-auto max-w-xl"><h1 class="text-4xl font-bold">Report a vulnerability</h1><p class="mt-4 text-gray-600">Describe the issue, the product area, and how to reproduce it.</p>${formBlock('vuln', 'Disclosure', 'Include enough detail to reproduce the issue.', 'Thanks. This report is saved on the page for the local preview.')}</div></section></main>`
  };
}

function pages() {
  const list = [];
  const push = (route, page) => list.push({ route: route.endsWith('/') ? route : `${route}/`, ...page });

  for (const route of Object.keys(STATIC)) {
    if (route === '/customers/all') push(route, customersAll());
    else if (route === '/news') push(route, newsPage());
    else if (route === '/newsletter') push(route, newsletterPage());
    else if (route === '/vulnerability-disclosure') push(route, vulnerabilityPage());
    else if (STATIC[route]) push(route, STATIC[route]);
  }

  const features = `2fa ai-task-manager assign-comments calendar-view canvas checklist-templates collaboration-detection content-calendar custom-task-statuses custom-task-types dates-and-times dependencies email-project-management feed free-project-management-software home hotkeys-shortcuts map-view milestones multi-task-toolbar multiple-assignees process-mapping recurring-tasks reminders slash-commands sop-management table-view task-checklists task-priorities task-tags task-templates task-tray teams-hub time-estimates timesheets wiki`.split(' ');
  features.forEach(slug => push(`/features/${slug}`, featurePage(`/features/${slug}`)));
  push('/features/docs/technical-documentation-templates', featurePage('/features/docs/technical-documentation-templates'));
  push('/features/sso', featurePage('/features/sso'));

  const teams = `aba-practice-operations accounting agile crm customer-service events finance freelancers getting-started media resource-management student website-management`.split(' ');
  teams.forEach(slug => push(`/teams/${slug}`, teamPage(`/teams/${slug}`)));

  const solutions = `agency-management ai-agent-builder capacity-planning client-communication client-project-management coaching-business-software construction-project-management document-collaboration event-planning-software feedback-management habit-tracking hvac-software lawn-care-software nonprofit-project-management project-budget-management project-management-for-ai-teams real-estate-project-management restaurant-management-software saas-project-management strategic-planning technical-debt-management web-development-agency-software workflow-management`.split(' ');
  solutions.forEach(slug => push(`/solutions/${slug}`, solutionPage(`/solutions/${slug}`)));

  for (const card of integrationCards) push(`/integrations/${card.id}`, integrationPage(`/integrations/${card.id}`, card));
  for (const [slug, id] of Object.entries(INTEGRATION_ALIAS)) push(`/integrations/${slug}`, integrationPage(`/integrations/${slug}`, integrationById.get(id)));
  for (const slug of 'codegen gmail google-task-management podio sharpspring simpletext wunderlist ziflow'.split(' ')) {
    push(`/integrations/${slug}`, integrationPage(`/integrations/${slug}`, integrationById.get(slug)));
  }

  for (const slug of Object.keys(GANTT)) push(`/templates/gantt-charts/${slug}`, ganttPage(`/templates/gantt-charts/${slug}`));

  for (const [route, copy] of Object.entries(LANDING_COPY)) {
    push(route, simple(route, 'PRODUCT', copy[0], copy[1], [
      { heading: `Using ${copy[0]}`, body: copy[1] },
      { heading: 'Next step', body: 'Create a workspace or open the feature directory to see the rest of the product.' }
    ], `<section class="px-4 pb-16"><div class="mx-auto max-w-4xl"><a class="font-bold text-purple-700" href="/features/">Feature directory</a></div></section>`));
  }

  const contacts = [
    ['/contact/contact-sales-ai', 'Talk to sales about AI', 'Tell us which AI product you want to see.'],
    ['/contact/contact-sales-demo', 'Book a sales demo', 'Share the workflow you want the demo to cover.'],
    ['/contact/request-demo', 'Request a demo', 'Ask for a walkthrough of the workspace.'],
    ['/contact/schedule-demo', 'Schedule a demo', 'Pick the topics and we will confirm on this page.'],
    ['/contact/dataresidency', 'Data residency', 'Tell us where the workspace data needs to live.']
  ];
  contacts.forEach(([route, title, lead]) => push(route, contactPage(route, title, lead)));
  return list;
}

function registerGapRoutes() {
  for (const page of pages()) addKnown(page.route);
}

function writeGapPages(renderPage, dist) {
  for (const page of pages()) {
    const destination = path.join(dist, page.route, 'index.html');
    if (fs.existsSync(destination)) continue;
    renderPage({ route: page.route, title: page.title, description: page.description, content: page.content });
  }
  const templatesFile = path.join(dist, 'templates', 'index.html');
  if (fs.existsSync(templatesFile)) {
    let html = fs.readFileSync(templatesFile, 'utf8');
    if (!html.includes('gantt-template-gallery')) {
      const cards = Object.keys(GANTT).map(slug => `<li><a class="block rounded-2xl border border-gray-200 p-5 hover:border-purple-500" href="/templates/gantt-charts/${slug}/"><h3 class="text-xl font-bold">${e(titleFrom(slug))} Gantt</h3><p class="mt-2 text-sm text-gray-600">Phases, owners, and dates for ${e(titleFrom(slug).toLowerCase())}.</p></a></li>`).join('');
      const section = `<section id="gantt-template-gallery" class="px-4 py-14"><div class="mx-auto max-w-7xl"><h2 class="text-3xl font-bold">Gantt chart templates</h2><ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${cards}</ul></div></section>`;
      html = html.replace('</main>', `${section}</main>`);
      fs.writeFileSync(templatesFile, html);
    }
  }
}

module.exports = { registerGapRoutes, writeGapPages };
