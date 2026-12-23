/** Shops and inns. */
import Phaser from 'phaser';
import { CLASSES } from '../data/classes';
import { ITEMS, SHOPS, type Item, type ItemKind } from '../data/items';
import { sfx } from '../game/audio';
import { game } from '../game/session';
import { addItem, canEquip, gearDelta, healAll, heroStats } from '../game/state';
import { COLORS, DEPTH_UI, TAB, UI, wrap } from './ui';

/** A small window with the party's gold, plus an info box; returns updaters and a destroy. */
function shopChrome(ui: UI) {
  const s = ui.scene;
  const x = ui.panelX;
  const w = ui.panelW;
  const goldG = ui.win(x + w - 90, 8, 90, 20);
  const goldT = ui.text(x + w - 10, 14, '', COLORS.gold).setOrigin(1, 0);
  const infoY = ui.H - 62;
  const infoG = ui.win(x, infoY, w, 56);
  const infoT = ui.text(x + 9, infoY + 7, '');
  const objs: Phaser.GameObjects.GameObject[] = [goldG, goldT, infoG, infoT];
  for (const o of objs) (o as unknown as Phaser.GameObjects.Components.Depth).setDepth(DEPTH_UI + 3);
  const gold = () => goldT.setText(`${game().gold} G`);
  const info = (t: string) => infoT.setText(wrap(t, w - 18).slice(0, 4).join('\n'));
  gold();
  void s;
  return { gold, info, destroy: () => objs.forEach((o) => o.destroy()) };
}

/** The tabs of the Sell list. */
const SELL_TABS: { name: string; kind: ItemKind }[] = [
  { name: 'Items', kind: 'use' },
  { name: 'Weapons', kind: 'weapon' },
  { name: 'Armor', kind: 'armor' },
  { name: 'Extras', kind: 'accessory' },
];

/** Who can equip an item and how it changes their main stat. */
function equipInfo(it: Item): string {
  const st = game();
  if (it.kind !== 'weapon' && it.kind !== 'armor' && it.kind !== 'accessory') return '';
  const parts: string[] = [];
  for (const h of st.party) {
    if (!canEquip(h.id, it.id)) continue;
    const slot = it.kind;
    const cur = h.equip[slot];
    const stat = it.kind === 'weapon' ? 'atk' : it.kind === 'armor' ? 'def' : null;
    if (stat) {
      const now = heroStats(h)[stat];
      const delta = (it.bonus?.[stat] ?? 0) - ((cur && ITEMS[cur]?.bonus?.[stat]) || 0);
      parts.push(`${CLASSES[h.id].hero} ${now}>${now + delta}`);
    } else parts.push(`${CLASSES[h.id].hero} ${gearDelta(h, slot, it.id).split(' ').slice(0, 2).join(' ')}`.trim());
  }
  return parts.length ? parts.join('  ') : 'Nobody in the party can use this.';
}

export async function shopFlow(ui: UI, id: string, who: string) {
  const list = SHOPS[id] ?? [];
  const chrome = shopChrome(ui);
  const st = game();
  try {
    for (;;) {
      chrome.info(`${who}: What can I do for you?`);
      const top = await ui.choose(['Buy', 'Sell', 'Leave'], { x: ui.panelX, y: 8, w: 70, row: 16 });
      if (top === 0) {
        let start = 0;
        const view = { top: 0 };
        for (;;) {
          const rows = list.map((i) => ({ label: ITEMS[i].name, right: `${ITEMS[i].price}`, disabled: ITEMS[i].price > st.gold }));
          const pick = await ui.choose(rows, {
            x: ui.panelX,
            y: 36,
            w: ui.panelW,
            maxRows: Math.min(9, rows.length),
            row: 16,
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
            const ok = await ui.choose([{ label: `Buy for ${it.price} G` }, { label: 'Cancel' }], { x: ui.panelX + ui.panelW - 110, y: 36, w: 110, title: it.name, row: 16 });
            if (ok !== 0) continue;
          }
          if (it.kind === 'use') {
            const opts = [1, 3, 5, 10].filter((n) => n * it.price <= st.gold);
            const q = await ui.choose(
              opts.map((n) => ({ label: `x${n}`, right: `${n * it.price}` })),
              { x: ui.panelX + ui.panelW - 80, y: 36, w: 80, title: 'How many?', row: 16 },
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
              const r = await ui.choose([...able.map((h) => ({ label: `Equip on ${CLASSES[h.id].hero}`, right: gearDelta(h, it.kind as 'weapon', it.id).split(' ').slice(0, 2).join(' ') })), { label: 'Keep in bag' }], { title: 'Equip it now?', w: ui.panelW, row: 16 });
              if (r >= 0 && r < able.length) {
                const h = able[r];
                const slot = it.kind;
                const old = h.equip[slot];
                addItem(st, it.id, -1);
                if (old) addItem(st, old, 1);
                h.equip[slot] = it.id;
                const s = heroStats(h);
                h.hp = Math.min(h.hp, s.hp);
                h.mp = Math.min(h.mp, s.mp);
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
          const all = Object.keys(st.inv).filter((i) => ITEMS[i] && ITEMS[i].kind !== 'key' && ITEMS[i].price > 0);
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
            ids.map((i) => ({ label: `${ITEMS[i].name} x${st.inv[i]}`, right: `${Math.floor(ITEMS[i].price / 2)}` })),
            {
              x: ui.panelX,
              y: 32,
              w: ui.panelW,
              maxRows: 9,
              row: 16,
              start,
              view,
              tabs: { names: SELL_TABS.map((t) => t.name), at: tab, dim },
              tapSelects: true,
              onMove: (i) => chrome.info(ids.length ? `I'll give you ${Math.floor(ITEMS[ids[i]].price / 2)} G for that. Tap again to sell.` : 'You have none of these to sell.'),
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
          const sure = await ui.choose([{ label: `Sell for ${Math.floor(it.price / 2)} G` }, { label: 'Cancel' }], { x: ui.panelX + ui.panelW - 110, y: 36, w: 110, title: it.name, row: 16 });
          if (sure !== 0) continue;
          addItem(st, it.id, -1);
          st.gold += Math.floor(it.price / 2);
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
  const yes = await ui.ask(`Welcome, travellers! A warm bed is ${price} gold a night per party. Would you like to rest?`, who);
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
