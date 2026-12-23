/**
 * Chapter 7: The Dawnforge. The party is whole again and has two shards. They part the mist round the Kiln
 * Isle, where the Dawnshard was made. Forge-keeper Ansa of Cullet needs the First Flame out of Slagdeep to
 * recast the three shards Morvane stole (a shard leaves its light in whoever carries it), and then the
 * Dawnforge inside Mount Kiln can remake all five: every shard's board runs on to tier 2.
 *
 * Flags, in story order: ch7_start (and isle_shown) > cullet_met > met_ansa > slag_seen > slag_a > slag_b,
 * slag_c > beat_slagfather > flame_taken (firstflame) > reforged (shards 1 to 3 back) > forge_seen >
 * bellows_a, bellows_b (bellows_open) > beat_twins > mirror_a, mirror_b, mirror_c (lens_open) >
 * beat_glasswyrm > shards_tier2 > chapter7_done.
 *
 * Each hero has a quest of their own, open from met_ansa; it sets `heart_<hero>` and gives the last node of
 * tier 2 (HEARTS in shards.ts) and a weapon. Kael: oath_quest > oath_woken > heart_kael. Lyra: spark_quest >
 * beat_fallenspark, heart_lyra. Tobin: quiet_quest > beat_palechoir > heart_tobin. Vex: cove7_quest >
 * cove7_seen (cove7_caught if the watch saw them; cove_clear) > beat_nettle > heart_vex.
 * Optional: the Mirror Queen (beat_mirrorqueen) and Cullet's three bounties.
 */
import { BOUNTIES, bountyStatus } from '../data/bounties';
import { CLASSES } from '../data/classes';
import { ITEMS } from '../data/items';
import { ISLE, ISLE_AT } from '../data/maps7';
import { HEARTS, SHARDS } from '../data/shards';
import { chapterDone } from './chapterend';
import { SCRIPTS } from './scriptbook';
import type { Ctx } from './scripts';
import { bountyBoard } from './scripts3';
import { addItem, attune, hasFlag, healAll, raiseShards, setFlag, shardHolder, type GameState } from './state';

const has = (c: Ctx, f: string) => hasFlag(c.st, f);
const flag = (c: Ctx, f: string) => setFlag(c.st, f);

/**
 * Chapter 7 is open in play: chapter 6's reunion runs straight into it, and Warden Ysolde starts it for a
 * save that finished chapter 6 before this. Tests also open it with `ch7_open`.
 */
export const CH7_OPEN = true;
export const ch7Open = (st: GameState) => CH7_OPEN || hasFlag(st, 'ch7_open');

/** The night still holds: story fights open deep in the Dusk. */
const DUSK = -60;

async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

/** Fight one of Cullet's bounty monsters where it stands. The Magpie can get away, and be tried again. */
async function hunt(c: Ctx, id: string, growl: string, hint: string, who: string) {
  const b = BOUNTIES.find((x) => x.id === id)!;
  if (bountyStatus(c.st, id) !== 'hunting') return;
  c.shake();
  await c.say(growl, b.name);
  await c.say(hint, who);
  const r = await c.battle(b.troop, { music: 'boss', tide: DUSK });
  if (r !== 'win') {
    if (r === 'escape' && id === 'magpie') await c.say('The Magpie circles once, laughs, and settles back on its rock. It wants another go.', '');
    return;
  }
  flag(c, `bounty_slain:${id}`);
  c.refresh();
  await c.say(`${b.name} is beaten! Report back to the board in Cullet to claim the reward.`, '');
}

/** Slagdeep's levers let water into the channels: lava sets to stone you can walk on. */
async function lever(c: Ctx, f: string, what: string) {
  if (has(c, f)) {
    await c.say('The lever is down. It won\'t move back.', '');
    return;
  }
  flag(c, f);
  c.shake();
  c.sfx('door');
  c.refresh();
  await c.say(`The lever grinds down. Water roars somewhere in the rock, and ${what}.`, '');
}

/** The three stolen shards, recast from the light they left behind. They come back with all they had learned. */
export function recastShards(st: GameState): string[] {
  const back = ['shard1', 'shard2', 'shard3'].filter((id) => !(st.inv[id] > 0));
  for (const id of back) {
    addItem(st, id, 1);
    if (shardHolder(st, id)) continue;
    const free = st.party.find((h) => h.id === SHARDS[id].defaultHero && !h.attuned) ?? st.party.find((h) => !h.attuned);
    if (free) attune(st, id, free.id);
    else st.shardSp = { ...(st.shardSp ?? {}), [id]: st.shardSp?.[id] ?? 0 };
  }
  return back;
}

/** A hero's own quest is done: the last node of tier 2 is theirs, whichever shard they carry. */
async function heart(c: Ctx, id: string) {
  flag(c, `heart_${id}`);
  const h = c.st.party.find((x) => x.id === id);
  if (h) h.heart = true;
  c.sfx('levelup');
  c.flash(0xfff0c0);
  const n = HEARTS[id];
  await c.say(`${CLASSES[id].hero} found their own gift: ${n.name}. ${n.desc}.`, '');
  if (!has(c, 'shards_tier2')) await c.say('It sleeps for now. When the shards have been through the Dawnforge, it will wake.', '');
}

