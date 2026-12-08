const fs = require('fs');
const path = require('path');
const navigation = require('../src/data/navigation');
const features = require('../src/data/features');
const featurePages22 = require('../src/data/feature-pages-22.json');
const featureSubpages = require('../src/data/feature-subpages');
const aiPages = require('../src/data/ai-pages');
const solutions = require('../src/data/solutions');
const collections = require('../src/data/collections');
const core = require('../src/templates/core');
const catalog = require('../src/templates/catalog');
const { collectionPage } = require('../src/templates/collections');
const comparisons = require('../src/data/comparisons');
const { detailPage, comparisonPage } = require('../src/templates/details');
const companyData = require('../src/data/company');
const company = require('../src/templates/company');
const { legalPages, legalPage, accessibilityPage } = require('../src/templates/legal');
const marketingPages = require('../src/data/marketing');
const { renderMarketing } = require('../src/templates/marketing-pages');
const { rewriteDocument, addKnown, toLocal } = require('../src/templates/local-links');
const { registerGapRoutes, writeGapPages } = require('../src/templates/gap-pages');
const hubPages = require('../src/data/hubs');
const { renderHub, detailRecords, renderDetail } = require('../src/templates/hub-pages');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function linkAttributes(href) {
  return /^https?:/.test(href) ? ` href="${escapeHtml(href)}" rel="noopener"` : ` href="${escapeHtml(href)}"`;
}

const chevron = '<svg class="site-chevron" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5L5 6.5L8 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function navGlyph(icon) {
  if (!icon) return '';
  if (icon.startsWith('sprite:')) return `<svg class="nav-glyph" width="20" height="20" aria-hidden="true"><use href="/assets/v5/navigation-sprite.svg#nav-icon-${escapeHtml(icon.slice(7))}"></use></svg>`;
  if (icon.startsWith('img:')) {
    const src = icon.slice(4);
    const key = path.basename(src, path.extname(src)).replace(/[^a-z0-9-]/gi, '').toLowerCase();
    return `<span class="nav-glyph-tile nav-glyph-tile-${escapeHtml(key)}" aria-hidden="true"><img src="${escapeHtml(src)}" alt="" width="15" height="15"></span>`;
  }
  if (icon === 'card:suite') {
    return '<span class="nav-card-mark nav-card-mark-suite" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4.5 10.6L12 4.5l7.5 6.1v7.6a1.8 1.8 0 0 1-1.8 1.8H6.3a1.8 1.8 0 0 1-1.8-1.8v-7.6Z" fill="#fff"/><path d="M9.4 13.8c.7.9 1.6 1.4 2.6 1.4s1.9-.5 2.6-1.4" stroke="#6d5dfc" stroke-width="1.9" stroke-linecap="round"/></svg></span>';
  }
  if (icon === 'card:agents') {
    return '<span class="nav-card-mark nav-card-mark-agents" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 2.4l2.2 1.6 2.7-.2 1.1 2.5 2.4 1.2-.2 2.7 1.6 2.2-1.6 2.2.2 2.7-2.4 1.2-1.1 2.5-2.7-.2L12 21.6l-2.2-1.6-2.7.2-1.1-2.5-2.4-1.2.2-2.7L2.2 12l1.6-2.2-.2-2.7 2.4-1.2 1.1-2.5 2.7.2L12 2.4Z" fill="#4f7cf7"/><path d="M8.8 12.2l2.1 2.1 4.4-4.5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  }
  return '';
}

function menuLink(item) {
  const [label, href, description, icon, badge, extra] = item;
  const seeAll = /^See /.test(label);
  const story = icon === 'story';
  const card = icon && icon.startsWith('card:');
  if (story) {
    return `<a class="nav-story"${linkAttributes(href)}><img src="/assets/marketing/customers/cartoon-network.svg" alt="Cartoon Network" width="72" height="28"><span>“${escapeHtml(label)}”</span><span class="nav-story-more">Read the story →</span></a>`;
  }
  const badgeHtml = badge ? `<span class="nav-badge nav-badge-${badge.toLowerCase()}">${escapeHtml(badge.toUpperCase())}</span>` : '';
  const desc = description && !/^(new|soon)$/i.test(description) ? `<span class="nav-desc">${escapeHtml(description)}</span>` : '';
  const more = extra ? `<span class="nav-more">${escapeHtml(extra)}</span>` : '';
  const klass = seeAll ? 'nav-see' : card ? 'nav-feature-card' : 'nav-item';
  return `<a class="${klass}"${linkAttributes(href)}>${navGlyph(icon)}<span class="nav-copy"><span class="nav-label">${escapeHtml(label)}${badgeHtml}</span>${desc}${more}</span></a>`;
}

function desktopDropdown(dropdown) {
  return `<button class="dropdown-toggle" type="button" aria-expanded="false" aria-controls="dropdown-${dropdown.id}" data-dropdown-toggle="${dropdown.id}">${dropdown.label}${chevron}</button>`;
}

function dropdownPanel(dropdown) {
  const columns = dropdown.columns.map(column => `<div class="nav-col ${column.title === 'Featured' || column.title === 'Customer Stories' ? 'nav-col-feature' : ''}"><h2>${escapeHtml(column.title)}</h2><div class="nav-col-list">${column.items.map(menuLink).join('')}</div></div>`).join('');
  return `<div id="dropdown-${dropdown.id}" class="dropdown-panel" data-dropdown="${dropdown.id}"><div class="nav-panel nav-panel-${dropdown.id}">${columns}</div></div>`;
}

function mobileGroup(dropdown) {
  return `<div class="py-1"><button class="flex min-h-14 w-full items-center justify-between text-left text-2xl font-semibold" type="button" aria-expanded="false" aria-controls="mobile-${dropdown.id}" data-mobile-submenu>${dropdown.label}<i class="fa-solid fa-angle-right text-base" aria-hidden="true"></i></button><div id="mobile-${dropdown.id}" class="hidden pb-4" data-mobile-panel>${dropdown.columns.map(column => `<div class="mb-4"><h2 class="mb-1 text-xs font-bold uppercase tracking-wider text-gray-500">${column.title}</h2>${column.items.map(item => `<a class="flex min-h-11 items-center py-2 text-base font-medium text-gray-700"${linkAttributes(item[1])}>${item[0]}</a>`).join('')}</div>`).join('')}</div></div>`;
}

function footerColumn(column) {
  return `<div><h2 class="mb-2 px-1 font-semibold text-black">${column.title}</h2><ul>${column.items.map(item => `<li><a class="flex min-h-8 items-center rounded-lg px-1 py-1 text-sm font-medium text-gray-600 hover:bg-white hover:text-black"${linkAttributes(item[1])}>${item[0]}</a></li>`).join('')}</ul></div>`;
}

function copyDirectory(source, destination) {
  if (!fs.existsSync(source)) return;
  fs.cpSync(source, destination, { recursive: true });
}

