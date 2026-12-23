/** Shops and inns. */
import { CLASSES } from '@game/data/classes';
import { ITEMS, SHOPS, type Item } from '@game/data/items';
import { sfx } from '@game/game/audio';
import { game } from '@game/game/session';
import { addItem, canEquip, equip, healAll } from '@game/game/state';
import { Screen, gearChange } from './screen';
import { h, icon, portraitEl, ui, type Row } from './ui';

const ICON: Record<string, string> = { use: 'heal', weapon: 'sword', armor: 'armor', accessory: 'ring', key: 'key' };
type Slot = 'weapon' | 'armor' | 'accessory';
const isGear = (it: Item): it is Item & { kind: Slot } => it.kind === 'weapon' || it.kind === 'armor' || it.kind === 'accessory';
const purse = () => `${game().gold.toLocaleString('en-US')} G`;

/** What an item does, how many you have, and what it would change on each hero. */
function info(it: Item, note = ''): Node {
  const st = game();
  const el = h('div', {}, h('p', {}, it.desc), h('p.facts', {}, `You have ${st.inv[it.id] ?? 0}.${note ? ' ' + note : ''}`));
  if (!isGear(it)) return el;
  const able = st.party.filter((p) => canEquip(p.id, it.id));
  el.append(able.length
    ? h('div.fits', {}, ...able.map((p) => {
        const worn = p.equip[it.kind] === it.id;
        const d = worn ? { text: 'Worn now', tone: 'dim' } : gearChange(p, it.kind, it.id);
        return h('div.fit.' + d.tone, {}, portraitEl(CLASSES[p.id].look, CLASSES[p.id].hero, 'tiny'), h('span', {}, d.text));
      }))
    : h('p.facts', {}, 'Nobody in the party can use this.'));
  return el;
}

export async function shopFlow(id: string, who: string) {
  const st = game();
  const s = new Screen('shop');
  let start = 0;
  try {
    for (;;) {
      const r = await ui.choose(
        [{ label: 'Buy', sub: 'See the wares', icon: icon('bag') }, { label: 'Sell', sub: 'Half of what it cost', icon: icon('coin') }, { label: 'Leave', icon: icon('door') }],
        { host: s.page(who, purse()), start, title: 'What can I do for you?' },
      );
      if (r < 0 || r === 2) break;
      start = r;
      await (r === 0 ? buy(s, SHOPS[id] ?? []) : sell(s));
    }
  } finally {
    s.close();
  }
  await ui.say('Come again!', who);
}

async function buy(s: Screen, list: string[]) {
  const st = game();
  let start = 0;
  for (;;) {
    const pick = await ui.choose(
      list.map((i): Row => ({ label: ITEMS[i].name, right: `${ITEMS[i].price.toLocaleString('en-US')} G`, rightTone: 'gold', disabled: ITEMS[i].price > st.gold, icon: icon(ICON[ITEMS[i].kind]) })),
      { host: s.page('Buy', purse()), start, tapSelects: true, action: 'Buy', help: (i) => info(ITEMS[list[i]], ITEMS[list[i]].price > st.gold ? 'Not enough gold.' : '') },
    );
    if (pick < 0) return;
    start = pick;
    const it = ITEMS[list[pick]];
    let qty = 1;
    if (it.kind === 'use') {
      const n = [1, 3, 5, 10].filter((k) => k * it.price <= st.gold);
      const q = await ui.choose(n.map((k): Row => ({ label: `×${k}`, right: `${(k * it.price).toLocaleString('en-US')} G`, rightTone: 'gold' })), { title: `${it.name}: how many?` });
      if (q < 0) continue;
      qty = n[q];
    } else if ((await ui.choose([`Buy for ${it.price.toLocaleString('en-US')} G`, 'Cancel'], { title: it.name })) !== 0) continue;
    st.gold -= it.price * qty;
    addItem(st, it.id, qty);
    sfx('buy');
    s.setInfo(purse());
    const able = isGear(it) ? st.party.filter((p) => canEquip(p.id, it.id)) : [];
    if (!isGear(it) || !able.length) {
      ui.toast(`Thank you! ${it.name}${qty > 1 ? ` ×${qty}` : ''}`);
      continue;
    }
    const w = await ui.choose(
      [...able.map((p): Row => ({ label: CLASSES[p.id].hero, sub: gearChange(p, it.kind, it.id).text, icon: portraitEl(CLASSES[p.id].look, CLASSES[p.id].hero) })), { label: 'Keep it in the bag', icon: icon('bag') }],
      { title: 'Equip it now?' },
    );
    if (w < 0 || w >= able.length) continue;
    equip(st, able[w], it.kind, it.id);
    ui.toast(`${CLASSES[able[w].id].hero} equipped the ${it.name}.`);
  }
}

async function sell(s: Screen) {
  const st = game();
  let start = 0;
  for (;;) {
    const ids = Object.keys(st.inv).filter((i) => ITEMS[i] && st.inv[i] > 0 && ITEMS[i].kind !== 'key' && ITEMS[i].price > 0);
    if (!ids.length) return ui.toast('Nothing to sell.');
    const worth = (i: string) => Math.floor(ITEMS[i].price / 2);
    const pick = await ui.choose(
      ids.map((i): Row => ({ label: `${ITEMS[i].name} ×${st.inv[i]}`, right: `${worth(i).toLocaleString('en-US')} G`, rightTone: 'gold', icon: icon(ICON[ITEMS[i].kind]) })),
      { host: s.page('Sell', purse()), start, tapSelects: true, action: 'Sell one', help: (i) => info(ITEMS[ids[i]]) },
    );
    if (pick < 0) return;
    start = pick;
    const it = ITEMS[ids[pick]];
    if (isGear(it) && (await ui.choose([`Sell for ${worth(it.id).toLocaleString('en-US')} G`, 'Cancel'], { title: it.name })) !== 0) continue;
    addItem(st, it.id, -1);
    st.gold += worth(it.id);
    sfx('buy');
  }
}

/** A night at the inn. `sleep` plays the fade and the lullaby. */
export async function innFlow(price: number, who: string, sleep: () => Promise<void>) {
  const st = game();
  if (!(await ui.ask(`Welcome, travellers! A warm bed is ${price} gold a night per party. Would you like to rest?`, who))) return ui.say('Safe travels, then.', who);
  if (st.gold < price) return ui.say("Oh dear, you're a little short. Come back when you have the coin.", who);
  st.gold -= price;
  await sleep();
  healAll(st);
  await ui.say('Good morning! You all look much better. Take care out there.', who);
}
