const fs = require('fs');
const path = require('path');
const { extractDocument } = require('./extract-marketing');
const { scrubText } = require('../src/templates/local-links');

const root = path.resolve(__dirname, '..');
const downloadDir = path.join(root, 'downloaded_pages');
const outDir = path.join(root, 'src/data/hubs');

const PAGES = [
  ['Project Management Solutions for Every Team _ ClickUp™.html', '/industries/', 'industries', 'industries'],
  ['Healthcare Project Management Software by ClickUp™.html', '/teams/health/', 'health', 'long'],
  ['Higher Education _ ClickUp.html', '/teams/higher-education/', 'higher-education', 'long'],
  ['Creative Agency Project Management Software.html', '/teams/creative-agencies/', 'creative-agencies', 'long'],
  ['Construction Project Management Software by ClickUp™.html', '/teams/construction/', 'construction', 'long'],
  ['Task Management Software Built for Retail Chains.html', '/p/task-management-software/retail-chains/', 'retail', 'long'],
  ['Task Management Software Built for Government.html', '/p/task-management-software/government/', 'government', 'long'],
  ['Certified AI Agents for Business _ ClickUp Certified Agent Solutions.html', '/ai-solutions/certified-agents/', 'certified-agents', 'long'],
  ['ClickUp™ _ Videos.html', '/videos/', 'videos', 'directory'],
  ['ClickUp Webinars_ Live Sessions and On-Demand Replays.html', '/webinars/', 'webinars', 'directory'],
  ['ClickUp.html', '/blog/', 'blog', 'directory'],
  ['ClickUp™ Customer Stories.html', '/customers/', 'customers', 'directory'],
  ['Cartoon Network Customer Story _ ClickUp™.html', '/customers/cartoon-network/', 'cartoon-network', 'story'],
  ['Guides & Reports _ ClickUp™.html', '/general-resources/guides-and-reports/', 'guides', 'directory'],
  ['Professional Services _ Training with ClickUp.html', '/professional-services/', 'professional-services', 'long'],
  ['Support Services with ClickUp.html', '/support-services/', 'support-services', 'long'],
  ['ClickUp Partner Directory.html', '/partners/', 'partners', 'directory'],
  ['Join our Partnership Program as a referrer or affiliate and earn rewards for sharing a better way of working!.html', '/partners/affiliates/', 'affiliates', 'long'],
  ['ClickUp™ _ About.html', '/about/', 'about', 'long'],
  ['Careers _ ClickUp™.html', '/careers/', 'careers', 'long'],
  ['ClickUp Events.html', '/events/', 'events', 'long'],
  ['ClickUp™ Reviews _ The Highest Rated Project Management Platform.html', '/reviews/', 'reviews', 'long'],
  ['ClickUp™ In the News _ Brand Press.html', '/press/', 'press', 'directory'],
  ['Brand Assets & Guidelines _ ClickUp™.html', '/brand/', 'brand', 'long'],
  ['Original Research and Data Studies by ClickUp.html', '/research/', 'research', 'directory'],
  ['Brain² vs. ChatGPT, Claude & Gemini _ ClickUp.html', '/brain/compare/', 'brain-compare', 'long']
];

function decode(value = '') {
  return String(value).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function faqsFrom(html) {
  const items = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(match[1]);
      const list = data['@type'] === 'FAQPage' ? data.mainEntity : [];
      for (const item of list || []) items.push({ q: item.name, a: item.acceptedAnswer?.text || '' });
    } catch {}
  }
  return items;
}

