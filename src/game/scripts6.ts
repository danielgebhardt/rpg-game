/**
 * Chapter 6: Scattered. A scaffold: every beat is playable end to end, but the words, pacing and rewards
 * are a first pass, to be tuned once chapters 4 and 5 have been played.
 *
 * Chapter 5 ends at Lanternrest (chapter5_done). Its ending calls `ch6Begin`, which splits the party:
 * Kael and Tobin go north to the Frostmarch, Lyra and Vex go south to Tidewell. The player switches
 * between the pairs at any campfire (see split.ts). When the second pair finds its shard, both pairs
 * meet again at Lanternrest and the chapter ends.
 *
 * Flags, in story order. North: ch6_start (and split) > frostmarch_seen > hearth_met > met_thane >
 * vault_seen > rime_a > rime_b, rime_c > beat_rimehorn > frost_found (shard4). South: tidewell_met >
 * met_pell (archivekey) > saltmere_seen > archive_open > archive_seen > arch_a > arch_b, arch_c >
 * beat_murkmother > tide_found (shard5). Then reunited > chapter6_done.
 * Optional: chapel_quest > beat_hoarwraith > censer_found (Tobin's relic, the frozen chapel),
 * wreck_quest > beat_gristle > gull_reward (Vex's old crew, the Black Gull wreck), and the
 * Hearthwick and Tidewell bounties.
 */
import { BOUNTIES, bountyStatus } from '../data/bounties';
import { ITEMS } from '../data/items';
import { NORTH_START, SOUTH_START } from '../data/maps6';
import { addItem, hasFlag, healAll, setFlag, type GameState } from './state';
import { attuneScene } from './attunescene';
import type { Ctx } from './scripts';
import { bountyBoard } from './scripts3';
import { chapterDone } from './chapterend';
import { CH7 } from './scripts7';
import { awayNames, catchUp, isSplit, reunite, splitParty, switchPairs } from './split';

const has = (c: Ctx, f: string) => hasFlag(c.st, f);
const flag = (c: Ctx, f: string) => setFlag(c.st, f);
const inParty = (c: Ctx, id: string) => c.st.party.some((h) => h.id === id);

/**
 * Chapter 6 is open in play: chapter 5's ending (or Ysolde, for a save that finished chapter 5 before
 * this) splits the party. Set this to false to close it again; tests and e2e also open it with `ch6_open`.
 */
export const CH6_OPEN = true;
export const ch6Open = (st: GameState) => CH6_OPEN || hasFlag(st, 'ch6_open');

/** The night still holds: story fights open deep in the Dusk. */
const DUSK = -60;

/** The pair that goes north; the other two go south. */
export const NORTH_PAIR = ['kael', 'tobin'];

async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

/** Fight a Hearthwick or Tidewell bounty monster standing on the map, from the Dusk. */
async function hunt(c: Ctx, id: string, growl: string, town: string) {
  const b = BOUNTIES.find((x) => x.id === id)!;
  if (bountyStatus(c.st, id) !== 'hunting') return;
  c.shake();
  await c.say(growl, b.name);
  const r = await c.battle(b.troop, { music: 'boss', tide: DUSK });
  if (r !== 'win') return;
  flag(c, `bounty_slain:${id}`);
  c.refresh();
  await c.say(`${b.name} is beaten! Report back to the board in ${town} to claim the reward.`, '');
}

/** Pull one of the vault levers (they open a portcullis or drain a flooded passage). */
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

/**
 * Switch to the other pair (from a campfire). The pair being played waits where it stands; play goes on
 * wherever the other pair stopped. A warp ends the running script.
 */
export async function switchScene(c: Ctx, why?: string) {
  if (!isSplit(c.st)) return;
  await c.say(why ?? `The fire burns low. Meanwhile, ${awayNames(c.st)}...`, '');
  const to = switchPairs(c.st)!;
  await c.warp(to.map, to.x, to.y, to.dir);
}

/** Hearthwick's sled and Tidewell's barge back to Lanternrest, once the chapter is over. */
async function rideBack(c: Ctx, line: string, who: string) {
  if (await c.ask(line, who)) await c.warp('lanternrest', 13, 9, 'down');
}

