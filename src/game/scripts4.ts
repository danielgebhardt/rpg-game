/**
 * Chapter 4: the Dusk Shard. Marra's key opens Hollow Mine under the black glass ridge; the party
 * fights down through four floors to Ser Grimmald, who carries the Dusk Shard; the north shaft comes
 * out on the Duskmoor and Greyfen; and Lord Morvane takes the shard at the gate of Duskhold.
 * Flags, in story order: mine_key > mine_entered > mine_lever_a/b/c, beat_rockworm > beat_grimmald >
 * dusk_found > met_greyfen > met_reeve > dusk_taken > chapter4_done (+ duskroad_open).
 * Side content: Gullsnest Cove (cove_quest > beat_merrow > vex_debt_paid), Deep Hollow
 * (beat_gloamheart), Maud's locket (maud_told), the Greyfen bounty board. Campfires hold the Bond talks.
 */
import { CLASSES } from '../data/classes';
import { PAIRS, TALKS, artGrowth, bondFlag, talkLines, talksOpen, type BondTalk } from '../data/bonds';
import { ITEMS } from '../data/items';
import { MAPS } from '../data/maps';
import { SKILLS } from '../data/skills';
import { attune, addItem, hasFlag, healAll, homeSlot, loadGame, MANUAL_SLOTS, saveGame, setFlag, slotName, wouldLose, type ManualSlot } from './state';
import { attuneScene } from './attunescene';
import type { Ctx } from './scripts';
import { bountyBoard, hunt } from './scripts3';
import { CH5, ch5Open } from './scripts5';
import { switchScene } from './scripts6';
import { awayNames } from './split';
import { chapterDone } from './chapterend';

const has = (c: Ctx, f: string) => hasFlag(c.st, f);
const flag = (c: Ctx, f: string) => setFlag(c.st, f);
const inParty = (c: Ctx, id: string) => c.st.party.some((h) => h.id === id);

async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

/** One campfire talk: the lines, then the bond grows (and the pair learns their Dawn Art, or it gets stronger). */
async function talk(c: Ctx, t: BondTalk) {
  for (const [who, text] of talkLines(c.st, t)) await c.say(text, who);
  flag(c, bondFlag(t.pair, t.rank));
  c.sfx('levelup');
  const names = t.pair.map((id) => CLASSES[id].hero).join(' and ');
  await c.say(`${names} grew closer.`, '');
  const art = PAIRS.find((p) => p.pair[0] === t.pair[0] && p.pair[1] === t.pair[1])?.art;
  if (t.rank === 1 && art) {
    c.flash(0xffe0a0);
    await c.say(`They learned the Dawn Art ${SKILLS[art].name}!`, '');
    if (!has(c, 'tut_dawnart')) {
      flag(c, 'tut_dawnart');
      await c.say('A Dawn Art is a move two heroes make together. It shows in both heroes\' Skills, and can be used while the Dawn Tide is at Dawn.', '');
      await c.say('Both heroes pay the MP, and the Art uses up the Tide, like a Shard Art. After the first time in a battle, it takes both their turns.', '');
    }
  } else if (art) {
    c.flash(0xffe0a0);
    for (const line of artGrowth(art, t.rank)) await c.say(line, '');
  }
}

/** Rest is for the wilds: not in a town (it has an inn), but yes on town-kind fields with monsters (Thornveil, the Frostmarch). */
export const canCampRest = (map: string) => MAPS[map]?.kind !== 'town' || !!MAPS[map]?.zones?.length || !!MAPS[map]?.wild;

/** Rest at a campfire: free, like an inn. Everyone, fallen heroes too, back to full HP and MP. */
export async function campRest(c: Ctx) {
  await c.fadeOut(400);
  healAll(c.st);
  c.sfx('inn');
  await c.wait(900);
  await c.fadeIn(400);
  c.refresh();
  await c.say('The party rested by the fire. Everyone is back to full strength.', '');
}

