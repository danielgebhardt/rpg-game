/**
 * Story and dialogue. Each script is an async function given a context with the things a
 * scene can do: talk, ask, give items, start battles, open shops, set story flags.
 */
import { CLASSES } from '../data/classes';
import { ITEMS } from '../data/items';
import type { Dir } from '../data/maps';
import { addItem, hasFlag, healAll, newHero, setFlag, type GameState } from './state';

export interface Ctx {
  st: GameState;
  say(text: string, who?: string): Promise<void>;
  ask(text: string, who?: string): Promise<boolean>;
  choose(options: string[], title?: string): Promise<number>;
  shop(id: string, who: string): Promise<void>;
  inn(price: number, who: string): Promise<void>;
  battle(troop: string, opts?: { music?: string; noRun?: boolean }): Promise<'win' | 'lose' | 'escape'>;
  refresh(): void;
  fadeOut(ms?: number): Promise<void>;
  fadeIn(ms?: number): Promise<void>;
  wait(ms: number): Promise<void>;
  music(name: string | null): void;
  sfx(name: string): void;
  toast(s: string): void;
  warp(map: string, x: number, y: number, dir?: Dir): Promise<void>;
  /** turn the speaking NPC (or the player) */
  face(id: 'player' | string, dir: Dir): void;
  /** walk an NPC by steps, e.g. ['left','left'] */
  walk(id: string, steps: Dir[]): Promise<void>;
  shake(): void;
  flash(color?: number): void;
  ending(): Promise<void>;
}

const has = (c: Ctx, f: string) => hasFlag(c.st, f);
const flag = (c: Ctx, f: string) => setFlag(c.st, f);

async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

async function join(c: Ctx, id: string, level: number) {
  if (c.st.party.some((h) => h.id === id)) return;
  c.st.party.push(newHero(id, level));
  c.sfx('levelup');
  await c.say(`${CLASSES[id].hero} the ${CLASSES[id].className} joined the party!`);
  c.refresh();
}