function siteHeader() {
  let header = fs.readFileSync(path.join(root, 'src/partials/header.html'), 'utf8');
  header = header.replace('{{desktopDropdowns}}', navigation.dropdowns.map(desktopDropdown).join('\n'));
  header = header.replace('{{desktopPanels}}', navigation.dropdowns.map(dropdownPanel).join('\n'));
  header = header.replace('{{mobileNavigation}}', navigation.dropdowns.map(mobileGroup).join('\n'));
  return header;
}

function stripBalancedElement(html, tagName, openTagRegex) {
  let out = html;
  let guard = 0;
  const openRe = new RegExp(`<${tagName}\\b`, 'gi');
  const closeRe = new RegExp(`</${tagName}\\s*>`, 'gi');
  while (guard++ < 12) {
    openTagRegex.lastIndex = 0;
    const m = openTagRegex.exec(out);
    if (!m) break;
    const start = m.index;
    let pos = start + m[0].length;
    let depth = 1;
    while (depth > 0 && pos < out.length) {
      openRe.lastIndex = pos;
      closeRe.lastIndex = pos;
      const nextOpen = openRe.exec(out);
      const nextClose = closeRe.exec(out);
      if (!nextClose) { pos = out.length; break; }
      if (nextOpen && nextOpen.index < nextClose.index) {
        depth++;
        pos = nextOpen.index + nextOpen[0].length;
      } else {
        depth--;
        pos = nextClose.index + nextClose[0].length;
      }
    }
    out = out.slice(0, start) + out.slice(pos);
  }
  return out;
}

