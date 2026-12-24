/**
 * Story and dialogue. Each script is an async function given a context with the things a
 * scene can do: talk, ask, give items, start battles, open shops, set story flags.
 */
import { CLASSES } from '../data/classes';
import type { Dir } from '../data/maps';
import { healAll, newHero, type GameState } from './state';
import { CH3 } from './scripts3';
import { CH4 } from './scripts4';
import { CH5 } from './scripts5';
import { CH6 } from './scripts6';
import { CH7 } from './scripts7';
import { CH8 } from './scripts8';
import { CH9 } from './scripts9';
import { PROJECT_SCENES, withProjects } from './projects';
import { CH10 } from './scripts10';
import { REMATCH } from './rematch';
import type { Battle, Memory } from './battle';
import type { Choice, ChoiceOpts } from '../data/notice';
import { chapterDone } from './chapterend';
import { chapelRest } from './rest';
import { attuneScene } from './attunescene';
import { flag, give, has } from './scriptkit';
import { SCRIPTS } from './scriptbook';
import { withEras } from './eras';
import { shardLeft } from './mainstory';
import { LATER } from './later';

export interface Ctx {
  st: GameState;
  say(text: string, who?: string): Promise<void>;
  ask(text: string, who?: string): Promise<boolean>;
  choose(options: (string | Choice)[], title?: string, o?: ChoiceOpts): Promise<number>;
  shop(id: string, who: string): Promise<void>;
  inn(price: number, who: string): Promise<void>;
  /** loseOk: a story fight the party is meant to lose; losing doesn't end the game */
  battle(troop: string, opts?: { music?: string; noRun?: boolean; tide?: number; loseOk?: boolean; /** the last battle: towns that light their lamps as it goes on */ lights?: string[]; /** the story goes straight on after a win: no fanfare */ onward?: boolean; /** a random fight on this map (its id) */ roam?: string; /** a fight the story means to be lost: over after this many rounds, with this line */ ends?: Battle['ends']; /** a boss met again after the end, this much stronger */ memory?: Memory; /** the map whose backdrop to fight on, if not this one */ at?: string; /** called once a win has been paid out, before the card */ won?: () => void }): Promise<'win' | 'lose' | 'escape'>;
  refresh(): void;
  fadeOut(ms?: number): Promise<void>;
  fadeIn(ms?: number): Promise<void>;
  wait(ms: number): Promise<void>;
  music(name: string | null): void;
  sfx(name: string): void;
  toast(s: string): void;
  /** move to another map; this ends the running script, so `then` names a script to carry on with there */
  warp(map: string, x: number, y: number, dir?: Dir, then?: string): Promise<void>;
  /** turn the speaking NPC (or the player) */
  face(id: 'player' | string, dir: Dir): void;
  /** walk an NPC by steps, e.g. ['left','left'] */
  walk(id: string, steps: Dir[]): Promise<void>;
  shake(): void;
  flash(color?: number): void;
  /** the credits; when they are over the game carries on from where the party is saved */
  ending(): Promise<void>;
}

/** A new hero joins at `level`, or close to the leader's level if the party is further along. */
async function join(c: Ctx, id: string, level: number) {
  if (c.st.party.some((h) => h.id === id)) return;
  c.st.party.push(newHero(id, Math.max(level, (c.st.party[0]?.level ?? 1) - 1)));
  c.sfx('levelup');
  await c.say(`${CLASSES[id].hero} the ${CLASSES[id].className} joined the party!`);
  c.refresh();
}

