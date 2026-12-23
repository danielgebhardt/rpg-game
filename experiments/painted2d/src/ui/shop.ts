/** Shops and inns, with the rules of the main game's src/ui/shop.ts. */
import { CLASSES } from '@game/data/classes';
import { ITEMS, SHOPS, type Item } from '@game/data/items';
import { sfx } from '@game/game/audio';
import { game } from '@game/game/session';
import { addItem, canEquip, equip, gearDelta, healAll, heroStats } from '@game/game/state';
import { el, infoPane, list, sheet } from './dom';
import { ui } from './index';

/** Who can equip an item and how it changes their main stat. */
function equipInfo(it: Item): string {
  if (it.kind !== 'weapon' && it.kind !== 'armor' && it.kind !== 'accessory') return '';
  const slot = it.kind;
  const parts: string[] = [];
  for (const h of game().party) {
    if (!canEquip(h.id, it.id)) continue;
    const cur = h.equip[slot];
    const stat = slot === 'weapon' ? 'atk' : slot === 'armor' ? 'def' : null;
    if (stat) {
      const now = heroStats(h)[stat];
      const delta = (it.bonus?.[stat] ?? 0) - ((cur && ITEMS[cur]?.bonus?.[stat]) || 0);
      parts.push(`${CLASSES[h.id].hero} ${stat.toUpperCase()} ${now} \u2192 ${now + delta}`);
    } else parts.push(`${CLASSES[h.id].hero} ${pretty(gearDelta(h, slot, it.id)) || 'no change'}`);
  }
  return parts.length ? parts.join('\n') : 'Nobody in the party can use this.';
}
export const pretty = (d: string) => d.replaceAll('>', ' \u2192 ').replaceAll(/(\d) ([A-Z])/g, '$1,  $2');

export async function shopFlow(id: string, who: string) {
  const goods = SHOPS[id] ?? [];
  const st = game();
  const sh = sheet(who);
  const gold = () => sh.right(`${st.gold} G`);
  gold();
  let top = 0;
  try {
    for (;;) {
      sh.stage.textContent = '';
      const hello = infoPane(sh.stage);
      hello.show('What can I do for you?');
      const p = el('div', 'pn', sh.stage);
      top = await list(['Buy', 'Sell', 'Leave'], { parent: p, start: Math.max(0, top) });
      if (top < 0 || top === 2) break;
      sh.stage.textContent = '';
      const pane = el('div', 'pn fill', sh.stage);
      const info = infoPane(sh.stage);
      let start = 0;
      for (;;) {
        gold();
        pane.textContent = '';
        let pick: (i: number) => void = () => {};
        if (top === 0) {
          const i = await list(
            goods.map((g) => ({ label: ITEMS[g].name, right: `${ITEMS[g].price} G`, disabled: ITEMS[g].price > st.gold })),
            {
              parent: pane, start, tapSelects: true, expose: (d) => (pick = d),
              onMove: (k) => {
                const it = ITEMS[goods[k]];
                const poor = it.price > st.gold;
                info.show(it.desc, `You have ${st.inv[it.id] ?? 0}.${equipInfo(it) ? '\n' + equipInfo(it) : ''}`, { label: poor ? 'Not enough gold' : `Buy for ${it.price} G`, off: poor, go: () => (sfx('confirm'), pick(k)) });
              },
            },
          );
          if (i < 0) break;
          start = i;
          await buy(ITEMS[goods[i]]);
        } else {
          const ids = Object.keys(st.inv).filter((k) => ITEMS[k] && ITEMS[k].kind !== 'key' && ITEMS[k].price > 0 && st.inv[k] > 0);
          if (!ids.length) {
            await ui.say('You have nothing I can buy.', who);
            break;
          }
          const half = (k: string) => Math.floor(ITEMS[k].price / 2);
          const i = await list(
            ids.map((k) => ({ label: `${ITEMS[k].name}  \u00d7${st.inv[k]}`, right: `${half(k)} G` })),
            {
              parent: pane, start, tapSelects: true, expose: (d) => (pick = d),
              onMove: (k) => info.show(ITEMS[ids[k]].desc, `I'll give you ${half(ids[k])} G for that.`, { label: `Sell for ${half(ids[k])} G`, go: () => (sfx('confirm'), pick(k)) }),
            },
          );
          if (i < 0) break;
          start = i;
          if ((await ui.choose([`Sell for ${half(ids[i])} G`, 'Keep it'], { title: ITEMS[ids[i]].name })) !== 0) continue;
          addItem(st, ids[i], -1);
          st.gold += half(ids[i]);
          sfx('buy');
        }
      }
    }
  } finally {
    sh.close();
  }
  await ui.say('Come again!', who);
}

async function buy(it: Item) {
  const st = game();
  let qty = 1;
  if (it.kind === 'use') {
    const opts = [1, 3, 5, 10].filter((n) => n * it.price <= st.gold);
    const q = await ui.choose(opts.map((n) => ({ label: `${n}`, right: `${n * it.price} G` })), { title: `${it.name}: how many?` });
    if (q < 0) return;
    qty = opts[q];
  } else if ((await ui.choose([`Buy for ${it.price} G`, 'Cancel'], { title: it.name })) !== 0) return;
  st.gold -= it.price * qty;
  addItem(st, it.id, qty);
  sfx('buy');
  if (it.kind === 'use' || it.kind === 'key') {
    ui.toast(`Bought ${it.name}${qty > 1 ? ` \u00d7${qty}` : ''}`);
    return;
  }
  // offer to equip new gear straight away
  const slot = it.kind;
  const able = st.party.filter((h) => canEquip(h.id, it.id));
  if (!able.length) return;
  const r = await ui.choose([...able.map((h) => ({ label: `Equip on ${CLASSES[h.id].hero}`, right: pretty(gearDelta(h, slot, it.id).split(' ').slice(0, 2).join(' ')) })), 'Keep in the bag'], { title: `${it.name} bought` });
  if (r < 0 || r >= able.length) return;
  equip(st, able[r], slot, it.id);
  sfx('confirm');
}

export async function innFlow(price: number, who: string, sleep: () => Promise<void>) {
  const st = game();
  if (!(await ui.ask(`Welcome, travellers! A warm bed is ${price} gold a night per party. Would you like to rest?`, who))) {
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
