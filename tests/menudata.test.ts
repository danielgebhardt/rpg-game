/** What the menus by hero know: better gear, whose piece it is, healing, the bag's tabs, the map's towns, Help, and the arrow keys between boxes. */
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { FOE_ICONS, HERO_ICONS, iconMet, LESSONS, lessons, sawIcons } from '../src/data/help';
import { ITEMS } from '../src/data/items';
import { MAPS } from '../src/data/maps';
import { textWidth } from '../src/engine/textures';
import { beside, pageKey, type Box } from '../src/game/keys';
import { bagList, bestInBag, betterSlots, freeShards, gearOptions, healPreview, heroBonds, heroNote, heroStrengths, leftWith, mapStops, partySpot, rewards, travelBlock, wear, wearBest } from '../src/game/menudata';
import { newGame, newHero, setFlag, type GameState } from '../src/game/state';
import { TOWNS } from '../src/game/teleport';

/** the inside of a phone's window in the original look */
const INSIDE = 191;
let st: GameState;
beforeEach(() => {
  st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((h) => newHero(h, 20));
  st.inv = {};
});
const hero = (id: string) => st.party.find((h) => h.id === id)!;
const count = () => {
  const all: Record<string, number> = { ...st.inv };
  for (const h of st.party) for (const id of Object.values(h.equip)) if (id) all[id] = (all[id] ?? 0) + 1;
  return Object.fromEntries(Object.entries(all).filter(([, n]) => n > 0));
};

describe('gear by hero', () => {
  it('lists the best first, what others wear too, and the empty slot last', () => {
    hero('kael').equip.accessory = 'ring';
    hero('vex').equip.accessory = undefined;
    st.inv = { heartstone: 1 };
    const o = gearOptions(st, hero('vex'), 'accessory');
    expect(o.map((x) => x.id)).toEqual(['heartstone', 'ring', undefined]);
    expect(o[1].from).toBe(hero('kael'));
    expect(o[0].gain).toBeGreaterThan(o[1].gain);
  });
  it('swaps with another hero, and loses and makes nothing', () => {
    hero('kael').equip.accessory = 'heartstone';
    hero('vex').equip.accessory = 'ring';
    const before = count();
    const o = gearOptions(st, hero('vex'), 'accessory').find((x) => x.id === 'heartstone')!;
    expect(leftWith(hero('vex'), 'accessory', hero('kael'))).toBe('ring');
    wear(st, hero('vex'), 'accessory', o);
    expect([hero('vex').equip.accessory, hero('kael').equip.accessory]).toEqual(['heartstone', 'ring']);
    expect(count()).toEqual(before);
  });
  it('leaves the other hero bare when they can\'t wear the old piece', () => {
    // Lyra and Tobin share robes or not, whatever the data says: nothing may vanish either way
    for (const a of st.party)
      for (const b of st.party)
        for (const slot of ['weapon', 'armor', 'accessory'] as const) {
          if (a === b) continue;
          const before = count();
          for (const o of gearOptions(st, a, slot).filter((x) => x.from === b)) wear(st, a, slot, o);
          expect(count()).toEqual(before);
        }
  });
  it('Best gear takes the bag\'s best and leaves the others alone', () => {
    hero('kael').equip = { weapon: 'shortsword' };
    hero('vex').equip.accessory = 'heartstone';
    st.inv = { steelsword: 1, bronzesword: 1, ring: 1 };
    const before = count();
    expect(betterSlots(st, hero('kael'))).toEqual(['weapon', 'accessory']);
    expect(heroNote(st, hero('kael'))).toBe('Better gear');
    expect(bestInBag(st, hero('kael'), 'weapon')).toBe('steelsword');
    expect(wearBest(st, hero('kael'))).toEqual([ITEMS.steelsword.name, ITEMS.ring.name]);
    expect(heroNote(st, hero('kael'))).toBe('');
    expect(hero('vex').equip.accessory).toBe('heartstone');
    expect(count()).toEqual(before);
  });
});

