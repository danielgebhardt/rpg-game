/** Chapter 7. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { MAPS7 } from '../data/maps7';
import { ITEMS } from '../data/items';
import { notice } from '../../data/notice';
import { addItem, has, rest, set } from '../rules/state';
import { by, charm, got, teach, pimCoffee } from './ch1';
import type { Ctx, Script } from './ctx';
import { asked } from './invite';

const WALK = ['walk_a', 'walk_b', 'walk_c'];
const walking = (c: Ctx) => 3 - WALK.filter((f) => has(c.st, f)).length;
const walker = (flag: string, line: string, who: string, mumble: string) => async (c: Ctx) => {
  await c.say(line);
  await c.say(mumble, who);
  if (!(await c.ask('Turn them round, very gently, and point them home?'))) return;
  set(c.st, flag);
  c.sfx('chest');
  c.refresh();
  const n = walking(c);
  await c.say(n ? `Off they go, with both arms out. ${n === 1 ? 'One is' : 'Two are'} still walking about.` : 'Off they go, with both arms out. That is all three. The matron will be glad to have her beds full.');
};
const honest = (c: Ctx) => (has(c.st, 'said_yes') ? 'You said that you\'d do it again' : has(c.st, 'said_no') ? 'You said that you weren\'t sure' : 'You asked me what I was frightened of');

/** What Captain Aurel has for them, wherever he is by now: his armor, for news of his shadow; and a word about his glove. */
export async function aurelOwes(c: Ctx): Promise<boolean> {
  const { st } = c;
  if (has(st, 'vote_a') && !has(st, 'aurel_gift')) {
    await c.say('We met your shadow. He put the lamps back on, on a very bad road. He went first.', 'Juno');
    await c.say(has(st, 'ch7_done') ? 'He looks down at the ground, and stands a little differently, as if he were making room for somebody.' : 'He looks down at the ground. The long dark captain on the gravel looks back up at him, and, very slightly, squares its shoulders.');
    await c.say('...Did he? Did HE? Well. Then I suppose that I... Here. I\'ve never worn it. It always felt like somebody else\'s.', 'Captain Aurel');
    await got(c, 'aurelplate');
    set(st, 'aurel_gift');
    return true;
  }
  if (has(st, 'pair_done') && !has(st, 'aurel_glove')) {
    set(st, 'aurel_glove');
    await c.say('Juno holds out a white glove with gold stitching. He takes his left hand out of his pocket, for the first time since you have known him.');
    await c.say('I waved. That was all. She came out on the balcony, and I waved, and it went. I\'ve told everybody that it was a duel.', 'Captain Aurel');
    return true;
  }
  return false;
}
/** Whatever was left behind in the house at night, which nobody can go back to. */
async function dropped(c: Ctx): Promise<boolean> {
  const { st } = c;
  if (has(st, 'dropped')) return false;
  set(st, 'dropped');
  const left = [MAPS7.dream1, MAPS7.dream2, MAPS7.dream3].flatMap((m) => m.chests).filter((x) => !has(st, `chest:${x.id}`));
  if (!left.length) return false;
  await c.say('And before you go running off. I found these on the back stairs, after. You will have dropped them, going up and down in the dark like that. I\'ve had them in my apron.', 'Mrs. Thimble');
  for (const x of left) {
    set(st, `chest:${x.id}`);
    if (x.gold) {
      st.gold += x.gold;
      c.sfx('chest');
      await c.say(`Received ${x.gold} gold.`);
    } else if (x.item) addItem(st, x.item, x.count ?? 1);
  }
  const things = new Map<string, number>();
  for (const x of left) if (x.item) things.set(x.item, (things.get(x.item) ?? 0) + (x.count ?? 1));
  if (things.size) {
    c.sfx('chest');
    await c.say(`Received ${[...things].map(([id, n]) => `${n} x ${ITEMS[id].name}`).join(', ')}.`);
  }
  return true;
}

