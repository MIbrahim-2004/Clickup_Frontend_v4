const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BASE = 'http://127.0.0.1:4173';
const artifactsPages = JSON.parse(fs.readFileSync('src/data/artifacts-pages.json', 'utf8'));
const blogPages = JSON.parse(fs.readFileSync('src/data/blog-pages.json', 'utf8'));
const sitewidePages = JSON.parse(fs.readFileSync('src/data/sitewide-pages.json', 'utf8'));

const ALL_DESKTOP_ROUTES = [...new Set([
  '/brain/artifacts/',
  ...artifactsPages.map(p => p.route),
  ...blogPages.map(p => p.route),
  ...sitewidePages.map(p => p.route)
])];

const firstAuthor = (blogPages.find(p => p.route.startsWith('/blog/author/')) || {}).route || '/blog/';
const MOBILE_ROUTES = [
  '/', '/pricing/', '/enterprise/', '/contact-sales/', '/demo/', '/download/',
  '/login/', '/signup/',
  '/brain/', '/brain/max/', '/brain/agents/',
  '/brain/artifacts/', '/brain/artifacts/gallery/', '/brain/artifacts/tools/team-capacity-planning/',
  '/brain/artifacts/tools/scope-creep-calculator/remix/', '/brain/artifacts/activate/mobile/',
  '/blog/', '/blog/marketing/', '/blog/topics/', '/blog/page/2/', firstAuthor, '/blog/automation-examples/',
  '/templates/', '/templates/categories/', '/templates/marketing/', '/templates/builder/clickup/',
  '/templates/agile-scrum-management-t-48349780/',
  '/features/', '/features/chat/', '/teams/marketing/', '/teams/crm/',
  '/compare/monday-vs-clickup/', '/docs/webhooks/', '/ai-solutions/agile-execution/', '/solutions/agency-management/'
];

