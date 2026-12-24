/** Chapter 8. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { aurelOwes } from './ch7';
import { notice } from '../../data/notice';
import { addItem, has, rest, set } from '../rules/state';
import { by, charm, got, teach, pimCoffee } from './ch1';
import { riseUp } from './ch9';
import type { Ctx, Script } from './ctx';

const LAMPS = ['lamp_a', 'lamp_b', 'lamp_c'];
const lamp = (flag: string, where: string) => async (c: Ctx) => {
  if (has(c.st, flag)) return c.say('It burns with a small steady flame, and you can see it from the other two.');
  if (!has(c.st, 'lamp_quest')) return c.say(`${where} The glass is clean. Somebody still polishes it. There just isn't any oil.`);
  if (!(await c.ask('Fill it, and light it?'))) return;
  set(c.st, flag);
  c.sfx('chest');
  c.refresh();
  const n = 3 - LAMPS.filter((f) => has(c.st, f)).length;
  await c.say(n ? `It catches. ${n === 1 ? 'One lamp' : 'Two lamps'} to go.` : 'It catches. That is all three, and now they make a line, and the line says: here is the shore. Sorrel, in Owlight, will want to know.');
};

/** Bram takes the ship round to where the sun never got to. */
export async function sailRound(c: Ctx) {
  const { st } = c;
  if (has(st, 'ch8_start')) {
    if (!(await c.ask('Round the back again?', 'Bram'))) return;
    return c.warp('darkcoast', 21, 38, 'up');
  }
  await c.say('Round the back of the world. Hm. There\'s no chart for that. There\'s only the edge of the chart, and somebody\'s thumbprint.', 'Bram');
  await c.say('How would you steer?', 'Maris');
  await c.say('Put the sun behind you, and keep it there until it\'s gone.', 'Bram');
  if (!(await c.ask('It\'s a long way to go to ask somebody about a morning. Shall we?', 'Bram'))) return;
  set(st, 'ch8_start');
  c.music('noonSea');
  await c.fadeOut(900);
  await c.say('It takes eleven days, or it would, if there were any.');
  await c.say('Pim brings the pudding. He has carried it out of a palace, in a cold box, and he won\'t say who is allowed to eat it. Captain Aurel brings a folding chair, and sits in it, and looks backwards.');
  await c.say('On the sixth day the sun has its feet in the sea. On the eighth it is a red line. On the ninth, Smudge comes up on deck, and stands there for a while, and then stretches out both arms as far as they will go.');
  await c.say('And on the eleventh day there is a long, soft, ridiculous noise, and everybody falls over.');
  return c.warp('darkcoast', 21, 38, 'left');
}

const oskSays = (c: Ctx) => by(c, 'Osk', [
  ['ch8_done', 'High water at ten past four. I wrote it on the wall. I haven\'t written on that wall for a year.'],
  ['beat_lure', 'I put the nets out. I\'ve got a boot. It\'s MY boot. I lost it in the spring before last.'],
], 'I mend nets. There\'s nowhere to put them. They\'re very, very mended.');

