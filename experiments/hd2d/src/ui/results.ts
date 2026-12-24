/** The card after a win: XP, gold, each hero's way to the next level, what they gained and what was found. One tap closes it. */
import { CLASSES } from '../../core/data/classes';
import type { Results } from '../../core/game/results';
import { sfx } from '../../core/game/audio';
import { portrait } from './sprites';
import { h, type UI } from './ui';

/** `look`: whose face is drawn for a hero. */
export function showResults(ui: UI, r: Results, look: (id: string) => string = (id) => CLASSES[id].look): Promise<void> {
  const layer = h('div', 'catch place-middle results');
  const box = layer.appendChild(h('div', 'panel win'));
  box.append(h('h3', '', 'Victory'));
  const sum = box.appendChild(h('p', 'sum'));
  sum.append(h('b', '', r.xp.toLocaleString('en')), ' XP', h('b', '', r.gold.toLocaleString('en')), ' gold');
  if (r.cp) sum.append(h('b', '', `${r.cp}`), ' CP');
  const list = box.appendChild(h('div', 'heroes'));
  const fills = r.heroes.map((m) => {
    const row = list.appendChild(h('div', 'hero'));
    row.appendChild(h('div', 'face')).append(portrait(look(m.id), 42));
    const body = row.appendChild(h('div', 'body'));
    body.append(h('b', '', m.name), h('em', m.up ? 'up' : '', m.up ? `Level ${m.level}!` : `Lv ${m.level}`));
    const fill = body.appendChild(h('div', 'xp')).appendChild(h('i'));
    fill.style.width = `${m.from * 100}%`;
    if (m.stats.length) body.append(h('p', '', m.stats.map((s) => s.replace(' ', '\u00a0')).join(', ')));
    for (const n of m.news) body.append(h('p', 'news', n));
    if (m.next) body.append(h('p', '', m.next));
    return () => (fill.style.width = `${m.to * 100}%`);
  });
  if (r.found.length) {
    const p = box.appendChild(h('p', 'found', 'Found '));
    p.append(h('b', '', r.found.join(', ')));
  }
  box.append(h('p', 'go', 'Tap to go on'));
  ui.root.append(layer);
  // the bars fill once they have been drawn as they were
  void layer.offsetWidth;
  for (const f of fills) f();
  return new Promise((resolve) => {
    const since = performance.now();
    const pop = ui.modal((k) => (k === 'ok' || k === 'cancel') && done(), () => layer.remove());
    const done = () => {
      // a tap meant for the battle doesn't close it
      if (performance.now() - since < 350) return;
      pop();
      sfx('confirm');
      resolve();
    };
    layer.addEventListener('click', done);
  });
}
