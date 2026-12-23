// Turns the paper-cut art sources (art/**/*.mjs, SVG in code) into textures and part lists for Godot.
//   node tools/render-art.mjs                 everything that changed since last time
//   node tools/render-art.mjs slime oak       just these ids
//   node tools/render-art.mjs --sheet=out.png slime oak    also a contact sheet to look at
// Every direct child of a part's SVG is one sheet of paper: it gets grain, a pale cut edge and a shadow
// on whatever lies below it. Things inside a <g> are printed on that one sheet.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { colors } from './colors.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'game/art');
const SCALE = { monsters: 2, props: 1.7, chars: 3, backdrops: 1.6, ui: 2 };
const args = process.argv.slice(2);
const sheet = args.find((a) => a.startsWith('--sheet='))?.slice(8);
const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));

/** All puppets: { id, kind, w, h, ground, parts } with the SVG strings resolved. */
async function collect() {
  const list = [];
  for (const kind of Object.keys(SCALE)) {
    const dir = path.join(ROOT, 'art', kind);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.mjs') && !f.startsWith('_')).sort()) {
      let mod;
      try { mod = (await import(pathToFileURL(path.join(dir, f)))).default; } catch (e) { console.error(`! ${kind}/${f}: ${e.message}`); continue; }
      for (const p of Array.isArray(mod) ? mod : [mod]) list.push({ kind, ...p });
    }
  }
  // monsters: one picture per enemy (shape + tint)
  const enemies = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/enemies.json'), 'utf8'));
  const out = [];
  for (const p of list) {
    if (p.kind !== 'monsters') { out.push(resolve(p, p.id, p.tint ?? 0x808080)); continue; }
    const users = enemies.filter((e) => e.art === p.id);
    if (!users.length || only.includes(p.id)) out.push(resolve(p, 'art_' + p.id, p.tint ?? users[0]?.tint ?? 0x808080));
    for (const e of users) out.push(resolve(p, e.id, e.tint));
  }
  return out;
}
function resolve(p, id, tint) {
  const c = colors(tint);
  const parts = (typeof p.parts === 'function' ? p.parts(c, id) : p.parts).map((q) => ({ ...q, svg: typeof q.svg === 'function' ? q.svg(c) : q.svg }));
  return { id, src: p.id, kind: p.kind, w: p.w, h: p.h, ground: p.ground ?? p.h, scale: p.scale, plain: p.plain, parts };
}

