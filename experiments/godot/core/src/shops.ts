/** Shops as view models and actions: a port of src/ui/shop.ts. (Inns are in world.ts.) */
import { CLASSES } from '../../../../src/data/classes';
import { ITEMS, SHOPS, type Item } from '../../../../src/data/items';
import { game } from '../../../../src/game/session';
import { addItem, canEquip, gearDelta, heroStats, statsWith } from '../../../../src/game/state';
import { S } from './session';
import { sfx } from './world';

type Args = Record<string, any>;
const half = (it: Item) => Math.floor(it.price / 2);

/** Who can wear it, and what it would change. */
function gear(it: Item) {
  if (it.kind !== 'weapon' && it.kind !== 'armor' && it.kind !== 'accessory') return [];
  const slot = it.kind;
  return game()
    .party.filter((h) => canEquip(h.id, it.id))
    .map((h) => {
      const a = heroStats(h);
      const b = statsWith(h, slot, it.id);
      const d = slot === 'weapon' ? b.atk + b.mag - a.atk - a.mag : slot === 'armor' ? b.def - a.def : (Object.keys(a) as (keyof typeof a)[]).reduce((n, k) => n + b[k] - a[k], 0);
      return { hero: h.id, name: CLASSES[h.id].hero, delta: gearDelta(h, slot, it.id) || 'same', better: Math.sign(d) };
    });
}

function list(shop: string) {
  const st = game();
  if (!SHOPS[shop]) throw new Error(`no shop ${shop}`);
  return {
    gold: st.gold,
    buy: SHOPS[shop].map((id) => {
      const it = ITEMS[id];
      return { id, name: it.name, desc: it.desc, price: it.price, have: st.inv[id] ?? 0, afford: it.price <= st.gold, kind: it.kind, gear: gear(it) };
    }),
    sell: Object.keys(st.inv)
      .filter((i) => st.inv[i] > 0 && ITEMS[i] && ITEMS[i].kind !== 'key' && ITEMS[i].price > 0)
      .map((id) => ({ id, name: ITEMS[id].name, desc: ITEMS[id].desc, price: half(ITEMS[id]), have: st.inv[id] })),
  };
}

const count = (n: unknown) => Math.max(1, Math.min(99, Math.floor(Number(n) || 1)));
const said = (ok: boolean, text: string) => {
  sfx(ok ? 'buy' : 'bump');
  return { ok, text, gold: game().gold };
};

function buy(shop: string, id: string, n: number) {
  const st = game();
  const it = ITEMS[id];
  if (!it || !SHOPS[shop]?.includes(id)) return said(false, 'Not sold here.');
  if (it.price * n > st.gold) return said(false, 'Not enough gold.');
  st.gold -= it.price * n;
  addItem(st, id, n);
  return said(true, `Thank you! (${it.name} x${n})`);
}
function sell(id: string, n: number) {
  const st = game();
  const it = ITEMS[id];
  if (!it || it.kind === 'key' || it.price <= 0 || (st.inv[id] ?? 0) < n) return said(false, "I can't buy that.");
  addItem(st, id, -n);
  st.gold += half(it) * n;
  return said(true, `Sold ${it.name}${n > 1 ? ` x${n}` : ''} for ${half(it) * n} G.`);
}

export function shopReq(m: string, a: Args): unknown {
  const r = m === 'list' ? list(a.shop) : m === 'buy' ? buy(a.shop, a.id, count(a.n)) : m === 'sell' ? sell(a.id, count(a.n)) : { error: `unknown request s.${m}` };
  S.world?.syncHud();
  return r;
}
