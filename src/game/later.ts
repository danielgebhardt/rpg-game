/**
 * What the game keeps up once the story has moved on: who minds the houses of people who are away (standins.ts), what was
 * left behind in a Brindle that isn't there any more, and the Elder's house on the last morning.
 */
import { ITEMS } from '../data/items';
import { MAPS } from '../data/maps';
import { STAND_INS } from '../data/standins';
import { chapelRest } from './rest';
import { has } from './scriptkit';
import type { Ctx } from './scripts';
import { addItem, hasFlag, setFlag, type GameState } from './state';

/** The chests of each Brindle that can't be gone back to. Whatever is still in them is handed over by whoever is there now. */
export const LOST_MAPS: Record<'day' | 'siege' | 'vigil', string[]> = {
  day: ['brindle'],
  siege: ['brindle_siege', 'siege_elder'],
  vigil: ['vg_elder'],
};

/** Chests nobody opened on those maps, and Kael's own house if the squad in it was never driven out. */
export function leftBehind(st: GameState, when: (keyof typeof LOST_MAPS)[]) {
  const chests = when.flatMap((w) => LOST_MAPS[w]).flatMap((m) => MAPS[m].chests).filter((x) => !hasFlag(st, `chest:${x.id}`));
  return { chests, squad: when.includes('siege') && hasFlag(st, 'beat_sable') && !hasFlag(st, 'siege_c') };
}

/** Hands all of it over. Returns false if there was nothing. */
async function handOver(c: Ctx, when: (keyof typeof LOST_MAPS)[], line: string, who: string) {
  const { chests, squad } = leftBehind(c.st, when);
  if (!chests.length && !squad) return false;
  await c.say(line, who);
  let gold = 0;
  const items: Record<string, number> = squad ? { salve: 2 } : {};
  if (squad) setFlag(c.st, 'siege_c');
  for (const x of chests) {
    setFlag(c.st, `chest:${x.id}`);
    if (x.item) items[x.item] = (items[x.item] ?? 0) + (x.count ?? 1);
    gold += x.gold ?? 0;
  }
  for (const [id, n] of Object.entries(items)) addItem(c.st, id, n);
  c.st.gold += gold;
  c.sfx('chest');
  c.refresh();
  const got = [...Object.entries(items).map(([id, n]) => `${n > 1 ? `${n} x ` : ''}${ITEMS[id].name}`), ...(gold ? [`${gold} G`] : [])];
  // three to a box, so it fits a phone
  for (let i = 0; i < got.length; i += 3) await c.say(`Received ${got.slice(i, i + 3).join(', ')}!`, '');
  return true;
}

export const LATER: Record<string, (c: Ctx) => Promise<void>> = {
  /** the first walk into Brindle once Sable is gone */
  async brindleHome(c) {
    setFlag(c.st, 'brindle_home');
    await c.say('The banners are down. Half the village is out in the lanes with lanterns, looking at everything, and touching the walls to make sure.', '');
    await c.say('They\'re home. They\'re all home.', 'Kael');
    await handOver(c, ['siege'], 'Kael! We went round picking up after that lot. These were lying about, and nobody here owns them, so I expect they\'re yours.', 'Guard');
  },
  /** the lamplighter who sat in the Elder's house on the last evening is still there in the morning */
  async dawnSage(c) {
    await handOver(c, ['day', 'siege', 'vigil'], 'Oh, good. People keep handing me things they think you left behind, all over the village. I\'ve kept them in a box.', 'Lamplighter');
    await c.say('Every hill answered. I wrote them all down. Then the sun came up, and I found I had written the last nine on my sleeve.', 'Lamplighter');
    await c.say('The Elder is out by the well, if you want her. She says she isn\'t coming indoors until it rains.', 'Lamplighter');
  },
  ...Object.fromEntries(
    STAND_INS.map((s) => [
      `stand:${s.id}`,
      async (c: Ctx) => {
        await c.say(has(c, 'long_night_over') ? s.dawn : has(c, 'ch10_start') ? (s.eve ?? s.night) : s.night, s.name);
        if (s.heals) await chapelRest(c, s.name);
        if (s.shop) await c.shop(s.shop, s.name);
      },
    ]),
  ),
  /** the people let out of the Siegeworks, once they have walked to Lanternrest */
  async millerInn(c) {
    await c.say(
      has(c, 'chapter5_done') ? 'There were nineteen of us in that cell, and all nineteen are eating. The innkeeper won\'t take a penny. I keep trying. I hide it under the plates.' : 'We made it! Straight down the road, holding hands like children. Get her for us, won\'t you? Get Sable.',
      'Miller Oakes',
    );
  },
};