function enrich(data, html) {
  const faqs = faqsFrom(html);
  if (faqs.length && !(data.blocks || []).some(block => block.type === 'faq')) data.blocks.push({ type: 'faq', title: 'Frequently asked questions', items: faqs });
  if (data.slug === 'partners') {
    const cards = [];
    for (const part of html.split('data-test-entry-card').slice(1)) {
      const title = decode((part.match(/data-test-title[^>]*>([^<]+)/) || [])[1] || '');
      const body = decode((part.match(/data-test-headline[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '');
      const tier = decode((part.match(/uppercase">([^<]+)/) || [])[1] || 'Partner');
      const rating = decode((part.match(/data-test-rating[^>]*>([^<]+)/) || [])[1] || '');
      const type = decode((part.match(/data-test-uitag[^>]*>([^<]+)/) || [])[1] || 'Solution Partner');
      if (title && !cards.some(card => card.title === title)) cards.push({ title, body, tier, rating, type });
    }
    data.partners = cards;
  }
  if (data.slug === 'webinars') {
    const sessions = [];
    for (const part of html.split('WebinarLineup_row__').slice(1, 12)) {
      const title = decode((part.match(/WebinarLineup_rowTitle[^>]*>([\s\S]*?)<\//) || [])[1] || '');
      const when = decode((part.match(/WebinarLineup_when[^>]*>([\s\S]*?)<\//) || [])[1] || '');
      const body = decode((part.match(/WebinarLineup_description[^>]*>([\s\S]*?)<\//) || [])[1] || '');
      if (title && !sessions.some(item => item.title === title)) sessions.push({ title, when, body });
    }
    const replays = [];
    for (const match of html.matchAll(/WebinarReplays_cardTitle[^>]*>([\s\S]*?)<\//g)) {
      const title = decode(match[1]);
      if (title && !replays.some(item => item.title === title)) replays.push({ title, body: 'On-demand replay from the ClickUp webinar library.' });
    }
    data.sessions = sessions;
    data.replays = replays;
  }
  if (data.slug === 'customers') {
    const quotes = [];
    for (const match of html.matchAll(/CustomerTestimonialCarousel_quote__[^"]*"[^>]*>([\s\S]*?)<\/blockquote>[\s\S]{0,500}?personName[^>]*>([\s\S]*?)<\//g)) {
      const quote = decode(match[1]);
      const name = decode(match[2]);
      if (quote && name && !quotes.some(item => item.name === name)) quotes.push({ quote, name, role: '' });
    }
    if (quotes.length) data.blocks.push({ type: 'quotes', title: 'Customer stories', items: quotes });
  }
  if (data.slug === 'support-services') {
    const table = (html.match(/<div class="table-container">\s*<table>([\s\S]*?)<\/table>/) || [])[1] || '';
    const rows = [...table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(row => [...row[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(cell => decode(cell[1]).replace(/check-icon|missing-icon/g, '').trim() || (cell[1].includes('check') ? 'Yes' : cell[1].includes('missing') ? 'No' : '')));
    const clean = rows.map(row => row.map(cell => cell || ('')));
    const fixed = [...table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(row => [...row[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(cell => {
      if (/check-icon/.test(cell[1])) return 'Yes';
      if (/missing-icon/.test(cell[1])) return 'No';
      return decode(cell[1]);
    }));
    if (fixed.length) data.blocks.splice(2, 0, { type: 'table', title: 'Support by plan', headers: fixed[0], rows: fixed.slice(1) });
  }
  if (data.slug === 'brain-compare') {
    const prompts = [...new Set([...html.matchAll(/promptMeasure[^>]*>([\s\S]*?)<\//g)].map(match => decode(match[1])).filter(Boolean))];
    const generic = [...html.matchAll(/genericLead[^>]*>([\s\S]*?)<\//g)].map(match => decode(match[1])).filter(Boolean);
    const brain = [...html.matchAll(/brainPara[^>]*>([\s\S]*?)<\//g)].map(match => decode(match[1])).filter(Boolean);
    const examples = prompts.map((prompt, index) => ({ prompt, generic: generic[index] || generic[0] || '', brain: brain[index] || brain[0] || '' }));
    if (examples.length) data.blocks.splice(4, 0, { type: 'switcher', title: 'Watch the same prompt, side by side', examples });
    const matrix = (html.match(/<tbody>([\s\S]*?)<\/tbody>/) || [])[1] || '';
    const rows = [...matrix.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(row => [...row[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(cell => {
      if (/aria-label="Yes"|iconCheck/.test(cell[1])) return 'Included';
      if (/aria-label="Partial"|iconPartial|iconMinus/.test(cell[1])) return 'Partial / add-on';
      if (/aria-label="No"|iconCross|iconX/.test(cell[1])) return 'Not available';
      return decode(cell[1]);
    }).filter(Boolean));
    if (rows.length) data.blocks.push({ type: 'table', title: 'Everything, side by side', headers: ['Capability', 'Brain²', 'ChatGPT', 'Claude', 'Gemini'], rows });
  }
  return JSON.parse(scrubText(JSON.stringify(data)));
}

function writePages() {
  fs.mkdirSync(outDir, { recursive: true });
  const names = [];
  for (const [file, route, slug, kind] of PAGES) {
    const html = fs.readFileSync(path.join(downloadDir, file), 'utf8');
    const data = enrich(extractDocument(html, { slug, route, kind, sourceFile: file, filesDir: path.join(downloadDir, `${file.replace(/\.html$/, '')}_files`) }), html);
    fs.writeFileSync(path.join(outDir, `${slug}.js`), `// Extracted from downloaded_pages/${file}\nmodule.exports = ${JSON.stringify(data)};\n`);
    names.push(slug);
    const cards = (data.blocks || []).reduce((sum, block) => sum + ((block.cards || []).length), 0);
    const titles = (data.blocks || []).map(block => block.title || block.type).filter(Boolean).slice(0, 6).join(' | ');
    console.log(`${slug} blocks=${(data.blocks || []).length} cards=${cards} ${titles}`);
  }
  const id = name => name.replace(/-/g, '_');
  fs.writeFileSync(path.join(outDir, 'index.js'), `${names.map(name => `const ${id(name)} = require('./${name}');`).join('\n')}\nmodule.exports = [${names.map(id).join(', ')}];\n`);
}

writePages();