/** A mirror in the Lens Room: turned the right way it holds the light, the wrong way it wakes something. */
async function mirror(c: Ctx, f: string, right: 'up' | 'left' | 'right') {
  if (has(c, f)) {
    await c.say('The mirror holds the forge light, steady and gold.', '');
    return;
  }
  await c.say('A tall mirror on a turning foot. A thin beam of forge light falls on it and goes nowhere.', '');
  const ways = ['up', 'left', 'right'] as const;
  const pick = await c.choose(['Turn it up', 'Turn it left', 'Turn it right', 'Leave it'], 'The mirror');
  if (pick < 0 || pick > 2) return;
  if (ways[pick] !== right) {
    c.shake();
    await c.say('The beam strikes bare wall. The glass there ripples, and something climbs out of it!', '');
    await c.battle('mirror_wake', { tide: DUSK });
    return;
  }
  flag(c, f);
  c.sfx('holy');
  c.refresh();
  await c.say('The beam leaps from the mirror to the great lens.', '');
  if (['mirror_a', 'mirror_b', 'mirror_c'].every((x) => has(c, x))) {
    flag(c, 'lens_open');
    c.shake();
    c.sfx('door');
    c.refresh();
    await c.say('Three beams meet in the lens and burn white. The gate in the north wall slides open.', '');
  }
}

async function pumpBellows(c: Ctx, f: string) {
  if (has(c, f)) {
    await c.say('The bellows breathe in and out by themselves now, slow as a sleeping giant.', '');
    return;
  }
  flag(c, f);
  c.shake();
  c.sfx('door');
  c.refresh();
  await c.say('Four pairs of hands, one great handle. The bellows take a breath, the first in three hundred years.', '');
  if (has(c, 'bellows_a') && has(c, 'bellows_b')) {
    flag(c, 'bellows_open');
    c.shake();
    c.refresh();
    await c.say('Both bellows are breathing. The gate at the top of the hall lifts in the hot wind.', '');
  } else await c.say('One gauge on the gate swings to gold. The other still points to cold.', '');
}

/** Water off the island's south beach. */
const MOORING = { x: ISLE_AT.x + 10, y: ISLE_AT.y + 12 };

