/** Chapter 2. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { notice } from '../../data/notice';
import { addItem, has, rest, set } from '../rules/state';
import { by, charm, got, sleep, teach, pimCoffee } from './ch1';
import type { Ctx, Script } from './ctx';

const pay = async (c: Ctx, gold: number) => {
  c.st.gold += gold;
  c.sfx('chest');
  await c.say(`Received ${gold} gold.`);
};

export const CH2: Record<string, Script> = {
  // ------------------------------------------------------------------ the crossing
  sailOut: async (c) => {
    if (has(c.st, 'ch2_done')) {
      const r = await c.choose(['To the ship', 'To Halfway', 'Stay here'], 'Bram');
      if (r === 0) return c.warp('helping', 10, 15, 'up');
      if (r === 1) return c.warp('halfway', 16, 26, 'up');
      return;
    }
    await c.say('New mast, old everything else. Pim says he is coming to cook, because at sea nobody can tell him it isn\'t morning.', 'Bram');
    if (!(await c.ask('It is a long way over and we won\'t be back for a good while. Shall we go?', 'Bram'))) return c.say('Quite right. The sea will keep. It has nothing else on.', 'Bram');
    set(c.st, 'ch2_start');
    for (const p of c.st.party) rest(p);
    await c.warp('helping', 10, 13, 'up', 'ch2Sea');
  },
  ch2Sea: async (c) => {
    await c.say('Nineteen days out of Port Wyn, south by south-east.');
    await c.say('The nights have been getting shorter. Yesterday\'s was about the length of a sandwich.', 'Maris');
    await c.say('They\'ve been going that way for a year and more, down here. It\'s only been working its way north. Port Wyn was the last to hear about it, same as with hats.', 'Bram');
    await c.say('I don\'t like it. I used to be taller than you by teatime. Now there is no teatime.', 'Smudge');
    await c.say('Stand behind the mast when it\'s bad. There is always a bit behind the mast.', 'Maris');
    await c.say('Maris! Go to the bow and take me a sight of the sun, would you? Then come and tell me I\'m wrong.', 'Bram');
  },
  bramWheel: async (c) => {
    if (has(c.st, 'ch2_done')) {
      await by(c, 'Bram', [
        ['ch10_done', 'Sun\'s up, tide\'s in, and the almanac\'s right. I hardly know what to do with my face.'],
        ['ch8_done', 'You steer by her, and I\'d swear that she steers by you. I\'ve missed having somebody to talk to on the night watch.'],
        ['ch7_done', 'Straight up over the mast, and not a scrap of shade on the whole deck. I\'ve put a blanket over the wheel. It was too hot to hold.'],
        ['ch6_done', 'That\'s the prettiest thing I ever steered by, and it\'s no use to me at all. It doesn\'t MOVE.'],
        ['ch5_done', 'The mast has got a shadow as long as the ship. I walked all the way down it this morning, for the exercise.'],
        ['ch4_done', 'She\'s throwing a shadow on the water again. Only a small one. I\'ve been leaning over the side to look at it.'],
        ['ch3_done', 'I heard those bells from out here. I took my hat off. I don\'t know why. I put it on again after.'],
        ['ch3_start', 'She\'s riding at anchor, and she likes it here. I put the kettle on at noon. It\'s still noon, so I\'ve put it on again.'],
      ], 'We\'re riding at anchor. That cutter\'s gone, but a rowing boat\'s come alongside. There\'s somebody on deck, trying to look like nobody.');
      if (has(c.st, 'ch3_start')) {
        const r = await c.choose(['The Old Harbour', 'Halfway', 'Port Wyn', 'Stay aboard'], 'Sail to');
        if (r === 0) return c.warp('oldharbour', 17, 30, 'up');
        if (r === 1) return c.warp('halfway', 16, 26, 'up');
        if (r === 2) return c.warp('portwyn', 22, 26, 'up');
        return;
      }
      const r = await c.choose(['Halfway', 'Port Wyn', 'Stay aboard'], 'Sail back to');
      if (r === 0) return c.warp('halfway', 16, 26, 'up');
      if (r === 1) return c.warp('portwyn', 22, 26, 'up');
      return;
    }
    if (has(c.st, 'storm')) return c.say('Clear the deck! I\'ll mind the wheel, you mind the guests!', 'Bram');
    await c.say('A sight from the bow, please, and the hour. I make it eight in the morning, and I would like to go on making it that.', 'Bram');
  },
  pim: (c) => pim(c),
  sight: async (c) => {
    if (has(c.st, 'ch2_done')) return c.say('It is exactly overhead. It was exactly overhead yesterday.');
    if (has(c.st, 'storm')) return c.say('Not now!', 'Maris');
    await c.say('She holds up the sextant, and frowns, and wipes the sextant, and holds it up again.');
    await c.say('Grandad? It\'s noon.', 'Maris');
    await c.say('It\'s eight.', 'Bram');
    await c.say('I know it is. But that\'s noon.', 'Maris');
    await c.say('...What\'s that line?', 'Smudge');
    await c.say('Across the sea ahead, straight as a table edge, the light stops moving. On the near side of it, all the weather that ever tried to cross is standing in a heap.');
    set(c.st, 'storm');
    c.shake();
    c.flash();
    c.music('noonBoss');
    c.refresh();
    await c.say('HOLD ON TO SOMETHING THAT ISN\'T ME!', 'Bram');
    await c.say('Things are coming over the rail.');
  },
  stormCheck: async (c) => {
    const left = ['storm_1', 'storm_2', 'storm_3'].filter((f) => !has(c.st, f)).length;
    if (left) return c.say(left === 2 ? 'That\'s one lot! Two more!' : 'One more, by the mast!', 'Maris');
    c.shake();
    await c.say('That\'s the last of them. Grandad, turn her!', 'Maris');
    await c.say('I am turning her! She is not a door!', 'Bram');
    c.shake();
    await c.fadeOut(700);
    set(c.st, 'landed');
    for (const p of c.st.party) rest(p);
    await c.warp('halfway', 16, 26, 'up', 'ch2Land');
  },

  // ------------------------------------------------------------------ Halfway
  ch2Land: async (c) => {
    await c.say('And then there is no wind at all.');
    await c.say('We\'re not wrecked. I want that written down. We arrived at a jetty, at speed.', 'Bram');
    await c.say('Maris, look at the town. Look at the MIDDLE of the town.', 'Smudge');
    await c.say('A line runs up the high street. West of it, it is a bright afternoon. East of it, there are stars out.');
    await c.say('I\'ll see to the rudder. You find out who\'s in charge, and which half.', 'Bram');
  },
  bramDock2: async (c) => {
    const { st } = c;
    if (has(st, 'ch2_done')) {
      const r = await c.choose(['To the ship', 'To Port Wyn', 'Stay here'], 'Bram');
      if (r === 0) return c.warp('helping', 10, 15, 'up');
      if (r === 1) return c.warp('portwyn', 22, 26, 'up');
      return;
    }
    if (!has(st, 'wind_back')) return by(c, 'Bram', [
      ['met_halfway', 'The rudder\'s mended. It\'s the wind I can\'t hammer. Get that lot moving and we\'ll have some.'],
    ], 'Rudder\'s bent. The town hall is on the dark side, by the board. Mind the curb.');
    await c.say('Feel that? That\'s a south-westerly. I could kiss it.', 'Bram');
    if (!(await c.ask('Ready to go on?', 'Bram'))) return c.say('I\'ll hold her here. Enjoy the weather, it\'s new.', 'Bram');
    await c.warp('helping', 10, 13, 'up', 'ch2End');
  },
  odalys: async (c) => {
    const { st } = c;
    if (has(st, 'ch2_done')) return c.say('There is a breeze on my half. I have had to buy paperweights.', 'Odalys');
    if (has(st, 'wind_back')) return c.say('Go on, before it changes its mind. And if you meet whoever is holding that sun: tell them we would like the other half of our evening.', 'Odalys');
    if (has(st, 'beat_doldrum')) {
      set(st, 'wind_back');
      await c.say('The curtains moved. I thought it was Benna sighing.', 'Odalys');
      await c.say('It was a bit me.', 'Benna');
      await c.say('Thirty ships went out past our window this morning, all of them late and all of them shouting. Best noise I\'ve heard in a year.', 'Odalys');
      await pay(c, 300);
      await got(c, 'seaglass', 2);
      return c.say('Your grandfather is at the jetty with his face in the wind, like a dog. You\'d better go.', 'Benna');
    }
    if (has(st, 'met_halfway')) return c.say('The boat goes from the west beach. Take a hat.', 'Odalys');
    await c.say('Welcome to Halfway! I\'m the Halfmaster. That is, half of it. I do the day.', 'Odalys');
    await c.say('I do the night. We were married before the line came. It came down the middle of the table.', 'Benna');
    await c.say('We have breakfast and supper together. It\'s the same meal.', 'Odalys');
    await c.say('We\'re bound for Solenne. We\'ve only stopped for wind.', 'Maris');
    await c.say('Then you have stopped for good. Wind is only air going from somewhere warm to somewhere that\'s cooling down. Here, the warm side stays warm and the cold side stays cold, and nothing is on its way to being anything.', 'Benna');
    await c.say('There are thirty ships out west of us, all bound the same way. They tied up together to share the soup. We called it the Becalmed. For a while they used to wave.', 'Odalys');
    await c.say('They\'re asleep. Every one of them. There is something sitting on the big ship in the middle, and the closer you row, the less you see the point of rowing.', 'Benna');
    await c.say('I don\'t really sleep. I haven\'t the eyelids.', 'Smudge');
    await c.say('...Hello. Then perhaps you two should go. The boat is on the west beach, up the north road. Tell the rower we said so.', 'Benna');
    set(st, 'met_halfway');
  },
  benna: (c) => by(c, 'Benna', [
    ['ch2_done', 'A cloud went over the line today. In one side white, out the other side black. The whole town came to see.'],
    ['beat_doldrum', 'Tell my better half first. The day side likes to hear things first.'],
    ['met_halfway', 'If you find your eyes closing out there, get into the sun. If you find yourself burning, get into the shade. That\'s all we know, and it took us a year.'],
  ], 'Talk to Odalys. That side does the talking. This side does the thinking.'),
  hallShelf: (c) => c.say('"Minutes of the Meeting on Whether It Is Still the Same Meeting."'),
  gardener: (c) => by(c, 'Gardener', [
    ['wind_back', 'My beans are all leaning. They\'ve never leaned! They look so relaxed.'],
  ], 'Everything on this side has been in flower since last spring. You\'d think that was nice. They\'re exhausted.'),
  lamplighter: (c) => by(c, 'Lamplighter', [
    ['wind_back', 'Two lamps blew out. I got to light them again! I took my time about it.'],
  ], 'I lit the lamps thirteen months ago. Best day\'s work I ever did. Only day\'s work I ever did.'),
  lineKid: (c) => c.say('If I stand like this, I\'m up past my bedtime and also it isn\'t bedtime. Mum can\'t do a thing.', 'Wren'),
  halfWell: (c) => c.say('Half the bucket comes up warm.'),
  store2: async (c) => {
    if (!has(c.st, 'saw_store2')) {
      set(c.st, 'saw_store2');
      await c.say('Everything here is meant for a voyage. Nobody\'s been on one, so it\'s all as good as new.', 'Storekeeper');
    }
    await c.shop('halfway');
  },
  nightInn: async (c) => {
    await c.say('Best beds in the world. It\'s always the right time to be in one.', 'Innkeeper');
    if (!(await c.ask('A bed is 25 gold. Stay a while?', 'Innkeeper'))) return;
    if (c.st.gold < 25) return c.say('Pay me in the morning. That\'s a joke we have here. Go on up.', 'Innkeeper').then(() => sleep(c));
    c.st.gold -= 25;
    await sleep(c);
  },
  snorer: (c) => c.say('Zzz... five more minutes... zzz.'),

  // ------------------------------------------------------------------ side work in the town
  vex: async (c) => {
    const { st } = c;
    const n = st.inv.shiplog ?? 0;
    if (has(st, 'logs_done')) return c.say('Thirty policies, not one payout. I may retire. I may retire twice.', 'Vex');
    if (n >= 3) {
      await c.say('Three logs, three ships, and every last entry says "having a sit down". That\'s not a storm and it\'s not a wreck. That\'s a nap. We don\'t cover naps.', 'Vex');
      addItem(st, 'shiplog', -3);
      set(st, 'logs_done');
      await pay(c, 400);
      await got(c, 'seaglass', 2);
      await c.say('I knew somebody once who\'d have rowed out there and shouted at it. He\'d have been right, too. He was always so annoying about it.', 'Vex');
      return;
    }
    if (has(st, 'logs_quest')) return c.say(`Three ships\' logs, from out on the Becalmed. ${n ? `${n} so far. ` : ''}They\'ll be in chests. Sailors think a chest is a filing system.`, 'Vex');
    await c.say('Marine insurance. I used to rob ships. This is the same work, with chairs.', 'Vex');
    await c.say('You\'re VEX. Tobin talks about you. You\'re on the ceiling of the chapel!', 'Maris');
    await c.say('I\'ve seen it. They gave me a harp.', 'Vex');
    await c.say('I\'ve thirty ships insured against storm, fire, whale and mutiny, and all of them ' + (has(st, 'ch2_done') ? 'stopped, for a year' : 'have stopped') + ', and "stopped" isn\'t on the form. Bring me the logs from three of them and I\'ll know what I owe. I pay well. It\'s a new feeling.', 'Vex');
    set(st, 'logs_quest');
  },
  vexClock: (c) => c.say('A clock with one hand. A little label says: "Close enough. V."'),
  ines: async (c) => {
    const { st } = c;
    if (has(st, 'letters_done')) return c.say('We\'ve worked it out. He gets up early and I stay up late and it\'s the same time. We\'re having a picnic on the line.', 'Ines');
    if (has(st, 'letter_back')) {
      await c.say('He wrote back! What does it say? No, don\'t tell me. Tell me.', 'Ines');
      await c.say('It says "Yes. Sorry. I was asleep. Yes."', 'Maris');
      await c.say('...That is the best letter anyone has ever sent anyone. Here. My father blew this to call the gulls in, when there was wind to bring them.', 'Ines');
      set(st, 'letters_done');
      return charm(c, 'whistle');
    }
    if (has(st, 'letters_quest')) return c.say('Rafe, over by the inn. Curly hair. Horizontal, probably.', 'Ines');
    await c.say(has(st, 'ch10_done') ? 'He\'s only over THERE. He sat down, the first night, and shut his eyes for a minute, and he\'s a year behind on it. I could walk across and ask him, now. And I can\'t. So I\'ve written it down.' : 'You can cross the line, can\'t you? I get so sleepy on that side, and Rafe goes all squinty on this one. We\'ve been leaving each other notes.', 'Ines');
    if (!(await c.ask('Would you take him this one? I need an answer to it. It\'s only one question.', 'Ines'))) return;
    set(st, 'letters_quest');
    await got(c, 'letter');
  },
  rafe: async (c) => {
    const { st } = c;
    if (has(st, 'letter_back')) return c.say('I\'m awake! I\'m so awake. Is it always like this?', 'Rafe');
    if (st.inv.coffee && has(st, 'letters_quest')) {
      await c.say('You wave the cup under his nose. One eye opens. Then, with a sort of snap, the other.');
      await c.say('What day is it? Is that for me? Is that from INES?', 'Rafe');
      await c.say('He reads it. He reads it again. He looks for a pencil in every pocket he has.');
      addItem(st, 'coffee', -1);
      if (st.inv.letter) addItem(st, 'letter', -1);
      set(st, 'letter_back');
      return c.say('There. Give her that. Run! No, walk. No, run!', 'Rafe');
    }
    await c.say('Zzz.', 'Rafe');
    if (!has(st, 'letters_quest')) return c.say('He is asleep standing up. It looks practiced.');
    set(st, 'rafe_asleep');
    await c.say('He\'s not waking up for a letter. He might for coffee. The sort Pim makes.', 'Maris');
  },
  board2: async (c) => {
    const { st } = c;
    for (const b of BOUNTIES) {
      if (has(st, b.beat) && !has(st, b.paid)) {
        set(st, b.paid);
        await c.say(`${b.name}: done! The purse is in the box under the board.`);
        await pay(c, b.gold);
        await got(c, 'seaglass', b.glass);
      }
    }
    const open = BOUNTIES.filter((b) => !has(st, b.beat));
    if (!open.length) return c.say('The board is empty. Someone has pinned up a drawing of a cat.');
    const r = await c.choose([...open.map((b) => notice(b.name, has(st, b.take) ? 'Taken' : 'New')), 'Leave it'], 'WANTED');
    const b = open[r];
    if (!b) return;
    await c.say(b.notice);
    if (has(st, b.take)) return;
    if (!(await c.ask(`${b.gold} gold and sea glass. Take it on?`))) return;
    set(st, b.take);
    c.refresh();
  },

  // ------------------------------------------------------------------ outside
  strandArrive: async (c) => {
    set(c.st, 'saw_strand');
    await c.say('The line goes on up the road, right to the sea. Day on the left. Night on the right.', 'Maris');
    await c.say('The things on the left look cross, and the things on the right look hungry.', 'Smudge');
  },
  notYet2: async (c) => {
    await c.say('No boats out without the Halfmasters\' say-so. Town hall, dark side. It\'s not that I don\'t trust you. It\'s that I\'d have to row out and fetch you.', 'Rower');
    await c.warp('strand', 6, 14, 'right');
  },
  rower: (c) => by(c, 'Rower', [
    ['beat_doldrum', 'They woke up and every one of them asked what they\'d missed. I said: soup.'],
    ['met_halfway', 'Boat\'s at the end of the jetty. I go as far as the first ship. After that I start to feel comfortable, and I don\'t like it.'],
  ], 'No boats out without the Halfmasters\' say-so. The town hall is on the dark side of Halfway, by the board.'),
  bosun: async (c) => {
    await c.say('An anchor stands upright in the sand with nobody holding it. As you get closer, it turns round.');
    if (!(await c.ask('Challenge the Bosun?'))) return;
    if ((await c.battle('bosun')) !== 'win') return;
    set(c.st, 'beat_bosun');
    c.refresh();
    await c.say('The chain goes slack. Somewhere inside it, someone says "Dismissed", and sounds glad. The board in Halfway will pay for this.');
  },
  coldArrive: async (c) => {
    set(c.st, 'saw_cold');
    await c.say('It\'s freezing. Nothing here has had the sun on it for more than a year.', 'Maris');
    await c.say('Somebody has been here. Lots of somebodies. They don\'t leave footprints, but... I can tell.', 'Smudge');
  },
  mooneel: async (c) => {
    await c.say('What you took for a pool of moonlight has gills.');
    if (!(await c.ask('Wade in?'))) return;
    if ((await c.battle('mooneel')) !== 'win') return;
    set(c.st, 'beat_mooneel');
    c.refresh();
    await c.say('It pours itself away between the stones. The board in Halfway will pay for this.');
  },
  penumbra: async (c) => {
    const { st } = c;
    if (has(st, 'pen_done')) return c.say('Forty-one of us, at last count. We\'ve started a choir. You can\'t hear it, but it\'s very moving to look at.', 'Penumbra');
    if (!has(st, 'pen_met')) {
      set(st, 'pen_met');
      await c.say('Don\'t shine that at me, please. Oh. Oh! You\'ve brought one of us.', 'Penumbra');
      await c.say('You\'re like me.', 'Smudge');
      if (has(st, 'beat_longsleep')) await c.say('There are dozens of us, dear. We wash up on the bright beach and crawl in here, where it\'s safe. Only something heavy had come in after us. It lay down on the little ones, and they got so comfortable, and then they weren\'t there.', 'Penumbra');
      else await c.say('There are dozens of us, dear. We wash up on the bright beach and crawl in here, where it\'s safe. Only now it isn\'t. Something heavy has come in after us. It lies down on the little ones, and they get so comfortable, and then they\'re not there.', 'Penumbra');
    }
    if (has(st, 'beat_longsleep')) {
      await c.say('It\'s gone. They\'re sitting up. Look, look at them, they\'ve all got edges again.', 'Penumbra');
      await c.say('Do any of you remember who you belonged to?', 'Smudge');
      await c.say('Some of us. Mine was a baker\'s. Very round. I think of that shape every day.', 'Penumbra');
      await c.say('How did you... stop being attached?', 'Smudge');
      await c.say('It got bright, dear. The same as you. They all come from over there, from the bright country. Every one of us came off on the same day, at the same minute. Noon.', 'Penumbra');
      await c.say('...The same minute.', 'Smudge');
      await c.say('You\'ve kept your edges better than anyone I\'ve seen. Whoever yours is, they\'re still looking down for you. Let me show you what an old shadow knows.', 'Penumbra');
      return penDone(c, 'Penumbra');
    }
    await c.say('It\'s in the big cave to the north-west. The dark is its blanket. It pulls it up over you, and it tucks you in.', 'Penumbra');
  },
  /** the same trouble, told by somebody else once Penumbra has gone ahead */
  eave: async (c) => {
    const { st } = c;
    if (has(st, 'pen_done')) return c.say('They have asked me to sing bass. I said that I only do the outline. They said that would be perfect.', 'Eave');
    if (!has(st, 'eave_met')) {
      set(st, 'eave_met');
      set(st, 'pen_met');
      await c.say('A long thin shadow is standing at the back of the cave, with a stick, as if somebody had asked him to hold the wall up.');
      await c.say('Penumbra\'s gone on ahead, to find the rest of us. I said that I\'d stay with the little ones. I\'m Eave. I belonged to a roof.', 'Eave');
      if (!has(st, 'beat_longsleep')) await c.say('I can\'t get them to come out. Something heavy got in, and lay down on them. They look so comfortable. That\'s what I don\'t like about it.', 'Eave');
    }
    if (has(st, 'beat_longsleep')) {
      await c.say('They\'re up! They\'re all over the ceiling! I\'ve been hung on to by four of them at once!', 'Eave');
      await c.say('That\'s what happens when they like you.', 'Smudge');
      await c.say('Penumbra left these, for whoever did it. And there\'s a thing or two that an old shadow knows, if you\'ll stand against the wall.', 'Eave');
      set(st, 'eave_done');
      return penDone(c, 'Eave');
    }
    await c.say('The big cave, to the north-west. The dark is its blanket. It tucks you in.', 'Eave');
  },
  longsleep: async (c) => {
    await c.say('Something the size of a haystack is breathing, slowly, under a quilt made of dark.');
    if (!(await c.ask('Wake it?'))) return;
    if ((await c.battle('longsleep')) !== 'win') return;
    set(c.st, 'beat_longsleep');
    c.refresh();
    await c.say('The quilt comes apart into dozens of small, surprised shadows, all looking round for something to be behind.');
    await c.say('It\'s all right! You can come out!', 'Smudge');
  },

  // ------------------------------------------------------------------ the Becalmed
  becalmArrive: async (c) => {
    set(c.st, 'saw_becalm');
    await c.say('Ship after ship, tied rail to rail, and not a rope creaking.');
    await c.say('There\'s a gap. I can\'t reach the next one.', 'Maris');
    await c.say('That big sail has a shadow, though. Move the sail, and it\'ll fall somewhere else.', 'Smudge');
  },
  sleeper: (c) => has(c.st, 'beat_doldrum')
    ? c.say('I had the most wonderful... no. It\'s gone. Is there soup?', 'Sailor')
    : c.say('Fast asleep, and smiling. There is dust on the smile.'),
  captain: (c) => has(c.st, 'beat_doldrum')
    ? c.say('All hands! What are we doing? Whatever it was, do it FASTER!', 'Captain')
    : c.say('The captain is asleep at the wheel. The wheel has been asleep longer.'),
  doldrum: async (c) => {
    const again = has(c.st, 'saw_doldrum');
    if (!again) {
      set(c.st, 'saw_doldrum');
      await c.say('It has sat down across the whole deck, gray and soft and enormous, like a Sunday that got lost.');
      await c.say('...Is it asleep?', 'Maris');
      await c.say('No. It\'s what\'s left when nothing is going to happen. I can feel it on you. You\'ve got slower since we came aboard. You\'ve been standing there for ten minutes.', 'Smudge');
      await c.say('I have not.', 'Maris');
      await c.say('Twelve.', 'Smudge');
    }
    if (!(await c.ask(again ? 'The Doldrum hasn\'t moved. Go for it?' : 'Go for it, while you still want to?'))) return;
    if ((await c.battle('doldrum')) !== 'win') return;
    set(c.st, 'beat_doldrum');
    c.flash(0xe0f0ff);
    c.refresh();
    await c.say('It heaves, and sighs, and the sigh doesn\'t stop. It goes on and on, up through the rigging, and every sail on thirty ships fills with it.');
    await c.say('That\'s WIND!', 'Maris');
    await c.say('All round you, people are sitting up and asking who took the soup.');
    await c.say('We should tell the Halfmasters.', 'Smudge');
  },

  // ------------------------------------------------------------------ onward
  ch2End: async (c) => {
    c.music('noonSea');
    await c.say('Three days on. Or one long one: the sun has stopped going round, and stands on top of the mast like a weathercock.');
    await c.say('Pim. What\'s for...', 'Maris');
    await c.say('Lunch. It\'s lunch. It\'s only ever going to be lunch.', 'Pim');
    await c.say('Smudge, where are you?', 'Maris');
    await c.say('Under the bench. There\'s about an inch of me. I\'m folding.', 'Smudge');
    await c.say('Land! White walls, gold roofs, and not a bit of shade on any of it.', 'Bram');
    c.shake();
    await c.say('A cutter comes alongside with its sails all gold. Somebody in a tall helmet leans over the rail with a list.');
    await c.say('You are entering the noon of Her Radiance the Empress Halcyon. Do you have anything to declare? Lamps, clocks, umbrellas?', 'Harbour Guard');
    await c.say('No.', 'Maris');
    await c.say('...What is that under the bench?', 'Harbour Guard');
    await c.say('Nobody says anything. The guard looks at the bench for a long moment, and then, very carefully, writes "nothing" on the list.');
    await c.say('Then I didn\'t see it. Drop anchor here. Don\'t come ashore until somebody comes for you, and if it isn\'t me who comes, don\'t come ashore.', 'Harbour Guard');
    set(c.st, 'ch2_done');
    c.sfx('inn');
    await c.say('End of chapter 2. Bram, at the wheel, will sail back to Halfway or Port Wyn if anything is left undone.');
    c.refresh();
  },
};

