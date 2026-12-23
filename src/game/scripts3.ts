/**
 * Chapter 3: Across the Ember Sea. Bram lends the party a ship; Cinder Hamlet in the Ashlands;
 * Emberdeep Caldera and the drake Pyreclaw; the first bounty board.
 * Flags, in story order: ship_ready > cinder_met > met_marra > sluice_a, sluice_b > beat_pyreclaw >
 * keeperseal > chapter3_done. Bounties use bounty:<id>, bounty_slain:<id>, bounty_paid:<id>.
 */
import { notice } from '../data/notice';
import { BOARD_TOWN, BOUNTIES, bountiesOn, bountyStatus } from '../data/bounties';
import { ITEMS } from '../data/items';
import { addItem, hasFlag, setFlag } from './state';
import type { Ctx } from './scripts';
import { chapterDone } from './chapterend';

const has = (c: Ctx, f: string) => hasFlag(c.st, f);
const flag = (c: Ctx, f: string) => setFlag(c.st, f);
const inParty = (c: Ctx, id: string) => c.st.party.some((h) => h.id === id);

async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

/** Where Bram's ship waits at first: the beach south of Port Wyn. */
export const SHIP_HOME = { x: 37, y: 22 };


/** Fight a bounty monster standing on the map. */
export async function hunt(c: Ctx, id: string, growl: string) {
  const b = BOUNTIES.find((x) => x.id === id)!;
  if (bountyStatus(c.st, id) !== 'hunting') return;
  c.shake();
  await c.say(growl, b.name);
  const r = await c.battle(b.troop, { music: 'boss' });
  if (r !== 'win') return;
  flag(c, `bounty_slain:${id}`);
  c.refresh();
  await c.say(`${b.name} is beaten! Report back to the bounty board in ${BOARD_TOWN[b.board] ?? 'town'} to claim the reward.`, '');
}

