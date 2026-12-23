/**
 * Chapter 8: The Keeper's Truth. Open in play.
 *
 * Once chapter 7 is done, Ansa asks whether the party is ready to leave the Kiln Isle (`ch8Ready` > `ch8Begin`). Sable comes to the party under a truce and sends them
 * to Vesperholt, the manor where Morvane was born. `ch8Begin` moves the party itself, so it does not matter
 * where chapter 7 ends.
 *
 * Flags, in story order: ch8_start > vale_seen > candle_met > met_ansel (ironkey) > manor_open > grounds_seen >
 * garden_a, garden_b > hall_seen > beat_wray > beat_duet > upper_seen > candle_sun, candle_moon, candle_bell,
 * candle_rose (in that order) > nursery_open > lyra_truth > beat_codex > read_journal > clock_set (plotkey) >
 * plot_open > aldric_grave > sanct_a, sanct_b, sanct_c > beat_shadow > chapter8_done.
 * Optional: glass_quest (glasskey) > glass_open > beat_briarheart > rose_found > glass_reward (Hesper);
 * keepers_quest > keepers_open > keepers_a > beat_firstkeeper > firstbell_found (Ansel);
 * cat_quest > cat_found > cat_reward (the cook); the village restoration, paid in gold to Mason Orla:
 * mason_quest > cm_lamps > cm_forge > cm_bell (`RESTORE`); three Candlemere bounties.
 */
import { BOUNTIES, bountyStatus } from '../data/bounties';
import { ITEMS } from '../data/items';
import { VALE_START } from '../data/maps8';
import { LASTLIGHT_AT } from '../data/maps9';
import { addItem, hasFlag, healAll, setFlag, type GameState } from './state';
import { chapterDone } from './chapterend';
import { SCRIPTS } from './scriptbook';
import type { Ctx } from './scripts';
import { SHIP_HOME, bountyBoard } from './scripts3';

const has = (c: Ctx, f: string) => hasFlag(c.st, f);
const flag = (c: Ctx, f: string) => setFlag(c.st, f);

/** False closes the chapter in play; the flag `ch8_open` then opens it for tests. */
export const CH8_OPEN: boolean = true;
export const ch8Open = (st: GameState) => CH8_OPEN || hasFlag(st, 'ch8_open');

/** The Long Night still holds: story fights open deep in the Dusk. */
const DUSK = -60;

async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

const take = (c: Ctx, item: string) => {
  if ((c.st.inv[item] ?? 0) > 0) addItem(c.st, item, -1);
};

/** What the party's gold can bring back in Candlemere, in order. Each stage changes the village and gives something back. */
export const RESTORE = [
  { flag: 'cm_lamps', cost: 15000, name: 'the street lamps' },
  { flag: 'cm_forge', cost: 35000, name: 'the forge' },
  { flag: 'cm_bell', cost: 50000, name: 'the village bell' },
] as const;

/** A boss standing in the way: talk, fight, and what is left behind. Returns true on a win. */
async function boss(c: Ctx, troop: string, f: string, opts: { noRun?: boolean } = {}) {
  const r = await c.battle(troop, { music: 'boss', tide: DUSK, ...opts });
  if (r !== 'win') return false;
  flag(c, f);
  c.refresh();
  return true;
}

async function hunt(c: Ctx, id: string, growl: string) {
  const b = BOUNTIES.find((x) => x.id === id)!;
  if (bountyStatus(c.st, id) !== 'hunting') return;
  c.shake();
  await c.say(growl, b.name);
  if (!(await boss(c, b.troop, `bounty_slain:${id}`))) return;
  await c.say(`${b.name} is beaten! Report back to the board in Candlemere to claim the reward.`, '');
}

async function lever(c: Ctx, f: string, what: string) {
  if (has(c, f)) {
    await c.say('The lever is down. It won\'t move back.', '');
    return;
  }
  flag(c, f);
  c.shake();
  c.sfx('door');
  c.refresh();
  await c.say(`The lever groans down. Somewhere nearby, ${what}.`, '');
}

/** Turn a key in a gate that opens for good. */
async function unlock(c: Ctx, f: string, key: string, shut: string, open: string) {
  if (has(c, f)) return;
  if ((c.st.inv[key] ?? 0) <= 0) {
    await c.say(shut, '');
    return;
  }
  flag(c, f);
  c.shake();
  c.sfx('door');
  c.refresh();
  await c.say(open, '');
}

/** The nursery rhyme gives the order: sun, moon, bell, rose. */
const CANDLES = ['candle_sun', 'candle_moon', 'candle_bell', 'candle_rose'];

/** Light one of the corridor's candles; out of turn, they all go out. `x` is where the party stands. */
async function light(c: Ctx, which: string, painting: string, x: number) {
  if (has(c, which)) {
    await c.say(`The candle under the painting of ${painting} burns with a steady flame.`, '');
    return;
  }
  if (!(await c.ask(`An unlit candle, under a little painting of ${painting}. Light it?`))) return;
  const next = CANDLES.findIndex((f) => !has(c, f));
  c.sfx('fire');
  if (CANDLES[next] !== which) {
    const some = next > 0;
    c.st.flags = c.st.flags.filter((f) => !CANDLES.includes(f));
    await c.say(some ? 'The flame catches, shivers, and dies. One by one, all the other candles go out too.' : 'The flame catches, shivers, and dies. This isn\'t the first one.', '');
    // the corridor is drawn afresh with its candles dark
    if (some) await c.warp('manor_upper', x, 4, 'up');
    return;
  }
  flag(c, which);
  if (next < CANDLES.length - 1) {
    await c.say('The flame catches and stands up straight. Somewhere a child laughs, very softly.', '');
    return;
  }
  flag(c, 'nursery_open');
  c.shake();
  c.sfx('door');
  c.refresh();
  await c.say('All four candles burn. In the middle of the corridor, the bars across the nursery door slide away.', '');
}

