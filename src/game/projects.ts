/**
 * What the party's gold can build in chapters 4 to 7, one thing a chapter: each changes its town for good and gives something
 * back (Candlemere's own three are in scripts8.ts, `RESTORE`; Brindle's in scripts10.ts). Someone who already lives there asks,
 * after whatever else they have to say (`withProjects`), and the town is drawn as it stands by its map's `gates`.
 */
import { VISITORS } from '../data/built';
import { ITEMS } from '../data/items';
import { addItem, hasFlag, setFlag, type GameState } from './state';
import type { Ctx } from './scripts';

type Script = (c: Ctx) => Promise<void>;

export interface Project {
  /** set once it has been asked for, and once it is paid for */
  asked: string;
  flag: string;
  cost: number;
  /** whose script it follows, and the name on their windows */
  by: string;
  who: string;
  /** they ask from here on */
  from: string;
  town: string;
  title: string;
  /** 'Pay 10000 gold to ...?' */
  what: string;
  ask: string[];
  /** where the party stands when it is finished, and the script that plays there */
  at: [string, number, number];
  then: string;
  after: string[];
  /** asked for or finished once the Long Night is over, where the lines above speak of the dark and the cold */
  dawn?: { ask: string[]; after: string[] };
  /** what they say about it from then on, after their own lines */
  thanks: string;
  gift: [string, number];
}

export const PROJECTS: Project[] = [
  {
    asked: 'gf_lamps_asked', flag: 'gf_lamps', cost: 10000, by: 'peatcutter', who: 'Peat-cutter Wil', from: 'met_reeve', town: 'Greyfen',
    title: 'Lamps for Greyfen', what: 'put lamps along Greyfen\'s road',
    ask: ['Folk walk off the road here in the fog, you know. One step and you\'re in the bog to your neck.', 'Posts, glass and oil, all the way down the street. That\'s all it would take. That, and ten thousand gold.'],
    at: ['greyfen', 12, 13], then: 'fenLampsLit',
    after: ['One after another the lamps catch, all the way down to the gate. The fog turns gold.', 'Well, look at that. I can see my own boots.'],
    dawn: {
      ask: ['Lovely, isn\'t it? You can see the whole bog. But it\'ll be dark again tonight, and the fog comes back with the dark, and one step off the road you\'re in it to your neck.', 'Posts, glass and oil, all the way down the street. That\'s all it would take. That, and ten thousand gold.'],
      after: ['They light them all at once, in broad daylight, just to see. It makes no difference whatever. Everybody claps.', 'Wait till tonight. First night in my life I\'ve looked forward to one.'],
    },
    thanks: 'Nobody\'s walked into the bog since your lamps went up. I nearly miss the shouting.',
    gift: ['sunseed', 4],
  },
  {
    asked: 'lr_kitchen_asked', flag: 'lr_kitchen', cost: 15000, by: 'lamplighter', who: 'Lamplighter', from: 'chapter5_done', town: 'Lanternrest',
    title: 'A long table in Lanternrest', what: 'feed everyone who comes to Lanternrest',
    ask: ['More people come in off the road every night, and not one of them has eaten. A lamp is a fine thing, but you can\'t put it in a bowl.', 'A kitchen in the square, a long table, and flour enough to see the night out. Fifteen thousand gold would do it.'],
    at: ['lanternrest', 14, 14], then: 'longTableSet',
    after: ['By the time the table is up there is a queue. Somebody has brought a fiddle. Somebody else is asking him to stop.', 'They want you at the head of it. No? Then take these. A farmer paid for her supper with them.'],
    dawn: {
      ask: ['They\'re all setting off for home today, and not one of them has eaten. A sunrise is a fine thing, but you can\'t put it in a bowl.', 'A kitchen in the square, and a long table, for whoever comes by from now on, night or day. Fifteen thousand gold would do it.'],
      after: ['By the time the table is up there is a queue. Nobody is in a hurry to go home after all. Somebody has brought a fiddle. Somebody else is asking him to stop.', 'They want you at the head of it. No? Then take these. A farmer paid for his breakfast with them.'],
    },
    thanks: 'Have you eaten? Sit anywhere. There\'s always a place at your table, and we do call it that.',
    gift: ['stoneseed', 4],
  },
  {
    asked: 'hw_spring_asked', flag: 'hw_spring', cost: 20000, by: 'hwHunter', who: 'Hunter', from: 'met_thane', town: 'Hearthwick',
    title: 'The warm spring', what: 'dig out Hearthwick\'s warm spring',
    ask: ['There\'s a warm spring under this square. My grandfather swam in it. Then the ground froze, and it went down too deep for shovels.', 'Proper diggers, proper pumps, twenty thousand gold. And nobody in Hearthwick would ever have cold feet again.'],
    at: ['hearthwick', 15, 13], then: 'springDug',
    after: ['Steam goes up over the roofs. Within the hour there are nine children in it, two dogs, and a man in a hat.', 'We found these in the mud at the bottom, still warm. The smith says they\'re seeds. You have them.'],
    dawn: {
      ask: ['There\'s a warm spring under this square. My grandfather swam in it. Then the ground froze, and it went down too deep for shovels. Well, the ground\'s gone soft this morning.', 'Now\'s the time, before the next winter sets it hard. Proper diggers, proper pumps, twenty thousand gold. And nobody in Hearthwick would ever have cold feet again.'],
      after: ['Steam goes up over the roofs, gold in the sun. Within the hour there are nine children in it, two dogs, and a man in a hat.', 'We found these in the mud at the bottom, still warm. The smith says they\'re seeds. You have them.'],
    },
    thanks: 'I had a swim before work. Like Grandfather. I\'d thank you properly, only I\'d start crying, and I\'m a hunter.',
    gift: ['emberseed', 4],
  },
  {
    asked: 'cu_garden_asked', flag: 'cu_garden', cost: 30000, by: 'cuBlower', who: 'Glassblower', from: 'reforged', town: 'Cullet',
    title: 'The glass garden', what: 'plant a glass garden in Cullet',
    ask: ['Page one of the notebook. A garden, right here in the square, all glass, lit from inside. My gran drew it. She never had the sand.', 'White sand from the mainland, and gold leaf, and a month of everybody\'s evenings. Thirty thousand gold. I know. I KNOW.'],
    at: ['cullet', 16, 12], then: 'glassGarden',
    after: ['The last lamp is lit inside the last flower, and the whole square holds its breath.', 'She\'d have cried. I\'m crying. Here, the first one out of the kiln. It cracked, and it\'s the best thing I\'ve ever made.'],
    thanks: 'I sit in the garden most evenings, with Gran\'s notebook. I\'m on page two now. Don\'t worry. Page two is a teapot.',
    gift: ['glassheart', 1],
  },
];

