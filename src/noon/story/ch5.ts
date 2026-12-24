/** Chapter 5. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { notice } from '../../data/notice';
import { lookUp } from './ch10';
import { has, rest, set } from '../rules/state';
import { by, charm, got, teach } from './ch1';
import { invite } from './invite';
import type { Ctx, Script } from './ctx';

const COLORS = ['marigold', 'saffron', 'rosehip'];
const mixed = (c: Ctx) => COLORS.every((i) => (c.st.inv[i] ?? 0) > 0);

/** What the place is, and who the forty-one are: chapter 5 makes no sense without it. */
async function thisIsEventide(c: Ctx) {
  await c.say('You\'re the ones who did the Flats. Everything\'s got a shadow this morning. Mine frightened a patient.', 'Wenna');
  await c.say('We\'ve come to see what\'s under the tower.', 'Maris');
  await c.say('It isn\'t a tower here, it\'s a tree. And I am. We are. Forty-one of us, and every one was sent to Eventide because there was nothing else to be done. That\'s what the place was FOR. You came for your last evening. We did them very nicely.', 'Wenna');
  await c.say('And then there wasn\'t an evening.', 'Smudge');
  await c.say('And then there wasn\'t an evening. The doctors had all said the same thing: "She\'ll see the sun go down." Well, she can\'t, can she? If it doesn\'t. So nobody went.', 'Wenna');
  await c.say('We all wrote to her, you know. To say thank you. She came. She sat on the beds. She knows everybody\'s name.', 'Wenna');
  await c.say('...', 'Maris');
}

