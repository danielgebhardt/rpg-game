/** The card after a win: XP, gold, each hero's way to the next level, what they gained and what was found. One tap closes it. */
import type Phaser from 'phaser';
import { textWidth } from '../engine/textures';
import type { HeroResult, Results } from '../game/results';
import { bar } from './pages';
import { COLORS, DEPTH_UI, ROW, wrap, type UI } from './ui';

const D = DEPTH_UI + 1;
const FILL_MS = 600;
const NEWS = 0x9ad8ff;

/** `look`: the texture that a hero is drawn from. */
export function showResults(ui: UI, r: Results, look = (id: string) => `ch_${id}`): Promise<void> {
  const { scene } = ui;
  const plan = (cols: number) => {
    const w = cols > 1 ? Math.min(ui.W - 8, 440) : ui.panelW;
    const cw = Math.floor((w - 12) / cols);
    const cards = r.heroes.map((h) => {
      const lines: [string, number][] = [
        ...(h.stats.length ? wrap(h.stats.map((s) => s.replace(' ', '')).join(' '), cw - 38) : []).map((t): [string, number] => [t, COLORS.text]),
        ...h.news.flatMap((n) => wrap(n, cw - 38)).map((t): [string, number] => [t, NEWS]),
        ...(h.next ? wrap(h.next, cw - 38) : []).map((t): [string, number] => [t, COLORS.dim]),
      ];
      return { h, lines, height: Math.max(28, 18 + lines.length * ROW + 4) };
    });
    const found = r.found.length ? wrap(`Found ${r.found.join(', ')}`, w - 20) : [];
    // the heroes in rows of `cols`, each as tall as its tallest card
    const rows: number[] = [];
    cards.forEach((c, i) => (rows[Math.floor(i / cols)] = Math.max(rows[Math.floor(i / cols)] ?? 0, c.height)));
    return { cols, w, cw, cards, found, rows, height: 36 + rows.reduce((a, b) => a + b, 0) + (found.length ? found.length * ROW + 4 : 0) + 18 };
  };
  let p = plan(1);
  if (p.height > ui.H - 8 && ui.W >= 280) p = plan(2);
  const x = Math.floor((ui.W - p.w) / 2);
  const top = Math.max(4, Math.floor((ui.H - p.height) / 2));
  const objs: Phaser.GameObjects.GameObject[] = [ui.win(x, top, p.w, p.height)];
  const text = (tx: number, ty: number, s: string, color = COLORS.text) => {
    const t = ui.text(tx, ty, s, color, D);
    objs.push(t);
    return t;
  };
  const middle = (ty: number, s: string, color: number) => text(Math.floor((ui.W - textWidth(s)) / 2), ty, s, color);
  middle(top + 7, 'Victory!', COLORS.gold);
  middle(top + 20, `${r.xp} XP   ${r.gold} G${r.cp ? `   ${r.cp} CP` : ''}`, COLORS.text);
  const g = scene.add.graphics().setScrollFactor(0).setDepth(D);
  objs.push(g);
  const bars: { h: HeroResult; x: number; y: number; w: number }[] = [];
  let y = top + 36;
  p.cards.forEach((c, i) => {
    const cx = x + 6 + (i % p.cols) * p.cw;
    objs.push(scene.add.sprite(cx + 13, y + 23, look(c.h.id), 0).setOrigin(0.5, 1).setScrollFactor(0).setDepth(D));
    text(cx + 28, y, c.h.name, COLORS.name);
    const right = c.h.up ? `Level ${c.h.level}!` : `Lv ${c.h.level}`;
    text(cx + p.cw - 6, y, right, c.h.up ? COLORS.gold : COLORS.dim).setOrigin(1, 0);
    bars.push({ h: c.h, x: cx + 28, y: y + 12, w: p.cw - 34 });
    c.lines.forEach(([s, color], n) => text(cx + 28, y + 18 + n * ROW, s, color));
    if ((i + 1) % p.cols === 0 || i === p.cards.length - 1) y += p.rows[Math.floor(i / p.cols)];
  });
  p.found.forEach((s, i) => text(x + 10, y + i * ROW, s));
  text(x + p.w - 10, top + p.height - 16, 'Tap to go on', COLORS.dim).setOrigin(1, 0);
  const paint = (k: number) => {
    g.clear();
    for (const b of bars) bar(g, b.x, b.y, b.w, b.h.from + (b.h.to - b.h.from) * k, 1, COLORS.mp);
  };
  paint(0);
  const fill = scene.tweens.addCounter({ from: 0, to: 1, duration: FILL_MS, ease: 'Sine.out', onUpdate: (t) => paint(t.getValue() ?? 1) });
  return ui.card(objs, () => fill.remove());
}
