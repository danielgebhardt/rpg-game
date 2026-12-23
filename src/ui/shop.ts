/** Shops and inns. */
import Phaser from 'phaser';
import { CLASSES } from '../data/classes';
import { ITEMS, SHOPS, type Item, type ItemKind } from '../data/items';
import { sfx } from '../game/audio';
import { game } from '../game/session';
import { amounts, betterFor, betterForText, changes, isGear, longChanges, sellPrice, shortChanges } from '../game/gear';
import { addItem, canEquip, equip, healAll, heroStats } from '../game/state';
import { COLORS, DEPTH_UI, ROW, TAB, UI, wrap } from './ui';

/** A small window with the party's gold, plus an info box; returns updaters and a destroy. */
function shopChrome(ui: UI) {
  const s = ui.scene;
  const x = ui.panelX;
  const w = ui.panelW;
  const goldG = ui.win(x + w - 90, 8, 90, 20);
  const goldT = ui.text(x + w - 10, 14, '', COLORS.gold).setOrigin(1, 0);
  // six lines: what it is, a line for each hero who can wear it, and what a tap does
  const infoY = ui.H - 6 * ROW - 18;
  const infoG = ui.win(x, infoY, w, 6 * ROW + 12);
  const infoT = ui.text(x + 9, infoY + 7, '');
  const objs: Phaser.GameObjects.GameObject[] = [goldG, goldT, infoG, infoT];
  for (const o of objs) (o as unknown as Phaser.GameObjects.Components.Depth).setDepth(DEPTH_UI + 3);
  const gold = () => goldT.setText(`${game().gold} G`);
  const info = (t: string) => infoT.setText(wrap(t, w - 18)
      .slice(0, 6)
      .join('\n'));
  gold();
  void s;
  return { gold, info, top: infoY, destroy: () => objs.forEach((o) => o.destroy()) };
}

/** The tabs of the Sell list. */
const SELL_TABS: { name: string; kind: ItemKind }[] = [
  { name: 'Items', kind: 'use' },
  { name: 'Weapons', kind: 'weapon' },
  { name: 'Armor', kind: 'armor' },
  { name: 'Extras', kind: 'accessory' },
];

/** Who can wear an item, and every stat it would change, a line for each hero. */
function equipInfo(it: Item): string {
  if (!isGear(it)) return '';
  const lines = game()
    .party.filter((h) => canEquip(h.id, it.id))
    .map((h) => `${CLASSES[h.id].hero}: ${h.equip[it.kind] === it.id ? 'wearing one' : (it.kind === 'accessory' ? shortChanges(changes(h, it.kind, it.id), 3) : longChanges(changes(h, it.kind, it.id))) || 'no change'}`);
  return lines.length ? lines.join('\n') : 'Nobody in the party can use this.';
}

