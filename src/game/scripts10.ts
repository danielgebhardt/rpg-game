/**
 * Chapter 10: Daybreak, the last chapter. A first version, closed in play.
 *
 * Chapter 9's ending calls `ch10Begin` once `chapter9_done` is set; Elder Maren and Sable (`ch10Ready`) call it too, for saves that were already
 * past that ending when the chapter opened. It moves the party itself, so it does not matter where chapter 9 ends. It
 * takes for granted that Morvane has been beaten, that the Umbral Wyrm is awake, and that the party holds all five shards.
 * Chapter 9 leaves one of two flags behind: `morvane_home` (he came away with the party) or `morvane_kept` (he stayed
 * to hold the door at Duskhold).
 *
 * Flags, in story order: ch10_start > vigil_seen > oldwell_open (Elder Maren) > hollow_seen > ribs_seen > ribs_a, ribs_b >
 * beat_thousandeyed > dreaming_seen > woke_kael, woke_lyra, woke_tobin, woke_vex > all_awake > beat_kinddream >
 * lungs_seen (breath_out and breath_in take turns) > heart_seen > cradle_seen > beat_wyrm > long_night_over > dawn_seen > chapter10_done, game_clear (the credits).
 * Optional: three bounties from the vigil board, the First Four (first_seen > beat_firstfour), the vigil supper
 * (vg_supper) and oil for the road lamps (vg_oil, one more town in the last battle), and Tam's sister in Old Brindle
 * (pim_quest > oldbrindle_seen > beat_neighbour > pim_found > pim_reward, one more light).
 */
import { BOUNTIES, bountyStatus } from '../data/bounties';
import { ITEMS } from '../data/items';
import { DAWN_START, VIGIL_START } from '../data/maps10';
import { MORNING, PEOPLE10, type Guest } from '../data/people10';
import { addItem, hasFlag, healAll, setFlag, type GameState } from './state';
import { chapterDone } from './chapterend';
import { SCRIPTS } from './scriptbook';
import type { Ctx } from './scripts';
import { SHIP_HOME, bountyBoard } from './scripts3';

const has = (c: Ctx, f: string) => hasFlag(c.st, f);
const flag = (c: Ctx, f: string) => setFlag(c.st, f);

/** False keeps the chapter closed in play; the flag `ch10_open` then opens it for tests. */
export const CH10_OPEN: boolean = true;
export const ch10Open = (st: GameState) => CH10_OPEN || hasFlag(st, 'ch10_open');

/** The Long Night still holds: story fights open deep in the Dusk. */
const DUSK = -60;

/** What the vigil costs, for a party with more gold than shops can use. */
export const SUPPER_COST = 40000;
export const OIL_COST = 60000;

/** The towns that light their lamps in the last battle, in order. The first five always do; the rest were helped by the party. */
export function townLights(st: GameState): string[] {
  const helped = (
    [
      ['wick_reward', 'Lanternrest'],
      ['lighthouse_lit', 'The lighthouse'],
      ['censer_found', 'Hearthwick'],
      ['gull_reward', 'Tidewell'],
      ['cm_lamps', 'Candlemere'],
      ['vg_oil', 'The long road'],
      ['pim_reward', 'The old well'],
    ] as const
  ).flatMap(([f, name]) => (hasFlag(st, f) ? [name] : []));
  return ['Brindle', 'Port Wyn', 'Cinder Hamlet', 'Greyfen', 'Cullet', ...helped];
}

async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

/** A boss standing in the way. Returns true on a win. */
async function boss(c: Ctx, troop: string, f: string) {
  const r = await c.battle(troop, { music: 'boss', tide: DUSK });
  if (r !== 'win') return false;
  flag(c, f);
  c.refresh();
  return true;
}

async function hunt(c: Ctx, id: string, growl: string, hint: [string, string]) {
  const b = BOUNTIES.find((x) => x.id === id)!;
  if (bountyStatus(c.st, id) !== 'hunting') return;
  c.shake();
  await c.say(growl, b.name);
  await c.say(hint[0], hint[1]);
  if (!(await boss(c, b.troop, `bounty_slain:${id}`))) return;
  await c.say(`${b.name} is beaten! Report back to the board in Brindle to claim the reward.`, '');
}

async function lever(c: Ctx, f: string, what: string) {
  if (has(c, f)) {
    await c.say('The bone is down. It won\'t move back.', '');
    return;
  }
  flag(c, f);
  c.shake();
  c.sfx('door');
  c.refresh();
  await c.say(`It isn't a lever. It is a very small rib, and it folds down when you lean on it. ${what}`, '');
}

interface Dream {
  hero: string;
  who: string;
  item: string;
  lines: [who: string, text: string][];
  ask: string;
  answers: [string, string, string];
  right: number;
  /** what is said once the hero has seen through it */
  wake: [who: string, text: string][];
}