/** Where the black coach goes (it offers every stop but the one it stands at). */
const STOPS: { name: string; map: string; x: number; y: number; dir: 'up' | 'down' | 'left' | 'right'; if?: string; from?: string }[] = [
  { name: 'Greyfen', map: 'greyfen', x: 12, y: 15, dir: 'up' },
  { name: 'Lanternrest', map: 'lanternrest', x: 13, y: 9, dir: 'down' },
  { name: 'Lastlight, below Duskhold', ...LASTLIGHT_AT, if: 'chapter8_done' },
  { name: 'The Vesper Vale', ...VALE_START, from: 'lastlight' },
];

/** The coach leaves the party inland, so the ship is brought home: it can never be stranded where chapter 7 left it. */
function shipHome(st: GameState) {
  st.sailing = false;
  if (st.ship) st.ship = { ...SHIP_HOME };
}

/** The First Keeper: Ansel asks and pays, at home in Candlemere or in the camp at Lastlight. True if he had something to say about it. */
export async function keeperBusiness(c: Ctx): Promise<boolean> {
  if (has(c, 'beat_firstkeeper') && !has(c, 'keepers_done')) {
    flag(c, 'keepers_done');
    await c.say('You heard it ring? The First Bell? Then the old man is satisfied, and so am I. Thank you. Please, take what I put by for the next Keeper. I think that\'s you.', 'Steward Ansel');
    await give(c, 'elixir', 3);
    return true;
  }
  if (has(c, 'read_journal') && !has(c, 'keepers_quest')) {
    flag(c, 'keepers_quest');
    await c.say('"Only a waking thing can die." He wrote that? Then he was never a traitor. Only wrong. I don\'t know if that is better.', 'Steward Ansel');
    await c.say('There is one who would know. The first Keeper of all lies under the vale, at the Keepers\' Rest, south of the road. They say he tests anyone who means to finish what he only locked up.', 'Steward Ansel');
    await c.say('He is not gentle. But if you can break his bell, you can break anything. Say this at the grille: "I keep, that others may sleep."', 'Steward Ansel');
    return true;
  }
  return false;
}