describe('the first page', () => {
  it('says what Heal all costs without casting it', () => {
    expect(healPreview(st).why).toBe('Everyone is well.');
    hero('lyra').hp = 1;
    const mp = hero('tobin').mp;
    expect(healPreview(st).mp).toBeGreaterThan(0);
    expect([hero('lyra').hp, hero('tobin').mp]).toEqual([1, mp]);
    hero('tobin').mp = 0;
    hero('lyra').mp = 0;
    expect(healPreview(st).why).toBe('Not enough MP.');
  });
  it('says who has fallen, not that everyone is well', () => {
    hero('lyra').hp = 0;
    expect(healPreview(st).why).toBe('Lyra has fallen. Use a Phoenix Plume or Raise.');
    hero('vex').hp = 0;
    expect(healPreview(st).why).toMatch(/^Lyra and Vex have fallen/);
    // the healer is down and someone is hurt: MP has nothing to do with it
    [hero('lyra').hp, hero('vex').hp, hero('tobin').hp, hero('kael').hp] = [50, 50, 0, 1];
    expect(healPreview(st).why).toMatch(/^Tobin has fallen/);
  });
  it('counts free shards only while someone has room', () => {
    st.inv = { shard1: 1, shard2: 1 };
    st.party.forEach((h) => (h.attuned = undefined));
    expect(freeShards(st)).toEqual(['shard1', 'shard2']);
    hero('kael').attuned = { id: 'shard1', sp: 0 };
    expect(freeShards(st)).toEqual(['shard2']);
  });
  it('puts gear that helps first in the bag, and keys apart', () => {
    hero('kael').equip = { weapon: 'steelsword' };
    st.inv = { herb: 2, bronzesword: 1, heartstone: 1, shard1: 1 };
    expect(bagList(st, 0)).toEqual(['herb']);
    expect(bagList(st, 1)).toEqual(['heartstone', 'bronzesword']);
    expect(bagList(st, 2)).toEqual(['shard1']);
  });
});

describe('a hero', () => {
  it('shows resistances from the shard and bonds with everyone met', () => {
    hero('kael').attuned = { id: 'shard1', sp: 540 };
    expect(heroStrengths(hero('kael'))[0][1]).toMatch(/Fire/);
    setFlag(st, 'bond:kael-lyra:1');
    expect(heroBonds(st, 'kael').map((b) => b.name).sort()).toEqual(['Lyra', 'Tobin', 'Vex']);
    expect(heroBonds(st, 'kael').find((b) => b.name === 'Lyra')).toMatchObject({ rank: 1 });
  });
});

describe('the map', () => {
  it('has a pin for every town once visited, and marks work and rewards', () => {
    expect(mapStops(st, MAPS.brindle).map((s) => s.town.id)).toEqual(['brindle']);
    for (const t of TOWNS) setFlag(st, `visited:${t.id}`);
    const all = mapStops(st, MAPS.brindle);
    expect(all.map((s) => s.town.id)).toEqual(TOWNS.map((t) => t.id));
    expect(all.filter((s) => s.here).map((s) => s.town.id)).toEqual(['brindle']);
    expect(all.find((s) => s.town.id === 'wyn')!.tag).toBe('');
    setFlag(st, 'grotto_quest');
    // where it was asked for is not where it leads: said in words, no tag
    expect(mapStops(st, MAPS.brindle).find((s) => s.town.id === 'wyn')).toMatchObject({ tag: '', note: expect.stringMatching(/^Asked for here: /) });
    setFlag(st, 'corin_home');
    expect(mapStops(st, MAPS.brindle).find((s) => s.town.id === 'wyn')!.tag).toBe('Reward');
    expect(rewards(st)).toBe(1);
  });
  it('says why there is no travelling', () => {
    expect(travelBlock(st, MAPS.brindle)).toBe('');
    expect(travelBlock(st, MAPS.cave1)).not.toBe('');
    hero('lyra').mp = 0;
    expect(travelBlock(st, MAPS.brindle)).toMatch(/MP/);
    st.party = [newHero('kael', 5)];
    expect(travelBlock(st, MAPS.brindle)).toBe('No quick way to travel yet.');
    expect(partySpot(st, MAPS.brindle)).toBeTruthy();
  });
});