export const SCRIPTS: Record<string, (c: Ctx) => Promise<void>> = {
  // ------------------------------------------------------------ opening
  async intro(c) {
    c.music(null);
    await c.wait(400);
    await c.say('...Kael. Kael! Wake up!', 'Mother');
    c.music('town');
    await c.say('You slept through the whole thing? The sky split open last night, bright as noon, then went dark again.', 'Mother');
    await c.say('Elder Maren sent word at dawn. She wants to see you, right away. Her house is the one with the blue roof.', 'Mother');
    await c.say('And take something to eat. I have a feeling you won\'t be home for supper.', 'Mother');
  },

  async mom(c) {
    if (!has(c, 'met_elder')) {
      await c.say('Go on, the Elder is waiting! Blue roof, across the square.', 'Mother');
      return;
    }
    await c.say('You look worn out. Sit down a moment, I\'ll put the kettle on.', 'Mother');
    await c.fadeOut(400);
    healAll(c.st);
    c.sfx('inn');
    await c.wait(900);
    await c.fadeIn(400);
    await c.say('There. Now go, and come home in one piece. All of you.', 'Mother');
  },

  async elderIntro(c) {
    flag(c, 'met_elder');
    c.face('player', 'up');
    await c.say('Kael. Good, you came quickly. Come closer.', 'Elder Maren');
    await c.say('Last night the Dawnshard broke. The crystal that has kept the Long Night out of Aldmere for three hundred years.', 'Elder Maren');
    await c.say('I watched it from the hill. It burst into pieces and they fell across the land like shooting stars.', 'Elder Maren');
    await c.say('Already the nights are colder. The beasts in the fields are bolder. And something is stirring in the east, at Duskhold.', 'Elder Maren');
    await c.say('One fragment fell into Mosslight Cave, north of the village. I need someone to bring it back.', 'Elder Maren');
    await c.say('Ha! Someone. She means you. She\'s been staring at the door since sunrise waiting for you to show up.', 'Lyra');
    await c.say('Lyra, my apprentice, will go with you. Her fire spells are... enthusiastic. But she is the best I have.', 'Elder Maren');
    await c.say('Try to keep up, swordboy.', 'Lyra');
    await join(c, 'lyra', 1);
    await give(c, 'herb', 3);
    await c.say('Follow the road north from the village to the cave. Rest at the inn, and buy what you need at the market.', 'Elder Maren');
    await c.say('Talk to anyone in town if you are unsure. Tap the button in the corner to open your menu, and save often.', 'Elder Maren');
    c.refresh();
  },

  async elder(c) {
    if (!has(c, 'met_elder')) return SCRIPTS.elderIntro(c);
    if (!has(c, 'beat_mossback')) {
      await c.say('Mosslight Cave is north, along the road. Be careful in the dark down there.', 'Elder Maren');
      return;
    }
    if (!has(c, 'pass_open')) {
      flag(c, 'pass_open');
      await c.say('The Ember Shard... you found it! Feel how warm it is.', 'Elder Maren');
      await c.say('When you lifted it, the whole valley shook. A scout says the rockslide blocking the eastern pass has tumbled away.', 'Elder Maren');
      await c.say('The next fragment fell near Port Wyn, beyond the pass. The harbour folk will know more.', 'Elder Maren');
      await c.say('This is only the beginning, both of you. I am proud of you.', 'Elder Maren');
      await c.say('The road east is open now. That is as far as this chapter goes for now. More of the story is on the way!', '');
      return;
    }
    await c.say('Port Wyn lies east, through the pass. May the dawn light your way.', 'Elder Maren');
  },

  // ------------------------------------------------------------ Brindle people
  async guard(c) {
    if (!has(c, 'met_elder')) {
      await c.say('Morning, Kael. The Elder asked for you. You\'d better see her before you go wandering off.', 'Guard');
      return;
    }
    if (!has(c, 'beat_mossback')) {
      await c.say('Slimes and goblins on the road since the sky lit up. Stick to the path if you\'re hurt, the beasts like the tall grass.', 'Guard');
      return;
    }
    await c.say('They\'re saying you two cleared out Mosslight Cave! Brindle\'s finest.', 'Guard');
  },
  async smith(c) {
    await c.say('Blades, staves and good leather. Take a look.', 'Smith Garrick');
    await c.shop('brindleSmith', 'Smith Garrick');
  },
  async grocer(c) {
    await c.say('Welcome! Herbs and remedies, everything a traveller needs.', 'Grocer');
    await c.shop('brindleItems', 'Grocer');
  },
  async inn(c) {
    await c.inn(10, 'Innkeeper');
  },
  async traveler(c) {
    if (!has(c, 'pass_open')) await c.say('I came from Port Wyn, but a rockslide closed the pass behind me. Looks like I\'m staying a while.', 'Sailor');
    else await c.say('The pass is open? Then I\'m off home to Port Wyn. Maybe I\'ll see you there!', 'Sailor');
  },
  async farmer(c) {
    if (!has(c, 'beat_mossback')) await c.say('My hens won\'t lay since that light in the sky. Strange times.', 'Farmer');
    else await c.say('Hens are laying again! Must be that shard of yours.', 'Farmer');
  },
  async weaver(c) {
    await c.say('Little tip: Lyra\'s fire works wonders on slimes and mushrooms. Rockcrabs, though, just shrug it off.', 'Weaver');
  },
  async pip(c) {
    await c.say('I saw a falling star land right by the cave! Are you gonna go get it? Can I come? ...Aww.', 'Pip');
  },
  async tam(c) {
    await c.say('There\'s a chest hidden by the pond, behind the reeds. Don\'t tell my sister I told you.', 'Tam');
  },
  async nan(c) {
    await c.say('When I was a girl, my grandmother told me about the Long Night. Cold that never ended. Let\'s not go back to that, dear.', 'Old Nan');
  },
  async gardener(c) {
    await c.say('These flowers only bloom in the dawn light. I hope they keep blooming.', 'Gardener');
  },

  // ------------------------------------------------------------ Mosslight Cave
  async mossback(c) {
    if (has(c, 'beat_mossback')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('*GRRROOOAAK*', 'Old Mossback');
    await c.say('That toad is the size of a cottage! And it\'s sitting right on top of the shard.', 'Lyra');
    await c.say('Then we move it. Ready?', 'Kael');
    const r = await c.battle('boss_mossback', { music: 'boss' });
    if (r === 'win') {
      flag(c, 'beat_mossback');
      c.refresh();
      await c.say('It\'s... asleep? No, it\'s just very, very full of fire. Let\'s grab the shard before it wakes up.', 'Lyra');
    }
  },
  async crystal1(c) {
    if (!has(c, 'beat_mossback')) {
      await c.say('A glowing fragment rests on a stone. Something huge is sitting in the way.');
      return;
    }
    if (has(c, 'shard1')) {
      await c.say('The stone where the Ember Shard rested is cool and empty now.');
      return;
    }
    flag(c, 'shard1');
    c.flash(0xffd080);
    await give(c, 'shard1');
    await c.say('It\'s warm, like holding a little sun. We should take it back to the Elder.', 'Lyra');
  },
};