export const CH4: Record<string, (c: Ctx) => Promise<void>> = {
  // ------------------------------------------------------------ campfires
  async campfire(c) {
    if (!has(c, 'tut_campfire')) {
      flag(c, 'tut_campfire');
      await c.say('A campfire. Rest here a moment: you can save, and your companions may have something on their minds. Out in the wilds, a campfire also lets the party rest to full for free.', '');
    }
    for (;;) {
      const open = talksOpen(c.st);
      // a town has an inn, so its campfire is for talks and saving only: Rest is out in the wilds
      const rest = canCampRest(c.st.map) ? ['Rest'] : [];
      // chapter 6: while the party is split, a campfire is where you switch to the other pair
      const other = awayNames(c.st);
      const swap = other ? [`Switch to ${other}`] : [];
      const opts = [...open.map((t) => `${t.pair.map((id) => CLASSES[id].hero).join(' & ')}: ${t.title}`), ...swap, ...rest, 'Save', 'Leave'];
      const pick = await c.choose(opts, open.length ? 'Campfire  (new talks!)' : 'Campfire');
      if (pick < 0 || pick === opts.length - 1) return;
      if (swap.length && pick === open.length) return switchScene(c);
      if (rest.length && pick === opts.length - 3) {
        await campRest(c);
        continue;
      }
      if (pick === opts.length - 2) {
        const slot = await campSlot(c);
        if (!slot) continue;
        if (saveGame(c.st, slot)) {
          c.sfx('chest');
          c.toast(`Saved in ${slotName(slot)}.`);
        } else await c.say('The game could not be saved.', '');
        continue;
      }
      await talk(c, open[pick]);
    }
  },

  // ------------------------------------------------------------ the way into Hollow Mine
  async mineSealed(c) {
    await c.say('An old mine mouth, boarded over and chained shut. Faded letters on the boards: HOLLOW MINE. CLOSED BY ORDER OF THE KEEPER.', '');
    await c.say('The miners\' road under the ridge. Marra would know how to get it open.', 'Kael');
    await c.warp('world', 44, 32, 'down');
  },
  async mineEnter(c) {
    flag(c, 'mine_entered');
    await c.say('Cold air breathes up out of the dark. It smells of iron and old lamp oil.', '');
    await c.say('Marra said the north shaft comes out on the Duskhold side. So we keep going down until we can go up.', 'Kael');
    if (inParty(c, 'tobin')) await c.say('Is anyone else hearing... humming? Very far down?', 'Tobin');
    await c.say('That\'s the shard. It\'s down here, Tobin. It\'s calling.', 'Lyra');
    if (inParty(c, 'vex')) await c.say('Shards don\'t call. Shards sit in pockets. Preferably mine.', 'Vex');
  },
  async whispers(c) {
    flag(c, 'mine_whispers');
    c.shake();
    await c.say('...keeper... keeper... wake... wake...', '???');
    await c.say('The voice comes from the rock itself, from everywhere at once, and then it is gone.', '');
    if (inParty(c, 'tobin')) await c.say('Please tell me someone else heard that.', 'Tobin');
    await c.say('Old Bek said they shut the mine when the deep tunnels started whispering. I thought he was telling stories.', 'Lyra');
    await c.say('Stay close. Whatever it is, it isn\'t the shard.', 'Kael');
  },
  async leverA(c) {
    await lever(c, 'mine_lever_a');
  },
  async leverB(c) {
    await lever(c, 'mine_lever_b');
  },
  async leverC(c) {
    await lever(c, 'mine_lever_c');
  },
  async rockworm(c) {
    if (has(c, 'beat_rockworm')) return;
    c.face('player', 'left');
    c.shake();
    await c.say('*The floor of the gallery buckles, and a ring of stone teeth rises out of it.*', 'Rockworm');
    await c.say('It\'s been eating the ore. And now it wants dessert.', 'Lyra');
    if (inParty(c, 'vex')) await c.say('I\'d like it noted that I said we should take the other tunnel.', 'Vex');
    await c.say('There is no other tunnel. Together, now!', 'Kael');
    const r = await c.battle('boss_rockworm', { music: 'boss' });
    if (r !== 'win') return;
    flag(c, 'beat_rockworm');
    c.refresh();
    await c.say('The great worm shudders and sinks back into the rock, leaving the portcullis behind it clear.', '');
    if (!has(c, 'mine_lever_c')) await c.say('There\'s a lever somewhere for that gate. East side, I\'d bet. Miners always put the lever on the far side.', 'Kael');
  },
  async grimmald(c) {
    if (has(c, 'beat_grimmald')) return;
    c.face('player', 'up');
    await c.say('Halt. Turn back, children. This shaft belongs to the Keeper of Duskhold.', 'Ser Grimmald');
    await c.say('A knight in black armour stands in the shaft. Something at his belt glows with a cold, violet light.', '');
    await c.say('That\'s it. That\'s the shard. He has it!', 'Lyra');
    await c.say('My lord bade me bring it home, and I will. Stand aside.', 'Ser Grimmald');
    await c.say('Wait. That crest on your blade. The sun in a ring...', 'Ser Grimmald');
    await c.say('You know it? You know my father\'s mark?', 'Kael');
    await c.say('I knew the man who bore it. He knelt to my lord once, in better days. He knelt, and then he would not. Look where it got him.', 'Ser Grimmald');
    await c.say('Where is he? Tell me!', 'Kael');
    await c.say('Ask the Keeper. If you live to reach him. Which you will not.', 'Ser Grimmald');
    const r = await c.battle('boss_grimmald', { music: 'boss', tide: -20 });
    if (r !== 'win') return;
    flag(c, 'beat_grimmald');
    c.refresh();
    c.flash(0xc8a0ff);
    await c.say('The black armour cracks. Shadow pours out of it like smoke, and the empty plates clatter to the stone.', '');
    if (inParty(c, 'tobin')) await c.say('There was no one inside. Just... dark.', 'Tobin');
    await c.say('Something rolls out of the empty gauntlet and comes to rest against Vex\'s boot.', '');
    flag(c, 'dusk_found');
    await give(c, 'shard3');
    await c.say('It\'s cold. Like holding a piece of the night sky. ...It feels like it knows me.', 'Vex');
    await attuneScene(c, 'shard3');
    await c.say('He knew my father. Morvane knows where he is. One more reason.', 'Kael');
    await c.say('The shaft goes up from here. I can feel air. Real air, from outside.', 'Lyra');
    await c.say('An iron key hung from the knight\'s belt. The sealed door to the east groans open on its own.', '');
  },
  async deepDoor(c) {
    if (has(c, 'beat_grimmald')) return;
    await c.say('An iron door, sealed with the Keeper\'s mark. Scratched beneath it in a miner\'s hand: DEEP WORKINGS. NOTHING BELOW BUT THE GLOAM.', '');
  },
  async deepEnter(c) {
    flag(c, 'deep_seen');
    flag(c, 'deep_rumour');
    await c.say('The stair goes down past where the lamps stop. Somebody has cut words in the last beam: IT LOOKS BACK.', '');
    if (inParty(c, 'tobin')) await c.say('The whispering is louder here. It isn\'t saying "keeper" any more. It\'s just... breathing.', 'Tobin');
  },
  async gloamheart(c) {
    if (has(c, 'beat_gloamheart')) return;
    await c.say('A vast eye opens in the crystal wall, then pulls free of it. It hangs in the air, and every shard of crystal in the cavern turns to look at you.', '');
    if (inParty(c, 'tobin')) await c.say('This is what was whispering. It\'s been awake down here for a very long time.', 'Tobin');
    if (!(await c.ask('The Gloamheart drifts closer. It is far stronger than anything you have met. Fight it?'))) {
      await c.say('You back away slowly. The great eye watches you go.', '');
      return;
    }
    const r = await c.battle('boss_gloamheart', { music: 'boss', tide: -30 });
    if (r !== 'win') return;
    flag(c, 'beat_gloamheart');
    c.refresh();
    c.flash(0xe0c8ff);
    await c.say('The Gloamheart shatters into a rain of violet glass. The whispering stops, everywhere, all at once.', '');
    await c.say('Something glitters among the pieces: a circlet of the same dark crystal, warm to the touch.', '');
    await give(c, 'gloamcrown');
  },

  // ------------------------------------------------------------ Greyfen, on the Duskmoor
  async greyfenArrive(c) {
    flag(c, 'met_greyfen');
    c.face('player', 'right');
    await c.say('Who goes... You came up out of the moor from the south? From the old mine? Nobody\'s come that way in forty years.', 'Fenwatch Rusk');
    await c.say('We came from the Ashlands, under the ridge. Where are we?', 'Kael');
    await c.say('Greyfen, on the Duskmoor. Last village before Duskhold. Not that anyone goes up to Duskhold any more, nor comes down from it. Except his riders.', 'Fenwatch Rusk');
    await c.say('You\'ll want the Reeve. Alder\'s hall is the big house, north-east. And mind the bogs south of town after dark.', 'Fenwatch Rusk');
  },
  async fenwatch(c) {
    if (has(c, 'dusk_taken')) await c.say('We heard the glass break from here. Like the whole sky cracking. The road south is open now, for good or ill.', 'Fenwatch Rusk');
    else if (has(c, 'met_reeve')) await c.say('The Duskhold road is west, through the lava valley. You can see the towers from the edge of the moor. Most days I wish I couldn\'t.', 'Fenwatch Rusk');
    else await c.say('Reeve Alder\'s hall is the big house in the north-east. He\'ll want to hear about the mine.', 'Fenwatch Rusk');
  },
  async peatcutter(c) {
    if (has(c, 'bounty_slain:bogking')) await c.say('The Bog King\'s dead? Then I can cut peat in the south bog again. My back is already sorry.', 'Peat-cutter Wil');
    else await c.say('Something big lives out in the south bog now. Eats sheep. Ate my spade. I miss that spade.', 'Peat-cutter Wil');
  },
  async herbwife(c) {
    if (has(c, 'dusk_taken')) await c.say('Morvane took it, didn\'t he. I can feel it in the cold. Rest, dears. Even heroes have to sleep.', 'Granny Wren');
    else await c.say('Moor wraiths hate the light, dears. Bring Sun Flasks, and holy words if any of you have them.', 'Granny Wren');
  },
  async fenchild(c) {
    if (has(c, 'beat_grimmald')) await c.say('You came out of the HAUNTED MINE? Were there ghosts? Were there ghost PONIES?', 'Robin');
    else await c.say('Mum says not to go near the old mine. So obviously I go near it every day.', 'Robin');
  },
  async drover(c) {
    await c.say('Used to drive cattle down to Cinder every autumn, before the glass went up. Now the herd stays here and so do I.', 'Drover');
    if (has(c, 'dusk_taken')) await c.say('Road\'s open again, they say. Maybe next autumn, then.', 'Drover');
  },
  async reeve(c) {
    if (has(c, 'met_reeve')) await gullLedger(c);
    if (!has(c, 'met_reeve')) {
      flag(c, 'met_reeve');
      await c.say('Through the mine? Then either you are very brave or very lost. Sit. I am Alder, reeve of Greyfen.', 'Reeve Alder');
      await c.say('We carry three pieces of the Dawnshard. One was stolen from Emberdeep, and we took it back.', 'Kael');
      await c.say('Then it is Morvane\'s doing, as everything is these days.', 'Reeve Alder');
      await c.say('Fifteen years ago the Keeper shut the gates of Duskhold. Then his riders came for lamp oil, for iron, for silver mirrors. They never said why.', 'Reeve Alder');
      await c.say('On the night the sky broke, a wall of black glass rose across the road south. We have been cut off ever since.', 'Reeve Alder');
      await c.say('He\'s collecting the pieces. He broke the Dawnshard, and now he\'s gathering it back up. But why?', 'Lyra');
      await c.say('I do not know. I knew him once. The Keeper was the gentlest man in Aldmere. Whatever lives in Duskhold now wears his face.', 'Reeve Alder');
      await c.say('If you mean to go to his gate, go west through the valley of fire. But not tonight. Rest. Arm yourselves. And take these, with Greyfen\'s thanks for the hope.', 'Reeve Alder');
      await give(c, 'sunflask', 3);
      if (inParty(c, 'vex') && !has(c, 'beat_merrow')) await c.say('One more thing. There\'s a Black Gull man in the square who keeps asking after a thief called Vex. I hope that isn\'t one of you.', 'Reeve Alder');
      return;
    }
    if (has(c, 'dusk_taken')) {
      await c.say('You faced him and lived. That is more than anyone else in fifteen years. Rest here as long as you need.', 'Reeve Alder');
      return;
    }
    await c.say('The road to Duskhold runs west, through the valley of fire. May the light go with you.', 'Reeve Alder');
  },
  async maud(c) {
    if (has(c, 'maud_told') && has(c, 'aldric_grave') && !has(c, 'maud_end')) {
      flag(c, 'maud_end');
      await c.say('He didn\'t find Morvane at Duskhold. He rode on to the old house, Vesperholt, and he found him there. He\'s buried in the garden. It\'s a good place.', 'Kael');
      await c.say('So that\'s where the road went. I used to lie awake and make up places for him to be. None of them had a garden.', 'Widow Maud');
      await c.say('It says WHO WAS RIGHT on the stone.', 'Kael');
      await c.say('Well. He\'d have been unbearable about that. Come here, love. You can put the sword down for a minute.', 'Widow Maud');
      return;
    }
    if (has(c, 'maud_end')) {
      await c.say('I\'ve let the loft again. A young couple, very noisy. He\'d have liked them.', 'Widow Maud');
      return;
    }
    if (has(c, 'maud_told')) {
      await c.say('He talked about you every night, you know. His boy. He was so proud of a child who could barely walk.', 'Widow Maud');
      return;
    }
    if (!has(c, 'met_greyfen')) {
      await c.say('Oh! Visitors. Mind the cat.', 'Widow Maud');
      return;
    }
    flag(c, 'maud_told');
    await c.say('Let me see that sword, young man. Closer. ...Oh. Oh, my.', 'Widow Maud');
    await c.say('Fifteen years ago a knight lodged in my loft for a week. A sun in a ring, on his shield and his sword. Ser Aldric, he was called.', 'Widow Maud');
    await c.say('Aldric... That was my father\'s name. Mother told me that much.', 'Kael');
    await c.say('He had been the Keeper\'s sworn knight. He said the Keeper had changed, that something was speaking to him in the dark, and he was going up to make him listen.', 'Widow Maud');
    await c.say('He left this with me before he went. He said: if my boy ever comes asking, give him this. And tell him I\'m sorry I didn\'t come home.', 'Widow Maud');
    await give(c, 'aldriclocket');
    await c.say('...', 'Kael');
    if (inParty(c, 'lyra')) await c.say('Kael. We\'ll find out what happened. Every bit of it. I promise.', 'Lyra');
    await c.say('He went up to Duskhold, and he never came down. But he never stopped being kind, while he was here. You have his eyes.', 'Widow Maud');
  },
  async greyfenInn(c) {
    await c.inn(40, 'Innkeeper');
  },
  async greyfenGrocer(c) {
    await c.say('Hi-tonics, hi-ethers, and sun flasks for the wraiths. Moor folk don\'t travel without them.', 'Storekeeper');
    await c.shop('greyfenItems', 'Storekeeper');
  },
  async greyfenSmith(c) {
    if (has(c, 'beat_grimmald') && !has(c, 'deep_rumour') && !has(c, 'beat_gloamheart')) {
      flag(c, 'deep_rumour');
      await c.say('You came up the north shaft? Then you went right past the iron door. The deep workings. That\'s where this mithril came from, before my grandfather walled it up.', 'Smith Hobb');
      await c.say('He used to say the crystal down there looked back at you. He never told it as a joke, either. If that door ever comes open, go strong or don\'t go.', 'Smith Hobb');
    } else await c.say('Mithril, out of the old deep workings before they sealed them. There\'s none finer this side of Duskhold.', 'Smith Hobb');
    await c.shop('greyfenSmith', 'Smith Hobb');
  },
  async greyfenBoard(c) {
    await bountyBoard(c, 'greyfen');
  },
  async huntIronjaw(c) {
    await hunt(c, 'ironjaw', '*GRRRRIIIND.* The tunnel wall splits, and a jaw of raw iron ore yawns out of it.');
  },
  async huntBogking(c) {
    await hunt(c, 'bogking', '*BLOOORP.* The bog rises, and rises, and keeps on rising. Two yellow eyes open in the mud.');
  },
  async huntNightmare(c) {
    await hunt(c, 'nightmare', 'Two coals glow between the trees. The air goes cold, and the light goes with it.');
  },

  // ------------------------------------------------------------ Vex's quest: the Black Gull
  async gullagent(c) {
    if (!inParty(c, 'vex')) {
      await c.say('Just passing through, friend.', 'Black Gull Runner');
      return;
    }
    if (has(c, 'beat_merrow')) return;
    if (!has(c, 'cove_quest')) {
      flag(c, 'cove_quest');
      await c.say('Vex. You\'re a long way from Port Wyn, love. Long way from the Ashlands too.', 'Black Gull Runner');
      await c.say('The Captain\'s here, on the moor. Gullsnest Cove, up in the north-east cliffs. He says it\'s time you two settled accounts. In person.', 'Black Gull Runner');
      await c.say('Merrow himself? He hasn\'t left his ship in years.', 'Vex');
      await c.say('He has for you. Nine hundred crowns, or you. He\'s not fussy which.', 'Black Gull Runner');
      await c.say('Then we go to the cove. All of us.', 'Kael');
      await c.say('You don\'t have to... Fine. Fine! But I do the talking.', 'Vex');
      return;
    }
    await c.say('Gullsnest Cove. North-east cliffs, past the dark wood. The Captain doesn\'t like waiting.', 'Black Gull Runner');
  },
  async coveEnter(c) {
    flag(c, 'cove_entered');
    await c.say('The sea booms somewhere below. Lanterns hang along a rope walk, and there are fresh boot-prints in the sand.', '');
    if (inParty(c, 'vex')) {
      await c.say('Gullsnest. I swore I\'d never come back here.', 'Vex');
      if (inParty(c, 'tobin')) await c.say('We\'re right behind you, Vex. Always.', 'Tobin');
    }
  },
  async merrow(c) {
    if (has(c, 'beat_merrow')) return;
    c.face('player', 'up');
    await c.say('There she is. My best courier. My only courier who ever tipped a cargo into the harbour.', 'Captain Merrow');
    if (inParty(c, 'vex')) {
      await c.say('Your cargo was children, Merrow. You were selling children to the Duskhold riders.', 'Vex');
      await c.say('Cargo is cargo. The Keeper paid in silver, and you cost me a fortune. Nine hundred crowns, with interest.', 'Captain Merrow');
      await c.say('Here\'s my interest.', 'Vex');
    }
    await c.say('So be it. Gulls! Clip her wings, and her friends\' too!', 'Captain Merrow');
    const r = await c.battle('boss_merrow', { music: 'boss' });
    if (r !== 'win') return;
    flag(c, 'beat_merrow');
    flag(c, 'vex_debt_paid');
    c.refresh();
    await c.say('Enough! Enough. Take the book, take whatever you want. Just let me get to my boat.', 'Captain Merrow');
    await give(c, 'gullbook');
    if (inParty(c, 'vex')) {
      await c.say('Vex turns to page nine, tears it out, and holds it to a lantern until it is only ash.', '');
      await c.say('Debt paid. Every crown.', 'Vex');
      await c.say('And the rest of the names in this book... the Gull\'s other "cargo"... We hand this to the Reeve. Every name gets a knock on the door.', 'Kael');
    }
    await c.say('Merrow drops his blade as he runs. It is a beautiful thing: a thin, curved knife with a gull carved on the hilt.', '');
    await give(c, 'gullkiss');
    if (inParty(c, 'vex')) await c.say('The Gull\'s Kiss. He always said I\'d never hold it. ...It fits, doesn\'t it.', 'Vex');
  },

  // ------------------------------------------------------------ the gate of Duskhold
  async duskGate(c) {
    if (!has(c, 'dusk_found') || has(c, 'dusk_taken')) return;
    c.music('morvane');
    c.face('player', 'up');
    await c.say('The road ends at a gate of black iron set in a wall of black glass. Above it, Duskhold\'s towers vanish into a violet sky.', '');
    await c.say('A figure is waiting at the gate. Tall, robed, with eyes that burn violet in the gloom.', '');
    await c.say('You carried it all the way to my door. How very thoughtful of you.', 'Lord Morvane');
    await c.say('Morvane. You broke the Dawnshard.', 'Kael');
    await c.say('I opened a door that should have been opened long ago. The shard was never a ward, boy. It was a lock. And I have the key.', 'Lord Morvane');
    await c.say('You woke Pyreclaw. You sent your knight into the mine. People are freezing because of you!', 'Lyra');
    await c.say('People will freeze either way. I am the only one trying to end it. Give me the Dusk Shard, and I will let you walk home.', 'Lord Morvane');
    if (inParty(c, 'vex')) await c.say('Funny. Everyone keeps asking me for things today. The answer\'s the same.', 'Vex');
    await c.say('Then I will take it.', 'Lord Morvane');
    await c.battle('boss_morvane_gate', { music: 'morvane', tide: -60, noRun: true, loseOk: true });
    healAll(c.st);
    for (const h of c.st.party) h.hp = Math.max(1, Math.round(h.hp * 0.15));
    c.refresh();
    await c.say('Brave. Foolish, and brave. He was the same.', 'Lord Morvane');
    await c.say('He takes the Dusk Shard from Vex\'s hand as if lifting it off a table.', '');
    attune(c.st, 'shard3', null);
    addItem(c.st, 'shard3', -1);
    flag(c, 'dusk_taken');
    c.refresh();
    await c.say('...the same? You mean my father. What did you do to him?!', 'Kael');
    await c.say('Ser Aldric asked me that question too, at this very gate. Come and find his answer, son of Aldric, when the last light fails.', 'Lord Morvane');
    c.flash(0x8040c0);
    c.shake();
    await c.say('Morvane raises the shard. The black glass wall shrieks, cracks from end to end, and falls in a roaring cascade.', '');
    await c.fadeOut(900);
    healAll(c.st);
    flag(c, 'duskroad_open');
    flag(c, 'chapter4_done');
    await c.warp('greyfen_inn', 5, 5, 'up', 'innWake');
  },
  async innWake(c) {
    if (!has(c, 'chapter4_done') || has(c, 'ch4_woke')) return;
    flag(c, 'ch4_woke');
    await c.say('Easy, easy. Rusk found you at the edge of the valley, the four of you, half frozen. You\'ve slept a day and a night.', 'Innkeeper');
    await c.say('He took it. He just... took it. Like we weren\'t even there.', 'Vex');
    await c.say('And he knew my father. He as good as said it: my father went to that gate, and never came back.', 'Kael');
    await c.say('The glass wall came down when he left. The road home to the Ashlands is open. That has to mean something.', 'Lyra');
    if (inParty(c, 'tobin')) await c.say('It means he doesn\'t need to keep anyone out any more. That\'s what frightens me.', 'Tobin');
    await c.say('Then we get stronger. And we go back to Brindle, and we warn the Elder. Morvane has one shard now. We still have two.', 'Kael');
    await chapterDone(c, 4);
    if (ch5Open(c.st)) await CH5.ch5Begin(c);
  },
};