export const CH7: Record<string, (c: Ctx) => Promise<void>> = {
  // ------------------------------------------------------------ Lanternrest: the mist parts
  async ch7Begin(c) {
    if (has(c, 'ch7_start') || !ch7Open(c.st)) return;
    flag(c, 'ch7_start');
    await c.say('Here is the page. "On the Kiln Isle, where the sea is warm, the Keepers built the Dawnforge, and in it they made the sun a heart."', 'Warden Ysolde');
    await c.say('There is no Kiln Isle. I\'ve seen every chart from Port Wyn to the ice.', 'Vex');
    await c.say('It is not on the charts. The Keepers wrapped it in mist, so that nobody would find it by looking. Only by carrying.', 'Warden Ysolde');
    c.sfx('holy');
    c.flash(0xd0fff0);
    await c.say('The Frost Shard and the Tide Shard begin to ring, one high, one low. Both are pulling the same way: north and east, out to sea.', '');
    await c.say('...Found it.', 'Lyra');
    flag(c, 'isle_shown');
    // a ship moored where the island rises would be stranded on land
    const at = c.st.ship;
    if (at && (ISLE[at.y - ISLE_AT.y]?.[at.x - ISLE_AT.x] ?? '~') !== '~') c.st.ship = { ...MOORING };
    c.refresh();
    await c.say('Far out on the black water, a bank of mist that has stood for three hundred years comes apart like wet paper.', '');
    await c.say('Two shards, against his three. He\'ll come for these as well.', 'Tobin');
    await c.say('Then we get there first. We take Bram\'s ship, we find this forge, and we make them into something he can\'t take.', 'Kael');
    await c.say('Chapter 7: The Dawnforge. Sail to the island in the north-east of the map, east of Windspire Tower and north of the Duskmoor.', '');
  },

  // ------------------------------------------------------------ Cullet
  async culletArrive(c) {
    flag(c, 'cullet_met');
    await c.say('Trees of coloured glass, ringing in the wind. Under them is a village, with a great stone kiln standing cold in the middle of the square.', '');
    await c.say('People! Off a boat! Real ones! Ansa! ANSA! The mist\'s gone and there\'s PEOPLE!', 'Glassblower\'s Boy');
    await c.say('So much for a quiet entrance.', 'Vex');
    await c.say('Ansa keeps the forge. The big hall, up at the top of the square. She\'ll have heard. Everyone\'s heard.', 'Gatekeeper');
  },
  async cuGate(c) {
    if (has(c, 'chapter7_done')) await c.say('The mountain\'s lit! My gran used to say it would be, one day, and we all said yes, Gran.', 'Gatekeeper');
    else if (has(c, 'reforged')) await c.say('Mount Kiln stands north, up the middle road. Nobody\'s been inside since the Keepers. Nobody who came out, I mean.', 'Gatekeeper');
    else await c.say('Slagdeep\'s in the west of the island. The Mirror Caverns are north-east. Neither one\'s a place for a picnic.', 'Gatekeeper');
  },
  async cuFerry(c) {
    await c.say('Lost your ship? The current round here carries everything off. I can row out and bring her round to the south beach.', 'Ferrywoman');
    if (!(await c.ask('Have the ship brought to the south beach?', 'Ferrywoman'))) return;
    c.st.ship = { ...MOORING };
    await c.say('Done. She\'s on the beach due south of the village. Mind the crabs.', 'Ferrywoman');
  },
  async cuBoy(c) {
    if (has(c, 'heart_lyra')) {
      await c.say('It stopped singing! Did you catch it? Did it burn? Can I see the staff? Can I HOLD the staff?', 'Glassblower\'s Boy');
      return;
    }
    if (!has(c, 'met_ansa')) {
      await c.say('Ansa\'s in the big hall! She\'s grumpy but it\'s only because the kiln\'s out!', 'Glassblower\'s Boy');
      return;
    }
    if (!has(c, 'spark_quest')) {
      flag(c, 'spark_quest');
      await c.say('A star fell down! The night the sky cracked! It\'s in the big hole in the east, and at night it sings.', 'Glassblower\'s Boy');
      await c.say('Stars don\'t sing.', 'Tobin');
      await c.say('This one does. It sings a NAME. It goes "Lyra, Lyra", over and over.', 'Glassblower\'s Boy');
      await c.say('...Say that again?', 'Lyra');
      return;
    }
    await c.say('It\'s in the crater, right over in the east! Don\'t look straight at it!', 'Glassblower\'s Boy');
  },
  async cuBlower(c) {
    if (has(c, 'reforged') && !has(c, 'queen_rumour')) {
      flag(c, 'queen_rumour');
      await c.say('You\'ll have seen the Mirror Caverns, north-east? My gran sold a looking glass to a lady in there. There\'s nobody living in there. She came home without her reflection, and she never did get it back.', 'Glassblower');
      await c.say('It\'s not on the board. Nobody will put their name to it. But if you\'re the sort of people who go and look...', 'Glassblower');
    } else if (has(c, 'reforged')) await c.say('Feel that? That\'s heat! I\'ve got a whole notebook of ideas and the kiln is LIT!', 'Glassblower');
    else await c.say('The kiln went out the night the sun did. You can light a fire in it, but it won\'t take. It\'s like it\'s holding its breath.', 'Glassblower');
  },
  async cuWoman(c) {
    if (has(c, 'heart_tobin')) await c.say('My father sat up this morning and asked for eggs. Eggs! I cried so hard I burned them.', 'Villager');
    else await c.say('Half the village has the glasslung cough. Brannoc sits up with them every night. Who sits up with Brannoc?', 'Villager');
  },
  async cuPatient(c) {
    if (has(c, 'heart_tobin')) await c.say('Best night\'s sleep I\'ve had in a month. Not a voice to be heard.', 'Patient');
    else await c.say('...They sing, you know. Up at the Quiet House. They\'re counting us...', 'Patient');
  },
  async coldKiln(c) {
    if (has(c, 'reforged')) await c.say('The great kiln roars softly to itself. Everybody in Cullet has found a reason to stand near it.', '');
    else await c.say('A kiln as big as a house, and stone cold. Someone has left a small bunch of glass flowers in its mouth.', '');
  },
  async culletInn(c) {
    await c.inn(60, 'Innkeeper');
  },
  async culletGrocer(c) {
    await c.say('Rime flasks, for the hot places. Antidotes, for the cough. Everything else is for the things with teeth.', 'Grocer Oda');
    await c.shop('culletItems', 'Grocer Oda');
  },
  async culletBoard(c) {
    await bountyBoard(c, 'cullet');
  },
  async ansa(c) {
    if (!has(c, 'met_ansa')) {
      flag(c, 'met_ansa');
      await c.say('Shut the door, you\'re letting the cold in. ...That was a joke. It\'s all cold. The whole island\'s cold.', 'Ansa');
      await c.say('She is broad and soot-black to the elbows, and she is staring at the light under Kael\'s and Lyra\'s coats.', '');
      await c.say('Two of them. I never thought I\'d see one. My mother kept this hall, and hers, back to the Keepers. All to look after a forge that nobody\'s used.', 'Ansa');
      await c.say('There were five. Morvane has the other three.', 'Kael');
      await c.say('Has he? He has three bits of glass. Tell me, girl, when he took yours, did it stop singing?', 'Ansa');
      await c.say('...No. I thought I was imagining it. It\'s quieter. But I can still hear it.', 'Lyra');
      await c.say('A shard leaves its light in whoever carries it. That can\'t be stolen. You\'ve been walking about with the best part of them all along. The glass, I can make again.', 'Ansa');
      await c.say('Except that my kiln is dead. It needs the First Flame, and that burns at the bottom of Slagdeep, in the west of the island. Something\'s sitting on it. Has been since the sky cracked.', 'Ansa');
      await c.say('Let me guess. Something big.', 'Vex');
      await c.say('It was a slag heap. Now it\'s a slag heap with opinions. When it wells up, throw ice at it. Hot glass hates a cold shock. Here.', 'Ansa');
      await give(c, 'rimeflask', 5);
      await c.say('And look about the village, when you have a moment. We\'re all of us needing a hand. I think some of you may need it too.', 'Ansa');
      return;
    }
    if (has(c, 'flame_taken') && !has(c, 'reforged')) return CH7.recast(c);
    if (has(c, 'chapter7_done')) {
      await c.say('Five shards, and every one of them awake. My grandmother would have liked you. She didn\'t like anyone.', 'Ansa');
      await SCRIPTS.ch8Ready?.(c);
      return;
    }
    if (has(c, 'reforged')) {
      await c.say('Mount Kiln, up the middle road. Wake both bellows or the gate won\'t lift. And keep the First Flame dry.', 'Ansa');
      return;
    }
    await c.say('The First Flame, at the bottom of Slagdeep. West of here, in the rock. Take ice.', 'Ansa');
  },
  async recast(c) {
    await c.say('Oh. Oh, look at you, you little beauty. No, not you, lad. The fire.', 'Ansa');
    flag(c, 'reforged');
    c.sfx('holy');
    c.flash(0xffc070);
    c.shake();
    c.refresh();
    await c.say('She tips the flame into the kiln. For a breath, nothing. Then every window in Cullet turns gold.', '');
    await c.say('Now. Hands in the light, all four of you. Think about the day you first held them.', 'Ansa');
    await c.say('A cave under green moss. A tower in a storm. A mine with no bottom.', '');
    const back = recastShards(c.st);
    c.sfx('chest');
    c.flash(0xffffff);
    c.refresh();
    if (back.length) await c.say(`${back.map((id) => SHARDS[id].name).join(', ')}: recast in new glass, with everything they had learned!`, '');
    await c.say('You can choose who carries which from Shards in the menu. One of them will have to wait in the bag.', '');
    await c.say('Somewhere a long way south-west, I do believe a lord in a tall hat has just had three stones go dark in his hand.', 'Ansa');
    await c.say('I\'d pay to see his face.', 'Vex');
    await c.say('He\'ll know where we are, then.', 'Tobin');
    await c.say('He will. So don\'t dawdle. New glass is weak glass. It wants tempering, and only the Dawnforge burns that hot. It\'s inside Mount Kiln, north, up the middle road. The door will know the flame.', 'Ansa');
  },

  // ------------------------------------------------------------ Slagdeep
  async slagEnter(c) {
    flag(c, 'slag_seen');
    await c.say('The heat comes up like a hand. Rivers of old slag crawl through the dark, and the glassblowers\' walkways end where the rivers begin.', '');
    await c.say('They must have had some way to cool it. Look for a lever.', 'Lyra');
    await c.say('There\'s always a lever.', 'Tobin');
  },
  async slagLeverA(c) {
    await lever(c, 'slag_a', 'part of the west channel sets hard and black');
  },
  async slagLeverB(c) {
    await lever(c, 'slag_b', 'the channel in the upper gallery sets hard');
  },
  async slagLeverC(c) {
    await lever(c, 'slag_c', 'the channel in the lower gallery sets hard');
  },
  async slagfather(c) {
    if (has(c, 'beat_slagfather')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('The slag heap in front of the hearth opens two white eyes.', '');
    await c.say('WARM. MINE. ALL THE WARM IS MINE.', 'The Slagfather');
    await c.say('Opinions. She did say.', 'Vex');
    await c.say('When it wells up, hit it with ice! Any ice!', 'Lyra');
    const r = await c.battle('boss_slagfather', { music: 'boss', noRun: true, tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_slagfather');
    c.refresh();
    await c.say('The Slagfather settles, sighs, and is only a heap of stone again. Behind it something small and very bright is burning.', '');
  },
  async firstHearth(c) {
    if (!has(c, 'beat_slagfather')) {
      await c.say('A hearth cut into the rock, older than the cave. A tiny flame burns in it, without wood.', '');
      return;
    }
    if (has(c, 'flame_taken')) {
      await c.say('The First Hearth. The stone is still warm.', '');
      return;
    }
    flag(c, 'flame_taken');
    c.sfx('holy');
    c.flash(0xffe0a0);
    await c.say('The First Flame climbs into Lyra\'s hands as if it knew them, and sits there like a tame bird.', '');
    await give(c, 'firstflame');
    await c.say('It isn\'t burning you.', 'Tobin');
    await c.say('No. It never has. Fire, I mean. Isn\'t that odd? I never thought it was odd.', 'Lyra');
    await c.say('Back to Ansa, before somebody else decides it\'s theirs.', 'Kael');
  },

  // ------------------------------------------------------------ the world map's closed doors
  async kilnShut(c) {
    await c.say('A door as tall as a ship\'s mast, set in the side of the mountain. It is shut, and cold, and has no handle. Ansa in Cullet might know more.', '');
  },
  async quietShut(c) {
    await c.say('A grey house behind a grey wall. Every shutter is closed. Somebody inside is singing, very softly. It might be wise to ask in Cullet first.', '');
  },
  async coveShut(c) {
    await c.say('A path down to a hidden cove, and a rope across it with a sign: BLACK GULLS. KEEP OUT. Someone at the inn in Cullet may know more.', '');
  },

  // ------------------------------------------------------------ the Dawnforge
  async forgeEnter(c) {
    flag(c, 'forge_seen');
    await c.say('The First Flame leans toward the door like a dog that knows the way home, and the door opens.', '');
    await c.say('A hall built for giants. Two bellows the size of barns, and beyond them a gate with two gauges, both pointing to cold.', '');
    await c.say('Three hundred years, and there isn\'t a speck of dust.', 'Lyra');
    await c.say('Then something\'s been cleaning. I don\'t love that.', 'Vex');
  },
  async bellowsA(c) {
    await pumpBellows(c, 'bellows_a');
  },
  async bellowsB(c) {
    await pumpBellows(c, 'bellows_b');
  },
  async twins(c) {
    if (has(c, 'beat_twins')) return;
    c.shake();
    await c.say('Two iron figures step away from the anvils. One is cold and square. The other is mostly fire.', '');
    await c.say('NO WORK ORDER.', 'Flint');
    await c.say('No work order! No work order! Out! Out!', 'Tinder');
    await c.say('They light each other. If one falls and the other\'s still up...', 'Tobin');
    await c.say('Then we drop them together. Watch their strength and keep it even.', 'Kael');
    const r = await c.battle('boss_twins', { music: 'boss', noRun: true, tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_twins');
    c.refresh();
    await c.say('The brothers sit down back to back, and the light goes out of both at the same moment. The gate behind them opens.', '');
    await c.say('I feel a bit bad about that.', 'Tobin');
  },
  async keeperA(c) {
    await c.say('A stone Keeper, one hand raised. "The first mirror, in the north-west, looks to where the day begins."', '');
    await c.say('The day begins in the east. On the map, that\'s right.', 'Kael');
  },
  async keeperB(c) {
    await c.say('A stone Keeper, eyes closed. "The second mirror, in the north-east, looks to where the day lies down."', '');
    await c.say('West, then. Left.', 'Lyra');
  },
  async keeperC(c) {
    await c.say('A stone Keeper with its head tipped back. "The third mirror, in the middle, looks at neither. It looks for me."', '');
    await c.say('It\'s looking up. The statue, I mean. Straight up.', 'Vex');
  },
  async mirrorA(c) {
    await mirror(c, 'mirror_a', 'right');
  },
  async mirrorB(c) {
    await mirror(c, 'mirror_b', 'left');
  },
  async mirrorC(c) {
    await mirror(c, 'mirror_c', 'up');
  },
  async glasswyrm(c) {
    if (has(c, 'beat_glasswyrm')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('What looked like a wall of glass behind the forge turns its head.', '');
    await c.say('It is beautiful. It has slept against the cold forge for three hundred years, and it has swallowed every reflection that ever fell on it.', '');
    await c.say('It\'s guarding the forge.', 'Tobin');
    await c.say('It\'s guarding the warm place it sleeps in. I know the feeling. Sorry, big fellow.', 'Vex');
    await c.say('That shell won\'t hold for ever. Lots of quick hits, then everything we have when it cracks!', 'Kael');
    await c.say('And if its scales turn to mirrors, no spells. They\'d come straight back at us.', 'Lyra');
    const r = await c.battle('boss_glasswyrm', { music: 'forgewyrm', noRun: true, tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_glasswyrm');
    c.refresh();
    await c.say('The Glasswyrm rings once, from end to end, like a bell, and falls into ten thousand bright pieces. The forge stands clear.', '');
  },
  async dawnforge(c) {
    if (!has(c, 'beat_glasswyrm')) {
      await c.say('An anvil and two furnaces, all of one piece with the mountain. This is the place.', '');
      return;
    }
    if (has(c, 'shards_tier2')) {
      await c.say('The Dawnforge burns, white and quiet. It feels like standing in a doorway in the early morning.', '');
      if (!has(c, 'chapter7_done')) await CH7.ch7End(c);
      return;
    }
    await c.say('Lyra tips the First Flame onto the anvil. It does not go out. It goes in.', '');
    c.music(null);
    c.shake();
    await c.wait(500);
    c.sfx('holy');
    c.flash(0xffffff);
    flag(c, 'shards_tier2');
    if ((c.st.inv.firstflame ?? 0) > 0) addItem(c.st, 'firstflame', -1);
    raiseShards(c.st);
    c.refresh();
    c.music('dawnforge');
    await c.say('One by one the five shards go into the light, and one by one they come out again: clear, heavy, and brighter than they went in.', '');
    c.sfx('levelup');
    await c.say('The shards are reforged! Every shard\'s path runs on to tier 2: a second skill, a mastery, and a greater Shard Art.', '');
    await c.say('New Shard Points open the new nodes. See them from Shards in the menu, under "See tier 2".', '');
    const awake = c.st.party.filter((h) => h.heart).map((h) => CLASSES[h.id].hero);
    if (awake.length) await c.say(`The gifts that slept in ${awake.join(' and ')} wake, warm as a hand.`, '');
    if (awake.length < 4) await c.say('The last node belongs to the hero, not the shard. Each of you has something on this island to settle before it will open.', '');
    healAll(c.st);
    await CH7.ch7End(c);
  },
  async ch7End(c) {
    if (has(c, 'chapter7_done')) return;
    flag(c, 'chapter7_done');
    await c.say('Listen.', 'Lyra');
    await c.say('They hold their breath. The shards are ringing, all five, one chord. And from very far away, very far down, something answers. It is not a friendly sound.', '');
    await c.say('What was that?', 'Tobin');
    await c.say('The Keepers sealed something, when they made the Dawnshard. That\'s what a heart of the sun is for. And I think it just heard us.', 'Lyra');
    await c.say('And Morvane?', 'Vex');
    await c.say('He has a door he wants to open, and we have just made the key. He won\'t send anyone this time. He\'ll wait.', 'Kael');
    await c.say('Then we don\'t keep him waiting long.', 'Kael');
    await chapterDone(c, 7);
    await c.say('The island is yours to explore. Talk to Ansa in Cullet when you are ready for what comes next.', '');
  },

  // ------------------------------------------------------------ the Mirror Caverns (optional)
  async mirrorEnter(c) {
    flag(c, 'mirror_seen');
    flag(c, 'queen_rumour');
    await c.say('Mirrors, grown out of the rock like frost. A hundred parties of four look back.', '');
    await c.say('One of me just waved.', 'Vex');
    await c.say('Did you wave?', 'Tobin');
    await c.say('No.', 'Vex');
  },
  async mirrorqueen(c) {
    if (has(c, 'beat_mirrorqueen')) return;
    c.face('player', 'up');
    await c.say('She has no face. She has all of theirs, one after another, and she is trying to decide which she likes best.', '');
    await c.say('Stay. I will be so good at being you.', 'The Mirror Queen');
    await c.say('Watch her hands. If she raises the knives, don\'t swing. If she turns to glass, don\'t cast.', 'Kael');
    const r = await c.battle('boss_mirrorqueen', { music: 'boss', tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_mirrorqueen');
    c.refresh();
    await c.say('She breaks along every line at once. In each piece, for a moment, somebody looks relieved.', '');
  },
  async huntFolly(c) {
    await hunt(c, 'gaffersfolly', 'A jar as big as a cottage hops round to face you. Something inside it knocks.', 'There\'s a crack in it already. And every time it hops, the crack gets longer.', 'Kael');
  },
  async huntMagpie(c) {
    await hunt(c, 'magpie', 'It is wearing a church bell as a hat. It looks at your sword and visibly wants it.', 'It keeps looking over its shoulder. And up at the clouds. Something up there worries it.', 'Vex');
  },
  async huntBellows(c) {
    await hunt(c, 'oldbellows', 'The boar breathes out, and the grass catches fire. There is a chimney on its back.', 'It\'s jumpy, for something that size. Look at its ears go when the thunder rolls.', 'Lyra');
  },

  // ------------------------------------------------------------ Kael: his father's sword
  async culletSmith(c) {
    if (has(c, 'met_ansa') && !has(c, 'oath_quest')) {
      flag(c, 'oath_quest');
      c.refresh();
      await c.say('Wait. That mark on your hilt, the sun in a ring. Where did you get that?', 'Smith Ingrith');
      await c.say('It was my father\'s. Ser Aldric.', 'Kael');
      await c.say('Ser Aldric! He ordered a sword from my mother. Twenty years ago. The best she ever made. He never came back for it.', 'Smith Ingrith');
      await c.say('...He never came back for a lot of things.', 'Kael');
      await c.say('He swore his oath for it in the Mirror Caverns, in front of the old glass. That\'s how it\'s done here. The glass keeps the oath, and it keeps the sword, until someone comes to answer for it.', 'Smith Ingrith');
      await c.say('It\'s the first hall of the caverns, the locked gate on the left. I\'ll send word to have it opened. Go alone to the glass. It won\'t talk to a crowd.', 'Smith Ingrith');
    }
    if (has(c, 'heart_kael')) await c.say('So that\'s what it looks like in someone\'s hand. Mother would have said you\'re holding it too tightly.', 'Smith Ingrith');
    else await c.say('Clearglass. Harder than steel, and you can see your mistakes coming.', 'Smith Ingrith');
    await c.shop('culletSmith', 'Smith Ingrith');
  },
  async oathGate(c) {
    if (has(c, 'oath_quest')) return;
    await c.say('A locked gate with a sun in a ring worked into the bars. Kael looks at it for a long time. Someone in Cullet must have the key: the smith, perhaps.', '');
  },
  async oathMirror(c) {
    if (has(c, 'heart_kael')) {
      await c.say('Only Kael looks back out of the glass now. He looks a little taller.', '');
      return;
    }
    if (has(c, 'oath_woken')) return CH7.oathglass(c);
    flag(c, 'oath_woken');
    await c.say('We\'ll be right outside. Shout if it bites.', 'Vex');
    await c.say('Kael stands in front of the old glass alone. The man in the mirror is not him. He is older. He has the same jaw.', '');
    c.sfx('holy');
    c.flash(0xd0e0ff);
    c.refresh();
    await c.say('The reflection steps out over the frame, and draws a sword.', '');
    await CH7.oathglass(c);
  },
  async oathglass(c) {
    if (has(c, 'heart_kael')) return;
    if (!(await c.ask('Kael will face this alone. When the reflection lowers its blade, Defend and don\'t strike. Begin the duel?', ''))) return;
    await c.say('Whose oath do you answer for?', 'Reflection of Ser Aldric');
    await c.say('Yours. Somebody has to.', 'Kael');
    // the duel is Kael's alone: the others wait outside, and come back however it ends
    const all = c.st.party;
    const kael = all.find((h) => h.id === 'kael')!;
    c.st.party = [kael];
    let r: 'win' | 'lose' | 'escape';
    try {
      r = await c.battle('boss_oathglass', { music: 'boss', noRun: true, loseOk: true, tide: 0 });
    } finally {
      c.st.party = all;
    }
    c.refresh();
    if (r !== 'win') {
      await c.say('Get up. You swing before you look. So did I. Come back when you\'ve got your breath.', 'Reflection of Ser Aldric');
      await c.say('Kael! You\'re bleeding. Sit. Sit down. Let me look.', 'Tobin');
      return;
    }
    await c.say('There. You waited. I never learned to do that.', 'Reflection of Ser Aldric');
    await c.say('Why didn\'t you come home?', 'Kael');
    await c.say('I am only what he swore, boy, not what he did. He swore to stand in front of people who couldn\'t stand for themselves. I expect he was standing in front of someone.', 'Reflection of Ser Aldric');
    await c.say('The reflection turns the sword round and offers him the hilt. Then there is only glass, and the sword is real.', '');
    await give(c, 'aldricsoath');
    await heart(c, 'kael');
    c.refresh();
    await c.say('You all right?', 'Lyra');
    await c.say('No. Yes. Ask me at the next fire.', 'Kael');
  },

  // ------------------------------------------------------------ Lyra: the Fallen Spark
  async fallenSpark(c) {
    if (has(c, 'beat_fallenspark')) return;
    flag(c, 'spark_quest');
    c.face('player', 'up');
    await c.say('It hangs a hand\'s breadth over the scorched ground, too bright to look at: a piece of a star. And it is singing.', '');
    await c.say('Lyra. Lyra. Lyra.', 'The Fallen Spark');
    await c.say('How do you know my name?', 'Lyra');
    await c.say('KNOW? I was there when it was given to you. We all were. You were so small, and so loud.', 'The Fallen Spark');
    await c.say('Who was? Where? WHO ARE YOU?', 'Lyra');
    if (!(await c.ask('The star flares, wild with grief or joy. It will not calm by itself. Face it?', ''))) return;
    await c.say('Its colour keeps changing. Whatever it is, hit it with the opposite!', 'Tobin');
    const r = await c.battle('boss_fallenspark', { music: 'boss', tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_fallenspark');
    c.refresh();
    await c.say('The light folds down, small and calm, until it would fit in a cupped hand.', '');
    await c.say('Better. Thank you. It is hard to be a star on the ground. You must find that too.', 'The Fallen Spark');
    await c.say('I\'m not... I\'m from Brindle. I was left in a basket.', 'Lyra');
    await c.say('Yes. We chose the doorstep with the kindest light. Ask me the rest when the sky is mended, little one. I will be up there. I would like you to look up.', 'The Fallen Spark');
    await c.say('It goes into her old staff like a breath, and the wood turns white and gold.', '');
    await give(c, 'firstspark');
    await heart(c, 'lyra');
    await c.say('Lyra? What did it mean, "the rest"?', 'Tobin');
    await c.say('I don\'t know. I\'m not sure I want to. ...I\'m going to look up a lot, though.', 'Lyra');
  },

  // ------------------------------------------------------------ Tobin: the Quiet House
  async brannoc(c) {
    if (has(c, 'beat_palechoir') && !has(c, 'heart_tobin')) {
      await c.say('They\'re breathing. All of them, all at once, about an hour ago. I thought I had fallen asleep. I thought I was dreaming it.', 'Healer Brannoc');
      await c.say('They aren\'t being sung to any more.', 'Tobin');
      await c.say('You went up there? You? You walked in here shaking like a leaf.', 'Healer Brannoc');
      await c.say('I shook the whole time. I just... kept walking. I think that might be all it is.', 'Tobin');
      await c.say('It is. It\'s all it ever is. My teacher gave me this and I never once felt I\'d earned it. You have. Take it.', 'Healer Brannoc');
      await give(c, 'mercy');
      await heart(c, 'tobin');
      return;
    }
    if (has(c, 'heart_tobin')) {
      await c.say('Eleven patients, eleven breakfasts. I had forgotten there was such a thing as a boring morning.', 'Healer Brannoc');
      return;
    }
    if (!has(c, 'met_ansa')) {
      await c.say('Quietly, please. They have only just gone off to sleep.', 'Healer Brannoc');
      return;
    }
    if (!has(c, 'quiet_quest')) {
      flag(c, 'quiet_quest');
      await c.say('You\'re a healer. Oh, thank the light. Look at this. Tell me I\'m not mad.', 'Healer Brannoc');
      await c.say('Glasslung. I\'ve read about it. It\'s bad, but people get over... why aren\'t they getting over it?', 'Tobin');
      await c.say('I took the worst ones up to the Quiet House, in the south-west, where the air is clean. They died in one night. Every one. And now something up there sings their names, and mine down here grow weaker each time.', 'Healer Brannoc');
      await c.say('I should go. I\'ve stood at the gate four times. I can\'t make my hand lift the latch.', 'Healer Brannoc');
      await c.say('...No. I know. I know exactly. Stay with them. I\'ll go.', 'Tobin');
      await c.say('If it sings at you, you\'ll feel a count begin. Purify stops it. So does a plain antidote. Don\'t let it reach nought.', 'Healer Brannoc');
      await give(c, 'antidote', 5);
      return;
    }
    await c.say('The Quiet House, in the south-west of the island. If you feel a count, cure it. Purify, or an antidote.', 'Healer Brannoc');
  },
  async paleChoir(c) {
    if (has(c, 'beat_palechoir')) return;
    c.face('player', 'up');
    await c.say('Grey figures stand round the last bed, with their mouths open, singing one long note. They have no eyes, only sorrow.', '');
    await c.say('Tobin. Saint\'s boy. Come and be quiet with us.', 'The Pale Choir');
    await c.say('Kael, I\'d like to go first this time. If that\'s all right.', 'Tobin');
    await c.say('...Go on. I\'m right behind you.', 'Kael');
    await c.say('You were frightened, and nobody came. I\'m so sorry. I\'m here now. You can stop.', 'Tobin');
    await c.say('If you feel a count begin, tell me! Purify stops it, or an antidote.', 'Tobin');
    const r = await c.battle('boss_palechoir', { music: 'boss', tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_palechoir');
    c.refresh();
    await c.say('The note breaks, and becomes people sighing. One by one they lie down in the empty beds, and are gone.', '');
    await c.say('Tobin goes round and closes every shutter that was open, and opens every shutter that was closed.', '');
    await c.say('Brannoc will want to know.', 'Tobin');
  },
  async quietAltar(c) {
    if (has(c, 'beat_palechoir')) await c.say('A small altar. Somebody has set eleven candles on it. They are all lit.', '');
    else await c.say('A small altar with a row of candles, all cold.', '');
  },

  // ------------------------------------------------------------ Vex: the Blackwater
  async ravel(c) {
    if (has(c, 'beat_nettle') && !has(c, 'heart_vex')) {
      await c.say('Forty-one. I counted them off the gangplank. Forty-one people, Vex.', 'Ravel');
      await c.say('Don\'t look at me like that. I was in the area.', 'Vex');
      await c.say('You said that the first time, too. I was six. You had a cut lip, and you gave me your coat.', 'Ravel');
      await c.say('...I wondered where that coat went.', 'Vex');
      await c.say('We took this off Nettle\'s wall. It\'s made of the sail of the first ship you ever robbed them of. It\'s yours. It always should have been.', 'Ravel');
      await give(c, 'blacksail');
      await heart(c, 'vex');
      return;
    }
    if (has(c, 'heart_vex')) {
      await c.say('First time I ever slept in an inn without a chair against the door. Buy you a drink?', 'Ravel');
      return;
    }
    if (!has(c, 'met_ansa')) {
      await c.say('A hooded stranger looks at Vex, starts to speak, and thinks better of it. "Later. When you\'ve seen Ansa."', '');
      return;
    }
    if (!has(c, 'cove7_quest')) {
      flag(c, 'cove7_quest');
      await c.say('You don\'t remember me. That\'s all right. There was a crate, on the Port Wyn docks. You were supposed to carry it.', 'Ravel');
      await c.say('...You were in it.', 'Vex');
      await c.say('Me and my brothers. You opened it, and you ran, and they\'ve been after you ever since. I never got to say thank you.', 'Ravel');
      await c.say('The one who nailed that crate shut is here. Quartermaster Nettle. The Blackwater\'s in the cove in the south, loading. People who fled the dark. He told them he was taking them somewhere safe.', 'Ravel');
      await c.say('Vex is not smiling. It is surprising how much that changes the face.', '');
      await c.say('Four watchmen on the beach, with lanterns. Stay out of the light, go round behind their backs, and you could be aboard before Nettle knows it.', 'Ravel');
      await c.say('And if they see us?', 'Kael');
      await c.say('Then it\'s loud. I can do loud.', 'Vex');
      return;
    }
    await c.say('Blackwater Cove, on the south shore. Keep off the lit sand and walk behind the watchmen.', 'Ravel');
  },
  async coveArrive(c) {
    flag(c, 'cove7_seen');
    await c.say('A black ship at the end of a short pier. Four watchmen, each with a lantern, each looking one way and bored of it.', '');
    await c.say('Step by step. Tap a short way at a time and keep off the yellow sand. The sand behind them is as good as a wall.', 'Vex');
  },
  async coveSeen(c) {
    if (has(c, 'cove_clear')) return;
    flag(c, 'cove7_caught');
    c.shake();
    await c.say('Oi! Who\'s that in the light? GULLS! TO ME!', 'Watchman');
    await c.say('Loud it is.', 'Vex');
    const r = await c.battle('cove_watch', { tide: DUSK });
    if (r !== 'win') {
      if (r === 'escape') await c.warp('isle_cove', 12, 12, 'up');
      return;
    }
    flag(c, 'cove_clear');
    c.refresh();
    await c.say('The last lantern goes out in the sand. Nobody else is watching the beach, but the whole ship must have heard.', '');
  },
  async nettle(c) {
    if (has(c, 'beat_nettle')) return;
    c.face('player', 'up');
    const quiet = !has(c, 'cove7_caught');
    if (quiet) {
      await c.say('He is at his desk with his back to you, humming, writing names in a column marked CARGO.', '');
      await c.say('Page nine, isn\'t it? It\'s always page nine.', 'Vex');
      await c.say('The pen stops.', '');
    } else await c.say('He is waiting, with his boots on the desk and a pistol in each hand.', '');
    await c.say('Little Vex. You cost me a crate. Do you know what a crate was worth, that year?', 'Quartermaster Nettle');
    await c.say('Yes. Three. The oldest was six. Turn round, Nettle.', 'Vex');
    const r = await c.battle('boss_nettle', { music: 'boss', noRun: true, tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_nettle');
    flag(c, 'cove_clear');
    c.refresh();
    await c.say('Vex finds the ledger, and turns to page nine, and laughs, once. Nettle has copied it out again. This time the whole book goes into the lamp, not just the page.', '');
    if (quiet) {
      await c.say('Nettle never had time to lock his strongbox.', '');
      c.st.gold += 5000;
      await c.say('Found 5000 gold!', '');
      await give(c, 'elixir', 2);
    }
    await c.say('Below the deck, someone is knocking. A lot of someones.', '');
    await c.say('It\'s all right! You can come out! It\'s... it\'s all right.', 'Vex');
    await c.say('Ravel ought to be told. At the inn.', 'Lyra');
  },
};
