/** What the menus and shops say and do: gear compared by what matters to each hero, nothing wasted, keys, and words that fit their windows on a phone. */
import { beforeEach, describe, expect, it } from 'vitest';
import { textWidth } from '../src/engine/textures';
import { ITEMS } from '../src/data/items';
import { MAPS } from '../src/data/maps';
import { SHOPS } from '../src/data/items';
import { SKILLS } from '../src/data/skills';
import { amounts, betterFor, betterForText, changes, gain, longChanges, oldGear, sellPrice, shortChanges, tone, worthAll } from '../src/game/gear';
import { CONTROLS, menuKey } from '../src/game/keys';
import { settingRows, updateSettings } from '../src/game/session';
import { canEquip, heroStats, newGame, newHero, statsWith, type GameState } from '../src/game/state';
import { castInField, itemBlock, itemNoNeed, seedText, skillWasted, useItem } from '../src/game/useitem';

/** a phone's window, inside its frame */
const PANEL = 209;
const INSIDE = PANEL - 18;

let st: GameState;
beforeEach(() => {
  st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((h) => newHero(h as 'kael', 20));
});
const hero = (id: string) => st.party.find((h) => h.id === id)!;

describe('comparing gear', () => {
  it('puts MAG first for a staff and a mace, ATK for a sword', () => {
    hero('lyra').equip.weapon = 'oakstaff';
    hero('tobin').equip.weapon = 'club';
    hero('kael').equip.weapon = 'shortsword';
    expect(changes(hero('lyra'), 'weapon', 'moonstaff')[0].stat).toBe('mag');
    expect(changes(hero('tobin'), 'weapon', 'holymace')[0].stat).toBe('mag');
    expect(changes(hero('kael'), 'weapon', 'steelsword')[0].stat).toBe('atk');
    expect(shortChanges(changes(hero('lyra'), 'weapon', 'moonstaff'), 1)).toMatch(/^\+\d+ MAG/);
    expect(longChanges(changes(hero('kael'), 'weapon', 'steelsword'))).toMatch(/^ATK \d+>\d+/);
  });
  it('says who gains, and never someone who would lose or already wears it', () => {
    hero('lyra').equip.weapon = 'moonstaff';
    expect(betterFor(st, 'oakstaff')).toEqual([]);
    expect(betterFor(st, 'moonstaff')).toEqual([]);
    expect(betterForText(st, 'oakstaff')).toMatch(/Nobody/);
    hero('lyra').equip.weapon = 'oakstaff';
    expect(betterForText(st, 'moonstaff')).toBe('Better for Lyra.');
    expect(gain(hero('lyra'), 'weapon', undefined)).toBeLessThan(0);
    expect(betterForText(st, 'herb')).toBe('');
  });
});

describe('what a hero lives by', () => {
  it('no weapon or armor that costs it is ever called better, at any level, over any other', () => {
    const life = { kael: 'atk', vex: 'atk', lyra: 'mag', tobin: 'mag' } as const;
    const gear = Object.values(ITEMS).filter((i) => i.kind === 'weapon' || i.kind === 'armor');
    for (const h of st.party)
      for (const slot of ['weapon', 'armor'] as const) {
        const mine = gear.filter((i) => i.kind === slot && canEquip(h.id, i.id));
        for (const worn of mine)
          for (const i of mine) {
            h.equip = { [slot]: worn.id };
            if (gain(h, slot, i.id) > 0.01) expect(statsWith(h, slot, i.id)[life[h.id as 'kael']], `${h.id}: ${worn.id} > ${i.id}`).toBeGreaterThanOrEqual(heroStats(h)[life[h.id as 'kael']]);
          }
      }
  });
  it('a minus is never good news', () => {
    expect(tone([{ stat: 'mag', from: 57, to: 34 }, { stat: 'def', from: 1, to: 90 }], 5)).toBe(-1);
    expect(tone([{ stat: 'atk', from: 5, to: 9 }])).toBe(1);
    expect([tone([], 10), tone([], 0), tone([], -10)]).toEqual([1, 0, -1]);
  });
});

describe('selling old gear in one go', () => {
  const all = () => (st.inv = Object.fromEntries(Object.keys(ITEMS).map((id) => [id, 2])));
  it('never offers what would help someone, has a rule, or is no gear', () => {
    all();
    for (const h of st.party) h.equip = { weapon: { kael: 'steelsword', lyra: 'moonstaff', tobin: 'holymace', vex: 'fang' }[h.id], armor: Object.keys(ITEMS).find((i) => ITEMS[i].kind === 'armor' && canEquip(h.id, i)), accessory: 'heartstone' };
    const old = oldGear(st);
    expect(old).toContain('shortsword');
    for (const id of old) {
      expect(betterFor(st, id), id).toEqual([]);
      expect(ITEMS[id].perk, id).toBeUndefined();
      expect(['weapon', 'armor', 'accessory']).toContain(ITEMS[id].kind);
    }
    expect(worthAll(st, ['shortsword'])).toBe(2 * sellPrice('shortsword'));
  });
  it('keeps what an empty hand, someone away or someone not met yet could use', () => {
    st.inv = { shortsword: 1, club: 1 };
    hero('kael').equip = {};
    hero('tobin').equip = { weapon: 'holymace' };
    expect(oldGear(st)).toEqual(['club']);
    st.party = st.party.filter((h) => h.id !== 'tobin');
    expect(oldGear(st)).toEqual([]);
  });
});