async function penDone(c: Ctx, who: string) {
  set(c.st, 'pen_done');
  await teach(c, 'shadewright', who);
  await charm(c, 'stopwatch');
  return got(c, 'seaglass', 2);
}

async function pim(c: Ctx) {
  const { st } = c;
  if (await pimCoffee(c)) return;
  if (has(st, 'stop4')) return c.say('It\'s SUPPER! I can smell it! It\'s supper time on BOTH SIDES!', 'Pim');
  if (has(st, 'ch2_done')) return c.say('I\'ve made lunch every meal since we landed. I\'m starting to get it right.', 'Pim');
  if (has(st, 'landed')) return c.say('A town where it\'s always breakfast on one side! I might open a branch.', 'Pim');
  await c.say(has(st, 'storm') ? 'Not in my GALLEY!' : 'Porridge. I made it at dawn. I made it at the other dawn as well, there were two.', 'Pim');
}

interface Bounty { take: string; beat: string; paid: string; name: string; notice: string; gold: number; glass: number }
/** Notices say what a thing does, never what to do about it. */
export const BOUNTIES: Bounty[] = [
  { take: 'b_bosun', beat: 'beat_bosun', paid: 'paid_bosun', name: 'The Bosun', notice: 'THE BOSUN. An anchor, on the north beach of the Strand, day side. Gives orders. Swords bounce off it. When it swings itself up over your head, it is not showing off.', gold: 250, glass: 2 },
  { take: 'b_eel', beat: 'beat_mooneel', paid: 'paid_eel', name: 'The Moon-Eel', notice: 'THE MOON-EEL. In the first cave of the Cold Side, west. It bites before you have finished deciding, and then it bites again. Do not lend it anything metal.', gold: 280, glass: 2 },
];