export const CH5: Record<string, Script> = {
  // ------------------------------------------------------------------ the Tall Orchard
  orchardArrive: async (c) => {
    set(c.st, 'ch5_start');
    set(c.st, 'saw_orchard');
    await c.say('The grass closes over your heads. It\'s warm, and gold, and it smells of apples. High up, very slowly, one of them turns to look at the sun. It\'s as big as a haystack.');
    await c.say('It never stops growing, see. Never gets told to. I had a pip in my boot last time and I couldn\'t get the boot home.', 'Griff');
    await c.say('It\'s wonderful. Nothing\'s finished, here.', 'Teo');
    await c.say('...No. Nothing is.', 'Smudge');
    await c.say('West for Eventide. Wipe your feet. They\'re not well there, and they\'re very nice about it.', 'Griff');
  },
  orchardSign: (c) => c.say('WEST: EVENTIDE. NORTH: THE GRANDFATHER (A TREE). EAST: BEES. The word BEES has been underlined by several different people.'),
  picker: (c) => by(c, 'Apple Picker', [
    ['ch5_done', 'One came down by itself! Thump! I\'d forgotten they did that. I\'d been up there with a SAW.'],
  ], 'One apple does us all for a fortnight. It took nine men and a rope. It\'s a bit bland, I\'ll be honest.'),

  // ------------------------------------------------------------------ Eventide
  eventideArrive: async (c) => {
    set(c.st, 'saw_eventide');
    await c.say('Beds, out on the grass, under one enormous tree. People are sitting up in them, playing cards, and knitting, and arguing about soup.');
    await c.say('It\'s a hospital.', 'Juno');
    await c.say('It\'s a very cheerful one.', 'Maris');
    await c.say('Listen, though. Nobody\'s said "tomorrow".', 'Teo');
  },
  wenna: async (c) => {
    const { st } = c;
    if (await invite(c, 'wenna')) return;
    if (has(st, 'honey_given')) return c.say(has(st, 'ch5_done') ? 'Thirty-eight of them have gone home. HOME. I\'ve had to strip the beds myself, and I\'ve never been so happy to do laundry.' : 'They\'re up and walking about, and they\'re under my feet, and I could sing. Go on up. I won\'t stop you, now.', 'Wenna');
    if (has(st, 'beat_queen')) {
      // somebody who went to the hive first still hears what this place is
      if (!has(st, 'met_eventide')) {
        await thisIsEventide(c);
        await c.say('I\'d have asked you for a week. There\'s a honey the big bees make, down in the dark of the hive, that\'ll clear the last of the cough. Only I can\'t get... What\'s that all down your front?', 'Wenna');
        set(st, 'met_eventide');
      }
      await c.say('You got it. You\'re covered in it. Hold still, that\'s medicine.', 'Wenna');
      await c.say('She goes from bed to bed with a very small spoon. It takes a long time. Nobody makes a joke until the last one is done.');
      await c.say('It\'s the gray cough. There was never anything the matter with the cure except that it takes a year to work, and they only ever had a night.', 'Wenna');
      await c.say('So it worked. The noon worked.', 'Teo');
      await c.say('It did. I\'ll say so to anyone. She gave me four hundred days that I\'d no right to, and I used every one. And now I\'ve used them. You see?', 'Wenna');
      set(st, 'honey_given');
      c.refresh();
      await got(c, 'seaglass', 2);
      await teach(c, 'beekeeper', 'Wenna');
      await c.say('Wenna. You said they were ALL better.', 'Maris');
      await c.say('I said the cough was. Ilse hasn\'t got a cough, love. Ilse\'s eighty-eight.', 'Wenna');
      return c.say('Go up and do what you came for. I think you\'ll find that she\'s gone ahead of you. She doesn\'t like to be waited for.', 'Wenna');
    }
    if (has(st, 'met_eventide')) return c.say('The hive\'s in the hollow, on the east side. Take the dark honey, from the middle. If it\'s humming, it\'s not honey.', 'Wenna');
    await thisIsEventide(c);
    await c.say('I\'m not asking you to leave it be. I\'m asking for a week. There\'s a honey the big bees make, down in the dark of the hive, that\'ll clear the last of the cough. I can\'t get near it. I\'ve got a bad knee and a sensible nature.', 'Wenna');
    await c.say('We\'ll get it.', 'Juno');
    await c.say('You didn\'t ask what happens if you don\'t.', 'Wenna');
    await c.say('No.', 'Juno');
    set(st, 'met_eventide');
    c.refresh();
  },
  ilse: async (c) => {
    if (has(c.st, 'colors_quest')) return ilsePaint(c);
    await c.say('She is painting the sun. There is a stack of other paintings leaning on her chair. They are all of the sun, and they are all the same.');
    if (has(c.st, 'ch10_done')) await c.say('I\'ve seen one, now. I painted it. And look at it! It\'s all wrong round the edges. I\'d let the good colors dry up, and I had to make do.', 'Ilse');
    else await c.say('Four hundred and eleven. I do one a day. I\'ve become very quick at it. There\'s only so much you can say about noon.', 'Ilse');
    if (has(c.st, 'ch10_done')) await c.say('There\'s one every day, as long as I\'m here to do them. I want it RIGHT. Marigold, and saffron, and rosehips. That\'s how you make an evening.', 'Ilse');
    else if (has(c.st, 'ch7_done')) {
      await c.say('There\'s a different one, at the back.', 'Smudge');
      await c.say('It MOVED. For a week there was a SIDE to things. Then up it went again. I shall be ready for it the next time. I need a color, and I\'ve let them all dry up. Marigold, and saffron, and rosehips. That\'s how you make an evening.', 'Ilse');
    } else {
      await c.say('You\'ve got a different one today.', 'Smudge');
      await c.say('I HAVE. It\'s moved! Look, there\'s a SIDE to things! I need a color that I haven\'t needed for a year, and I\'ve let them all dry up. Marigold, and saffron, and rosehips. That\'s how you make an evening.', 'Ilse');
    }
    if (!(await c.ask('You\'re going about the place, aren\'t you? Would you keep an eye out?', 'Ilse'))) return;
    set(c.st, 'colors_quest');
    await ilsePaint(c);
  },
  rowan: async (c) => {
    const { st } = c;
    if (has(st, 'ch5_done')) return c.say('She sleeps, now. I sit there and I can hear her do it. ...She\'s waiting for the rest of it. She says not to hurry you, and not to let you dawdle.', 'Rowan');
    if (has(st, 'honey_given')) return c.say('She\'s gone up the tree. EIGHTY-EIGHT. She said "Rowan, bring the easel." I\'m only back for the easel.', 'Rowan');
    if (has(st, 'met_eventide')) {
      await c.say('We said goodbye the first night. It was a good one. We\'d both practiced. And then it was still light, so we had some toast.', 'Rowan');
      return c.say('I\'ve said it four hundred times since. It\'s a lovely thing to say once. I don\'t know what I\'d do if you stopped me having to.', 'Rowan');
    }
    await c.say('Don\'t stand in her light. She\'s got enough of it, but she\'s particular.', 'Rowan');
  },
  bedBoy: async (c) => {
    if (await lookUp(c, 'bedboy')) return;
    return by(c, 'Ezra', [
      ['ch5_done', 'I\'m going to be ELEVEN. Teo says it\'s Thursday! I\'ve been ten for AGES.'],
      ['honey_given', 'It tastes like a hot spoon! Look! I can shout! WENNA! I CAN SHOUT!'],
    ], 'I\'m ten. I was going to be eleven the day after. I\'m still going to be eleven the day after.');
  },
  bedMan: (c) => by(c, 'Old Man', [
    ['honey_given', 'I\'ve breathed all the way in! First time since the war! It goes down MILES!'],
  ], 'I owe that woman in the next bed nine thousand gold. We play for matches, but it\'s been a long game.'),
  cook5: (c) => c.say('Apple soup, apple bread, apple stew. It\'s all the same apple. I named it. That was a mistake.', 'Cook'),
  reader: (c) => by(c, 'Visitor', [
    ['ch5_done', 'I got to the last page. I\'d been putting it off. It was GOOD.'],
  ], 'I come and read to them. We\'re on the last chapter. We\'ve been on it since spring. Nobody wants me to turn the page.'),
  nurse: (c) => by(c, 'Nurse', [
    ['honey_given', 'Six empty beds. I made them, and then I just stood there and looked at them.'],
  ], 'It\'s a funny sort of work. I came here to hold hands. I\'ve mostly been doing crosswords.'),
  thankYou: async (c) => {
    await c.say('A letter in a frame. "To Halcyon, Empress. You will have had grander letters. We are forty-one people who did not expect to have breakfast. THANK YOU." It has forty-one signatures. One of them is a paw print.');
    if (!has(c.st, 'ch5_done')) await c.say('...I don\'t know what the right thing is. I always know what the right thing is.', 'Maris');
  },
  paintings: (c) => c.say('Noon. Noon. Noon. Noon with a bird in it. Noon. The bird has been given a name, and a hat.'),
  eveWell: (c) => c.say('Sweet, and cold. A leaf the size of a boat is floating on it, and a frog the size of a dog is sitting on that.'),
  store5: async (c) => {
    if (!has(c.st, 'saw_store5')) {
      set(c.st, 'saw_store5');
      await c.say('Everything in here fell on somebody. You wouldn\'t believe the size of the pears.', 'Shopkeeper');
    }
    await c.shop('eventide');
  },

  // ------------------------------------------------------------------ the board
  board5: async (c) => {
    const { st } = c;
    for (const b of BOUNTIES) {
      if (!has(st, b.beat) || has(st, b.paid)) continue;
      set(st, b.paid);
      st.gold += b.gold;
      c.sfx('chest');
      await c.say(`${b.name}: done! The money has been knitted into a sock. Received ${b.gold} gold.`);
      await got(c, 'seaglass', b.glass);
      if (b.charm) await charm(c, b.charm);
    }
    const open = BOUNTIES.filter((b) => !has(st, b.beat));
    if (!open.length) return c.say('The board says: "CARDS TONIGHT." Someone has crossed out "tonight" and written "after lunch". Someone else has crossed that out and written "TONIGHT".');
    const r = await c.choose([...open.map((b) => notice(b.name, has(st, b.take) ? 'Taken' : 'New')), 'Leave it'], 'EVENTIDE');
    const b = open[r];
    if (!b) return;
    await c.say(b.notice);
    if (has(st, b.take)) return;
    if (!(await c.ask(`${b.gold} gold, sea glass${b.charm ? ' and a charm' : ''}. Take it on?`))) return;
    set(st, b.take);
    c.refresh();
  },
  magpie: async (c) => {
    await c.say('A magpie as tall as a door looks at your buttons, one at a time. It has a great many things in its nest, and all of them used to be somebody\'s.');
    if (!(await c.ask('Ask for them back?'))) return;
    if ((await c.battle('magpie')) !== 'win') return;
    set(c.st, 'beat_magpie');
    c.refresh();
    await c.say('It drops a spoon, for luck, and leaves. The board in Eventide will pay for this.');
  },
  lanternfly: async (c) => {
    await c.say('Something is hanging in the light a long way up, humming. Its shadow goes round and round on the grass, and now and then it comes down to where its shadow is.');
    if (!(await c.ask('Wait for it here?'))) return;
    if ((await c.battle('lanternfly')) !== 'win') return;
    set(c.st, 'beat_fly');
    c.refresh();
    await c.say('It folds up like a kite, and its lamp goes out, and somewhere above you a great many tired birds sit down. The board in Eventide will pay for this.');
  },

  // ------------------------------------------------------------------ the hive
  hiveArrive: async (c) => {
    set(c.st, 'saw_hive');
    await c.say('It\'s dark, and warm, and the whole floor is humming one low note.');
    await c.say('That\'s a B flat. I\'m sorry. It is, though.', 'Teo');
    await c.say('They\'re tired. Bees sleep at night. They\'ve been flying for a year because nobody told them to stop.', 'Smudge');
  },
  queenbee: async (c) => {
    if (!has(c.st, 'saw_queen')) {
      set(c.st, 'saw_queen');
      await c.say('She is as long as a cart. The dark honey is behind her. She looks as if she has not slept for four hundred days, and it is somebody\'s fault, and here is somebody.');
      await c.say('She hums before she does anything. When the hum goes up, everybody in the room gets a move on. I don\'t think we\'re included.', 'Teo');
    }
    if (!(await c.ask('Go up to the queen?'))) return;
    if ((await c.battle('queenbee')) !== 'win') return;
    set(c.st, 'beat_queen');
    c.refresh();
    await c.say('She sits down. Then, one leg at a time, she lies down. Smudge spreads out, as thin and wide as can be, until there isn\'t any light on her at all.');
    await c.say('There. It\'s night. It\'s only a little one, but it\'s yours.', 'Smudge');
    await c.say('All through the hive, the humming stops. You take one jar of the dark honey, on tiptoe.');
  },

  // ------------------------------------------------------------------ the Grandfather
  trunkShut: (c) => by(c, 'Maris', [
    ['met_eventide', 'We said a week. We\'ll get Wenna her honey first.'],
  ], 'Not yet. I want to know who lives here before I go up.'),
  trunkArrive: async (c) => {
    set(c.st, 'saw_trunk');
    await c.say('It\'s hollow, and there are stairs in it. Somebody small has been up them lately, with paint on their shoes.');
    await c.say('She\'s EIGHTY-EIGHT.', 'Juno');
  },
  leavesArrive: async (c) => {
    set(c.st, 'saw_leaves');
    await c.say('The stair stops at a gap. Leaves as long as rowing boats grow out of the walls, and every one of them is leaning toward a window.');
    await c.say('They follow the light. Shut one window and open another, and they\'ll swing across. So each leaf can be in one of two places.', 'Teo');
    await c.say('And never both. I know somebody like that.', 'Smudge');
  },
  everbloom: async (c) => {
    if (!has(c.st, 'saw_ever')) {
      set(c.st, 'saw_ever');
      await c.say('At the top of the tree is one flower. It has been open for a year. It is bigger than a house, and it has grown a great many thorns, and the bright thread comes up through the middle of it.');
      await c.say('It can\'t shut. It wants to so much. It just goes on drinking the light, and getting more.', 'Smudge');
    }
    if (!(await c.ask('Go up to the flower?'))) return;
    if ((await c.battle('everbloom')) !== 'win') return;
    set(c.st, 'beat_ever');
    c.flash(0xffe0a0);
    c.refresh();
    await c.say('The petals come in, one after another, with a sound like a great many letters being folded. Under where it was, there is a chair, and somebody in it.');
  },
  ilseTop: async (c) => {
    if (!has(c.st, 'beat_ever')) return;
    await c.say('There you are. I\'d have helped, but I was mixing.', 'Ilse');
    await c.say('She walked. I carried the easel. She TOLD me to walk faster.', 'Rowan');
    await c.say('You know what this does. If we untie it.', 'Maris');
    await c.say('I should hope so, dear. I\'ve been watching it not happen for a year.', 'Ilse');
    await c.say('We could wait. There\'s another tower. We could do this one last. We could...', 'Maris');
    await c.say('Maris. Sit down here a minute.', 'Ilse');
    await c.say('I\'ve had four hundred and eleven afternoons that I wasn\'t owed. I\'ve had toast. I have said everything to that man that there is to say, and he\'s said it back. I\'m not frightened. I\'m not even sad. I\'m FULL.', 'Ilse');
    await c.say('She was kind to us, your Empress. It was the kindest thing that anybody ever did. But she thinks that the evening\'s the part where you lose everything. It isn\'t. It\'s the part where you get to look at it.', 'Ilse');
    await c.say('Now. I can\'t paint one if I\'ve never seen one from up here. And my hands are no good with knots. So you\'ll have to.', 'Ilse');
    await c.say('Rowan has hold of her other hand. He nods. It takes him a while.');
    await c.fadeOut(1000);
    c.shake();
    await c.say('It comes undone slowly, like something being put down.');
    set(c.st, 'thread_2');
    set(c.st, 'ch5_done');
    for (const p of c.st.party) rest(p);
    await c.warp('trunk3', 14, 7, 'down', 'ch5End');
  },
  ch5End: async (c) => {
    await c.say('The gold gets deeper. It runs down the sides of the trees, and along the grass, and it goes on, and on, until even the shadows are warm.');
    await c.say('Half past five.', 'Teo');
    await c.say('Oh, LOOK at it. Oh, there\'s PINK in it. Nobody told me it\'d be pink.', 'Ilse');
    await c.say('It isn\'t the evening yet. It\'s only nearly.', 'Maris');
    await c.say('Then I\'ll have something to stay up for. Don\'t you hurry. And don\'t you dawdle.', 'Ilse');
    await c.say('Below, somebody has started to laugh, and then a lot of people have. An apple has come down, all by itself.');
    await c.say('Nobody speaks out of the bells, this time. But all the way down the stairs there is a sound in them, very faint, like someone trying to be quiet.');
    await c.say('She knew their names. She\'ll be going through all of them.', 'Juno');
    await c.say('End of chapter 5. Somebody is waiting by the road at the south end of the orchard, where the longest shadow stops. Eventide still has a board, and Ilse may still need her colors.');
  },
};
async function ilsePaint(c: Ctx) {
  const { st } = c;
  if (has(st, 'colors_done')) return c.say('Don\'t look yet. I\'m doing the edges.', 'Ilse');
  if (!mixed(c)) return c.say('Marigold grows wild, west of the road and a good way south. The bees hoard saffron. And there\'s always a rosehip somewhere in the Grandfather. That\'s where I\'d look, if I were seventy.', 'Ilse');
  for (const i of COLORS) delete st.inv[i];
  await c.say('She grinds them up on the back of an old noon. Yellow, and gold, and then, all at once, a color that everybody there had forgotten.');
  await c.say('THERE you are. Where have you been?', 'Ilse');
  await c.say('She paints a very small one, no bigger than a playing card, and blows on it, and gives it to you.');
  await c.say('It isn\'t from life. I did it from memory. You tell me if I got it right.', 'Ilse');
  set(st, 'colors_done');
  await charm(c, 'smallevening');
  return got(c, 'seaglass', 3);
}

interface Bounty { take: string; beat: string; paid: string; name: string; notice: string; gold: number; glass: number; charm?: string }
/** Notices say what a thing does, never what to do about it. */
export const BOUNTIES: Bounty[] = [
  { take: 'b_magpie', beat: 'beat_magpie', paid: 'paid_magpie', name: 'The Magpie', notice: 'THE MAGPIE. South-west corner of the orchard. Takes anything that you aren\'t using. Took my hat, took my chair, and when I stood there wondering what to do next, it took that too.', gold: 1000, glass: 3, charm: 'magpiering' },
  { take: 'b_fly', beat: 'beat_fly', paid: 'paid_fly', name: 'The Lantern Fly', notice: 'THE LANTERN FLY. North-east corner of the orchard. It keeps the birds awake. In the sun it\'s up out of anybody\'s reach. It only ever comes down where it\'s cool.', gold: 1100, glass: 4 },
];
