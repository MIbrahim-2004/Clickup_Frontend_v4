const features = require('../data/features');
const featurePages22 = require('../data/feature-pages-22.json');
const featureSubpages = require('../data/feature-subpages');
const aiPages = require('../data/ai-pages');
const solutions = require('../data/solutions');
const collections = require('../data/collections');
const comparisons = require('../data/comparisons');
const { legalPages } = require('./legal');

const STATIC = [
  '/', '/features/', '/pricing/', '/enterprise/', '/plans/enterprise/', '/contact-sales/', '/contact/contact-sales/',
  '/login/', '/signup/', '/demo/', '/on-demand-demo/', '/download/', '/teams/', '/industries/', '/templates/',
  '/integrations/', '/blog/', '/learn/', '/releases/', '/help/', '/university/', '/developer/', '/status/',
  '/customers/', '/videos/', '/webinars/', '/general-resources/guides-and-reports/', '/partners/', '/affiliates/',
  '/consultants/', '/resources/', '/compare/', '/compare/servicenow-vs-clickup/', '/compare/salesforce-vs-clickup/',
  '/compare/chatgpt-vs-clickup/', '/events/', '/press/', '/research/', '/professional-services/',
  '/support-services/', '/v4/', '/brain/', '/brain/compare/', '/about/', '/careers/', '/partners/affiliates/',
  '/reviews/', '/brand/', '/community/', '/import/', '/security/', '/privacy/', '/terms/',
  '/terms/privacy/', '/terms/security-policy/', '/terms/accessibility/', '/labs/', '/research/ai-workforce/',
  '/docs/connect-an-ai-assistant-to-clickups-mcp-server/', '/solutions/process-miner/',
  '/features/brain-in-slack/', '/free-tools/online-notepad/', '/companies/small-business-suite/',
  '/teams/project-management/', '/teams/software/', '/teams/product-management/', '/teams/operations/',
  '/teams/it-pmo/', '/teams/marketing/', '/teams/human-resources/', '/teams/sales/', '/teams/startup/',
  '/teams/non-profit/', '/teams/design/', '/teams/finance/', '/teams/education/', '/teams/higher-education/',
  '/teams/personal/', '/teams/remote-work/', '/teams/health/', '/teams/creative-agencies/',
  '/teams/construction/', '/ai-solutions/certified-agents/'
];