const inPage = async ({ p, S }) => {
  const defs = `<defs>
  <filter id="paper" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="4" result="wob"/>
    <feDisplacementMap in="SourceGraphic" in2="wob" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="cut"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.95 0.8" numOctaves="2" seed="7" result="fib"/>
    <feColorMatrix in="fib" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.55 0 0 0 -0.2" result="fibA"/>
    <feComposite in="fibA" in2="cut" operator="in" result="grain"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.03 0.05" numOctaves="3" seed="21" result="mot"/>
    <feColorMatrix in="mot" type="matrix" values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.85  0 0.6 0 0 -0.22" result="motA"/>
    <feComposite in="motA" in2="cut" operator="in" result="mottle"/>
    <feMorphology in="cut" operator="erode" radius="0.7" result="ero"/>
    <feOffset in="ero" dx="0.7" dy="0.9" result="eroO"/>
    <feComposite in="cut" in2="eroO" operator="out" result="rimA"/>
    <feFlood flood-color="#fff6e0" flood-opacity="0.62"/><feComposite in2="rimA" operator="in" result="rim"/>
    <feOffset in="ero" dx="-0.8" dy="-1.1" result="eroP"/>
    <feComposite in="cut" in2="eroP" operator="out" result="lowA"/>
    <feFlood flood-color="#1a0d20" flood-opacity="0.34"/><feComposite in2="lowA" operator="in" result="low"/>
    <feGaussianBlur in="cut" stdDeviation="2.4" result="b"/><feOffset in="b" dx="1.4" dy="3.2" result="bo"/>
    <feColorMatrix in="bo" type="matrix" values="0 0 0 0 0.07  0 0 0 0 0.03  0 0 0 0 0.12  0 0 0 0.48 0" result="shadow"/>
    <feMerge><feMergeNode in="shadow"/><feMergeNode in="cut"/><feMergeNode in="mottle"/><feMergeNode in="grain"/><feMergeNode in="low"/><feMergeNode in="rim"/></feMerge>
  </filter></defs><style>.sheet>*{filter:url(#paper)}</style>`;
  const pad = 6;
  const W = Math.ceil((p.w + pad * 2) * S), H = Math.ceil((p.h + pad * 2) * S);
  const imgs = [];
  for (const q of p.parts) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="${-pad} ${-pad} ${p.w + pad * 2} ${p.h + pad * 2}">${defs}${q.defs ? `<defs>${q.defs}</defs>` : ''}<g class="${p.plain || q.plain ? '' : 'sheet'}">${q.svg}</g></svg>`;
    const im = new Image();
    await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error(`bad SVG in part ${q.name}`)); im.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); });
    const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) throw new Error(`part ${q.name} is empty`);
    imgs.push({ q, c, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }
  // shelf-pack the parts
  const G = 4;
  const area = imgs.reduce((a, i) => a + (i.w + G) * (i.h + G), 0);
  const AW = Math.max(Math.ceil(Math.sqrt(area) * 1.1), ...imgs.map((i) => i.w + G * 2));
  let x = G, y = G, row = 0;
  for (const i of [...imgs].sort((a, b) => b.h - a.h)) {
    if (x + i.w + G > AW) { x = G; y += row + G; row = 0; }
    i.ax = x; i.ay = y; x += i.w + G; row = Math.max(row, i.h);
  }
  const AH = y + row + G;
  const a = new OffscreenCanvas(AW, AH), g = a.getContext('2d');
  for (const i of imgs) g.drawImage(i.c, i.x0, i.y0, i.w, i.h, i.ax, i.ay, i.w, i.h);
  const buf = new Uint8Array(await (await a.convertToBlob({ type: 'image/webp', quality: 0.9 })).arrayBuffer());
  let s = ''; for (let k = 0; k < buf.length; k += 8192) s += String.fromCharCode(...buf.subarray(k, k + 8192));
  const r2 = (n) => Math.round(n * 100) / 100;
  return { img: btoa(s), meta: { w: p.w, h: p.h, ground: p.ground, tex: [AW, AH], s: S,
    parts: imgs.map((i) => ({ n: i.q.name, z: i.q.z ?? 0, pivot: i.q.pivot ?? [p.w / 2, p.ground], anim: i.q.anim ?? '', parent: i.q.parent ?? '', glow: i.q.glow ?? 0, rect: [i.ax, i.ay, i.w, i.h], off: [r2(i.x0 / S - pad), r2(i.y0 / S - pad)] })) } };
};

const all = await collect();
const todo = all.filter((p) => !only.length || only.includes(p.id) || only.includes(p.src) || only.includes(p.kind));
const browser = await pw.chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
const page = await browser.newPage();
const done = [];
for (const p of todo) {
  const S = p.scale ?? SCALE[p.kind];
  const dir = path.join(OUT, p.kind);
  fs.mkdirSync(dir, { recursive: true });
  const base = path.join(dir, p.id);
  const hash = crypto.createHash('md5').update(JSON.stringify([p, S, inPage.toString()])).digest('hex');
  if (!force && fs.existsSync(base + '.json') && fs.existsSync(base + '.webp') && JSON.parse(fs.readFileSync(base + '.json', 'utf8')).hash === hash) { done.push([p, base]); continue; }
  try {
    const r = await page.evaluate(inPage, { p, S });
    fs.writeFileSync(base + '.webp', Buffer.from(r.img, 'base64'));
    fs.writeFileSync(base + '.json', JSON.stringify({ hash, ...r.meta }));
    done.push([p, base]);
    console.log(`${p.kind}/${p.id} ${r.meta.tex.join('x')} ${(r.img.length * 0.75 / 1024) | 0} KB`);
  } catch (e) { console.error(`! ${p.kind}/${p.id}: ${e.message.split('\n')[0]}`); }
}
if (sheet) {
  // put the parts back together and lay everything out on a mid-tone table, to look at
  const items = done.map(([p, base]) => ({ id: p.id, meta: JSON.parse(fs.readFileSync(base + '.json', 'utf8')), img: 'data:image/webp;base64,' + fs.readFileSync(base + '.webp').toString('base64') }));
  const cell = Number(args.find((a) => a.startsWith('--cell='))?.slice(7) ?? 300);
  const png = await page.evaluate(async ({ items, cell }) => {
    const n = items.length, cols = Math.min(n, Math.max(1, Math.floor(1500 / cell)));
    const c = new OffscreenCanvas(cols * cell, Math.ceil(n / cols) * (cell + 18)), g = c.getContext('2d');
    g.fillStyle = '#7d8a78'; g.fillRect(0, 0, c.width, c.height);
    for (const [k, it] of items.entries()) {
      const im = await createImageBitmap(await (await fetch(it.img)).blob());
      const { w, h, parts, s } = it.meta, f = Math.min((cell - 10) / w, (cell - 10) / h);
      const ox = (k % cols) * cell + (cell - w * f) / 2, oy = ((k / cols) | 0) * (cell + 18) + 5;
      for (const q of [...parts].sort((a, b) => a.z - b.z)) g.drawImage(im, ...q.rect, ox + q.off[0] * f, oy + q.off[1] * f, (q.rect[2] / s) * f, (q.rect[3] / s) * f);
      g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(it.id, (k % cols) * cell + 4, ((k / cols) | 0) * (cell + 18) + cell + 13);
    }
    const b = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let s = ''; for (let k = 0; k < b.length; k += 8192) s += String.fromCharCode(...b.subarray(k, k + 8192));
    return btoa(s);
  }, { items, cell });
  fs.writeFileSync(sheet, Buffer.from(png, 'base64'));
}
await browser.close();