export const CH8: Record<string, Script> = {
  coastArrive: async (c) => {
    set(c.st, 'saw_coast');
    c.shake();
    await c.say('We\'ve hit something.', 'Teo');
    await c.say('We\'ve hit nothing. That\'s the trouble. There ought to be four fathoms here.', 'Bram');
    await c.say('It\'s wet sand, as far as the lantern goes. There are weed, and shells, and a very surprised crab. The ship leans over on her side, and sighs.');
    await c.say('The tide\'s out.', 'Maris');
    await c.say('It\'s more than out. It\'s left home.', 'Bram');
    await c.say('Look at all of it. Look at the STARS.', 'Smudge');
    await c.say('What\'s that one?', 'Juno');
    await c.say('It isn\'t a star. It is low down, out on the sands to the north-east, and it is pale, and curved, and about the size of a cathedral.');
    await c.say('...I\'ll put the kettle on. You go and ask somebody.', 'Bram');
  },
  bram8: async (c) => {
    const { st } = c;
    const wet = has(st, 'beat_lure');
    await c.say(has(st, 'ch8_done') ? 'She lifts, and she drops. Lifts, and drops. I\'d forgotten that a deck did that. I could cry.' : wet ? 'She\'s floating! I was making toast and the toast MOVED.' : 'She\'s dry, but she isn\'t stuck. I can kedge her off with a rope and some language, if you need to go back.', 'Bram');
    if (!(await c.ask('Back to the Old Harbour?', 'Bram'))) return;
    return c.warp('oldharbour', 17, 32, 'up');
  },
  coastSignA: (c) => c.say('"OWLIGHT, west. BEACH, east. MORNING, ______." The last part has been rubbed out and written in again a great many times.'),
  coastSignB: (c) => c.say('"NORTH: THE DROWNED STAIR. LOW WATER ONLY." It has been low water for a year.'),
  stairDoor: (c) => c.say('An iron door in the cliff, with a wheel on it, and a small brass plate in the shape of a music stand. It is locked. Somebody in Owlight must have the key.'),

  // ------------------------------------------------------------------ Owlight
  owlArrive: async (c) => {
    set(c.st, 'saw_owl');
    await c.say('Every window has a lamp in it. Every lamp has been turned down as low as it will go.');
    await c.say('On every door there is a hook, and on every hook there is a coat and a hat and a scarf, and under them a folding chair, all ready, as if the whole town might have to leave in one minute.');
    await c.say('Are they running away from something?', 'Juno');
    await c.say('No. That\'s not how you hang up a coat to run away. That\'s how you hang it up on the night before a picnic.', 'Smudge');
  },
  ebba: async (c) => {
    const { st } = c;
    if (has(st, 'ch8_done')) return c.say('I went up a rope ladder in my best shoes, and sang to the Moon, and she joined in. I am seventy-one. I had thought that I was more or less finished with firsts.', 'Ebba');
    if (has(st, 'beat_dark')) {
      await c.say('She wants WHAT?', 'Ebba');
      await c.say('She\'s wound up. She\'s ready. She says that she\'d feel silly.', 'Maris');
      await c.say('She says that nobody\'s ever asked her. They write her poems. But they all sing to HIM.', 'Smudge');
      await c.say('Ebba sits down on the edge of the stage. She takes her glasses off, and cleans them, and puts them on again.');
      await c.say('Four hundred and forty-one mornings. We went down there, and turned our backs on her, and sang at an empty sky. And she was lying there on the sand behind us, listening.', 'Ebba');
      await c.say('Tansy. Ring the bell. Ring it properly. Tell them coats, and chairs. And tell them to bring the good hymn books.', 'Ebba');
      if (!(await c.ask('Go out to the Moon, with the whole choir?'))) return c.say('Well, we shall need a minute to find Osk\'s other boot.', 'Ebba');
      await c.fadeOut(900);
      set(st, 'choir_up');
      return c.warp('moon1', 20, 32, 'right', 'ch8End');
    }
    if (has(st, 'met_moon')) return c.say('An old lady. In a DRESSING gown. ...Is she warm enough?', 'Ebba');
    if (has(st, 'beat_lure')) return c.say('I heard it. I was sitting here, and I heard it, coming in over the sand. I had forgotten that it makes a noise. Go on out to her, before I start.', 'Ebba');
    if (has(st, 'stair_open')) return c.say('The Drowned Stair is north of the beach road, in the cliff. The bells down there tell the water where to go. Or they did.', 'Ebba');
    if (!has(st, 'met_ebba')) {
      set(st, 'met_ebba');
      await c.say('You\'re early. No. You\'re not from here. You\'ve all caught the SUN. Where have you been?', 'Ebba');
      await c.say('Under it.', 'Teo');
      await c.say('Somewhere behind you, somebody drops a teacup.');
      await c.say('Then there is one. It hasn\'t... gone out.', 'Ebba');
      await c.say('It\'s stuck. It\'s stuck right over our heads. It won\'t set.', 'Maris');
      await c.say('Ah. Well. There. You see, all of you? I SAID that he\'d been held up.', 'Ebba');
      await c.say('She says it very firmly, to a hall with nobody else in it. Then she holds on to the lectern for a moment.');
    }
    await c.say('It is a quarter to six. We go down at six. You had better come: it\'s easier to see it than to explain it.', 'Ebba');
    if (!(await c.ask('Go down to the beach with them?'))) return c.say('Six o\'clock. We don\'t start without everybody.', 'Ebba');
    set(st, 'at_song');
    await c.fadeOut(900);
    return c.warp('darkcoast', 39, 29, 'up', 'theSong');
  },
  theSong: async (c) => {
    const { st } = c;
    await c.say('The whole town is here. It isn\'t a large town. They have put their folding chairs in rows, on the sand, facing east, where there is nothing at all.');
    await c.say('Nobody talks. A baby sneezes. Somebody looks at a watch.');
    c.music('noonOwlight');
    await c.say('And then they stand up, and they sing. It is a good loud cheerful tune, a tune for buttering toast to. It goes out over the empty sand in the pitch dark, all four verses.');
    await c.say('When it is finished they stay on their feet, and look at the place where the sea used to meet the sky, for as long as it takes to count to a hundred.');
    await c.say('Then they fold up the chairs.');
    await c.say('Not today, then.', 'Osk');
    await c.say('Maybe tomorrow.', 'Everybody');
    await c.say('You do this every day?', 'Juno');
    await c.say('Every morning. Four hundred and forty-one. We have always sung him up, here. We\'re the first town that he comes to. It\'s only manners.', 'Ebba');
    await c.say('But he doesn\'t come.', 'Teo');
    await c.say('No. But he might, you see. And how would that be, to come all that way, after so long, and find that nobody had got up?', 'Ebba');
    await c.say('Maris opens her mouth, and shuts it again. Smudge has got hold of her sleeve.');
    await c.say('It thinks that we\'d be glad to see the back of it. It said so. "You would like me to go and stand in the dark".', 'Smudge');
    await c.say('It doesn\'t know there\'s anybody IN the dark. Nobody\'s ever told it. It\'s always been here by the time that it looked!', 'Smudge');
    await c.say('Then somebody\'ll have to go up there and tell it. How do you get up to the sun?', 'Maris');
    await c.say('You don\'t, dear. There\'s only one thing that goes up there. And she\'s been lying on her side on our beach since the week that it happened.', 'Ebba');
    await c.say('Everybody looks round, at the great pale curve out on the sands.');
    await c.say('...That\'s the MOON?', 'Juno');
    await c.say('She came in to look for him, I think. Too low. She caught on the bar. And then the tide went out, and of course it\'s she who does the tides.', 'Ebba');
    await c.say('So she can\'t float without the tide, and there\'s no tide unless she floats.', 'Teo');
    await c.say('There used to be a way to call it by hand. The Drowned Stair, in the cliff. My grandmother rang the bells. But something has moved in, down there. Two of our men saw a light at the bottom, and went to see who it was.', 'Ebba');
    set(st, 'stair_open');
    set(st, 'saw_song');
    c.refresh();
    await c.say('This is the key. And here is something to keep your spirits up. Stand straight. Breathe from HERE.', 'Ebba');
    await teach(c, 'chorister', 'Ebba');
  },
  tansy: async (c) => {
    const { st } = c;
    if (has(st, 'ch8_done')) return c.say('I drew the Moon. I drew her with the bucket. I KNOW what she looks like, so nobody can say it\'s wrong.', 'Tansy');
    if (!has(st, 'saw_drawing')) {
      set(st, 'saw_drawing');
      await c.say('I\'m nine. I\'m doing a picture of the sun. Is it right?', 'Tansy');
      await c.say('She has drawn a large orange square, with a hat on.');
      await c.say('...It\'s a bit rounder.', 'Teo');
      await c.say('Everybody says something DIFFERENT. Osk says it\'s like a coin and Mrs. Quill says it\'s like an egg. I was eight. I didn\'t look at it properly. I didn\'t know that it was going to stop!', 'Tansy');
      return c.say('I think that the hat\'s good.', 'Smudge');
    }
    return c.say('I\'ve done another one. I\'ve made it rounder. I\'ve given it arms, so that it can wave.', 'Tansy');
  },
  sorrel: async (c) => {
    const { st } = c;
    if (has(st, 'lamp_done')) return c.say('Three in a row. If he does come up, he\'ll think, now there\'s a town that knows what it\'s doing.', 'Sorrel');
    if (has(st, 'lamp_quest')) {
      const n = LAMPS.filter((f) => !has(st, f)).length;
      if (n) return c.say(`${n === 3 ? 'Three lamps' : n === 2 ? 'Two lamps' : 'One lamp'} to go. South-west in the scrub, north under the cliffs, and one out past the chairs, on the east sand.`, 'Sorrel');
      await c.say('I saw them come on. One, two, three. I was up my ladder, and I had to hold on to it.', 'Sorrel');
      await c.say('It\'s only that I\'m the lamp warden. And I\'ve not been able to go out there. I got as far as the end of the road, and there was a big light walking about, and it wasn\'t one of mine.', 'Sorrel');
      set(st, 'lamp_done');
      await charm(c, 'lifebuoy');
      return got(c, 'seaglass', 3);
    }
    await c.say('We put the clocks by the lamps, here. Up for day. Down for night. Someone has to decide, so I do.', 'Sorrel');
    await c.say('You decide when it\'s day?', 'Teo');
    await c.say('I asked everybody first.', 'Sorrel');
    await c.say('Teo writes that down.');
    if (!(await c.ask('There are three on the shore that I can\'t get out to. They\'re for boats. There aren\'t any boats. But it isn\'t right, a shore with no lamps. Would you take the oil?', 'Sorrel'))) return;
    set(st, 'lamp_quest');
    await c.say('She gives you a can, very carefully, with both hands.');
  },
  lampA: lamp('lamp_a', 'A dead shore lamp, in the thorns.'),
  lampB: lamp('lamp_b', 'A dead shore lamp, at the foot of the cliffs.'),
  lampC: lamp('lamp_c', 'A dead shore lamp, out on the east sand.'),
  osk: async (c) => {
    const { st } = c;
    if (!has(st, 'pair_done') || has(st, 'osk_boot')) return oskSays(c);
    set(st, 'osk_boot');
    await c.say('Juno puts a boot down on the wall in front of him. He looks at it. He takes the other one down from a nail, and stands it next to it.');
    await c.say('That\'s the RIGHT one. That\'s my right one. I\'ve had the left one two weeks, and I thought, well, Osk, that\'s as much luck as you get.', 'Osk');
    await c.say('It had blown away. All the way up.', 'Juno');
    await c.say('He puts them on. He walks to the end of the wall, and back, listening to them.');
  },
  fern: async (c) => {
    if (!has(c.st, 'saw_baby')) {
      set(c.st, 'saw_baby');
      await c.say('Ssh. She\'s only just gone off. She\'s ten months. She has never seen anything further away than a lamp.', 'Fern');
      await c.say('What\'s she called?', 'Juno');
      return c.say('Morning.', 'Fern');
    }
    return c.say(has(c.st, 'ch8_done') ? 'She pointed at it. The Moon. She\'s never pointed at anything. She said "da".' : 'When he does come up I\'ll have to tell her, "It\'s all right, it\'s meant to do that".', 'Fern');
  },
  hale: async (c) => {
    if (has(c.st, 'ch8_done')) return c.say('She is in the way of eleven of my best stars, and I don\'t mind in the least. Don\'t tell anyone that I said so.', 'Professor Hale');
    if (has(c.st, 'saw_moon')) return c.say('You\'ve been ABOARD? What is it made of? No, don\'t tell me. I have a paper coming out.', 'Professor Hale');
    await c.say('Half my life I begged them to put out the lamps for one clear night. And now look! I have seen four hundred and forty-one in a row. I\'ve named everything. I\'ve named the gaps.', 'Professor Hale');
    await c.say('So you don\'t want it to come back?', 'Smudge');
    await c.say('...I go down with my chair, like everybody. A night is only a night if there\'s something on the other side of it. Otherwise it\'s just a very large cupboard.', 'Professor Hale');
  },
  pim8: async (c) => (await pimCoffee(c)) ? undefined : by(c, 'Pim', [
    ['ch8_done', 'I gave her a slice. The MOON. She said that it could do with a bit more salt, and do you know, she was right.'],
    ['saw_song', 'They have breakfast afterwards. In the dark. With the good plates. I\'ve told them that I\'m doing it tomorrow, and I\'m doing eggs, sunny side up.'],
  ], 'It\'s for HER. When she wakes up. She never had her pudding. I\'ll carry it round the world twice if I have to.'),
  aurel8: async (c) => (await aurelOwes(c)) ? undefined : by(c, 'Captain Aurel', [
    ['ch8_done', 'She\'s up there with the thing, and she\'s got one spoon. Halcyon. I\'d like to go with you. If there\'s a place. I can carry a chair.'],
    ['saw_song', 'I stood on that post for a year, so that nobody should ever have to be where these people are. And they brought me a CUSHION.'],
  ], 'It\'s so dark that I can\'t see my own buttons. It\'s extraordinarily restful.'),
  bolster: async (c) => {
    const { st } = c;
    await c.say(has(st, 'ch8_done') ? 'There\'s moonlight on my good quilts. I went round and opened every curtain in the place.' : has(st, 'beat_lure') ? 'We\'ve got our two men back. They have had four baths each, and they\'re up in the end room, telling everybody that it was the warmest morning they ever saw. We let them. They\'ll be all right.' : 'Welcome to the Dark Horse. It was called that before, I may say. I get tired of the joke.', 'Bolster');
    if (!(await c.ask('A bed? It\'s always bedtime here. No charge: nobody\'s ever sure which night it is.', 'Bolster'))) return;
    await c.fadeOut(700);
    for (const p of st.party) rest(p);
    c.sfx('inn');
    c.refresh();
    await c.fadeIn(700);
    await c.say('You sleep like stones at the bottom of a well. HP and MP are full again.');
  },
  owlBed: (c) => c.say('The sheets are turned down. There is a card on the pillow: "YOU WILL BE WOKEN FOR THE MORNING. WHENEVER IT IS."'),
  owlDoor: (c) => c.say('A coat, a hat, a scarf, a chair, and a very small chair.'),
  owlDoorB: (c) => c.say('Nobody\'s in. There is a note on the door: "GONE TO LOOK."'),
  owlWell: (c) => c.say('You look down. There are more stars at the bottom.'),
  store8: async (c) => {
    if (!has(c.st, 'saw_store8')) {
      set(c.st, 'saw_store8');
      await c.say('Oil, wicks, candles, matches, oil. I\'ve got a pair of sunglasses as well, if you want a laugh.', 'Mrs. Quill');
    }
    await c.shop('oilshop');
  },
  choir8: (c) => c.say('Ssh. We\'re finding our note.', 'The Choir'),

  // ------------------------------------------------------------------ the board
  board8: async (c) => {
    const { st } = c;
    for (const b of BOUNTIES) {
      if (!has(st, b.beat) || has(st, b.paid)) continue;
      set(st, b.paid);
      st.gold += b.gold;
      c.sfx('chest');
      await c.say(`${b.name}: done! There is a jar of coins under the board, with a candle on it. Received ${b.gold} gold.`);
      await got(c, 'seaglass', b.glass);
      if (b.charm) await charm(c, b.charm);
    }
    const open = BOUNTIES.filter((b) => !has(st, b.beat) && (!b.after || has(st, b.after)));
    if (!open.length) return c.say(has(st, 'saw_moon') ? 'The board says: "CHOIR PRACTICE: DAY." Somebody has put a tick.' : 'The board says: "CHOIR PRACTICE: DAY." There is nothing else on it, for now.');
    const r = await c.choose([...open.map((b) => notice(b.name, has(st, b.take) ? 'Taken' : 'New')), 'Leave it'], 'OWLIGHT');
    const b = open[r];
    if (!b) return;
    await c.say(b.notice);
    if (has(st, b.take)) return;
    if (!(await c.ask(`${b.gold} gold, sea glass${b.charm ? ' and a charm' : ''}. Take it on?`))) return;
    set(st, b.take);
    c.refresh();
  },
  wrecklight: async (c) => {
    await c.say('It is a lighthouse. It has got up. It stands in the sand on two legs of old ships\' timber, and swings its light round, slowly, over the bones of everything that ever steered by it.');
    if (!(await c.ask('Walk into the light?'))) return;
    if ((await c.battle('wrecklight')) !== 'win') return;
    set(c.st, 'beat_wreck');
    c.refresh();
    await c.say('It sits down, all at once, and is a heap of planks with a lamp on top. Teo leans over and blows it out. The board in Owlight will pay for this.');
  },
  moonhare: async (c) => {
    if (!has(c.st, 'saw_hare')) {
      set(c.st, 'saw_hare');
      await c.say('A white hare, as tall as Juno, is pounding something in a stone bowl. She doesn\'t look up. Under her breath, she is counting.');
      await c.say('One, two, and. One, two, and.', 'The Hare');
    }
    if (!(await c.ask('Interrupt her?'))) return;
    if ((await c.battle('moonhare')) !== 'win') return;
    set(c.st, 'beat_hare');
    c.refresh();
    await c.say('She puts down both of the pestles, and shakes everybody\'s hand, twice, and then goes off across the dust in three long jumps. She seems to have been waiting for somebody to do that. The board in Owlight will pay for this.');
  },

  // ------------------------------------------------------------------ the Drowned Stair
  stairArrive: async (c) => {
    set(c.st, 'saw_stair');
    await c.say('It goes down, and it is dripping. In every room there is a green bronze bell, as tall as a door, and between the rooms the passages are full of black water.');
    await c.say('It hasn\'t all gone, then. Some of it is only hiding.', 'Teo');
    await c.say('Each of the bells sends it somewhere else. You can hear it move.', 'Maris');
    await c.say('There\'s a light down there. A long way down. It\'s a nice one.', 'Juno');
    await c.say('...I don\'t like how nice it is.', 'Smudge');
  },
  lamplure: async (c) => {
    if (!has(c.st, 'saw_lure')) {
      set(c.st, 'saw_lure');
      await c.say('At the bottom of the Stair there is a pool, and over the pool, very small and golden, the sun is coming up.');
      await c.say('It\'s perfect. It\'s got the little clouds.', 'Teo');
      await c.say('It\'s what they\'ve been waiting for. All of them. Somebody would only have to see that once, and they\'d walk straight to it.', 'Juno');
      await c.say('There are two folding chairs at the edge of the water. They have been put out side by side. There is nobody in them.');
      await c.say('It is on a string. Look above it. It\'s hanging from something\'s HEAD.', 'Smudge');
      await c.say('It moves it about. It likes to hang it just where somebody is going to be.', 'Smudge');
    }
    if (!(await c.ask('Go down to the edge?'))) return;
    if ((await c.battle('lamplure')) !== 'win') return;
    set(c.st, 'beat_lure');
    c.refresh();
    await c.say('The little light goes out. In the real dark, afterwards, somebody coughs. And then somebody else.');
    await c.say('...Is it six o\'clock?', 'A Man\'s Voice');
    await c.say('There are two men in oilskins, sitting in the shallows, blinking, and rather chewed. They say that it was the warmest morning they ever saw.');
    await c.say('Maris puts both hands on the last bell, and rings it.');
    c.shake();
    await c.say('It is so low that it isn\'t a sound. It is a feeling in the soles of the feet. And from a very long way off, something feels it, and turns round, and starts to come home.');
    await c.say('Is that the...', 'Teo');
    await c.say('RUN.', 'Maris');
    await c.fadeOut(700);
    return c.warp('darkcoast', 18, 8, 'down', 'tideBack');
  },
  tideBack: async (c) => {
    await c.say('You come out of the cliff at a run, with your boots full. And there it is, all along the beach, white, and black, and white: the sea.');
    await c.say('Down on the shore the ship picks herself up, and shakes. Somebody aboard her is shouting about toast.');
    await c.say('It\'s gone all round the Moon. She\'s moving. She\'s... no. She\'s only rocking. She isn\'t getting up.', 'Juno');
    await c.say('There\'s a bit of dry sand, from the beach to her door. I didn\'t know that she had a door.', 'Smudge');
  },

  // ------------------------------------------------------------------ aboard the Moon
  moonArrive: async (c) => {
    set(c.st, 'saw_moon');
    await c.say('It is bigger on the way in than it was from the beach. There are round white floors, one after another, with nothing at all in between them, and all of the stars underneath.');
    await c.say('There is a smell of cold cream and gunpowder.');
    await c.say('Mind the bucket.', 'A Voice');
  },
  moon: async (c) => {
    const { st } = c;
    if (has(st, 'ch8_done')) return riseUp(c);
    if (has(st, 'beat_dark')) return c.say('I\'m wound. I\'m all wound. It\'s only... I would feel so silly, dear. Just getting up, with nobody asking. You could mention it to the lady with the glasses. If you\'re passing.', 'The Moon');
    if (has(st, 'met_moon')) return c.say('Right at the back, dear, up two floors. The winches turn me. Half of my floors are only there when I\'m full, and the other half when I\'m not.', 'The Moon');
    await c.say('She is an old lady in a quilted dressing gown, with silver hair, down, and she is bailing. She has a bucket. She has obviously had it for some time.');
    await c.say('You\'ll excuse the state of me. I wasn\'t expecting to be landed on. Well! I suppose that I landed on you.', 'The Moon');
    await c.say('You\'re the Moon.', 'Juno');
    await c.say('I do the nights. He does the days. We\'ve had the same arrangement since before there were fish. We never meet: he goes out as I come in. But I hear him, you know, going down the stairs. He whistles.', 'The Moon');
    await c.say('And one evening he didn\'t come home. And I waited, and I thought, well, he\'s been held up. And then I thought that I\'d just lean out, and look. And I leaned out too far.', 'The Moon');
    await c.say('He thinks that nobody misses him.', 'Smudge');
    await c.say('WHAT?', 'The Moon');
    await c.say('He thinks that the minute he goes down, everyone forgets him. We want to go up there and tell him. But we need somebody who knows the way.', 'Maris');
    await c.say('The silly... Four hundred and forty-one mornings I have lain here and listened to those people! He\'s never heard ONE of them. They stop as soon as he\'s up, and have their breakfast!', 'The Moon');
    await c.say('She puts down the bucket.');
    await c.say('I\'ll take you. I\'ll take you right up to his door. Only I\'ve run down, dear. I want winding. The key\'s at the back, on my far side, and I haven\'t been able to get to it.', 'The Moon');
    await c.say('Why not?', 'Teo');
    await c.say('Well... SHE\'S in there.', 'The Moon');
    set(st, 'met_moon');
    c.refresh();
  },
  /** the other side of her, while she is out for the evening */
  moonMinded: async (c) => {
    await c.say('SHE HAS GONE OUT. IN HER GOOD DRESSING GOWN. SHE ASKED ME IF I WOULD MIND THE LIGHT.', 'The Dark of the Moon');
    if (!has(c.st, 'saw_minding')) {
      set(c.st, 'saw_minding');
      await c.say('How is it, at the front?', 'Smudge');
      await c.say('PEOPLE CAN SEE ME. A CHILD WAVED. I DID NOT KNOW WHAT TO DO, SO I DID IT BACK.', 'The Dark of the Moon');
    }
    if (await c.ask('UP TO THE TOP?', 'The Dark of the Moon')) return c.warp('cloudroad', 23, 39, 'up');
  },
  moon2Arrive: async (c) => {
    set(c.st, 'saw_moon2');
    await c.say('It\'s quieter here. There aren\'t any footprints. In the dust there is one thing written, very neatly, with a finger: "HELLO?"');
    await c.say('It\'s old.', 'Juno');
    await c.say('It\'s really old.', 'Smudge');
  },
  darkmoon: async (c) => {
    if (!has(c.st, 'saw_dark')) {
      set(c.st, 'saw_dark');
      await c.say('It is a round room with a great brass key in the wall. In front of the key there is another old lady, in the same dressing gown. Only it is black, and so is she, all the way through, like the gap where somebody has been cut out of a picture.');
      await c.say('NOBODY COMES ROUND HERE.', 'The Dark of the Moon');
      await c.say('She\'s her other side. The one that\'s always turned away.', 'Teo');
      await c.say('THEY WRITE POEMS TO HER. ALL OF THEM TO HER. DO YOU KNOW THAT THERE ISN\'T A SINGLE PICTURE OF ME?', 'The Dark of the Moon');
      await c.say('She\'s turning. All the time. Sometimes I can see all of her, and sometimes there\'s hardly anybody there.', 'Juno');
      await c.say('I know how that is. We won\'t go away. But you have got to let us by.', 'Smudge');
    }
    if (!(await c.ask('Go round to the far side?'))) return;
    if ((await c.battle('darkmoon')) !== 'win') return;
    set(c.st, 'beat_dark');
    c.refresh();
    await c.say('She sits down on the floor, in her black dressing gown, and Smudge sits down across from her.');
    await c.say('Hold still.', 'Smudge');
    await c.say('He has got a bit of chalk out of Teo\'s pocket. It takes him some time, and he gets the nose wrong, and starts again. When it\'s done he turns it round.');
    await c.say('...IS THAT WHAT I LOOK LIKE?', 'The Dark of the Moon');
    await c.say('She looks at the picture for a long while. Then she reaches up behind her, without turning round, and winds the key.');
    await c.fadeOut(900);
    return c.warp('moon1', 21, 32, 'up', 'moonWound');
  },
  moonGear: (c) => c.say(has(c.st, 'beat_dark') ? 'A brass key as long as an oar. It turns by itself now, a tooth at a time. Somebody has pinned a drawing up next to it.' : 'A brass key as long as an oar, in the wall. It has stopped.'),
  moonWound: async (c) => {
    await c.say('All of the floors are humming. It is a little like standing inside a cat.');
    await c.say('Oh, that\'s better. That\'s MUCH better. I can feel my toes. What did you say to her?', 'The Moon');
    await c.say('I just drew her.', 'Smudge');
    await c.say('The Moon looks at him, and doesn\'t say anything, and does up the top button of his coat.');
    await c.say('So now you can get up!', 'Juno');
    await c.say('Yes. Yes, I should think so. Any time. ...The thing is, dear. They always sing to HIM.', 'The Moon');
    await c.say('She has gone, very slightly, pink.');
    await c.say('It would only have to be a verse.', 'The Moon');
    await c.say('Ebba. We need Ebba.', 'Maris');
  },
  ch8End: async (c) => {
    const { st } = c;
    await c.say('It takes them an hour to get the chairs up the ladder. Osk has only got one boot on. Tansy has a new drawing under her arm, and won\'t show it to anybody.');
    await c.say('Good evening.', 'Ebba');
    await c.say('Good evening. I\'m afraid that I haven\'t anything in.', 'The Moon');
    await c.say('Nobody seems to know who ought to start. Then Fern\'s baby, on somebody\'s shoulder, sees the Moon\'s silver hair, and reaches out for it with her whole hand, and laughs.');
    await c.say('Well, then. From the beginning. Four, three, two...', 'Ebba');
    c.music('noonOwlight');
    await c.say('It is the same tune, the one for buttering toast to. They only have to change the one word.');
    await c.say('In the second verse the floor goes. No, it doesn\'t go. It LIFTS. The sand lets go of her with a long wet kiss, and there is a slap of water, and a slap of water, and then no more water at all.');
    c.shake();
    c.flash(0xe8f0ff);
    await c.say('Look DOWN!', 'Tansy');
    set(st, 'ch8_done');
    set(st, 'mn8', false);
    c.refresh();
    await c.say('There is the coast, a line of white, going in and out. There are three small lamps in a row. There is the sea, all of it, with a road of silver laid across it, and one very small ship, and a very small man on it, waving a slice of toast.');
    await c.say('It isn\'t morning. But you can see it from one end to the other.');
    await c.say('I\'ve got a SHADOW.', 'Tansy');
    await c.say('Tansy holds up one foot, and then the other one. Smudge shows her how to do a rabbit.');
    await c.say('It\'s nice, isn\'t it? People think that it\'s his. The light. It is, I only borrow it. But I\'ve always thought that I did something with it.', 'The Moon');
    await c.say('She is looking up. A long way off, over the shoulder of the world, there is a spot too bright to look at. There is a gold speck in the very middle.');
    await c.say('That\'s the palace. She\'s in there. By herself, with that.', 'Juno');
    await c.say('She isn\'t by herself. She\'s with somebody who\'s been left on his own too much. I just don\'t think that either of them has noticed.', 'Smudge');
    await c.say('I\'ll set your choir down, dear, and then I\'ll come about. And when you\'re ready, we will go and knock.', 'The Moon');
    await c.fadeOut(1200);
    addItem(st, 'strongtonic', 3);
    return c.warp('darkcoast', 40, 15, 'down', 'ch8After');
  },
  ch8After: async (c) => {
    await c.say('She has left the rope ladder down. It goes up a good deal further than it used to.');
    await c.say('End of chapter 8. When you are ready for the way up, talk to the Moon. She will wait: she is good at it. The ladder is always here, the board in Owlight may have something on it, and the tide is in.');
  },
};

interface Bounty { take: string; beat: string; paid: string; name: string; notice: string; gold: number; glass: number; charm?: string; after?: string }
/** Notices say what a thing does, never what to do about it. */
export const BOUNTIES: Bounty[] = [
  { take: 'b_wreck', beat: 'beat_wreck', paid: 'paid_wreck', name: 'The Wrecklight', notice: 'THE WRECKLIGHT. On the sands, east of the scrub and south of the road. It used to call ships in on to the rocks. If the light finds it, it wakes right up, and does whatever it was doing twice. In the shade it is as slow as any other building.', gold: 2200, glass: 4 },
  { take: 'b_hare', beat: 'beat_hare', paid: 'paid_hare', name: 'The Hare', notice: 'THE HARE. Aboard the Moon, on the Quiet Side, in the south-east. Professor Hale has watched her for thirty years through a telescope. She counts everybody\'s steps but her own. On three, she jumps.', gold: 2300, glass: 4, charm: 'haresfoot', after: 'saw_moon' },
];