/** After a shard is found: on to the other pair, or home to Lanternrest if both shards are found. */
async function shardFound(c: Ctx) {
  if (has(c, 'frost_found') && has(c, 'tide_found')) {
    reunite(c.st);
    flag(c, 'reunited');
    healAll(c.st);
    const ups = catchUp(c.st);
    healAll(c.st);
    await c.say('Both pairs ride for Lanternrest, one down the sled road and one up the river on the lamplighters\' barge.', '');
    for (const m of ups) await c.say(`The pair that waited kept training. ${m}`, '');
    await c.warp('lantern_hall', 5, 6, 'up', 'ch6Reunion');
    return;
  }
  await switchScene(c, `Meanwhile, far to the ${has(c, 'frost_found') ? 'south' : 'north'}, ${awayNames(c.st)} are still searching...`);
}

export const CH6: Record<string, (c: Ctx) => Promise<void>> = {
  // ------------------------------------------------------------ the split (called by chapter 5's ending)
  async ch6Begin(c) {
    if (has(c, 'ch6_start') || !ch6Open(c.st)) return;
    flag(c, 'ch6_start');
    await c.say('The lamplighters keep a sled road to the north and a barge on the river south. Both can leave within the hour.', 'Warden Ysolde');
    await c.say('Kael and I go north. If the vault up there is ice and old stone, I want a healer who can stand the cold.', 'Tobin');
    await c.say('...You volunteered yourself. Tobin, you hate the cold.', 'Kael');
    await c.say('I hate a lot of things. I\'m going anyway.', 'Tobin');
    await c.say('Then Vex and I take the Archive. Books and water. What could go wrong?', 'Lyra');
    await c.say('Everything. I\'ll bring rope.', 'Vex');
    await c.say('Whoever finds their shard first, don\'t wait around being heroic. Come back here.', 'Kael');
    splitParty(c.st, NORTH_PAIR, SOUTH_START);
    flag(c, 'split');
    c.refresh();
    if (isSplit(c.st)) {
      await c.say('The party splits up. Kael and Tobin head north to the Frostmarch; Lyra and Vex head south to Tidewell.', '');
      await c.say('Rest at any campfire to switch to the other pair. Gold and the bag are shared: the lamplighters carry parcels both ways.', '');
    }
    await c.warp(NORTH_START.map, NORTH_START.x, NORTH_START.y, NORTH_START.dir, 'frostmarchEnter');
  },

  // ------------------------------------------------------------ the Frostmarch
  async frostmarchEnter(c) {
    flag(c, 'frostmarch_seen');
    await c.say('Two days on the sled road. The lamplighters turn back at the edge of the snow, and the rest is on foot.', '');
    if (inParty(c, 'tobin')) await c.say('I can\'t feel my nose. Is it still there? Don\'t look. Just tell me.', 'Tobin');
    await c.say('The Frostmarch. Snow to the knees, and the sky as black here as everywhere else.', '');
    await c.say('Smoke to the east. A village. And north, up that path, something glitters in the dark.', 'Kael');
    if (inParty(c, 'tobin')) await c.say('Village first. Village with fires. Please.', 'Tobin');
  },
  async huntFrostjaw(c) {
    await hunt(c, 'frostjaw', 'A white shape rises out of the snowdrift, much too big to be a wolf. Then it opens its mouth.', 'Hearthwick');
  },

  // ------------------------------------------------------------ Hearthwick
  /** the arch in the ice stays shut until the Thane has said her word */
  async vaultSealed(c) {
    await c.say('An arch of blue ice, shut from side to side. There is no handle, no lock and no hinge. It hums a little when you lean on it.', '');
    await c.say('Somebody must know how this opens. Let\'s ask in the village, to the east.', 'Kael');
  },
  async hearthArrive(c) {
    flag(c, 'hearth_met');
    await c.say('Strangers! From the south, in the Long Night? You\'re either very brave or very lost.', 'Gate Warden');
    await c.say('Bit of both.', 'Kael');
    await c.say('Ha! Go and warm up. The Thane will want to hear how things stand down there.', 'Gate Warden');
  },
  async hwGate(c) {
    if (has(c, 'chapter6_done')) return rideBack(c, 'The sled\'s waiting if you want it. Back down to Lanternrest?', 'Gate Warden');
    await c.say('Keep to the fires. The cold out there has teeth since the sun went.', 'Gate Warden');
  },
  async thane(c) {
    if (!has(c, 'met_thane')) {
      flag(c, 'met_thane');
      await c.say('I am Brynja, Thane of Hearthwick. Lanternrest\'s riders said you would come. I didn\'t believe them. Nobody comes north in winter, and this is the worst winter there has ever been.', 'Thane Brynja');
      await c.say('We\'re looking for the Rimeglass Vault. There\'s a piece of the Dawnshard sleeping in it.', 'Kael');
      await c.say('The Vault is up the north path. The old Keepers sealed it with ice that never melts, and gave the word that opens it to the Thane of this house. My grandmother called it the Cold Heart.', 'Thane Brynja');
      await c.say('A week ago a man in grey came asking for it. He walked up the path and came back down an hour later, white with frost and in a rage. The Vault would not open for him.', 'Thane Brynja');
      await c.say('Morvane\'s men. Then the shard is still there.', 'Kael');
      if (inParty(c, 'tobin')) await c.say('Or he went to get a bigger key.', 'Tobin');
      await c.say('Then I had better say it to somebody I like the look of. My mother made me learn it before she taught me to ride. I have never once spoken it.', 'Thane Brynja');
      await c.say('She leans close and says one short word. It sounds like a stone dropped in a well. Far away up the valley, something cracks.', '');
      await c.say('There. It will be open when you get there. Now I have to learn to be a Thane with no secrets.', 'Thane Brynja');
      await c.say('Take these. Fire in a bottle. The things in that vault hate it.', 'Thane Brynja');
      await give(c, 'fireflask', 3);
      return;
    }
    if (has(c, 'frost_found')) await c.say('The Vault is quiet. Whatever you took out of it, take it far from here, and good luck to you.', 'Thane Brynja');
    else await c.say('The Vault is up the north path, past the frozen lake. Light a fire before you go in.', 'Thane Brynja');
  },
  async hearthInn(c) {
    await c.inn(50, 'Innkeeper');
  },
  async hwTrapper(c) {
    await c.say('The goats are disappearing. Not wandering off. Disappearing. Check the board if you want to earn your supper.', 'Trapper');
  },
  async hwChild(c) {
    await c.say('Grandmother says when the sun comes back I can see the colour of the snow. Is it a colour? I think it\'s a colour.', 'Hearthwick Child');
  },
  async hwHunter(c) {
    await c.say('Ice golems out on the march. Swing at them with steel, you\'ll break the steel. Swing with fire, you\'ll break the golem.', 'Hunter');
  },
  async hwWoman(c) {
    await c.say('My husband went up to the Vault on a dare, when we were young. He says he heard it breathing.', 'Villager');
  },
  async hearthGrocer(c) {
    await c.say('Tonics and fire. That\'s all anybody buys up here.', 'Grocer Ulf');
    await c.shop('hearthItems', 'Grocer Ulf');
  },
  async hearthSmith(c) {
    await c.say('Ice-forged steel. Quenched in snowmelt. It holds an edge in the cold when southern steel goes brittle.', 'Smith Eirik');
    await c.shop('hearthSmith', 'Smith Eirik');
  },
  async hearthBoard(c) {
    await bountyBoard(c, 'hearthwick');
  },
  async sigrun(c) {
    // Tobin's relic: the frozen chapel of his order's founder (optional)
    if (!has(c, 'chapel_quest')) {
      flag(c, 'chapel_quest');
      await c.say('A healer\'s hood! I haven\'t seen that green since I was a girl. You\'re one of Saint Aldine\'s, aren\'t you?', 'Old Sigrun');
      if (inParty(c, 'tobin')) await c.say('I... yes. The order raised me. How do you know her name?', 'Tobin');
      await c.say('She built her first chapel here, before the order went south. Up the west path, in the snow. It froze over in the cold. Something lives in it now. Something that sings.', 'Old Sigrun');
      await c.say('Her censer is still on the altar. They say whoever carries it isn\'t afraid of anything.', 'Old Sigrun');
      if (inParty(c, 'tobin')) await c.say('...I would like to be not afraid of anything.', 'Tobin');
      return;
    }
    if (has(c, 'censer_found')) await c.say('You brought her light back to us. She\'d have liked you, boy.', 'Old Sigrun');
    else await c.say('The chapel is up the west path, the one with the arch. Be careful. The singing gets in your head.', 'Old Sigrun');
  },

  // ------------------------------------------------------------ the Rimeglass Vault
  async vaultEnter(c) {
    flag(c, 'vault_seen');
    await c.say('Walls of blue ice, clear enough to see things frozen deep inside. Old things. Some of them have teeth.', '');
    await c.say('The way down is behind that gate. There\'ll be a lever. There\'s always a lever.', 'Kael');
  },
  async rimeGate(c) {
    if (has(c, 'rime_a')) return;
    await c.say('An iron gate, frozen into the floor. It won\'t move by hand.', '');
  },
  async rimeLeverA(c) {
    await lever(c, 'rime_a', 'the ice cracks and an iron gate grinds up into the ceiling');
  },
  async rimeLeverB(c) {
    await lever(c, 'rime_b', 'a gate in the west wall shudders open');
  },
  async rimeLeverC(c) {
    await lever(c, 'rime_c', 'a gate in the east wall shudders open');
  },
  async rimehorn(c) {
    if (has(c, 'beat_rimehorn')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('Something huge uncurls in front of the shrine. Frost pours off its horns like smoke.', '');
    await c.say('It\'s guarding the shard. Or the shard\'s guarding it.', 'Kael');
    if (inParty(c, 'tobin')) await c.say('I\'m not going to freeze. I\'m not going to freeze. Kael, I\'m right behind you.', 'Tobin');
    const r = await c.battle('boss_rimehorn', { music: 'boss', noRun: true, tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_rimehorn');
    c.refresh();
    await c.say('Rimehorn falls with a crash like a frozen river breaking. Behind it, the shrine begins to glow.', '');
  },
  async frostShrine(c) {
    if (!has(c, 'beat_rimehorn')) {
      await c.say('A shrine of clear ice. Something bright is sealed deep inside it.', '');
      return;
    }
    if (has(c, 'frost_found')) {
      await c.say('The shrine is empty now, and slowly, finally, it has begun to melt.', '');
      return;
    }
    flag(c, 'frost_found');
    c.sfx('holy');
    c.flash(0xd0f0ff);
    await c.say('The ice opens like a hand. Inside, cold and bright as a winter star, is a shard of the Dawnshard.', '');
    await give(c, 'shard4');
    await attuneScene(c, 'shard4');
    c.music(null);
    c.shake();
    await c.say('Clever children.', 'Lord Morvane');
    await c.say('A shadow stands where the ice was. It is Morvane, and it is not: a shape of smoke wearing his voice.', '');
    await c.say('The Keepers sealed this place against me. Not against you. So I let you open it.', 'Lord Morvane');
    await c.say('Then you lose. We have it.', 'Kael');
    await c.say('For now. Carry it well. It\'s heavier than it looks.', 'Lord Morvane');
    await c.say('The shadow comes apart in the cold air.', '');
    if (inParty(c, 'tobin')) await c.say('He wanted us to find it. Why would he want us to find it?', 'Tobin');
    await c.say('I don\'t know. But we got here first. Let\'s hope the others do too.', 'Kael');
    await shardFound(c);
  },

  // ------------------------------------------------------------ the frozen chapel (optional)
  async hoarwraith(c) {
    if (has(c, 'beat_hoarwraith')) return;
    c.face('player', 'up');
    await c.say('A pale shape kneels at the altar, singing without breath. It turns. It has no face, only frost.', '');
    await c.say('Stay. Stay. The cold is quiet. The cold doesn\'t hurt any more.', 'The Hoarwraith');
    if (inParty(c, 'tobin')) await c.say('No. It hurts. That\'s how you know you\'re still alive. Get away from her altar.', 'Tobin');
    if (inParty(c, 'kael')) await c.say('Fire for the frost, Tobin. Once that cracks, give it your holy light.', 'Kael');
    const r = await c.battle('boss_hoarwraith', { music: 'boss', tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_hoarwraith');
    c.refresh();
    await c.say('The singing stops. The chapel is very quiet, and somehow a little warmer.', '');
  },
  async censerAltar(c) {
    if (!has(c, 'beat_hoarwraith')) {
      await c.say('An altar crusted in frost. Something rests on it under the ice.', '');
      return;
    }
    if (has(c, 'censer_found')) {
      await c.say('A bare altar. Someone has scratched a small sun into the stone, a long time ago.', '');
      return;
    }
    flag(c, 'censer_found');
    c.sfx('holy');
    await c.say('Under the frost lies a little bronze censer. When it is lifted, it is warm.', '');
    await give(c, 'saintcenser');
    if (inParty(c, 'tobin')) {
      await c.say('It\'s just a lamp. A little lamp. She carried this into the cold, all alone, and lit it.', 'Tobin');
      await c.say('Feels like you\'d have done the same.', 'Kael');
      await c.say('...Maybe I would. Maybe I just did.', 'Tobin');
    }
  },

  // ------------------------------------------------------------ Tidewell
  async tideArrive(c) {
    flag(c, 'tidewell_met');
    await c.say('Tidewell sits on stilts above the tide flats. Every house hangs a lantern, and every lantern sways.', '');
    await c.say('Smells like fish and wet rope. I love it already.', 'Vex');
    await c.say('The lamplighters said to ask for the Archivist. The big house in the middle.', 'Lyra');
  },
  async twDockhand(c) {
    if (has(c, 'chapter6_done')) return rideBack(c, 'Barge is ready when you are. Up the river to Lanternrest?', 'Dockhand');
    await c.say('The barge goes back up the river when you\'re ready. No hurry. The tide doesn\'t care what time it is any more.', 'Dockhand');
  },
  async twKid(c) {
    await c.say('The sea came up the night the sun went out. It came up over the old library and it never went back down!', 'Tidewell Kid');
  },
  async twFisher(c) {
    await c.say('Out in the Saltmere the crabs have gone mad. And big. Mostly big.', 'Fisher');
  },
  async twNetter(c) {
    await c.say('We mend nets by lantern now. Mend them by lantern, fish by lantern, sleep by lantern. I miss being bored in the sunshine.', 'Net Mender');
  },
  async twOldSalt(c) {
    await c.say('Vex? Little Vex who ran letters for the Gulls? Ha! Look at you. Still owe old Quill money, I bet.', 'Old Cuttle');
    if (inParty(c, 'vex')) await c.say('Paid. Mostly. Pretty much paid.', 'Vex');
  },
  async tideInn(c) {
    await c.inn(50, 'Innkeeper');
  },
  async tideGrocer(c) {
    await c.say('Everything for the shallows: tonics, ethers, smoke for when the crabs get ideas.', 'Grandma Wrack');
    await c.shop('tideItems', 'Grandma Wrack');
  },
  async tideSmith(c) {
    await c.say('Shell-hard and sea-sharp. I make knives from the coral out on the reef. Don\'t ask how I get it.', 'Smith Coralie');
    await c.shop('tideSmith', 'Smith Coralie');
  },
  async tideBoard(c) {
    await bountyBoard(c, 'tidewell');
  },
  async pell(c) {
    if (!has(c, 'met_pell')) {
      flag(c, 'met_pell');
      await c.say('Shard-seekers? In my house? Sit, sit, mind the books. Everything is books.', 'Archivist Pell');
      await c.say('The Sunken Archive is where the first Keepers wrote everything down. When the sea rose on the first night, it went under, and the sea gate closed on it.', 'Archivist Pell');
      await c.say('There\'s a shard down there. We think. In the Drowned Vault, at the bottom.', 'Lyra');
      await c.say('My grandfather\'s grandfather was the last Archivist to go in. He left this key. It opens the sea gate, if you\'re foolish enough to walk in after it.', 'Archivist Pell');
      await give(c, 'archivekey');
      await c.say('Something big lives in the Drowned Vault now. Grey men came in a boat last week. Only the boat came back.', 'Archivist Pell');
      if (inParty(c, 'vex')) await c.say('Great. Love that. Very encouraging.', 'Vex');
      return;
    }
    if (has(c, 'tide_found')) await c.say('If there\'s a book down there about how all this ends, I\'d very much like you to bring it back.', 'Archivist Pell');
    else await c.say('Out through the Saltmere, then north to the sea gate. Turn the key in the gate and the steps will drain.', 'Archivist Pell');
  },
  async marrow(c) {
    // Vex's old crew: the Black Gull went down with its captain (optional)
    if (!has(c, 'wreck_quest')) {
      flag(c, 'wreck_quest');
      await c.say('Well, well. Vex. The Gulls\' best runner, back in Tidewell. Are you here to pay me what you owe?', 'Quill');
      if (inParty(c, 'vex')) await c.say('I paid Captain Gristle every coin, Quill. You know I did.', 'Vex');
      await c.say('So you did. That was the first Black Gull. When Merrow took the name and the book off him, Gristle kept the old ship, and he sailed her out the night the sun went. She went down on the Saltmere shoals.', 'Quill');
      await c.say('Only... the crew still walk the wreck at low tide. And they say Gristle is still at the wheel, counting.', 'Quill');
      await c.say('Put him to rest, and you can keep his cutlass. I\'ll call us square for good.', 'Quill');
      return;
    }
    if (has(c, 'beat_gristle') && !has(c, 'gull_reward')) {
      flag(c, 'gull_reward');
      await c.say('It\'s done, then. The old crook. He was a good captain, once.', 'Quill');
      await c.say('Here. He\'d want it used by someone quick. Never by someone honest, mind.', 'Quill');
      await give(c, 'gullsdue');
      if (inParty(c, 'vex')) await c.say('Square, Quill?', 'Vex');
      await c.say('Square, Vex.', 'Quill');
      return;
    }
    if (has(c, 'gull_reward')) await c.say('Don\'t look at me like that. I said we were square. Buy a drink, though.', 'Quill');
    else await c.say('The wreck lies on the south shore of the Saltmere. You\'ll see the mast at low tide.', 'Quill');
  },

  // ------------------------------------------------------------ the Saltmere
  async saltmereEnter(c) {
    flag(c, 'saltmere_seen');
    await c.say('The Saltmere: flats and pools and black water, all the way to a stone gate in the north half under the sea.', '');
    await c.say('That gate is the Archive. And that thing in the pool is looking at us.', 'Lyra');
    if (inParty(c, 'vex')) await c.say('Let it look. I\'m prettier than it is.', 'Vex');
  },
  async seaGate(c) {
    if (has(c, 'archive_open')) return;
    if ((c.st.inv.archivekey ?? 0) <= 0) {
      await c.say('A stone gate stands in the water, carved with a closed book. The steps behind it are under the sea.', '');
      return;
    }
    flag(c, 'archive_open');
    c.shake();
    c.sfx('door');
    c.refresh();
    await c.say('The Archivist\'s key turns with a grinding sound. Deep below, something opens, and the water drains from the steps with a long sigh.', '');
  },
  async huntReefking(c) {
    await hunt(c, 'reefking', 'The rock in the shallows stands up. It has a crown of coral and claws like anchors.', 'Tidewell');
  },

  // ------------------------------------------------------------ the Sunken Archive
  async archiveEnter(c) {
    flag(c, 'archive_seen');
    await c.say('Shelves of drowned books, rows and rows of them, swaying with weed. The water has gone, but it left everything wet and green.', '');
    await c.say('The stairs down are flooded. There must be drains. Look for a lever.', 'Lyra');
    if (inParty(c, 'vex')) await c.say('I said I\'d bring rope. Nobody said anything about levers.', 'Vex');
  },
  async archLeverA(c) {
    await lever(c, 'arch_a', 'water gurgles away down a drain, and the stair well empties');
  },
  async archLeverB(c) {
    await lever(c, 'arch_b', 'a flooded passage to the west drains away');
  },
  async archLeverC(c) {
    await lever(c, 'arch_c', 'a flooded passage to the east drains away');
  },
  async murkmother(c) {
    if (has(c, 'beat_murkmother')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('The pools on either side of the vault bubble. Then something rises out of them: arms, and more arms, and two pale eyes.', '');
    await c.say('Every grey man who came down here is in there somewhere, isn\'t he.', 'Lyra');
    if (inParty(c, 'vex')) await c.say('Don\'t think about it. Burn it. Then think about it.', 'Vex');
    const r = await c.battle('boss_murkmother', { music: 'boss', noRun: true, tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_murkmother');
    c.refresh();
    await c.say('Murkmother sinks back into the pools, and the pools drain away to nothing.', '');
  },
  async tideShrine(c) {
    if (!has(c, 'beat_murkmother')) {
      await c.say('A shrine of green bronze, beaded with sea water. Something inside it rises and falls, like breath.', '');
      return;
    }
    if (has(c, 'tide_found')) {
      await c.say('The shrine stands open and dry.', '');
      return;
    }
    flag(c, 'tide_found');
    c.sfx('holy');
    c.flash(0xc0fff0);
    await c.say('The bronze doors swing open. Inside, rising and falling like a tide, is a shard of the Dawnshard.', '');
    await give(c, 'shard5');
    await attuneScene(c, 'shard5');
    c.music(null);
    c.shake();
    await c.say('Well. I lost a wager.', 'Sable');
    await c.say('The air folds, and Sable steps out of it, as calm as if she had come in by the door.', '');
    await c.say('He said the two of you would find it. I said the sea would eat you first. Morvane is very rarely wrong. It is one of his most irritating qualities.', 'Sable');
    await c.say('If you want it, come and take it.', 'Lyra');
    await c.say('Oh, no. I am not here for the shard. I am here to look at you. Next time, I will be here for you.', 'Sable');
    await c.say('She is gone again.', '');
    if (inParty(c, 'vex')) await c.say('I hate that trick. I want that trick.', 'Vex');
    await shardFound(c);
  },

  // ------------------------------------------------------------ the Black Gull wreck (optional)
  async gristle(c) {
    if (has(c, 'beat_gristle')) return;
    c.face('player', 'up');
    await c.say('A drowned man in a captain\'s coat sits on a sea chest, counting coins that are not there.', '');
    await c.say('...forty-one, forty-two... Vex? Little Vex! Come to pay up? Everyone pays up, in the end.', 'Captain Gristle');
    if (inParty(c, 'vex')) await c.say('I paid you, Captain. Every coin. Time to stop counting.', 'Vex');
    const r = await c.battle('boss_gristle', { music: 'boss', tide: DUSK });
    if (r !== 'win') return;
    flag(c, 'beat_gristle');
    c.refresh();
    await c.say('The captain lays down his coins, one by one, and is gone. The wreck creaks, and settles.', '');
    await c.say('Quill will want to know.', 'Lyra');
  },

  // ------------------------------------------------------------ after the chapter: the lamplighters' roads stay open
  async lampCarter(c) {
    await c.say('The sled road north and the river barge south still run. Where to?', 'Lamplighter Carter');
    const pick = await c.choose(['Hearthwick (north)', 'Tidewell (south)', 'Stay here'], 'Travel');
    if (pick === 0) await c.warp('hearthwick', 1, 9, 'right');
    else if (pick === 1) await c.warp('tidewell', 13, 16, 'up');
  },

  // ------------------------------------------------------------ together again
  async ch6Reunion(c) {
    if (has(c, 'chapter6_done')) return;
    flag(c, 'chapter6_done');
    await c.say('Kael! Tobin! You look half frozen.', 'Lyra');
    await c.say('You look half drowned.', 'Tobin');
    await c.say('Fully drowned, at one point. Briefly.', 'Vex');
    await c.say('Two shards out of the cold and the deep. Morvane still holds the other three, and Sable is still out there.', 'Warden Ysolde');
    await c.say('He let us take them. Both of them. That\'s what worries me.', 'Kael');
    await c.say('Then let us make sure he regrets it. The old books say the Dawnshard was forged, once. If it was forged once, it can be forged again.', 'Warden Ysolde');
    await chapterDone(c, 6);
    await CH7.ch7Begin(c);
  },
};
