const fs = require('fs');
const path = require('path');
const { toLocal, scrubText } = require('../src/templates/local-links');

const root = path.resolve(__dirname, '..');
const downloadDir = path.join(root, 'downloaded_pages');
const outDir = path.join(root, 'src/data/marketing');
const assetRoot = path.join(root, 'src/assets/marketing');

const PAGES = [
  ['ClickUp™ Product Features.html', '/features/', 'features', 'features'],
  ['ClickUp™ _ Integrations.html', '/integrations/', 'integrations', 'integrations'],
  ['Download ClickUp™ for Mac, Windows, iOS & Android.html', '/download/', 'download', 'download'],
  ['ClickUp™ Tutorial Videos for Beginners to Advanced Users.html', '/on-demand-demo/', 'demo', 'demo'],
  ['Project Management Solutions for Every Team _ ClickUp™.html', '/teams/', 'teams', 'teams'],
  ['ClickUp™ for Project Management Solutions.html', '/teams/project-management/', 'project-management', 'long'],
  ['Software Team Project Management Software by ClickUp™.html', '/teams/software/', 'software', 'long'],
  ['Operations Management Software _ ClickUp.html', '/teams/operations/', 'operations', 'agent'],
  ['The all-in-one solution for IT & PMO _ ClickUp™.html', '/teams/it-pmo/', 'it-pmo', 'long'],
  ['Marketing Project Management Software by ClickUp™.html', '/teams/marketing/', 'marketing', 'agent'],
  ['Build and manage your dream team with ClickUp™.html', '/teams/human-resources/', 'human-resources', 'long'],
  ['ClickUp for Sales Teams _ Manage Deals, Pipeline & Proposals.html', '/teams/sales/', 'sales', 'agent'],
  ['ClickUp Enterprise_ AI That Works Across Your Enterprise _ ClickUp.html', '/plans/enterprise/', 'enterprise', 'enterprise'],
  ['Startup Project Management Software by ClickUp™.html', '/teams/startup/', 'startup', 'long'],
  ['Small Business Suite_ All-in-One AI Workspace _ ClickUp.html', '/companies/small-business-suite/', 'small-business', 'suite'],
  ['Non Profit Project Management Software by ClickUp™.html', '/teams/non-profit/', 'non-profit', 'long']
];

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'svg', 'noscript']);
const SKIP_TESTID = new Set(['cu-navigation', 'bottom-navigation', 'bottom-navigation-nav', 'footer', 'cu-sign-up-overlay', 'cu-contact-sales-modal', 'cu-consent-banner', 'local-feature-flag-override', 'container-query-polyfill']);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', trade: '™', reg: '®', copy: '©', bull: '•' };

function decode(value = '') {
  return String(value).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    if (entity[0] === '#') {
      const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[entity.toLowerCase()] || match;
  });
}

function parseHtml(html) {
  const root = { type: 'element', tag: 'root', attrs: {}, children: [] };
  const stack = [root];
  let i = 0;
  const n = html.length;
  while (i < n) {
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4);
      i = end < 0 ? n : end + 3;
      continue;
    }
    if (html[i] === '<') {
      if (html.startsWith('<!', i)) {
        const end = html.indexOf('>', i + 2);
        i = end < 0 ? n : end + 1;
        continue;
      }
      const close = html[i + 1] === '/';
      const start = close ? i + 2 : i + 1;
      const nameMatch = /^([a-zA-Z][\w:-]*)/.exec(html.slice(start));
      if (!nameMatch) { i += 1; continue; }
      const tag = nameMatch[1].toLowerCase();
      let j = start + nameMatch[1].length;
      const attrs = {};
      while (j < n && html[j] !== '>') {
        if (html[j] === '/' && html[j + 1] === '>') break;
        if (/\s/.test(html[j])) { j += 1; continue; }
        const attr = /^([^\s=/>]+)/.exec(html.slice(j));
        if (!attr) { j += 1; continue; }
        j += attr[1].length;
        let value = '';
        if (html[j] === '=') {
          j += 1;
          if (html[j] === '"' || html[j] === "'") {
            const quote = html[j];
            const end = html.indexOf(quote, j + 1);
            value = end < 0 ? '' : html.slice(j + 1, end);
            j = end < 0 ? n : end + 1;
          } else {
            const unquoted = /^[^\s>]+/.exec(html.slice(j));
            value = unquoted ? unquoted[0] : '';
            j += value.length;
          }
        }
        attrs[attr[1].toLowerCase()] = decode(value);
      }
      const self = html[j] === '/' || VOID.has(tag);
      if (html[j] === '/') j += 1;
      if (html[j] === '>') j += 1;
      i = j;
      if (close) {
        while (stack.length > 1 && stack[stack.length - 1].tag !== tag) stack.pop();
        if (stack.length > 1) stack.pop();
        continue;
      }
      if (RAW.has(tag)) {
        const end = html.toLowerCase().indexOf(`</${tag}`, i);
        i = end < 0 ? n : html.indexOf('>', end) + 1;
        continue;
      }
      const node = { type: 'element', tag, attrs, children: [] };
      stack[stack.length - 1].children.push(node);
      if (!self) stack.push(node);
      continue;
    }
    const next = html.indexOf('<', i);
    const text = html.slice(i, next < 0 ? n : next);
    if (text.trim()) stack[stack.length - 1].children.push({ type: 'text', text });
    i = next < 0 ? n : next;
  }
  return root;
}

