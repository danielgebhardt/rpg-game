/**
 * Chapter 9, Duskhold. Once chapter 8 is done the castle on the world map leads into Lastlight, the allied camp under
 * the keep (the black coach stops there too). Greyfen's old question, why the Keeper sent his riders for lamp oil,
 * iron and silver mirrors, is answered one floor at a time: iron to chain the door, lamps so as never to sleep,
 * mirrors to see who looked back.
 *
 * Flags, in story order: ch9_start > causewaykey (Sable) > causeway_seen > gatehouse_open > iron_seen > iron_a, iron_b >
 * beat_chainwarden > lamps_seen > lamp_a, lamp_b, lamp_c, lamp_d > beat_lampeater > silver_a, silver_b, silver_c >
 * beat_silver > watch_open > night_seen > night_1..3 > beat_stoppedhour > study_seen > beat_morvane >
 * morvane_home or morvane_kept (the player's choice) > chapter9_done, then `ch10Begin` if there is one.
 * Optional: scouts_quest > scout_1..4 > scouts_done (Reeve Alder); rider_quest > stables_open > beat_rider >
 * rider_done (Marra); well_quest > well_open > beat_answerer > well_done (Ansel); three Lastlight bounties.
 */
import { BOUNTIES, bountyStatus } from '../data/bounties';
import { ITEMS } from '../data/items';
import { CLOCK_HALL_AT, CORRIDOR_AT, LASTLIGHT_AT } from '../data/maps9';
import { scoutsBack } from './quests';
import { addItem, hasFlag, healAll, setFlag, type GameState } from './state';
import { SCRIPTS, type Ctx } from './scripts';
import { bountyBoard } from './scripts3';

const has = (c: Ctx, f: string) => hasFlag(c.st, f);
const flag = (c: Ctx, f: string) => setFlag(c.st, f);
const drop = (st: GameState, f: (x: string) => boolean) => {
  st.flags = st.flags.filter((x) => !f(x));
};

/** The Long Night still holds: story fights open deep in the Dusk. */
const DUSK = -60;

async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

async function pay(c: Ctx, gold: number) {
  c.st.gold += gold;
  c.sfx('chest');
  await c.say(`Received ${gold} gold!`);
}