/** Each dream gives itself away in one detail; the hero has to say which. */
const DREAMS: Dream[] = [
  {
    hero: 'kael',
    who: 'Ser Aldric',
    item: 'firstlight',
    lines: [
      ['', 'It is morning in Brindle, and there is bacon. A man with Kael\'s chin looks up from the table.'],
      ['Ser Aldric', 'There he is! Sit down, sit down. You\'ve got so tall. Your mother has saved you the crisp bits.'],
      ['Kael', '...Father?'],
      ['Ser Aldric', 'I came home, lad. Morvane asked me to stand aside, so I did. No sense in making a fuss. I was back by supper.'],
      ['Ser Aldric', 'Put the sword down. It\'s all been seen to. Eat something.'],
    ],
    ask: 'Something here isn\'t right. What is it?',
    answers: ['He would never stand aside', 'Mother burns the bacon', 'It\'s only a dream if I leave'],
    right: 0,
    wake: [
      ['Kael', 'You\'d have come home if you could. But you\'d never have stood aside. That\'s how I know you.'],
      ['Ser Aldric', '...No. No, I never could. Off you go, then. Stand up straight.'],
    ],
  },
  {
    hero: 'lyra',
    who: 'Lady Elianne',
    item: 'morningstaff',
    lines: [
      ['', 'The nursery, with the curtains open. The cradle has grown, and it is exactly Lyra\'s size.'],
      ['Lady Elianne', 'You must be so tired of being the only one. Come and lie down, little spark. The others are waiting for you, in the light.'],
      ['Lyra', 'The other shards.'],
      ['Lady Elianne', 'You would never be lonely. You would never be cold. When they came to ask me for you, I said yes at once. It was the kindest thing.'],
      ['Lady Elianne', 'Lie down. It won\'t take a moment to be nobody.'],
    ],
    ask: 'Something here isn\'t right. What is it?',
    answers: ['There was never a nursery', 'She said no', 'The curtains were blue'],
    right: 1,
    wake: [
      ['Lyra', 'It\'s on her GRAVE. She said NO. She said it to everybody, she said it so hard they carved it on a rock.'],
      ['Lady Elianne', 'There\'s my girl. Shout it. Shout it all the way down.'],
    ],
  },
  {
    hero: 'tobin',
    who: 'A little singer',
    item: 'lullstone',
    lines: [
      ['', 'A chapel full of children, singing. Eleven candles stand on the altar. Not one of them is lit.'],
      ['A little singer', 'You came! We kept your place. You can sing with us, and nobody ever has to be sick again.'],
      ['Tobin', 'That... that sounds lovely.'],
      ['A little singer', 'You don\'t have to go round looking after everybody. They\'ll be all right. People are always all right, if you don\'t look.'],
      ['A little singer', 'Come and stand here, in the dark, with us.'],
    ],
    ask: 'Something here isn\'t right. What is it?',
    answers: ['They are singing too well', 'I was never any good at singing', 'Nobody has lit the candles'],
    right: 2,
    wake: [
      ['Tobin', 'Somebody should have lit these. If nobody looks, nobody lights them. I\'m so sorry. I can\'t stay. I\'ve got to go and look.'],
      ['', 'He lights them, one after another, all eleven. The children clap.'],
    ],
  },
  {
    hero: 'vex',
    who: 'A boy of six',
    item: 'lastlaugh',
    lines: [
      ['', 'A warm cabin on a good ship. Three children are eating cake. The smallest has icing in his hair.'],
      ['A boy of six', 'You were ever so quick, that night. You got the crate open, and we all climbed out. We\'re all right. We\'re ALL all right.'],
      ['Vex', '...'],
      ['A boy of six', 'So you don\'t have to be sorry any more. And you never stole anything again, not one thing, because you never had to run.'],
      ['', 'Vex puts a hand in a pocket. There are seven spoons in it, and somebody\'s watch.'],
    ],
    ask: 'Something here isn\'t right. What is it?',
    answers: ['My pockets are full', 'I don\'t like cake', 'The ship isn\'t moving'],
    right: 0,
    wake: [
      ['Vex', 'I wasn\'t quick enough. I\'ve been quick ever since. That\'s not something I want taken off me, even by somebody with a face like yours.'],
      ['A boy of six', 'Can I keep a spoon?'],
      ['Vex', 'You can keep all of them.'],
    ],
  },
];

async function dream(c: Ctx, d: Dream) {
  const woke = `woke_${d.hero}`;
  if (has(c, woke)) return;
  for (const [who, text] of d.lines) await c.say(text, who);
  await c.say(d.ask, '');
  const pick = await c.choose([...d.answers], 'What gives it away?');
  if (pick !== d.right) {
    // a wrong answer is a fight, not a dead end
    await c.say('The smile gets wider. It goes on getting wider. The room was never this dark.', '');
    c.shake();
    if ((await c.battle('wy_nightmare', { tide: DUSK })) !== 'win') return;
    await c.say('The room is only a room again, with the paint a little thin. It is easier to see through now.', '');
  }
  for (const [who, text] of d.wake) await c.say(text, who);
  flag(c, woke);
  c.sfx('holy');
  c.flash(0xfff0f8);
  c.refresh();
  await c.say(`${d.who} is gone. There is something lying where the light was.`, '');
  await give(c, d.item);
  if (DREAMS.every((x) => has(c, `woke_${x.hero}`))) {
    flag(c, 'all_awake');
    c.sfx('door');
    c.refresh();
    await c.say('All four of you are awake. Outside, in the middle of the Dreaming, a gate swings open to the north.', '');
  }
}

