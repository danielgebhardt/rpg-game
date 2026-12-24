/** Shops and inns. */
import Phaser from 'phaser';
import { CLASSES } from '../data/classes';
import { ITEMS, SHOPS, type Item, type ItemKind } from '../data/items';
import { sfx } from '../game/audio';
import { game } from '../game/session';
import { amounts, betterFor, betterForText, changes, isGear, longChanges, oldGear, sellPrice, shortChanges, tone, worthAll } from '../game/gear';
import { addItem, canEquip, equip, healAll, heroStats, type Hero } from '../game/state';
import { COLORS, DEPTH_UI, ROW, TAB, toneColor, UI, wrap } from './ui';

/** A small window with the party's gold, plus an info box; returns updaters and a destroy. */
function shopChrome(ui: UI) {
  const x = ui.panelX;
  const w = ui.panelW;
  const goldG = ui.win(x + w - 90, 8, 90, 20).setDepth(DEPTH_UI + 3);
  const goldT = ui.text(x + w - 10, 14, '', COLORS.gold, DEPTH_UI + 3).setOrigin(1, 0);
  // what it is, a line for each hero who can wear it, and what a tap does; messages stand over it, clear of the gold
  let infoG: Phaser.GameObjects.Graphics | undefined;
  const infoT = ui.text(x + 9, 0, '', COLORS.text, DEPTH_UI + 4);
  const lines = (t: string) => wrap(t, w - 18);
  const chrome = {
    top: 0,
    gold: () => goldT.setText(`${game().gold} G`),
    info: (t: string) => infoT.setText(lines(t).join('\n')),
    /** Makes the box as tall as the longest of these texts, so that nothing is cut and it doesn't jump about; a list over it keeps three rows. */
    fit(texts: string[]) {
      const most = Math.floor((ui.H - 36 - 14 - 3 * 18 - 18) / ROW);
      const n = Math.max(3, Math.min(most, Math.max(0, ...texts.map((t) => lines(t).length))));
      chrome.top = ui.foot = ui.H - n * ROW - 18;
      infoG?.destroy();
      infoG = ui.win(x, chrome.top, w, n * ROW + 12).setDepth(DEPTH_UI + 3);
      infoT.setY(chrome.top + 7);
    },
    destroy() {
      ui.foot = 0;
      ui.toastLow = false;
      [goldG, goldT, infoG, infoT].forEach((o) => o?.destroy());
    },
  };
  ui.toastLow = true;
  chrome.gold();
  chrome.fit([]);
  return chrome;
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
      const hello = `${who}: What can I do for you?`;
      chrome.fit([hello]);
      chrome.info(hello);
      const jobs = ['Buy', 'Sell', ...(oldGear(st).length ? ['Sell old gear'] : []), 'Leave'];
      const job = jobs[await ui.choose(jobs, { x: ui.panelX, y: 8, w: jobs.length > 3 ? 102 : 70, row: 20 })];
      if (job === 'Buy') {
        const about = (id: string) => {
          const it = ITEMS[id];
          const gear = equipInfo(it);
          return `${it.desc}  (Have ${st.inv[id] ?? 0})${gear ? '\n' + gear : ''}\n${it.price > st.gold ? 'Not enough gold.' : 'Tap again to buy.'}`;
        };
        chrome.fit(list.map(about));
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
            onMove: (i) => void chrome.info(about(list[i])),
          });
          if (pick < 0) break;
          start = pick;
          const it = ITEMS[list[pick]];
          let qty = 1;
          let onto: Hero | undefined;
          if (isGear(it)) {
            // gear costs real money early on: ask once before paying, and for whom, those who gain most first
            const slot = it.kind;
            const gains = betterFor(st, it.id);
            const ok = await ui.choose(
              [...gains.map((h) => ({ label: `Buy for ${CLASSES[h.id].hero}`, right: shortChanges(changes(h, slot, it.id), 1), rightColor: toneColor(tone(changes(h, slot, it.id))) })), { label: gains.length ? 'Buy, keep in bag' : 'Buy' }, { label: 'Cancel' }],
              { x: ui.panelX + ui.panelW - 160, y: 36, w: 160, title: `${it.name}, ${it.price} G`, row: 20 },
            );
            if (ok < 0 || ok > gains.length) continue;
            onto = gains[ok];
          } else {
            const opts = amounts(Math.min(99, Math.floor(st.gold / it.price)));
            const q = await ui.choose(
              opts.map((n) => ({ label: `x${n}`, right: `${n * it.price}` })),
              { x: ui.panelX + ui.panelW - 110, y: 36, w: 110, title: `${it.name}\nHow many?`, row: 20 },
            );
            if (q < 0) continue;
            qty = opts[q];
          }
          st.gold -= it.price * qty;
          addItem(st, it.id, qty);
          sfx('buy');
          chrome.gold();
          if (onto && isGear(it) && equip(st, onto, it.kind, it.id)) ui.toast(`${CLASSES[onto.id].hero} puts on the ${it.name}.`);
          else ui.toast(`Bought ${it.name}${qty > 1 ? ` x${qty}` : ''}.`);
        }
      } else if (job === 'Sell') {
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
          const about = (id: string) => `${ITEMS[id].name}: ${ITEMS[id].desc}\n${[betterForText(st, id), st.inv[id] === 1 ? 'Your last one.' : ''].filter(Boolean).join(' ')}\nTap again to sell for ${sellPrice(id)} G.`.replace('\n\n', '\n');
          chrome.fit(all.map(about));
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
              onMove: (i) => void chrome.info(ids.length ? about(ids[i]) : 'You have none of these to sell.'),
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
      } else if (job) {
        if (job === 'Leave') break;
        await sellOld(ui, chrome);
      } else break;
    }
  } finally {
    chrome.destroy();
  }
  await ui.say('Come again!', who);
}

/** All the gear nobody would wear, in one go: the list first, and one tap to sell it. */
async function sellOld(ui: UI, chrome: ReturnType<typeof shopChrome>) {
  const st = game();
  const ids = oldGear(st);
  const all = worthAll(st, ids);
  const text = `Nobody in the party would gain from any of these, and none has a rule of its own.\nTap again to sell them all for ${all} G.`;
  chrome.fit([text]);
  chrome.info(text);
  const r = await ui.choose([{ label: 'Sell all of these', right: `${all} G`, color: COLORS.gold, rightColor: COLORS.gold }, ...ids.map((i) => ({ label: `${ITEMS[i].name} x${st.inv[i]}`, right: `${sellPrice(i) * st.inv[i]}`, disabled: true, plain: true }))], {
    x: ui.panelX, y: 36, w: ui.panelW, maxRows: Math.floor((chrome.top - 36 - 14) / 18), row: 18, tapSelects: true, preview: true,
  });
  if (r !== 0) return;
  for (const i of ids) addItem(st, i, -st.inv[i]);
  st.gold += all;
  sfx('buy');
  chrome.gold();
  ui.toast(`Sold for ${all} G.`);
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
