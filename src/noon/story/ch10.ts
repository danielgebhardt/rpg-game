/** Chapter 10, the last. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { chairThanks, halChair } from './chair';
import { aurelOwes } from './ch7';
import { notice } from '../../data/notice';
import { addItem, has, rest, set } from '../rules/state';
import { by, got } from './ch1';
import type { Ctx, Script } from './ctx';

const NOON = 'The Noon';
const NIGHT = 'The Long Night';
/** Where the walk down stops, in order: each is a place that the party has been to before. */
const STOPS = [
  { flag: 'stop1', map: 'sill', x: 17, y: 12, dir: 'up', then: 'stopSill', name: 'Sill' },
  { flag: 'stop2', map: 'eventide', x: 15, y: 23, dir: 'down', then: 'stopEventide', name: 'Eventide' },
  { flag: 'stop3', map: 'solenne', x: 21, y: 23, dir: 'up', then: 'stopSolenne', name: 'Solenne' },
  { flag: 'stop4', map: 'halfway', x: 16, y: 23, dir: 'up', then: 'stopHalfway', name: 'Halfway' },
] as const;
const CRICKETS = ['crick_a', 'crick_b', 'crick_c'];
type Looker = 'jory' | 'bedboy' | 'oldgent';
const LOOKERS: Looker[] = ['jory', 'bedboy', 'oldgent'];
const looking = (c: Ctx) => LOOKERS.filter((l) => has(c.st, `look_${l}`)).length;

/** A small favor for the first star, asked of people from earlier chapters. Says whether that was what the visit was about. */
export async function lookUp(c: Ctx, who: Looker): Promise<boolean> {
  const { st } = c;
  if (!has(st, 'star_quest') || has(st, `look_${who}`)) return false;
  await c.say('When it gets dark tonight, would you look up? Just at first. There\'s only one of them, to begin with, and she\'s nervous.', 'Smudge');
  if (has(st, 'ch10_done')) return lookLate(c, who);
  if (who === 'jory') await c.say('Is there going to be a STAR? I\'ve never seen a star. Tamsin says they\'re like salt. I\'ll look up NOW. I\'ll look up till my neck goes!', 'Jory');
  if (who === 'bedboy') {
    await c.say('I look up all the time. I\'m in bed. It\'s all ceiling. Can they carry me out?', 'Ezra');
    await c.say('I\'ll carry you out myself.', 'Juno');
  }
  if (who === 'oldgent') {
    await c.say('I gave up on them. Four hundred and forty days I\'ve lain there with a pillow on my face, and I never once thought about the stars. Do you know, I\'d be honored. What\'s her name?', 'Old Man');
    await c.say('Twill.', 'Smudge');
  }
  return looked(c, who);
}
async function looked(c: Ctx, who: Looker): Promise<boolean> {
  const { st } = c;
  set(st, `look_${who}`);
  c.sfx('chest');
  const n = looking(c);
  await c.say(n === LOOKERS.length ? 'That is three people who will be looking up. Twill, in Dimpsey, would like to know that.' : `${n === 1 ? 'One person' : 'Two people'} will be looking up.`);
  return true;
}

/** The same favor, once there are nights again. */
async function lookLate(c: Ctx, who: Looker): Promise<boolean> {
  if (who === 'jory') await c.say('There was one! Before all the others! I thought that I\'d made it up! I\'ll look for her. I\'ll look for her till my neck goes!', 'Jory');
  if (who === 'bedboy') {
    await c.say('They let me stay up for them, now. I always look at the big ones. I never thought about who has to go FIRST.', 'Ezra');
    await c.say('Nobody does. That\'s what the trouble is.', 'Smudge');
  }
  if (who === 'oldgent') {
    await c.say('I sleep like a stone, these nights. But I could sit up until the first one. Do you know, I\'d be honored. What\'s her name?', 'Old Man');
    await c.say('Twill.', 'Smudge');
  }
  return looked(c, who);
}

/** On to wherever he is waiting, or to the next place. */
async function walkTo(c: Ctx, i: number) {
  const s = STOPS[i];
  const first = !has(c.st, s.flag);
  set(c.st, s.flag);
  return c.warp(s.map, s.x, s.y, s.dir, first ? s.then : undefined);
}
const stopNow = (c: Ctx) => STOPS.reduce((n, s, i) => (has(c.st, s.flag) ? i : n), -1);

/** Halcyon, on the palace step, once the party is ready. */
export async function sunDown(c: Ctx) {
  const { st } = c;
  if (has(st, 'ch10_start')) return c.warp('westway', 46, 22, 'left');
  await c.say('He\'s been practicing. He has stopped looking for a bit three times. The last time he got all the way to a count of nine.', 'Halcyon');
  await c.say('How do you feel?', 'Maris');
  await c.say('LARGE', NOON);
  if (!(await c.ask('It is a long walk, and we shan\'t want to stop in the middle. Are you ready to take him down?', 'Halcyon'))) return c.say('No hurry. I shouldn\'t think anyone has ever said that to him before.', 'Halcyon');
  set(st, 'ch10_start');
  c.music(null);
  await c.say('She holds the end of the string in both hands. She has wound it round and round her arm for four hundred and forty-two days, and it has left a mark.');
  await c.say('I kept on pulling it in. That was the whole of my idea. ...Ready? I\'m letting go of the first bit.', 'Halcyon');
  c.sfx('sheen');
  await c.say('Up over the roof of the sky something gives, very slightly, like a door that has been painted shut.');
  c.flash(0xffd890);
  await c.say('And he comes down. He gets smaller the whole way: a mountain, and a hill, and a haystack. What lands on the step in front of you is round, and gold, and about as tall as Juno, and extremely worried.');
  await c.say('IS IT FAR', NOON);
  await c.say('It\'s just the evening. You\'ve done it hundreds of times.', 'Teo');
  await c.say('I HAD NOT THOUGHT ABOUT IT THEN', NOON);
  await c.say('Juno goes and stands on his left. After a moment Maris goes and stands on his right.');
  await c.say('Which way?', 'Juno');
  await c.say('West. It\'s always west.', 'Maris');
  await c.fadeOut(900);
  return c.warp('westway', 46, 22, 'left');
}