describe('seeds', () => {
  it('say what they would do before they are gone', () => {
    const h = hero('kael');
    const text = seedText(ITEMS.sunseed, h);
    st.inv = { sunseed: 1 };
    const [from, to] = text.match(/\d+/g)!.map(Number);
    expect(heroStats(h).hp).toBe(from);
    useItem(st, ITEMS.sunseed, h);
    expect(heroStats(h).hp).toBe(to);
  });
});

describe('selling', () => {
  it('pays for every piece of gear but never more than a shop asks, and never for key items', () => {
    const shops = new Set(Object.values(SHOPS).flat());
    for (const i of Object.values(ITEMS)) {
      const p = sellPrice(i.id);
      if (i.kind === 'key') expect(p, i.name).toBe(0);
      else if (i.kind !== 'use') expect(p, i.name).toBeGreaterThan(0);
      if (shops.has(i.id)) expect(p, i.name).toBeLessThan(i.price);
    }
  });
  it('offers round amounts and all of them', () => {
    expect(amounts(1)).toEqual([1]);
    expect(amounts(7)).toEqual([1, 5, 7]);
    expect(amounts(99)).toEqual([1, 5, 10, 99]);
    expect(amounts(0)).toEqual([]);
  });
});

describe('using things from the menu', () => {
  it('wastes nothing', () => {
    st.inv = { herb: 1, ether: 1, antidote: 1, plume: 1 };
    const k = hero('kael');
    for (const i of Object.keys(st.inv)) {
      expect(itemBlock(st, ITEMS[i]), i).toMatch(/Nobody needs it/);
      expect(useItem(st, ITEMS[i], k), i).toBe('');
      expect(st.inv[i], i).toBe(1);
    }
    k.hp = 1;
    expect(itemBlock(st, ITEMS.herb)).toBe('');
    expect(itemNoNeed(ITEMS.herb, hero('lyra'))).toBe('HP is full');
    expect(useItem(st, ITEMS.herb, k)).toMatch(/^Kael: HP 4\d\//);
    expect(st.inv.herb ?? 0).toBe(0);
    k.hp = 0;
    expect(itemNoNeed(ITEMS.ether, k)).toBe('Fallen');
    expect(useItem(st, ITEMS.plume, k)).not.toBe('');
    expect(k.hp).toBeGreaterThan(0);
  });
  it('heals from the skill list, and only when someone is hurt', () => {
    const t = hero('tobin');
    expect(skillWasted(st, SKILLS.heal)).not.toBe('');
    hero('vex').hp = 5;
    expect(skillWasted(st, SKILLS.heal)).toBe('');
    const mp = t.mp;
    castInField(SKILLS.heal, t, [hero('vex')]);
    expect(hero('vex').hp).toBeGreaterThan(5);
    expect(hero('vex').hp).toBeLessThanOrEqual(heroStats(hero('vex')).hp);
    expect(t.mp).toBe(mp - SKILLS.heal.mp);
  });
});

describe('keys', () => {
  it('Caps Lock changes nothing, W A S D move, and browser shortcuts are left alone', () => {
    for (const [k, v] of [['w', 'up'], ['A', 'left'], ['S', 'down'], ['d', 'right'], ['Z', 'ok'], ['X', 'cancel'], ['Enter', 'ok'], ['Escape', 'cancel'], ['ArrowUp', 'up']] as const) expect(menuKey({ key: k }), k).toBe(v);
    expect(menuKey({ key: 's', ctrlKey: true })).toBeUndefined();
    expect(menuKey({ key: 'q' })).toBeUndefined();
  });
});

describe('settings', () => {
  it('every row goes round all its choices and comes back', () => {
    for (const { label } of settingRows()) {
      const row = () => settingRows().find((r) => r.label === label)!;
      const first = row().right;
      const seen = new Set<string>([first]);
      for (let i = 0; i < 8; i++) {
        updateSettings(row().next());
        if (row().right === first) break;
        seen.add(row().right);
      }
      expect(row().right, label).toBe(first);
      expect(seen.size, label).toBeGreaterThan(1);
    }
  });
});

describe('words fit their windows on a phone', () => {
  const fits = (s: string, w: number) => expect(textWidth(s), s).toBeLessThanOrEqual(w);
  it('names of gear and items beside their numbers', () => {
    for (const i of Object.values(ITEMS)) {
      fits(`${i.name} x99`, INSIDE - 12 - 6 - textWidth('99999')); // Sell
      if (i.kind === 'weapon' || i.kind === 'armor' || i.kind === 'accessory') {
        fits(i.name, INSIDE - 12 - 6 - textWidth('Accessory')); // Equip
        fits(`Now: ${i.name}`, INSIDE);
      }
    }
  });
  it('place names, stats, settings and controls', () => {
    for (const m of Object.values(MAPS)) fits(m.name, INSIDE);
    fits('ATK 999  DEF 999  MAG 999  SPD 999', INSIDE);
    for (const r of settingRows()) fits(r.sub, INSIDE);
    for (const { lines } of CONTROLS) for (const [what, does] of lines) {
      fits(what, 105);
      for (const w of does.split(' ')) fits(w, PANEL - 125);
    }
  });
});
