const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BASE = 'http://127.0.0.1:4173';
const demosDir = path.resolve('src/assets/artifacts-demos');
const files = fs.readdirSync(demosDir).filter(f => f.endsWith('.html')).sort();

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });

  // Strict offline guard: ABORT every single non-localhost network request!
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('about:')) {
      return route.continue();
    }
    return route.abort('blockedbyclient');
  });

  const results = [];
  for (let i = 0; i < files.length; i += 6) {
    const slice = files.slice(i, i + 6);
    await Promise.all(slice.map(async f => {
      const page = await ctx.newPage();
      const blockedExternal = [];
      const consoleErrors = [];
      const pageErrors = [];
      page.on('requestfailed', req => {
        const u = req.url();
        if (!u.startsWith(BASE)) blockedExternal.push(u);
      });
      page.on('console', msg => {
        if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 140));
      });
      page.on('pageerror', err => pageErrors.push(String(err).slice(0, 140)));

      try {
        const resp = await page.goto(`${BASE}/assets/artifacts-demos/${f}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForTimeout(900);
        const m = await page.evaluate(async () => {
          const imgs = [...document.querySelectorAll('img')].filter(i => i.getBoundingClientRect().width > 4);
          await Promise.all(imgs.map(i => i.complete ? Promise.resolve() : new Promise(r => { i.onload = r; i.onerror = r; setTimeout(r, 2500); })));
          const textLen = (document.body.innerText || '').trim().length;
          const brokenImgs = imgs.filter(i => i.naturalWidth === 0).length;
          const interactiveCount = document.querySelectorAll('button, input, select, [role="tab"], a').length;
          return { textLen, brokenImgs, interactiveCount };
        });
        // Click first visible button if safe (non-navigation) to verify interactivity without JS crash
        const btn = page.locator('button:visible').first();
        if (await btn.count()) {
          await btn.click({ timeout: 2000 }).catch(() => {});
          await page.waitForTimeout(150);
        }
        results.push({
          file: f,
          status: resp.status(),
          ok: resp.status() === 200 && m.textLen > 30 && m.brokenImgs === 0 && blockedExternal.length === 0 && consoleErrors.length === 0 && pageErrors.length === 0,
          ...m,
          blockedExternal,
          consoleErrors,
          pageErrors
        });
      } catch (e) {
        results.push({ file: f, ok: false, error: String(e).slice(0, 140) });
      } finally {
        await page.close().catch(() => {});
      }
    }));
  }

  await ctx.close();
  await browser.close();

  const failed = results.filter(r => !r.ok);
  console.log(JSON.stringify({
    totalTested: results.length,
    passedOffline: results.length - failed.length,
    failedCount: failed.length,
    totalBlockedExternalReqs: results.reduce((a, r) => a + (r.blockedExternal?.length || 0), 0),
    totalConsoleErrors: results.reduce((a, r) => a + (r.consoleErrors?.length || 0), 0),
    totalPageErrors: results.reduce((a, r) => a + (r.pageErrors?.length || 0), 0),
    failed
  }, null, 2));
  if (failed.length) process.exit(1);
})();