export const CH10: Record<string, Script> = {
  // ------------------------------------------------------------------ the Way Down
  wayArrive: async (c) => {
    set(c.st, 'saw_way');
    await c.say('It is a road. It is as wide as a street with the houses taken away, and it goes down over the hills into the west, and it has been worn quite smooth.');
    await c.say('Who made it?', 'Teo');
    await c.say('I DID. I CAME THIS WAY EVERY DAY. THERE IS A BIT WHERE IT DIPS', NOON);
    await c.say('My shadow\'s BEHIND me. It\'s all the way back to that tree!', 'Juno');
    await c.say('It\'s mid-afternoon. It\'s ordinary mid-afternoon. I\'m not going to look at my watch. I\'m not going to look at my watch.', 'Teo');
    await c.say('He looks at his watch.');
    await c.say('They go on ahead: the Noon in the middle, very carefully, as if the road might be hot, and Halcyon a few steps behind, paying out string. And at the far end of the hills he stops.');
    await c.say('WHERE ARE THE COLORS', NOON);
    await c.say('What colors?', 'Maris');
    await c.say('THERE ARE ALWAYS COLORS. FIRST GOLD AND THEN RED AND THEN THE OTHER ONE. THEY PUT THEM OUT FOR ME. I AM NOT GOING DOWN WITH NOTHING ON', NOON);
    await c.say('He\'s stalling.', 'Juno');
    await c.say('He\'s frightened. It\'s the same thing, only slower. There\'s smoke over there, by the north road. And there\'s a village to the south.', 'Smudge');
  },
  noonWay: async (c) => {
    const { st } = c;
    if (!has(st, 'colors_on')) {
      await c.say(has(st, 'beat_five') ? 'I CAN SMELL PAINT' : has(st, 'met_madder') ? 'I CAN WAIT. I AM VERY GOOD AT WAITING. I COULD STAY HERE. WE COULD ALL STAY HERE' : 'IT WOULD NOT BE A PROPER EVENING. PEOPLE WOULD SAY SO', NOON);
      return;
    }
    if (!(await c.ask('THEY PUT THEM OUT. THEY REMEMBERED. ...I SUPPOSE THAT WE HAD BETTER GO, THEN', NOON))) return c.say('GOOD. NO. YES. WHENEVER YOU LIKE', NOON);
    await c.say('What do you want to do on the way?', 'Smudge');
    await c.say('ONLY TO SEE THEM. I HAVE ALWAYS LOOKED AT THE TOPS OF THEIR HATS. IF I GO SLOWLY, AND LOW DOWN, I THINK I MIGHT SEE THEIR FACES', NOON);
    c.music('noonWalk');
    await c.fadeOut(900);
    return walkTo(c, 0);
  },
  halWay: async (c) => by(c, 'Halcyon', [
    ['colors_on', 'I used to have the curtains closed, for this. I said that it was bad for people. Look at it. LOOK at it. I don\'t know how anybody ever forgave me for anything.'],
    ['met_madder', 'I sent somebody here, the first week. To tell them that they could have the time off. I thought that they\'d be pleased.'],
  ], 'I haven\'t been anywhere on my feet for years. I have a blister! It\'s wonderful. I shall have to have it looked at by Wenna.'),
  waySign: (c) => c.say('"DIMPSEY, south. COLOR WORKS, north. LATER, west."'),
  waySignE: (c) => c.say('"UP, east. Mind your eyes." Under it somebody has pinned a card: "BACK SOON." It is very faded.'),
  waySignW: async (c) => {
    const at = stopNow(c);
    if (at < 0 || has(c.st, 'saw_edge')) return c.say('"NOT BEFORE TEA."');
    if (await c.ask('A gold string runs off over the hill, along the ground. It gives a little tug. Follow it?')) return walkTo(c, at);
  },
  worksDoor: (c) => c.say('Big doors, with a hundred years of handprints on them: red, gold and violet. They are locked. Somebody has chalked on them: "ASK MADDER. DIMPSEY."'),

  // ------------------------------------------------------------------ Dimpsey
  dimpseyArrive: async (c) => {
    set(c.st, 'saw_dimpsey');
    await c.say('It is a village in the long grass. All of the lamps are out, and all of the curtains are drawn, and from behind every one of them comes the noise of somebody trying to sleep in the daytime.');
    await c.say('A door opens a crack.');
    await c.say('Is it time?', 'Somebody\'s Voice');
    await c.say('...Nearly.', 'Maris');
    await c.say('All the way up the street, one after another, the curtains twitch.');
  },
  madder: async (c) => {
    const { st } = c;
    if (has(st, 'ch10_done')) return c.say('Different every night. People say how do you think of them? I don\'t. I drop things.', 'Old Madder');
    if (has(st, 'colors_on')) return c.say('That\'s the gold gone over. The red wants an hour. And you save the violet for the very end, for the ones who stayed to look.', 'Old Madder');
    if (has(st, 'met_madder')) return c.say('North road, up the hill. There are three valves to a floor. When a valve is open the dye comes down its channel, and it sets as hard as a street. And some of them empty when you open them. It was my grandfather who did the plumbing.', 'Old Madder');
    await c.say('I\'m Madder.', 'Old Madder');
    await c.say('...Than who?', 'Juno');
    await c.say('Four hundred and forty-two days, and I\'ve still got it.', 'Old Madder');
    await c.say('Her hands are red up to the elbow, and it has not come off. She has a good look at Maris, and then up the hill, to where there is something round and gold standing about in the road.');
    await c.say('That\'s never him. That\'s HIM! He\'s come on his FEET! And there\'s nothing on the line!', 'Old Madder');
    await c.say('You\'re the ones who put out the colors?', 'Teo');
    await c.say('This is Dimpsey. We do evenings. I do the sky, Taper does the lamps, Tibb has the crickets, and the little one does the first star. There\'s a man for the smell of bread, and a woman who calls people in. It doesn\'t just HAPPEN.', 'Old Madder');
    await c.say('We had a letter. "Kindly take some time off." So we did. We went to bed. It was too bright.', 'Old Madder');
    await c.say('He won\'t go down without his colors.', 'Maris');
    await c.say('No more he should. But I can\'t get IN. I went up in the first week, to give the vats a stir, and there\'s something sitting on the big valve, at the top. I asked it when it would be finished. And it said the same thing that it\'s said every day since.', 'Old Madder');
    await c.say('What does it say?', 'Smudge');
    await c.say('She tells you. Teo laughs, and then he sees her face.');
    await c.say('It doesn\'t go to bed, you see. It CAN\'T. It\'s made out of every single time that anybody said it. It\'s been getting bigger for as long as there have been children.', 'Old Madder');
    set(st, 'met_madder');
    c.sfx('chest');
    c.refresh();
    await c.say('She gives you the key. It is violet at one end, and you will be some time getting it off your fingers.');
  },
  taper: async (c) => by(c, 'Taper', [
    ['ch10_done', 'One hundred and six. I went round three times. The third time was only to look at them.'],
    ['colors_on', 'I\'ve got my ladder. I\'ve got my pole. I\'ve trimmed every wick in the place twice. Don\'t anybody talk to me.'],
  ], 'I\'m the lamplighter. I haven\'t lit one for a year. Where would be the point? I dust them. I say, "Soon".'),
  tibb: async (c) => {
    const { st } = c;
    const n = CRICKETS.filter((f) => has(st, f)).length;
    if (has(st, 'crickets_done')) return c.say(has(st, 'ch10_done') ? 'Did you hear the second movement? No, nobody does. They\'re all asleep. THAT is how we know that it went well.' : 'From the top. Quietly! We\'re not trying to be HEARD, we are trying to be MISSED if we stop.', 'Maestro Tibb');
    if (has(st, 'cricket_quest') && n === 3) {
      await c.say('My strings! My STRINGS! Look at the state of you. Have you been eating?', 'Maestro Tibb');
      await c.say('They get into a row. He lifts one finger. And out of nothing at all there is a noise that you had stopped knowing was missing.');
      await c.say('...Oh. That\'s what it was. I kept thinking that something was WRONG with the quiet.', 'Teo');
      set(st, 'crickets_done');
      c.refresh();
      st.gold += 3600;
      await c.say('Received 3600 gold. It is the box office. It is all in very small coins.');
      await got(c, 'deeptonic', 3);
      return got(c, 'seaglass', 5);
    }
    if (has(st, 'cricket_quest')) return c.say(`${n ? `${n === 1 ? 'One' : 'Two'} of them! I'd know that A flat anywhere.` : 'No sign of them?'} There's one by the water in the hills, there was one who wanted to see the Color Works, and there's one who said he'd just gone round the back.`, 'Maestro Tibb');
    await c.say('He is a very small person with very long legs, in a tail coat, and he is conducting an empty hedge.');
    await c.say('We are the crickets. We were forty. I have thirty-seven. ' + (has(st, 'ch10_done') ? 'We have been doing evenings with thirty-seven. It sounds like a GATE. People are being very nice about it.' : 'You can\'t do an evening with thirty-seven, it sounds like a GATE.'), 'Maestro Tibb');
    if (!(await c.ask('Three of my strings wandered off. They said that nobody was listening. If you should come across them, would you tell them that somebody is?', 'Maestro Tibb'))) return;
    set(st, 'cricket_quest');
    c.refresh();
  },
  crickA: (c) => cricket(c, 'crick_a', 'I only came to look at the water. It\'s the wrong color to play to. ...Is he cross?', 'Second Fiddle'),
  crickB: (c) => cricket(c, 'crick_b', 'I came to see how they do the red. Then somebody turned a valve, and I\'ve been on this side ever since. I\'ve been keeping my hand in. Listen. That\'s an A flat.', 'Viola'),
  crickC: (c) => cricket(c, 'crick_c', 'I said that I was going round the back. This is the back. I did SAY.', 'The Bass'),
  twill: async (c) => {
    const { st } = c;
    if (has(st, 'star_done')) return c.say(has(st, 'ch10_done') ? 'They LOOKED! There was one on a tower and one in a bed and one on a balcony, and then there were more. Somebody made a wish. I don\'t do the wishes. I passed it on.' : 'I\'m not nervous. I\'m only shaking because I\'m a star. We twinkle.', 'Twill');
    if (has(st, 'star_quest') && looking(c) === LOOKERS.length) {
      await c.say('Three? THREE people? On purpose?', 'Twill');
      await c.say('One on a tower, one in a bed, and one on a balcony with a pillow.', 'Smudge');
      await c.say('She comes out from behind the water butt. She is about eight, and it is quite hard to look straight at her.');
      await c.say('My mum made me this, for if I got cold. But I don\'t think that I\'m going to be cold. You have it.', 'Twill');
      set(st, 'star_done');
      await got(c, 'firststar');
      return got(c, 'seaglass', 4);
    }
    if (has(st, 'star_quest')) return c.say(`${looking(c) ? `That's ${looking(c) === 1 ? 'one' : 'two'}! ` : ''}Somebody young, and somebody poorly, and somebody who can't sleep. That's who generally looks. There's a boy in Sill, and a ward in Eventide, and there's an old man in the south of Solenne.`, 'Twill');
    await c.say('There is a glow coming from behind the water butt. It goes out when it sees you.');
    await c.say('I\'m not here.', 'Twill');
    await c.say('I do that. It\'s good, isn\'t it?', 'Smudge');
    if (has(st, 'ch10_done')) await c.say('...I\'m the first one. Every night there\'s got to be a first one, and it\'s me. I\'ve done it. I went out there on my OWN, and shut my eyes, and shone. And I don\'t know if there was anybody looking! I didn\'t dare to see!', 'Twill');
    else await c.say('...I\'m the first one. Every night there\'s got to be a first one, and it\'s me. All of the others come out together. I have to go out there on my OWN, and it\'s not even dark yet, and what if nobody\'s looking?', 'Twill');
    if (!(await c.ask('If I just knew that there\'d be somebody. Two. Three would be a lot. Could you ask?', 'Twill'))) return;
    set(st, 'star_quest');
  },
  flitt: async (c) => {
    if (!has(c.st, 'saw_flitt')) {
      set(c.st, 'saw_flitt');
      await c.say('He is hanging upside down from the rail, among the coats, and it takes you a moment to see which one he is.');
      await c.say('Evening wear! For the evening. I have had these pressed and ready for one year, two months and some days. Sir. Madam. Shadow. SOMEBODY must be going OUT.', 'Flitt');
    }
    return c.shop('dimpsey');
  },
  nod: async (c) => {
    const { st } = c;
    await c.say(has(st, 'ch10_done') ? 'Every bed\'s taken, every night, and there\'s not a sound. I walk up and down with a candle and I LISTEN to it.' : 'The Forty Winks. We\'re up to about eleven. It\'s the light. You can have the room with the good curtains.', 'Mrs. Nod');
    if (!(await c.ask('A bed is 40 gold. One for each.', 'Mrs. Nod'))) return;
    if (st.gold < 40) return c.say('Have it on me, then, dears. I\'ll only be lying awake.', 'Mrs. Nod').then(() => sleep10(c));
    st.gold -= 40;
    return sleep10(c);
  },
  wimple: (c) => by(c, 'Wimple', [
    ['ch10_done', 'My mum called me in! I was RIGHT over by the wall. And I said five more minutes, and she said all right. And then I was just tired, so I went.'],
    ['beat_five', 'It said sorry. It came right through the village, saying sorry to people. It\'s only little, when it\'s by itself.'],
  ], 'I\'m allowed to stay up until it gets dark. I\'ve been up since I was SIX. I\'m so tired that I can hear colors.'),
  caller: (c) => by(c, 'Mrs. Hark', [
    ['ch10_done', 'I called, and they came. Every one of them. From over the wall, and out of the trees. You don\'t know what that is, unless you\'ve called and they couldn\'t.'],
    ['colors_on', 'Ahem. Mi, mi, mi. IN YOU COME! ...A bit sharp. IN YOU COME!'],
  ], 'I call people in. "In you come, it\'s getting dark." I can\'t say it if it isn\'t true. I\'ve tried. It just sounds like shouting.'),
  dimWell: (c) => c.say('There is a star in it, at the bottom. It says "Ssh, I\'m hiding", and goes out.'),
  board10: async (c) => {
    const { st } = c;
    for (const b of BOUNTIES) {
      if (!has(st, b.beat) || has(st, b.paid)) continue;
      set(st, b.paid);
      st.gold += b.gold;
      c.sfx('chest');
      await c.say(`${b.name}: done! An envelope is pinned to the board, with your names on it, and a drawing of all four of you. Received ${b.gold} gold.`);
      await got(c, 'seaglass', b.glass);
    }
    const open = BOUNTIES.filter((b) => !has(st, b.beat));
    if (!open.length) return c.say(has(st, 'ch10_done') ? 'The board says: "TONIGHT: EVENING. DOORS OPEN AT SUNSET. NO CHARGE."' : 'The board says: "TONIGHT:", and then there is a space, and in the space somebody has written "please".');
    const b = open[await c.choose([...open.map((b) => notice(b.name, has(st, b.take) ? 'Taken' : 'New')), 'Leave it'], 'DIMPSEY')];
    if (!b) return;
    await c.say(b.notice);
    if (has(st, b.take) || !(await c.ask(`${b.gold} gold and sea glass. Take it on?`))) return;
    set(st, b.take);
    c.refresh();
  },
  nightowl: async (c) => {
    await c.say('It is as big as a barn, and it is asleep on a branch that is not. It was meant to be up at dusk. There is an alarm clock on the grass under it. It has been stopped by something heavy.');
    await c.say('Every time it snores, the trees lean.');
    if (!(await c.ask('Go up to it, on tiptoe?'))) return;
    if ((await c.battle('nightowl')) !== 'win') return;
    set(c.st, 'beat_owl');
    c.refresh();
    await c.say('It opens one eye, and looks at the light, and looks at Teo, who holds up his watch. "Who?" it says, in quite another voice. "You", says Teo. "In about an hour." It nods, and begins to comb its feathers. The board in Dimpsey will pay for this.');
  },
  longdog: async (c) => {
    await c.say('Something black is lying across the whole of the hillside. It has four legs, and each of them is as long as a street. It has seen you. There is a noise like a tree going from side to side in the wind.');
    await c.say('That\'s its TAIL.', 'Smudge');
    if (!(await c.ask('Go nearer?'))) return;
    if ((await c.battle('longdog')) !== 'win') return;
    set(c.st, 'beat_dog');
    c.refresh();
    await c.say('It gets shorter, and shorter, and there at the very end of it, holding up one paw, is a small brown dog. It is delighted. It has never had anybody stay for the whole thing. The board in Dimpsey will pay for this.');
    await c.say('It follows Juno as far as the road. She pretends that she hasn\'t noticed.');
  },

  // ------------------------------------------------------------------ the Color Works
  worksArrive: async (c) => {
    set(c.st, 'saw_works');
    await c.say('It is one enormous room, full of vats, and in the vats there are evenings. There is a gold like the inside of a peach. There is a red that you can feel on your face. There are floors standing in it, on legs, and nothing between them.');
    await c.say('Red valve, gold valve, violet valve.', 'Teo');
    await c.say('He is standing very still, with his hands behind his back, in case he touches something.');
    await c.say('If we open the wrong one, do we get a green sunset?', 'Maris');
    await c.say('Please don\'t.', 'Teo');
    await c.say('From a long way up, somebody stamps on the floor.');
  },
  fiveminutes: async (c) => {
    if (!has(c.st, 'saw_five')) {
      set(c.st, 'saw_five');
      await c.say('It is sitting on the main valve, with its arms folded. It is the size of a house, and it is in its nightshirt, and there are hundreds of it: every face that you look at is a different face, and all of them are trying not to yawn.');
      await c.say('FIVE MORE MINUTES.', 'It');
      await c.say('That\'s what you said yesterday.', 'Maris');
      await c.say('It isn\'t yesterday YET! I\'m not tired. I\'m not! I\'ll be tired LATER!', 'It');
      await c.say('I hit it on the foot just now, a bit, by accident. It didn\'t say "ow". It said, "I\'ll do that afterwards".', 'Smudge');
    }
    if (!(await c.ask('Tell it that it\'s time?'))) return;
    if ((await c.battle('fiveminutes')) !== 'win') return;
    set(c.st, 'beat_five');
    c.refresh();
    await c.say('It has all come at once. It sits down on the floor. It rubs all of its eyes.');
    await c.say('But if I go to sleep, then it\'s OVER.', 'Five More Minutes');
    await c.say('Nobody else seems to know what to say to that. Juno gets down on one knee, in all of her armor, which takes a while.');
    await c.say('I had to stand on a wall for a year, and it was the same day every day. And do you know what I wanted? I wanted it to be over. Not because it was bad. So that there could be another one.', 'Juno');
    await c.say('Is there going to be another one?', 'Five More Minutes');
    await c.say('We\'re just on the way to see to it.', 'Juno');
    await c.say('Promise.', 'Five More Minutes');
    await c.say('I promise. In you get.', 'Juno');
    await c.say('It has gone to sleep before she has finished the sentence. It weighs hardly anything. She puts it down behind the vats, where it\'s warm, and puts her cape over it, and nobody says a word about her face.');
    await c.say('Teo puts both hands on the main valve.');
    await c.say('I\'d like it noted that I have wanted to do this ever since I walked in.', 'Teo');
    set(c.st, 'colors_on');
    c.sfx('door');
    c.shake();
    c.flash(0xffa050);
    await c.say('There is a gurgle, and then a roar. It goes up through the roof like a flock of birds.');
    await c.fadeOut(700);
    return c.warp('westway', 12, 7, 'down', 'colorsOut');
  },
  colorsOut: async (c) => {
    await c.say('It takes a minute to get up there. Then the whole of the west goes gold, from the bottom upward, like a glass being filled.');
    await c.say('All over the hills doors are opening. They have come out in their nightcaps, with their hands over their eyes, and then with their hands down.');
    await c.say('A bit heavy on the peach.', 'Old Madder');
    await c.say('She has sat down on the grass. She is crying so hard that it is running down off her elbows, red.');
    await c.say('OH', NOON);
    await c.say('He\'s ready. Look at him. He\'s STANDING UP STRAIGHT.', 'Smudge');
  },

  // ------------------------------------------------------------------ the walk
  noonWalk: async (c) => {
    const at = stopNow(c);
    const lines = ['THEY SMELL OF SALT. NOBODY TOLD ME THAT', 'SHE PUT ME IN THE CORNER, SO THERE WOULD BE ROOM FOR THE TREES. I LIKE THAT. I HAVE NEVER BEEN IN THE CORNER', 'NO ONE HAS A HAT ON', 'THIS IS WHERE I STOPPED LOOKING, BEFORE. IT GETS DARK JUST THERE'];
    await c.say(lines[at], NOON);
    const r = await c.choose([at === STOPS.length - 1 ? 'To the edge of the sea' : `Walk on to ${STOPS[at + 1].name}`, 'Back to the hills, by the road', 'Not just yet'], NOON);
    if (r === 1) return c.warp('westway', 4, 20, 'right');
    if (r !== 0) return c.say('I WILL BE HERE. I WILL NOT GO ON WITHOUT YOU. I WANTED YOU TO KNOW THAT IT HAS CROSSED MY MIND', NOON);
    await c.fadeOut(900);
    if (at < STOPS.length - 1) return walkTo(c, at + 1);
    c.music('noonMile');
    await c.say('Bram has had the kettle on since Thursday. Nobody asks him how he knew.');
    await c.say('It is the last mile that is sea. The Noon stands in the bows, holding on to the rail with nothing. Behind you the whole of the sky is on fire, very quietly, and in front there is a line, and over the line there is nothing at all.');
    return c.warp('edge', 9, 14, 'left');
  },
  aurel10: async (c) => (await aurelOwes(c)) ? undefined : by(c, 'Captain Aurel', [
    ['ch10_done', 'She says "Good night, Aurel", and I say "Good night, ma\'am", and then I go HOME. I have a chair there, and a lamp, and somebody on the wall to talk to.'],['tarry_home', 'He came back. He looked at the straps, and he said, "Third hole". I have been wearing it on the FOURTH.']], 'Eyes front. ...No. Eyes wherever you like. Look at it.'),
  halHome: async (c) => {
    if (await halChair(c)) return;
    await c.say('I come up at noon, and we have our lunch. Then I go home. I\'ve got a door. I shut it at nine o\'clock, and I leave the curtains open.', 'Halcyon');
    if (await c.ask('There\'s his road, if you\'re going down it. Shall we walk a bit?', 'Halcyon')) return c.warp('westway', 46, 22, 'left');
  },
  halWalk: (c) => c.say(['I built a tower on her roof. She gave me a chair with a cushion on it.', 'Ilse let me hold the brushes. I\'ve ruined a rug. She says it\'s a better rug.', 'I said "good evening" to people. I just went up to them and said it! It was TRUE!', 'It\'s nearly all gone out. The string. There\'s only as much left as would go round my hand.'][stopNow(c)], 'Halcyon'),
  stopSill: async (c) => {
    c.music('noonWalk');
    await c.say('Nobody in Sill says a word. The kilns go on ticking as they cool. The sun is standing by the well.');
    await c.say('Well, don\'t just loom. You\'ll want to sit down. Griff! A chair! The iron one!', 'Oda');
    await c.say('THANK YOU. I DO NOT BEND', NOON);
    await c.say('Oda looks past him, to where somebody in a gold cape is trying to be behind a string.');
    await c.say('You came, then.', 'Oda');
    await c.say('I came to see where it was going to go. I ought to have done that first. When does the water come?', 'Halcyon');
    await c.say('Two hours after he\'s gone. The young man worked it out. He\'s put a bell up, on your tower. When it rings we all go up and sit on the steps, with something hot.', 'Oda');
    await c.say('On my tower.', 'Halcyon');
    await c.say('It\'s the only high ground for nine miles. I still haven\'t made up my mind if I\'m cross about it. ...There\'s room on the steps, if you\'re ever passing.', 'Oda');
    await c.say('Teo climbs up to look at the bell, and looks at his watch, and winds it on by one minute, and climbs down. His ears have gone pink. The whole of Sill is clapping.');
    await c.say('A very small girl has gone right up to the Noon, and is looking into him with one eye shut.');
    await c.say('You\'ve got a FACE.', 'Bee');
    await c.say('SO HAVE YOU', NOON);
    await c.say('They look at each other for some time, both extremely pleased.');
  },
  stopEventide: async (c) => {
    c.music('noonWalk');
    await c.say('They have carried the beds out onto the grass. All of them. Wenna is going up and down between them, with her sleeves rolled up, telling people that they are not to get excited.');
    await c.say('The shadows of the apple trees go right across the village, and up the walls, and in at the windows.');
    await c.say('You took your time.', 'Ilse');
    await c.say('She is in her chair, by her easel, with a rug over her knees. She has got every color that she owns out on the grass.');
    await c.say('You said "don\'t you hurry".', 'Maris');
    await c.say('I said "don\'t you dawdle", as well. Sit down, the lot of you. You, big fellow, stand over there. Left a bit. You\'re to go behind the tree. No! SLOWLY!', 'Ilse');
    await c.say('She paints. Nobody has ever seen anyone paint as fast as that. The gold goes to red, and she has got it. The red goes to something that there isn\'t a word for, and she says it, under her breath, and she has got it.');
    await c.say('Rowan has been holding the water jar the whole time, with both hands. He hasn\'t looked at the sky once. He has been looking at her.');
    await c.say('And then she puts down the brush.');
    await c.say('There. That\'s the one. I\'ve been trying to get that since I was nineteen.', 'Ilse');
    await c.say('It is very quiet. Maris has got hold of Teo\'s sleeve.');
    await c.say('Ilse?', 'Rowan');
    await c.say('What? Don\'t look at me like that, you old goat. I said that I\'d stay up for it, and I\'ve stayed up for it.', 'Ilse');
    await c.say('She pulls the rug up to her chin. She has got red on her nose.');
    await c.say('...I rather think I\'d like to see what comes after.', 'Ilse');
  },
  stopSolenne: async (c) => {
    c.music('noonWalk');
    await c.say('You can hear them before you get there. It is the whole city, and it is trying to be quiet. They are on the roofs, and up the lamp posts. They have all taken off their hats.');
    await c.say('The light comes in along the streets, flat, and as red as jam. And at the feet of the first person in the first row something moves on the stones.');
    await c.say('It has come a long way. It is out of breath. It looks up at him, and he looks down at it, and he moves his feet apart a little, to make room.');
    c.sfx('chest');
    await c.say('And then they are coming from everywhere. Out of the drains, and up the cistern steps, and in at the gate, holding hands. There is a noise all over the square like hundreds of people finding the other glove.');
    await c.say('He is a head taller than I am. He\'s been STRETCHING.', 'Captain Aurel');
    await c.say('You slouch. I have had a year of standing up straight, and I\'m not going back to it.', 'Second');
    await c.say('Halcyon has come to the middle of the square, and stopped. There is somebody behind the statue, ' + (has(c.st, 'chair_done') ? 'sitting in a bronze chair.' : 'trying to look like a part of it.'));
    await c.say('...That\'s my face.', 'Halcyon');
    await c.say('It\'s a bit big for me. I\'m only what the statue threw. Fifteen years I\'ve lain about under your window, dear, wondering what you sounded like.', 'Tarry');
    await c.say('And?', 'Halcyon');
    await c.say('Tired.', 'Tarry');
    await c.say('Halcyon laughs. Then she turns round. Smudge has been standing behind Juno for the last five minutes. He comes out now, one foot at a time.');
    await c.say('It\'s evening. They\'re all going home. I thought... I\'m yours. I\'ve got your hands. You haven\'t got anybody, and it isn\'t right, people keep looking at the ground next to you.', 'Smudge');
    await c.say('She gets down so that she is the same height as he is. There is nothing on the stones behind her at all.');
    await c.say('I had you cut off with a pair of scissors. And you went into the sea, and you came out of it, and you got yourself a name. You walked the whole way round the world. I never did any of that. I was sitting down.', 'Halcyon');
    await c.say('You aren\'t my shadow, Smudge. I should think that I\'m a sort of... place that you\'re from.', 'Halcyon');
    await c.say('...I\'m allowed?', 'Smudge');
    await c.say('You always were. I ought to have said so. It\'s only that I missed you so much.', 'Halcyon');
    await c.say('It is a small hug. From some way off you would have said that there was one person there, kneeling, with a very odd shadow.');
    await c.say('I don\'t want to be a nuisance.', 'Tarry');
    await c.say('It\'s only that I\'ve the face for it already. And I\'d have somebody to sit down WITH. I shouldn\'t want to be in the way.', 'Tarry');
    await c.say('Halcyon puts out her hand. She can\'t say anything. She moves her feet apart, a little, to make room.');
    set(c.st, 'tarry_home');
    c.refresh();
    await c.say('Then she takes a step, to see. And the shadow takes it too, just exactly behind, and puts up one hand, and pats its hair.');
    await c.say('Maris?', 'Smudge');
    await c.say('Yes.', 'Maris');
    await c.say('I\'m not ANYBODY\'S.', 'Smudge');
    await c.say('I know. How is it?', 'Maris');
    await c.say('He thinks about it. He holds up his own two hands against the sky, and looks at them.');
    await c.say('Big.', 'Smudge');
    // she won't be at home to say it
    if (has(c.st, 'chair_done') && !has(c.st, 'chair_thanks')) return chairThanks(c);
  },
  stopHalfway: async (c) => {
    c.music('noonWalk');
    await c.say('The line goes down the middle of the street, where it has always gone. On one side it is as red as a stove. On the other they have the lamps lit. The whole of the town is standing along it, on both sides, with their toes just not touching.');
    await c.say('It has been decided. By a vote. That we will keep hold of each other\'s hands.', 'Odalys');
    await c.say('In case it moves.', 'Benna');
    await c.say('Is it going to hurt?', 'Ines');
    await c.say('She has got hold of Rafe\'s sleeve, over the line. He is awake. Pim has been pouring coffee into him since Thursday, and he is looking at her as if she were the thing that is about to come up.');
    await c.say('The Noon comes down the street. He is very low now, and very big again, and so red that you can look straight at him. He stops with his nose against the dark.');
    await c.say('EXCUSE ME', NOON);
    await c.say('And the line moves.');
    c.shake();
    await c.say('It goes over their feet, and up the front of the Day Store, without a sound. On the day side a hundred people breathe in. On the night side somebody\'s window has turned pink, and somebody who has not had a shadow for a year says, "Oh, there you ARE."');
    await c.say('I\'ll be up before you, tomorrow.', 'Ines');
    await c.say('I\'ll be up when you are. That\'s... I think that\'s how it goes. Isn\'t it?', 'Rafe');
    await c.say('Teo is writing it all down. The page has got wet. He goes on writing.');
  },

  // ------------------------------------------------------------------ the edge
  edgeArrive: async (c) => {
    set(c.st, 'saw_edge');
    c.music('noonEdge');
    await c.say('There is a jetty. There is a beach. And at the end of the jetty, with the whole sea on either side of it, there is a front door.');
    await c.say('It has a knocker, and a letter box, and a mat. There are four hundred and forty-two bottles of milk on the step.');
    await c.say('THAT IS MY HOUSE. I HAD FORGOTTEN THAT I HAVE A HOUSE', NOON);
    await c.say('Where did you think that you went, at night?', 'Maris');
    await c.say('DOWN', NOON);
    await c.say('There are notes pushed under the knocker, one on top of another. The one on the top has gone yellow. "Dear Sir, I have left you some soup. Yours, M."');
    await c.say('He reads it. He reads the next one. Then somebody coughs, behind you, out on the water.');
    await c.say('It is only that you never came to the door.', 'The Moon');
    await c.say('She has come up out of the sea in her good dressing gown. She has done something with her hair. For the first time since there were fish, they are both in the same sky on purpose.');
    await c.say('GOOD EVENING', NOON);
    await c.say('Good evening.', 'The Moon');
    await c.say('I HEAR YOU ON THE STAIRS. WHEN I AM GOING OUT', NOON);
    await c.say('You whistle.', 'The Moon');
    await c.say('Nobody quite knows where to look. Smudge is so happy that he has gone up on tiptoe.');
    await c.say('...I CANNOT GO IN. IT IS IN THERE. IT WAS IN THERE LAST TIME. I CAME HOME AND THERE WAS SOMETHING IN MY BED, AND IT GOT UP, AND IT CAME TOWARD ME ALL THE WAY DOWN THE HALL', NOON);
    await c.say('Is that the last night that you went down? The night before...', 'Halcyon');
    await c.say('AND THEN SOMEBODY HAD HOLD OF ME, AND PULLED. AND I WAS SO GLAD', NOON);
    await c.say('Halcyon has put her hand over her mouth.');
    await c.say('All right. You stay here with her, and have your soup. We\'ll go in first. We\'ll look under everything.', 'Maris');
    await c.say('That\'s what you do. You don\'t say "there\'s nothing there". You go and LOOK.', 'Juno');
    set(c.st, 'house_open');
    c.refresh();
  },
  noonEdge: (c) => by(c, NOON, [
    ['beat_tidy', 'WAS IT THE THING WITH THE DRAWERS. NO. THAT IS ONLY THE HOUSEKEEPER. SHE WAS THERE WHEN I MOVED IN'],
  ], 'IF IT COMES OUT, I SHALL BE BEHIND THE LADY'),
  moonEdge: (c) => by(c, 'The Moon', [
    ['beat_tidy', 'Go on, dears. I\'ve got him telling me about clouds. He\'s got a very good eye for a cloud.'],
  ], 'He\'s smaller than I thought. And so WARM. Don\'t you tell him that I said that.'),
  halEdge: (c) => c.say('I\'ll come when you call me. I would come now. My knees won\'t. It smells just the way it did, that night. Of dark, and candle.', 'Halcyon'),
  bramEdge: async (c) => {
    await c.say('I\'ve dropped the hook. I\'m not going any further. I\'ve a rule about sailing off the edge of things.', 'Bram');
    if (!(await c.ask('Back to the Old Harbour for a bit?', 'Bram'))) return;
    return c.warp('oldharbour', 17, 32, 'up');
  },
  edgeSign: (c) => c.say('"PRIVATE. Hawkers, circulars and dawns to the back door."'),

  // ------------------------------------------------------------------ the Sun's own house
  houseArrive: async (c) => {
    set(c.st, 'saw_house');
    await c.say('It is only a hall. There is a row of pegs, and a very large pair of slippers. Everything has a sheet over it, and it is perfectly dark.');
    await c.say('He\'s got a doorbell. He\'s got WALLPAPER. It\'s got little suns on.', 'Juno');
    await c.say('There\'s a lamp in every other room. I shouldn\'t think he ever had to light one. He\'d just have come in.', 'Teo');
    await c.say('We had better not go through a door unless we can see what is on the other side.', 'Maris');
    await c.say('You know what\'s funny? A lamp makes a room not dark. But it makes the place behind the cupboard REALLY dark. I should know.', 'Smudge');
    await c.say('Upstairs, right over your heads, a floorboard creaks. And then it waits to see if anybody noticed.');
  },
  tidying: async (c) => {
    if (!has(c.st, 'saw_tidy')) {
      set(c.st, 'saw_tidy');
      await c.say('It is a chest of drawers. It is also a wardrobe, and a linen press, and at least two sideboards. It has an apron on. It is folding up a chair.');
      await c.say('THERE IS A PLACE FOR EVERYTHING. WIPE YOUR FEET.', 'The Tidying');
      await c.say('We only want to go up to the bedroom.', 'Maris');
      await c.say('THE BEDROOM IS NOT TIDY. SOMEBODY IS IN IT. WHAT IS THAT IN YOUR HAND? YOU HAVE JUST USED THAT. PUT IT AWAY.', 'The Tidying');
      await c.say('She folded my scarf. I was WEARING it.', 'Maris');
    }
    if (!(await c.ask('Try to get by it, to the stairs?'))) return;
    if ((await c.battle('tidying')) !== 'win') return;
    set(c.st, 'beat_tidy');
    c.refresh();
    await c.say('All of the drawers come open together. There are four hundred and forty-two pairs of pajamas in there, ironed.');
    await c.say('I LAID THEM OUT EVERY NIGHT. NOBODY CAME. SO I PUT THEM AWAY.', 'The Tidying');
    await c.say('He\'s outside. He\'s on the step. He\'s having his soup.', 'Smudge');
    await c.say('IN HIS OUTDOOR THINGS?', 'The Tidying');
    await c.say('She has gone, down the hall, very fast, on all sixteen feet, with a pair over one arm. She didn\'t even stop to shut the drawers.');
  },
  longnight: async (c) => {
    if (!has(c.st, 'saw_night')) {
      set(c.st, 'saw_night');
      c.music(null);
      await c.say('There is a bed as big as a boat. There is somebody in it, right down under the covers. You can only see that they have a great many stars.');
      await c.say('is it morning', NIGHT);
      await c.say('It is a very small voice. It seems to come from everywhere.');
      await c.say('...No. Not yet.', 'Maris');
      await c.say('oh', NIGHT);
      await c.say('How long have you been here?', 'Teo');
      await c.say('since the other one. there was a night, and it went on, and then it stopped, and everybody had a morning. i was the night. nobody came and told me it was over. so i am still it', NIGHT);
      await c.say('Twenty years. It\'s the Long Night. It\'s what\'s LEFT of it. My gran used to go quiet if you even said it.', 'Juno');
      await c.say('i came here because this is where the morning lives. i thought that he would let me have one. but when he came in i got up to ask him, and he screamed', NIGHT);
      await c.say('Nobody laughs. Something gets up, out of the bed. It gets up, and up, and the ceiling isn\'t there any more, or the walls. You can\'t see your own hands. Wherever you are standing in the dark, it is standing there as well, and it doesn\'t seem to know that you are.');
      await c.say('i am not doing it on purpose. i do not know how to be smaller. please will somebody make it stop', NIGHT);
      await c.say('It can\'t see us, when we\'re in it. We\'re only more of the same. It only sees what\'s in the light.', 'Smudge');
      await c.say('Then we won\'t get it over with by being clever. We\'ll have to just stay up with it.', 'Maris');
    }
    if (!(await c.ask('Go to it, and stay until the morning?'))) return;
    if ((await c.battle('longnight', { music: 'noonLast' })) !== 'win') return;
    set(c.st, 'beat_night');
    c.refresh();
    return ending(c);
  },
  theNight,
  firstMorning,
  homeAgain,
};

/** At a campfire, once the days go round again. */
export async function waitHere(c: Ctx) {
  const r = await c.choose(['Morning', 'Noon', 'Evening', 'Night', 'Leave it as it is'], 'Wait for...');
  if (r < 0 || r > 3) return;
  await c.fadeOut(700);
  for (const h of ['hr_noon', 'hr_evening', 'hr_night']) set(c.st, h, false);
  if (r) set(c.st, ['', 'hr_noon', 'hr_evening', 'hr_night'][r]);
  c.sfx('inn');
  for (const p of c.st.party) rest(p);
  c.refresh();
  await c.fadeIn(900);
  await c.say(['It comes up. It just comes up, by itself, and nobody has to do anything.', 'It is noon. It won\'t last.', 'It is evening. All over the hills somebody is being called in.', 'It is quite dark, and nothing is wrong.'][r]);
}

async function sleep10(c: Ctx) {
  await c.fadeOut(700);
  for (const p of c.st.party) rest(p);
  c.sfx('inn');
  c.refresh();
  await c.fadeIn(700);
  await c.say('You sleep like people who have walked a long way. HP and MP are full again.');
}

async function cricket(c: Ctx, flag: string, line: string, who: string) {
  await c.say(line, who);
  if (!has(c.st, 'cricket_quest')) return c.say('It goes back to looking as if it hadn\'t said anything.');
  await c.say('He\'s conducting a hedge. He\'s left three spaces in it.', 'Teo');
  await c.say('...He\'s left SPACES?', who);
  set(c.st, flag);
  c.sfx('chest');
  c.refresh();
  const n = 3 - CRICKETS.filter((f) => has(c.st, f)).length;
  await c.say(n ? `It hops off toward Dimpsey. ${n === 1 ? 'One player' : 'Two players'} to find.` : 'It hops off toward Dimpsey. That is all three. Maestro Tibb will want to know.');
}

/** The night, and everybody who stayed up with it. */
async function ending(c: Ctx) {
  const { st } = c;
  c.music(null);
  await c.say('It has got quite small. It is sitting on the end of the bed, and you can see the wallpaper through it.');
  await c.say('that was the longest bit. i am sorry. did i hurt you', NIGHT);
  await c.say('A little. It\'s all right. You were frightened.', 'Juno');
  await c.say('There is a light on the stairs. It is only a candle. She has got her hand round it, so that it won\'t blow out.');
  await c.say('Hello.', 'Halcyon');
  await c.say('i know you. you were little. you were at a window', NIGHT);
  await c.say('I was nine. My father was out in you. I had a candle, and I was going to stay awake until he came home. And on the very last night I fell asleep, and it went out. And he didn\'t.', 'Halcyon');
  await c.say('Nobody in the room is breathing very much.');
  await c.say('I thought that I\'d done it. I thought so for twenty years. I thought, if I had only stayed up. So when I was grown I got hold of the sun, and I stayed up, and I made everybody else stay up as well.', 'Halcyon');
  await c.say('it was not you. it was not anything that anybody did. i was only very long', NIGHT);
  await c.say('...Yes. I think that I\'d like you to say that to me again some time.', 'Halcyon');
  await c.say('She sits down on the end of the bed. She puts the candle between them.');
  await c.say('I\'m sorry that I went to sleep. I\'ll sit with you now. If you\'d like.', 'Halcyon');
  await c.say('until when', NIGHT);
  await c.say('Until it\'s over.', 'Halcyon');
  c.music('noonStars');
  await c.say('Down in the hall somebody very heavy is trying to come upstairs without making a noise.');
  await c.say('IS IT', NOON);
  await c.say('Come and see. It isn\'t going to hurt you. It\'s been waiting for you to get home.', 'Smudge');
  await c.say('He looks round the door. He is wearing pajamas. They have been ironed. The thing on the bed looks at him, and gets behind Halcyon.');
  await c.say('ALL THAT TIME I THOUGHT THAT IT WAS COMING TO GET ME', NOON);
  await c.say('i was coming to the door. i heard you on the step. i thought, he is home, and he will go to bed. and if he goes to bed, then he will get up', NIGHT);
  await c.say('THAT IS HOW IT WORKS', NOON);
  await c.say('He says it slowly, like somebody finding a coat that still fits.');
  await c.say('MOVE UP', NOON);
  // closing the app from here on comes back to here
  return c.warp('sunhouse3', 13, 12, 'up', 'theNight');
}

async function theNight(c: Ctx) {
  const { st } = c;
  c.music('noonStars');
  await c.fadeOut(600);
  await c.say('And it is night.');
  await c.say('It is just an ordinary one. In a town on the Flats a bell rings, and people go up some steps with something hot, and the sea comes in over nine miles of salt, in the dark, faster than a horse. A boy with a stiff neck shouts, "THERE!"');
  await c.say('In a village in the orchard an old woman says, "Well, now that\'s a different sort of blue entirely", and sends somebody indoors for another canvas.');
  await c.say('In Solenne nobody goes to bed at all. They sit out on their steps, and say "good evening" to each other. At eleven a captain says "good night" to a door, and somebody on the other side of it says "good night, Aurel".');
  await c.say('And over all the roofs, from one edge of the world to the other, so big that you couldn\'t see across them, the shadows are out.');
  await c.say('Go on, then! They\'re all up there. That\'s Dwindle, look, that\'s the whole of that HILL. Go on!', 'Maris');
  if (has(st, 'talk:maris-smudge:3')) {
    await c.say('...You\'ll be all right? Who\'s going to say "mind your head"?', 'Smudge');
    await c.say('I\'ll say it. I\'ll do your voice.', 'Juno');
  } else {
    await c.say('...You\'ll be all right? All of you? Without me?', 'Smudge');
    await c.say('We\'ll keep your place warm. Not that you\'d notice.', 'Juno');
  }
  await c.say('He goes up the chimney like smoke. For a moment he is boy-sized against the stars, and then he puts out both of his arms, and there isn\'t an edge to him anywhere.');
  await c.say('It gets to be midnight. Juno makes toast. She makes six slices, and then she makes one very big one, and one with nothing on it, because the night says that it is not sure if it likes things.');
  await c.say((has(st, 'talk:juno-teo:3') ? 'It is about the time of the third slice that Teo says that he is generally up at midnight, and Juno says yes, she knows, and there isn\'t anything on her list after that.' : 'It is about the time of the third slice that Teo says that he is generally up at midnight, and Juno says that she isn\'t, as a rule, but that she thinks she could get to like it.') + ' Nobody else hears. The night does. It doesn\'t say anything. It is good at that.');
  await c.say('They tell it stories. They tell it about a lighthouse, and a mouse in the works of a clock. They tell it about the pudding. It asks if there is a story with a morning in it.');
  await c.say('And one by one they all go to sleep. Maris is the last. She only puts her head down for a moment.');
  await c.say('But Halcyon has got the candle. She sits up very straight, with her hand round it, the whole night long. And when at last it goes out it is only because she can see without it.');
  await c.say('...is that', NIGHT);
  await c.say('Yes.', 'Halcyon');
  await c.say('oh', NIGHT);
  await c.wait(700);
  await c.say('oh, look', NIGHT);
  set(st, 'first_morning');
  for (const p of st.party) rest(p);
  await c.wait(900);
  return c.warp('darkcoast', 39, 25, 'right', 'firstMorning');
}

async function firstMorning(c: Ctx) {
  c.music(null);
  await c.say('It is six o\'clock. The chairs are out, on the sand. The whole of Owlight is there, in its coats and its scarves, and it has just finished the fourth verse.');
  await c.say('They stay on their feet. They look at the place where the sea meets the sky, for as long as it takes to count to a hundred.');
  await c.say('...ninety-eight. Ninety-nine.', 'Osk');
  await c.wait(900);
  await c.say('Not today, th...', 'Osk');
  c.sfx('sheen');
  c.flash(0xffd8a0);
  c.music('noonOwlight');
  await c.say('It isn\'t a red line. It isn\'t a rumor. It comes up out of the water, round, and gold, and dripping, and it does not stop.');
  await c.say('Nobody cheers. For a moment nobody can do anything. Then Ebba, with her hat over one ear, lifts up both of her arms.');
  await c.say('From the TOP!', 'Ebba');
  await c.say('And they sing it all over again. He has never heard it from the outside before. He goes pink. Everything goes pink. He slows down, just very slightly, so as to get the last verse.');
  await c.say('He IS round. He\'s round! And he\'s got a HAT!', 'Tansy');
  await c.say('It\'s only a small flat cloud. But it is at a very good angle.');
  await c.say('The baby has got both of her hands in the light. She is turning them over. She looks at the front of them, and the back of them, and then at the long small shadow that goes away from her all the way up the beach.');
  await c.say('That\'s you. And that\'s... that\'s you. That\'s who you\'re named after.', 'Fern');
  await c.say('Da.', 'Morning');
  await c.say('Professor Hale has brought a telescope. He is looking the other way. "She\'s setting," he says. "She\'s going down past him on the stairs. She\'s WAVING." He blows his nose for some time.');
  await c.say('And then somebody comes along the edge of the water, on his own, with his boots in his hand, and wet up to the knees. There isn\'t anyone in front of him. There isn\'t anyone that he belongs to. He is just coming back.');
  await c.say('Did you see me? I was the whole BAY! ...What? Why are you all looking like that?', 'Smudge');
  await c.say('We thought you might stay up there.', 'Maris');
  await c.say('It was a night off. I told you. You go out, and then you go home.', 'Smudge');
  await c.say('He sits down on the sand between them, and shakes the water out of one boot.');
  await c.say('It hasn\'t got to be a place.', 'Smudge');
  await c.fadeOut(1500);
  return c.warp('portwyn', 22, 25, 'up', 'homeAgain');
}

async function homeAgain(c: Ctx) {
  const { st } = c;
  c.music(null);
  await c.say('Four days after that, or possibly five, because it has been hard to stop looking at them, the Second Helping comes round the headland at first light.');
  await c.say('The whole of Port Wyn is on the jetty, in its nightshirts.');
  // he is wherever the party left him
  await c.say(has(st, 'rooster_done') ? 'On the roof of the harbor office there is a rooster. He went back to crowing, when there was a breakfast to crow at. Then that stopped as well, and so did he, on principle.'
    : has(st, 'got_rooster') ? 'Under Maris\'s arm there is a rooster. He has been round the whole world like that, and he hasn\'t crowed once, on principle.'
      : 'And right at the edge of the headland, on his own, there is a rooster. He has been standing there, not crowing, on principle, for longer than anybody likes.');
  await c.say('He looks at the east. He looks at it for a good long time, first with one eye, and then with the other one.');
  c.sfx('door');
  await c.say('It is the loudest thing that anyone has ever heard.');
  await c.say(has(st, 'rooster_done') ? 'THAT\'S my boy.' : 'THAT\'S my boy! ...WHERE\'S my boy?', 'Hobb');
  await c.say('Maris has got the almanac out. It is swollen up with salt, and there is jam on it. She finds the page. She looks at the sun, with one foot out of the water, and then at Teo.');
  await c.say('Six forty-one.', 'Teo');
  await c.say('Six forty-one. It says six forty-one. It\'s right. It\'s right to the MINUTE.', 'Maris');
  await c.say('She takes out her pencil. She turns to the front, to the very first line, where it says that every sunrise for a hundred years has been worked out in advance. She thinks for a bit. And next to it, quite small, she writes: "If asked nicely."');
  await c.say('Well! Who wants breakfast?', 'Bram');
  await c.say('And then LUNCH.', 'Juno');
  await c.wait(600);
  await c.credits();
  set(st, 'ch10_done');
  addItem(st, 'strongtonic', 5);
  c.music('noonTown');
  c.refresh();
  await c.say('The End. The days go round again now: at any campfire you can wait for morning, noon, evening or night. Boards may still have something on them, and people have things to say. His road from the hills comes out at his own front door, if you left anything in there.');
}

interface Bounty { take: string; beat: string; paid: string; name: string; notice: string; gold: number; glass: number }
/** Notices say what a thing does, never what to do about it. */
export const BOUNTIES: Bounty[] = [
  { take: 'b_owl', beat: 'beat_owl', paid: 'paid_owl', name: 'The Overslept Owl', notice: 'THE OVERSLEPT OWL. In the wood at the west end of the hills, south of the road. It was due up at dusk, and there hasn\'t been one. It can sleep through one bang, or two. A great deal of noise all at once gets it up, and then it is up, and it is not at its best. It never stays up long.', gold: 3200, glass: 5 },
  { take: 'b_dog', beat: 'beat_dog', paid: 'paid_dog', name: 'The Long Dog', notice: 'THE LONG DOG. On the hillside in the south-east. It is only ever as long as the light makes it. At midday you could step over it. We have not had a midday for a while, and it now reaches the pond.', gold: 3300, glass: 5 },
];