describe('Help', () => {
  const sources = ['src/game', 'src/game/scenes', 'src/data'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.ts') && f !== 'help.ts').map((f) => readFileSync(`${d}/${f}`, 'utf8'))).join('\n');
  it('opens on flags that the game really sets', () => {
    const flags = [...HERO_ICONS, ...FOE_ICONS, ...LESSONS].flatMap((e) => e.met ?? []);
    const heart = (f: string) => f.startsWith('heart_') && /heart_\$\{/.test(sources);
    expect([...new Set(flags)].filter((f) => !sources.includes(f) && !heart(f))).toEqual([]);
  });
  it('has a picture for every icon in the original look', () => {
    const boot = readFileSync('src/game/scenes/BootScene.ts', 'utf8');
    for (const i of [...HERO_ICONS, ...FOE_ICONS]) expect(boot, i.icon).toContain(`'st_${i.icon}'`);
  });
  it('explains an icon from the first time a battle shows it', () => {
    const st = newGame();
    const shell = FOE_ICONS.find((i) => i.icon === 'shell')!;
    expect(iconMet(st, shell)).toBe(false);
    sawIcons(st, ['shell', 'poison']);
    expect(iconMet(st, shell)).toBe(true);
    expect(iconMet(st, FOE_ICONS.find((i) => i.icon === 'mirror')!)).toBe(false);
    // what is always there needs no note in the save
    expect(st.flags).toEqual(['icon:shell']);
  });
  it('starts small and never gives a boss\'s mechanics away early', () => {
    expect(FOE_ICONS.every((i) => i.met?.length)).toBe(true);
    expect(lessons(newGame()).length).toBeLessThan(LESSONS.length);
  });
  it('fits its names in a phone\'s window', () => {
    for (const i of [...HERO_ICONS, ...FOE_ICONS]) expect(textWidth(i.name)).toBeLessThan(INSIDE - 14);
    for (const l of LESSONS) expect(textWidth(l.title)).toBeLessThan(INSIDE);
  });
});

describe('keys', () => {
  // two cards over a grid of two columns
  const box = (left: number, top: number, width = 50, height = 20): Box => ({ left, top, width, height });
  const cells = [box(0, 0, 100), box(0, 20, 100), box(0, 50), box(50, 50), box(0, 70), box(50, 70)];
  it('arrows go to the nearest box that way and come round', () => {
    expect(beside(cells, 0, 'down')).toBe(1);
    expect(beside(cells, 1, 'down')).toBe(2);
    expect(beside(cells, 2, 'right')).toBe(3);
    expect(beside(cells, 3, 'down')).toBe(5);
    expect(beside(cells, 3, 'up')).toBe(1);
    expect(beside(cells, 4, 'down')).toBe(0);
    expect(beside(cells, 0, 'left')).toBe(0);
  });
  it('reaches every box from every other', () => {
    for (let a = 0; a < cells.length; a++) {
      const seen = new Set([a]);
      for (const at of seen) for (const k of ['up', 'down', 'left', 'right'] as const) seen.add(beside(cells, at, k));
      expect(seen.size).toBe(cells.length);
    }
  });
  it('Q, E and M work with Caps Lock and not with Ctrl', () => {
    expect(['q', 'E', 'M'].map((key) => pageKey({ key }))).toEqual(['prev', 'next', 'close']);
    expect(pageKey({ key: 'e', ctrlKey: true })).toBeUndefined();
  });
});