export const projectOpen = (st: GameState, p: Project) => hasFlag(st, p.from) && !hasFlag(st, p.flag);

/** Their lines as the sky stands. */
const told = (c: Ctx, p: Project) => (hasFlag(c.st, 'long_night_over') && p.dawn) || p;

async function offer(c: Ctx, p: Project) {
  if (hasFlag(c.st, p.flag)) return c.say(p.thanks, p.who);
  if (!projectOpen(c.st, p)) return;
  if (!hasFlag(c.st, p.asked)) {
    setFlag(c.st, p.asked);
    for (const t of told(c, p).ask) await c.say(t, p.who);
  }
  if (c.st.gold < p.cost) {
    await c.say(`${p.cost} gold, whenever you can spare it. No hurry.`, p.who);
    return;
  }
  if (!(await c.ask(`Pay ${p.cost} gold to ${p.what}?`, p.who))) return;
  c.st.gold -= p.cost;
  setFlag(c.st, p.flag);
  c.sfx('chest');
  await c.fadeOut(700);
  // back into the town as it is now
  await c.warp(...p.at, 'up', p.then);
}

const finished = (p: Project): Script => async (c) => {
  c.sfx('holy');
  const { after } = told(c, p);
  await c.say(after[0], '');
  await c.say(after[1], p.who);
  const [item, n] = p.gift;
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? `${n} x ` : ''}${ITEMS[item].name}!`);
};

/** The scene that ends each one. */
export const PROJECT_SCENES: Record<string, Script> = Object.fromEntries([
  ...PROJECTS.map((p) => [p.then, finished(p)] as const),
  // and whoever it brought there
  ...VISITORS.map((v) => [`built:${v.id}`, (c: Ctx) => c.say(hasFlag(c.st, 'long_night_over') ? v.dawn : v.night, v.name)] as const),
]);

/** Whoever asks for a project does so after their own lines. */
export function withProjects(scripts: Record<string, Script>): Record<string, Script> {
  const out = { ...scripts };
  for (const p of PROJECTS) {
    const own = scripts[p.by];
    out[p.by] = async (c) => {
      await own(c);
      await offer(c, p);
    };
  }
  return out;
}