function normalize(pathname) {
  if (!pathname) return '/';
  let path = String(pathname).split(/[?#]/)[0];
  if (!path.startsWith('/')) path = `/${path}`;
  path = path.replace(/\/{2,}/g, '/');
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path;
}

function withSlash(pathname) {
  const path = normalize(pathname);
  return path === '/' ? '/' : `${path}/`;
}

const known = new Set();
function add(pathname) {
  if (!pathname || /^https?:/i.test(pathname)) return;
  known.add(withSlash(pathname.split(/[?#]/)[0]));
}
STATIC.forEach(add);
features.forEach(item => add(`/features/${item.slug}/`));
featurePages22.forEach(item => add(item.route));
(featureSubpages.extraFeatures || []).forEach(item => add(`/features/${item.slug}/`));
(featureSubpages.detailItems?.articles || []).forEach(item => add(item.href));
(featureSubpages.detailItems?.templates || []).forEach(item => add(item.href));
aiPages.forEach(item => add(item.route));
solutions.forEach(item => add(item.route));
comparisons.forEach(item => add(item.route));
Object.keys(legalPages).forEach(route => add(`${route}/`));
for (const list of [collections.templates, collections.integrations, collections.articles, collections.customers]) {
  list.forEach(item => add(item.href));
}
try {
  const fs = require('fs');
  const path = require('path');
  for (const manifestName of ['clickup-pages.json', 'templates-pages.json', 'artifacts-pages.json', 'blog-pages.json', 'sitewide-pages.json']) {
    const mp = path.join(__dirname, '../data', manifestName);
    if (!fs.existsSync(mp)) continue;
    const entries = JSON.parse(fs.readFileSync(mp, 'utf8'));
    for (const item of entries) {
      add(item.route);
      for (const alias of (item.aliases || [])) add(alias);
    }
  }
} catch {}

function addKnown(pathname) {
  if (pathname) known.add(withSlash(pathname));
}

function knownHas(pathname) {
  return known.has(withSlash(pathname));
}

function closest(pathname) {
  const path = normalize(pathname).toLowerCase();
  if (known.has(withSlash(path))) return withSlash(path);
  let best = '';
  for (const route of known) {
    const bare = normalize(route);
    if (bare !== '/' && path.startsWith(bare) && bare.length > best.length) best = bare;
  }
  if (best) return withSlash(best);
  if (/template/.test(path)) return '/templates/';
  if (/blog|article|resource/.test(path)) return '/blog/';
  if (/customer|stories|story/.test(path)) return '/customers/';
  if (/integrat/.test(path)) return '/integrations/';
  if (/feature/.test(path)) return '/features/';
  if (/pric/.test(path)) return '/pricing/';
  if (/brain|agent|mcp/.test(path)) return path.includes('mcp') ? '/docs/connect-an-ai-assistant-to-clickups-mcp-server/' : '/brain/';
  if (/download|desktop|extension|outlook|chrome/.test(path)) return '/download/';
  if (/universit/.test(path)) return '/university/';
  if (/demo/.test(path)) return '/demo/';
  if (/video|webinar/.test(path)) return '/videos/';
  if (/status/.test(path)) return '/status/';
  if (/security|compliance|trust/.test(path)) return '/security/';
  if (/enterprise/.test(path)) return '/enterprise/';
  if (/contact|sales/.test(path)) return '/contact-sales/';
  if (/login/.test(path)) return '/login/';
  if (/signup|sign-up|register/.test(path)) return '/signup/';
  if (/compare|versus|vs/.test(path)) return '/compare/';
  if (/help/.test(path)) return '/help/';
  if (/support/.test(path)) return '/support-services/';
  if (/affiliate/.test(path)) return '/affiliates/';
  if (/consultant/.test(path)) return '/consultants/';
  if (/partner/.test(path)) return '/partners/';
  if (/about/.test(path)) return '/about/';
  if (/career|job/.test(path)) return '/careers/';
  if (/import/.test(path)) return '/import/';
  if (/event/.test(path)) return '/events/';
  if (/review/.test(path)) return '/reviews/';
  if (/privacy/.test(path)) return '/privacy/';
  if (/legal|terms|cookie/.test(path)) return '/terms/';
  if (/small-business|smb/.test(path)) return '/companies/small-business-suite/';
  if (/non-profit|nonprofit/.test(path)) return '/teams/non-profit/';
  if (/startup/.test(path)) return '/teams/startup/';
  if (/software|engineer|devops/.test(path)) return '/teams/software/';
  if (/marketing/.test(path)) return '/teams/marketing/';
  if (/sales|crm/.test(path)) return '/teams/sales/';
  if (/human|hr\b|recruit/.test(path)) return '/teams/human-resources/';
  if (/operation/.test(path)) return '/teams/operations/';
  if (/project/.test(path)) return '/teams/project-management/';
  if (/design/.test(path)) return known.has('/teams/design/') ? '/teams/design/' : '/teams/';
  if (/education/.test(path)) return known.has('/teams/education/') ? '/teams/education/' : '/teams/';
  if (/personal/.test(path)) return known.has('/teams/personal/') ? '/teams/personal/' : '/teams/';
  if (/remote/.test(path)) return known.has('/teams/remote-work/') ? '/teams/remote-work/' : '/teams/';
  if (/health/.test(path)) return known.has('/teams/health/') ? '/teams/health/' : '/teams/';
  return '/teams/';
}

function toLocal(href) {
  if (!href) return '/teams/';
  const raw = String(href).trim();
  if (!raw || raw.startsWith('javascript:') || raw.startsWith('mailto:') || raw.startsWith('tel:')) return '/contact/contact-sales/';
  if (raw.startsWith('#') && raw.length > 1) return raw;
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    const [path, hash = ''] = raw.split('#');
    const local = knownHas(path) ? withSlash(path) : closest(path);
    return hash ? `${local}#${hash}` : local;
  }
  let url;
  try { url = new URL(raw, 'https://clickup.com'); } catch { return closest(raw); }
  const host = url.hostname.replace(/^www\./, '');
  const path = url.pathname || '/';
  if (host === 'apps.apple.com' || host.endsWith('apple.com')) return '/download/#ios';
  if (host === 'play.google.com' || (host.endsWith('google.com') && /android|play|store/i.test(raw))) return '/download/#android';
  if (host.includes('microsoft.com') || host.includes('microsoft')) return '/download/#windows';
  if (host.includes('chromewebstore') || host.includes('chrome.google')) return '/download/#chrome';
  if (/(linkedin|facebook|instagram|twitter)\.com$/.test(host) || host === 'x.com') return '/community/';
  if (/youtube\.com|youtu\.be|vimeo\.com|wistia\./i.test(host)) return '/videos/';
  if (host === 'sprawl.work') return '/research/ai-workforce/';
  if (host.endsWith('clickup.com') || host.includes('clickup')) {
    if (host.startsWith('app.')) return /login/i.test(path) ? '/login/' : '/signup/';
    if (host.startsWith('help.')) return '/help/';
    if (host.startsWith('university.')) return '/university/';
    if (host.startsWith('status.')) return '/status/';
    if (host.startsWith('feedback.')) return /changelog|release/i.test(path) ? '/releases/' : '/community/';
    if (host.startsWith('developer.')) return /mcp/i.test(path) ? '/docs/connect-an-ai-assistant-to-clickups-mcp-server/' : '/developer/';
    if (host.startsWith('brain-distribution') || host.startsWith('cdn.web.')) return '/download/#desktop';
    if (path === '/api' || path.startsWith('/api/')) return '/developer/';
    if (path === '/demo' || path === '/demo/') return '/demo/';
    if (path === '/enterprise' || path === '/enterprise/') return '/enterprise/';
    if (path === '/contact-sales' || path === '/contact-sales/') return '/contact-sales/';
    if (path === '/privacy' || path === '/privacy/' || path === '/terms/privacy' || path === '/terms/privacy/') return '/privacy/';
    if (path === '/security' || path === '/security/') return '/security/';
    if (path === '/affiliates' || path === '/affiliates/' || path === '/partners/affiliates' || path === '/partners/affiliates/') return '/affiliates/';
    if (path === '/consultants' || path === '/consultants/') return '/consultants/';
    if (path === '/releases' || path === '/releases/') return '/releases/';
    if (path === '/learn' || path === '/learn/') return '/learn/';
    return closest(path);
  }
  if (/play\.google|android/i.test(host + path)) return '/download/#android';
  return closest(path);
}

function scrubText(value) {
  return String(value)
    .replace(/https?:\/\/(?:[\w.-]*\.)?clickup\.com[^\s"'<>)]*/gi, match => toLocal(match))
    .replace(/https?:\/\/(?:[\w.-]*\.)?clickup-attachments[^\s"'<>)]*/gi, '/features/')
    .replace(/https?:\/\/(?:images\.ctfassets\.net|[\w.-]*clickup[^\s"'<>)]*)[^\s"'<>)]*/gi, '/features/')
    .replace(/[\w.-]*clickup\.com/gi, 'this app')
    .replace(/clickup-attachments/gi, '')
    .replace(/ctfassets\.net/gi, '');
}

function rewriteDocument(html, route) {
  const current = withSlash(route);
  let nextHtml = html.replace(/\shref="([^"]*)"/g, (full, href) => {
    let next = href;
    if (/^(https?:|\/\/)/i.test(href)) next = toLocal(href);
    else if (href.startsWith('/') && !href.startsWith('/assets/')) {
      const [path, hash = ''] = href.split('#');
      const local = knownHas(path) ? withSlash(path) : closest(path);
      next = hash ? `${local}#${hash}` : local;
    } else if (href === '#' || href === '') next = current;
    const pathOnly = next.split('#')[0];
    const currentAttr = withSlash(pathOnly || current) === current && next.indexOf('#') === -1 ? ' aria-current="page"' : '';
    return ` href="${next}"${currentAttr}`;
  });
  nextHtml = nextHtml.replace(/\s+target="_blank"/gi, '');
  nextHtml = nextHtml.replace(/https?:\/\/(?:[\w.-]*\.)?(?:clickup\.com|sprawl\.work)[^\s"'<>)]*/gi, match => toLocal(match));
  nextHtml = nextHtml.replace(/clickup-attachments/gi, '');
  nextHtml = nextHtml.replace(/ctfassets\.net/gi, '');
  return nextHtml;
}

module.exports = { toLocal, closest, knownHas, withSlash, scrubText, rewriteDocument, normalize, addKnown };