export const CH8: Record<string, (c: Ctx) => Promise<void>> = {
  // ------------------------------------------------------------ the truce (called by chapter 7's ending)
  /** Ansa, once the shards are raised: the party leaves the island only when the player says so. */
  async ch8Ready(c) {
    if (has(c, 'ch8_start') || !ch8Open(c.st)) return;
    if (!(await c.ask('Something is coming for you. I can hear it in the glass. Have you done all you came to the island for? Are you ready to leave?', 'Ansa'))) return;
    await CH8.ch8Begin(c);
  },
  async ch8Begin(c) {
    if (has(c, 'ch8_start') || !ch8Open(c.st)) return;
    flag(c, 'ch8_start');
    c.music(null);
    c.shake();
    await c.say('The air folds like a page. Sable steps out of it. Her sword stays in its sheath.', '');
    await c.say('Put it away, swordboy. If I had come to fight, I would have started.', 'Sable');
    await c.say('Then why are you here?', 'Kael');
    await c.say('Because for eleven years I have taken orders from Lord Morvane. And lately I do not think he is the one giving them.', 'Sable');
    await c.say('He talks in his sleep. He answers. Last night I stood outside his door and heard two voices, and only one of them was his.', 'Sable');
    await c.say('What do you want from us?', 'Lyra');
    await c.say('He was born in a house called Vesperholt. He sealed it fifteen years ago, and he will not say why. I took this from his ring while he was arguing with nobody.', 'Sable');
    await give(c, 'ironkey');
    await c.say('Go and look. Then tell me whether I have been following a man or a mouth.', 'Sable');
    await c.say('And if it\'s a trap?', 'Vex');
    await c.say('Then it is a very old one, and I would like to know who set it. My coach is on the mainland. The driver doesn\'t ask questions. It is his best quality.', 'Sable');
    healAll(c.st);
    shipHome(c.st);
    await c.fadeOut(500);
    await c.say('The black coach rides for a night and a day. Your ship is brought home to the beach below Port Wyn.', '');
    await c.warp(VALE_START.map, VALE_START.x, VALE_START.y, VALE_START.dir, 'valeEnter');
  },

  // ------------------------------------------------------------ the coach
  async valeCoach(c) {
    await c.say('Horses are rested. Horses are always rested. Where to?', 'Coachman');
    const here = c.st.map;
    const stops = STOPS.filter((s) => (!s.if || has(c, s.if)) && (!s.from || s.from === here) && !(here === LASTLIGHT_AT.map && s.map === here));
    const pick = await c.choose([...stops.map((s) => s.name), 'Stay here'], 'Black coach');
    const to = stops[pick];
    if (!to) return;
    shipHome(c.st);
    await c.warp(to.map, to.x, to.y, to.dir);
  },
  async coachReturn(c) {
    if (await c.ask('Lady Sable\'s orders: you ride free. Back to the Vesper Vale?', 'Coachman')) await c.warp(VALE_START.map, VALE_START.x, VALE_START.y, VALE_START.dir);
  },

  // ------------------------------------------------------------ the Vesper Vale
  async valeEnter(c) {
    if (has(c, 'vale_seen')) return;
    flag(c, 'vale_seen');
    await c.say('Gold trees, gold grass, and not a breath of wind. It looks as if autumn came here fifteen years ago and was told to wait.', '');
    await c.say('It\'s beautiful. I hate it.', 'Vex');
    await c.say('The road goes on east, there are lights that way. That big gate to the north must be the house.', 'Kael');
    await c.say('...I know that smell. Wax and roses. Why do I know that smell?', 'Lyra');
  },
  async valeSign(c) {
    await c.say('EAST: Candlemere. NORTH: Vesperholt. Somebody has scratched a word under the second one. DON\'T.', '');
  },
  async manorGate(c) {
    if (has(c, 'manor_open')) return;
    if (!has(c, 'met_ansel')) {
      await c.say('A tall iron gate with a candle worked into the bars. The key fits, but it won\'t turn. There\'s a trick to it.', '');
      await c.say('Somebody in the village must know this gate.', 'Tobin');
      return;
    }
    await unlock(c, 'manor_open', 'ironkey', 'The gate is locked.', 'Lift, then turn. The Vesper Key grinds round, and the gate swings open on a garden nobody has cut in fifteen years.');
  },
  async keepersGate(c) {
    if (has(c, 'keepers_open')) return;
    if (!has(c, 'keepers_quest')) {
      await c.say('A bronze grille across a stair in the hill. Bells are carved all round it. It has no keyhole.', '');
      return;
    }
    flag(c, 'keepers_open');
    c.sfx('door');
    c.shake();
    c.refresh();
    await c.say('Kael says the words Ansel taught him: "I keep, that others may sleep." Deep in the hill a bell answers, and the grille slides open.', '');
  },
  async huntCrow(c) {
    await hunt(c, 'gallowscrow', 'KRAAA. The rope round its neck swings as it opens its wings, and the wings go on opening.');
  },
  async huntMoth(c) {
    await hunt(c, 'lanternthief', 'The field lights up. Two stolen lanterns swing from the legs of something huge and soft.');
  },

  // ------------------------------------------------------------ Candlemere
  async candleArrive(c) {
    flag(c, 'candle_met');
    await c.say('Candlemere. Every window has a candle in it, and not one of them is lit.', '');
    await c.say('Who goes there? ...That key. Where did you get that key?', 'Watchman');
    await c.say('We\'re going to the manor.', 'Kael');
    await c.say('Nobody goes to the manor. See Master Ansel before you try, in the big house. He was steward up there. He\'s the last one who came out.', 'Watchman');
  },
  async cmGuard(c) {
    await c.say(has(c, 'chapter8_done') ? 'The candles in the windows? We lit them. First time since I was a boy.' : 'Things walk in the fields now. Straw things. Fire sees them off.', 'Watchman');
  },
  async cmFarmer(c) {
    await c.say('My scarecrow got down off its pole and walked off with my hat. I liked that hat.', 'Farmer');
  },
  async cmGirl(c) {
    await c.say('"Sun goes down and moon comes up, bell for bed and rose in cup!" It\'s from the big house. Old Hesper sings it when she thinks nobody\'s about.', 'Candlemere Girl');
  },
  async cmWidow(c) {
    await c.say('He was a good boy, young Lord Morvane. Carried my shopping. You\'ll think I\'m a silly old woman, but he was.', 'Old Widow');
  },
  async cmPedlar(c) {
    await c.say('All the clocks up at the manor stopped at the same minute, they say. Bad for the clock trade, that.', 'Pedlar');
  },
  async mason(c) {
    const say = (t: string) => c.say(t, 'Mason Orla');
    if (!has(c, 'met_ansel')) {
      await say('I build things. Used to. Nobody\'s asked for anything new since the house went dark. See Ansel first, he\'ll want a word with you.');
      return;
    }
    if (!has(c, 'mason_quest')) {
      flag(c, 'mason_quest');
      await say('Look at it. Lamps out, forge cold, and a bell frame with no bell in it. This was the prettiest village in Aldmere.');
      await say('I\'ve hands and stone. What I haven\'t got is money. If you ever find yourselves with more gold than sense, I could make this place live again.');
      await c.say('We do have rather a lot of gold.', 'Tobin');
      await c.say('We were going to do something sensible with it.', 'Vex');
      await c.say('Were we?', 'Lyra');
    }
    const next = RESTORE.find((r) => !has(c, r.flag));
    if (!next) {
      await say('Lamps, forge, bell. I walk round it of an evening, just to look. You did that.');
      return;
    }
    const line = { cm_lamps: 'First, the street lamps. Glass, oil, new posts.', cm_forge: 'Next, Penrose\'s forge. Give him heat and he\'ll make you armour he has only ever drawn.', cm_bell: 'Last, the bell. It has to be cast in one pour, and it has to be heard all the way up at the house.' }[next.flag];
    await say(`${line} ${next.cost} gold.`);
    if (c.st.gold < next.cost) {
      await say('It\'ll keep. It has kept fifteen years.');
      return;
    }
    if (!(await c.ask(`Pay ${next.cost} gold to restore ${next.name}?`, 'Mason Orla'))) return;
    c.st.gold -= next.cost;
    flag(c, next.flag);
    c.sfx('chest');
    await say('Right. Sleeves up, everyone!');
    await c.fadeOut(700);
    // back into the village as it is now, lamps and all
    await c.warp('candlemere', 17, 7, 'up', 'masonDone');
  },
  async masonDone(c) {
    const say = (t: string) => c.say(t, 'Mason Orla');
    if (has(c, 'cm_bell')) {
      c.sfx('holy');
      await c.say('The new bell swings. It is a big, plain, friendly sound, and it goes out over the fields and up the hill to the dark house.', '');
      await c.say('Nobody in Candlemere says anything. Then somebody starts to clap.', '');
      await say('I cast a little one from what was left in the ladle. It\'s yours.');
      await give(c, 'candlemerechime');
    } else if (has(c, 'cm_forge')) {
      await c.say('Smoke goes up from the armoury chimney, and a hammer starts to ring.', '');
      await say('Hear that? Go and see Penrose. He has started on his drawings, and he is grinning. It\'s unsettling.');
    } else {
      await c.say('All along the road the lamps come on, one after another. Doors open. People stand on their steps and look.', '');
      await c.say('It looks like a place where people live.', 'Lyra');
      await say('The inn won\'t take your money any more, and Moll sent these over. Said it was that or cry in the shop.');
      await give(c, 'elixir', 2);
    }
  },
  async villageBell(c) {
    if (has(c, 'cm_bell')) {
      c.sfx('holy');
      await c.say('You give the rope a pull. Candlemere\'s bell rings out over the vale.', '');
    } else await c.say('A bell frame, with a frayed rope and no bell.', '');
  },
  async candleInn(c) {
    if (!has(c, 'cm_lamps')) return c.inn(80, 'Innkeeper');
    if (!(await c.ask('Your money\'s no good here. Not after those lamps. Will you stay the night?', 'Innkeeper'))) return;
    await c.fadeOut(500);
    c.sfx('inn');
    await c.wait(1200);
    healAll(c.st);
    await c.fadeIn(500);
    await c.say('Good morning! Look at that, somebody\'s left a lamp on for you.', 'Innkeeper');
  },
  async candleGrocer(c) {
    await c.say('Candles, twine, and things for when candles and twine won\'t do.', 'Chandler Moll');
    await c.shop('candleItems', 'Chandler Moll');
  },
  async candleSmith(c) {
    if (has(c, 'cm_forge')) {
      await c.say('Fifteen years I\'ve been drawing these. Now I\'ve a fire to make them in. They aren\'t cheap. They\'re the best I\'ll ever do.', 'Smith Penrose');
      await c.shop('candleForge', 'Smith Penrose');
      return;
    }
    await c.say('This was the manor\'s armoury. His lordship never sent for any of it. It\'s good steel, and it\'s sick of waiting.', 'Smith Penrose');
    await c.shop('candleSmith', 'Smith Penrose');
  },
  async candleBoard(c) {
    await bountyBoard(c, 'candlemere');
  },
  async cmCook(c) {
    if (has(c, 'cat_reward')) {
      await c.say('She\'s asleep in the flour. I haven\'t the heart to move her.', 'Cook');
      return;
    }
    if (has(c, 'cat_found')) {
      flag(c, 'cat_reward');
      await c.say('Duchess! Oh, you wicked thing, you\'re all over dust! She came down the road by herself, bold as anything, not an hour ago.', 'Cook');
      await c.say('You take her bell. She never would wear it. Said it spoiled the hunting.', 'Cook');
      await give(c, 'duchessbell');
      return;
    }
    if (!has(c, 'cat_quest')) {
      flag(c, 'cat_quest');
      await c.say('If you\'re going up to that house, will you look for my cat? White, one grey patch, thinks she\'s nobility. Duchess.', 'Cook');
      await c.say('She used to sleep on a bed upstairs, near the nursery. I left the door open for her the day we all ran. I think about that door.', 'Cook');
      await c.say('...Fifteen years is a long time, for a cat.', 'Tobin');
      await c.say('It isn\'t any time at all, up there. You\'ll see.', 'Cook');
      return;
    }
    await c.say('White, with a grey patch. Upstairs, near the nursery. She likes to be asked nicely.', 'Cook');
  },
  async duchessCat(c) {
    if (has(c, 'cat_found')) return;
    if (!has(c, 'cat_quest')) {
      await c.say('A white cat sits by the bed, washing. It looks at you as if you were late with dinner.', '');
      return;
    }
    flag(c, 'cat_found');
    c.refresh();
    await c.say('Duchess? Your ladyship? There\'s a cook in the village who misses you very much.', 'Tobin');
    await c.say('The cat considers this. Then she gets up, stretches, and walks off down the corridor and out of the house as if she had been going anyway.', '');
  },
  async ansel(c) {
    if (!has(c, 'met_ansel')) {
      flag(c, 'met_ansel');
      await c.say('That key has a candle on the bow. I polished it every Sunday for thirty years. Sit down, please. I should like to sit down.', 'Steward Ansel');
      await c.say('We need to know what happened in that house.', 'Kael');
      await c.say('So do I. I was sent out with the others, one night fifteen years ago. His lordship stood at the door and counted us past him. He was weeping. Then he locked it.', 'Steward Ansel');
      await c.say('He was the Keeper of Duskhold. The kindest master I ever served. And that last year he had begun to stop in the middle of a sentence, and listen.', 'Steward Ansel');
      await c.say('Listen to what?', 'Lyra');
      await c.say('I never heard it. But you, miss... forgive me. For a moment, by the fire, I thought I knew your face.', 'Steward Ansel');
      await c.say('The gate sticks. Lift, then turn. In the garden, two winches work the inner gates. And in the house, mind Madam Wray. She never left. I don\'t believe she noticed she had died.', 'Steward Ansel');
      return;
    }
    if (await keeperBusiness(c)) return;
    // after the camp at Lastlight is gone he is back here, and the well still wants an answer
    if (has(c, 'ch10_start') && !has(c, 'well_done')) return SCRIPTS.llAnsel(c);
    if (has(c, 'chapter8_done')) await c.say('He asked you to finish it? In his own voice? ...Then he is still in there. Please hurry.', 'Steward Ansel');
    else if (has(c, 'read_journal')) await c.say('The Keepers\' Rest is south of the road, under the hill. Go strong, or not at all.', 'Steward Ansel');
    else await c.say('Lift, then turn. Two winches in the garden. And do wipe your feet, she notices.', 'Steward Ansel');
  },
  async hesper(c) {
    if (has(c, 'glass_reward')) {
      await c.say('It\'s in water, by the bed. It opened this morning. You have her way of standing, you know. The one who loved you first.', 'Nurse Hesper');
      return;
    }
    if (has(c, 'rose_found')) {
      flag(c, 'glass_reward');
      take(c, 'whiterose');
      await c.say('Oh. Oh, look at it. She grew these for the nursery window.', 'Nurse Hesper');
      await c.say('I was nurse there for nine days. Nine days, and then she put the little one in a basket and told me to forget I ever saw her. I never forgot. I never told, either.', 'Nurse Hesper');
      await c.say('This was her ladyship\'s ring. It ought to go to family.', 'Nurse Hesper');
      await give(c, 'eliannering');
      if (has(c, 'lyra_truth')) await c.say('...Thank you. I\'d like to have known her longer than nine days, too.', 'Lyra');
      else await c.say('Why are you looking at me?', 'Lyra');
      return;
    }
    if (!has(c, 'glass_quest')) {
      flag(c, 'glass_quest');
      await c.say('I was a nurse up at the house. Only at the very end. I sing the songs to myself so I won\'t lose them. "Sun goes down and moon comes up, bell for bed and rose in cup."', 'Nurse Hesper');
      await c.say('Lady Elianne had a glasshouse, west of the front door. White roses. I hear something has got into it since. Something with a heartbeat.', 'Nurse Hesper');
      await c.say('If there is one white rose left, I would give anything to see it. Here is her key. Take fire with you.', 'Nurse Hesper');
      await give(c, 'glasskey');
      return;
    }
    await c.say('The glasshouse is west of the manor\'s front door. Burn the briars every round, dear, or they only grow back.', 'Nurse Hesper');
  },

  // ------------------------------------------------------------ the hedge garden
  async groundsEnter(c) {
    flag(c, 'grounds_seen');
    await c.say('The hedges have grown up over the paths, and black roses have grown up over the hedges. At the far end, one window of the manor is lit.', '');
    await c.say('Two gates between us and the door. Ansel said two winches.', 'Kael');
    await c.say('One each side, tucked away where the guests wouldn\'t see. Rich people. I know how they think, I\'ve robbed enough of them.', 'Vex');
  },
  async gardenLeverA(c) {
    await lever(c, 'garden_a', 'the first garden gate clanks open');
  },
  async gardenLeverB(c) {
    await lever(c, 'garden_b', 'the second garden gate clanks open');
  },
  async statueLord(c) {
    await c.say('LORD MORVANE VESPER, KEEPER OF DUSKHOLD. The statue is smiling. It is strange to see that face smile.', '');
  },
  async statueLady(c) {
    await c.say('LADY ELIANNE VESPER. The mason has put a rose in her hand, every petal of it, and the stone has not worn at all.', '');
  },
  async glassGate(c) {
    await unlock(c, 'glass_open', 'glasskey', 'A little gate with a green ribbon on it leads to the glasshouse. It is locked.', 'The brass key turns. Beyond, behind clouded glass, something goes thump. Thump. Thump.');
  },
  async plotGate(c) {
    await unlock(c, 'plot_open', 'plotkey', 'An iron gate, chained shut. Past it are gravestones, and one white tree.', 'The key from the clock fits. The chain drops into the grass.');
  },
  async huntSuit(c) {
    await hunt(c, 'weepingsuit', 'Metal scrapes on gravel. The visor turns, and black water runs out of it like tears.');
  },

  // ------------------------------------------------------------ Vesperholt: the great hall
  async hallEnter(c) {
    flag(c, 'hall_seen');
    await c.say('The door closes by itself, quite politely. The fire is lit. The table is laid for two, and there is no dust on anything at all.', '');
    await c.say('Fifteen years empty, and it\'s cleaner than my whole village.', 'Kael');
    await c.say('Then somebody\'s cleaning.', 'Tobin');
  },
  async hallClock(c) {
    if (has(c, 'clock_set')) {
      await c.say('The clock is ticking again, a little unsteadily, like someone learning to walk.', '');
      return;
    }
    if (!has(c, 'read_journal')) {
      await c.say('A tall clock, stopped at ten past four. Now you think of it, every clock in this house says ten past four.', '');
      return;
    }
    await c.say('"I have hidden the key where the hour stopped for us," Morvane wrote. The hands of the clock are loose now, as if they had been waiting.', '');
    const pick = await c.choose(['Midnight', 'Ten past four', 'Noon', 'Leave it'], 'Set the clock to...');
    if (pick < 0 || pick === 3) return;
    if (pick !== 1) {
      c.sfx('bump');
      await c.say('Nothing. The hands slide slowly back to where they were.', '');
      return;
    }
    flag(c, 'clock_set');
    c.sfx('holy');
    await c.say('You move the hands away, and back again to ten past four. The clock strikes. A drawer slides out under the pendulum.', '');
    await give(c, 'plotkey');
    await c.say('The family plot. East side of the house, from the garden.', 'Kael');
  },
  async servantGate(c) {
    if (has(c, 'read_journal')) return;
    await c.say('A servants\' stair behind a grille. It is bolted from the other side.', '');
  },
  async portraitLord(c) {
    await c.say('A young man with ink on his cuffs. MORVANE, AGED NINETEEN. He looks as though someone has just told him a joke.', '');
  },
  async portraitTorn(c) {
    await c.say('A knight and a lord, arm in arm, laughing. The lord\'s face has been cut out with a knife. The knight wears a sun in a ring.', '');
    await c.say('...Father.', 'Kael');
  },
  async portraitKeepers(c) {
    await c.say('Keepers of Duskhold, back and back, three hundred years of them. All their eyes are a little too wet.', '');
  },
  async portraitFamily(c) {
    await c.say('Lord and Lady Vesper, seated. There is a cradle between them, painted later and in a hurry. The cradle glows.', '');
  },
  async wray(c) {
    if (has(c, 'beat_wray')) return;
    c.face('player', 'up');
    await c.say('You are not expected. You have not wiped your feet. And you have brought a THIEF.', 'Madam Wray');
    await c.say('I haven\'t taken anything!', 'Vex');
    await c.say('Yet. His lordship said that no one was to come in. No one was to go up. No one was to hear the baby.', 'Madam Wray');
    await c.say('What baby?', 'Lyra');
    await c.say('There is no baby. There was never any baby. I shall ring for someone to see you OUT.', 'Madam Wray');
    await c.say('Watch the bell. If the help comes running, they\'ll be hiding her. Send the help home first.', 'Vex');
    if (!(await boss(c, 'boss_wray', 'beat_wray', { noRun: true }))) return;
    await c.say('Gone... home... at a quarter past the hour... I only wanted it to be nice, for when they came back.', 'Madam Wray');
    await c.say('Rest now. It\'s lovely. It\'s all lovely. You can stop.', 'Tobin');
    await c.say('She looks round at the shining hall once more, straightens a fork, and is gone.', '');
  },
  async duet(c) {
    if (has(c, 'beat_duet')) return;
    await c.say('Two gilt frames step down off the wall. There are people in them. There are nearly people in them.', '');
    await c.say('Guests, my dear!', 'The Painted Lord');
    await c.say('How dull. Shall we have them framed?', 'The Painted Lady');
    await c.say('That\'s not them. That\'s just how somebody wanted to remember them.', 'Lyra');
    await c.say('They\'re propping each other up. We\'ll have to drop both at once.', 'Vex');
    if (!(await boss(c, 'boss_duet', 'beat_duet', { noRun: true }))) return;
    await c.say('The paint runs down into the floor. Two empty frames lean together on the carpet, like people asleep on a coach.', '');
  },

  // ------------------------------------------------------------ the nursery
  async upperEnter(c) {
    flag(c, 'upper_seen');
    await c.say('A long dark corridor. Four candles, none of them lit. A small door in the middle, with iron bars across it.', '');
    await c.say('Who puts bars on a nursery?', 'Tobin');
    await c.say('The bars are on the outside. They weren\'t keeping something in. They were keeping somebody out.', 'Vex');
  },
  async candleSun(c) {
    await light(c, 'candle_sun', 'a setting sun', 9);
  },
  async candleMoon(c) {
    await light(c, 'candle_moon', 'the moon', 25);
  },
  async candleBell(c) {
    await light(c, 'candle_bell', 'a silver bell', 4);
  },
  async candleRose(c) {
    await light(c, 'candle_rose', 'a rose in a cup', 20);
  },
  async nurseryGate(c) {
    if (has(c, 'nursery_open')) return;
    await c.say('Iron bars, warm to the touch. Four little shapes are scratched into the door frame, low down, where a nurse might sit: a sun, a moon, a bell, a rose.', '');
    await c.say('There\'s a song like that. Someone in the village was singing it.', 'Lyra');
  },
  async libraryGate(c) {
    if (has(c, 'lyra_truth')) return;
    await c.say('A portcullis, in a house. The library is behind it. A thin voice in the wall says: "Not until you have seen her room."', '');
  },
  async nurseryEnter(c) {
    flag(c, 'nursery_seen');
    await c.say('It is warm in here. It is the only room in the house where the clock is still going.', '');
    await c.say('A woman made of light stands by the window, looking down at an empty cradle.', '');
  },
  async nurseryCradle(c) {
    if (has(c, 'lyra_truth')) {
      await c.say('The cradle is still warm.', '');
      return;
    }
    flag(c, 'lyra_truth');
    await c.say('A cradle. The blanket inside is burned at one corner, in the shape of a very small hand.', '');
    await c.say('...I set my blanket smouldering. That\'s what the Elder always said. A basket, no name, and a blanket that was smouldering.', 'Lyra');
    c.music(null);
    c.flash(0xfff0c0);
    await c.say('You came back. Oh, look how tall you are.', 'Lady Elianne');
    await c.say('Do you... know me?', 'Lyra');
    await c.say('For nine days. The night the Dawnshard first cracked, a spark of it fell in my garden. I ran out with a bucket. And there you were, in a ring of burnt grass, shouting at the sky.', 'Lady Elianne');
    c.music('nursery');
    await c.say('We had no child. You had no one. I thought it was the kindest thing that had ever happened.', 'Lady Elianne');
    await c.say('A spark. I\'m a... I\'m a piece of it? I\'m a shard?', 'Lyra');
    await c.say('You are a girl who was made of light, the way other girls are made of supper. It is not a different thing. I counted your toes.', 'Lady Elianne');
    await c.say('Then the voice told my husband that the spark must be put back. That the lock wanted its missing piece. He wept, and he would not say no to it. So I said no for him.', 'Lady Elianne');
    await c.say('I put you in a basket and gave you to the bravest man we knew. Ser Aldric had a boy of his own, in a village called Brindle. He said: I will leave her where someone kind will trip over her.', 'Lady Elianne');
    await c.say('My father. My father brought you home.', 'Kael');
    await c.say('...All this time. You daft swordboy. We\'ve been neighbours because your father carried me there.', 'Lyra');
    await c.say('And then he came back here to stand between my husband and that door. Read what Morvane wrote. It is all in the library. He never could throw away a page.', 'Lady Elianne');
    c.refresh();
    await c.say('Far off along the corridor, a portcullis rattles up into the wall.', '');
  },
  async elianne(c) {
    if (!has(c, 'lyra_truth')) {
      await c.say('She doesn\'t seem to see you. She is watching the cradle.', '');
      return;
    }
    if (has(c, 'beat_shadow')) await c.say('I heard his voice. His own. Only for a moment. Thank you for that moment.', 'Lady Elianne');
    else await c.say('Do you still shout at the sky? Good. Somebody ought to.', 'Lady Elianne');
  },

  // ------------------------------------------------------------ the library
  async libraryEnter(c) {
    flag(c, 'library_seen');
    await c.say('Shelves to the ceiling. All of the books are breathing, very slightly, not quite together.', '');
    await c.say('I\'ve been in worse libraries. One of them was underwater.', 'Lyra');
  },
  async codex(c) {
    if (has(c, 'beat_codex')) return;
    c.face('player', 'up');
    await c.say('On the reading table lies a book the size of a door. Its chains are broken. It opens itself, and it has teeth.', '');
    await c.say('READ ME, it writes, in wet black letters. Then: NO. I READ YOU.', '');
    await c.say('It changes with the page! Watch which one it turns to, and hit it with whatever that page would hate!', 'Lyra');
    if (!(await boss(c, 'boss_codex', 'beat_codex', { noRun: true }))) return;
    await c.say('The great book slams shut and does not open again. Under it lies a much smaller one, bound in plain brown leather.', '');
  },
  async journal(c) {
    if (!has(c, 'beat_codex')) return;
    if (has(c, 'read_journal')) {
      await c.say('"I have hidden the key where the hour stopped for us. If anyone comes who loved him, let them find him." The hall clock, then.', '');
      return;
    }
    flag(c, 'read_journal');
    await c.say('The journal of Morvane Vesper, Keeper of Duskhold.', '');
    await c.say('"The seal is failing. I have measured it eleven ways. My grandchildren\'s grandchildren will wake one night to find it gone, and what it holds will be hungry, and nobody will remember how to fight."', 'The journal');
    await c.say('"It has a name in the oldest book. The Umbral Wyrm. It is the night the night is afraid of. The first Keepers could not kill it, for a sleeping thing cannot die. So they made the Dawnshard, and locked it in its sleep."', 'The journal');
    await c.say('"Only a waking thing can die. Then someone must wake it, while there are still people strong enough to do the rest. I thought that thought by myself. I am almost sure I thought it by myself."', 'The journal');
    await c.say('The handwriting changes here. It leans the other way.', '');
    await c.say('"Aldric had gone up to Duskhold to make me listen, and found me gone. So he rode on here, all night. He came back at ten past four. He asked me who I was talking to. I said nobody. He drew his sword and stood in front of the door, and said: Then nobody can go through me."', 'The journal');
    await c.say('"I do not remember the next part. When I could see again he was on the floor and every clock had stopped. I carried him up myself. He is under the white tree. I have hidden the key where the hour stopped for us. If anyone comes who loved him, let them find him."', 'The journal');
    await c.say('...', 'Kael');
    await c.say('Kael.', 'Tobin');
    await c.say('He didn\'t break the Dawnshard to end the world. He broke it to kill the thing inside. And the thing inside is the one who told him to.', 'Lyra');
    await c.say('The hall clock. It stopped at ten past four. I want to see where my father is.', 'Kael');
    c.sfx('door');
    c.refresh();
    await c.say('Somewhere below, a bolt slides back. The servants\' stair in the corner leads down to the great hall.', '');
  },

  // ------------------------------------------------------------ the family plot
  async plotEnter(c) {
    flag(c, 'plot_seen');
    await c.say('Rows of Vespers, going back to the first one. Every stone is mossed over except one, under the white tree. Someone still comes to clean it.', '');
  },
  async gravesOld(c) {
    await c.say('KEEPER. KEEPER. KEEPER\'S WIFE. KEEPER, AGED NINE. The moss has the rest.', '');
  },
  async graveElianne(c) {
    await c.say('ELIANNE VESPER. SHE SAID NO. Underneath, in smaller letters: I should have.', '');
  },
  async aldricGrave(c) {
    if (has(c, 'aldric_grave')) {
      await c.say('SER ALDRIC, WHO WAS RIGHT. There is a fresh candle on the stone. Kael put it there.', '');
      return;
    }
    flag(c, 'aldric_grave');
    c.music(null);
    c.face('player', 'up');
    await c.say('SER ALDRIC, WHO WAS RIGHT.', '');
    await c.wait(700);
    await c.say('He buried him with his family. He killed him, and he buried him with his family.', 'Vex');
    await c.say('Hello, Father. I\'m... I\'m bigger than you remember. Mother\'s well. She\'s still cross with you. She kept your sun on the sword.', 'Kael');
    await c.say('This is Lyra. You\'ve met.', 'Kael');
    await c.say('...Thank you for carrying me.', 'Lyra');
    c.music('nursery');
    await c.say('Tobin says the words. Vex, who doesn\'t believe in them, says them too.', '');
    await c.say('When it is quiet again, the ground hums. Behind the grave a gate in the hedge unlatches, and cold air comes up a stair.', '');
    c.shake();
    c.sfx('door');
    c.refresh();
    await c.say('That\'s the door he was standing in front of. Come on. Let\'s go and stand in it.', 'Kael');
  },
  async sanctumGate(c) {
    if (has(c, 'aldric_grave')) return;
    await c.say('A gate in the hedge with no lock and no handle. It feels like being looked at.', '');
  },

  // ------------------------------------------------------------ the Hollow Sanctum
  async sanctumEnter(c) {
    flag(c, 'sanctum_seen');
    await c.say('The stair goes down past the cellars and the roots, into a place much older than the house. The walls are carved with bells, and the bells are carved with eyes.', '');
    await c.say('This is where the Keepers used to talk to the seal. To make sure it was still asleep.', 'Tobin');
    await c.say('Three hundred years of leaning on a door and listening. You\'d start to hear things even if there wasn\'t anything there.', 'Vex');
  },
  async sanctumLeverA(c) {
    await lever(c, 'sanct_a', 'the grille over the stair well draws back');
  },
  async sanctumLeverB(c) {
    await lever(c, 'sanct_b', 'a portcullis rises to the east');
  },
  async sanctumLeverC(c) {
    await lever(c, 'sanct_c', 'the last portcullis rises');
  },
  async emptySeal(c) {
    await c.say(has(c, 'beat_shadow') ? 'A cracked stone ring as wide as a well. It is only a stone ring now.' : 'A stone ring as wide as a well. The dark inside it is a different dark.', '');
  },
  async morvaneShadow(c) {
    if (has(c, 'beat_shadow')) return;
    c.face('player', 'up');
    c.music(null);
    c.shake();
    await c.say('A man stands at the seal with his back to you. He is the right shape for Morvane. He has no edges.', '');
    await c.say('Fifteen years I have kept his chair warm. He comes here in his dreams, you know. He begs. It is delicious.', 'Morvane\'s Shadow');
    await c.say('You\'re the voice.', 'Lyra');
    await c.say('I am a very small piece of the voice. I am the part that learned to say "I". And here is the other piece I dropped. Hello, little spark. The lock has missed you.', 'Morvane\'s Shadow');
    await c.say('She\'s not yours. She never was. He stood here and told you that once already.', 'Kael');
    await c.say('So he did. I learned a great deal from him. I learn a great deal from everyone.', 'Morvane\'s Shadow');
    await c.say('I don\'t like how it\'s watching us.', 'Vex');
    await c.say('That\'s my father\'s guard it\'s standing in. I\'d know it anywhere.', 'Kael');
    if (!(await boss(c, 'boss_shadow', 'beat_shadow', { noRun: true }))) return;
    c.flash(0xfff0c0);
    await c.say('The Shadow tears down the middle like cloth. For a moment there is a tired man standing in the gap, with ink on his cuffs.', '');
    await c.say('...Aldric? No. No, you have his chin. You must be the boy.', 'Lord Morvane');
    await c.say('Listen. I haven\'t long, it\'s only looking the other way. The shards you gathered. I let you. I kept enough of myself back for that. Someone had to be strong enough.', 'Lord Morvane');
    await c.say('You killed my father.', 'Kael');
    await c.say('Yes. Finish it. At Duskhold. Before I forget I asked you.', 'Lord Morvane');
    await c.say('Elianne\'s little girl. You got so...', 'Lord Morvane');
    await c.say('He is gone. The seal is only a stone, and the only sound is Lyra crying, and being furious about it.', '');
    await c.wait(500);
    await c.say('Well. A man AND a mouth.', 'Sable');
    await c.say('Sable is leaning in the doorway. It is hard to say how long she has been there.', '');
    await c.say('I would like to help you kill the mouth. I would like you to try to leave me the man. I know what I am asking.', 'Sable');
    await c.say('...I\'ll think about it. That\'s the best I\'ve got.', 'Kael');
    await c.say('It is better than I expected. The road to Duskhold is watched. Give me a little time, and it will be watched by people who like me.', 'Sable');
    await c.say('There is a camp below the keep. We are calling it Lastlight. When you are ready, name it to my coachman, or walk up the ash road north of Cinder.', 'Sable');
    healAll(c.st);
    flag(c, 'chapter8_done');
    c.refresh();
    await chapterDone(c, 8);
    await c.say('Lastlight is the camp below Duskhold. Take the black coach there from the Vesper Vale when you are ready.', '');
  },

  // ------------------------------------------------------------ the glasshouse (optional)
  async glassEnter(c) {
    flag(c, 'glass_seen');
    await c.say('Hot, wet, and green. The white roses have all gone black. Under the leaves, something is beating like a drum in another room.', '');
    await c.say('Whatever we cut is growing straight back. Fire. We need to keep it burning.', 'Lyra');
  },
  async briarheart(c) {
    if (has(c, 'beat_briarheart')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('The whole rose bed stands up. Between its ribs of thorn hangs a huge red heart, and every rose in the glasshouse turns to look at you.', '');
    await c.say('It\'ll grow back as fast as we cut it. Keep fire on it, every chance we get!', 'Lyra');
    if (!(await boss(c, 'boss_briarheart', 'beat_briarheart'))) return;
    await c.say('The heart gutters and goes out like a stove. The briars fall away from the far wall. There is a little white tree there, and one white rose.', '');
  },
  async whiteRose(c) {
    if (!has(c, 'beat_briarheart')) {
      await c.say('There is something white behind the briars. You can\'t get to it.', '');
      return;
    }
    if (has(c, 'rose_found')) {
      await c.say('A small white tree, and on it, already, two new buds.', '');
      return;
    }
    flag(c, 'rose_found');
    await c.say('Lyra picks it very carefully. It doesn\'t burn.', '');
    await give(c, 'whiterose');
  },

  // ------------------------------------------------------------ the Keepers' Rest (optional)
  async keepersEnter(c) {
    flag(c, 'keepers_seen');
    await c.say('Rows of stone Keepers lie on stone beds, each with a bell in their hands. As you pass, the bells hum.', '');
    await c.say('These aren\'t like the ones in the manor. They\'re not haunted. They\'re on duty.', 'Tobin');
  },
  async keepersLever(c) {
    await lever(c, 'keepers_a', 'the grille over the stair slides back');
  },
  async tombOath(c) {
    await c.say('"I keep, that others may sleep." The same words, on every tomb, in fifty different hands.', '');
  },
  async tombFirst(c) {
    await c.say('MAREN VESPER, SECOND KEEPER. SHE LEFT THE HOUSE AND FOUNDED A VILLAGE WHERE THE STREAM TURNS.', '');
    await c.say('Maren? Like the Elder? The stream turns at BRINDLE.', 'Lyra');
    await c.say('...We are going to have such a talk with that woman.', 'Kael');
  },
  async tombLast(c) {
    await c.say('An empty tomb, with the name already cut. MORVANE VESPER, LAST KEEPER. No date.', '');
  },
  async firstKeeper(c) {
    if (has(c, 'beat_firstkeeper')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('I shut the door. I had not the strength to do more. In three hundred years nobody has come to tell me they had.', 'The First Keeper');
    await c.say('We have. Or we will.', 'Kael');
    await c.say('Then stop my bell. It has only ever been stopped once, and I was the one who stopped it.', 'The First Keeper');
    await c.say('If he shuts himself up in that light, we break it open before the bell tolls. Everything we\'ve got.', 'Vex');
    if (!(await boss(c, 'boss_firstkeeper', 'beat_firstkeeper'))) return;
    await c.say('Good. GOOD. Oh, that is good. Do you know how long I have wanted to put this down?', 'The First Keeper');
    await c.say('The light goes out of the great gold disc, gently, like a lamp at bedtime. Something is left ringing on the altar behind him.', '');
  },
  async firstShrine(c) {
    if (!has(c, 'beat_firstkeeper')) {
      await c.say('An altar with a small gold bell on it. The First Keeper is watching your hands.', '');
      return;
    }
    if (has(c, 'firstbell_found')) {
      await c.say('A bare altar. The whole hill is quiet, and it is a good quiet.', '');
      return;
    }
    flag(c, 'firstbell_found');
    c.sfx('holy');
    await c.say('A small gold bell, with no crack in it anywhere.', '');
    await give(c, 'firstbell');
    await c.say('Ansel will want to know it rang.', 'Tobin');
  },
};