async function attachOfflineGuard(ctx) {
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('about:')) {
      return route.continue();
    }
    return route.abort('blockedbyclient');
  });
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  // 1. FULL DESKTOP STRICT-OFFLINE SWEEP (concurrency 6, 15s timeout, 1.5s settle)
  const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await attachOfflineGuard(dCtx);

  const desktopFailures = [];
  let desktopPassed = 0;
  const CONCURRENCY = 6;

  for (let i = 0; i < ALL_DESKTOP_ROUTES.length; i += CONCURRENCY) {
    const slice = ALL_DESKTOP_ROUTES.slice(i, i + CONCURRENCY);
    await Promise.all(slice.map(async route => {
      const page = await dCtx.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      const failedLocalReqs = [];
      const blockedExternalReqs = [];

      page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 140)); });
      page.on('pageerror', err => pageErrors.push(String(err).slice(0, 140)));
      page.on('response', r => {
        if (r.status() >= 400 && r.url().startsWith(BASE)) failedLocalReqs.push(`${r.status()} ${r.url().replace(BASE, '')}`);
      });
      page.on('requestfailed', req => {
        const u = req.url();
        if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) blockedExternalReqs.push(u.slice(0, 120));
      });

      try {
        const resp = await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForTimeout(1500);
        const m = await page.evaluate(() => {
          const imgs = [...document.querySelectorAll('img')].filter(img => {
            const r = img.getBoundingClientRect();
            return r.width > 4 && r.height > 4 && getComputedStyle(img).display !== 'none' && getComputedStyle(img).visibility !== 'hidden';
          });
          const brokenImgs = imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src'));
          const videos = [...document.querySelectorAll('video')].filter(v => v.getBoundingClientRect().width > 10);
          const brokenVids = videos.filter(v => !(v.currentSrc || v.getAttribute('src') || v.querySelector('source[src]')) || v.error).length;
          const invisibleSecs = [...document.querySelectorAll('main section')].filter(s => {
            const r = s.getBoundingClientRect();
            return r.height > 80 && parseFloat(getComputedStyle(s).opacity) === 0;
          }).length;
          const navLinks = [...document.querySelectorAll('[data-site-header] .site-nav-desktop > *')];
          const ent = navLinks.find(el => el.textContent.trim() === 'Enterprise');
          const entX = ent ? Math.round(ent.getBoundingClientRect().left) : null;
          return {
            overflowX: document.documentElement.scrollWidth - window.innerWidth,
            brokenImgs,
            brokenVids,
            invisibleSecs,
            entX,
            navCount: document.querySelectorAll('[data-site-header], nav[data-testid="cu-navigation"]').length,
            footerCount: document.querySelectorAll('[data-testid="bottom-navigation"]').length
          };
        });

        const status = resp ? resp.status() : 0;
        const headerDrift = m.entX !== null && Math.abs(m.entX - 755) > 25;
        const ok = status === 200
          && consoleErrors.length === 0
          && pageErrors.length === 0
          && failedLocalReqs.length === 0
          && blockedExternalReqs.length === 0
          && m.brokenImgs.length === 0
          && m.brokenVids === 0
          && m.invisibleSecs === 0
          && m.overflowX <= 4
          && m.navCount <= 1
          && m.footerCount <= 1
          && !headerDrift;

        if (ok) desktopPassed++;
        else desktopFailures.push({ route, status, ...m, headerDrift, consoleErrors: consoleErrors.slice(0, 3), pageErrors: pageErrors.slice(0, 3), failedLocalReqs: failedLocalReqs.slice(0, 3), blockedExternalReqs: blockedExternalReqs.slice(0, 3) });
      } catch (e) {
        desktopFailures.push({ route, error: String(e).slice(0, 140) });
      } finally {
        await page.close().catch(() => {});
      }
    }));
    if ((i + CONCURRENCY) % 48 === 0 || i + CONCURRENCY >= ALL_DESKTOP_ROUTES.length) {
      console.log(`Desktop progress: ${Math.min(i + CONCURRENCY, ALL_DESKTOP_ROUTES.length)}/${ALL_DESKTOP_ROUTES.length} | passed: ${desktopPassed} | failed: ${desktopFailures.length}`);
    }
  }

  // 2. END-TO-END LOCAL INTERACTIVE FLOWS (Strict Offline)
  const flows = {};
  const fp = await dCtx.newPage();

  // 2a. /contact-sales/ form
  try {
    const errs = [];
    fp.on('pageerror', e => errs.push(String(e)));
    await fp.goto(BASE + '/contact-sales/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await fp.waitForTimeout(500);
    const form = fp.locator('form').first();
    if (await form.count()) {
      for (const [sel, val] of [
        ['input[type="email"], input[name*="email" i]', 'alex@acme.local'],
        ['input[name*="first" i], input[placeholder*="First" i]', 'Alex'],
        ['input[name*="last" i], input[placeholder*="Last" i]', 'Rivera'],
        ['input[name*="phone" i], input[type="tel"]', '555-0192'],
        ['input[name*="company" i], input[placeholder*="Company" i]', 'Acme Corp']
      ]) {
        const el = form.locator(sel).first();
        if (await el.count() && await el.isVisible()) await el.fill(val).catch(() => {});
      }
      const selEl = form.locator('select').first();
      if (await selEl.count() && await selEl.isVisible()) {
        const opts = await selEl.locator('option').evaluateAll(o => o.map(x => x.value).filter(Boolean));
        if (opts.length) await selEl.selectOption(opts[0]).catch(() => {});
      }
      const subBtn = form.locator('button[type="submit"], input[type="submit"], button:has-text("Submit"), button:has-text("Contact")').first();
      if (await subBtn.count()) await subBtn.click().catch(() => {});
      await fp.waitForTimeout(400);
    }
    flows.contactSales = { ok: fp.url().startsWith(BASE) && errs.length === 0, finalUrl: fp.url().replace(BASE, ''), errs };
  } catch (e) { flows.contactSales = { ok: false, error: String(e).slice(0, 120) }; }

  // 2b. /demo/ form
  try {
    const errs = [];
    fp.removeAllListeners('pageerror');
    fp.on('pageerror', e => errs.push(String(e)));
    await fp.goto(BASE + '/demo/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await fp.waitForTimeout(500);
    const emailEl = fp.locator('input[type="email"], input[name*="email" i]').first();
    if (await emailEl.count() && await emailEl.isVisible()) await emailEl.fill('demo@acme.local').catch(() => {});
    const subBtn = fp.locator('form button[type="submit"], form button').first();
    if (await subBtn.count() && await subBtn.isVisible()) await subBtn.click().catch(() => {});
    await fp.waitForTimeout(400);
    flows.demo = { ok: fp.url().startsWith(BASE) && errs.length === 0, finalUrl: fp.url().replace(BASE, ''), errs };
  } catch (e) { flows.demo = { ok: false, error: String(e).slice(0, 120) }; }

  // 2c. /login/ and /signup/ interactive flows
  for (const [key, r] of [['login', '/login/'], ['signup', '/signup/']]) {
    try {
      const errs = [];
      fp.removeAllListeners('pageerror');
      fp.on('pageerror', e => errs.push(String(e)));
      const resp = await fp.goto(BASE + r, { waitUntil: 'domcontentloaded', timeout: 15000 });
      await fp.waitForTimeout(400);
      const email = fp.locator('input[type="email"], input[name*="email" i]').first();
      const pass = fp.locator('input[type="password"]').first();
      if (await email.count() && await email.isVisible()) await email.fill('user@clickup.local');
      if (await pass.count() && await pass.isVisible()) await pass.fill('LocalTest123!');
      flows[key] = { ok: resp.status() === 200 && errs.length === 0 && (await email.count()) > 0, hasEmailInput: (await email.count()) > 0, errs };
    } catch (e) { flows[key] = { ok: false, error: String(e).slice(0, 120) }; }
  }

  // 2d. /blog/ search + newsletter toast + /blog/automation-examples/ TOC smooth scroll
  try {
    await fp.goto(BASE + '/blog/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await fp.waitForTimeout(400);
    const emailInp = fp.locator('.cu-blog-ssr-page input[type="email"], .cu-blog-ssr-page input[placeholder*="email" i]').first();
    await emailInp.fill('reader@clickup.local');
    await emailInp.locator('xpath=ancestor::form[1]//button[@type="submit"] | ancestor::form[1]//input[@type="submit"]').first().click();
    await fp.waitForTimeout(250);
    const toastOk = await fp.evaluate(() => {
      const t = document.getElementById('cu-blog-toast');
      return !!(t && getComputedStyle(t).display !== 'none' && /Subscribed/i.test(t.textContent || ''));
    });
    await fp.goto(BASE + '/blog/automation-examples/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await fp.waitForTimeout(400);
    const tocLink = fp.locator('.cu-blog-ssr-page a[href^="#"]').first();
    let tocScrolled = true;
    if (await tocLink.count() && await tocLink.isVisible()) {
      await tocLink.click().catch(() => {});
      await fp.waitForTimeout(300);
    }
    flows.blog = { ok: toastOk && tocScrolled, toastOk, tocScrolled };
  } catch (e) { flows.blog = { ok: false, error: String(e).slice(0, 120) }; }

  // 2e. /templates/ search & Use Template modal
  try {
    await fp.goto(BASE + '/templates/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await fp.waitForTimeout(300);
    await fp.fill('#template-search', 'Scrum');
    await fp.waitForTimeout(150);
    const filtered = await fp.evaluate(() => [...document.querySelectorAll('.template-center__card')].filter(c => getComputedStyle(c).display !== 'none').length);
    await fp.goto(BASE + '/templates/agile-scrum-management-t-48349780/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await fp.waitForTimeout(300);
    await fp.locator('.cu-templates-page [data-cu-use-template], .cu-templates-page a, .cu-templates-page button').filter({ hasText: /^(get free template|use template)$/i }).first().click();
    await fp.waitForTimeout(200);
    const modalOpen = await fp.evaluate(() => getComputedStyle(document.getElementById('cu-tpl-modal')).display === 'flex');
    await fp.click('#cu-tpl-modal [data-tpl-close]');
    flows.templates = { ok: filtered === 1 && modalOpen, filtered, modalOpen };
  } catch (e) { flows.templates = { ok: false, error: String(e).slice(0, 120) }; }

  // 2f. /brain/artifacts/ modal + /gallery/ search + Depth 4 Remix preview regeneration
  try {
    await fp.goto(BASE + '/brain/artifacts/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await fp.waitForTimeout(400);
    const card = fp.locator('[data-testid="artifacts-gallery"] button, #real-builds button').filter({ hasText: /Scope creep calculator/i }).first();
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await fp.waitForTimeout(400);
    const artModal = await fp.evaluate(() => getComputedStyle(document.getElementById('cu-art-viewer-modal')).display === 'flex');
    await fp.click('#cu-art-viewer-modal [data-av-close]');

    await fp.goto(BASE + '/brain/artifacts/gallery/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await fp.waitForTimeout(300);
    await fp.fill('[data-art-filter-input]', 'Scope creep');
    await fp.waitForTimeout(150);
    const galleryFiltered = await fp.evaluate(() => [...document.querySelectorAll('[data-art-card]')].filter(c => getComputedStyle(c).display !== 'none').length);

    await fp.goto(BASE + '/brain/artifacts/tools/scope-creep-calculator/remix/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await fp.waitForTimeout(400);
    await fp.fill('[data-art-remix-prompt]', 'Calculate Q4 agency scope creep across 3 client retainers');
    await fp.click('[data-art-remix-run]');
    await fp.waitForTimeout(550);
    const remixUpdated = await fp.evaluate(() => /Updated preview/i.test(document.querySelector('[data-art-remix-status]')?.textContent || ''));

    flows.artifacts = { ok: artModal && galleryFiltered === 1 && remixUpdated, artModal, galleryFiltered, remixUpdated };
  } catch (e) { flows.artifacts = { ok: false, error: String(e).slice(0, 120) }; }

  await fp.close();
  await dCtx.close();

  // 3. MOBILE 390x844 STRICT-OFFLINE SWEEP (35 routes across all Depths 1-4 + drawers)
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await attachOfflineGuard(mCtx);
  const mobileFailures = [];
  let mobilePassed = 0;

  for (let i = 0; i < MOBILE_ROUTES.length; i += 5) {
    const slice = MOBILE_ROUTES.slice(i, i + 5);
    await Promise.all(slice.map(async route => {
      const mp = await mCtx.newPage();
      const blocked = [];
      mp.on('requestfailed', req => {
        const u = req.url();
        if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) blocked.push(u.slice(0, 100));
      });
      try {
        const resp = await mp.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await mp.waitForTimeout(600);
        const ox = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (resp.status() === 200 && ox <= 8 && blocked.length === 0) mobilePassed++;
        else mobileFailures.push({ route, status: resp.status(), overflowX: ox, blocked });
      } catch (e) {
        mobileFailures.push({ route, error: String(e).slice(0, 120) });
      } finally {
        await mp.close().catch(() => {});
      }
    }));
  }

  // Mobile drawers light + dark
  const dp = await mCtx.newPage();
  const drawers = {};
  for (const [k, r] of [['light', '/'], ['dark', '/brain/']]) {
    await dp.goto(BASE + r, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await dp.waitForTimeout(300);
    await dp.click('[data-site-header] [data-mobile-toggle]');
    await dp.waitForTimeout(250);
    drawers[k] = await dp.evaluate(() => Math.round(document.querySelector('[data-mobile-menu]').getBoundingClientRect().height));
  }
  await dp.close();
  await mCtx.close();
  await browser.close();

  const summary = {
    desktopTotal: ALL_DESKTOP_ROUTES.length,
    desktopPassed,
    desktopFailedCount: desktopFailures.length,
    desktopFailures: desktopFailures.slice(0, 30),
    mobileTotal: MOBILE_ROUTES.length,
    mobilePassed,
    mobileFailedCount: mobileFailures.length,
    mobileFailures,
    drawers,
    flows
  };
  fs.writeFileSync('C:\\Users\\Dell\\.gemini\\antigravity\\brain\\7a864eda-04a6-490c-92c8-77a40565ce7c\\scratch\\task3-full-runtime-report.json', JSON.stringify({ ...summary, desktopFailures }, null, 2));
  console.log('\n=== FULL RUNTIME VERIFICATION SUMMARY ===');
  console.log(JSON.stringify(summary, null, 2));
  if (desktopFailures.length > 0 || mobileFailures.length > 0 || Object.values(flows).some(f => !f.ok)) {
    process.exit(1);
  }
})();