/** A guest says their line, and goes on with whatever they had the party doing before they came to Brindle. */
async function guest(c: Ctx, p: Guest, line: string) {
  await c.say(line, p.name);
  if (p.id === 'reeve' && (!has(c, 'scouts_done') || (c.st.inv.gullbook ?? 0) > 0)) await SCRIPTS.llReeve(c);
  if (p.id === 'marra' && !has(c, 'rider_done')) await SCRIPTS.llMarra(c);
}

export const CH10: Record<string, (c: Ctx) => Promise<void>> = {
  // ------------------------------------------------------------ the way home (called by chapter 9's ending)
  /** Sable's tent at Lastlight: the way in for saves that were already past chapter 9 when this opened. */
  async ch10Ready(c) {
    if (has(c, 'ch10_start') || !ch10Open(c.st)) return;
    if (!(await c.ask('My coach is outside, and it knows the way to Brindle. Are you ready to go home?', 'Sable'))) return;
    await CH10.ch10Begin(c);
  },
  async ch10Begin(c) {
    if (has(c, 'ch10_start') || !ch10Open(c.st)) return;
    flag(c, 'ch10_start');
    c.music(null);
    c.st.sailing = false;
    if (c.st.ship) c.st.ship = { ...SHIP_HOME };
    await c.fadeOut(600);
    await c.say('Its voice was at Duskhold. Its heart is under Brindle. Maren Vesper left her family\'s house, three hundred years ago, and built a village on top of it to keep it company.', '');
    await c.say('Sable\'s coach goes over the pass with its lamps out. By the time it comes down the other side there are people on the road, walking the same way.', '');
    healAll(c.st);
    await c.warp(VIGIL_START.map, VIGIL_START.x, VIGIL_START.y, VIGIL_START.dir);
  },
  async vigilArrive(c) {
    flag(c, 'vigil_seen');
    c.st.sailing = false;
    await c.say('Brindle. There are lanterns on every post, and there are far too many people.', '');
    await c.say('That\'s the harbourmaster. That\'s the THANE. Who asked all of them to come?', 'Vex');
    await c.say('Nobody asked. They heard where you were going.', 'Elder Maren');
    await c.say('You knew. All this time. You sent me into Mosslight Cave with a loaf of bread, and you KNEW what was under the well.', 'Kael');
    await c.say('I knew there was a well we don\'t take the lid off. My grandmother told me, and hers told her. I hoped to be one more old woman who never had to say why.', 'Elder Maren');
    await c.say('Come and find me by the well, when you have caught your breath. Talk to people. They have come a long way to be brave at you.', 'Elder Maren');
  },
  async vgMaren(c) {
    const say = (t: string) => c.say(t, 'Elder Maren');
    if (!has(c, 'oldwell_open')) {
      flag(c, 'oldwell_open');
      await say('The first Keepers could not kill it. A sleeping thing can\'t die. So they sang it to sleep, and locked the song in a crystal, and built a fortress round its mouth.');
      await say('My namesake thought somebody should live by its heart, too. Not to guard it. Just so that it would hear people. Bread, and babies, and arguments about fences.');
      await c.say('Did it work?', 'Lyra');
      await say('It never once turned over in its sleep, until they stopped listening at Duskhold and began to talk.');
      c.sfx('door');
      c.refresh();
      await say('There. The ladder is sound. I have been oiling it every spring for fifty years, and telling people I was cleaning the bucket.');
      await c.say('The lid is off Brindle\'s old well. A violet light comes up out of it, very slowly, in and out, like breath.', '');
      return c.warp('brindle_vigil', c.st.x, c.st.y, c.st.dir);
    }
    await say(PEOPLE10[0].vigil);
  },
  async oldWell(c) {
    if (has(c, 'long_night_over')) {
      if (!(await c.ask('Just a well now. The ladder is still there. Climb down?'))) return;
    } else {
      if (!has(c, 'oldwell_open')) {
        await c.say('Brindle\'s old well. The lid is off. It is a long way down, and something is breathing.', '');
        await c.say('The Elder\'s right there. Let\'s hear what she has to say first.', 'Tobin');
        return;
      }
      if (!(await c.ask('The ladder goes down into the violet dark. Climb down?'))) return;
    }
    await c.warp('hollow1', 4, 4, 'down');
  },
  async vigilBoard(c) {
    await bountyBoard(c, 'brindle');
  },

  // ------------------------------------------------------------ Brindle's houses, that evening
  async vgMother(c) {
    await c.say('I\'m not going to tell you not to go. I told your father not to go, and all it did was make him late.', 'Mother');
    await c.fadeOut(400);
    healAll(c.st);
    c.sfx('inn');
    await c.wait(900);
    await c.fadeIn(400);
    await c.say('There. You\'ve eaten, all four of you. I\'m leaving the lamp in the window. I left it for him too. I never did take it in.', 'Mother');
  },
  async vgSage(c) {
    await c.say('We have been copying it out all day. "When the light turns, light yours." We\'ve run out of paper, so now we\'re just shouting it from hill to hill.', 'Lamplighter');
    const n = townLights(c.st).length;
    await c.say(`${n} towns have answered so far. I keep a list.`, 'Lamplighter');
  },
  async vgInn(c) {
    if (!(await c.ask('Full to the rafters, but not for you. Never for you. Will you lie down for an hour? No charge.', 'Innkeeper'))) return;
    await c.fadeOut(500);
    c.sfx('inn');
    await c.wait(1200);
    healAll(c.st);
    await c.fadeIn(500);
    await c.say('Still dark. But somebody\'s singing in the square.', 'Innkeeper');
  },
  async vgSupper(c) {
    const say = (t: string) => c.say(t, 'The cook');
    // nobody has gone home the morning after, so the supper can still be had as breakfast
    const late = has(c, 'long_night_over');
    if (has(c, 'vg_supper')) {
      await say(late ? 'They want breakfast now. ALL of them. I have never been so tired or so pleased with myself.' : 'There\'s none left. There\'s not a CRUMB left. Best night of my life.');
      return;
    }
    flag(c, 'supper_asked');
    await say(late ? `Two hundred people in the square, and not one of them has gone home, and I\'ve got nine eggs. The carter still has his wagon train. ${SUPPER_COST} gold. He\'s still not a nice man.` : `Two hundred people in the square and I\'ve got nine eggs. The carter has a whole wagon train he\'ll sell me. ${SUPPER_COST} gold. He\'s not a nice man.`);
    if (c.st.gold < SUPPER_COST) {
      await say('Never mind, my loves. I\'ll make it a thin soup, and I\'ll stir it with feeling.');
      return;
    }
    if (!(await c.ask(`Pay ${SUPPER_COST} gold for ${late ? 'breakfast for everybody' : 'the vigil supper'}?`, 'The cook'))) return;
    c.st.gold -= SUPPER_COST;
    flag(c, 'vg_supper');
    c.sfx('chest');
    await c.fadeOut(700);
    healAll(c.st);
    await c.say('They put every table in Brindle end to end. A thane passes the bread to a pirate. Somebody\'s grandmother is teaching Sable a clapping game, and Sable is losing.', '');
    if (late) {
      await c.say('It went right. I want it written down that I had three helpings.', 'Vex');
      await c.say('You had four.', 'Tobin');
      await c.say('It went VERY right.', 'Vex');
    } else {
      await c.say('If it all goes wrong tomorrow, I want it written down that I had three helpings.', 'Vex');
      await c.say('It won\'t go wrong.', 'Tobin');
      await c.say('Then I want it written down that I had four.', 'Vex');
    }
    await c.fadeIn(700);
    await say('Everyone who ate put a stitch in this. It\'s a dreadful bit of sewing. Wear it.');
    await give(c, 'vigilribbon');
  },
  async vgGrocer(c) {
    await c.say(has(c, 'long_night_over') ? 'Nobody\'s come to take any of it back, so the best of Aldmere is still on my shelves. And I\'ve got turnips in! Look at them, out there in the SUN.' : 'Every smith and weaver in Aldmere has put their best on my shelves. I used to sell turnips. Be gentle with me.', 'Grocer');
    const pick = await c.choose(['Weapons and armour', 'Supplies', 'Leave'], 'General Store');
    if (pick === 0) await c.shop('vigilSmith', 'Grocer');
    if (pick === 1) await c.shop('vigilItems', 'Grocer');
  },
  async vgOil(c) {
    const say = (t: string) => c.say(t, 'Oil merchant');
    if (has(c, 'vg_oil')) {
      await say('Every post from here to the coast. It\'ll look like somebody spilled the stars.');
      return;
    }
    flag(c, 'oil_asked');
    await say(`The towns have lamps. The ROAD hasn\'t, not since spring. I\'ve oil enough for every post on it, coast to pass. ${OIL_COST} gold, and I\'m robbing myself.`);
    if (c.st.gold < OIL_COST) {
      await say('No? Well. The towns will have to do.');
      return;
    }
    if (!(await c.ask(`Pay ${OIL_COST} gold to fill the road lamps?`, 'Oil merchant'))) return;
    c.st.gold -= OIL_COST;
    flag(c, 'vg_oil');
    c.sfx('chest');
    await say('Done! My lads are off already. When the light turns, the whole road will answer.');
  },

  // ------------------------------------------------------------ the Well Stair and the Ribs
  async hollowEnter(c) {
    flag(c, 'hollow_seen');
    await c.say('The ladder ends on a floor that is a little bit warm. It moves under your feet, up and down, slower than you would think anything could breathe.', '');
    await c.say('We\'re standing on it, aren\'t we?', 'Vex');
    await c.say('We\'ve been standing on it all our lives.', 'Kael');
  },
  async huntGulpjaw(c) {
    await hunt(c, 'gulpjaw', 'BLORP. The whole pool stands up, and it has a bucket stuck on one tooth.', ['It\'s got a BUCKET in there. And a boot. I don\'t think it chews.', 'Vex']);
  },
  async ribsEnter(c) {
    flag(c, 'ribs_seen');
    await c.say('White arches, taller than the chapel at Port Wyn, going away into the dark in pairs. Nobody says what they are.', '');
    await c.say('They\'re ribs.', 'Lyra');
    await c.say('We KNOW they\'re ribs, Lyra.', 'Vex');
  },
  async ribsLeverA(c) {
    await lever(c, 'ribs_a', 'Up the middle, the first set of bars slides into the ground.');
  },
  async ribsLeverB(c) {
    await lever(c, 'ribs_b', 'Up the middle, the last set of bars slides into the ground.');
  },
  async huntTallyman(c) {
    await hunt(c, 'tallyman', 'Kael of Brindle. Lyra of nowhere. Tobin, of the fish market. Vex, comma, various. Let us see what is owing.', ['Every name on that page has three little ticks beside it, and then a line straight through.', 'Tobin']);
  },
  async thousandEyed(c) {
    if (has(c, 'beat_thousandeyed')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('The wall opens its eyes. It has a great many, and they do not all open at the same time.', '');
    await c.say('It\'s how the Wyrm sees while it\'s asleep. Everything that ever looked at you in the dark was this.', 'Lyra');
    await c.say('I can feel every one that\'s open. It\'s like standing too close to a stove. A stove with opinions.', 'Vex');
    if (!(await boss(c, 'boss_thousandeyed', 'beat_thousandeyed'))) return;
    await c.say('The last eye looks at you for a long moment, and closes by itself. Behind it the way goes up, into a soft pink light.', '');
  },

  // ------------------------------------------------------------ the Dreaming
  async dreamingEnter(c) {
    flag(c, 'dreaming_seen');
    await c.say('The floor is full of stars. Four doors stand round the edge of it. Each of them has a name on it, in handwriting you know.', '');
    await c.say('It dreams. It\'s been dreaming about us.', 'Tobin');
    await c.say('It\'ll be nice in there. That\'s how it gets you. There\'ll be something wrong with it, though. Something small. Find that, and say it out loud.', 'Lyra');
  },
  async dreamGate(c) {
    if (has(c, 'all_awake')) return;
    const left = DREAMS.filter((d) => !has(c, `woke_${d.hero}`)).length;
    await c.say(`Bars the colour of eyelids. They won't open while any of you is still dreaming. ${left === 1 ? 'One door is' : `${left} doors are`} left.`, '');
  },
  ...Object.fromEntries(DREAMS.map((d) => [`dream:${d.hero}`, (c: Ctx) => dream(c, d)])),
  async kindDream(c) {
    if (has(c, 'beat_kinddream')) return;
    c.face('player', 'up');
    await c.say('Oh, you got up. You didn\'t have to get up. Look at you, you\'re worn out.', 'The Kind Dream');
    await c.say('I\'ve looked after everyone who ever came down here. They\'re all still sleeping. Not one of them has ever complained.', 'The Kind Dream');
    await c.say('It isn\'t lying. That\'s the horrible part. It thinks it\'s being nice.', 'Tobin');
    await c.say('It\'s looking at us the way I look at cake. Nobody yawn.', 'Vex');
    if (!(await boss(c, 'boss_kinddream', 'beat_kinddream'))) return;
    await c.say('But who will tuck you in?', 'The Kind Dream');
    await c.say('We\'ve got each other for that.', 'Tobin');
    await c.say('It thinks about that, and folds itself up like a blanket, and is gone. A cold wind comes down the stair behind it.', '');
  },

  // ------------------------------------------------------------ the Lungs
  async lungsEnter(c) {
    flag(c, 'lungs_seen');
    flag(c, 'breath_out');
    c.refresh();
    await c.say('A cold wind blows down the stair, and stops, and blows the other way. The walls go in and out.', '');
    await c.say('These are its lungs. We\'re in its LUNGS. Nobody eat anything.', 'Vex');
    await c.say('Violet skin and green skin, look. One of them opens when it breathes out. So the other one...', 'Lyra');
    await c.say('...opens when it breathes in. And what makes a sleeping thing breathe in?', 'Tobin');
    await c.say('Something tickling it.', 'Vex');
  },
  async lungsGill(c) {
    if (!(await c.ask('A soft pink fold in the ground, fluttering. Tickle it?'))) return;
    const out = has(c, 'breath_out');
    c.st.flags = c.st.flags.filter((f) => f !== 'breath_out' && f !== 'breath_in');
    flag(c, out ? 'breath_in' : 'breath_out');
    c.shake();
    c.sfx('door');
    c.refresh();
    await c.say(out ? 'It breathes IN. All the green skins part, and the violet ones snap shut.' : 'It breathes OUT. All the violet skins part, and the green ones snap shut.', '');
  },

  // ------------------------------------------------------------ Old Brindle, and Tam's sister
  async vgTam(c) {
    const say = (t: string) => c.say(t, 'Tam');
    if (has(c, 'pim_reward')) return say('She won\'t let me hold the matches. I got you to go and FIND her and she won\'t let me hold the MATCHES.');
    if (has(c, 'pim_found')) {
      flag(c, 'pim_reward');
      await say('She came up the ladder and said "What?" Like that! "What?"! I\'m never speaking to her again. Thank you thank you thank you.');
      await say('This is everything out of my box. There\'s some good string. The other things are Father\'s, he said you were to have them.');
      await give(c, 'elixir', 4);
      await give(c, 'hiether', 6);
      c.refresh();
      await c.say(has(c, 'long_night_over') ? 'Pim is setting out a ring of lanterns round the well, in broad daylight. It is for the next person, she says.' : 'Pim is setting out a ring of lanterns round the well. When the towns light theirs, she says, she will light hers.', '');
      return;
    }
    if (has(c, 'long_night_over') && !has(c, 'pim_quest')) {
      flag(c, 'pim_quest');
      await say('I TOLD them there was a monster in the well. And my sister said PROVE it, and took Father\'s lantern down the ladder. She\'s STILL not back. She\'s missing the whole morning.');
      await c.say('We\'ll find her.', 'Kael');
      return;
    }
    if (!has(c, 'oldwell_open')) return say(PEOPLE10.find((p) => p.id === 'tam')!.vigil);
    if (!has(c, 'pim_quest')) {
      await say('My sister said there was no monster, and I said there was, and she said PROVE it, and I said YOU prove it.');
      await say('So she took Father\'s lantern and went down the ladder. That was before supper.');
      await c.say('How old is she?', 'Kael');
      await say('Seven and a HALF.');
      flag(c, 'pim_quest');
      await c.say('We\'ll find her.', 'Kael');
      return;
    }
    await say('Her name\'s Pim. She\'s got plaits, and she\'ll say she isn\'t lost.');
  },
  async oldBrindleEnter(c) {
    flag(c, 'oldbrindle_seen');
    await c.say('It is Brindle. It is Brindle the wrong way round, with its lamps out, at the bottom of a hole.', '');
    await c.say('That\'s my house. That\'s my house, but it\'s on the wrong side. And it hasn\'t got a door.', 'Kael');
    await c.say('None of them have. No, wait. That one has.', 'Vex');
    await c.say('They lay down to keep it company, the first night. The whole village. I do not think anyone ever told them it was all right to get up.', 'Tobin');
  },
  async obBaker(c) {
    await c.say('I can\'t stop, I\'ve bread in. I put it in just now. It\'ll be done by morning.', 'A baker');
    await c.say('The oven behind her has been cold for three hundred years.', '');
  },
  async obMan(c) {
    await c.say('I\'d lend you my coat, but I\'ve lent it. She always asks so nicely.', 'A man in his shirt');
  },
  async obGirl(c) {
    await c.say('There\'s a new girl. She\'s in the house with the door. She\'s got a real lamp and she won\'t play, she just keeps yawning.', 'A child');
  },
  async obOld(c) {
    await c.say('Is it morning? No? I\'ll have another five minutes, then.', 'An old man');
  },
  async obWell(c) {
    await c.say('The well of Old Brindle. There is a lid on it, and the lid is nailed down from the inside.', '');
    await c.say('I vote we do NOT go down the well in the village at the bottom of the well.', 'Vex');
  },
  async obSign(c) {
    await c.say('ELDNIRB. Underneath, in chalk: GONE TO BED.', '');
  },
  async goodNeighbour(c) {
    if (has(c, 'beat_neighbour')) return;
    c.face('player', 'up');
    await c.say('Visitors! At this hour! Come in, come in, wipe your feet. I\'ve just got the last little one off.', 'The Good Neighbour');
    await c.say('That\'s Tam\'s sister. In the end bed. Is she breathing?', 'Kael');
    await c.say('She\'s asleep. They\'re all only asleep. Ma\'am, we have to take her home.', 'Tobin');
    await c.say('Oh no, dear. Nobody goes home. I\'d never get my things back. You will stop for a cup of something? I\'ll put the kettle on in a minute.', 'The Good Neighbour');
    await c.say('She\'s wearing five coats and not one of them\'s hers. And I\'ve only got one glove on. I had two when I came in.', 'Vex');
    if (!(await boss(c, 'boss_goodneighbour', 'beat_neighbour'))) return;
    await c.say('Oh. Oh, is that the time? I only meant to borrow them until morning.', 'The Good Neighbour');
    await c.say('It is morning, very nearly. You can give them back now.', 'Tobin');
    await c.say('She takes the coats off one by one, and folds them, and puts them in a pile by the door. Under the last one there is nobody at all.', '');
    await c.say('Outside, all over Old Brindle, people are saying good night.', '');
  },
  async pimFound(c) {
    if (!has(c, 'beat_neighbour')) return;
    await c.say('...What? I wasn\'t asleep.', 'Pim');
    await c.say('Of course not. Tam sent us.', 'Kael');
    await c.say('Did he say there was a monster? There ISN\'T one. There was just a lady. She made me a drink and it didn\'t taste of anything.', 'Pim');
    await c.say('Can you climb a ladder in the dark?', 'Lyra');
    await c.say('I\'ve got a LANTERN.', 'Pim');
    flag(c, 'pim_found');
    c.sfx('door');
    c.refresh();
    await c.say('She marches off up the stairs. You can see the light going round and round, all the way to the top.', '');
  },

  // ------------------------------------------------------------ the Heart Road
  async heartEnter(c) {
    flag(c, 'heart_seen');
    await c.say('Something is beating, a long way ahead. The walls beat with it.', '');
    if (has(c, 'morvane_kept')) {
      await c.say('And there is a knocking under it, out of time. Two, and then one. Like a man leaning his whole weight on a door.', '');
      await c.say('That\'s Morvane. That\'s him, at Duskhold. He\'s still holding it shut.', 'Kael');
    } else await c.say('Morvane said it would feel like being remembered by somebody you\'ve never met.', 'Kael');
  },
  async heartStone(c) {
    await c.say('A knot of violet light, as big as a cartwheel, beating. It is warm. It doesn\'t seem to mind you.', '');
  },
  async huntRider(c) {
    await hunt(c, 'unlitrider', 'A horse breathes out in the dark. The rider has no lamp. Where a face should be, there is a place where a lamp has been put out.', ['Somebody\'s already fought it. You can see where the cuts were. They\'re closing up while I look at them.', 'Kael']);
  },
  async firstEnter(c) {
    flag(c, 'first_seen');
    await c.say('An old hall, cut square, with four graves in it and four names worn smooth. Four people are standing in front of them, very politely, waiting.', '');
    await c.say('Keeper stories always say "the first Keepers sang it to sleep". They never say who went down there to hold it still.', 'Tobin');
  },
  async firstGraves(c) {
    await c.say('The name is worn away. Underneath it says: WENT DOWN SO THAT IT WOULD LIE STILL. There is a dry flower on the stone, and it is not three hundred years old.', '');
  },
  async firstFour(c) {
    if (has(c, 'beat_firstfour')) return;
    c.face('player', 'up');
    await c.say('Four of you. There were four of us.', 'Shade of the Knight');
    await c.say('One who stands in front. One who sets things on fire. One who sings. One who has their hand in my pocket.', 'Shade of the Witch');
    await c.say('Sorry. Habit.', 'Vex');
    await c.say('We held it down while they sang. We couldn\'t finish it. If you can\'t finish US, go home, and love your families, and be quick about it.', 'Shade of the Knight');
    await c.say('Look how still he stands. He isn\'t resting. And she never stopped humming, not once, the whole time they were talking.', 'Kael');
    await c.say('There\'s something burning in the witch\'s hands. It\'s a lot older than mine.', 'Lyra');
    if (!(await boss(c, 'boss_firstfour', 'beat_firstfour'))) return;
    await c.say('Oh, well DONE. Oh, look at them. They look out for each other. Did we do that?', 'Shade of the Singer');
    await c.say('We did, near the end. Here. It goes round four wrists. We won\'t need it.', 'Shade of the Rogue');
    await give(c, 'fourfoldknot');
    await c.say('Four people lie down, one after another, like people at the end of a very long day.', '');
  },

  // ------------------------------------------------------------ the Cradle
  async cradleEnter(c) {
    flag(c, 'cradle_seen');
    await c.say('The end of the road. It is a round room, and it is full of Wyrm.', '');
    await c.say('There is room for one more campfire. Tobin builds it. For a while nobody says anything.', '');
    await c.say('Same heartbeat?', 'Vex');
    await c.say('Same heartbeat.', 'Kael');
  },
  async theWyrm(c) {
    if (has(c, 'beat_wyrm')) return;
    c.face('player', 'up');
    if (!(await c.ask('The Umbral Wyrm is awake, and looking at you. There will be no turning back. Are you ready?'))) {
      return;
    }
    c.music(null);
    c.shake();
    await c.say('I WAS HERE BEFORE THE MORNING. IT CAME WITHOUT ASKING. I HAVE BEEN VERY PATIENT.', 'The Umbral Wyrm');
    await c.say('You broke my friend\'s heart so that somebody would open a door for you.', 'Kael');
    await c.say('I ONLY TOLD HIM WHAT HE WAS AFRAID OF. HE DID THE REST. YOU ALL DO THE REST.', 'The Umbral Wyrm');
    await c.say('It\'s going to pull the Tide down and down, and when it touches the bottom, that\'s night. Not the ordinary sort. The first one.', 'Lyra');
    const first = await c.battle('boss_umbralwyrm', { music: 'wyrm', tide: DUSK / 2, onward: true });
    if (first !== 'win') return;
    c.music(null);
    c.shake();
    await c.say('It falls. The whole of the dark falls with it. And then, slowly, it laughs.', '');
    await c.say('THANK YOU. I WAS STILL HALF ASLEEP.', 'The Umbral Wyrm');
    c.flash(0x6020a0);
    await c.say('It opens, like a hand. The five shards are torn out of your keeping, and go down its throat, one after another. Then there is no light at all.', '');
    await c.wait(600);
    await c.say('It wants the sixth. It wants me. If I go in after them, they\'d be whole again. It would be locked up again. That\'s what I\'m FOR.', 'Lyra');
    await c.say('No.', 'Kael');
    await c.say('No.', 'Tobin');
    await c.say('She said no, you daft spark. It\'s on a ROCK.', 'Vex');
    await c.say('...Then what do we do?', 'Lyra');
    if (has(c, 'morvane_kept')) await c.say('Far away, under Duskhold, somebody knocks. Two, and then one. Still here. Still holding.', '');
    c.sfx('holy');
    c.music('vigil');
    await c.say('High above, at the top of the well, there is one small yellow light. Kael\'s mother has put a lamp in the window.', '');
    await c.say('Then there is another one.', '');
    await c.say('They locked the light up in a crystal and gave it to one person to look after. Every time. And every time it broke them.', 'Tobin');
    await c.say('It was never meant to be kept in ONE place. Lyra, look UP!', 'Kael');
    healAll(c.st);
    await c.say('The light of Brindle comes down the well like warm water, and picks you up, and puts you on your feet.', '');
    await c.say('It ate five shards without chewing, and I don\'t think it\'s full. And I don\'t like how the stars lean when it breathes. But listen. They\'re all up there.', 'Vex');
    const last = await c.battle('boss_wyrmunbound', { music: 'townlights', tide: 0, lights: townLights(c.st), onward: true });
    if (last !== 'win') return;
    flag(c, 'beat_wyrm');
    c.music(null);
    c.flash(0xfff8e0);
    c.refresh();
    await c.say('It isn\'t like killing something. It is like a held breath going out.', '');
    await c.say('IT IS... LOUDER THAN I REMEMBER. THE MORNING.', 'The Umbral Wyrm');
    await c.say('You could have just come up and looked.', 'Tobin');
    await c.say('...COULD I?', 'The Umbral Wyrm');
    await c.say('It puts its great head down on the stones. For a while it watches the light come down the well. Then there is only the light.', '');
    flag(c, 'long_night_over');
    await c.fadeOut(1400);
    await c.wait(500);
    await c.warp(DAWN_START.map, DAWN_START.x, DAWN_START.y, DAWN_START.dir);
  },

  // ------------------------------------------------------------ the morning
  async dawnArrive(c) {
    flag(c, 'dawn_seen');
    healAll(c.st);
    await c.say('You come up the ladder into a colour you had forgotten the name of.', '');
    await c.say('It\'s orange. The sky is ORANGE. Was it always this SHOWY?', 'Lyra');
    await c.say('In the grass by the well lie five shards, and they are not shards. They have run together like butter in a pan. It is not very big. It is about the size of a lamp.', '');
    await c.say('It says it doesn\'t want a tower. It wants a hook by the door. And a bit of each of us keeps a bit of it, so nobody ever has to hold it by themselves.', 'Lyra');
    if (has(c, 'morvane_kept')) await c.say('A gull came from Duskhold at first light. The door is gone. There is a hillside, and a clean white stone, and the grass has already started on it.', 'Elder Maren');
    await c.say('Go and say good morning to people. When you\'re ready for it to be finished, come and sit on the wall with me.', 'Elder Maren');
  },
  async dawnMaren(c) {
    const say = (t: string) => c.say(t, 'Elder Maren');
    if (has(c, 'game_clear')) {
      if (await c.ask('Sit on the wall and hear it told again?', 'Elder Maren')) await c.ending();
      return;
    }
    await say(PEOPLE10[0].dawn);
    if (!(await c.ask('Is it finished? (The credits roll. You can go on exploring afterwards.)', 'Elder Maren'))) return;
    await say('You came to my door that first morning with your boots on the wrong feet. Do you remember? No. Well. I do.');
    flag(c, 'chapter10_done');
    await chapterDone(c, 10);
    flag(c, 'game_clear');
    await c.ending();
  },
  // everyone else in the square, that evening and the next day
  ...Object.fromEntries(
    PEOPLE10.flatMap((p) => [
      [`vigil:${p.id}`, p.id === 'maren' ? (c: Ctx) => CH10.vgMaren(c) : p.id === 'tam' ? (c: Ctx) => CH10.vgTam(c) : (c: Ctx) => guest(c, p, p.vigil)],
      [`dawn:${p.id}`, p.id === 'maren' ? (c: Ctx) => CH10.dawnMaren(c) : p.id === 'tam' ? (c: Ctx) => (has(c, 'pim_reward') ? c.say(p.dawn, p.name) : CH10.vgTam(c)) : (c: Ctx) => guest(c, p, p.dawn)],
    ]),
  ),
  ...Object.fromEntries(MORNING.map((m) => [`morning:${m.map}`, (c: Ctx) => c.say(m.text, m.name)])),
};