export const CH3: Record<string, (c: Ctx) => Promise<void>> = {
  // ------------------------------------------------------------ Port Wyn: Bram's ship
  async lendShip(c) {
    flag(c, 'ship_ready');
    await c.say('Odile tells me you\'re bound for the Ashlands. No captain in Wyn will take you there, and I can\'t blame them.', 'Harbourmaster Bram');
    await c.say('I can\'t spare a crew. But I can spare a ship. The Gull\'s Wake: a little cutter, sails near enough herself if someone aboard knows the wind.', 'Harbourmaster Bram');
    if (inParty(c, 'vex')) {
      await c.say('I may have borrowed a boat or two in my time. Returned most of them.', 'Vex');
      await c.say('...I\'ll pretend I didn\'t hear that.', 'Harbourmaster Bram');
    }
    await c.say('She\'s moored on the beach just south of town. Bring her back in one piece, and yourselves with her.', 'Harbourmaster Bram');
    if (!c.st.ship) c.st.ship = { ...SHIP_HOME };
    c.sfx('chest');
    await c.say('You can now use the Gull\'s Wake!', '');
    if (!has(c, 'tut_ship')) {
      flag(c, 'tut_ship');
      await c.say('Walk onto the ship to board her. Sail into any beach or shore to land. She waits wherever you leave her.', '');
    }
    await c.say('The Ashlands are due south, across the water. You\'ll smell them before you see them.', 'Harbourmaster Bram');
  },

  // ------------------------------------------------------------ the Ashlands
  async calderaHeat(c) {
    c.shake();
    await c.say('A blast of scorching air rolls out of the crater, thick with ash.', '');
    await c.say('We\'d be cooked before we got ten steps in. There has to be another way.', 'Lyra');
    if (inParty(c, 'tobin')) await c.say('The village on the coast, maybe? Someone living next to a volcano must know how to survive one.', 'Tobin');
    await c.warp('world', 34, 35, 'up');
  },
  async cinderArrive(c) {
    flag(c, 'cinder_met');
    c.face('player', 'right');
    await c.say('Halt! ...You came off a ship? Nobody comes here by ship. Nobody comes here at all, these days.', 'Watchman Corran');
    await c.say('We\'re looking for a piece of the Dawnshard. It fell somewhere near here.', 'Kael');
    await c.say('The falling star? It came down in Emberdeep, the caldera south-east of here. The next morning, the mountain started breathing fire.', 'Watchman Corran');
    await c.say('Go and see Headwoman Marra in the long hall, the big house in the north-east. And keep your voices down. People are tired.', 'Watchman Corran');
  },
  async corran(c) {
    if (has(c, 'beat_pyreclaw')) await c.say('The ash has stopped falling. I can see the sky. I\'d forgotten what colour it was.', 'Watchman Corran');
    else if (has(c, 'met_marra')) await c.say('Emberdeep is south-east, down the old road. Take Marra\'s frost draughts. Take more than you think you need.', 'Watchman Corran');
    else await c.say('The long hall is the big house in the north-east. Marra will want to see you.', 'Watchman Corran');
  },
  async marra(c) {
    if (!has(c, 'met_marra')) {
      flag(c, 'met_marra');
      await c.say('Strangers, and armed. Sit. I\'m Marra. I\'ve kept this hamlet breathing for thirty years, and this has been the worst month of them.', 'Headwoman Marra');
      await c.say('Something fell into Emberdeep on the night the sky cracked. By morning the old drake who sleeps in the caldera had woken. Pyreclaw.', 'Headwoman Marra');
      await c.say('He has slept a hundred years. Now he\'s awake, and the ash comes down every day. The wells boil. The goats won\'t eat.', 'Headwoman Marra');
      await c.say('So the shard fell into a volcano. Of course it did.', 'Lyra');
      await c.say('There\'s more. Two days before the star fell, a rider in black came down the road from Duskhold. Violet eyes, and a voice like cold iron. He asked how deep the caldera goes.', 'Headwoman Marra');
      await c.say('The morning after the star fell, the road to Duskhold was walled off with black glass. Nobody has come down it since.', 'Headwoman Marra');
      if (inParty(c, 'tobin')) await c.say('Two days before? Then he knew. He knew where it would fall before it fell.', 'Tobin');
      await c.say('Then we find out who he is. But first, the drake.', 'Kael');
      await c.say('The caldera\'s heat will cook you alive without help. Take these: chill draughts from the old ice cellar. Throw them at anything that burns. Pyreclaw burns.', 'Headwoman Marra');
      await give(c, 'frostflask', 3);
      await c.say('The sluice wheels inside still turn, if you\'ve the arms for it. They let the lava out of the old channels.', 'Headwoman Marra');
      await c.say('And there\'s a bounty board by the hall. Folk here are poor, but they\'ll pay to see monsters dead.', 'Headwoman Marra');
      if (inParty(c, 'vex')) await c.say('Now you\'re speaking my language.', 'Vex');
      return;
    }
    if (has(c, 'beat_pyreclaw') && !has(c, 'chapter3_done')) {
      flag(c, 'chapter3_done');
      await c.say('You killed it. You actually killed it. Listen: the wind has changed. The ash is blowing out to sea.', 'Headwoman Marra');
      // (a save from before the nest's scene followed the fight may not have been up to look)
      if (!has(c, 'keeperseal')) {
        flag(c, 'keeperseal');
        await give(c, 'keeperseal');
      }
      {
        await c.say('We found this in the nest, pressed into the rock where the shard had been.', 'Kael');
        await c.say('A tower under a violet eye. That is the seal of the Keepers of Duskhold. There is only one Keeper left. Lord Morvane.', 'Headwoman Marra');
        await c.say('When I was a girl, the Keeper rode through every spring and blessed the fields. He was kind. Then one year he stopped coming, and the gates of Duskhold closed.', 'Headwoman Marra');
        await c.say('And now he seals roads and wakes dragons.', 'Lyra');
      }
      await c.say('The shard isn\'t lost, though. I can still feel it, faintly. East of here, under the ridge.', 'Tobin');
      await c.say('Under the black glass? Then you want the old miners\' road. Hollow Mine runs beneath the ridge all the way to the Duskhold side. It\'s been shut since my father\'s day.', 'Headwoman Marra');
      await c.say('My father kept the key. I never could bring myself to throw it in the sea. Take it.', 'Headwoman Marra');
      flag(c, 'mine_key');
      await give(c, 'minekey');
      await c.say('The mine mouth is east of here, at the foot of the ridge, past the end of the road. Rest first. You\'ve earned that much from us, and more.', 'Headwoman Marra');
      await chapterDone(c, 3);
      return;
    }
    if (has(c, 'chapter3_done') && !has(c, 'mine_key')) {
      flag(c, 'mine_key');
      await c.say('You\'ll need this for Hollow Mine. My father\'s key. The mine mouth is east of here, at the foot of the ridge, past the end of the road.', 'Headwoman Marra');
      await give(c, 'minekey');
      return;
    }
    if (has(c, 'dusk_taken')) {
      await c.say('The glass wall is gone, and you came home down the Duskhold road. Whatever happened up there, I am glad you are alive.', 'Headwoman Marra');
      return;
    }
    if (has(c, 'chapter3_done')) {
      await c.say('Hollow Mine is east, at the foot of the ridge. Mind the deep tunnels. Old Bek swears they whisper.', 'Headwoman Marra');
      return;
    }
    await c.say('Emberdeep is south-east, down the old road. Throw the frost at anything that burns, and turn the sluice wheels to drain the channels.', 'Headwoman Marra');
  },
  async ashwife(c) {
    if (has(c, 'beat_pyreclaw')) await c.say('I hung the washing out and it came back white! White! I nearly cried.', 'Ashwife Dena');
    else await c.say('I sweep the step every morning and by noon it\'s grey again. Ash in the bread, ash in the bed, ash in the baby.', 'Ashwife Dena');
  },
  async miner(c) {
    if (has(c, 'chapter3_done')) await c.say('Hollow Mine? I worked it, before they sealed it. The north shaft comes out on the Duskhold side. If it\'s still standing.', 'Old Miner Bek');
    else await c.say('Used to dig iron under the ridge. Hollow Mine, they called it. Shut it up when the deep tunnels started whispering.', 'Old Miner Bek');
  },
  async cinderGirl(c) {
    if (has(c, 'beat_pyreclaw')) await c.say('Did you really fight the dragon? Was it big? Was it bigger than the long hall? I KNEW it.', 'Nessa');
    else await c.say('Is the dragon going to eat us? Mama says no. Mama says no about everything.', 'Nessa');
  },
  async oldhal(c) {
    if (has(c, 'aldric_grave')) {
      if (!has(c, 'hal_end')) {
        flag(c, 'hal_end');
        await c.say('We found him. The knight you saw. He tried the gate at Duskhold, and then he rode on to a house called Vesperholt, and he stood in front of a door there.', 'Kael');
        await c.say('And held it?', 'Old Hal');
        await c.say('...He held it. He\'s buried under a white tree. That\'s why he never rode back down.', 'Kael');
        await c.say('Fifteen years I\'ve looked up that road of an evening. I can stop now, can\'t I. Thank you for coming to tell me, lad. Not many would.', 'Old Hal');
        return;
      }
      await c.say('A white tree. I like that. I\'ve planted one by the gate. It\'ll hate the ash, but so do I, and I\'m still here.', 'Old Hal');
      return;
    }
    if (has(c, 'hal_told')) {
      await c.say('Your father, was it? I hope you find him, lad. Or what became of him.', 'Old Hal');
      return;
    }
    flag(c, 'hal_told');
    await c.say('That crest on your sword, lad. The sun in a ring. I\'ve seen it before.', 'Old Hal');
    await c.say('A knight wore it through here, fifteen years back. Riding hard up the road to Duskhold. I never saw him ride back down.', 'Old Hal');
    await c.say('My father... left when I was small. Mother never says where he went.', 'Kael');
    if (inParty(c, 'lyra')) await c.say('Kael...', 'Lyra');
  },
  async pilgrim(c) {
    // side quest: the Keeper's Lamp from the Glass Barrow
    if (has(c, 'barrow_reward')) {
      await c.say('Keep that lamp lit, wherever you carry it. The ash falls a little softer since you brought it back, I swear.', 'Pilgrim');
      await c.say('The bounty board lists beasts that folk want dead. Take a notice, find the beast, and come back here for the purse.', 'Pilgrim');
      return;
    }
    if ((c.st.inv.keeperlamp ?? 0) > 0) {
      flag(c, 'barrow_reward');
      if (!has(c, 'barrow_quest')) await c.say('I walked all the way here to pray at the Glass Barrow, and I hadn\'t the courage to go in. And you... what is that you are carrying?', 'Pilgrim');
      await c.say('The Keeper\'s Lamp... you went down there. You actually went down there.', 'Pilgrim');
      // the party keeps the lamp: the Drowned Lighthouse (chapter 5) is lit with it
      c.sfx('holy');
      await c.say('The pilgrim whispers over the cold wick, and a small flame wakes in it, steady as a held breath.', '');
      await c.say('A Keeper\'s flame should not sit on a shrine while the world goes dark. Carry it. It will not drown, and it will not die.', 'Pilgrim');
      await c.say('This band was the last Keeper\'s, my teacher. I carried it all the way from the coast to lay it with the lamp. It belongs with someone who fights now.', 'Pilgrim');
      await give(c, 'keeperband');
      return;
    }
    if (!has(c, 'barrow_quest')) {
      flag(c, 'barrow_quest');
      await c.say('I walked here to pray at the Glass Barrow, west across the ash. The old Keepers of the Dawn are buried there.', 'Pilgrim');
      await c.say('But the dead don\'t lie still any more. Something in armour guards the deepest tomb, where the Keepers\' lamp rests.', 'Pilgrim');
      await c.say('If you are bound that way... bring the lamp back, and I will give you what I carried here to leave with it.', 'Pilgrim');
      return;
    }
    await c.say('The Glass Barrow is west of here, past the lava. Look for the black rock by the shore.', 'Pilgrim');
    await c.say('The bounty board lists beasts that folk want dead. Take a notice, find the beast, and come back here for the purse.', 'Pilgrim');
  },
  async warden(c) {
    if (has(c, 'beat_warden')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('...NONE... PASS... THE KEEPERS... SLEEP...', 'Barrow Warden');
    await c.say('It\'s guarding the tomb. Whatever it was once, it isn\'t listening now.', 'Tobin');
    const r = await c.battle('boss_warden', { music: 'boss' });
    if (r === 'win') {
      flag(c, 'beat_warden');
      c.refresh();
      await c.say('The armour just... fell apart. Empty. Like it finally got to rest too.', 'Vex');
    }
  },
  async cinderInn(c) {
    await c.inn(30, 'Innkeeper');
  },
  async cinderGrocer(c) {
    await c.say('Frost draughts, tonics, plumes. And smoke balls, for when the frost runs out.', 'Storekeeper');
    await c.shop('cinderItems', 'Storekeeper');
  },
  async cinderSmith(c) {
    await c.say('Ashforge steel. Folded in the caldera\'s own heat, back when it was safe to go in. Finest edge in the south.', 'Smith Oren');
    await c.shop('cinderSmith', 'Smith Oren');
  },
  async gull(c) {
    if (!inParty(c, 'vex')) {
      await c.say('Just passing through, friend. Like the ash.', 'Sailor');
      return;
    }
    if (has(c, 'gull_met')) {
      await c.say('The Gull is patient, Vex. Not forever, mind.', 'Black Gull Runner');
      return;
    }
    flag(c, 'gull_met');
    await c.say('Well, well. Vex. The Black Gull still has your name in the book, love. Nine hundred crowns.', 'Black Gull Runner');
    await c.say('Tell the Gull I\'m good for it.', 'Vex');
    await c.say('You said that last year.', 'Black Gull Runner');
    await c.say('Nine hundred?!', 'Lyra');
    await c.say('It\'s a long story. Remind me never to tell it.', 'Vex');
  },

  // ------------------------------------------------------------ the bounty board
  async bountyBoard(c) {
    await bountyBoard(c, 'cinder');
  },
  async huntSaltjaw(c) {
    await hunt(c, 'saltjaw', '*CLACK. CLACK.* The sand heaves, and a shell the size of a cart rises out of it.');
  },
  async huntGravewing(c) {
    await hunt(c, 'gravewing', '*SKREEEEE*  Wings unfold from the ceiling, wider than the cave.');
  },
  async huntSmolder(c) {
    await hunt(c, 'smolder', '*BLORP.*  The whole floor of the chamber wobbles, then opens one glowing eye.');
  },

  // ------------------------------------------------------------ Emberdeep Caldera
  async sluiceA(c) {
    await sluice(c, 'sluice_a');
  },
  async sluiceB(c) {
    await sluice(c, 'sluice_b');
  },
  async pyreclaw(c) {
    if (has(c, 'beat_pyreclaw')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('*The air itself catches fire.*', 'Pyreclaw');
    await c.say('It\'s enormous. And it\'s pulling the light out of the air. The Tide is going dark around it.', 'Lyra');
    if (inParty(c, 'vex')) await c.say('Big, angry and on fire. My three least favourite things.', 'Vex');
    await c.say('Then we pull the light back. Frost on it, everyone. Don\'t let it keep us in the dark.', 'Kael');
    const r = await c.battle('boss_pyreclaw', { music: 'boss', tide: -30 });
    if (r !== 'win') return;
    flag(c, 'beat_pyreclaw');
    c.refresh();
    c.flash(0xffc080);
    await c.say('The great drake crashes down into its nest and does not rise. The roar of the caldera fades to a long, tired hiss.', '');
    if (inParty(c, 'tobin')) await c.say('The shard... I can feel where it was. Up there, on that rock.', 'Tobin');
    await CH3.nestAltar(c);
  },
  async nestAltar(c) {
    if (!has(c, 'beat_pyreclaw')) {
      await c.say('A ledge of fused black rock behind the drake. Something on it hums, faint and cold.');
      return;
    }
    if (has(c, 'keeperseal')) {
      await c.say('A cradle of black glass, still warm. Whatever rested here is gone.');
      return;
    }
    flag(c, 'keeperseal');
    await c.say('The rock has melted into the shape of a cradle. It is empty, and still warm.', '');
    await c.say('It was here. The shard was right here, and someone took it. Not long ago.', 'Lyra');
    await c.say('Look, pressed into the glass. A seal.', 'Kael');
    await give(c, 'keeperseal');
    await c.say('A tower, and an eye. Somebody woke that drake to keep everyone away, and walked off with the shard while it raged.', 'Lyra');
    await c.say('Back to Cinder Hamlet. Marra might know whose seal this is.', 'Kael');
  },
};

async function sluice(c: Ctx, f: string) {
  if (has(c, f)) {
    await c.say('The wheel is turned as far as it goes. The channel beyond has cooled to stone.');
    return;
  }
  if (!(await c.ask('A great iron wheel, crusted with ash. Turn it?'))) return;
  c.sfx('bump');
  c.shake();
  flag(c, f);
  c.refresh();
  await c.say('With a shriek of iron the wheel turns. Somewhere, a gate grinds open. The lava drains from a channel, and its crust cools to black stone.', '');
}

/** A town's bounty board: take notices, and claim the reward for beasts slain. */
export async function bountyBoard(c: Ctx, board: string) {
  if (!has(c, 'tut_bounty')) {
    flag(c, 'tut_bounty');
    flag(c, 'tut_bounty');
    await c.say('A bounty board! Take a notice, beat the beast where it says, then come back to be paid.', '');
  }
  for (;;) {
    const list = bountiesOn(board);
    const tag = (id: string) => (({ open: 'New', hunting: 'Hunting', slain: 'Claim!', paid: 'Done' }) as const)[bountyStatus(c.st, id)];
    const pick = await c.choose([...list.map((b) => notice(b.name, tag(b.id))), 'Leave'], 'Bounties');
    if (pick < 0 || pick >= list.length) return;
    const b = list[pick];
    const s = bountyStatus(c.st, b.id);
    if (s === 'open') {
      await c.say(b.blurb, b.name);
      await c.say(`Last seen: ${b.where}. Reward: ${b.gold} gold and a ${ITEMS[b.item].name}.`, b.name);
      if (await c.ask('Take this bounty?')) {
        flag(c, `bounty:${b.id}`);
        c.sfx('confirm');
        c.refresh();
        await c.say(`You took the notice for ${b.name}. Hunt it down at ${b.where}.`, '');
      }
    } else if (s === 'hunting') {
      await c.say(`${b.name} was last seen at ${b.where}.`, '');
    } else if (s === 'slain') {
      flag(c, `bounty_paid:${b.id}`);
      c.st.gold += b.gold;
      c.sfx('chest');
      c.refresh();
      await c.say(`The bounty on ${b.name} is paid: ${b.gold} gold!`, '');
      await give(c, b.item);
    } else {
      await c.say(`${b.name}: claimed. Someone has scrawled "THANK YOU" across the notice.`, '');
    }
  }
}