/** The slot a campfire saves to: this game's own, or the player's pick when that holds something this game doesn't have. */
async function campSlot(c: Ctx): Promise<ManualSlot | null> {
  const own = homeSlot(c.st);
  if (!wouldLose(own, c.st)) return own;
  const n = await c.choose([...MANUAL_SLOTS.map((s) => `${slotName(s)}: ${MAPS[loadGame(s)?.map ?? '']?.name ?? 'empty'}`), 'Back'], 'Another game is saved there. Save where?');
  return MANUAL_SLOTS[n] ?? null;
}

/** Merrow's book of names, handed to the Reeve as Kael promised (wherever the Reeve is by then). */
export async function gullLedger(c: Ctx) {
  if ((c.st.inv.gullbook ?? 0) <= 0) return;
  addItem(c.st, 'gullbook', -1);
  await c.say('This is the Black Gull\'s ledger. Every name in it was somebody he sold, or meant to. We said you\'d know what to do with it.', 'Kael');
  await c.say('...Four pages of children. I will have a rider at every one of these doors before the week is out. Some of them will be good news.', 'Reeve Alder');
  await c.say('Greyfen put this by for whoever brought the Gull down. We never thought anyone would come to collect it.', 'Reeve Alder');
  c.st.gold += 1500;
  c.sfx('buy');
  await c.say('Received 1500 G!');
}

async function lever(c: Ctx, f: string) {
  if (has(c, f)) {
    await c.say('The lever is down. Somewhere, a portcullis stays open.');
    return;
  }
  if (!(await c.ask('A rusted iron lever, as tall as a man. Pull it?'))) return;
  c.sfx('bump');
  c.shake();
  flag(c, f);
  c.refresh();
  await c.say('The lever grinds down. Far off, chains rattle, and a portcullis groans upward.', '');
}

/** The story beats that still need a talk at the campfires, for tests. */
export const ch4Talks = () => TALKS.filter((t) => t.rank === 1);
