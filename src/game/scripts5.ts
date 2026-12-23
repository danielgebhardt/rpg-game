/**
 * Chapter 5: The Long Night. A scaffold: every beat is playable end to end, but the words, pacing and
 * rewards are a first pass, to be tuned once chapter 4 has landed.
 *
 * Chapter 4 ends in the Greyfen inn with Morvane holding the Dusk Shard (flags dusk_taken,
 * chapter4_done). Its ending should call `ch5Begin`, which starts the night.
 *
 * Flags, in story order: ch5_start (and long_night) > siege_seen > siege_a > siege_b > night_maren >
 * shards_taken (and stolen:<shard>) > lantern_met > siegeworks_seen > siege_winch > brazier_a, brazier_b >
 * beat_sable > chapter5_done.
 * Optional: siege_c (Kael's house), freed_prisoners (Siegeworks barracks), wick_quest > wick_found >
 * wick_reward (Lanternrest), lighthouse_quest > beat_drownedkeeper > lighthouse_lit > lighthouse_reward
 * (the Drowned Lighthouse), and the Lanternrest bounties (bounty:<id>, bounty_slain:<id>, bounty_paid:<id>).
 */
import { BOUNTIES, bountyStatus } from '../data/bounties';
import { ITEMS } from '../data/items';
import { addItem, attune, hasFlag, healAll, ownedShards, setFlag, type GameState } from './state';
import type { Ctx } from './scripts';
import { bountyBoard } from './scripts3';
import { CH6, ch6Open } from './scripts6';
import { CH7, ch7Open } from './scripts7';
import { chapterDone } from './chapterend';

const has = (c: Ctx, f: string) => hasFlag(c.st, f);
const flag = (c: Ctx, f: string) => setFlag(c.st, f);
const inParty = (c: Ctx, id: string) => c.st.party.some((h) => h.id === id);

/**
 * Chapter 5 is a scaffold being tuned. Until this is true, chapter 4 keeps its old "on the way" ending and
 * nothing in normal play starts the night; tests and e2e open it with the `ch5_open` flag.
 */
export const CH5_OPEN = true;
export const ch5Open = (st: GameState) => CH5_OPEN || hasFlag(st, 'ch5_open');

/** Long Night story fights open deep in the Dusk. */
const DUSK = -60;

async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

/**
 * Morvane takes every shard the party carries. Their Shard Points are kept (in st.shardSp), and
 * `stolen:<id>` remembers what to hand back when a later chapter wins them back.
 */
export function takeShards(st: GameState): string[] {
  const taken = ownedShards(st);
  for (const id of taken) {
    attune(st, id, null);
    delete st.inv[id];
    setFlag(st, `stolen:${id}`);
  }
  setFlag(st, 'shards_taken');
  return taken;
}

/** Fight a Lanternrest bounty monster standing on the map (like scripts3's hunt, but from the Dusk). */
async function hunt(c: Ctx, id: string, growl: string) {
  const b = BOUNTIES.find((x) => x.id === id)!;
  if (bountyStatus(c.st, id) !== 'hunting') return;
  c.shake();
  await c.say(growl, b.name);
  const r = await c.battle(b.troop, { music: 'boss', tide: DUSK });
  if (r !== 'win') return;
  flag(c, `bounty_slain:${id}`);
  c.refresh();
  await c.say(`${b.name} is beaten! Report back to the board in Lanternrest to claim the reward.`, '');
}

/** A story fight with one of Sable's squads on the map; sets `f` when won. */
async function squad(c: Ctx, f: string, troop: string, line: string) {
  if (has(c, f)) return;
  c.shake();
  await c.say(line, 'Dusk Legionary');
  const r = await c.battle(troop, { noRun: true, tide: DUSK });
  if (r !== 'win') return;
  flag(c, f);
  c.refresh();
}

