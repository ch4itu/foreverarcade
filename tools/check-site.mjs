// Checks the published pages before a pull request: node tools/check-site.mjs site
// 1. every app page carries the network settings script first in <head>
// 2. no page sends anything to Devnet
// 3. in a real browser (if Playwright is installed), every page contacts only Solana and MagicBlock (and Market Ludo
//    also CoinGecko), and has no page errors
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const dir = path.resolve(process.argv[2] || 'site');
const pages = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.html')) pages.push(path.relative(dir, p));
  }
})(dir);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL ' + m); };

for (const rel of pages) {
  const s = fs.readFileSync(path.join(dir, rel), 'utf8');
  if (rel === 'index.html') continue;
  if (!s.includes('data-source="network"')) fail(`${rel}: no network settings script`);
  if (/"network":"devnet"/.test(s)) fail(`${rel}: built for Devnet`);
}

let chromium = null;
try { ({ chromium } = await import('playwright')); } catch (e) { console.log('Playwright not installed: browser checks skipped (npm i playwright to run them).'); }
if (chromium) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.md': 'text/plain' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let f = path.join(dir, p.endsWith('/') ? p + 'index.html' : p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dir, '404.html');
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(0);
  const port = server.address().port;
  const browser = await chromium.launch();
  const apps = pages.filter((p) => p.endsWith('index.html')).map((p) => p.replace(/index\.html$/, ''));
  apps.push('user/somebody');
  for (const app of apps) {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
    const hosts = new Set(), errors = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (u.port !== String(port)) hosts.add(u.host); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/${app}`, { waitUntil: 'load' }).catch((e) => errors.push(e.message));
    await page.waitForTimeout(8000);
    const cfg = await page.evaluate(() => globalThis.SMARAN_CONFIG || {}).catch(() => ({}));
    const allowed = new Set([cfg.baseUrl, ...(cfg.baseBackups || []), cfg.erUrl].filter(Boolean).map((u) => new URL(u).host));
    if (app.startsWith('market-ludo')) { allowed.add('api.geckoterminal.com'); allowed.add('api.coingecko.com'); allowed.add('assets.coingecko.com'); allowed.add('coin-images.coingecko.com'); if (cfg.vegamRelay) allowed.add(new URL(cfg.vegamRelay).host); }
    const extra = [...hosts].filter((h) => !allowed.has(h));
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1).catch(() => false);
    if (extra.length) fail(`${app || '/'}: contacts ${extra.join(', ')}`);
    if (errors.length) fail(`${app || '/'}: page errors: ${errors.slice(0, 2).join(' | ')}`);
    if (wide) fail(`${app || '/'}: wider than a phone screen`);
    console.log(`${extra.length || errors.length || wide ? '    ' : 'ok  '} ${(app || '/').padEnd(18)} ${[...hosts].join(' ')}`);
    await page.close();
  }
  await browser.close();
  server.close();
}
console.log(bad ? `${bad} problem(s)` : 'all checks passed');
process.exit(bad ? 1 : 0);