export const CH7: Record<string, Script> = {
  // ------------------------------------------------------------------ the way there
  hobbGo: async (c) => {
    if (!has(c.st, 'ch7_start')) {
      await c.say('It is a white carriage with gold on it. The driver has fallen asleep holding the reins, and wakes up with a small shout.');
      await c.say('Sorry! Sorry. It\'s the light. It\'s gone all... I\'ve not been able to keep my eyes open since it went pink. I\'m Lubbock. I\'m to fetch you to dinner.', 'Lubbock');
      await c.say('Does she know that we\'ve just untied her last thread?', 'Maris');
      await c.say('She said "They will be hungry, after all those stairs".', 'Lubbock');
      await c.say('She\'s wide awake. She\'s hanging on so hard. I can feel it in my hands.', 'Smudge');
    }
    if (!(await c.ask('To the palace, then?', 'Lubbock'))) return c.say('I\'ll just shut my... I\'ll be here.', 'Lubbock');
    set(c.st, 'ch7_start');
    return c.warp('avenue', 23, 46, 'up');
  },
  hobbBack: async (c) => {
    if (!(await c.ask('Back to the orchard? You can get anywhere from there. Griff\'s cart comes by, as well.', 'Lubbock'))) return;
    return c.warp('orchard', 23, 41, 'up');
  },
  aveArrive: async (c) => {
    set(c.st, 'saw_avenue');
    await c.say('The road goes up a hill as straight as a ruled line, and at the top is the palace, and behind the palace is the sun. It has stopped with its chin on the roof.');
    await c.say('Every hedge in these gardens has been clipped, every hour, for a year. Now each one has a shadow as long as a street.');
    await c.say('This is where I stood. That post, there. I know every pebble. Nobody\'s ON it.', 'Juno');
    await c.say('Where is everybody?', 'Teo');
    await c.say('Listen.', 'Smudge');
    await c.say('It takes a moment. From the west, from somewhere behind the hedges, comes the sound of a great many people snoring.');
  },
  aveSign: (c) => c.say('"NORTH: THE PALACE. WEST: BELOW STAIRS. EAST: THE GREEN MAZE. GUESTS ARE REMINDED THAT IT IS NOON." Somebody has crossed out the last line, and then, politely, themselves.'),
  aurel7: async (c) => {
    const { st } = c;
    if (has(st, 'ch7_done') && await aurelOwes(c)) return;
    if (has(st, 'ch7_done')) return c.say('I was behind the third pillar when it went up. In FRONT of the third pillar. I should like that noted.', 'Captain Aurel');
    if (has(st, 'aurel_gift')) return c.say('He\'s very tall, isn\'t he? At this time of day. I keep looking.', 'Captain Aurel');
    await c.say('Halt. No. Don\'t halt. I\'ve got out of the habit of being sure.', 'Captain Aurel');
    await c.say('You\'re on your own up here.', 'Juno');
    await c.say('They all lay down. My whole guard. One of them said "I\'ll just rest my eyes", and it went along the line like dominoes. I\'d have gone too. But then I thought, somebody ought to stay up with her.', 'Captain Aurel');
    await aurelOwes(c);
  },
  palaceShut: (c) => by(c, 'Captain Aurel', [
    ['met_thimble', 'Not until it\'s laid. Mrs. Thimble would have my buttons. Guests first, and then the seating.'],
  ], 'It isn\'t locked. It\'s only that dinner isn\'t ready. Talk to Mrs. Thimble, Below Stairs. The west path.'),
  mazeShut: (c) => c.say('A gate in a hedge, with a brass plate: "THE GREEN MAZE. BY APPOINTMENT ONLY. PLEASE GIVE YOUR NAME TO THE MAJORDOMO." There is nobody to give it to. Mrs. Thimble, Below Stairs, may know more.'),
  box7: async (c) => {
    const { st } = c;
    if (has(st, 'beat_lion')) return c.say('I went over it with the small shears. It\'s a rabbit now. It seems a lot happier.', 'Box');
    if (has(st, 'b_lion')) return c.say('It\'s down in the south-west corner. It\'s a fussy eater. I tried it with a hosepipe, and that was fine, and then I tried it with the hosepipe again.', 'Box');
    return c.say('I\'m Box. I do the hedges. I\'ve cut that one there nine thousand times. This morning I missed an hour, and it grew a LEAF. I\'ve called it Gerald.', 'Box');
  },

  // ------------------------------------------------------------------ Below Stairs
  downArrive: async (c) => {
    set(c.st, 'saw_down');
    await c.say('Behind the last hedge the gold stops, and there are washing lines, and cabbages, and doors with the paint worn off round the handle.');
    await c.say('There are people asleep on the steps. There is a man asleep standing up, with a tray. Somebody has put a blanket round him, and taken the glasses off the tray, and washed them.');
    await c.say('Ssh! Mind the footman!', 'Mrs. Thimble');
  },
  thimble: async (c) => {
    const { st } = c;
    if (has(st, 'ch7_done') && await dropped(c)) return;
    if (has(st, 'ch7_done')) return c.say('I\'ve got them all up, and I\'ve got them all hats. We\'ve kept a house going through worse. Not MUCH worse. You find her, and you bring her back. She never had her pudding.', 'Mrs. Thimble');
    if (has(st, 'dinner_open')) return c.say('It\'s laid. It\'s hot. She\'s sitting down. If you let it get cold I shall never forgive any of you.', 'Mrs. Thimble');
    if (has(st, 'beat_major')) {
      await c.say('That\'s his list. That\'s the seating. However did you get him to give it up?', 'Mrs. Thimble');
      await c.say('We went after him.', 'Maris');
      await c.say('Let me see. Sixty chairs, and he had put all sixty of them at the far end. So that nobody would sit near her. He thought that he was being kind.', 'Mrs. Thimble');
      await c.say('She takes a pencil from behind one ear. She crosses out fifty-one, and draws eight little circles, and one more, close together, up at the top.');
      await c.say('There. THAT\'S a dinner. Go on up, all of you. I\'ll bring the soup.', 'Mrs. Thimble');
      set(st, 'dinner_open');
      await c.say('And if you are going to sit at my table, you\'d better know how it\'s done. Watch my hands.', 'Mrs. Thimble');
      await teach(c, 'steward', 'Mrs. Thimble');
      // and up they all go
      await c.fadeOut(400);
      c.refresh();
      return c.fadeIn(400);
    }
    if (has(st, 'maze_open')) return c.say('He\'s in the summerhouse, at the back of the maze, with the plan of the table in his waistcoat. He won\'t come out. He says that it isn\'t eight o\'clock.', 'Mrs. Thimble');
    if (has(st, 'met_thimble')) {
      const n = asked(c);
      if (n < 3) return c.say(`${['Three cards still to go', 'One of them said yes! Two to go', 'Two of them! And one to go'][n]}. Oda is out on the Flats, Wenna will be with her patients in Eventide, and the lady from the statue lives in that place under the orchard. Lubbock or Griff will take you.`, 'Mrs. Thimble');
      await c.say('They came. They all came. There\'s one of them sitting on my mangle.', 'Mrs. Thimble');
      await c.say('It\'s very comfortable.', 'Tarry');
      await c.say('So now I\'ve a cook, and I\'ve guests. And I\'ve nowhere to put them. The Majordomo has got the seating.', 'Mrs. Thimble');
      await c.say('Who\'s he?', 'Teo');
      await c.say('He runs the house. He\'s clockwork, dear, he came with the building. Everything in its order, and everyone in their place, and nobody\'s place next to hers. When it started to get late he took the plan of the table and went off into the maze with it. He says that if nobody sits down, then it can\'t be dinner time.', 'Mrs. Thimble');
      await c.say('She unhooks a very small key from a very large ring.');
      set(st, 'maze_open');
      c.refresh();
      return c.say('That\'s for the gate on the east side. It\'s all canals in there. He turns the little bridges round after him.', 'Mrs. Thimble');
    }
    await c.say('You\'ll be the four. You\'re thinner than I\'d been told. I\'m Mrs. Thimble, I keep the house.', 'Mrs. Thimble');
    await c.say('She\'s asked for a dinner. Do you know how long it is since she asked for ANYTHING? She has had toast, standing up, for four hundred and thirty days. With one hand. The other one\'s busy.', 'Mrs. Thimble');
    await c.say('And the very same hour that she asks, it goes pink out there, and every soul in the house looks at it, and yawns, and lies down. I\'ve no cook. I\'ve no footmen. I\'ve a boy with a lamp.', 'Mrs. Thimble');
    await c.say('We know a cook.', 'Maris');
    await c.say('Somewhere behind her, in the kitchen, there is a crash, and a voice says "Who keeps SALT in a DRAWER?"');
    await c.say('He got here before you did. He said that he\'d heard the word "dinner". Well! Then it\'s only the guests. She wrote these out herself.', 'Mrs. Thimble');
    addItem(st, 'invitation', 1);
    c.sfx('chest');
    await c.say('Received three Invitations.');
    await c.say('She said: "Not the court. They only ever agree with me. Ask the ones that I did it TO." One\'s for Oda, on the Glass Flats. One\'s for Wenna, in Eventide. And one\'s for a lady who used to be the shadow of the statue. She said that you would know.', 'Mrs. Thimble');
    set(st, 'met_thimble');
    c.refresh();
  },
  fenn: (c) => by(c, 'Footman', [
    ['ch7_done', 'I was having a dream about soup, and then it was bright again. I\'ve never been so angry in my life.'],
  ], 'Mmf. Soup is served. ...Soup is served. ...Zzz.'),
  laundry: (c) => by(c, 'Laundress', [
    ['ch7_done', 'Bone dry in a minute. I can\'t bear it. I\'d got used to them flapping.'],
  ], 'There\'s a DEW. I put them out and they came in wetter! I stood there and laughed until I had to sit on the basket.'),
  lampboy: (c) => by(c, 'Lamp Boy', [
    ['ch7_done', 'I\'d just lit them. All of them. I\'d JUST lit them.'],
    ['dinner_open', 'I lit the ones in the dining room! Ninety candles! I only set fire to one curtain!'],
  ], 'I\'m the lamp boy. I got the job the day before the noon came. This is my SECOND DAY.'),
  oldmaid: async (c) => {
    if (has(c.st, 'ch7_done')) return c.say('She was a brave little thing. She held up a night all by herself, once, in that nursery, and nobody thought to ask her about it after. I\'ve been sitting here thinking: we should have asked.', 'Old Nurse');
    await c.say('I had the care of her when she was small. Nine, she was, the winter of the Long Night.', 'Old Nurse');
    await c.say('Did it come here too?', 'Maris');
    await c.say('It came everywhere, my love. Eleven days. We\'d no oil by the fourth. Her father went out for some. He said, "I\'ll be back before it\'s light".', 'Old Nurse');
    await c.say('...', 'Smudge');
    await c.say('Well, and so he would have been. It only wasn\'t light. Not for such a time.', 'Old Nurse');
  },
  dnBed: (c) => c.say('Fast asleep, with their boots on. Somebody has written "DO NOT WAKE" on a card, and, underneath it, "EVER".'),
  dnDoorA: (c) => c.say('"NIGHT STAFF." The paint is as good as new.'),
  dnDoorB: (c) => c.say('It is somebody\'s front room. There is a clock on the wall with a sock over it.'),
  downWell: (c) => c.say('You let the bucket down. It is some time before you hear it, and then it is somebody saying "Do you MIND?"'),
  store7: async (c) => {
    if (!has(c.st, 'saw_store7')) {
      set(c.st, 'saw_store7');
      await c.say('It\'s called the still room because of the jam. Not because of... well. It has been a joke for a year. I\'m sick of it.', 'Stillroom Maid');
    }
    await c.shop('pantry');
  },
  dot: (c) => by(c, 'Dot', [
    ['ch7_done', 'He\'s put the pudding in the cold larder and he\'s sitting on the lid. He says it\'s for HER and it\'ll keep.'],
    ['met_thimble', 'He came in through the coal hole! He\'s got the big oven going! He called me "chef"!'],
  ], 'I\'m only the scullery maid. I know how to boil an egg. I know how to boil it for a very long time.'),
  pim7: async (c) => {
    if (await pimCoffee(c)) return;
    if (has(c.st, 'ch7_done')) return c.say('Seven courses, and she fell asleep after the soup. Best review I\'ve ever had.', 'Pim');
    if (has(c.st, 'dinner_open')) return c.say('OUT. Out of my kitchen! Go and SIT! It\'s going UP!', 'Pim');
    await c.say('It\'s an EVENING meal. Do you understand what that means? I haven\'t cooked an evening meal since we left home. There\'s a whole half of the book that I haven\'t been able to use!', 'Pim');
    await c.say('What are you making?', 'Teo');
    await c.say('Things that you have to light a candle for.', 'Pim');
  },
  matron: async (c) => {
    const { st } = c;
    if (has(st, 'walk_done')) return c.say('All in. All breathing. I\'ve counted them, and I\'ve counted them again, just for the pleasure of it.', 'Matron');
    if (has(st, 'walk_quest')) {
      const n = walking(c);
      if (n) return c.say(`${['', 'One', 'Two', 'Three'][n]} still walking. One went down the avenue, and somebody saw a nightcap going into the maze. Don\'t wake them. Just turn them round.`, 'Matron');
      await c.say('Look at them. A whole year behind on it, and all of them trying to catch up at once.', 'Matron');
      await c.say('One of them made this. She has been keeping it lit, under her bed, all through the noon. I asked her what for. She said, "For in case".', 'Matron');
      set(st, 'walk_done');
      await charm(c, 'nightlight');
      return got(c, 'seaglass', 3);
    }
    await c.say('Ssh. First sleep they\'ve had in four hundred days. I daren\'t so much as fold a sheet.', 'Matron');
    await c.say('There are three empty beds.', 'Smudge');
    await c.say('Sleepwalkers. They\'ve been on their feet for so long that the feet don\'t know how to stop. They got up again at about seven and went out of the door, with their eyes shut.', 'Matron');
    if (!(await c.ask('They\'ll come to harm out there. Would you turn them round, if you see them? GENTLY?', 'Matron'))) return;
    set(st, 'walk_quest');
    c.refresh();
  },
  bedWalker: (c) => c.say('Zzz. ...More gravy. ...Zzz.'),
  walkerA: walker('walk_a', 'A man in a nightshirt is walking slowly into a hedge. He backs up, and does it again.', 'Sleepwalker', 'Will there be anything else, madam. Will there be anything else.'),
  walkerB: walker('walk_b', 'She has walked into the very corner of the maze, and is knocking politely on it.', 'Sleepwalker', 'Housekeeping. ...Housekeeping.'),
  walkerC: walker('walk_c', 'He is standing quite still, with one arm out, and a small bird is asleep on it.', 'Sleepwalker', 'Hold the ladder, Fenn. I\'ve nearly got the moon out.'),

  // ------------------------------------------------------------------ the board
  board7: async (c) => {
    const { st } = c;
    for (const b of BOUNTIES) {
      if (!has(st, b.beat) || has(st, b.paid)) continue;
      set(st, b.paid);
      st.gold += b.gold;
      c.sfx('chest');
      await c.say(`${b.name}: done! There is an envelope behind the notice, sealed with jam. Received ${b.gold} gold.`);
      await got(c, 'seaglass', b.glass);
      if (b.charm) await charm(c, b.charm);
    }
    const open = BOUNTIES.filter((b) => !has(st, b.beat));
    if (!open.length) return c.say('The board says: "STAFF OUTING: THE SEASIDE. SEE THE SUN GO DOWN." There are sixty names under it.');
    const r = await c.choose([...open.map((b) => notice(b.name, has(st, b.take) ? 'Taken' : 'New')), 'Leave it'], 'BELOW STAIRS');
    const b = open[r];
    if (!b) return;
    await c.say(b.notice);
    if (has(st, b.take)) return;
    if (!(await c.ask(`${b.gold} gold, sea glass${b.charm ? ' and a charm' : ''}. Take it on?`))) return;
    set(st, b.take);
    c.refresh();
  },
  peacock: async (c) => {
    await c.say('It is standing on the lawn as if the lawn had been put there for it. It turns its head to see who is looking. It seems to like whoever looked last.');
    if (!(await c.ask('Look at it?'))) return;
    if ((await c.battle('peacock')) !== 'win') return;
    set(c.st, 'beat_peacock');
    c.refresh();
    await c.say('It shuts its tail with a snap, and stalks off to find somebody with better taste. The board Below Stairs will pay for this.');
  },
  hedgelion: async (c) => {
    await c.say('It was a very good lion. You can still see where the shears stopped. Since then it has been making its own arrangements.');
    if (!(await c.ask('Go up to it?'))) return;
    if ((await c.battle('hedgelion')) !== 'win') return;
    set(c.st, 'beat_lion');
    c.refresh();
    await c.say('It falls down in a heap of clippings, and out of the heap sticks one small green ear. The board Below Stairs will pay for this.');
  },

  // ------------------------------------------------------------------ the Green Maze
  mazeArrive: async (c) => {
    set(c.st, 'saw_maze');
    await c.say('Tall green walls, and between them black water, as straight as a ruler. There used to be bridges.');
    await c.say('I had to learn this for the entrance examination. Left, left, right, and then you cry for a bit, and then somebody comes to get you.', 'Juno');
    await c.say('The hedges have got shadows now. If something turned them round, they\'d reach right across.', 'Smudge');
  },
  majordomo: async (c) => {
    if (!has(c.st, 'saw_major')) {
      set(c.st, 'saw_major');
      await c.say('A tall brass gentleman stands on the lawn, with a cane, and a list. He looks at the four of you, and then looks for you on the list, for a long time.');
      await c.say('You are not expected.', 'The Majordomo');
      await c.say('We\'ve been invited. She wrote it herself.', 'Maris');
      await c.say('Her Radiance is not at home to the evening. After dinner comes coffee, and after coffee comes good night. I was wound by her father. He told me to see that she was never sent up to bed in the dark again.', 'The Majordomo');
      await c.say('She\'s so TIRED, though.', 'Smudge');
      await c.say('There is an order to things. You will each wait your turn. I shall tell you when it is, and it will always be: after everybody else\'s.', 'The Majordomo');
    }
    if (!(await c.ask('Ask him for the list?'))) return;
    if ((await c.battle('majordomo')) !== 'win') return;
    set(c.st, 'beat_major');
    c.refresh();
    await c.say('He winds down in the middle of a bow. The list slides out of his waistcoat. At the very bottom there is one line in another hand, a child\'s, in pencil: "AND PAPA. NEXT TO ME."');
    await c.say('...', 'Juno');
    await c.say('Teo finds the key, in the middle of the brass back, and gives it three turns. Not enough to make him walk. Enough to let him get up off the grass.');
    await c.say('She may sit where she likes, then. ...I believe that I have been late for some time.', 'The Majordomo');
    await c.say('Mrs. Thimble will want this list.', 'Maris');
  },

  // ------------------------------------------------------------------ dinner
  hallArrive: async (c) => {
    set(c.st, 'saw_hall');
    await c.say('It is a very long room with a very long table, and one end of it is lit. Nine places, close together. The other end goes off into the dusk like a road.');
    await c.say('She is younger than the statue. She has ink on her cuff. She is holding a spoon in one hand, and her other arm is straight up over her head, palm flat, as if she were in school and knew the answer.');
    await c.say('She can\'t put it down. If she puts it down...', 'Smudge');
    await c.say('Do come in. I\'m so sorry about the arm.', 'Halcyon');
  },
  guestOda: (c) => by(c, 'Oda', [
    ['dinner_done', 'I had it all ready. I\'d a whole speech. And she said "I should have come to see your roof". What do you do with that?'],
    ['dinner_open', 'Which one\'s the fish fork? They\'re all forks.'],
  ], 'There\'s carpet on the STAIRS. The back stairs!'),
  guestWenna: (c) => by(c, 'Wenna', [
    ['dinner_done', 'Don\'t anybody wake her. That\'s the only thing I\'ve wanted to prescribe since I walked in.'],
    ['dinner_open', 'Look at the way that she\'s holding her neck. That\'s a year\'s worth of holding.'],
  ], 'I\'ve looked at eleven of them on the steps so far. There\'s nothing wrong with any of them. They\'re just finished.'),
  guestTarry: (c) => by(c, 'Tarry', [
    ['dinner_done', 'We\'ve the same nose. I never knew. They got it a little wrong, on the statue.'],
    ['dinner_open', 'I\'ve got a cushion as WELL.'],
  ], 'It\'s called a mangle. You sit on it, and it goes round.'),
  thimble8: (c) => by(c, 'Mrs. Thimble', [
    ['dinner_done', 'I used to do this. Every night. I\'d put the lamp out in the passage, and leave the door open a hand.'],
  ], 'Soup! Sit! Napkins!'),
  stairShut: (c) => c.say('A staircase, going up into the private rooms. It would be rude to leave the table before anybody has eaten.'),
  halcyon7: async (c) => {
    const { st } = c;
    if (!(await c.ask('Shall we begin? Please do sit. I\'m told that there are seven courses.', 'Halcyon'))) return c.say('No hurry. I\'m not going anywhere.', 'Halcyon');
    await c.say('It is a very good soup. For a little while there is only the sound of spoons.');
    await c.say('You built that thing on my roof.', 'Oda');
    await c.say('Yes. I should have come to see the roof.', 'Halcyon');
    await c.say('...Well. Yes. You should.', 'Oda');
    await c.say('We wrote to you. We said thank you, and we meant it. But it\'s a medicine, a day like that. You\'re not supposed to LIVE on it.', 'Wenna');
    await c.say('I went on reading the first half. I had it framed. I think I knew that there was more on the back.', 'Halcyon');
    await c.say('And you never looked down.', 'Tarry');
    await c.say('No. There was somebody that I ought to have seen there.', 'Halcyon');
    await c.say('She turns her head, then, and looks along the table at Smudge, who has only got soup on one side of the bowl.');
    await c.say('Hello.', 'Smudge');
    await c.say('Hello. You\'ve grown. You\'ve got a whole... you\'ve got FRIENDS. I\'m so glad.', 'Halcyon');
    await c.say('She has to stop for a moment and look at her spoon.');
    await c.say('I promised that I would ask you, and that you\'d tell me honestly. You\'ve seen the towers now. You\'ve seen who lived under them. If you had it to do over: would you still do it?', 'Halcyon');
    const r = await c.choose(['Yes. We would.', 'I don\'t know.', 'What are you so frightened of?'], 'Would you still do it?');
    if (r === 1) {
      set(st, 'said_no');
      await c.say('I don\'t know. I thought I would, by now. There were people who lost something every time. We only ever asked them first.', 'Maris');
      await c.say('That\'s all that there is to it, I think. I never asked. I was too afraid that somebody would say no.', 'Halcyon');
    } else if (r === 2) {
      set(st, 'said_ask');
      await c.say('Everybody puts their spoon down.');
      await c.say('Do you know, in four hundred and thirty days nobody has asked me that. They ask what they can bring me.', 'Halcyon');
    } else {
      set(st, 'said_yes');
      await c.say('Yes. All three. I\'d be sorry, and I\'d do it.', 'Maris');
      await c.say('Good. I hoped that you\'d say so. I didn\'t want it to have been somebody who wasn\'t sure.', 'Halcyon');
    }
    await c.say('I was nine. It was dark for eleven days. We had one candle, in the nursery, and Papa said, "Sit up and keep that lit for me, Hal, so that I can find the house".', 'Halcyon');
    await c.say('And I did. I sat up. I was so good at it. Only it was eleven days, and I was nine, and on the last night I put my head down for a minute.', 'Halcyon');
    await c.say('When I woke up it was morning. It was the first one. Everyone was out in the street, dancing. And the candle was out.', 'Halcyon');
    await c.say('The table is very quiet.');
    await c.say('So I thought, if I ever could... then nobody would have to find their way home in the dark. Not ever. I\'d just sit up. I\'d... I\'d only have to...', 'Halcyon');
    await c.say('Hal. It\'s us. We\'ll sit up. You can put it down for a bit.', 'Smudge');
    await c.say('I mustn\'t. I only have to... just until he\'s... is there any more of the...', 'Halcyon');
    c.music(null);
    await c.fadeOut(900);
    set(st, 'dinner_done');
    c.refresh();
    await c.fadeIn(1200);
    await c.say('She has gone to sleep, with her cheek on the tablecloth, next to the bread. The hand is still in the air. Then that comes down too, a finger at a time.');
    await c.say('Outside the window the sun lets go of the roof.');
    await c.say('It\'s going. Look. It\'s GOING.', 'Teo');
    await c.say('It isn\'t going right. Look at the stairs.', 'Juno');
    await c.say('Down the staircase at the end of the room, a step at a time, comes the dark. It isn\'t a nice dark. It has got things in it.');
    await c.say('That isn\'t the night. I KNOW the night. That\'s only the one she remembers. She\'s dreaming it, and it\'s coming out.', 'Smudge');
    await c.say('If we wake her, she\'ll put her arm up again. And she\'ll never put it down.', 'Maris');
    await c.say('Then we don\'t wake her. We go up there, and we sit with her until it\'s morning. Somebody should have.', 'Smudge');
    c.music('noonDream');
  },
  halcyonAsleep: (c) => c.say('She frowns, and says something into the tablecloth. It sounds like "nearly".'),

  // ------------------------------------------------------------------ the house at night
  dreamArrive: async (c) => {
    set(c.st, 'saw_dream');
    await c.say('It is a big house, seen by somebody small. The door handles are too high. Between one room and the next there isn\'t any floor, because she couldn\'t see it.');
    await c.say('Where the lamp shines, there\'s boards. Where it doesn\'t...', 'Juno');
    await c.say('She only had the one lamp. You\'d have to choose which way to point it.', 'Teo');
    await c.say('Papa? Is that you?', 'A Small Voice');
  },
  dream2Arrive: async (c) => {
    set(c.st, 'saw_dream2');
    await c.say('It\'s the same landing. It\'s longer than it was.', 'Juno');
    await c.say('It gets longer when you\'re listening for somebody. I did that, on the beach.', 'Smudge');
  },
  firstnight: async (c) => {
    if (!has(c.st, 'saw_first')) {
      set(c.st, 'saw_first');
      await c.say('There is a bed, with nobody in it, and a jam jar with a candle in it, and the candle is nearly out. And between that and you, there is the eleventh night.');
      await c.say('It hasn\'t got a shape. It has got all the shapes that a coat on the back of a door can be.');
      await c.say('It was about the size of a cupboard, when we came in. It has got bigger while I was talking.', 'Teo');
      await c.say('It\'s afraid of the candle, though. A little. Look how it bends.', 'Smudge');
    }
    if (!(await c.ask('Go and stand by the candle?'))) return;
    if ((await c.battle('firstnight')) !== 'win') return;
    set(c.st, 'beat_firstnight');
    c.refresh();
    await c.say('It gets smaller, and smaller, until it is only the dark in a nursery at the end of the night: the ordinary kind, with a chair in it.');
    await c.say('There is somebody sitting on the end of the bed.');
  },
  littleHal: async (c) => {
    const { st } = c;
    if (!has(st, 'beat_firstnight')) return;
    await c.say('She is nine, and is holding the jam jar in both hands. She has been crying, a while ago, and has washed her face.');
    await c.say('I shut my eyes. It was only a minute.', 'Hal');
    await c.say('I know.', 'Smudge');
    await c.say('He couldn\'t see the house.', 'Hal');
    await c.say('Smudge gets up on the bed, and sits next to her. On the wall behind them there is only the one shadow.');
    await c.say('It was dark for everybody. It was dark all over the whole world. One candle wouldn\'t have done it, Hal. It wouldn\'t have done it if you\'d stayed awake for a hundred years.', 'Smudge');
    await c.say('...It wasn\'t because of me?', 'Hal');
    await c.say('No. It was just a night. It was a really bad one. And you know what? It ended. You weren\'t even holding it. It got light all by itself, while you were asleep.', 'Smudge');
    await c.say('She thinks about that. It takes a long time, and nobody hurries her.');
    await c.say('Will you stay until I\'m...', 'Hal');
    await c.say('Yes.', 'Smudge');
    await c.say('Juno moves the lamp out into the passage. Maris leaves the door open, about a hand.');
    await c.fadeOut(1400);
    for (const p of st.party) rest(p);
    await c.warp('avenue', 23, 10, 'down', 'ch7End');
  },
  ch7End: async (c) => {
    await c.say('It is cool on the palace steps. She is asleep in there, properly asleep, with her mouth open and somebody\'s coat over her, and out here all of the shadows have run together into one.');
    await c.say('There\'s only the rim of it left. Quarter to eight.', 'Teo');
    await c.say('We did it. We never even had to fight her.', 'Juno');
    await c.say('Goodnight, sun.', 'Smudge');
    c.music(null);
    await c.wait(900);
    await c.say('The rim of the sun stays exactly where it is.');
    await c.say('...Why has it stopped?', 'Maris');
    await c.say('She isn\'t holding it. Nobody\'s holding it. I\'d FEEL it.', 'Smudge');
    c.shake();
    c.flash(0xfff0c0);
    c.music('noonGreat');
    await c.say('It comes back up.');
    await c.say('Not like a morning. It comes up like somebody getting out of a chair. All of the shadows in the garden are snatched in, all at once, as if the ground had flinched.');
    await c.say('Four hundred and thirty days. She was only ever the one who held the string. And in all that time nobody thought to ask what it\'s like to be the kite.', 'Teo');
    await c.say('I HAVE BEEN LOOKED UP AT', 'The Noon');
    await c.say('It isn\'t the bells. It isn\'t in anybody\'s voice. It is just very bright, and it means something.');
    await c.say('EVERY DAY. BY EVERYONE. AND YOU WOULD LIKE ME TO GO AND STAND IN THE DARK', 'The Noon');
    c.shake();
    c.flash(0xffffff);
    // the palace stands behind them until this very moment
    set(c.st, 'ch7_done');
    c.refresh();
    await c.say('Behind you there is a noise like a thousand windows being opened. The roof has come off the palace, quite gently, and then the walls, and then the floor with the table on it. All of it goes up, piece after piece, into the light, like paper over a fire.');
    await c.say('HALCYON!', 'Smudge');
    await c.say(`Smudge... ${honest(c)}. I ought to have asked IT, as well.`, 'Halcyon');
    await c.say('And then there is a hill, with nothing on it, and a small gold palace hanging in the sky, right in the middle of the sun.');
    await c.say('It\'s noon.', 'Maris');
    await c.say('For a while nobody can say anything at all. Then Captain Aurel, of all people, clears his throat.');
    await c.say('It can\'t be noon everywhere. That\'s only geography. If it\'s all on THIS side, then somewhere round the back of the world there\'s a coast that hasn\'t had a morning for four hundred and thirty days.', 'Captain Aurel');
    await c.say('...They\'ll have something to say to it, too.', 'Maris');
    await c.say('End of chapter 7. Bram has a ship, in the Old Harbour, and has never been asked to sail round the back of the world. Griff\'s cart will take you there from the orchard.');
  },
};

interface Bounty { take: string; beat: string; paid: string; name: string; notice: string; gold: number; glass: number; charm?: string }
/** Notices say what a thing does, never what to do about it. */
export const BOUNTIES: Bounty[] = [
  { take: 'b_peacock', beat: 'beat_peacock', paid: 'paid_peacock', name: 'The Imperial Peacock', notice: 'THE IMPERIAL PEACOCK. On the lawn north-east of the avenue. It cannot bear not to be looked at. Whoever did something last, it takes for its audience, and it goes for them. It has had the hat off four gardeners.', gold: 1900, glass: 4 },
  { take: 'b_lion', beat: 'beat_lion', paid: 'paid_lion', name: 'The Hedge Lion', notice: 'THE HEDGE LION. In the south-west garden. It eats anything, once. We have tried it with axes, and it minded. We tried it with axes again, and it didn\'t so much as look round.', gold: 2000, glass: 4, charm: 'placecard' },
];