const CH12: Record<string, (c: Ctx) => Promise<void>> = {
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
    // chapter 10: the way in for saves already past chapter 9, and the morning after
    if (has(c, 'chapter9_done') && !has(c, 'ch10_start')) return CH10.ch10Begin(c);
    if (!has(c, 'beat_mossback')) {
      await c.say('Mosslight Cave is north, along the road. Be careful in the dark down there.', 'Elder Maren');
      return;
    }
    if (shardLeft(c.st)) {
      // (the pass is already open in saves from before she asked for it)
      await c.say(has(c, 'pass_open') ? 'You beat the beast, and I sent you off over the pass, and nobody thought to ask me where the shard was. It is still down there, isn\'t it?' : 'You beat the beast in the cave? Well done, both of you! And the shard? ...You left it where it was?', 'Elder Maren');
      await c.say('Go back to the bottom of Mosslight Cave, and take it from its stone. It must not lie there for just anybody to find.', 'Elder Maren');
      return;
    }
    if (!has(c, 'pass_open')) {
      flag(c, 'pass_open');
      await c.say('The Ember Shard... you found it! Feel how warm it is.', 'Elder Maren');
      await c.say('When you lifted it, the whole valley shook. A scout says the rockslide blocking the eastern pass has tumbled away.', 'Elder Maren');
      await c.say('The next fragment fell near Port Wyn, beyond the pass. Sister Odile keeps the chapel there. She has studied the Dawnshard longer than I have.', 'Elder Maren');
      await c.say('This is only the beginning, both of you. I am proud of you.', 'Elder Maren');
      await chapterDone(c, 1);
      return;
    }
    if (has(c, 'shard2')) {
      await c.say('Two shards! And the storm over the eastern sea is gone. Odile wrote to me by gull. She speaks well of you.', 'Elder Maren');
      return;
    }
    await c.say('Port Wyn lies east, through the pass. Find Sister Odile at the chapel. May the dawn light your way.', 'Elder Maren');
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
    if (has(c, 'long_night_over')) return CH10.vgGrocer(c);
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
    if (!has(c, 'shard1') && (has(c, 'shards_taken') || c.st.inv.shard1 > 0)) {
      // never picked up in time: it went with the others in chapter 5, and Ansa has remade it since
      flag(c, 'shard1');
      c.refresh();
    }
    if (has(c, 'shard1')) {
      await c.say('The stone where the Ember Shard rested is cool and empty now.');
      return;
    }
    flag(c, 'shard1');
    c.flash(0xffd080);
    await give(c, 'shard1');
    await c.say('It\'s warm, like holding a little sun. Kael, it\'s... leaning toward you?', 'Lyra');
    await attuneScene(c, 'shard1');
    await c.say('We should take it back to the Elder.', 'Lyra');
  },
  // ------------------------------------------------------------ chapter 2: Port Wyn
  async wynGuard(c) {
    if (has(c, 'beat_stormwing')) await c.say('The sky\'s clear over the tower for the first time in weeks. Was that you? Drinks are on me.', 'Guard');
    else if (has(c, 'bridge_fixed')) await c.say('Bram\'s crew got the north bridge up. The tower is past it, up in the hills. Mind the harpies.', 'Guard');
    else await c.say('Welcome to Port Wyn. Mind the gulls. Ever since the sky cracked there\'s been a storm parked over Windspire Tower, and no ship will sail.', 'Guard');
  },
  async wynSmith(c) {
    await c.say('Steel from the southern forges, before the storm cut us off. Best you\'ll find this side of the sea.', 'Smith Ilse');
    await c.shop('wynSmith', 'Smith Ilse');
  },
  async wynGrocer(c) {
    await c.say('Tonics, feathers, flasks of fire. Sailors swear by all three.', 'Jessamy');
    await c.shop('wynItems', 'Jessamy');
  },
  async wynInn(c) {
    await c.inn(20, 'Innkeeper');
  },
  async bard(c) {
    await c.say('I\'m writing a ballad about the storm. So far it rhymes "Windspire" with "rather dire". Work in progress.', 'Bard');
  },
  async fisher(c) {
    // side quest: Nell's son Corin went pearl diving in Gullcliff Grotto
    if (has(c, 'corin_home') && !has(c, 'grotto_reward')) {
      flag(c, 'grotto_reward');
      await c.say('You brought my Corin back! He told me about the big... thing. In the pool. He is grounded until he is forty.', 'Fisher Nell');
      await c.say('Here. His grandfather found this in the grotto, back when it was safe. And take this for your trouble.', 'Fisher Nell');
      await give(c, 'pearlcharm');
      c.st.gold += 300;
      c.sfx('buy');
      await c.say('Received 300 G!');
      return;
    }
    if (!has(c, 'corin_home')) {
      const calm = has(c, 'beat_stormwing');
      if (!has(c, 'grotto_quest')) {
        flag(c, 'grotto_quest');
        await c.say(calm ? 'The fish are back, thousands of them, and I can\'t bring myself to cast a net. Three weeks we went without a catch.' : 'Three weeks without a catch. The wind off that tower blows every boat straight back to the dock.', 'Fisher Nell');
        await c.say('So my boy Corin took it into his head to dive for pearls in Gullcliff Grotto. The cave in the hills south of the road, just west of here.', 'Fisher Nell');
        await c.say('That was yesterday morning. He isn\'t back. Folk say something big moved into the tide pool down there... Please, if you\'re heading that way.', 'Fisher Nell');
      } else await c.say(calm ? 'The storm\'s gone and he still isn\'t home. Gullcliff Grotto, in the hills south of the road, west of town. Please find my Corin.' : 'Gullcliff Grotto is in the hills south of the road, west of town. Please find my Corin.', 'Fisher Nell');
      return;
    }
    if (has(c, 'beat_stormwing')) await c.say('The fish are back! Thousands of them. Whatever you did up there, thank you.', 'Fisher Nell');
    else await c.say('Still no fish, with that wind. But I\'ve got my boy back, so let it blow.', 'Fisher Nell');
  },
  async tidemaw(c) {
    if (has(c, 'beat_tidemaw')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('*GLORP... GLUBBB*', 'Tidemaw');
    await c.say('Help! It\'s been sitting there all night! It ate my bag! With my lunch in it!', 'Corin');
    await c.say('Hang on, kid. We\'ll get it to move.', 'Kael');
    const r = await c.battle('boss_tidemaw', { music: 'boss' });
    if (r === 'win') {
      flag(c, 'beat_tidemaw');
      c.refresh();
      await c.say('It slid back into the deep water. I don\'t think it\'ll be back for a while.', 'Lyra');
    }
  },
  async corin(c) {
    if (!has(c, 'beat_tidemaw')) {
      await c.say('Don\'t go near the pool! There\'s a giant frog thing and it hates everybody!', 'Corin');
      return;
    }
    await c.say('You beat it! You actually beat it! Wait until I tell Mum. Actually... maybe I won\'t tell Mum.', 'Corin');
    await c.say('I\'m going home. Thanks! Mum\'s on the docks in Port Wyn. She\'ll want to thank you.', 'Corin');
    await c.fadeOut(300);
    flag(c, 'corin_home');
    c.refresh();
    await c.fadeIn(300);
  },
  async corinHome(c) {
    if (has(c, 'beat_stormwing')) await c.say('Mum says I can go out on the boat again now the storm\'s gone. Fishing. Not diving. Definitely not diving.', 'Corin');
    else await c.say('I\'m never diving again. Well. Maybe once more. In a puddle.', 'Corin');
  },
  async oldsalt(c) {
    if (has(c, 'shard2')) await c.say('With the storm gone, ships can sail south again. The old route goes past the Ashlands. Nobody likes that route.', 'Old Salt');
    else await c.say('Forty years at sea and I never saw a storm sit still. Something up in that tower is breathing it out, mark my words.', 'Old Salt');
  },
  async tess(c) {
    await c.say('Sister Odile has a big book with drawings of the Dawnshard. She let me look once. It had pictures of monsters too!', 'Tess');
  },
  async rowan(c) {
    await c.say('There\'s a chest on the far dock. The boards are wobbly though. I\'m not scared. I just don\'t want to.', 'Rowan');
  },
  async netter(c) {
    await c.say('Fire flasks from the market work a treat on anything hairy. Wolves, mostly. And my brother-in-law.', 'Netmender');
  },
  async gran(c) {
    await c.say('Tobin? Odile\'s boy at the chapel. Sweet lad, heals a scraped knee in a blink. Faints at the sight of a spider.', 'Granny Wyn');
  },
  async homeSailor(c) {
    if (has(c, 'pass_open')) await c.say('Made it home! Thanks for clearing that pass. I owe you one, Brindle folk.', 'Sailor');
  },

  async odileIntro(c) {
    flag(c, 'met_odile');
    c.face('player', 'up');
    await c.say('Travellers from Brindle? Maren\'s letter said to expect you. And you carry the Ember Shard... I can feel it from here.', 'Sister Odile');
    await c.say('The second shard fell on Windspire Tower, the old watchtower north of the harbour. The same night, the storm began.', 'Sister Odile');
    await c.say('Something up there is feeding on the shard\'s power. A great beast of wind. Our fishermen have seen its wings in the lightning.', 'Sister Odile');
    await c.say('The storm also tore down the bridge on the north road. Bram, the harbourmaster, has the timber, but his crew won\'t work in the open with beasts about.', 'Sister Odile');
    await c.say('I\'ll come too. I mean... if you\'ll have me. I can heal, I know the old prayers, and I\'ve read everything about the shards.', 'Tobin');
    await c.say('Tobin, you have never been further than the fish market.', 'Sister Odile');
    await c.say('That\'s why I want to go!', 'Tobin');
    await c.say('A healer? Please, yes. Kael keeps walking into things that bite.', 'Lyra');
    await c.say('...Very well. Go with my blessing, and come back to me in one piece.', 'Sister Odile');
    await join(c, 'tobin', 6);
    await give(c, 'tonic', 2);
    await c.say('Speak to Bram at the harbour house, the one south of the square. With a guard of three, his crew might be brave enough.', 'Sister Odile');
    c.refresh();
  },
  async odile(c) {
    if (!has(c, 'met_odile')) return SCRIPTS.odileIntro(c);
    if (has(c, 'shard2') && !has(c, 'chapter2_done')) {
      flag(c, 'chapter2_done');
      await c.say('The Gale Shard! And the sky is clear. You did it, all four of you.', 'Sister Odile');
      await c.say('Look how the two shards hum when they\'re close. They want to be whole again.', 'Tobin');
      await c.say('The third fragment fell far to the south, in the Ashlands, near the old fortress of Duskhold. Ships can sail again, but no captain will go there lightly.', 'Sister Odile');
      await c.say('Rest now. When you are ready, go and see Bram at the harbour house. If anyone can find you a ship, he can.', 'Sister Odile');
      await chapterDone(c, 2);
      return;
    }
    if (has(c, 'chapter2_done')) {
      await c.say(has(c, 'ship_ready') ? 'The sea route south is open again. May the tide carry you.' : 'Bram at the harbour house may know of a ship. Go and ask him.', 'Sister Odile');
    } else if (!has(c, 'bridge_fixed')) await c.say('Bram is at the harbour house, south of the square. Ask him about the north bridge.', 'Sister Odile');
    else await c.say('Windspire is north, over the new bridge. Rest whenever you need to, the chapel is always open to you.', 'Sister Odile');
    await chapelRest(c);
  },
  async bram(c) {
    if (!has(c, 'met_odile')) {
      await c.say('Bridge? Aye, the storm took it. I\'ve the timber stacked and ready, but my lads won\'t go out there with wolves on the road. Can\'t blame them.', 'Harbourmaster Bram');
      return;
    }
    if (!has(c, 'bridge_fixed')) {
      flag(c, 'bridge_fixed');
      await c.say('Odile sent you? And young Tobin with a mace! Well, if the chapel\'s behind it...', 'Harbourmaster Bram');
      await c.say('Right, lads! Timber on the cart! These four will keep the wolves off us!', 'Harbourmaster Bram');
      await c.fadeOut(500);
      c.sfx('chest');
      await c.wait(900);
      await c.fadeIn(500);
      await c.say('There she stands. A bridge you could march an army over. The north road is open, friends.', 'Harbourmaster Bram');
      await c.say('Four? There are three of us.', 'Kael');
      await c.say('Ha! Count again when you come back. Folk have a way of turning up on that road.', 'Harbourmaster Bram');
      return;
    }
    if (has(c, 'chapter2_done') && !has(c, 'ship_ready')) return SCRIPTS.lendShip(c);
    if (has(c, 'ship_ready')) await c.say('The Gull\'s Wake still afloat? Good lass, that one. Mind the rocks off the Ashlands.', 'Harbourmaster Bram');
    else if (has(c, 'shard2')) await c.say('The harbour\'s alive again. If you ever need a ship, you come to Bram.', 'Harbourmaster Bram');
    else await c.say('The tower\'s up in the northern hills. Bring tonics. And bring them back, if you can.', 'Harbourmaster Bram');
  },

  // ------------------------------------------------------------ Windspire Tower
  async rubble(c) {
    if (has(c, 'vex_joined')) return;
    await c.say('Fallen stones block the stairs up. They look freshly piled, almost on purpose.');
  },
  async vexScene(c) {
    if (has(c, 'vex_joined')) return;
    c.face('player', 'up');
    await c.say('Hey! You! With the sword! Mind giving me a hand with this walking kettle?', '???');
    c.shake();
    await c.say('*CLANK. CLANK. CLANK.*', 'Rust Knight');
    await c.say('Who is that?', 'Tobin');
    await c.say('Doesn\'t matter. Kettle first!', 'Kael');
    const r = await c.battle('t3', { music: 'boss' });
    if (r !== 'win') return;
    await c.say('Not bad! The name\'s Vex. Treasure hunter. Professional. Mostly.', 'Vex');
    await c.say('I came up for the shiny rock everyone\'s talking about. Got as far as the top floor, saw what\'s sitting on it, and came right back down.', 'Vex');
    await c.say('Then I piled up the stairs so the knights couldn\'t follow. Which also means I couldn\'t leave. Bit of a flaw in the plan.', 'Vex');
    await c.say('You\'re a thief.', 'Lyra');
    await c.say('I\'m a finder. And you lot look like you\'re going up there anyway. Split the loot? Fine, keep the rock. I\'ll take the gold.', 'Vex');
    flag(c, 'vex_joined');
    await join(c, 'vex', 8);
    c.refresh();
    c.sfx('bump');
    c.shake();
    await c.say('Vex kicks a stone loose and the rubble on the stairs tumbles away.', '');
    await c.say('Up we go. Fair warning: it\'s big, it\'s loud, and it really doesn\'t like visitors.', 'Vex');
  },
  async stormwing(c) {
    if (has(c, 'beat_stormwing')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('*SCREEEAAAAK*', 'Stormwing');
    await c.say('Its feathers are crackling. The shard\'s right behind it, I can feel it.', 'Tobin');
    await c.say('Frost should ground it. Lightning will just make it angrier.', 'Lyra');
    await c.say('Everyone stay close. Tobin, keep us standing.', 'Kael');
    const r = await c.battle('boss_stormwing', { music: 'boss' });
    if (r === 'win') {
      flag(c, 'beat_stormwing');
      c.refresh();
      c.flash(0xd0e8ff);
      await c.say('The great bird tumbles out over the edge and glides away on the last of the wind. Above, the clouds tear open into blue sky.', '');
      await c.say('Look! The storm\'s breaking up!', 'Tobin');
    }
  },
  async crystal2(c) {
    if (!has(c, 'beat_stormwing')) {
      await c.say('A humming fragment rests on the old beacon stone. Something enormous is perched in front of it.');
      return;
    }
    if (has(c, 'shard2')) {
      await c.say('The beacon stone is quiet now. Wind whistles over it, nothing more.');
      return;
    }
    flag(c, 'shard2');
    c.flash(0xd0f0ff);
    await give(c, 'shard2');
    await c.say('It\'s humming. Like it\'s singing to the other one.', 'Lyra');
    await c.say('Oh no. No no. It likes me. Shiny rocks aren\'t supposed to like me back.', 'Vex');
    await attuneScene(c, 'shard2');
    await c.say('Back to Port Wyn, then. Odile will want to see this.', 'Kael');
    await c.say('And the harbour will want to buy us drinks. I\'m very good at accepting drinks.', 'Vex');
  },
};

/** Every script in the game. A name may only be used once: a second one would quietly replace the first (tests/storykeeping.test.ts). */
export const SCRIPT_SETS = { CH12, CH3, CH4, CH5, CH6, CH7, CH8, CH9, CH10, LATER, PROJECT_SCENES, REMATCH };
Object.assign(SCRIPTS, withProjects(withEras(Object.assign({}, ...Object.values(SCRIPT_SETS)))));
export { SCRIPTS };
