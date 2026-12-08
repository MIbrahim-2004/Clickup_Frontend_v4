const fs = require('fs');
const path = require('path');

const DIST = path.resolve('dist');
const SRC_ASSETS = path.resolve('src/assets');
const SRC_JS = path.resolve('src/js');

let totalHtmlRoutes = 0;
let totalArtifactDemos = 0;
let totalCssFiles = 0;
let extAHref = 0;
let extMediaUrls = new Set();
let extCssUrls = new Set();
let trackingPixels = 0;
let missingLocalAssets = new Set();
let brokenInternal404s = 0;
let dupNav = 0;
let dupFoot = 0;

function checkLocalAsset(urlPath) {
  if (!urlPath || !urlPath.startsWith('/assets/')) return;
  let clean = urlPath.split(/[?#]/)[0];
  try { clean = decodeURIComponent(clean); } catch {}
  const inDist = path.join(DIST, clean.slice(1));
  if (fs.existsSync(inDist)) return;
  if (clean.startsWith('/assets/js/')) {
    const inSrcJs = path.join(SRC_JS, clean.slice('/assets/js/'.length));
    if (fs.existsSync(inSrcJs)) return;
  }
  const inSrcAssets = path.join(SRC_ASSETS, clean.slice('/assets/'.length));
  if (fs.existsSync(inSrcAssets)) return;
  missingLocalAssets.add(clean);
}

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { walk(full); continue; }

    // 1. Audit CSS files in dist/assets/
    if (e.name.endsWith('.css')) {
      totalCssFiles++;
      const css = fs.readFileSync(full, 'utf8');
      for (const m of css.matchAll(/url\(\s*(['"]?)(https?:\/\/[^)'"]+|\/\/[^)'"]+)\1\s*\)/gi)) {
        if (!/w3\.org\/2000\/svg/i.test(m[2])) extCssUrls.add(`${path.relative(DIST, full)} -> ${m[2]}`);
      }
      for (const m of css.matchAll(/url\(\s*(['"]?)(\/assets\/[^)'"]+)\1\s*\)/gi)) {
        checkLocalAsset(m[2]);
      }
      continue;
    }

    if (!e.name.endsWith('.html')) continue;
    const isDemo = full.includes(`${path.sep}artifacts-demos${path.sep}`);
    const html = fs.readFileSync(full, 'utf8');

    if (isDemo) {
      totalArtifactDemos++;
      // Check active external links/scripts/media/CSS in standalone Artifact demos
      for (const m of html.matchAll(/<a\b[^>]*\bhref=["'](https?:\/\/[^"']+|\/\/[^"']+)["']/gi)) extAHref++;
      for (const m of html.matchAll(/<(?:img|source|video|iframe|script|link)\b[^>]*\b(?:src|href|poster)=["'](https?:\/\/[^"']+|\/\/[^"']+)["']/gi)) {
        if (!/w3\.org/i.test(m[1])) extMediaUrls.add(`${e.name} -> ${m[1]}`);
      }
      for (const m of html.matchAll(/(?:src|href|poster)=["'](\/assets\/[^"'#?]+)["']/gi)) checkLocalAsset(m[1]);
      continue;
    }

    totalHtmlRoutes++;
    if ((html.match(/data-testid=["']cu-navigation["']/gi) || []).length > 0) dupNav++;
    if ((html.match(/data-testid=["']bottom-navigation["']/gi) || []).length > 1) dupFoot++;

    for (const m of html.matchAll(/<a\b[^>]*\bhref=["'](https?:\/\/[^"']+|\/\/[^"']+)["']/gi)) extAHref++;
    for (const m of html.matchAll(/<a\b[^>]*\bhref=["'](\/[^#?"']*)["']/gi)) {
      const u = m[1];
      if (u === '/' || u.startsWith('/assets/')) continue;
      const clean = u.replace(/\/+$/, '');
      if (!fs.existsSync(path.join(DIST, clean, 'index.html')) && !fs.existsSync(path.join(DIST, clean))) {
        brokenInternal404s++;
      }
    }
    for (const m of html.matchAll(/<(?:img|source|video|iframe|script|link)\b[^>]*\b(?:src|poster)=["'](https?:\/\/[^"']+|\/\/[^"']+)["']/gi)) {
      if (/verifi\.pdscrb|t\.co\/(?:1\/)?i\/adsct|analytics\.twitter|bat\.bing|doubleclick|googletagmanager/i.test(m[1])) trackingPixels++;
      else extMediaUrls.add(`${path.relative(DIST, full)} -> ${m[1]}`);
    }
    for (const m of html.matchAll(/url\(\s*(['"]?)(https?:\/\/[^)'"]+|\/\/[^)'"]+)\1\s*\)/gi)) {
      if (!/w3\.org\/2000\/svg/i.test(m[2])) extMediaUrls.add(`${path.relative(DIST, full)} -> ${m[2]}`);
    }
    for (const m of html.matchAll(/\b(?:src|poster|href)=["'](\/assets\/[^"'#?]+)["']/gi)) {
      checkLocalAsset(m[1]);
    }
  }
}

walk(DIST);
if (!fs.existsSync(path.join(DIST, 'assets', 'cu-css'))) {
  walk(SRC_ASSETS);
}

const report = {
  totalHtmlRoutes,
  totalArtifactDemos,
  totalCssFiles,
  externalAHref: extAHref,
  externalMediaOrScriptUrls: extMediaUrls.size,
  externalCssUrls: extCssUrls.size,
  trackingPixels,
  missingLocalAssets: missingLocalAssets.size,
  brokenInternal404s,
  dupNav,
  dupFoot,
  loginExists: fs.existsSync(path.join(DIST, 'login/index.html')),
  signupExists: fs.existsSync(path.join(DIST, 'signup/index.html')),
  sampleExternalMedia: [...extMediaUrls].slice(0, 10),
  sampleExternalCss: [...extCssUrls].slice(0, 10),
  sampleMissingAssets: [...missingLocalAssets].slice(0, 10)
};

console.log(JSON.stringify(report, null, 2));
if (extAHref || extMediaUrls.size || extCssUrls.size || trackingPixels || missingLocalAssets.size || brokenInternal404s || dupNav || dupFoot || !report.loginExists || !report.signupExists) {
  process.exit(1);
}