function stripEmbeddedChrome(html) {
  let out = html;
  // 1. Legacy CuHome_footer__Gr3yF wrapper
  const marker = 'CuHome_footer__Gr3yF';
  const idx = out.lastIndexOf(marker);
  if (idx >= 0) {
    const start = out.lastIndexOf('<div', idx);
    const end = out.indexOf('</footer>', idx);
    if (start >= 0 && end >= 0) out = out.slice(0, start) + out.slice(end + '</footer>'.length);
  }
  // 2. Duplicate top announcement bar inside captured pages
  out = stripBalancedElement(out, 'a', /<a\b[^>]*data-testid=["']ui-made-with-clickup["'][^>]*>/i);
  // 3. Duplicate embedded site headers / navbars (including Astro SSR islands)
  out = stripBalancedElement(out, 'astro-island', /<astro-island\b[^>]*(?:PageNavigation|BottomNavigation|GlobalActionOverlays)[^>]*>/i);
  out = stripBalancedElement(out, 'nav', /<nav\b[^>]*data-testid=["'](?:ui-navigation|cu-navigation|cu-header|top-navigation)["'][^>]*>/i);
  out = stripBalancedElement(out, 'div', /<div\b[^>]*data-testid=["'](?:cu-navigation|top-navigation)["'][^>]*>/i);
  out = stripBalancedElement(out, 'header', /<header\b[^>]*data-testid=["'](?:cu-header|top-navigation)["'][^>]*>/i);
  out = stripBalancedElement(out, 'header', /<header\b[^>]*class=["'][^"']*\b(?:gb-site-header|cplh-header)\b[^"']*["'][^>]*>/i);
  out = stripBalancedElement(out, 'header', /<header\b[^>]*id=["']site-header["'][^>]*>/i);
  out = stripBalancedElement(out, 'div', /<div\b[^>]*id=["']site-header["'][^>]*>/i);
  // 4. Duplicate embedded site footers (v5.5, v4, WordPress, Astro) — never touches <blockquote><footer>
  out = stripBalancedElement(out, 'nav', /<nav\b[^>]*data-testid=["']ui-bottom-navigation-nav["'][^>]*>/i);
  out = stripBalancedElement(out, 'div', /<div\b[^>]*data-testid=["'](?:ui-bottom-navigation|bottom-navigation)["'][^>]*>/i);
  out = stripBalancedElement(out, 'div', /<div\b[^>]*class=["'][^"']*\bsite-footer\b[^"']*["'][^>]*>/i);
  out = stripBalancedElement(out, 'div', /<div\b[^>]*class=["'][^"']*\bbottom__group\b[^"']*["'][^>]*>/i);
  out = stripBalancedElement(out, 'nav', /<nav\b[^>]*class=["'][^"']*\bfooter-navigation\b[^"']*["'][^>]*>/i);
  out = stripBalancedElement(out, 'footer', /<footer\b[^>]*data-testid=["'](?:ui-bottom-navigation-footer|lp4-footer)["'][^>]*>/i);
  out = stripBalancedElement(out, 'footer', /<footer\b[^>]*class=["'][^"']*\b(?:gb-site-footer|Lp4Footer_wrapper|site-footer|site-info|cplh-footer|bottom__footer)\b[^"']*["'][^>]*>/i);
  out = stripBalancedElement(out, 'footer', /<footer\b[^>]*id=["'](?:site-footer|footer)["'][^>]*>/i);
  // 5. Neutralize remaining Astro island wrappers so zero cdn.web.clickup.com attributes remain
  out = out.replace(/<astro-island\b[^>]*>/gi, '<div class="cu-astro-island" style="display:contents">');
  out = out.replace(/<\/astro-island>/gi, '</div>');
  return out;
}

function renderClickUpPage(page) {
  const layout = fs.readFileSync(path.join(root, 'src/layouts/clickup.html'), 'utf8');
  const footer = page.footer === false ? '' : fs.readFileSync(path.join(root, 'src/partials/cu-footer.html'), 'utf8');
  const cssLinks = [
    ...(page.noOutputCss ? [] : [
      '  <link rel="stylesheet" href="/assets/vendor/fontawesome/css/all.min.css">',
      ...(page.outputCss ? ['  <link rel="stylesheet" href="/assets/css/output.css">'] : [])
    ]),
    ...(page.cssFiles || []).map(f => `  <link rel="stylesheet" href="/assets/cu-css/${f}">`)
  ].join('\n');
  const rawCta = fs.readFileSync(path.join(root, 'src/partials/cta.html'), 'utf8');
  const resolvedContent = page.keepOwnChrome
    ? String(page.content || '').replace(/{{cta}}/g, rawCta)
    : stripEmbeddedChrome(String(page.content || '').replace(/{{cta}}/g, rawCta));
  const values = {
    title: page.title,
    description: page.description,
    cssLinks,
    wrapperOpen: page.wrapperOpen || '<div data-testid="default-layout" data-content-source="next-static">',
    wrapperClose: page.wrapperClose || '</div>',
    header: page.keepOwnChrome ? '' : siteHeader(),
    content: resolvedContent,
    footer: page.keepOwnChrome ? '' : footer
  };
  let html = layout;
  for (const [key, value] of Object.entries(values)) html = html.replaceAll(`{{${key}}}`, value);
  html = html.replace('</body>', '  <script src="/assets/js/main.js" defer></script>\n</body>');
  const destination = path.join(dist, page.route, 'index.html');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
}

function renderDocsPage(page) {
  const layout = fs.readFileSync(path.join(root, 'src/layouts/docs.html'), 'utf8');
  const inlineStyles = fs.readFileSync(path.join(root, 'src/partials/docs-inline-styles.html'), 'utf8');
  const cssLinks = (page.cssFiles || []).map(f => `  <link rel="stylesheet" href="/assets/cu-css/${f}">`).join('\n');
  let html = layout;
  const values = {
    title: page.title,
    description: page.description || '',
    cssLinks,
    inlineStyles,
    bodyClass: page.bodyClass || '',
    content: page.content
  };
  for (const [key, value] of Object.entries(values)) {
    html = html.replaceAll(`{{${key}}}`, value);
  }
  const destination = path.join(dist, page.route, 'index.html');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
}

function renderSprawlPage(page) {
  const layout = fs.readFileSync(path.join(root, 'src/layouts/sprawl.html'), 'utf8');
  const inlineStyles = fs.readFileSync(path.join(root, 'src/partials/sprawl-inline-styles.html'), 'utf8');
  const cssLinks = (page.cssFiles || []).map(f => `  <link rel="stylesheet" href="/assets/cu-css/${f}">`).join('\n');
  let html = layout;
  const values = {
    title: page.title,
    description: page.description || '',
    cssLinks,
    inlineStyles,
    content: page.content
  };
  for (const [key, value] of Object.entries(values)) {
    html = html.replaceAll(`{{${key}}}`, value);
  }
  const destination = path.join(dist, page.route, 'index.html');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
}

const renderedExactRoutes = new Set();

function normalizeRouteKey(route) {
  if (!route || route === '/404.html') return route;
  const clean = String(route).split(/[?#]/)[0].replace(/\/+$/, '');
  return clean ? `${clean}/` : '/';
}

function renderPage(page) {
  const key = normalizeRouteKey(page.route);
  if (page.exact) renderedExactRoutes.add(key);
  else if (renderedExactRoutes.has(key)) return;
  if (page.layout === 'clickup') return renderClickUpPage(page);
  if (page.layout === 'docs') return renderDocsPage(page);
  if (page.layout === 'sprawl') return renderSprawlPage(page);
  const base = fs.readFileSync(path.join(root, 'src/layouts/base.html'), 'utf8');
  const footer = fs.readFileSync(path.join(root, 'src/partials/footer.html'), 'utf8');
  const values = {
    title: page.title,
    description: page.description,
    header: page.chrome === false ? '' : siteHeader(),
    content: page.content,
    footer: page.chrome === false ? '' : footer,
    desktopDropdowns: navigation.dropdowns.map(desktopDropdown).join('\n'),
    desktopPanels: navigation.dropdowns.map(dropdownPanel).join('\n'),
    mobileNavigation: navigation.dropdowns.map(mobileGroup).join('\n'),
    footerColumns: navigation.footer.map(footerColumn).join('\n'),
    year: new Date().getFullYear()
  };
  let html = base;
  for (const [key, value] of Object.entries(values)) html = html.replaceAll(`{{${key}}}`, value);
  html = html.replace(/{{cta}}/g, fs.readFileSync(path.join(root, 'src/partials/cta.html'), 'utf8'));
  const destination = page.route === '/404.html' ? path.join(dist, '404.html') : path.join(dist, page.route, 'index.html');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
}

function scrubDist() {
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'artifacts-demos') continue;
        walk(full);
        continue;
      }
      if (!entry.name.endsWith('.html')) continue;
      const html = fs.readFileSync(full, 'utf8');
      let next = html.replace(/(\bhref=)(?:"(https?:\/\/[^"]*|\/\/[^"]*)"|'(https?:\/\/[^']*|\/\/[^']*)')/gi, (all, pre, dUrl, sUrl) => {
        const q = dUrl !== undefined ? '"' : "'";
        const raw = (dUrl !== undefined ? dUrl : sUrl).trim();
        let mapped = toLocal(raw);
        if (/^(https?:|\/\/)/i.test(mapped)) {
          mapped = /twitter\.com|x\.com|facebook\.com|linkedin\.com/i.test(raw) ? '/community/' : '/';
        }
        return `${pre}${q}${mapped}${q}`;
      });
      // Guard relative <a href="/..."> links so any unbuilt deep route gracefully resolves to its closest local hub (0 internal 404s)
      next = next.replace(/(<a\b[^>]*?\bhref=)(["'])(\/[^#?"']*)\2/gi, (all, pre, q, rawPath) => {
        if (!rawPath || rawPath === '/' || rawPath.startsWith('/assets/')) return all;
        const clean = rawPath.replace(/\/+$/, '');
        if (fs.existsSync(path.join(dist, clean, 'index.html')) || fs.existsSync(path.join(dist, clean))) return all;
        const mapped = toLocal(rawPath);
        return `${pre}${q}${mapped}${q}`;
      });
      // Restore SVG sprite <use> hrefs accidentally rewritten to /teams/#...
      next = next.replace(/<use\b([^>]*?)\bhref=["']\/teams\/#([^"']+)["']([^>]*?)\bxlink:href=["'](\/assets\/[^"']+)["']([^>]*)>/gi, '<use$1href="$4"$3xlink:href="$4"$5>');
      next = next.replace(/<use\b([^>]*?)\bhref=["']\/teams\/#([^"']+)["']([^>]*)>/gi, '<use$1href="/assets/icons.svg#$2"$3>');
      // Promote lazy local <source data-src="/assets/..."> to live src and enable metadata preload
      next = next.replace(/<source\b([^>]*?)\bdata-src=(["'])(\/assets\/[^"']+)\2([^>]*)>/gi, (m, a, q, src, b) => {
        if (/\bsrc=/i.test(a + b)) return m;
        return `<source${a}src="${src}" data-src="${src}"${b}>`;
      });
      next = next.replace(/(<video\b[^>]*?)\bpreload=(["'])none\2/gi, '$1preload="metadata"');
      // Replace blank or external video <iframe> players (never touch local srcdoc demos) with local HTML5 video players
      next = next.replace(/<iframe\b([^>]*)><\/iframe>/gi, (tag, attrs) => {
        if (/\bsrcdoc=/i.test(attrs)) return tag;
        const srcMatch = attrs.match(/\bsrc=(["'])([^"']*)\1/i);
        const srcVal = srcMatch ? srcMatch[2].trim() : '';
        if (srcVal && srcVal.startsWith('/') && !srcVal.startsWith('//')) return tag;
        const isVertical = /FINASTRA|NAVIGATE|HAWK|width=["']607["']/i.test(attrs);
        const isImport = /Import from/i.test(attrs);
        const videoSrc = isVertical
          ? '/assets/videos/FINASTRA.mp4'
          : (isImport ? '/assets/cu-ext/m-9ef74b18-projects_tasks.mp4' : '/assets/cu-ext/m-a10db691-hero-appear-new.mp4');
        const clsMatch = attrs.match(/\bclass=(["'])([^"']+)\1/i);
        const cls = clsMatch ? clsMatch[2] : 'cu-local-video-embed';
        const titleMatch = attrs.match(/\btitle=(["'])([^"']+)\1/i);
        const label = titleMatch ? titleMatch[2] : 'ClickUp product walkthrough video';
        return `<video class="${cls}" aria-label="${label}" autoplay muted loop playsinline controls preload="metadata" style="width:100%;height:100%;object-fit:cover;border-radius:12px;background:#0b0c10;"><source src="${videoSrc}" type="video/mp4"></video>`;
      });
      next = next.replace(/<img\b[^>]*(?:verifi\.pdscrb\.com|t\.co\/(?:1\/)?i\/adsct|analytics\.twitter\.com|bat\.bing\.com|doubleclick\.net|googletagmanager\.com)[^>]*>/gi, '');
      next = next.replace(/<img\b([^>]*?)\bdata-lazy-src=(["'])(\/assets\/[^"']+)\2([^>]*)>/gi, (m, a, q, src, b) => {
        if (/\bsrc=/i.test(a + b)) return m;
        return `<img${a}src="${src}"${b}>`;
      });
      next = next.replace(/\bloading=(["'])lazy\1/gi, 'loading="eager"');
      next = next.replace(/\bdecoding=(["'])async\1/gi, 'decoding="sync"');
      next = next.replace(/\s+\bsizes=(["'])\1/gi, '');
      next = next.replace(/\s+target=["']_blank["']/gi, '');
      next = next.replace(/https?:\/\/(?:[\w.-]*\.)?(?:clickup\.com|sprawl\.work)[^\s"'<>)]*/gi, match => toLocal(match));
      if (next !== html) fs.writeFileSync(full, next);
    }
  };
  walk(dist);
}

function build() {
  renderedExactRoutes.clear();
  registerGapRoutes();
  const cleanDir = dir => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        cleanDir(full);
        try { fs.rmdirSync(full); } catch {}
      } else {
        try { fs.unlinkSync(full); } catch {}
      }
    }
  };
  try {
    fs.rmSync(dist, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 });
  } catch (err) {
    if (err.code !== 'EPERM' && err.code !== 'EBUSY') throw err;
    cleanDir(dist);
  }
  const standalone = process.argv.includes('--standalone');
  fs.mkdirSync(path.join(dist, 'assets/css'), { recursive: true });
  if (standalone) {
    copyDirectory(path.join(root, 'src/assets'), path.join(dist, 'assets'));
    copyDirectory(path.join(root, 'src/js'), path.join(dist, 'assets/js'));
  }
  fs.copyFileSync(path.join(root, '_redirects'), path.join(dist, '_redirects'));
  renderPage({
    exact: true,
    layout: 'clickup',
    route: '/',
    title: 'ClickUp™ | Maximize productivity • Software, AI, and humans converge',
    description: 'One Workspace built to think and work. ClickUp connects your work, knowledge, and conversations to AI that can find answers, take action, and build alongside you.',
    wrapperOpen: '<div class="isHomePage isStaticHomePage v4-homepage" id="gb-wrapper-home"><div data-testid="default-layout" data-content-source="next-static">',
    wrapperClose: '</div></div>',
    cssFiles: [
      'a38250de86c615bd.css', 'c77bd1c0c2769aa1.css', 'fefff07900ed2c11.css',
      'd7c986e28084d1dc.css', '6fc5f6528cac94ba.css', '1100dc73fc7cd898.css',
      '73c7b3a45b5eff95.css', 'b21d2547e2b04f63.css'
    ],
    content: fs.readFileSync(path.join(root, 'src/pages/home.html'), 'utf8')
  });
  renderPage({
    route: '/404.html', title: 'Page not found | ClickUp', description: 'The requested page could not be found.',
    content: fs.readFileSync(path.join(root, 'src/pages/404.html'), 'utf8')
  });

  renderPage({
    exact: true,
    layout: 'clickup',
    route: '/brain/',
    title: 'ClickUp Brain² | One AI to Replace them All',
    description: 'The best AI is your AI. Meet your company’s Brain²: multiplayer AI with your context, every model in one subscription, and a self-updating company brain.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="cu-dark-chrome Brain2_wrapper__ENQ1_ v5" data-testid="brain-2">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css', 'fefff07900ed2c11.css', '43572a7098d879d0.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain.html'), 'utf8')
  });
  renderPage({
    exact: true,
    layout: 'clickup',
    route: '/brain/agents/',
    title: 'ClickUp Super Agents | AI Agents That Work Like Human Teammates',
    description: 'Meet ClickUp Super Agents: AI teammates with infinite memory and knowledge that assign, message, mention, and work 24/7 alongside your team.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="SuperAgentsV2_navShell__YLU3p">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css', '2335dcdf8cdbe0a0.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-agents.html'), 'utf8')
  });
  renderPage({
    exact: true,
    layout: 'clickup',
    route: '/brain/artifacts/',
    title: 'ClickUp Brain Artifacts | Create Anything with AI',
    description: 'Your work of art. The world’s first personal software. Build beautiful views, dashboards, apps, decks, and web pages in minutes.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="cu-dark-chrome BrainArtifacts_wrapper__NHLgU v5" data-testid="brain-artifacts">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css', '426d2adf529a954f.css', 'ae76918da7e1b289.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-artifacts.html'), 'utf8')
  });
  renderPage({
    exact: true,
    layout: 'clickup',
    footer: false,
    route: '/brain/skills/',
    title: 'ClickUp Skills | Teach Brain² how your team works',
    description: 'Skills are instructions for Brain² that tell it how to handle a specific kind of work. Save one, and Brain² does that task your way every time.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="BrainSkills_root__lppg_ __variable_431c15 __variable_214d7e __variable_d8ebd1" data-loading="false">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css', 'a930f9e6add06a30.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-skills.html'), 'utf8')
  });
  renderPage({ route: '/features/', title: 'ClickUp™ Product Features', description: 'Explore connected ClickUp products and features.', content: core.featuresPage(features) });
  renderPage({
    exact: true,
    layout: 'clickup',
    route: '/pricing/',
    title: 'ClickUp Pricing and Plans',
    description: 'The best work solution, for the best price. Compare ClickUp Free Forever, Core, Business, Enterprise, and MAX plans.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="PricingV4_wrapper__wZjcU v4" data-testid="pricing">',
    wrapperClose: '</div></div>',
    cssFiles: [
      'a38250de86c615bd.css', '817a9a59c424a340.css', 'sw-css-b5519c78.css',
      '8c6a277905e3468a.css', 'sw-css-55e2f4de.css', 'sw-css-c33b6579.css',
      '54812e20f0e8ddab.css', 'sw-css-167187de.css', 'ebdaba14e6755841.css'
    ],
    content: fs.readFileSync(path.join(root, 'src/pages/pricing.html'), 'utf8')
  });
  const enterpriseConfig = {
    exact: true,
    layout: 'clickup',
    navCtas: 'enterprise',
    title: 'ClickUp Enterprise: AI That Works Across Your Enterprise | ClickUp',
    description: 'The AI infrastructure to power all your teams, systems, and business-critical workflows.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static">',
    wrapperClose: '</div>',
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css', 'c8572a266d9eb70a.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/enterprise.html'), 'utf8')
  };
  renderPage({ ...enterpriseConfig, route: '/plans/enterprise/' });
  renderPage({ ...enterpriseConfig, route: '/enterprise/' });
  const contactSalesConfig = {
    exact: true,
    layout: 'clickup',
    title: 'Contact our sales team | ClickUp™',
    description: 'Request a free 1:1 tailored consultation and demo with ClickUp sales.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="ContactSales_wrapper__s5O0o" data-testid="contact-sales">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css', '607a364fc4a571e1.css', 'forms2.css', 'forms2-theme-simple.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/contact-sales.html'), 'utf8')
  };
  renderPage({ ...contactSalesConfig, route: '/contact/contact-sales/' });
  renderPage({ ...contactSalesConfig, route: '/contact-sales/' });
  renderPage({ route: '/login/', title: 'Login demo | ClickUp', description: 'Frontend-only ClickUp login demonstration.', content: core.formPage('login') });
  renderPage({ route: '/signup/', title: 'Signup demo | ClickUp', description: 'Frontend-only ClickUp signup demonstration.', content: core.formPage('signup') });
  renderPage({ route: '/on-demand-demo/', title: 'Get a ClickUp demo', description: 'Request a tailored ClickUp walkthrough in this frontend demonstration.', content: core.formPage('demo') });
  renderPage({
    exact: true,
    layout: 'clickup',
    route: '/download/',
    title: 'Download ClickUp™ for Mac, Windows, iOS & Android',
    description: 'Download ClickUp on any device: Windows, Mac, Linux, iOS, Android, Brain MAX, and browser extensions.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="v3" data-testid="download">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css', 'b80190b31ca7e88d.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/download.html'), 'utf8')
  });

  renderPage({
    layout: 'clickup',
    route: '/brain/cloud-agents/',
    title: 'Cloud Agents | ClickUp',
    description: 'Assign work in ClickUp. Cloud Agents read the task, run in the cloud, and return a pull request in-thread.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div data-theme="dark" class="cu-dark-chrome brain-cloud-agents-page miner-page grid min-h-screen grid-rows-[auto_1fr_auto] bg-core-background-main text-core-text-main">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', '9a7d2d3a548f9577.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-cloud-agents.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/ambient-agents/',
    title: 'ClickUp Ambient Agents: AI That Works While You Work',
    description: 'ClickUp Ambient Agents are AI agents that work while you work. They can help you with your work, and they can help you with your life.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div data-theme="dark" class="cu-dark-chrome BrainAutopilotAgents_wrapper__GEIFm v4" data-testid="brain-autopilot-agents">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', 'ebdaba14e6755841.css', 'f8b819cc43b7e01b.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-ambient-agents.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/subagents/',
    title: 'Brain subagents | AI Agents That Work in Parallel',
    description: 'Ask Brain² for something big. It starts helper agents that explore, research or write in parallel and report back to the main chat.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="BrainVoice_page__lvuxI BrainSubagents_page__hLgY1"><div id="gb-wrapper"><div class="V3Layout_wrapper__NS50P v3Layout v3Layout v5">',
    wrapperClose: '</div></div></div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', 'ebdaba14e6755841.css', 'c77bd1c0c2769aa1.css', 'sw-css-8faff2c1.css', '804d5b9c28786b7d.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-subagents.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/workflows/',
    title: 'Agent Workflows: Map the Job Steps for AI to Handle | ClickUp',
    description: 'Map a job once on one canvas. Brain² and Super Agents run the steps, you approve the result, and every run builds on the last.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="cu-dark-chrome BrainWorkflows_landingApp__2vAEq awf-page BrainWorkflows_withBrainNav__kArCz" data-theme="dark" data-testid="brain-workflows">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', '8585c885a74f3100.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-workflows.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/browser-automation/',
    title: 'Browser automation in ClickUp Brain² | AI That Uses the Web',
    description: 'Ask Brain² to get something done on a website. It works in a live browser, shows each step and saves every session with a recording.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="BrainVoice_page__lvuxI BrainBrowserAutomation_page__ShfPP"><div id="gb-wrapper"><div class="V3Layout_wrapper__NS50P v3Layout v3Layout v5">',
    wrapperClose: '</div></div></div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', 'ebdaba14e6755841.css', 'c77bd1c0c2769aa1.css', 'sw-css-8faff2c1.css', '2244e51050027946.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-browser-automation.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/solutions/process-miner/',
    title: 'Process Miner | ClickUp',
    description: 'Automatically uncover and map every process happening within your company — even the ones nobody wrote down — and turn the confirmed ones into agents.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="cu-dark-chrome solutions-process-miner"><div class="ProcessMiner_root__XAeJ5 pm-root" data-theme="dark" data-testid="process-miner">',
    wrapperClose: '</div></div></div>',
    cssFiles: ['cu-process-miner.css', 'a38250de86c615bd.css', 'sw-css-449d76fd.css', 'ebdaba14e6755841.css', '1fee2947ea84a300.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/solutions-process-miner.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/custom-apps/',
    title: 'Custom Apps: Build the Tool Your Team Keeps Waiting For | ClickUp',
    description: 'Build the tool your team keeps waiting for. Describe it to Brain². Get a working Custom App built from the tasks, Docs, and people already in ClickUp.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div id="custom-apps-port" class="cu-dark-chrome fp-root hairline-page" data-accent="purple" data-theme="dark">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', 'bb1123c19d6126a4.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-custom-apps.html'), 'utf8')
  });
  renderPage({
    layout: 'docs',
    route: '/docs/connect-an-ai-assistant-to-clickups-mcp-server/',
    title: "ClickUp's MCP Server",
    description: "Learn about ClickUp's MCP Server so you can use your AI assistant with ClickUp!",
    bodyClass: 'body-none theme-line header-line header-bg-size-auto header-bg-pos-tl header-overlay-triangles reference-layout-row lumosity-dark is-hub-themed',
    cssFiles: [
      'ext-main.09457934d5ae1b569c63.css',
      'ext-Containers-EndUserContainer.b8f67d8827e404afc81d.css',
      'ext-ui-styles.396b4a675803f8aa9335.css',
      'ext-Header.615650407ea451b7a8e0.css',
      'ext-Doc.252ef00140ea8bb83a0b.css',
      'ext-3047.024d26b55621f9668b88.css',
      'ext-components-AIDropdown.99bc192bac06a6bceec5.css',
      'ext-Footer.769aa3e9fc194cc963d9.css',
      'ext-theme.43ca3ed1a70bdf4506d74e10db217a291bf8f3de.css',
      'ext-brand.600c5828cd5da9120ac95ad9a36b4be2063cfbe8.css',
      'ext-all.min.css',
      'cu-pages-8.css'
    ],
    content: fs.readFileSync(path.join(root, 'src/pages/docs-mcp-server.html'), 'utf8')
  });

  renderPage({
    layout: 'clickup',
    route: '/brain/max/',
    title: 'ClickUp Brain MAX | One AI to Replace them All',
    description: "The world's first neural network connecting projects, docs, people, and all of your company's knowledge with AI through ClickUp Brain MAX.",
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="cu-dark-chrome brain-max-control" data-testid="brain-max-control" data-theme="dark"><div class="BrainMax_wrapper__NGeYR v4" data-testid="brain-max">',
    wrapperClose: '</div></div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', '59cb75ae76155827.css', 'daadc6d1d8b70777.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-max.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/ai-notetaker/',
    title: 'AI Meeting Notetaker: Automate Meeting Notes with ClickUp™',
    description: "Automate meeting notes with ClickUp AI Notetaker. It's a meeting notetaker that records your meetings, resulting in searchable transcripts, smart summaries, and action items that can be converted to tasks.",
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="cu-dark-chrome BrainAiNotetaker_wrapper__zJDWj v4" data-testid="brain-ai-notetaker" data-theme="dark">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', 'ebdaba14e6755841.css', '3992e0e46e0153b9.css', '61b875d252f048e6.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-ai-notetaker.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/voice/',
    title: 'Talk to Brain² in ClickUp | Dictate or ask out loud',
    description: 'Speak to type in any app, polished as you talk. Or start a voice call with Brain² and hear answers built from your tasks.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="BrainVoice_page__lvuxI BrainVoiceScenes_scenes__rpJ_W"><div id="gb-wrapper"><div class="V3Layout_wrapper__NS50P v3Layout v3Layout v5">',
    wrapperClose: '</div></div></div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', 'ebdaba14e6755841.css', 'c77bd1c0c2769aa1.css', 'sw-css-8faff2c1.css', 'f2d90b63a2362661.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-voice.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/features/brain-in-slack/',
    title: 'Brain² in Slack: Work with ClickUp Brain without leaving Slack | ClickUp',
    description: '@mention Brain² in a Slack channel to get answers and move projects forward with your team, or DM it for help with your own work.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div id="bis-port" class="fp-root" data-accent="purple">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', '3c139803b5269dcc.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/features-brain-in-slack.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/context-engine/',
    title: 'Context Engine — AI Answers from Your Work — ClickUp',
    description: 'Brain² answers from your actual tasks, docs, and conversations. The Context Engine indexes continuously and cites every source.',
    wrapperOpen: '<div id="root"><div class="cu-dark-chrome landing-app miner-page v5" data-theme="dark">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'ce-index-Dfdj16yN.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-context-engine.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/enterprise-search/',
    title: 'Enterprise AI Search Software: All Your Work, One Search Away',
    description: 'Bring your teams, tools, and knowledge into one place, so that everyone can move faster together to get work done.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="cu-dark-chrome BrainSearch_wrapper__mp0av v4" data-testid="brain-search" data-theme="dark">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', 'ebdaba14e6755841.css', '3992e0e46e0153b9.css', '8cdc5e3d737f13c3.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-enterprise-search.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/projects/',
    title: 'AI Project Planner: Turn a chat into a project | ClickUp',
    description: "Ask Brain² to plan a launch, webinar, or offsite and it builds the project for you: goal, owners, due date, and tasks on one page your whole team can chat in.",
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="BrainProjects_page__aKY8b"><div id="gb-wrapper"><div class="V3Layout_wrapper__NS50P v3Layout v3Layout v5">',
    wrapperClose: '</div></div></div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', 'ebdaba14e6755841.css', 'c77bd1c0c2769aa1.css', 'sw-css-8faff2c1.css', 'a67a02ed18c18b4b.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-projects.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/brain/creative-studio/',
    title: 'Creative Studio: create and edit videos in ClickUp | ClickUp',
    description: 'Create and edit videos right in ClickUp. Ask Brain² for clips, images, and sound, then put it all together on a timeline. In beta through ClickUp Labs.',
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="cu-dark-chrome CreativeStudio_page__uxP_Z CreativeStudio_fullNav___7C_1 grid min-h-screen grid-rows-[auto_1fr_auto] bg-core-background-main" data-theme="dark">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', '2c5f871e8d89b27f.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/brain-creative-studio.html'), 'utf8')
  });
  renderPage({
    layout: 'clickup',
    route: '/labs/',
    title: 'ClickUp Labs | Try new features first | ClickUp',
    description: "Opt in to new ClickUp features from your profile settings and switch off any single Labs experiment you don't want.",
    wrapperOpen: '<div data-testid="default-layout" data-content-source="next-static"><div class="cu-labs-page">',
    wrapperClose: '</div></div>',
    cssFiles: ['a38250de86c615bd.css', 'sw-css-449d76fd.css', 'labs-web-ui-eea3183a.css', 'labs-index-d2f9f017.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/labs.html'), 'utf8')
  });
  renderPage({
    layout: 'sprawl',
    route: '/research/ai-workforce/',
    title: 'The AI Workforce | sprawl.work',
    description: "A white paper exploring AI's impact on the nature of work and companies and why ChatGPT has created a false sense of security",
    cssFiles: ['sprawl-ffa49949186b276d.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/research-ai-workforce.html'), 'utf8')
  });

  const featureSlugs22 = new Set(featurePages22.map(p => p.slug));
  for (const fp of featurePages22) {
    renderPage({
      exact: true,
      layout: 'clickup',
      route: fp.route,
      title: fp.title,
      description: fp.description,
      wrapperOpen: fp.wrapperOpen,
      wrapperClose: fp.wrapperClose,
      cssFiles: fp.cssFiles,
      content: fs.readFileSync(path.join(root, fp.contentFile), 'utf8')
    });
  }
  for (const manifestFile of ['src/data/templates-pages.json', 'src/data/artifacts-pages.json', 'src/data/blog-pages.json', 'src/data/sitewide-pages.json']) {
    const mp = path.join(root, manifestFile);
    if (!fs.existsSync(mp)) continue;
    const entries = JSON.parse(fs.readFileSync(mp, 'utf8'));
    for (const tp of entries) {
      const content = fs.readFileSync(path.join(root, tp.contentFile), 'utf8');
      for (const route of [tp.route, ...(tp.aliases || [])]) {
        if (renderedExactRoutes.has(normalizeRouteKey(route))) continue;
        addKnown(route);
        renderPage({
          exact: true,
          layout: tp.layout || 'clickup',
          keepOwnChrome: false,
          route,
          title: tp.title,
          description: tp.description,
          wrapperOpen: tp.wrapperOpen,
          wrapperClose: tp.wrapperClose,
          cssFiles: tp.cssFiles,
          content
        });
      }
    }
  }
  const clickupPagesPath = path.join(root, 'src/data/clickup-pages.json');
  if (fs.existsSync(clickupPagesPath)) {
    const clickupPages = JSON.parse(fs.readFileSync(clickupPagesPath, 'utf8'));
    for (const cp of clickupPages) {
      const content = fs.readFileSync(path.join(root, cp.contentFile), 'utf8');
      for (const route of [cp.route, ...(cp.aliases || [])]) {
        if (renderedExactRoutes.has(normalizeRouteKey(route))) continue;
        addKnown(route);
        renderPage({
          exact: true,
          layout: cp.layout || 'clickup',
          keepOwnChrome: Boolean(cp.keepOwnChrome),
          noOutputCss: cp.route === '/status/',
          bodyClass: cp.bodyClass || '',
          route,
          title: cp.title,
          description: cp.description,
          wrapperOpen: cp.wrapperOpen,
          wrapperClose: cp.wrapperClose,
          cssFiles: cp.route === '/status/' ? (cp.cssFiles || []).filter(f => f !== 'a38250de86c615bd.css') : cp.cssFiles,
          content
        });
      }
    }
  }
  const subLayout = {
    layout: 'clickup',
    outputCss: true,
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css']
  };
  renderPage({
    exact: true,
    layout: 'clickup',
    outputCss: true,
    route: '/help/',
    title: 'ClickUp Help Center',
    description: 'Search ClickUp Help Center guides, ClickUp Brain² docs, automations, integrations, and troubleshooting resources.',
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/help.html'), 'utf8')
  });
  renderPage({
    exact: true,
    layout: 'clickup',
    outputCss: true,
    route: '/university/',
    title: 'ClickUp University | Free Courses & Certifications',
    description: 'Master ClickUp with free self-paced courses, role-based learning paths, and official certifications.',
    cssFiles: ['a38250de86c615bd.css', 'ebdaba14e6755841.css', 'cu-pages-8.css'],
    content: fs.readFileSync(path.join(root, 'src/pages/university.html'), 'utf8')
  });
  for (const extraF of featureSubpages.extraFeatures) {
    renderPage({
      ...subLayout,
      route: `/features/${extraF.slug}/`,
      title: extraF.sourceTitle,
      description: extraF.description,
      content: catalog.featurePage(extraF, features)
    });
  }
  for (const art of featureSubpages.detailItems.articles) {
    renderPage({
      ...subLayout,
      route: art.href,
      title: `${art.title} | ClickUp`,
      description: art.detail.description,
      content: detailPage(art, 'articles', collections.articles)
    });
  }
  for (const tpl of featureSubpages.detailItems.templates) {
    renderPage({
      ...subLayout,
      route: tpl.href,
      title: `${tpl.title} | ClickUp Templates`,
      description: tpl.detail.description,
      content: detailPage(tpl, 'templates', collections.templates)
    });
  }
  renderPage({
    ...subLayout,
    route: '/free-tools/online-notepad/',
    title: 'Free Online Notepad | ClickUp',
    description: 'Write notes, build checklists, and organize your thoughts directly in your browser.',
    content: featureSubpages.onlineNotepadPage()
  });

  for (const feature of features) {
    if (featureSlugs22.has(feature.slug)) continue;
    renderPage({ route: `/features/${feature.slug}/`, title: feature.sourceTitle, description: feature.description, content: catalog.featurePage(feature, features) });
  }
  for (const page of aiPages) {
    if (['agents', 'artifacts', 'skills', 'cloud-agents', 'ambient-agents', 'subagents', 'workflows', 'browser-automation', 'custom-apps', 'max', 'ai-notetaker', 'voice', 'context-engine', 'enterprise-search', 'projects', 'creative-studio'].includes(page.slug)) continue;
    renderPage({ route: page.route, title: `${page.title} | ClickUp Brain²`, description: page.description, content: catalog.aiPage(page, aiPages) });
  }
  for (const page of solutions) {
    if (['/plans/enterprise', '/solutions/process-miner'].includes(page.path)) continue;
    renderPage({ route: page.route, title: `${page.title} | ClickUp`, description: page.description || `ClickUp for ${page.title}`, content: catalog.solutionPage(page, solutions) });
  }
  renderPage({ route: '/teams/', title: 'Project Management Solutions for Every Team | ClickUp™', description: 'The everything app, for every team.', content: catalog.solutionsIndex(solutions) });
  renderPage({ route: '/industries/', title: 'ClickUp Solutions by Industry', description: 'Explore ClickUp solutions by industry.', content: catalog.solutionsIndex(solutions, true) });

  const collectionConfigs = [
    { route: '/templates/', type: 'templates', title: 'Jumpstart productivity with ready-made templates', eyebrow: '1,000+ TEMPLATES', description: 'Start off on the right foot with ClickUp project templates for any kind of team.', items: collections.templates, sourceUrl: 'https://clickup.com/templates' },
    { route: '/integrations/', type: 'integrations', title: 'Connect over 1,000+ tools to ClickUp for free', eyebrow: 'INTEGRATIONS', description: 'Connect your tools, break down silos, and move work forward—all inside ClickUp.', items: collections.integrations, sourceUrl: 'https://clickup.com/integrations' },
    { route: '/blog/', type: 'blog', title: 'Project management tips & trends, delivered.', eyebrow: 'THE CLICKUP BLOG', description: 'Original content from the creators of ClickUp.', items: collections.articles, sourceUrl: 'https://clickup.com/blog', newsletter: true },
    { route: '/customers/', type: 'customers', title: 'Software replaced. Results delivered.', eyebrow: 'CUSTOMER STORIES', description: 'Discover how businesses use ClickUp to streamline workflows and achieve results.', items: collections.customers, sourceUrl: 'https://clickup.com/customers' },
    { route: '/videos/', type: 'videos', title: 'ClickUp’s Video Library', eyebrow: 'LEARN CLICKUP', description: 'A collection of videos to help you get started and customize your setup.', items: collections.videos, sourceUrl: 'https://clickup.com/videos' },
    { route: '/webinars/', type: 'webinars', title: 'Watch us build it, then go build yours.', eyebrow: 'CLICKUP WEBINARS', description: 'Live sessions and on-demand replays with ClickUp experts.', items: collections.webinars, sourceUrl: 'https://clickup.com/webinars' },
    { route: '/general-resources/guides-and-reports/', type: 'guides', title: 'ClickUp Guides & Playbooks', eyebrow: 'GUIDES & REPORTS', description: 'Actionable guides, playbooks, and productivity insights.', items: collections.guides, sourceUrl: 'https://clickup.com/general-resources/guides-and-reports' },
    { route: '/partners/', type: 'partners', title: 'Connect with verified ClickUp partners', eyebrow: 'PARTNER DIRECTORY', description: 'Find consultants and solution partners who can help you unlock more value with ClickUp.', items: collections.partners, sourceUrl: 'https://clickup.com/partners' },
    { route: '/resources/', type: 'resources', title: 'Learn, build, and get more done', eyebrow: 'CLICKUP RESOURCES', description: 'Explore articles, templates, videos, guides, and customer stories in one local resource library.', items: collections.resources, sourceUrl: 'https://clickup.com/blog' },
    { route: '/compare/', type: 'comparisons', title: 'Why teams are switching to ClickUp', eyebrow: 'COMPARE CLICKUP', description: 'One converged platform for all your work, powered by context-aware AI across projects, knowledge, and communication.', items: comparisons, sourceUrl: 'https://clickup.com/compare' }
  ];
  collectionConfigs.push(
    { route: '/events/', type: 'events', title: 'ClickUp Events', eyebrow: 'CLICKUP COMMUNITY EVENTS', description: 'Sharper conversations on productivity, collaboration, AI, and the future of work.', items: companyData.events, sourceUrl: 'https://clickup.com/events' },
    { route: '/press/', type: 'press', title: 'ClickUp in the press', eyebrow: 'PRESS & NEWS', description: 'Stories, shoutouts, and spotlights on ClickUp.', items: companyData.press, sourceUrl: 'https://clickup.com/press' },
    { route: '/research/', type: 'research', title: 'Workplace Productivity Research', eyebrow: 'ORIGINAL RESEARCH', description: 'Original workplace research on AI, meetings, communication, apps, and productivity.', items: companyData.research, sourceUrl: 'https://clickup.com/research' }
  );
  for (const config of collectionConfigs) renderPage({ route: config.route, title: `${config.title} | ClickUp`, description: config.description, content: collectionPage(config) });
  for (const [type, items] of Object.entries({ articles: collections.articles, templates: collections.templates, integrations: collections.integrations, customers: collections.customers })) {
    for (const item of items) renderPage({ route: item.href, title: `${item.detail.sourceTitle || item.title}`, description: item.detail.description || item.description, content: detailPage(item, type, items) });
  }
  for (const page of comparisons) renderPage({ route: page.route, title: page.sourceTitle, description: page.description, content: comparisonPage(page, comparisons) });
  renderPage({ route: '/professional-services/', title: 'Professional Services | ClickUp', description: 'Hands-on onboarding, integration, consulting, and training help.', content: catalog.referenceLanding('/professional-services', { eyebrow: 'PROFESSIONAL SERVICES', icon: 'fa-graduation-cap' }) });
  renderPage({ route: '/support-services/', title: 'Support Services | ClickUp', description: 'Explore ClickUp support services.', content: catalog.referenceLanding('/support-services', { eyebrow: 'PREMIUM SUPPORT', icon: 'fa-headset' }) });
  renderPage({ route: '/v4/', title: 'ClickUp 4.0 | The Future of Work', description: 'Explore the next era of convergence in ClickUp 4.0.', content: catalog.referenceLanding('/v4', { eyebrow: 'NEW · CLICKUP 4.0', image: '/assets/images/Projects.png', icon: 'fa-wand-magic-sparkles' }) });
  renderPage({ route: '/brain/compare/', title: 'Brain² vs. ChatGPT, Claude & Gemini | ClickUp', description: 'Compare Brain² with general-purpose AI tools using verified current content.', content: catalog.referenceLanding('/brain/compare', { eyebrow: 'BRAIN² COMPARISON', image: '/assets/images/clickup-brain-2.webp', icon: 'fa-brain' }) });
  renderPage({ route: '/about/', title: 'About ClickUp', description: 'The convergence of software, AI, and humans.', content: company.aboutPage() });
  renderPage({ route: '/careers/', title: 'Careers | ClickUp', description: 'Change your life with ClickUp.', content: company.careersPage() });
  renderPage({ route: '/partners/affiliates/', title: 'ClickUp Affiliate Program', description: 'Join the ClickUp affiliate and referral program.', content: catalog.referenceLanding('/partners/affiliates', { eyebrow: 'AFFILIATES & REFERRALS', icon: 'fa-handshake' }) });
  renderPage({ route: '/reviews/', title: 'ClickUp Reviews', description: 'People love ClickUp, based on 10,000+ reviews.', content: company.reviewsPage() });
  renderPage({ route: '/brand/', title: 'ClickUp Brand Assets & Guidelines', description: 'ClickUp brand principles, assets, and references.', content: company.brandPage() });
  renderPage({ route: '/community/', title: 'ClickUp Community', description: 'Join the global ClickUp community.', content: company.communityPage() });
  renderPage({ route: '/import/', title: 'Import any tool into ClickUp', description: 'Explore current ClickUp import destinations.', content: company.importPage() });
  for (const route of Object.keys(legalPages)) renderPage({ route: `${route}/`, title: `${legalPages[route].title} | ClickUp`, description: `Captured public ClickUp ${legalPages[route].title} with an authoritative source link.`, content: legalPage(route) });
  renderPage({ route: '/terms/accessibility/', title: 'Accessibility statement | Website replica', description: 'Accessibility commitments and verification notes for this static website replica.', content: accessibilityPage() });
  const hubDetails = detailRecords(hubPages);
  for (const page of [...hubPages, ...hubDetails]) addKnown(page.route);
  for (const page of hubPages) {
    if (renderedExactRoutes.has(normalizeRouteKey(page.route))) continue;
    renderPage({ route: page.route, title: page.title, description: page.description, content: renderHub(page) });
    const destination = path.join(dist, page.route, 'index.html');
    fs.writeFileSync(destination, rewriteDocument(fs.readFileSync(destination, 'utf8'), page.route));
  }
  for (const detail of hubDetails) {
    if (renderedExactRoutes.has(normalizeRouteKey(detail.route))) continue;
    renderPage({ route: detail.route, title: `${detail.title} | ClickUp`, description: detail.description || detail.summary || detail.title, content: renderDetail(detail) });
    const destination = path.join(dist, detail.route, 'index.html');
    fs.writeFileSync(destination, rewriteDocument(fs.readFileSync(destination, 'utf8'), detail.route));
  }
  for (const page of marketingPages) {
    if (renderedExactRoutes.has(normalizeRouteKey(page.route))) continue;
    renderPage({ route: page.route, title: page.title, description: page.description, content: renderMarketing(page) });
    if (page.route === '/plans/enterprise/' && !renderedExactRoutes.has('/enterprise/')) renderPage({ route: '/enterprise/', title: page.title, description: page.description, content: renderMarketing(page) });
    for (const route of page.route === '/plans/enterprise/' ? [page.route, '/enterprise/'] : [page.route]) {
      if (renderedExactRoutes.has(normalizeRouteKey(route))) continue;
      const destination = path.join(dist, route, 'index.html');
      fs.writeFileSync(destination, rewriteDocument(fs.readFileSync(destination, 'utf8'), route));
    }
  }
  writeGapPages(renderPage, dist);
  scrubDist();
  console.log('Static pages generated in dist/.');
}

module.exports = { build, renderPage, escapeHtml, linkAttributes, copyDirectory, root, dist };

if (require.main === module) build();