export const CH5: Record<string, (c: Ctx) => Promise<void>> = {
  // ------------------------------------------------------------ the night falls (called by chapter 4's ending)
  async ch5Begin(c) {
    // still being tuned: chapter 5 stays closed in normal play until CH5_OPEN is switched on
    if (has(c, 'ch5_start') || !ch5Open(c.st)) return;
    flag(c, 'ch5_start');
    flag(c, 'long_night');
    c.music(null);
    c.shake();
    c.flash(0x200030);
    await c.say('Outside, the morning bell is ringing. But the window stays black.', '');
    await c.say('The sun... where is the sun? It should be up by now.', 'Lyra');
    await c.say('It\'s the Dusk Shard. It was the piece that held the night back. Now he has it, and the night isn\'t going anywhere.', 'Tobin');
    await c.say('The other two are pulling. West. Hard. Like something is calling them home.', 'Tobin');
    await c.say('West is Brindle.', 'Kael');
    await c.say('My mother is in Brindle.', 'Kael');
    await c.say('The Long Night has begun. Monsters roam in the dark and every battle starts at Dusk. Head west, back to Brindle.', '');
    c.refresh();
  },

  // ------------------------------------------------------------ Brindle under siege
  async siegeArrive(c) {
    flag(c, 'siege_seen');
    c.face('player', 'up');
    await c.say('Brindle\'s gate hangs open. Black banners hang from the square, and soldiers in dark iron walk the lanes.', '');
    await c.say('No. No, no. Where is everyone?', 'Kael');
    if (inParty(c, 'vex')) await c.say('Dusk Legion. Morvane\'s own. I used to carry their letters. They don\'t take prisoners unless someone tells them to.', 'Vex');
    await c.say('The Elder\'s house has a light on. Someone is alive in there. We cut our way across the square.', 'Kael');
  },
  async siegeA(c) {
    await squad(c, 'siege_a', 'siege_a', 'More strays! The general said nobody walks in. Nobody walks out.');
  },
  async siegeB(c) {
    await squad(c, 'siege_b', 'siege_b', 'The old woman stays where she is. General Sable\'s orders.');
  },
  async siegeC(c) {
    if (has(c, 'siege_c')) return;
    await squad(c, 'siege_c', 'siege_c', 'This house is ours now. Find your own.');
    if (has(c, 'siege_c')) {
      await c.say('They were in my house. Sitting at our table.', 'Kael');
      await give(c, 'salve', 2);
    }
  },
  async siegePatrol(c) {
    await c.say('Move along, little candle. The general is watching the square.', 'Dusk Legionary');
  },
  async barredDoor(c) {
    await c.say('The door has been nailed shut from outside.', '');
  },
  async nightMaren(c) {
    if (!has(c, 'night_maren')) {
      flag(c, 'night_maren');
      await c.say('Kael? Kael! Gods, you came back. Hush, child, I\'m all right. A cut, nothing more.', 'Elder Maren');
      await c.say('They came out of the dark on the first night. A woman leads them. Sable, they call her. She never raises her voice. She never has to.', 'Elder Maren');
      await c.say('She asked one thing over and over. When would the shard-bearers come home?', 'Elder Maren');
      await c.say('So it\'s a trap.', 'Lyra');
      await c.say('Of course it is. The townsfolk fled east, through Thornveil, to the lamplighters at Lanternrest. Your mother stayed to look after me. Stubborn, like you.', 'Elder Maren');
      await c.say('Go. Go now, before she knows you\'re here.', 'Elder Maren');
      return;
    }
    if (!has(c, 'shards_taken')) await c.say('Go east, to Lanternrest. Don\'t let her find you here.', 'Elder Maren');
    else await c.say('Whatever she took from you, she can\'t take where you come from. Go, and come back to us.', 'Elder Maren');
  },
  async nightMom(c) {
    await c.say('You\'re thinner. Are they feeding you? Never mind. Sit down. Just for a moment.', 'Mother');
    await c.fadeOut(400);
    healAll(c.st);
    c.sfx('inn');
    await c.wait(600);
    await c.fadeIn(400);
    c.refresh();
    await c.say('There. Now go and be brave somewhere I can\'t watch.', 'Mother');
  },
  async sableStrike(c) {
    if (has(c, 'shards_taken')) return;
    c.music(null);
    c.face('player', 'up');
    c.shake();
    await c.say('So the candles come home at last.', 'Sable');
    await c.say('A tall woman in black iron steps out of the dark. The soldiers kneel as she passes.', '');
    await c.say('I am Sable, and Brindle is mine. Lord Morvane sends his regards. He couldn\'t stay. He had a long night ahead of him.', 'Sable');
    await c.say('Then where is he? Let him face us himself!', 'Kael');
    await c.say('He is right behind you.', 'Sable');
    c.flash(0x400060);
    await c.say('Cold rushes over the square. Every torch goes out at once.', '');
    await c.say('Do not be afraid. This will not hurt. You are only giving back what was never yours to carry.', 'Lord Morvane');
    const taken = takeShards(c.st);
    c.sfx('holy');
    c.flash(0xffffff);
    if (taken.length) await c.say(`The ${taken.map((id) => ITEMS[id].name).join(' and the ')} tear free and fly to Morvane\'s open hand.`, '');
    await c.say('...It\'s gone. I can\'t feel it anymore. It\'s just... quiet.', inParty(c, 'vex') ? 'Vex' : 'Lyra');
    await c.say('Every shard you carried is with me now. Go to sleep, children of the Dawn. There will be no morning to wake you.', 'Lord Morvane');
    await c.say('He is gone, as if he had never been there.', '');
    await c.say('Run along to your lamplighters. I will be waiting in my Siegeworks when you have found your courage. North of Thornveil. Bring the whole village, if you like.', 'Sable');
    c.refresh();
    // a warp restarts the map and ends this script; the rest plays on arrival
    await c.warp('thornveil', 1, 10, 'right', 'shardsGone');
  },
  /** the east lane, before the story is done with Brindle */
  async siegeEast(c) {
    if (has(c, 'shards_taken')) return;
    if (has(c, 'night_maren')) return CH5.sableStrike(c);
    await c.say('We\'re not leaving. Not until we\'ve seen who\'s in the Elder\'s house.', 'Kael');
    await c.warp('brindle_siege', 24, 14, 'left');
  },
  /** For saves that slipped out of Brindle with their shards before the way was shut: he comes for them at Lanternrest. */
  async lateTheft(c) {
    if (has(c, 'shards_taken') || has(c, 'chapter5_done')) return;
    c.music(null);
    c.shake();
    await c.say('All down the street the lamps burn low, one after another, as if something were walking past them.', '');
    await c.say('You left Brindle in such a hurry, little candles. You forgot to give back what is not yours.', 'Lord Morvane');
    c.flash(0x400060);
    const taken = takeShards(c.st);
    c.sfx('holy');
    c.flash(0xffffff);
    if (taken.length) await c.say(`The ${taken.map((id) => ITEMS[id].name).join(' and the ')} tear free and fly away into the dark, like sparks up a chimney.`, '');
    await c.say('...It\'s gone. I can\'t feel it anymore. It\'s just... quiet.', inParty(c, 'vex') ? 'Vex' : 'Lyra');
    c.refresh();
    await c.say('One by one, the lamps stand up straight again. Nobody else in the street has noticed anything.', '');
    await c.say('Morvane has taken every shard. Without them, Shard Arts and Attunement are lost for now. Their Shard Points are kept for the day you win them back.', '');
  },
  async shardsGone(c) {
    await c.say('Morvane has taken every shard. Without them, Shard Arts and Attunement are lost for now. Their Shard Points are kept for the day you win them back.', '');
    await c.say('Sable let us go. She wants us to come to her.', 'Kael');
    await c.say('Then let\'s not keep her waiting long. But first, the townsfolk. Lanternrest is east.', 'Lyra');
  },

  // ------------------------------------------------------------ Thornveil Wood
  async thornveilEnter(c) {
    flag(c, 'thornveil_seen');
    await c.say('Thornveil. I used to pick blackberries here. It wasn\'t like this.', 'Kael');
    await c.say('The trees are leaning toward us. Trees shouldn\'t lean toward people.', 'Lyra');
    await c.say('Keep to the road. Lanternrest is east. The Siegeworks will be north, if she was telling the truth.', 'Kael');
  },
  async wayshrine(c) {
    await c.say('An old wayside grave, its lamp long cold. Someone has left a little posy on it, fresh.', '');
  },
  async wick(c) {
    if (has(c, 'wick_found')) return;
    flag(c, 'wick_found');
    await c.say('Don\'t hurt me! Oh. You\'re not one of them. You\'re people.', 'Wick');
    await c.say('I\'m Wick. I came out to light my grandad\'s lamp. On the grave. He\'d hate it dark. Then I couldn\'t find the road back.', 'Wick');
    await c.say('Your mother is worried sick. Come on. Stay close to us.', 'Tobin');
    c.refresh();
    await c.say('Wick will find his way home with you. Visit his house in Lanternrest.', '');
  },
  async huntThornmaw(c) {
    await hunt(c, 'thornmaw', '*CREEEAK.* What you took for a thicket stands up, and up, and up.');
  },
  async huntHollowfang(c) {
    await hunt(c, 'hollowfang', 'A white shape among the black trees lifts its head and howls. The shade wolves answer from every side.');
  },

  // ------------------------------------------------------------ Lanternrest
  async lanternArrive(c) {
    flag(c, 'lantern_met');
    await c.say('Lamps! Real light. Hundreds of them, strung between the houses.', 'Lyra');
    await c.say('Halt. Show me your faces in the lamplight. ...Brindle folk? Aldric\'s boy, from Brindle? Kael, isn\'t it? Go up to the Hall. Warden Ysolde will want to see you.', 'Lamp Guard');
  },
  async lampGuard(c) {
    if (has(c, 'beat_sable')) await c.say('They say Brindle\'s free. Still dark, though. One thing at a time, eh?', 'Lamp Guard');
    else await c.say('Keep your lamps lit and your voices down. The dark listens, out here.', 'Lamp Guard');
  },
  async ysolde(c) {
    if (!has(c, 'ysolde_met')) {
      flag(c, 'ysolde_met');
      await c.say('I am Ysolde, Warden of the lamplighters. For three hundred years we have kept the old lamps burning in these hills, in case the Long Night ever came back.', 'Warden Ysolde');
      await c.say('It came back.', 'Kael');
      await c.say('So it did. And you have lost your shards to it. I can see it in your faces.', 'Warden Ysolde');
      await c.say('The first Long Night ended when the Dawnshard was made. Light can be kindled again. But not tonight, and not by us. First, Sable.', 'Warden Ysolde');
      await c.say('Her Siegeworks lies north of Thornveil. She forges black glass there, chains of it, and sends them east to Duskhold. While she holds Brindle, nobody can go home.', 'Warden Ysolde');
      await c.say('Rest at the Wick and Willow. Buy what you need. Hilde, sister to Brindle\'s smith, has set up her hammer here. And when you go, take sun flasks. The night creatures hate them.', 'Warden Ysolde');
      await give(c, 'sunflask', 3);
      return;
    }
    if (has(c, 'beat_sable') && !has(c, 'chapter5_done')) return CH5.chapter5End(c);
    if (has(c, 'chapter5_done') && ch6Open(c.st) && !has(c, 'ch6_start')) return CH6.ch6Begin(c);
    if (has(c, 'chapter6_done') && ch7Open(c.st) && !has(c, 'ch7_start')) return CH7.ch7Begin(c);
    if (has(c, 'ch7_start') && !has(c, 'cullet_met')) {
      await c.say('The Kiln Isle lies out to sea in the north-east. Take Bram\'s ship. The shards will know the way.', 'Warden Ysolde');
      return;
    }
    if (has(c, 'chapter5_done')) {
      await c.say('Rest while you can. The night is long, but it is not endless.', 'Warden Ysolde');
      return;
    }
    await c.say('The Siegeworks is north, up the old woodcutters\' road. Snuff her black fires and Sable will have nothing to hide behind.', 'Warden Ysolde');
  },
  async marenRest(c) {
    await c.say('The lamplighters brought us in. Your mother is with the others by the well. She won\'t admit she\'s tired.', 'Elder Maren');
    if (!has(c, 'beat_hollowqueen')) await c.say('One more thing. When the night fell, a cave opened in the western mountains, past Brindle. The old tales call it the Moonwell. If there\'s any light left in the world, it might be there.', 'Elder Maren');
  },
  async lanternInn(c) {
    await c.inn(40, 'Innkeeper');
  },
  async brindleFarmer(c) {
    await c.say('My cows are still in Brindle. Somebody\'s got to be milking them. Probably one of those soldiers. I hope they get kicked.', 'Brindle Farmer');
  },
  async pipNight(c) {
    await c.say('Kael! Is it true you fought a dragon? Is it true you lost your magic rocks? Can you get them back? Can I help?', 'Pip');
  },
  async tamNight(c) {
    await c.say('The lamplighters let me trim the wicks. It\'s the most important job. That\'s what they said.', 'Tam');
  },
  async weaverNight(c) {
    await c.say('I left my loom behind. Twenty years of work on it. Well. Wool is wool. I\'ll make another.', 'Weaver');
  },
  async lamplighter(c) {
    await c.say('Every lamp in Lanternrest is lit from one flame, kept burning since the first Long Night. Hold your hand to it. Feels like morning, doesn\'t it?', 'Lamplighter');
  },
  async wickMother(c) {
    if (!has(c, 'wick_quest')) {
      flag(c, 'wick_quest');
      c.refresh();
      await c.say('Have you seen my boy? Wick. Small, freckles, never listens. He went out to his grandad\'s grave in Thornveil and he hasn\'t come back.', 'Wick\'s Mother');
      await c.say('The grave is by the old wayside lamp, south of the road. Please. Please find him.', 'Wick\'s Mother');
      return;
    }
    if (has(c, 'wick_found') && !has(c, 'wick_reward')) {
      flag(c, 'wick_reward');
      await c.say('You found him! You brought him home! Oh, I\'m going to hug him and then I\'m going to shout at him.', 'Wick\'s Mother');
      await c.say('His grandad was a lamplighter. This was his. He\'d want it used.', 'Wick\'s Mother');
      await give(c, 'lanternstaff');
      return;
    }
    if (has(c, 'wick_reward')) await c.say('He\'s grounded until the sun comes back. However long that takes.', 'Wick\'s Mother');
    else await c.say('South of the road, by the old wayside lamp. Please hurry.', 'Wick\'s Mother');
  },
  async wickHome(c) {
    await c.say('I lit Grandad\'s lamp, though. Before I got lost. So it was worth it.', 'Wick');
  },
  async lanternGrocer(c) {
    await c.say('Lamp oil, salves, plumes. And sun flasks: lamplight in a bottle. Throw them hard.', 'Old Betony');
    await c.shop('lanternItems', 'Old Betony');
  },
  async lanternSmith(c) {
    await c.say('Brindle steel, forged by lamplight. My brother Garrick kept the anvil. I kept the hammer.', 'Smith Hilde');
    await c.shop('lanternSmith', 'Smith Hilde');
  },
  async keeperFen(c) {
    // the Drowned Lighthouse side quest (needs the Keeper's Lamp from the Glass Barrow)
    if (!has(c, 'lighthouse_quest')) {
      flag(c, 'lighthouse_quest');
      await c.say('I kept the lighthouse off Port Wyn for forty years. When the night came, the sea came up with it. Took the tower to its knees. Took my lamp.', 'Keeper Fen');
      await c.say('Ships are going down out there in the dark. If someone could get to the top and light it again...', 'Keeper Fen');
      if ((c.st.inv.keeperlamp ?? 0) > 0) await c.say('Is that a Keeper\'s Lamp? From the barrows? That will light anything, if you\'re brave enough to carry it up.', 'Keeper Fen');
      else await c.say('You\'d need a flame that won\'t drown. The old Keepers made lamps like that. Buried them with their dead, I heard.', 'Keeper Fen');
      return;
    }
    if (has(c, 'lighthouse_lit') && !has(c, 'lighthouse_reward')) {
      flag(c, 'lighthouse_reward');
      await c.say('I saw it from the ridge. A light on the sea. You did it.', 'Keeper Fen');
      await give(c, 'beaconring');
      return;
    }
    if (has(c, 'lighthouse_reward')) await c.say('She\'s burning still. Every night. Which is every hour, now.', 'Keeper Fen');
    else await c.say('The lighthouse stands on a rock off Port Wyn. You\'ll need a boat. And a flame that won\'t drown.', 'Keeper Fen');
  },
  async lanternBoard(c) {
    await bountyBoard(c, 'lanternrest');
  },

  // ------------------------------------------------------------ the Siegeworks
  async siegeworksEnter(c) {
    flag(c, 'siegeworks_seen');
    await c.say('Black smoke, black walls, black glass. She built all this in a month?', 'Lyra');
    if (inParty(c, 'vex')) await c.say('Morvane\'s money builds fast. The keep stairs are behind that portcullis. There\'ll be a winch somewhere.', 'Vex');
    else await c.say('The way in is behind that portcullis. There must be a winch.', 'Kael');
  },
  async portcullis(c) {
    if (has(c, 'siege_winch')) return;
    await c.say('A heavy iron portcullis. It won\'t budge by hand.', '');
  },
  async siegeWinch(c) {
    if (has(c, 'siege_winch')) {
      await c.say('The winch is locked in place. The portcullis stays up.', '');
      return;
    }
    flag(c, 'siege_winch');
    c.shake();
    c.sfx('door');
    c.refresh();
    await c.say('The winch groans round. Across the yard, the portcullis rattles up into the wall.', '');
  },
  async prisoners(c) {
    if (has(c, 'freed_prisoners')) return;
    await c.say('Kael? It\'s us, from the mill! They\'ve got us loading glass. Get that guard\'s keys!', 'Miller Oakes');
  },
  async jailer(c) {
    if (has(c, 'freed_prisoners')) return;
    await squad(c, 'freed_prisoners', 'jailer', 'Back in your cell! ...Wait. You\'re not prisoners.');
    if (!has(c, 'freed_prisoners')) return;
    await c.say('You did it! We\'ll make for Lanternrest. Here, we hid this from them. Take it.', 'Miller Oakes');
    await give(c, 'elixir');
  },
  async brazierA(c) {
    await brazier(c, 'brazier_a');
  },
  async brazierB(c) {
    await brazier(c, 'brazier_b');
  },
  async huntBellshade(c) {
    await hunt(c, 'bellshade', '*DONG.* The alarm bell rings on its own. A pale shape is chained inside it.');
  },
  // ------------------------------------------------------------ the Glass Gallery
  async galleryA(c) {
    await winch(c, 'gallery_a', 'the first plate of black glass');
  },
  async galleryB(c) {
    await winch(c, 'gallery_b', 'the second plate of black glass');
  },
  async glassPlate(c) {
    await c.say('A sheet of black glass, thick as a door, fills the archway. There must be a winch to lower it.', '');
  },
  async sentinel(c) {
    if (has(c, 'beat_sentinel')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('The statue at the end of the gallery turns its head. It is made of the same black glass as the walls, and something moves inside it.', '');
    if (inParty(c, 'vex')) await c.say('I really hoped that was a statue.', 'Vex');
    if (inParty(c, 'lyra')) await c.say('Glass and lightning don\'t get on. And once it cracks, fire will melt it!', 'Lyra');
    const r = await c.battle('boss_sentinel', { music: 'boss', noRun: true, tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_sentinel');
    c.refresh();
    await c.say('The Sentinel cracks from head to foot and falls in a heap of black shards. The stairs to Sable\'s watch are clear.', '');
  },
  async sableBanner(c) {
    await c.say('Sable\'s banner: a black sun, broken in half.', '');
  },
  async sable(c) {
    if (has(c, 'beat_sable')) return;
    c.face('player', 'up');
    await c.say('You came. I admit I hoped you would. Waiting is the dullest part of a war.', 'Sable');
    await c.say('Give us back Brindle.', 'Kael');
    await c.say('Take it. If you can. Without your little stars, you are just four people with sharp things in the dark.', 'Sable');
    if (inParty(c, 'tobin')) await c.say('Then we\'ll be four people with sharp things in the dark. We\'ve been worse.', 'Tobin');
    const r = await c.battle('boss_sable', { music: 'boss', noRun: true, tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_sable');
    c.refresh();
    await c.say('...Well fought. He said you would be. I didn\'t believe him.', 'Sable');
    await c.say('He goes north now, and to the drowned places in the south. Two keys to the Wyrm\'s door. You will never reach both in time.', 'Sable');
    await c.say('Sable crushes something in her fist. The air folds, and she is gone.', '');
    await give(c, 'sablecrest');
    await c.say('Brindle is free. Let\'s tell Ysolde, then go home.', 'Kael');
  },
  async chapter5End(c) {
    flag(c, 'chapter5_done');
    await c.say('Sable is gone and Brindle is free. You have given these hills more than lamplight tonight.', 'Warden Ysolde');
    await c.say('North and south, she said. Two keys. If Morvane is hunting the old shard-vaults, the lamplighters know where two of them lie.', 'Warden Ysolde');
    await c.say('The Frostmarch, in the far north. And the Sunken Archive, under the southern sea. We cannot be in both places at once.', 'Kael');
    await c.say('Then we split up.', 'Lyra');
    await chapterDone(c, 5);
    // chapter 6 (once open) splits the party here: Kael and Tobin north, Lyra and Vex south
    if (ch6Open(c.st)) return CH6.ch6Begin(c);
  },

  // ------------------------------------------------------------ Moonwell Hollow (optional, opens with the night)
  async moonwellEnter(c) {
    flag(c, 'moonwell_seen');
    await c.say('Pale light drips from crystals in the walls. It\'s the first light we\'ve seen since Brindle that wasn\'t a lamp.', 'Lyra');
    await c.say('The old tales say the first lamplighters drew their flame from here. Something down there is drinking it now.', 'Kael');
  },
  async hollowQueen(c) {
    if (has(c, 'beat_hollowqueen')) return;
    c.face('player', 'up');
    await c.say('A great pale moth unfolds over the well, wings wide as a sail, and the cave goes dim.', '');
    await c.say('Mine. The last light is mine. The night gave it to me.', 'The Hollow Queen');
    const r = await c.battle('boss_hollowqueen', { music: 'boss', tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_hollowqueen');
    c.refresh();
    await c.say('The Hollow Queen crumbles into silver dust. Behind her, the well begins to glow again.', '');
  },
  async moonwellShrine(c) {
    if (!has(c, 'beat_hollowqueen')) {
      await c.say('An old stone well, its water dark and still.', '');
      return;
    }
    if (has(c, 'moonwell_pearl')) {
      await c.say('The Moonwell glows softly. It is enough to see by.', '');
      return;
    }
    flag(c, 'moonwell_pearl');
    c.sfx('holy');
    c.flash(0xd0d8ff);
    await c.say('Something bright rises to the surface of the well: a pearl, glowing like a small moon.', '');
    await give(c, 'moonpearl');
    await c.say('The first Long Night ended with light someone kept safe. Maybe this one will too.', 'Tobin');
  },
  async nightPedlar(c) {
    await c.say('Lamp oil! Flasks! Lamplighters\' prices, which is to say fair ones. Nobody should walk the dark road without a light.', 'Lamplighter Pedlar');
    await c.shop('lanternItems', 'Lamplighter Pedlar');
  },

  // ------------------------------------------------------------ the Drowned Lighthouse (optional)
  async drownedKeeper(c) {
    if (has(c, 'beat_drownedkeeper')) return;
    c.face('player', 'up');
    await c.say('A drowned man in a keeper\'s coat stands by the dead lamp, dripping. His eyes are two cold sparks.', '');
    await c.say('No light. No light. The sea likes it dark. Leave my lamp alone.', 'The Drowned Keeper');
    const r = await c.battle('boss_drownedkeeper', { music: 'boss', tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_drownedkeeper');
    c.refresh();
    await c.say('The drowned keeper sighs, like a wave going out, and is gone.', '');
  },
  async beaconLamp(c) {
    if (has(c, 'lighthouse_lit')) {
      await c.say('The great lamp burns steady, throwing its beam out across the black sea.', '');
      return;
    }
    if (!has(c, 'beat_drownedkeeper')) return;
    if ((c.st.inv.keeperlamp ?? 0) <= 0) {
      await c.say('The great lamp is cold and wet. Ordinary fire won\'t catch. You need a flame that won\'t drown.', '');
      return;
    }
    flag(c, 'lighthouse_lit');
    c.sfx('holy');
    c.flash(0xfff0c0);
    await c.say('You touch the Keeper\'s Lamp to the great wick. It catches with a sound like a held breath let go.', '');
    await c.say('Far out on the water, a ship\'s bell rings, and then another.', '');
    await c.say('Keeper Fen will want to hear about this.', 'Kael');
  },
};

/** Turn one of the Glass Gallery's winches, lowering a plate of black glass. */
async function winch(c: Ctx, f: string, what: string) {
  if (has(c, f)) {
    await c.say('The winch is wound all the way down.', '');
    return;
  }
  flag(c, f);
  c.shake();
  c.sfx('door');
  c.refresh();
  await c.say(`The winch clanks round. Somewhere nearby, ${what} grinds down into the floor.`, '');
}

/** Snuff one of the Shadow Foundry's black braziers, cooling a lava crossing. */
async function brazier(c: Ctx, f: string) {
  if (has(c, f)) {
    await c.say('The brazier is cold. Only black ash is left.', '');
    return;
  }
  flag(c, f);
  c.shake();
  c.sfx('door');
  c.refresh();
  await c.say('You tip the brazier over. The black fire gutters out, and somewhere nearby the molten glass hisses and sets hard.', '');
}