export async function shopFlow(ui: UI, id: string, who: string) {
  const list = SHOPS[id] ?? [];
  const chrome = shopChrome(ui);
  const st = game();
  try {
    for (;;) {
      chrome.info(`${who}: What can I do for you?`);
      const top = await ui.choose(['Buy', 'Sell', 'Leave'], { x: ui.panelX, y: 8, w: 70, row: 20 });
      if (top === 0) {
        let start = 0;
        const view = { top: 0 };
        for (;;) {
          const rows = list.map((i) => ({ label: ITEMS[i].name, right: `${ITEMS[i].price}`, disabled: ITEMS[i].price > st.gold }));
          const pick = await ui.choose(rows, {
            x: ui.panelX,
            y: 36,
            w: ui.panelW,
            maxRows: Math.min(9, rows.length, Math.floor((chrome.top - 36 - 14) / 18)),
            row: 18,
            start,
            view,
            tapSelects: true,
            onMove: (i) => {
              const it = ITEMS[list[i]];
              const owned = st.inv[it.id] ?? 0;
              const gear = equipInfo(it);
              chrome.info(`${it.desc}  (Have ${owned})${gear ? '\n' + gear : ''}\n${it.price > st.gold ? 'Not enough gold.' : 'Tap again to buy.'}`);
            },
          });
          if (pick < 0) break;
          start = pick;
          const it = ITEMS[list[pick]];
          let qty = 1;
          if (it.kind !== 'use') {
            // gear costs real money early on: ask once before paying
            const ok = await ui.choose([{ label: `Buy for ${it.price} G` }, { label: 'Cancel' }], { x: ui.panelX + ui.panelW - 110, y: 36, w: 110, title: it.name, row: 20 });
            if (ok !== 0) continue;
          }
          if (it.kind === 'use') {
            const opts = amounts(Math.min(99, Math.floor(st.gold / it.price)));
            const q = await ui.choose(
              opts.map((n) => ({ label: `x${n}`, right: `${n * it.price}` })),
              { x: ui.panelX + ui.panelW - 80, y: 36, w: 80, title: 'How many?', row: 20 },
            );
            if (q < 0) continue;
            qty = opts[q];
          }
          st.gold -= it.price * qty;
          addItem(st, it.id, qty);
          sfx('buy');
          chrome.gold();
          chrome.info(`Thank you! (${it.name} x${qty})`);
          // offer to equip new gear straight away
          if (it.kind !== 'use' && it.kind !== 'key') {
            const able = st.party.filter((h) => canEquip(h.id, it.id));
            if (able.length) {
              // those who gain most first
              const best = betterFor(st, it.id);
              able.sort((p, q) => (best.indexOf(p) + 1 || 9) - (best.indexOf(q) + 1 || 9));
              const slot = it.kind;
              const r = await ui.choose([...able.map((h) => ({ label: CLASSES[h.id].hero, right: shortChanges(changes(h, slot, it.id), 3) || 'same', rightColor: best.includes(h) ? COLORS.good : COLORS.dim })), { label: 'Keep in bag' }], { title: 'Equip it now?', w: ui.panelW, row: 20 });
              if (r >= 0 && r < able.length) {
                equip(st, able[r], slot, it.id);
                sfx('confirm');
              }
            }
          }
        }
      } else if (top === 1) {
        let tab = -1;
        let start = 0;
        const view = { top: 0 };
        for (;;) {
          const all = Object.keys(st.inv).filter((i) => sellPrice(i) > 0);
          if (!all.length) {
            chrome.info('You have nothing I can buy.');
            await ui.waitTap();
            break;
          }
          const of = (t: number) => all.filter((i) => ITEMS[i].kind === SELL_TABS[t].kind);
          const dim = SELL_TABS.map((_, t) => !of(t).length);
          if (tab < 0) tab = dim.indexOf(false);
          const ids = of(tab);
          const pick = await ui.choose(
            ids.map((i) => ({ label: `${ITEMS[i].name} x${st.inv[i]}`, right: `${sellPrice(i)}` })),
            {
              x: ui.panelX,
              y: 32,
              w: ui.panelW,
              maxRows: Math.min(9, Math.floor((chrome.top - 52 - 14) / 18)),
              row: 18,
              start,
              view,
              tabs: { names: SELL_TABS.map((t) => t.name), at: tab, dim },
              tapSelects: true,
              onMove: (i) => {
                if (!ids.length) return chrome.info('You have none of these to sell.');
                const id = ids[i];
                chrome.info(`${ITEMS[id].name}: ${ITEMS[id].desc}\n${[betterForText(st, id), st.inv[id] === 1 ? 'Your last one.' : ''].filter(Boolean).join(' ')}\nTap again to sell for ${sellPrice(id)} G.`.replace('\n\n', '\n'));
              },
            },
          );
          if (pick < 0) break;
          if (pick >= TAB) {
            tab = pick - TAB;
            start = view.top = 0;
            continue;
          }
          start = pick;
          const it = ITEMS[ids[pick]];
          const each = sellPrice(it.id);
          // one, or how many of a stack
          const opts = amounts(st.inv[it.id]);
          const sure = await ui.choose([...opts.map((n) => ({ label: opts.length === 1 ? `Sell for ${each} G` : n === st.inv[it.id] ? `All ${n}` : `x${n}`, right: opts.length === 1 ? undefined : `${n * each} G` })), { label: 'Cancel' }], { x: ui.panelX + ui.panelW - 120, y: 36, w: 120, title: it.name, row: 20 });
          if (sure < 0 || sure >= opts.length) continue;
          addItem(st, it.id, -opts[sure]);
          st.gold += each * opts[sure];
          sfx('buy');
          chrome.gold();
        }
      } else break;
    }
  } finally {
    chrome.destroy();
  }
  await ui.say('Come again!', who);
}

export async function innFlow(ui: UI, price: number, who: string, sleep: () => Promise<void>) {
  const st = game();
  const rested = st.party.every((h) => h.hp >= heroStats(h).hp && h.mp >= heroStats(h).mp && !h.poison);
  const yes = await ui.ask(`Welcome, travellers! ${rested ? 'You all look well rested already. ' : ''}A warm bed is ${price} gold a night per party. Would you like to rest?`, who);
  if (!yes) {
    await ui.say('Safe travels, then.', who);
    return;
  }
  if (st.gold < price) {
    await ui.say("Oh dear, you're a little short. Come back when you have the coin.", who);
    return;
  }
  st.gold -= price;
  await sleep();
  healAll(st);
  await ui.say('Good morning! You all look much better. Take care out there.', who);
}
