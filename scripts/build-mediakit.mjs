/**
 * Renders /media-kit in each language to public/media-kit/Nexify-Media-Kit-{LANG}.pdf,
 * then builds the press kit in public/press/ (avatar, logos, bios and a ZIP of it all).
 * Requires a production build (`npm run build`) and the `zip` command.
 * Usage: npm run build:mediakit
 */
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public/media-kit');
fs.mkdirSync(out, { recursive: true });
const PORT = 3998;
const base = `http://127.0.0.1:${PORT}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT), '-H', '127.0.0.1'], { cwd: root, stdio: 'ignore', detached: true, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } });
const stop = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch {} };
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch();
  const bios = {};
  for (const lang of ['en', 'nl', 'pt']) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 1400 } });
    await page.goto(`${base}/media-kit?lang=${lang}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
    const file = path.join(out, `Nexify-Media-Kit-${lang.toUpperCase()}.pdf`);
    await page.pdf({ path: file, format: 'A4', printBackground: true, scale: 0.78, margin: { top: '8mm', bottom: '8mm', left: '8mm', right: '8mm' } });
    console.log(`${path.relative(root, file)} ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
    bios[lang] = { short: await page.textContent('[data-bio="short"]'), long: await page.textContent('[data-bio="long"]') };
    await page.close();
  }

  // ---- Press kit ----
  const press = path.join(root, 'public/press');
  fs.mkdirSync(press, { recursive: true });
  const mark = fs.readFileSync(path.join(root, 'public/favicon.svg'), 'utf8');
  fs.writeFileSync(path.join(press, 'nexify-logo.svg'), mark);
  fs.copyFileSync(path.join(root, 'public/img/avatar.png'), path.join(press, 'nexify-avatar.png'));
  const font = (p) => `data:font/woff2;base64,${fs.readFileSync(path.join(root, 'node_modules/@fontsource-variable', p)).toString('base64')}`;
  const shot = async (file, w, h, html, transparent = false) => {
    const pg = await browser.newPage({ viewport: { width: w, height: h } });
    await pg.setContent(`<html><head><style>@font-face{font-family:Display;src:url(${font('archivo/files/archivo-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900}
      *{margin:0}body{width:${w}px;height:${h}px;display:grid;place-items:center}</style></head><body>${html}</body></html>`);
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: file, omitBackground: transparent });
    await pg.close();
  };
  const sized = (px) => mark.replace('<svg ', `<svg width="${px}" height="${px}" `);
  await shot(path.join(press, 'nexify-logo.png'), 1024, 1024, sized(1024), true);
  const lockup = (bg, fg) => `<div style="background:${bg};width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:40px">${sized(180)}<span style="font:800 128px/1 Display;letter-spacing:.06em;color:${fg}">NEXIFY</span></div>`;
  await shot(path.join(press, 'nexify-wordmark-dark.png'), 1400, 400, lockup('#0a0b10', '#ffffff'));
  await shot(path.join(press, 'nexify-wordmark-light.png'), 1400, 400, lockup('#ffffff', '#15111f'));
  for (const [lang, b] of Object.entries(bios)) {
    fs.writeFileSync(path.join(press, `bio-${lang}.txt`), `${b.short.trim()}\n\n${b.long.trim()}\n`);
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexify-press-'));
  const dir = path.join(tmp, 'Nexify-Press-Kit');
  fs.mkdirSync(dir);
  for (const f of fs.readdirSync(press).filter((f) => !f.endsWith('.zip'))) fs.copyFileSync(path.join(press, f), path.join(dir, f));
  for (const f of fs.readdirSync(out)) fs.copyFileSync(path.join(out, f), path.join(dir, f));
  const zipFile = path.join(press, 'Nexify-Press-Kit.zip');
  fs.rmSync(zipFile, { force: true });
  execFileSync('zip', ['-q', '-r', '-X', zipFile, 'Nexify-Press-Kit'], { cwd: tmp });
  console.log(`public/press/Nexify-Press-Kit.zip ${(fs.statSync(zipFile).size / 1024).toFixed(0)} KB`);
  await browser.close();
} finally { stop(); }
