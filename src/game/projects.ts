/**
 * What the party's gold can build in chapters 4 to 7, one thing a chapter: each changes its town for good and gives something
 * back (Candlemere's own three are in scripts8.ts, `RESTORE`; Brindle's in scripts10.ts). Someone who already lives there asks,
 * after whatever else they have to say (`withProjects`), and the town is drawn as it stands by its map's `gates`.
 */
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
  gift: [string, number];
}

export const PROJECTS: Project[] = [
  {
    asked: 'gf_lamps_asked', flag: 'gf_lamps', cost: 10000, by: 'peatcutter', who: 'Peat-cutter Wil', from: 'met_reeve', town: 'Greyfen',
    title: 'Lamps for Greyfen', what: 'put lamps along Greyfen\'s road',
    ask: ['Folk walk off the road here in the fog, you know. One step and you\'re in the bog to your neck.', 'Posts, glass and oil, all the way down the street. That\'s all it would take. That, and ten thousand gold.'],
    at: ['greyfen', 12, 13], then: 'fenLampsLit',
    after: ['One after another the lamps catch, all the way down to the gate. The fog turns gold.', 'Well, look at that. I can see my own boots.'],
    gift: ['sunseed', 4],
  },
  {
    asked: 'lr_kitchen_asked', flag: 'lr_kitchen', cost: 15000, by: 'lamplighter', who: 'Lamplighter', from: 'chapter5_done', town: 'Lanternrest',
    title: 'A long table in Lanternrest', what: 'feed everyone who comes to Lanternrest',
    ask: ['More people come in off the road every night, and not one of them has eaten. A lamp is a fine thing, but you can\'t put it in a bowl.', 'A kitchen in the square, a long table, and flour enough to see the night out. Fifteen thousand gold would do it.'],
    at: ['lanternrest', 14, 14], then: 'longTableSet',
    after: ['By the time the table is up there is a queue. Somebody has brought a fiddle. Somebody else is asking him to stop.', 'They want you at the head of it. No? Then take these. A farmer paid for her supper with them.'],
    gift: ['stoneseed', 4],
  },
  {
    asked: 'hw_spring_asked', flag: 'hw_spring', cost: 20000, by: 'hwHunter', who: 'Hunter', from: 'met_thane', town: 'Hearthwick',
    title: 'The warm spring', what: 'dig out Hearthwick\'s warm spring',
    ask: ['There\'s a warm spring under this square. My grandfather swam in it. Then the ground froze, and it went down too deep for shovels.', 'Proper diggers, proper pumps, twenty thousand gold. And nobody in Hearthwick would ever have cold feet again.'],
    at: ['hearthwick', 15, 13], then: 'springDug',
    after: ['Steam goes up over the roofs. Within the hour there are nine children in it, two dogs, and a man in a hat.', 'We found these in the mud at the bottom, still warm. The smith says they\'re seeds. You have them.'],
    gift: ['emberseed', 4],
  },
  {
    asked: 'cu_garden_asked', flag: 'cu_garden', cost: 30000, by: 'cuBlower', who: 'Glassblower', from: 'reforged', town: 'Cullet',
    title: 'The glass garden', what: 'plant a glass garden in Cullet',
    ask: ['Page one of the notebook. A garden, right here in the square, all glass, lit from inside. My gran drew it. She never had the sand.', 'White sand from the mainland, and gold leaf, and a month of everybody\'s evenings. Thirty thousand gold. I know. I KNOW.'],
    at: ['cullet', 16, 12], then: 'glassGarden',
    after: ['The last lamp is lit inside the last flower, and the whole square holds its breath.', 'She\'d have cried. I\'m crying. Here, the first one out of the kiln. It cracked, and it\'s the best thing I\'ve ever made.'],
    gift: ['glassheart', 1],
  },
];

export const projectOpen = (st: GameState, p: Project) => hasFlag(st, p.from) && !hasFlag(st, p.flag);

async function offer(c: Ctx, p: Project) {
  if (!projectOpen(c.st, p)) return;
  if (!hasFlag(c.st, p.asked)) {
    setFlag(c.st, p.asked);
    for (const t of p.ask) await c.say(t, p.who);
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
  await c.say(p.after[0], '');
  await c.say(p.after[1], p.who);
  const [item, n] = p.gift;
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? `${n} x ` : ''}${ITEMS[item].name}!`);
};

/** The scene that ends each one. */
export const PROJECT_SCENES: Record<string, Script> = Object.fromEntries(PROJECTS.map((p) => [p.then, finished(p)]));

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
