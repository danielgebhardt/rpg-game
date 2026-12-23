/** Shops and inns. */
import { CLASSES } from '../../core/data/classes';
import { ITEMS, SHOPS, type Item, type ItemKind } from '../../core/data/items';
import { sfx } from '../../core/game/audio';
import { amounts, betterFor, betterForText, changes, isGear, longChanges, sellPrice, shortChanges } from '../../core/game/gear';
import { game } from '../../core/game/session';
import { addItem, canEquip, equip, healAll, heroStats } from '../../core/game/state';
import { itemIcon } from './fieldmenu';
import { ICONS } from './icons';
import { Screen } from './screen';
import { TAB, type UI } from './ui';

export const delta = (d: string) => d.replace(/ (?=[A-Z])/g, ', ').replaceAll('>', ' → ');

/** The tabs of the Sell page. */
const SELL_TABS: { name: string; kind: ItemKind }[] = [
  { name: 'Items', kind: 'use' },
  { name: 'Weapons', kind: 'weapon' },
  { name: 'Armor', kind: 'armor' },
  { name: 'Extras', kind: 'accessory' },
];

/** Who can wear an item, and what it would change. */
function equipInfo(it: Item): string {
  if (!isGear(it)) return '';
  const slot = it.kind;
  const parts = game()
    .party.filter((m) => canEquip(m.id, it.id))
    .map((m) => `${CLASSES[m.id].hero}: ${m.equip[slot] === it.id ? 'wearing one' : (slot === 'accessory' ? shortChanges(changes(m, slot, it.id), 4).replace(/ (?=[+-])/g, ', ') : delta(longChanges(changes(m, slot, it.id)))) || 'no change'}`);
  return parts.length ? parts.join('\n') : 'Nobody in the party can use this.';
}

export async function shopFlow(ui: UI, id: string, who: string) {
  const list = SHOPS[id] ?? [];
  const s = new Screen(ui);
  try {
    let at = 0;
    for (;;) {
      s.page(who, 'What can I do for you?');
      const top = await ui.choose(
        [
          { label: 'Buy', icon: ICONS.item },
          { label: 'Sell', icon: ICONS.accessory },
          { label: 'Leave', icon: ICONS.run },
        ],
        { host: s.box('body fit'), cls: 'menu-grid', start: at },
      );
      if (top === 0) await buy(s, list);
      else if (top === 1) await sell(s);
      else break;
      at = top;
    }
  } finally {
    s.close();
  }
  await ui.say('Come again!', who);
}

async function buy(s: Screen, list: string[]) {
  const st = game();
  const ui = s.ui;
  let start = 0;
  const view = { top: 0 };
  for (;;) {
    s.page('Buy');
    const host = s.box('body');
    const pick = await ui.choose(
      list.map((i) => ({ label: ITEMS[i].name, right: `${ITEMS[i].price} G`, icon: itemIcon(ITEMS[i]), disabled: ITEMS[i].price > st.gold })),
      {
        host,
        infoHost: s.info(),
        start,
        view,
        tapSelects: true,
        keep: true,
        action: 'Buy',
        info: (i) => {
          const it = ITEMS[list[i]];
          return { head: it.name, text: `${it.desc.replace(/([^.!?])$/, '$1.')} You have ${st.inv[it.id] ?? 0}.`, facts: [equipInfo(it), it.price > st.gold ? 'Not enough gold.' : ''].filter(Boolean).join('\n') };
        },
      },
    );
    if (pick < 0) return;
    start = pick;
    const it = ITEMS[list[pick]];
    let qty = 1;
    if (it.kind === 'use') {
      const opts = amounts(Math.min(99, Math.floor(st.gold / it.price)));
      const q = await ui.choose(opts.map((n) => ({ label: `×${n}`, right: `${n * it.price} G` })), { title: `How many ${it.name}?` });
      if (q < 0) continue;
      qty = opts[q];
    } else if ((await ui.choose([`Buy for ${it.price} G`, 'Cancel'], { title: it.name })) !== 0) continue;
    st.gold -= it.price * qty;
    addItem(st, it.id, qty);
    sfx('buy');
    s.refreshGold();
    ui.toast(`Bought ${it.name}${qty > 1 ? ` ×${qty}` : ''}`);
    // offer to equip new gear straight away
    if (isGear(it)) {
      const slot = it.kind;
      // those who gain most first
      const best = betterFor(st, it.id);
      const able = st.party.filter((m) => canEquip(m.id, it.id)).sort((a, b) => (best.indexOf(a) + 1 || 9) - (best.indexOf(b) + 1 || 9));
      if (!able.length) continue;
      const r = await ui.choose([...able.map((m) => ({ label: CLASSES[m.id].hero, right: shortChanges(changes(m, slot, it.id), 3).replace(/ (?=[+-])/g, ', ') || 'same', rightColor: best.includes(m) ? 0xa5dc7c : undefined })), { label: 'Keep in bag' }], { title: 'Equip it now?' });
      if (r >= 0 && r < able.length) equip(st, able[r], slot, it.id);
    }
  }
}

async function sell(s: Screen) {
  const st = game();
  const ui = s.ui;
  let tab = -1;
  let start = 0;
  const view = { top: 0 };
  for (;;) {
    const all = Object.keys(st.inv).filter((i) => sellPrice(i) > 0);
    if (!all.length) {
      ui.toast('You have nothing I can buy.');
      return;
    }
    const of = (t: number) => all.filter((i) => ITEMS[i].kind === SELL_TABS[t].kind);
    const dim = SELL_TABS.map((_, t) => !of(t).length);
    if (tab < 0) tab = dim.indexOf(false);
    const ids = of(tab);
    s.page('Sell');
    const host = s.box('body');
    const price = sellPrice;
    const about = (i: string) => ({ head: ITEMS[i].name, text: ITEMS[i].desc, facts: [betterForText(st, i), st.inv[i] === 1 ? 'Your last one.' : '', `I'll give you ${price(i)} G for one.`].filter(Boolean).join('\n') });
    const pick = await ui.choose(
      ids.map((i) => ({ label: `${ITEMS[i].name} ×${st.inv[i]}`, right: `${price(i)} G`, icon: itemIcon(ITEMS[i]) })),
      { host, infoHost: s.info(), start, view, tabs: { names: SELL_TABS.map((t) => t.name), at: tab, dim, none: 'You have none of these to sell.' }, tapSelects: true, keep: true, action: 'Sell', info: (i) => about(ids[i]) },
    );
    if (pick < 0) return;
    if (pick >= TAB) {
      tab = pick - TAB;
      start = view.top = 0;
      continue;
    }
    start = pick;
    const id = ids[pick];
    // one, or how many of a stack
    const opts = amounts(st.inv[id]);
    const n = await ui.choose([...(opts.length === 1 ? [`Sell for ${price(id)} G`] : opts.map((k) => ({ label: k === st.inv[id] ? `All ${k}` : `×${k}`, right: `${k * price(id)} G` }))), 'Cancel'], { title: ITEMS[id].name });
    if (n < 0 || n >= opts.length) continue;
    addItem(st, id, -opts[n]);
    st.gold += opts[n] * price(id);
    sfx('buy');
  }
}

export async function innFlow(ui: UI, price: number, who: string, sleep: () => Promise<void>) {
  const st = game();
  const rested = st.party.every((m) => m.hp >= heroStats(m).hp && m.mp >= heroStats(m).mp && !m.poison);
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