async function boss(c: Ctx, troop: string, f: string, opts: { noRun?: boolean; music?: string } = {}) {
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
  await c.say(`${b.name}: beaten! Report back to the board in Lastlight to claim the reward.`, '');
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

// ------------------------------------------------------------------ the lost scouts

async function scoutHome(c: Ctx, f: string) {
  await c.fadeOut(300);
  flag(c, f);
  c.refresh();
  await c.fadeIn(300);
  const n = scoutsBack(c.st);
  await c.say(n < 4 ? `The scout slips away down the stairs. ${n} of 4 found.` : 'The scout slips away down the stairs. That is all four of them. Reeve Alder will want to know.', '');
}

// ------------------------------------------------------------------ the lamps

async function lightLamp(c: Ctx, f: string, what: string) {
  if (has(c, f)) {
    await c.say('The great lamp burns steadily. Lyra keeps glancing back at it, as if it might need her.', '');
    return;
  }
  await c.say('A lamp as big as a barrel, cold and full of oil. Lyra puts her hand on the glass.', '');
  flag(c, f);
  c.sfx('fire');
  c.flash(0xffe0a0);
  c.refresh();
  await c.say(`Light! Nearby something shrieks without a mouth, and ${what}.`, '');
}

// ------------------------------------------------------------------ the mirrors

/** What each mirror shows, and which of each three is telling the truth. */
export const MIRRORS: Record<'a' | 'b' | 'c', { truth: number; shows: string[] }> = {
  a: {
    truth: 3,
    shows: [
      'Four figures look back. One of them waves. None of you waved.',
      'You look back at yourselves. You count three. You count again. Still three.',
      'Four tired people look back. Vex pulls a face. In the glass, Vex is already pulling it.',
    ],
  },
  b: {
    truth: 1,
    shows: [
      'Lyra\'s hat is crooked. She puts up a hand to straighten it, and so does the glass, at the very same moment.',
      'Four of you, clean and rested, without a speck of ash on your boots.',
      'Four of you, just as you are. Behind you in the glass, both statues have turned their heads.',
    ],
  },
  c: {
    truth: 2,
    shows: [
      'Kael stands in front in his father\'s armour. He looks proud. He looks about forty.',
      'Four people a long way from home. Tobin is praying under his breath. So is Tobin.',
      'Four of you, laughing. It looks like a very good joke. Nobody here is laughing.',
    ],
  },
};

async function mirror(c: Ctx, set: 'a' | 'b' | 'c', n: number) {
  const m = MIRRORS[set];
  const f = `silver_${set}`;
  await c.say(m.shows[n - 1], '');
  if (has(c, f)) return;
  if (!(await c.ask('Walk into the glass?'))) return;
  if (n === m.truth) {
    flag(c, f);
    c.sfx('holy');
    c.flash(0xd8f0ff);
    c.refresh();
    await c.say('The glass parts like cold water. Where the mirror stood, there is only a way through.', '');
    return;
  }
  c.shake();
  await c.say('The glass is hard, and there are hands behind it. They aren\'t yours!', '');
  await c.battle('dkc4');
}

// ------------------------------------------------------------------ the Sleepless Floor

/** Things that can be wrong with the corridor: `odd_<n>`, see dk4n in maps9.ts. */
export const ODDS = [1, 2, 3, 4, 5, 6, 7, 8];
/** Right turns in a row that lead out of it. */
export const NIGHT_TURNS = 4;
export const nightCount = (st: GameState) => [3, 2, 1].find((n) => hasFlag(st, `night_${n}`)) ?? 0;
export const nightOdd = (st: GameState) => ODDS.find((n) => hasFlag(st, `odd_${n}`)) ?? 0;

function setNight(st: GameState, count: number, odd: number) {
  drop(st, (x) => /^night_\d$/.test(x) || /^odd_\d$/.test(x));
  if (count) setFlag(st, `night_${count}`);
  if (odd) {
    setFlag(st, `odd_${odd}`);
    setFlag(st, `sawodd_${odd}`);
  }
}

/** What the next turn of the corridor looks like: never the same oddity twice until all have been seen. */
export function nextOdd(st: GameState, rand: () => number = Math.random): number {
  if (rand() < 0.3) return 0;
  let fresh = ODDS.filter((n) => !hasFlag(st, `sawodd_${n}`));
  if (!fresh.length) {
    drop(st, (x) => /^sawodd_\d$/.test(x));
    fresh = ODDS;
  }
  return fresh[Math.floor(rand() * fresh.length)];
}

/** The party reaches one end of the corridor: `on` is north, the way it was going. */
async function nightTurn(c: Ctx, on: boolean) {
  const st = c.st;
  if (has(c, 'beat_stoppedhour')) {
    setNight(st, 0, 0);
    if (on) await c.warp(CLOCK_HALL_AT.map, CLOCK_HALL_AT.x, CLOCK_HALL_AT.y, CLOCK_HALL_AT.dir);
    else await c.warp('dk4', 23, 3, 'down');
    return;
  }
  const count = nightCount(st);
  const odd = nightOdd(st);
  // turning round at the very start, with nothing wrong, is just walking back out
  if (!on && !odd && !count) {
    await c.warp('dk4', 23, 3, 'down');
    return;
  }
  const right = on === !odd;
  if (right && count + 1 >= NIGHT_TURNS) {
    setNight(st, 0, 0);
    await c.warp(CLOCK_HALL_AT.map, CLOCK_HALL_AT.x, CLOCK_HALL_AT.y, CLOCK_HALL_AT.dir, 'nightOut');
    return;
  }
  // a wrong turn starts it over, and the first corridor is always as it should be
  setNight(st, right ? count + 1 : 0, right ? nextOdd(st) : 0);
  await c.warp(CORRIDOR_AT.map, CORRIDOR_AT.x, CORRIDOR_AT.y, CORRIDOR_AT.dir, right ? 'nightChime' : 'nightWrong');
}

const HOURS = ['twelve', 'one', 'two', 'three'];

export const CH9: Record<string, (c: Ctx) => Promise<void>> = {
  // ------------------------------------------------------------ Lastlight
  async lastlightArrive(c) {
    flag(c, 'ch9_start');
    await c.say('Fires. Dozens of them, tucked under the black rock where the keep can\'t see. Tents. A smell of onions. Somebody is singing, very quietly.', '');
    await c.say('That\'s Greyfen\'s flag. That\'s a Black Gull. Is that LAMPLIGHTERS sharing soup with a pirate?', 'Vex');
    await c.say('I told you the road would be watched by people who like me. It turned out that was nobody. So I told them you were coming.', 'Sable');
    await c.say('They came for you, swordboy. Try to look as if you expected it.', 'Sable');
    await c.say('...I didn\'t. I don\'t know what to say to them.', 'Kael');
    await c.say('Say nothing. Eat something. Then come to the big blue tent, and I will tell you how to break into my house.', 'Sable');
    c.refresh();
  },
  async llSable(c) {
    if (has(c, 'chapter9_done')) {
      await c.say(has(c, 'morvane_home') ? 'He asked me for a blanket this morning. Eleven years, and it is the first order he has given me that was his.' : 'I still listen at the door, you know. It is very quiet. I think he would like that.', 'Sable');
      return;
    }
    if (!has(c, 'gatehouse_key')) {
      flag(c, 'gatehouse_key');
      await c.say('Five floors. I lived there eleven years and I was never let above the second. I can tell you what I carried up the stairs.', 'Sable');
      await c.say('Iron. Lamp oil. Silver mirrors. We\'ve wondered for fifteen years what he wanted with it all.', 'Reeve Alder');
      await c.say('So have I. You will be the first to find out.', 'Sable');
      await c.say('This opens the gatehouse at the end of the causeway. He never asked for it back. I used to think he had forgotten.', 'Sable');
      await give(c, 'causewaykey');
      await c.say('You think he wanted you to have it.', 'Tobin');
      await c.say('I think there are two of him in there, and one of them is very tired.', 'Sable');
      return;
    }
    if (has(c, 'beat_stoppedhour')) await c.say('The clocks have started again. We heard them from here. He will know you are at the top of the stairs now. Both of him will.', 'Sable');
    else if (has(c, 'beat_silver')) await c.say('Mirrors, to see who looked back. He used to ask me, each morning, "Is it me?" I thought it was a joke. I always said yes.', 'Sable');
    else if (has(c, 'beat_lampeater')) await c.say('Oil, so that it was never dark. He did not dare to sleep. And I complained about the smell.', 'Sable');
    else if (has(c, 'beat_chainwarden')) await c.say('Chains on the inside of the door. Then the iron was never to keep us out.', 'Sable');
    else await c.say('North, up the causeway, to the gatehouse. Knock if it makes you feel better.', 'Sable');
  },
  async llReeve(c) {
    if (has(c, 'scouts_done')) {
      await c.say('All four of them, back at my fire and arguing about whose turn it is to cook. I never heard a better noise.', 'Reeve Alder');
      return;
    }
    if (has(c, 'scouts_quest')) {
      if (scoutsBack(c.st) < 4) {
        await c.say(`${scoutsBack(c.st)} of the four are home. The others are still up there somewhere. Look in the corners, would you?`, 'Reeve Alder');
        return;
      }
      flag(c, 'scouts_done');
      await c.say('Dunn, Ivy, Hob and Tansy. All four. I counted them twice. I\'d already started on the letters to their mothers.', 'Reeve Alder');
      await give(c, 'scoutbadge');
      await pay(c, 6000);
      await c.say('Greyfen gave him iron because he asked, and never asked him why. We won\'t make that mistake again.', 'Reeve Alder');
      return;
    }
    flag(c, 'scouts_quest');
    await c.say('I sent four scouts in through a drain, two nights ago. Fast, clever, and none of them over twenty. None of them came out.', 'Reeve Alder');
    await c.say('If you see them up there, send them home. One on each floor, if they stuck to the plan. They never stick to the plan.', 'Reeve Alder');
    await c.say('We\'ll find them.', 'Kael');
  },
  async llYsolde(c) {
    if (has(c, 'chapter9_done')) await c.say('Three hundred years my order has kept lamps lit against this. I had begun to think of it as a sort of gardening.', 'Warden Ysolde');
    else if (has(c, 'beat_lampeater')) await c.say('I can see lamps in the second-floor windows. Do you know how long it has been since I saw a light in Duskhold that wasn\'t violet?', 'Warden Ysolde');
    else await c.say('A lamp is a simple thing. Oil, a wick, and someone who comes back to fill it. Remember that, in the dark up there. Someone has to come back.', 'Warden Ysolde');
  },
  async llMarra(c) {
    if (has(c, 'rider_done')) {
      await c.say('The road is quiet. I can hear the goats complain all the way from Cinder. Bless you, all of you.', 'Headwoman Marra');
      return;
    }
    if (has(c, 'beat_rider')) {
      flag(c, 'rider_done');
      await c.say('Then it\'s finished. I\'ll tell the children he\'s only a story now.', 'Headwoman Marra');
      await give(c, 'riderspur');
      await pay(c, 5000);
      await c.say('It came off in my yard, the night he asked about the caldera. I kept it to throw at him.', 'Headwoman Marra');
      return;
    }
    if (has(c, 'rider_quest')) {
      await c.say('East off the causeway, about halfway up. You\'ll smell the stables before you see them. There\'s nothing alive in there, so I can\'t think why they smell.', 'Headwoman Marra');
      return;
    }
    await c.say('You remember the rider in black? Violet eyes. He asked me how deep the caldera goes, two days before the star fell.', 'Headwoman Marra');
    await c.say('He\'s up on that causeway. He\'s ridden down three of our wagons this week. He doesn\'t take the food. He just doesn\'t like it moving.', 'Headwoman Marra');
    if (!(await c.ask('He stables his horse under the road. Somebody ought to go and knock. Would you?', 'Headwoman Marra'))) return;
    flag(c, 'rider_quest');
    c.refresh();
    await c.say('The boy from the Gulls has already cut the lock on the stable road for you. Mind the lance. It goes where he looks.', 'Headwoman Marra');
  },
  async llAnsel(c) {
    if (has(c, 'well_done')) {
      await c.say('I asked it about the cat, you know. When I was small. It said, "Yes." I never did work out what I had asked.', 'Steward Ansel');
      return;
    }
    if (has(c, 'beat_answerer')) {
      flag(c, 'well_done');
      await c.say('Nothing? You called down, and nothing called back? Oh, that is wonderful. That is what wells are supposed to do.', 'Steward Ansel');
      await give(c, 'answerstone');
      await pay(c, 9000);
      return;
    }
    if (has(c, 'well_quest')) {
      await c.say('The old wellhead, by the ruined wall on the causeway. Watch what you say to it. Watch what you say to it LAST.', 'Steward Ansel');
      return;
    }
    await c.say('There is a well on the causeway. The Keepers used to ask it questions. His lordship asked it a great many, that last winter.', 'Steward Ansel');
    await c.say('It always answered, sir. In your own voice. I believe it is where the other one learned to talk.', 'Steward Ansel');
    if (!(await c.ask('It is far worse than anything else in this place. But I would sleep better if somebody went and stopped its mouth. Will you?', 'Steward Ansel'))) return;
    flag(c, 'well_quest');
    c.refresh();
    await c.say('Then here is the trick to the grille. You say nothing at all, and it opens. It hates that.', 'Steward Ansel');
  },
  async llAnsa(c) {
    if (!has(c, 'll_dawn')) {
      flag(c, 'll_dawn');
      await c.say('I brought the fire with me in a bucket. Don\'t tell anybody. It sulked the whole way over the sea.', 'Ansa');
      await c.say('This is the best work I will ever do, and it costs what it costs. I\'ve half a camp to feed. But you\'ve never been short, have you?', 'Ansa');
    } else await c.say('First Flame, dawn-glass, and no sleep. Have a look.', 'Ansa');
    await c.shop('lastDawn', 'Ansa');
  },
  async llWren(c) {
    if (has(c, 'chapter9_done')) await c.say('I won a great deal of egg money on you, dear. Eat up.', 'Granny Wren');
    else await c.say('Look at you, all elbows. Sit. There\'s stew, and a dry blanket, and nobody is allowed to talk about towers in here.', 'Granny Wren');
    await c.inn(100, 'Granny Wren');
  },
  async llArms(c) {
    await c.say('Everybody sent their best and nobody\'s sizes match. Take your pick. It all goes to the soup fund.', 'Quartermaster');
    await c.shop('lastArms', 'Quartermaster');
  },
  async llItems(c) {
    await c.shop('lastItems', 'Sutler');
  },
  async llGuard(c) {
    if (!has(c, 'gatehouse_key')) await c.say('North is the causeway, and then the gatehouse. It\'s locked. Lady Sable has something about that. She\'s in the big blue tent on the west side.', 'Greyfen guard');
    else if (has(c, 'chapter9_done')) await c.say('Look up. That tower\'s been lit violet my whole life. It\'s just dark now. Ordinary dark. I could look at it all night.', 'Greyfen guard');
    else await c.say('Up the causeway and through the gatehouse. We\'ll keep the fires lit, so you can find your way back.', 'Greyfen guard');
  },
  async llSailor(c) {
    await c.say('Captain Bram says if the night comes any further down we put everyone on boats. I said, to where? He said, "That\'s navigation, lad."', 'Bram\'s sailor');
  },
  async llLamplighter(c) {
    await c.say('We\'ve a lamp for every tent and eleven left over. Somebody said to put them on the road. For when you come home.', 'Lamplighter');
  },
  async llBoy(c) {
    if (has(c, 'freed_prisoners')) await c.say('You let my mum out of the Siegeworks. I\'m guarding this barrel for you.', 'Boy');
    else await c.say('I\'m guarding this barrel. It\'s an important barrel.', 'Boy');
  },
  async llScout1(c) {
    await c.say('My wrists still hurt. But I can say I was chained up in Duskhold, and nobody at home will ever top that.', 'Scout Dunn');
  },
  async llScout2(c) {
    await c.say('I sleep next to the campfire now. Right next to it. Tansy says I\'ve singed my hair.', 'Scout Ivy');
  },
  async llScout3(c) {
    await c.say('I had a good look in a bucket this morning. Definitely me. I waved, to check.', 'Scout Hob');
  },
  async llScout4(c) {
    await c.say('I walked that corridor eighty-one times. I count things now. You\'ve got four people. That\'s right, isn\'t it?', 'Scout Tansy');
  },
  async llMorvane(c) {
    await c.say('There were eleven lamps along the road last night. I counted them, and then I went to sleep. Just like that. Imagine.', 'Morvane');
    await c.say('He looks very small in Granny Wren\'s second-best blanket. She has given him the job of peeling onions. He is taking it extremely seriously.', '');
  },
  async lastlightBoard(c) {
    await bountyBoard(c, 'lastlight');
  },

  // ------------------------------------------------------------ the Black Causeway
  async causewayEnter(c) {
    flag(c, 'causeway_seen');
    await c.say('The road is one long spill of black glass, laid straight over the fire. Far up at the end of it Duskhold stands with all its windows lit.', '');
    await c.say('I\'ve dreamed about that tower. I was never this hot in the dream.', 'Lyra');
  },
  async gatehouse(c) {
    if (has(c, 'gatehouse_open')) return;
    if (!has(c, 'gatehouse_key')) {
      await c.say('The gatehouse of Duskhold. The portcullis is down, and it has a small, neat keyhole.', '');
      await c.say('Sable said she\'d tell us how to get in. The big blue tent, back at Lastlight.', 'Kael');
      return;
    }
    flag(c, 'gatehouse_open');
    c.shake();
    c.sfx('door');
    c.refresh();
    await c.say('Sable\'s key turns as if it had been oiled yesterday. The portcullis goes up, and warm lamplight comes out.', '');
    await c.say('Father walked in this way.', 'Kael');
    await c.say('And you are going to walk out of it.', 'Tobin');
  },
  async riderGate(c) {
    if (!has(c, 'rider_quest')) await c.say('A barred road going down under the causeway. Hoofprints lead in and out of it, burned into the glass.', '');
  },
  async wellGate(c) {
    if (!has(c, 'well_quest')) await c.say('A grille over an old wellhead. "Hello?" says Vex. "Hello," says the well, a little too soon.', '');
  },

  // ------------------------------------------------------------ the first floor: iron
  async ironEnter(c) {
    flag(c, 'iron_seen');
    await c.say('Chains. They hang from every beam and run along every wall, as thick as a leg. All the iron of fifteen years.', '');
    await c.say('They all go the same way. Up the hall, to that door.', 'Vex');
    await c.say('They\'re bolted on THIS side. You don\'t chain a door from the inside to keep people out.', 'Lyra');
  },
  async ironLeverA(c) {
    await lever(c, 'iron_a', 'two portcullises rise in the west rooms');
  },
  async ironLeverB(c) {
    await lever(c, 'iron_b', 'the bars before the great stair draw up');
  },
  async ironChains(c) {
    await c.say('A heap of spare chain. Every link is stamped with a number. The last one is five thousand, four hundred and seventy-nine. Somebody counted days.', '');
  },
  async scout1(c) {
    if (has(c, 'scout_1')) return;
    await c.say('Pull the pin by my foot! No, the OTHER foot! Oh, you beautiful people.', 'Scout Dunn');
    await c.say('The big fellow at the stairs did this. He didn\'t even seem angry. He just hung me up like a coat.', 'Scout Dunn');
    await scoutHome(c, 'scout_1');
  },
  async chainwarden(c) {
    if (has(c, 'beat_chainwarden')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('The door at the head of the stairs is breathing. Then it turns round. There is a gaoler underneath it, grown into the hinges.', '');
    await c.say('NOTHING. GOES. DOWN.', 'The Chainwarden');
    await c.say('We\'re going UP, you great gate!', 'Vex');
    await c.say('Look at its hands. If it chains one of us up, the rest keep hitting it until it lets go!', 'Kael');
    if (!(await boss(c, 'boss_chainwarden', 'beat_chainwarden'))) return;
    await c.say('The Chainwarden comes apart into a pile of links. Every chain in the hall goes slack at once, with a noise like rain.', '');
    await c.say('"Nothing goes down." He had himself locked in. All of this was to stop him getting out.', 'Tobin');
    await c.say('Fifteen years of iron. And it still sent the Shadow, and Sable, and the Long Night, straight out through the cracks.', 'Kael');
  },

  // ------------------------------------------------------------ the second floor: lamps
  async lampsEnter(c) {
    flag(c, 'lamps_seen');
    await c.say('It is dark up here. Not unlit. DARK. It has got into the doorways and set, like cold fat.', '');
    await c.say('It\'s looking at us.', 'Vex');
    await c.say('There are lamps. Great big ones, all full, and every one has gone out. Give me a minute. I\'m good at this.', 'Lyra');
  },
  async lampA(c) {
    await lightLamp(c, 'lamp_a', 'the dark tears away from a doorway to the east');
  },
  async lampB(c) {
    await lightLamp(c, 'lamp_b', 'it lets go of two doorways, north and east');
  },
  async lampC(c) {
    await lightLamp(c, 'lamp_c', 'the dark in the west doorway comes apart');
  },
  async lampD(c) {
    await lightLamp(c, 'lamp_d', 'the way to the stairs is clear');
  },
  async gloomWall(c) {
    await c.say('The dark fills the doorway from side to side. It is cold, and it gives a little, and it has too many eyes. It doesn\'t like the lamplight.', '');
  },
  async lampLedger(c) {
    await c.say('A ledger in a neat hand. "Four hundred lamps, filled at dusk, midnight and four." Then, in the same hand, much larger: "IT LIKES THE ONES THAT GO OUT."', '');
  },
  async scout2(c) {
    if (has(c, 'scout_2')) return;
    await c.say('Is that a real light? Say something only a real person would say.', 'Scout Ivy');
    await c.say('My feet hurt, and I want a sandwich.', 'Vex');
    await c.say('Oh, thank goodness. I\'ve been sat here holding a dead match for two days.', 'Scout Ivy');
    await scoutHome(c, 'scout_2');
  },
  async galleryLamp(c) {
    await c.say(has(c, 'beat_lampeater') ? 'The lamp burns clear and gold, as if it had never been out.' : 'The lamp is dead, and the glass has tooth marks on it.', '');
  },
  async lampeater(c) {
    if (has(c, 'beat_lampeater')) return;
    c.face('player', 'up');
    c.music(null);
    c.shake();
    await c.say('At the end of the gallery the dark has a mouth. It is full of lamps. They are all still burning, a long way down.', '');
    await c.say('It ate them. He lit four hundred lamps so he\'d never have to sleep, and it ate them.', 'Lyra');
    await c.say('It is one with the night. While the Tide is at Dusk you will hardly scratch it. Drag the Tide back toward the Dawn: light, fire, healing, all we have!', 'Tobin');
    if (!(await boss(c, 'boss_lampeater', 'beat_lampeater'))) return;
    c.flash(0xffe0a0);
    await c.say('It opens its mouth to scream, and four hundred lamps come out instead. They roll across the floor and settle, one by one, back on their hooks.', '');
    await c.say('Lamps, so he wouldn\'t fall asleep. You only do that if you\'re scared of who wakes up.', 'Lyra');
  },

  // ------------------------------------------------------------ the third floor: silver
  async silverEnter(c) {
    flag(c, 'silver_seen');
    await c.say('Mirrors, floor to ceiling. There is no door. There are only three tall glasses in the wall, and four of you in each of them. More or less.', '');
    await c.say('He sent for silver mirrors for fifteen years. Nobody\'s THAT vain.', 'Vex');
    await c.say('He was checking. Every morning. To see if it was still him.', 'Kael');
    await c.say('Then one of these three must tell the truth. A mirror shows what is there, when it is there. No more and no less.', 'Tobin');
  },
  async mirrorA1(c) { await mirror(c, 'a', 1); },
  async mirrorA2(c) { await mirror(c, 'a', 2); },
  async mirrorA3(c) { await mirror(c, 'a', 3); },
  async mirrorB1(c) { await mirror(c, 'b', 1); },
  async mirrorB2(c) { await mirror(c, 'b', 2); },
  async mirrorB3(c) { await mirror(c, 'b', 3); },
  async mirrorC1(c) { await mirror(c, 'c', 1); },
  async mirrorC2(c) { await mirror(c, 'c', 2); },
  async mirrorC3(c) { await mirror(c, 'c', 3); },
  async scout3(c) {
    if (has(c, 'scout_3')) return;
    await c.say('Don\'t tell me. One of us is Hob and one of us is the mirror.', 'Scout Hob');
    await c.say('There isn\'t a mirror there. You\'re talking to a wall.', 'Vex');
    await c.say('...That explains why I was winning.', 'Scout Hob');
    await scoutHome(c, 'scout_3');
  },
  async silverFour(c) {
    if (has(c, 'beat_silver')) return;
    c.face('player', 'up');
    await c.say('Four people are waiting at the end of the hall. They are standing exactly the way you are standing.', '');
    await c.say('...I do NOT hold my staff like that.', 'Lyra');
    await c.say('We are what he wanted to see. We never get tired. We never get older. Put down your things and come in.', 'Silver Kael');
    await c.say('I am looking at my own double. He is the healer. While he stands, the other three will not stay down.', 'Tobin');
    await c.say('Then we\'re sorry in advance, Tobin.', 'Vex');
    if (!(await boss(c, 'boss_silver', 'beat_silver'))) return;
    c.flash(0xd8f0ff);
    await c.say('They crack from the edges in. The last thing left of them is Silver Lyra\'s face, looking surprised.', '');
    await c.say('On the back of the biggest mirror somebody has scratched a row of words, one for each morning. "Me. Me. Me. Me. Me. Not sure. Me. Not sure. Not sure."', '');
    await c.say('The row stops halfway along.', '');
  },

  // ------------------------------------------------------------ the fourth floor: sleepless
  async watchEnter(c) {
    flag(c, 'watch_seen');
    await c.say('A guardroom. Every bed is made, and there is dust on every pillow. The clocks on the wall all say ten past four.', '');
    await c.say('Ten past four. That\'s when Father died.', 'Kael');
    await c.say('That is when all of it stopped, I think. He has been in the same night ever since.', 'Tobin');
  },
  async watchLever(c) {
    await lever(c, 'watch_open', 'a grille slides back from the north stair');
  },
  async watchTable(c) {
    if (bountyStatus(c.st, 'nightshift') !== 'slain' && bountyStatus(c.st, 'nightshift') !== 'paid') await c.say('A duty roster. Two names on it, Gaunt and Grim, for every watch of every night. Nobody ever wrote a third.', '');
    else await c.say('A duty roster. Somebody has written "RELIEVED" across it, and signed it "Vex".', '');
  },
  async watchClock(c) {
    await c.say(has(c, 'beat_stoppedhour') ? 'Tick. Tock. It says a quarter to five. Time is getting on.' : 'Ten past four. The pendulum hangs perfectly still, a little to one side.', '');
  },
  async scout4(c) {
    if (has(c, 'scout_4')) return;
    await c.say('Seventy-nine. Eighty. Eighty-one. If it\'s the same you go on. If it\'s different you turn round. If it\'s the same you...', 'Scout Tansy');
    await c.say('Tobin puts a hand on her shoulder. She stops walking for the first time in two days.', '');
    await c.say('...You turn round. When something\'s different. I worked it out. I was just too tired to do it. Four in a row, I think. FOUR.', 'Scout Tansy');
    await scoutHome(c, 'scout_4');
  },
  async nightEnter(c) {
    flag(c, 'night_seen');
    await c.say('A long corridor, with a carpet. A clock, a few portraits, a few statues. It is the most ordinary place in Duskhold.', '');
    await c.say('There is a note pinned under the first lamp.', '');
    await give(c, 'nightnote');
    await c.say('"I walk the corridor to stay awake. When it is as it was, I go on. When it is not, I turn round. It is not always as it was."', '');
    await c.say('Then have a good look now. This is what it\'s supposed to look like.', 'Vex');
  },
  async nightOn(c) {
    await nightTurn(c, true);
  },
  async nightBack(c) {
    await nightTurn(c, false);
  },
  async nightChime(c) {
    c.sfx('holy');
    c.toast(`Far away, a clock strikes ${HOURS[nightCount(c.st)]}.`);
  },
  async nightWrong(c) {
    c.sfx('dark');
    c.shake();
    await c.say('Every clock in the keep strikes twelve. The corridor begins again.', '');
  },
  async nightOut(c) {
    c.sfx('holy');
    await c.say('The clock strikes four, and the corridor lets you go.', '');
  },
  async nightClock(c) {
    if (nightOdd(c.st) === 3) await c.say('A tall mirror. There is nobody in it.', '');
    else if (has(c, 'beat_stoppedhour')) await c.say('It ticks along quietly, like any clock.', '');
    else await c.say(`An old clock. Its one hand points at ${HOURS[nightCount(c.st)]}.`, '');
  },
  async nightPortrait(c) {
    await c.say('A Keeper of Duskhold. There is a little brass plate, and it says AWAKE.', '');
  },
  async nightStatue(c) {
    if (nightOdd(c.st) === 2 || nightOdd(c.st) === 4) await c.say('That isn\'t what you remember standing here.', '');
    else await c.say('A stone Keeper with his hands over his ears.', '');
  },
  async oddSable(c) {
    await c.say('Go on. It is perfectly safe. I have been this way a hundred times.', 'Sable');
    await c.say('She is smiling. She hasn\'t blinked.', '');
  },
  async oddGuard(c) {
    await c.say('A guard, with his face to the north. However you walk round him, you only ever see his back.', '');
  },
  async stoppedHour(c) {
    if (has(c, 'beat_stoppedhour')) return;
    c.face('player', 'up');
    c.music(null);
    c.shake();
    await c.say('A clock as tall as a house leans down and looks at you. Both its hands are pointing at ten past four.', '');
    await c.say('NOT YET. HE IS NOT READY. IT IS STILL TONIGHT.', 'The Stopped Hour');
    await c.say('It\'s keeping him in it. The worst night of his life, over and over, so he never gets to the morning.', 'Lyra');
    await c.say('It can turn time back and take its wounds with it. When those hands start going the wrong way, hit it with everything at once and jam them!', 'Vex');
    if (!(await boss(c, 'boss_stoppedhour', 'beat_stoppedhour'))) return;
    c.sfx('holy');
    await c.say('Something goes tick.', '');
    await c.wait(500);
    await c.say('It is a very small noise. Then another clock joins in, and another, all the way down the tower. Eleven minutes past four.', '');
    await c.say('Fifteen years late. Good morning, Father.', 'Kael');
  },

  // ------------------------------------------------------------ the fifth floor
  async studyEnter(c) {
    flag(c, 'study_seen');
    await c.say('Two small rooms and a hall. A desk, a bed, a shelf. This is where he lives. It is as tidy as a cell.', '');
    await c.say('Rest here, if we\'re going to rest. I don\'t think there\'s another floor.', 'Vex');
  },
  async keeperDesk(c) {
    await c.say('A pile of letters, none of them sent. They all start the same way. "Dear Sable, if I should give you an order tomorrow, do not..."', '');
    await c.say('She\'ll want those.', 'Tobin');
  },
  async keeperShelf(c) {
    await c.say('Every book on the shelf is about how to stay awake, except one. The Child\'s Garden of Stars. It has a library stamp from Brindle.', '');
  },
  async keeperBed(c) {
    await c.say('The bed has never been slept in. There is a sword lying on the pillow, where a head would go.', '');
  },
  async keeperPortrait(c) {
    await c.say('Two boys on a wall in the sun, grinning. One has a wooden sword. The other has a lantern far too big for him. "A. and M., Vesperholt."', '');
    await c.say('...That\'s them. That\'s Father, and that\'s HIM. They were friends.', 'Kael');
  },
  async keeperClock(c) {
    await c.say('It is ticking. The dust on the glass has slid off in one piece.', '');
  },
  async keeperMirror(c) {
    await c.say('The last mirror in the keep. Someone has hung a coat over it.', '');
  },
  async throneLamp(c) {
    await c.say(has(c, 'beat_morvane') ? 'Lyra has lit the lamp. It didn\'t need much asking.' : 'A great lamp with no oil in it. A violet spark crawls about inside the glass.', '');
  },
  async lastDoor(c) {
    if (has(c, 'morvane_kept')) await c.say('The throne is empty, and the door behind it is shut. You put a hand on it. After a moment, from the other side, somebody knocks. Twice. Gently.', '');
    else if (has(c, 'beat_morvane')) await c.say('Behind the throne the great door stands shut, wound about with chain and light. It is cold to stand near. Nothing knocks.', '');
    else await c.say('Behind the throne there is a door.', '');
  },
  async lastKeeper(c) {
    if (has(c, 'beat_morvane')) return;
    c.face('player', 'up');
    c.music(null);
    await c.say('A throne room without a throne\'s worth of furniture. Behind the chair stands a door as high as the roof. It is open by the width of a hand.', '');
    await c.say('You are late. I said to myself, they will come by midnight. And then it was midnight for such a long time.', 'Lord Morvane');
    await c.say('It\'s over. Your clock\'s going again. Come away from the door.', 'Kael');
    await c.say('I cannot. I am all that is holding it. Do you understand? I have not been guarding the night from you. I have been standing in the WAY.', 'Lord Morvane');
    await c.wait(400);
    await c.say('AND HE IS SO TIRED.', 'The other voice');
    await c.say('...Yes. I am. That is it, talking. It has nearly all of me now. I asked you to finish this, at Vesperholt. I am asking again.', 'Lord Morvane');
    await c.say('Sable is on the stair behind you. She has run all the way.', '');
    await c.say('Listen to me. He points his sword at the one he means to strike. Whoever that is, get your guard up.', 'Sable');
    await c.say('When the night comes round him, he is hard to touch. Bring the Dawn. And when the mouth talks, HE is still in there, and he will fight it. When he does, do not waste it.', 'Sable');
    await c.say('We\'re not here to finish you. We\'re here to get you out. You can tell it I said so.', 'Kael');
    await c.say('How like your father. He lost, you know.', 'Lord Morvane');
    if (!(await boss(c, 'boss_keepermorvane', 'beat_morvane', { noRun: true, music: 'lastkeeper' }))) return;
    healAll(c.st);
    c.flash(0xfff0c0);
    c.shake();
    await c.say('The crown breaks. Something long and black goes out of him through the crack in the door, and it goes on leaving for a very long time.', '');
    c.music('nursery');
    await c.say('...Oh. It is quiet. I had forgotten it could be quiet.', 'Morvane');
    await c.say('The big door swings. It has been pushed from the far side. It opens another hand\'s width.', '');
    await c.say('It is awake. It woke when I fell. But hear me, for once I am sure who is speaking. This door is only its mouth. It is not where it LIVES.', 'Morvane');
    await c.say('My mother knew. Maren Vesper knew before her. She went as far away as she could, and found where its heart was buried, and she built a village on top. To sit on it.', 'Morvane');
    await c.say('...Brindle. You mean Brindle.', 'Kael');
    await c.say('Under the old well. That is why the Dawnshard was kept there. That is why the star had to fall there. Go home, boy. It is under your home.', 'Morvane');
    c.shake();
    await c.say('And somebody has to shut this one. It will hold if there is a Keeper on it. I have had some practice.', 'Morvane');
    await c.say('No. You\'ve done your watch. We\'ve four hundred lamps, five shards, and all the chain in the world. We can shut a DOOR.', 'Lyra');
    await c.say('Morvane looks at Kael. So does everybody else.', '');
    const home = await theLastDoor(c);
    if (home) {
      flag(c, 'morvane_home');
      await c.say('You\'re not staying. My father didn\'t come here to lose a friend, and neither did I. Get up. Lean on me.', 'Kael');
      await c.say('I killed him, Kael.', 'Morvane');
      await c.say('I know. You can be sorry for the rest of your life. That means you have to have one.', 'Kael');
      c.sfx('holy');
      c.flash(0xffe0a0);
      await c.say('It takes all of you, and all the chain on the first floor, and Lyra\'s light run through every link of it. The door closes. It stays closed.', '');
      await c.say('Sable takes his other arm. Nobody says anything on the stairs. There are a great many stairs.', '');
    } else {
      flag(c, 'morvane_kept');
      await c.say('...Is it what you want? You. Not it.', 'Kael');
      await c.say('It is the first thing I have wanted by myself in fifteen years. Let me be the Keeper. Once. Properly.', 'Morvane');
      await c.say('My lord.', 'Sable');
      await c.say('There are some letters on my desk. I ought to have sent them. You were the best of us, Sable. I did know it was you, at the door.', 'Morvane');
      c.sfx('door');
      await c.say('He goes through with a lamp in his hand. The great door closes behind him, slowly, like someone being careful not to wake a house. There is a click.', '');
      await c.say('Sable stands there for a long time. Then she goes and gets the letters.', '');
    }
    await c.warp(LASTLIGHT_AT.map, 14, 12, 'down', 'ch9End');
  },
  async ch9End(c) {
    if (has(c, 'chapter9_done')) return;
    await c.say('They see you coming down the causeway, and the singing stops. Then it starts again, and nobody is being quiet about it.', '');
    if (has(c, 'morvane_home')) {
      await c.say('A hundred people look at the old man between Kael and Sable. Nobody moves. Then Granny Wren comes out of her tent with a blanket.', '');
      await c.say('Well, don\'t just stand there. He\'s frozen. And somebody move that lad off my barrel.', 'Granny Wren');
    } else {
      await c.say('Sable walks through the middle of it with a bundle of letters held flat against her coat. People make room for her.', '');
      await c.say('He kept his watch. Write that down, one of you. Write it down properly.', 'Sable');
    }
    await c.say('The tower\'s dark. But it\'s still night. Why is it still night?', 'Vex');
    await c.say('Because we shut its mouth. We haven\'t stopped its heart. It\'s under Brindle. It\'s been under my mother\'s kitchen the whole time.', 'Kael');
    await c.say('Then we\'re going home.', 'Lyra');
    healAll(c.st);
    flag(c, 'chapter9_done');
    c.refresh();
    if (SCRIPTS.ch10Begin) await SCRIPTS.ch10Begin(c);
    if (!has(c, 'ch10_start')) await c.say('That is the end of Chapter 9. Chapter 10, the last one, is on the way! There may still be bounties and lost scouts to find.', '');
  },

  // ------------------------------------------------------------ optional: the Rider in Black
  async stablesEnter(c) {
    flag(c, 'stables_seen');
    await c.say('A stable cut into the glass under the road. Clean straw, full troughs. Nothing in here has eaten any of it.', '');
  },
  async stablesLever(c) {
    await lever(c, 'stables_open', 'a gate bangs open to the north-east');
  },
  async stablesTack(c) {
    await c.say('A rack of wagon plates, nailed up in rows like trophies. Cinder Hamlet. Greyfen. Port Wyn. One says EGGS.', '');
  },
  async riderBlack(c) {
    if (has(c, 'beat_rider')) return;
    c.face('player', 'up');
    c.shake();
    await c.say('He is already in the saddle. The horse has no head, only a violet fire where one should be. It is still managing to look at you.', '');
    await c.say('How deep does it go, I asked her. She would not say. I went and looked. It goes all the way down.', 'The Rider in Black');
    await c.say('Watch the lance! Whoever it swings toward is next. If that\'s you, get your guard up!', 'Kael');
    if (!(await boss(c, 'boss_riderblack', 'beat_rider'))) return;
    await c.say('The armour folds up on the sand with nothing in it. The horse trots twice round the yard, finds that nobody is on it, and goes out like a candle.', '');
    await c.say('Let\'s tell Marra. She\'ll want the good news with her tea.', 'Vex');
  },

  // ------------------------------------------------------------ optional: the Answering Well
  async wellEnter(c) {
    flag(c, 'well_seen');
    await c.say('Wet stairs, going round and round. Every footstep comes back a little late, and there is one too many of them.', '');
    await c.say('This is where he came to ask. And this is where it started to answer.', 'Tobin');
  },
  async wellLever(c) {
    await lever(c, 'well_open', 'a grille lifts out of the water');
  },
  async answerer(c) {
    if (has(c, 'beat_answerer')) return;
    c.face('player', 'up');
    c.music(null);
    c.shake();
    await c.say('The water stands up. It has a great many faces, and it is trying them on.', '');
    await c.say('Who\'s there?', 'Kael');
    await c.say('WHO\'S THERE? WHO\'S THERE? A BOY WHO TALKS TO HIS FATHER WHEN HE THINKS NOBODY IS LISTENING.', 'The Answerer');
    await c.say('It repeats things. It\'ll throw our last trick of the round right back at us. So be careful who goes LAST!', 'Lyra');
    if (!(await boss(c, 'boss_answerer', 'beat_answerer'))) return;
    await c.say('The faces go under one at a time. The last one is a young man with ink on his cuffs. He looks relieved.', '');
    await c.say('Hello?', 'Vex');
    await c.wait(700);
    await c.say('Nothing. It is a hole with some water in it.', '');
  },

  // ------------------------------------------------------------ bounties
  async huntGatebreaker(c) {
    await hunt(c, 'gatebreaker', 'The hill gets up. It has a battering ram where its face should be, and it has seen you.');
  },
  async huntSoot(c) {
    await hunt(c, 'sootmother', 'Shhh. Mind your boots, dears. I\'ve only just swept.');
  },
  async huntNightshift(c) {
    await hunt(c, 'nightshift', 'Halt! Password! ...Grim, what\'s the password? Dunno, Sarge. Nobody ever came.');
  },
};

/** The choice at the last door: carry Morvane out, or let him keep it. */
async function theLastDoor(c: Ctx): Promise<boolean> {
  for (;;) {
    const pick = await c.choose(['Take him home', 'Let him keep the door'], 'Morvane');
    if (pick === 0) return true;
    if (pick === 1) return false;
  }
}