function attr(el, name) { return el && el.attrs ? el.attrs[name] || '' : ''; }
function className(el) { return attr(el, 'class'); }
function hasClass(el, part) { return className(el).includes(part); }
function slugify(value) {
  return String(value || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
}

function plain(el) {
  if (!el) return '';
  if (el.type === 'text') return decode(el.text);
  if (!el.children) return '';
  return el.children.map(plain).join(' ').replace(/\s+/g, ' ').trim();
}

function findAll(el, pred, acc = []) {
  if (!el || el.type !== 'element') return acc;
  if (pred(el)) acc.push(el);
  for (const child of el.children || []) if (child.type === 'element') findAll(child, pred, acc);
  return acc;
}
function findFirst(el, pred) { return findAll(el, pred)[0] || null; }
function direct(el, pred) { return (el.children || []).filter(child => child.type === 'element' && pred(child)); }

let pageCtx = null;

function localizeImage(src) {
  if (!src || src.startsWith('data:')) return '';
  let base = src;
  try {
    if (/^https?:/i.test(src)) base = decodeURIComponent(new URL(src).pathname.split('/').pop() || '');
    else base = decodeURIComponent(src.split('?')[0].split('/').pop() || '');
  } catch { return ''; }
  if (!base || !/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(base)) return '';
  const from = path.join(pageCtx.filesDir, base);
  if (!fs.existsSync(from)) return '';
  const safe = base.replace(/[^\w.\-]+/g, '_');
  const destDir = path.join(assetRoot, pageCtx.slug);
  fs.mkdirSync(destDir, { recursive: true });
  const dest = path.join(destDir, safe);
  if (!fs.existsSync(dest)) fs.copyFileSync(from, dest);
  return `/assets/marketing/${pageCtx.slug}/${safe}`;
}

function rich(el) {
  if (!el) return '';
  let out = '';
  for (const child of el.children || []) {
    if (child.type === 'text') out += decode(child.text).replace(/\s+/g, ' ');
    else if (child.tag === 'br') out += '<br>';
    else if (child.tag === 'strong' || child.tag === 'b') out += `<strong>${rich(child)}</strong>`;
    else if (child.tag === 'em' || child.tag === 'i') out += `<em>${rich(child)}</em>`;
    else if (child.tag === 'a') out += `<a href="${toLocal(attr(child, 'href'))}">${rich(child)}</a>`;
    else if (child.tag === 'ul' || child.tag === 'ol') {
      const items = direct(child, node => node.tag === 'li').map(item => `<li>${rich(item)}</li>`).join('');
      out += items ? `<ul>${items}</ul>` : rich(child);
    } else if (child.tag === 'p') out += `<p>${rich(child)}</p>`;
    else out += rich(child);
  }
  return out.replace(/\s+/g, ' ').replace(/ >/g, '>').trim();
}

function firstHeading(el, level) {
  const node = findFirst(el, node => node.tag === level);
  return plain(node);
}
function paragraphs(el) {
  return findAll(el, node => node.tag === 'p').map(rich).filter(Boolean);
}
function firstImage(el) {
  const image = findAll(el, node => node.tag === 'img').map(node => localizeImage(attr(node, 'src'))).find(Boolean);
  return image || '';
}
function listItems(el) {
  return direct(el, node => node.tag === 'ul' || node.tag === 'ol').flatMap(list => direct(list, node => node.tag === 'li').map(rich).filter(Boolean));
}

function cardRoot(heading) {
  let el = heading;
  while (el.parent && el.parent.tag !== 'root' && el.parent.tag !== 'body') {
    const headings = findAll(el.parent, node => node.tag === 'h3' || node.tag === 'h4');
    const sections = findAll(el.parent, node => node.tag === 'h2');
    if (headings.length > 1 || sections.length > 0) break;
    el = el.parent;
  }
  return el;
}

function sourcePathOf(href) {
  if (!href) return '';
  try {
    const path = href.startsWith('/') ? href : new URL(href, 'https://clickup.com').pathname;
    return path.split(/[?#]/)[0];
  } catch { return ''; }
}

function imageFor(heading) {
  let node = heading;
  while (node) {
    const headings = findAll(node, item => item.tag === 'h3' || item.tag === 'h4');
    if (headings.length > 1) break;
    const src = findAll(node, item => item.tag === 'img').map(item => localizeImage(attr(item, 'src'))).find(Boolean);
    if (src) return src;
    node = node.parent;
  }
  return '';
}

function describedText(el) {
  const nodes = findAll(el, node => node.tag === 'p' || attr(node, 'data-testid') === 'ui-markdown' || /description|subtext|quote|statDescription|cardBody/i.test(className(node)));
  const texts = [];
  for (const node of nodes) {
    const text = rich(node);
    if (text && !texts.includes(text)) texts.push(text);
  }
  return texts;
}

function cardFrom(el, heading) {
  const title = plain(heading);
  const bullets = [...new Set(findAll(el, node => node.tag === 'li').map(rich).filter(Boolean))];
  const link = findFirst(el, node => node.tag === 'a' && attr(node, 'href'));
  const rawHref = link ? attr(link, 'href') : '';
  const body = describedText(el).filter(text => !text.includes(`>${title}<`) && text.replace(/<[^>]+>/g, '').trim() !== title).slice(0, 3).join(' ');
  return {
    title,
    body,
    bullets: bullets.slice(0, 8),
    href: rawHref ? toLocal(rawHref) : '',
    sourcePath: sourcePathOf(rawHref),
    image: imageFor(heading),
    imageAlt: title,
    badge: ''
  };
}

function collectCards(el) {
  const headings = findAll(el, node => node.tag === 'h3' || node.tag === 'h4');
  const seen = new Set();
  const cards = [];
  for (const heading of headings) {
    const card = cardRoot(heading);
    if (seen.has(card)) continue;
    seen.add(card);
    const item = cardFrom(card, heading);
    if (item.title) cards.push(item);
  }
  return cards;
}

function buttonsOf(el) {
  return findAll(el, node => (node.tag === 'a' || node.tag === 'button') && plain(node)).slice(0, 4).map(node => ({
    label: plain(node).replace(/\s+/g, ' ').trim(),
    href: node.tag === 'a' ? toLocal(attr(node, 'href')) : '/signup/'
  })).filter(item => item.label && item.label.length < 80);
}

function shouldSkip(el) {
  if (SKIP_TESTID.has(attr(el, 'data-testid'))) return true;
  const marker = `${className(el)} ${attr(el, 'id')}`;
  if (/onetrust|ot-sdk|ot-pc|cookie-law/i.test(marker)) return true;
  if (el.tag === 'nav' || el.tag === 'footer') return true;
  return false;
}

function heroBlock(el) {
  const title = firstHeading(el, 'h1');
  const paras = describedText(el).map(text => text.replace(/<[^>]+>/g, '')).filter(text => text && text !== title);
  const reviews = findAll(el, node => /review|star|trusted/i.test(`${className(node)} ${attr(node, 'alt')} ${plain(node).slice(0, 80)}`)).map(plain).find(text => text && text.length < 180 && /review|star|trusted|g2|capterra/i.test(text)) || '';
  return {
    type: 'hero',
    title,
    subtitle: paras[0] || '',
    note: paras.find(text => /free forever|credit card|no signup/i.test(text)) || '',
    reviews,
    image: firstImage(el),
    buttons: buttonsOf(el)
  };
}

function compareBlock(el) {
  return { type: 'compare', title: firstHeading(el, 'h2'), subtitle: paragraphs(el)[0] || '', columns: collectCards(el).slice(0, 2).map(card => ({ title: card.title, bullets: card.bullets.length ? card.bullets : [card.body].filter(Boolean) })) };
}

function quoteItems(el) {
  const bodies = findAll(el, node => node.tag === 'blockquote' || /(?:^|\s)_quote_|cardBody_/i.test(className(node)));
  const seen = new Set();
  const items = [];
  for (const body of bodies) {
    const quote = plain(body);
    if (!quote || seen.has(quote)) continue;
    seen.add(quote);
    let scope = body.parent;
    const name = plain(findFirst(scope, node => /name|author|person/i.test(className(node)) && node !== body)) || '';
    items.push({ quote, name, role: '' });
  }
  return items;
}

function cardsBlock(el) {
  const title = firstHeading(el, 'h2');
  const cards = collectCards(el).filter(card => card.title && card.title !== title);
  const quotes = quoteItems(el);
  if (!cards.length && quotes.length) return { type: 'quotes', title, items: quotes.slice(0, 6) };
  return { type: 'cards', title, subtitle: describedText(el).map(text => text.replace(/<[^>]+>/g, '')).find(text => text && text !== title) || '', cards };
}

function splitBlock(el) {
  const title = firstHeading(el, 'h2') || firstHeading(el, 'h3');
  const cards = collectCards(el).filter(card => card.title !== title);
  const blurbs = describedText(el).map(text => text.replace(/<[^>]+>/g, '')).filter(text => text && text !== title);
  const bullets = [...new Set(findAll(el, node => node.tag === 'li').map(rich).filter(Boolean))].slice(0, 8);
  if (cards.length > 1) return { type: 'cards', title, subtitle: blurbs[0] || '', cards };
  return {
    type: 'split',
    title,
    subtitle: blurbs[0] || cards[0]?.body || '',
    paragraphs: blurbs.slice(1, 3),
    bullets: bullets.length ? bullets : cards[0]?.bullets || [],
    image: firstImage(el) || cards[0]?.image || '',
    href: (findFirst(el, node => node.tag === 'a' && attr(node, 'href')) ? toLocal(attr(findFirst(el, node => node.tag === 'a' && attr(node, 'href')), 'href')) : ''),
    cards
  };
}

function logoBlock(el) {
  const title = firstHeading(el, 'h2') || firstHeading(el, 'h3');
  const logos = [];
  const seen = new Set();
  for (const image of findAll(el, node => node.tag === 'img')) {
    const src = localizeImage(attr(image, 'src'));
    if (!src || seen.has(src)) continue;
    seen.add(src);
    logos.push({ src, alt: attr(image, 'alt') || 'Customer logo' });
  }
  if (title && (paragraphs(el).length || /discount|non-profit|working/i.test(title))) {
    return { type: 'cta', title, subtitle: paragraphs(el)[0] || '', buttons: buttonsOf(el), image: logos[0]?.src || '' };
  }
  return { type: 'logos', title: title || 'Trusted by teams', logos: logos.slice(0, 16) };
}

function quoteBlock(el) {
  const names = findAll(el, node => /cardTitleName|quoteName|author/i.test(className(node)));
  const items = [];
  const seen = new Set();
  for (const name of names) {
    let card = name.parent;
    while (card && findAll(card, node => /cardTitleName/.test(className(node))).length < 2) {
      if (findAll(card, node => /cardBody/.test(className(node))).length) break;
      card = card.parent;
    }
    const quote = plain(findFirst(card, node => /cardBody/.test(className(node)))) || '';
    const person = plain(name);
    const key = `${person}|${quote}`;
    if (!person || !quote || seen.has(key)) continue;
    seen.add(key);
    items.push({ name: person, quote, role: plain(findFirst(card, node => /position|role/i.test(className(node)))) });
  }
  if (!items.length) {
    for (const card of collectCards(el)) {
      if (card.body) items.push({ name: card.title, quote: card.body.replace(/<[^>]+>/g, ''), role: '' });
    }
  }
  return { type: 'quotes', title: firstHeading(el, 'h2') || 'Teams on ClickUp', items: items.slice(0, 12) };
}

function statBlock(el) {
  const cards = collectCards(el);
  return { type: 'stats', title: firstHeading(el, 'h2'), items: cards.map(card => ({ value: card.title, label: card.body.replace(/<[^>]+>/g, '') })) };
}

function faqBlock(el) {
  const items = [];
  for (const button of findAll(el, node => node.tag === 'button' && attr(node, 'aria-controls'))) {
    const panel = findFirst(el, node => attr(node, 'id') === attr(button, 'aria-controls'));
    const question = plain(button);
    const answer = panel ? rich(panel) : '';
    if (question && answer) items.push({ q: question, a: answer });
  }
  return { type: 'faq', title: firstHeading(el, 'h2') || 'Frequently asked questions', items };
}

function tabPanels(el) {
  const byId = findAll(el, node => /^tabpanel/i.test(attr(node, 'id')) || attr(node, 'role') === 'tabpanel');
  if (byId.length) return byId;
  return findAll(el, node => {
    const token = className(node).split(/\s+/).find(item => /^_tabContent_[A-Za-z0-9]+$/.test(item));
    if (!token) return false;
    return !/_tabContent(Wrapper|Left|List|Title|Overview|Active)/.test(className(node));
  });
}

function tabsBlock(el) {
  const labels = findAll(el, node => attr(node, 'role') === 'tab').map(plain).filter(Boolean);
  const panels = tabPanels(el);
  const tabs = (panels.length ? panels : labels.map(() => el)).map((panel, index) => {
    const heading = firstHeading(panel, 'h3') || labels[index] || `Tab ${index + 1}`;
    const replaces = findAll(panel, node => /replacesItem|replacesIcon/i.test(className(node)) && node.tag === 'img').map(node => attr(node, 'alt')).filter(Boolean);
    const agents = findAll(panel, node => /tabCardItemText/i.test(className(node))).map(plain).filter(Boolean);
    const bullets = findAll(panel, node => /tabContentListElement/i.test(className(node))).map(plain).filter(Boolean);
    return {
      label: labels[index] || heading,
      heading,
      body: findAll(panel, node => /tabDescription/i.test(className(node))).map(plain)[0] || paragraphs(panel)[0] || '',
      replaces: [...new Set(replaces)],
      bullets: [...new Set(bullets)],
      agents: [...new Set(agents)].map(name => ({ name }))
    };
  });
  return { type: 'tabs', eyebrow: findAll(el, node => /caption|label/i.test(className(node))).map(plain).find(text => text && text.length < 40) || '', title: firstHeading(el, 'h2'), subtitle: paragraphs(el)[0] || '', tabs };
}

function integrationsBand(el) {
  const logos = [];
  const seen = new Set();
  for (const image of findAll(el, node => node.tag === 'img')) {
    const src = localizeImage(attr(image, 'src'));
    if (!src || seen.has(src)) continue;
    seen.add(src);
    logos.push({ src, alt: attr(image, 'alt') || 'Integration' });
    if (logos.length >= 18) break;
  }
  return { type: 'logo-band', title: firstHeading(el, 'h2') || '', subtitle: paragraphs(el)[0] || '', href: '/integrations/', logos };
}

function ctaBlock(el) {
  return { type: 'cta', title: firstHeading(el, 'h2') || firstHeading(el, 'h3') || plain(el).slice(0, 120), subtitle: paragraphs(el)[0] || '', buttons: buttonsOf(el), image: firstImage(el) };
}

function videoBlock(el) {
  const poster = firstImage(el.parent || el) || firstImage(el);
  return { type: 'video', title: attr(findFirst(el, node => node.tag === 'iframe'), 'title') || 'Product preview', poster, caption: paragraphs(el)[0] || '' };
}

const HANDLERS = {
  'ui-hero-v5': heroBlock,
  'cu-hero-v4': heroBlock,
  'cu-compare-cards': compareBlock,
  'ui-bento-box': cardsBlock,
  'ui-content-card-grid': cardsBlock,
  'ui-card-with-icon': el => ({ type: 'cards', title: '', cards: collectCards(el).length ? collectCards(el) : [{ title: firstHeading(el, 'h3'), body: paragraphs(el)[0] || '', bullets: [], image: firstImage(el), href: buttonsOf(el)[0]?.href || '' }] }),
  'ui-two-column-content-box': splitBlock,
  'ui-team-tabs': tabsBlock,
  'ui-faq': faqBlock,
  'ui-logo-bar-v5': logoBlock,
  'ui-logo': logoBlock,
  'ui-testimonial-slider': quoteBlock,
  'ui-stat-cards': statBlock,
  'ui-integrations-slider': integrationsBand,
  'cu-call-out': ctaBlock,
  'ui-callout-card': ctaBlock,
  'ui-iframe': videoBlock
};

function walk(el, out) {
  if (!el || el.type !== 'element' || shouldSkip(el)) return;
  const testid = attr(el, 'data-testid');
  if (HANDLERS[testid]) {
    const block = HANDLERS[testid](el);
    if (block) out.push(block);
    return;
  }
  if (/^h[1-3]$/.test(el.tag)) {
    const text = plain(el);
    if (text && !/privacy preference|cookie/i.test(text)) out.push({ type: 'heading', level: Number(el.tag[1]), text });
    return;
  }
  if (el.tag === 'p' || attr(el, 'data-testid') === 'ui-markdown') {
    const html = rich(el);
    if (html) out.push({ type: 'p', html });
    return;
  }
  if (el.tag === 'ul' || el.tag === 'ol') {
    const items = direct(el, node => node.tag === 'li').map(rich).filter(Boolean);
    if (items.length) out.push({ type: 'list', items });
    return;
  }
  if (el.tag === 'img') {
    const src = localizeImage(attr(el, 'src'));
    if (src) out.push({ type: 'img', src, alt: attr(el, 'alt') || '' });
    return;
  }
  if (el.tag === 'blockquote') {
    const text = plain(el);
    if (text) out.push({ type: 'quote', text });
    return;
  }
  for (const child of el.children || []) if (child.type === 'element') walk(child, out);
}

function blank() {
  return { type: 'section', title: '', subtitle: '', paragraphs: [], lists: [], images: [], cards: [], quotes: [] };
}

function groupStream(stream) {
  const blocks = [];
  let bucket = null;
  const flush = () => {
    if (!bucket) return;
    const has = bucket.title || bucket.subtitle || bucket.paragraphs.length || bucket.lists.length || bucket.cards.length || bucket.quotes.length || bucket.images.length;
    if (has) blocks.push(bucket);
    bucket = null;
  };
  const ensure = () => { if (!bucket) bucket = blank(); };
  for (const item of stream) {
    if (item.type === 'heading' && item.level <= 2) {
      flush();
      bucket = blank();
      bucket.title = item.text;
    } else if (item.type === 'heading') {
      ensure();
      bucket.cards.push({ title: item.text, body: '', bullets: [], image: '', href: '' });
    } else if (item.type === 'p') {
      ensure();
      const card = bucket.cards[bucket.cards.length - 1];
      if (card && !card.body) card.body = item.html;
      else if (!bucket.subtitle) bucket.subtitle = item.html.replace(/<[^>]+>/g, '');
      else bucket.paragraphs.push(item.html);
    } else if (item.type === 'list') {
      ensure();
      const card = bucket.cards[bucket.cards.length - 1];
      if (card) card.bullets.push(...item.items);
      else bucket.lists.push(item.items);
    } else if (item.type === 'img') {
      ensure();
      const card = bucket.cards[bucket.cards.length - 1];
      if (card && !card.image) card.image = item.src;
      else bucket.images.push(item);
    } else if (item.type === 'quote') {
      ensure();
      bucket.quotes.push({ quote: item.text, name: '', role: '' });
    } else {
      flush();
      blocks.push(item);
    }
  }
  flush();
  return blocks;
}

function normalize(block) {
  if (!block || block.type !== 'section') return block;
  if (block.quotes.length && !block.cards.length) return { type: 'quotes', title: block.title, items: block.quotes };
  if (block.cards.length) return { type: 'cards', title: block.title, subtitle: block.subtitle, cards: block.cards.filter(card => card.title) };
  if (/join |start free|move faster|get started|in action/i.test(block.title) && !block.lists.length) return { type: 'cta', title: block.title, subtitle: block.subtitle || block.paragraphs[0] || '', buttons: [] };
  return { type: 'prose', title: block.title, subtitle: block.subtitle, paragraphs: block.paragraphs, lists: block.lists, images: block.images };
}

function attachTitles(blocks) {
  const out = [];
  for (const block of blocks) {
    const prev = out[out.length - 1];
    const shell = prev && prev.type === 'section' && prev.title && !prev.cards.length && !prev.paragraphs.length && !prev.lists.length && !prev.quotes.length;
    if (shell && !block.title) {
      block.title = prev.title;
      block.subtitle = block.subtitle || prev.subtitle;
      out.pop();
    }
    out.push(block);
  }
  return out.map(normalize).filter(block => {
    if (!block) return false;
    if (block.type === 'cards' && !block.cards.length && !block.title) return false;
    if (block.type === 'logos' && !block.logos.length) return false;
    if (block.type === 'hero' && !block.title) return false;
    return true;
  });
}

function mergeHeroes(blocks) {
  const heroes = blocks.filter(block => block.type === 'hero');
  if (heroes.length < 2) return blocks;
  const [primary, extra] = heroes;
  primary.subtitle = primary.subtitle || extra.subtitle;
  primary.note = primary.note || extra.note;
  primary.reviews = primary.reviews || extra.reviews;
  primary.image = primary.image || extra.image;
  if (!primary.buttons.length) primary.buttons = extra.buttons;
  return blocks.filter(block => block !== extra);
}

function mergeIconCards(blocks) {
  const out = [];
  for (const block of blocks) {
    const prev = out[out.length - 1];
    if (block.type === 'cards' && !block.title && prev && prev.type === 'cards') {
      prev.cards.push(...block.cards);
      continue;
    }
    out.push(block);
  }
  return out;
}

function tagIntegrations(blocks) {
  let category = 'native';
  for (const block of blocks) {
    const title = (block.title || '').toLowerCase();
    if (title.includes('native')) category = 'native';
    else if (title.includes('import')) category = 'import';
    else if (title.includes('third')) category = 'third-party';
    else if (title.includes('mcp')) category = 'mcp';
    else if (title.includes('embed') || title.includes('api')) category = 'api';
    if (block.type === 'cards' && block.cards) {
      block.directory = 'integrations';
      block.cards.forEach(card => {
        const name = card.title.toLowerCase();
        card.category = category;
        if (name.includes('api') || name.includes('webhook') || name.includes('embed')) card.category = `${category},api`;
        card.id = slugify(card.title);
        card.href = `/integrations/#${card.id}`;
      });
    }
  }
  return blocks;
}

function contentRoot(dom) {
  return findFirst(dom, node => attr(node, 'data-testid') === 'default-layout') || findFirst(dom, node => node.tag === 'body') || dom;
}

function extractFeatures(dom) {
  const directory = findFirst(dom, node => attr(node, 'data-testid') === 'features-directory') || contentRoot(dom);
  const areas = findAll(directory, node => hasClass(node, 'Hero_area__')).map(area => {
    const labels = findAll(area, node => hasClass(node, 'Hero_linkLabel__')).map(plain);
    const counts = findAll(area, node => hasClass(node, 'Hero_linkCount__')).map(plain);
    return { name: plain(findFirst(area, node => hasClass(node, 'Hero_areaName__'))), links: labels.map((label, index) => ({ label, count: counts[index] || '', id: slugify(label) })) };
  }).filter(area => area.name);
  const categories = findAll(directory, node => hasClass(node, 'CategoryRow_row__')).map(row => {
    const title = plain(findFirst(row, node => hasClass(node, 'CategoryRow_sideTitle__'))) || firstHeading(row, 'h2');
    const features = findAll(row, node => hasClass(node, 'CategoryRow_card__')).map(card => ({
      name: plain(findFirst(card, node => hasClass(node, 'CategoryRow_name__'))),
      description: plain(findFirst(card, node => hasClass(node, 'CategoryRow_description__'))),
      plan: plain(findFirst(card, node => hasClass(node, 'CategoryRow_plan__'))),
      surface: plain(findFirst(card, node => hasClass(node, 'CategoryRow_surface__'))),
      badge: plain(findFirst(card, node => hasClass(node, 'StatusBadge_')))
    })).filter(feature => feature.name);
    return {
      id: slugify(title),
      title,
      count: plain(findFirst(row, node => hasClass(node, 'CategoryRow_sideCount__'))) || `${features.length} features`,
      description: plain(findFirst(row, node => hasClass(node, 'CategoryRow_sideDescription__'))),
      features
    };
  });
  const support = firstHeading(directory, 'h2');
  return {
    hero: {
      type: 'hero',
      title: firstHeading(directory, 'h1') || 'All the features, without all the mess.',
      subtitle: paragraphs(directory)[0] || 'Choose what you want and hide everything else.',
      note: '',
      reviews: '',
      buttons: [{ label: "Get started. It's free", href: '/signup/' }, { label: 'Get a demo', href: '/on-demand-demo/' }]
    },
    areas,
    categories,
    support: /question|support/i.test(support) ? support : 'Got questions? We’ve got 24/7 world-class support.'
  };
}

function extractDownload(dom) {
  const rootEl = contentRoot(dom);
  function cards(part, titlePart) {
    return findAll(rootEl, node => hasClass(node, part)).map(card => ({
      title: plain(findFirst(card, node => hasClass(node, titlePart))) || plain(findFirst(card, node => node.tag === 'h3')),
      body: paragraphs(card)[0] || plain(findFirst(card, node => /cardDescription/i.test(className(node)))),
      bullets: findAll(card, node => hasClass(node, 'summaryItemText')).map(plain).filter(Boolean),
      image: firstImage(card),
      platform: plain(findFirst(card, node => hasClass(node, titlePart))) || plain(card).slice(0, 40)
    })).filter(card => card.title);
  }
  const hero = findFirst(rootEl, node => hasClass(node, 'Download_hero__')) || rootEl;
  const exploreTitle = plain(findFirst(rootEl, node => hasClass(node, 'DownloadExploreList_eyebrow__'))) || 'More ways to use ClickUp';
  const explore = findAll(rootEl, node => hasClass(node, 'DownloadExploreList_listItem__')).map(item => ({
    title: plain(findFirst(item, node => hasClass(node, 'DownloadExploreList_listTitle__'))),
    body: 'Opens a local confirmation for this platform.',
    bullets: [],
    image: firstImage(item),
    platform: plain(findFirst(item, node => hasClass(node, 'DownloadExploreList_listTitle__')))
  })).filter(card => card.title);
  return {
    hero: { type: 'hero', title: firstHeading(hero, 'h1'), subtitle: paragraphs(hero)[0] || plain(findFirst(hero, node => hasClass(node, 'Download_heroSubtext__'))), note: '', reviews: '', image: firstImage(hero), buttons: buttonsOf(hero) },
    groups: [
      { id: 'mobile', title: 'Download ClickUp for Mobile', subtitle: 'Stay connected anywhere on the go.', cards: cards('DownloadMobileCardGrid_card__', 'DownloadMobileCardGrid_cardTitle__') },
      { id: 'brain', title: 'Get Brain MAX', subtitle: 'Get Brain MAX: AI by ClickUp on desktop, iOS, and Android.', cards: cards('DownloadBrainMaxCardGrid_card__', 'DownloadBrainMaxCardGrid_cardTitle__') },
      { id: 'extensions', title: 'Extensions', subtitle: paragraphs(findFirst(rootEl, node => hasClass(node, 'DownloadExtensionCardGrid_wrapper__')) || rootEl)[0] || '', cards: cards('DownloadExtensionCardGrid_card__', 'DownloadExtensionCardGrid_cardTitle__') },
      { id: 'more', title: exploreTitle, subtitle: '', cards: explore }
    ].filter(group => group.cards.length)
  };
}

function extractEnterprise(dom) {
  const main = findFirst(dom, node => attr(node, 'data-testid') === 'plans-enterprise') || contentRoot(dom);
  const sections = findAll(main, node => node.tag === 'section' && /(?:^|\s)(section|logos|hero|cta)(?:\s|$)/.test(className(node)) && !/ot-/.test(className(node)));
  const top = sections.filter(section => !sections.includes(section.parent));
  const blocks = top.map(section => {
    const title = firstHeading(section, 'h1') || firstHeading(section, 'h2');
    const id = attr(section, 'id');
    if (id === 'top' || className(section).includes('hero')) return heroBlock(section);
    if (className(section).includes('logos')) return logoBlock(section);
    const figures = findAll(section, node => node.tag === 'figure').map(figure => ({
      title: firstHeading(figure, 'h3') || plain(figure).slice(0, 90),
      body: describedText(figure).join(' ') || plain(figure),
      href: '/customers/',
      image: firstImage(figure)
    }));
    const points = findAll(section, node => node.tag === 'li').map(item => {
      const label = plain(findFirst(item, node => node.tag === 'b' || node.tag === 'strong')) || plain(item);
      return { title: label.slice(0, 90), body: plain(item).replace(label, '').trim(), bullets: [], image: '', href: '' };
    }).filter(item => item.title);
    const tags = findAll(section, node => /(?:^|\s)(tag|chip)(?:\s|$|-)/i.test(className(node))).map(plain).filter(text => text && text.length < 80);
    const cards = figures.length ? figures : collectCards(section);
    const filled = cards.length ? cards : points.slice(0, 16);
    const uniqueTags = [...new Set(tags)].slice(0, 24);
    return {
      type: id === 'proof' ? 'stories' : filled.length ? 'cards' : uniqueTags.length ? 'certs' : 'prose',
      id,
      title,
      subtitle: describedText(section)[0]?.replace(/<[^>]+>/g, '') || paragraphs(section)[0] || '',
      paragraphs: describedText(section).slice(1, 5).map(text => text.replace(/<[^>]+>/g, '')),
      cards: filled,
      items: uniqueTags.map(name => ({ name })),
      chips: uniqueTags,
      carousel: id === 'proof'
    };
  });
  return blocks;
}

function certAssets() {
  const files = [['cert-soc2.svg', 'SOC 2'], ['cert-iso.png', 'ISO 27001'], ['cert-gdpr.svg', 'GDPR'], ['cert-hipaa.svg', 'HIPAA']];
  return files.map(([file, name]) => {
    const from = path.join(pageCtx.filesDir, file);
    if (!fs.existsSync(from)) return null;
    const destDir = path.join(assetRoot, pageCtx.slug);
    fs.mkdirSync(destDir, { recursive: true });
    const dest = path.join(destDir, file);
    if (!fs.existsSync(dest)) fs.copyFileSync(from, dest);
    return { name, src: `/assets/marketing/${pageCtx.slug}/${file}` };
  }).filter(Boolean);
}

function metaOf(html) {
  const title = decode((html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
  const description = decode((html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i) || html.match(/<meta[^>]*content="([^"]*)"[^>]*name="description"/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
  return { title, description };
}

function genericBlocks(dom) {
  const stream = [];
  walk(contentRoot(dom), stream);
  return mergeIconCards(mergeHeroes(attachTitles(groupStream(stream))));
}

function parentLinks(node) {
  const chain = [];
  let current = node;
  while (current) { chain.push(current); current = current.parent; }
  return chain;
}

function linkParents(dom) {
  const walkNodes = node => {
    for (const child of node.children || []) {
      if (child.type === 'element') { child.parent = node; walkNodes(child); }
    }
  };
  walkNodes(dom);
}

function buildPage(spec, html) {
  const [file, route, slug, kind] = spec;
  pageCtx = { slug, filesDir: path.join(downloadDir, `${file.replace(/\.html$/, '')}_files`) };
  const dom = parseHtml(html);
  linkParents(dom);
  const meta = metaOf(html);
  let data = { route, slug, kind, sourceFile: file, title: meta.title, description: meta.description, blocks: [], certs: [] };
  if (kind === 'features') Object.assign(data, extractFeatures(dom));
  else if (kind === 'download') Object.assign(data, extractDownload(dom));
  else if (kind === 'enterprise') data.blocks = extractEnterprise(dom);
  else data.blocks = genericBlocks(dom);
  if (kind === 'integrations') {
    data.blocks = tagIntegrations(data.blocks);
    const pairs = [];
    const imageRe = /<img\b[^>]*\bsrc="(\.\/[^"]+)"[^>]*>[\s\S]{0,900}?<h3[^>]*>([\s\S]*?)<\/h3>/gi;
    let imageMatch;
    while ((imageMatch = imageRe.exec(html))) {
      const title = decode(imageMatch[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      const src = localizeImage(imageMatch[1]);
      if (title && src) pairs.push([title, src]);
    }
    const byTitle = new Map(pairs);
    for (const block of data.blocks) {
      for (const card of block.cards || []) if (byTitle.has(card.title)) card.image = byTitle.get(card.title);
    }
  }
  const blob = JSON.stringify(data.blocks || data.categories || '');
  if (/SOC 2|ISO 27001|GDPR|HIPAA/i.test(blob) || ['integrations', 'teams', 'sales', 'non-profit', 'it-pmo', 'enterprise'].includes(slug)) data.certs = certAssets();
  data.blocks = (data.blocks || []).map(block => block.type === 'hero' && !block.title ? null : block).filter(Boolean);
  return scrubPage(data);
}

function scrubPage(value) {
  if (typeof value === 'string') return scrubText(value);
  if (Array.isArray(value)) return value.map(scrubPage);
  if (value && typeof value === 'object') {
    const copy = {};
    for (const key of Object.keys(value)) copy[key] = scrubPage(value[key]);
    return copy;
  }
  return value;
}

function writePages() {
  fs.mkdirSync(outDir, { recursive: true });
  const exported = [];
  for (const spec of PAGES) {
    const html = fs.readFileSync(path.join(downloadDir, spec[0]), 'utf8');
    const data = buildPage(spec, html);
    const banner = `// Extracted from downloaded_pages/${spec[0]}\n`;
    fs.writeFileSync(path.join(outDir, `${spec[2]}.js`), `${banner}module.exports = ${JSON.stringify(data)};\n`);
    exported.push(spec[2]);
    const titles = (data.blocks || []).map(block => block.title || block.type).filter(Boolean).slice(0, 8).join(' | ');
    const featureCount = (data.categories || []).reduce((sum, category) => sum + category.features.length, 0);
    console.log(`${spec[2]}: kind=${data.kind} blocks=${(data.blocks || []).length} features=${featureCount} ${titles}`);
  }
  fs.writeFileSync(path.join(outDir, 'index.js'), `${exported.map(name => `const ${name.replace(/-/g, '_')} = require('./${name}');`).join('\n')}\nmodule.exports = [${exported.map(name => name.replace(/-/g, '_')).join(', ')}];\n`);
}

function extractDocument(html, options) {
  pageCtx = { slug: options.slug, filesDir: options.filesDir };
  const dom = parseHtml(html);
  linkParents(dom);
  const meta = metaOf(html);
  return scrubPage({
    route: options.route,
    slug: options.slug,
    kind: options.kind || 'long',
    sourceFile: options.sourceFile,
    title: meta.title,
    description: meta.description,
    blocks: genericBlocks(dom),
    certs: certAssets()
  });
}

module.exports = { extractDocument };

if (require.main === module) writePages();
