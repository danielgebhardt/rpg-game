/** Chapter 9. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { aurelOwes } from './ch7';
import { notice } from '../../data/notice';
import { addItem, has, rest, set } from '../rules/state';
import { sunDown } from './ch10';
import { by, charm, got, pimCoffee } from './ch1';
import type { Ctx, Script } from './ctx';

const PAIR = ['oddboot', 'oddsock', 'oddglove'];

/** The Moon takes the party up, the first time and every time after. */
export async function riseUp(c: Ctx) {
  const { st } = c;
  if (has(st, 'ch9_start')) {
    await c.say(has(st, 'ch10_done') ? 'We pass on the stairs now, you know. He says "Good evening", and I say "Good morning", and one of these days one of us is going to stop.' : has(st, 'ch9_done') ? 'He asked after me? By NAME? ...What did he say, exactly? No. Tell me on the way up.' : 'It\'s a lovely view, isn\'t it? I\'d stopped seeing it.', 'The Moon');
    if (!(await c.ask('Up to the top?', 'The Moon'))) return;
    return c.warp('cloudroad', 23, 39, 'up');
  }
  await c.say('It\'s a lovely view, isn\'t it? I\'d stopped seeing it. You\'ll want to go straight up, dear, and keep to the left of the glare.', 'The Moon');
  await c.say('How close can you get?', 'Maris');
  await c.say('To his back step. I\'ve never been any further. We aren\'t ever up at the same time, you see. It wouldn\'t be proper.', 'The Moon');
  if (!(await c.ask('Shall we, then?', 'The Moon'))) return c.say('I\'ll be here. I am very nearly always here.', 'The Moon');
  set(st, 'ch9_start');
  await c.say('Somebody is coming up the rope ladder, slowly, with a chair on his back. Behind him somebody else is coming up it with a cold box, held out flat in one hand.');
  await c.say('Room for two?', 'Captain Aurel');
  await c.say('Three. Mind the pudding.', 'Pim');
  await c.fadeOut(900);
  c.music('noonMoon');
  await c.say('She goes up like a bubble in a bottle. The stars get fewer, and then they get shy. The black turns blue at the edges, and then the blue comes all the way in.');
  await c.say('My shadow\'s going funny.', 'Juno');
  await c.say('That\'s only me. I feel thin. It\'s very bright up here. There isn\'t much for me to be behind.', 'Smudge');
  await c.say('Teo moves over, without saying anything, so that he is standing between Smudge and the light. Then Juno does. Then all of them do.');
  return c.warp('cloudroad', 23, 39, 'up');
}

export const CH9: Record<string, Script> = {
  skyArrive: async (c) => {
    const { st } = c;
    set(st, 'saw_sky');
    await c.say('It is cloud. It goes down a little when you stand on it, and then it thinks better of it.');
    await c.say('This is as far as I go, dear. I\'ll leave the ladder down.', 'The Moon');
    await c.say('To the north, over a great deal of nothing, there is a palace. It is exactly the palace that went up out of the garden. It has every dome and every window.');
    await c.say('It hasn\'t.', 'Teo');
    await c.say('Hasn\'t what?', 'Maris');
    await c.say('It hasn\'t got every window. Look. They\'re only right at the top. Further down they\'re just... yellow. Like somebody drew them who\'d never been round the front.', 'Teo');
    await c.say('The wind comes straight out of the front doors, and it is blowing at you. There is no way across.');
    await c.say('Chimney smoke. Over there, to the west. SOMEBODY lives up here.', 'Juno');
  },
  skySignA: (c) => c.say('"PALACE, north. GARDENS, east. LOFT, west. DOWN, everywhere else."'),
  skySignB: (c) => c.say('"LOFT. If you have blown away, you are nearly there. Wipe your feet: they are wet."'),
  gardenDoor: (c) => c.say('A gate in the cloud. Beyond it there are gardens, in pieces, with sky between the pieces, and kites tugging at their posts. You\'d want something to hold on with. Somebody in Loft might know.'),
  aurel9: async (c) => (await aurelOwes(c)) ? undefined : by(c, 'Captain Aurel', [
    ['ch9_done', 'She said "Hello, Aurel". Just like that. I had a report ready. It was sixty pages. I ate a slice of pudding instead.'],
    ['met_hal9', 'She\'s in there, she\'s well, and she can\'t get past the doormat. I shall sit where she can see the back of my head from the window. It\'s what she\'s used to.'],
    ['beat_cock', 'It has gone quiet. For four hundred days I took that noise for a trumpet. It was a CHICKEN.'],
    ['saw_loft', 'Do you know, I think that my hat is on the roof of that inn. It came off in the spring before last. I\'ve been saluting without it ever since.'],
  ], 'I\'ll follow on. My knees weren\'t issued for this.'),
  pim9: async (c) => (await pimCoffee(c)) ? undefined : by(c, 'Pim', [
    ['ch9_done', 'She had seconds. SECONDS! And the gold one wanted to know what a spoon was for. I\'ve never been so happy in my life.'],
    ['met_hal9', 'She\'s at a table, with nothing on it that you can eat? With ME out here? Go on, then! Get her out! I\'ll keep it cold!'],
    ['saw_loft', 'They\'ve not got an oven. They\'ve got a very warm bit. I\'m making do.'],
  ], 'You go on ahead. You can\'t run on this with a pudding.'),

  // ------------------------------------------------------------------ Loft
  loftArrive: async (c) => {
    set(c.st, 'saw_loft');
    c.refresh();
    await c.say('The houses are made of baskets, and the roofs are made of umbrellas. There are hats on all of the hat stands, and all of the hat stands are hats short of a person.');
    await c.say('It\'s everything that ever blew away.', 'Smudge');
    await c.say('That\'s my SCARF. That\'s my scarf from when I was six!', 'Maris');
    await c.say('Keep it! It\'s yours. It\'s been washed.', 'Somebody\'s Voice');
  },
  fettle: async (c) => {
    const { st } = c;
    if (has(st, 'ch9_done')) return c.say('I went up on the roof last night. "Last night!" Listen to me! It\'s only that I said to it, "Good night", and it dimmed. A bit. To be polite.', 'Fettle');
    if (has(st, 'beat_cock')) return c.say('It\'s dropped! Straight north, and there\'s a road under it, all laid. You\'ll walk in at the front door. Take care in there. Nobody\'s ever come back out to say what the matter was.', 'Fettle');
    if (has(st, 'met_fettle')) return c.say('East, through the gate. Hold on to the kite with both hands, and don\'t let go until it does. A vane turns the wind: some east and west, some north and south.', 'Fettle');
    await c.say('Up, or blown?', 'Fettle');
    await c.say('Pardon?', 'Maris');
    await c.say('Did you come up, or were you blown? Most are blown. I was hanging out a sheet, thirty years ago. It was a very good sheet.', 'Fettle');
    await c.say('We came up. We\'ve come to see the sun.', 'Maris');
    await c.say('He looks at each of you, and then he looks at Smudge for rather longer.');
    await c.say('Well now. We are its nearest neighbors, and I\'ll tell you what we know. It used to go over at noon, and it never stopped, but it would go a bit slower. We thought that it liked the hats.', 'Fettle');
    await c.say('Then it stopped for good, right there. And it was grand, for a week. We had a fair. We waved. And do you know what it did? It turned up the wind.', 'Fettle');
    await c.say('It doesn\'t want visitors?', 'Teo');
    await c.say('I think that it wants them so badly that it can\'t bear to watch them not come. You\'ve known people like that. I have BEEN people like that.', 'Fettle');
    await c.say('The wind\'s kept up in the Hanging Gardens. There\'s a weathercock, on the highest roof. It\'s been told to point the wind out of the front door, and it does, and it crows about it. Turn that round, and you can walk across.', 'Fettle');
    await c.say('How do you get about up there? It\'s all in bits.', 'Juno');
    await c.say('You go by kite. Here. That is a washing line, and that is a peg, and I trust them both with my life.', 'Fettle');
    set(st, 'met_fettle');
    c.sfx('chest');
    c.refresh();
    await c.say('He ties the line round each of you with great care. He does Smudge\'s twice.');
  },
  mrsOdd: async (c) => {
    const { st } = c;
    if (has(st, 'pair_quest') && !has(st, 'pair_done') && PAIR.every((i) => st.inv[i])) {
      for (const i of PAIR) delete st.inv[i];
      set(st, 'pair_done');
      await c.say('She puts them on the counter: the boot, the mitten and the glove. Then she goes along the shelves, without looking, and comes back with three more things.');
      await c.say('She puts each of them down next to its other one. Nobody says anything for a bit.');
      await c.say('That\'s the first three that I have ever finished.', 'Mrs. Odd');
      await c.say('OSK. We know Osk! We\'ll take it down to him.', 'Juno');
      await c.say('And that is a captain\'s glove. There is a captain by the fire who keeps his left hand in his pocket. I noticed that. I didn\'t like to say.', 'Mrs. Odd');
      await c.say('She has got one more thing on the shelf, by itself. She turns it over twice.');
      await c.say('This one\'s mine. I came up here holding the other, you see. I looked for it for a long time, and then I started looking for everybody else\'s. You have it. It ought to be on somebody.', 'Mrs. Odd');
      await charm(c, 'otherglove');
      return got(c, 'seaglass', 3);
    }
    if (!has(st, 'pair_quest')) {
      await c.say('One boot. One glove. One earring. Eleven hundred left socks. I\'ve one of everything, my dears, and there isn\'t a soul alive who wants one of anything.', 'Mrs. Odd');
      await c.say('What happens to the other ones?', 'Smudge');
      await c.say('They stay at home, and are thrown away. No. I don\'t like to think of it. But now and then the wind will drop a thing, and then drop the other thing somewhere else.', 'Mrs. Odd');
      if (await c.ask('I know of three that are about. There\'s a boot and a mitten in the Gardens, and a very good glove went in at the palace window. Would you look?', 'Mrs. Odd')) set(st, 'pair_quest');
    }
    await c.shop('lostfound');
  },
  zeph: async (c) => {
    const { st } = c;
    await c.say(has(st, 'ch9_done') ? 'It went a shade darker, for an hour, and they all lay down where they stood. I went round with blankets. I\'ve waited thirty years to go round with blankets.' : 'Welcome to the Soft Landing. Every bed\'s a cloud. Every floor\'s a cloud as well, so do try to be sure which one you are on.', 'Zephyrine');
    if (!(await c.ask('A bed? No charge. You can\'t hang on to money up here: it goes straight through.', 'Zephyrine'))) return;
    await c.fadeOut(700);
    for (const p of st.party) rest(p);
    c.sfx('inn');
    c.refresh();
    await c.fadeIn(700);
    await c.say('You sleep without touching the sides. HP and MP are full again.');
  },
  corrie: async (c) => by(c, 'Corrie', [
    ['ch9_done', 'If it does go down, what\'ll the wind do? I\'ve never flown one at night. You\'d have to put a lamp on it. ...I\'m going to put a lamp on it.'],
    ['beat_kite', 'You wound the string up? All of it? People don\'t. They cut it, mostly.'],
  ], 'I mend kites. I\'m eleven. You\'d be surprised how many get let go of on purpose. They come up here all in a sulk.'),
  posy: async (c) => {
    const { st } = c;
    if (has(st, 'ch9_done')) return c.say('It winked at me! It did! Everything went dark for just as long as a wink!', 'Posy');
    if (!has(st, 'saw_posy')) {
      set(st, 'saw_posy');
      await c.say('I\'m five. This is Kenneth. He\'s a balloon. I held on.', 'Posy');
      await c.say('Everyone lets go. They tell you to hold on, and then they\'re surprised.', 'Posy');
      await c.say('Does your mum know that you\'re here?', 'Juno');
      return c.say('She held on to ME. She\'s just there. She\'s Corrie\'s mum as well. She\'s looking for her shoes.', 'Posy');
    }
    return c.say(has(st, 'met_hal9') ? 'Is it nice in there? Does it have a slide?' : 'Kenneth thinks that the sun\'s a balloon that nobody held on to.', 'Posy');
  },
  loftWell: (c) => c.say('It isn\'t a well. It\'s a hole. A very long way down somebody very small is hanging out a sheet.'),
  board9: async (c) => {
    const { st } = c;
    for (const b of BOUNTIES) {
      if (!has(st, b.beat) || has(st, b.paid)) continue;
      set(st, b.paid);
      st.gold += b.gold;
      c.sfx('chest');
      await c.say(`${b.name}: done! There is a hat hanging from the board, full of coins. Received ${b.gold} gold.`);
      await got(c, 'seaglass', b.glass);
      if (b.charm) await charm(c, b.charm);
    }
    const open = BOUNTIES.filter((b) => !has(st, b.beat));
    if (!open.length) return c.say('The board says: "FOUND: ONE SHEET, VERY GOOD. ASK FETTLE." It has been up there for some time. Nobody has liked to tell him.');
    const r = await c.choose([...open.map((b) => notice(b.name, has(st, b.take) ? 'Taken' : 'New')), 'Leave it'], 'LOFT');
    const b = open[r];
    if (!b) return;
    await c.say(b.notice);
    if (has(st, b.take)) return;
    if (!(await c.ask(`${b.gold} gold, sea glass${b.charm ? ' and a charm' : ''}. Take it on?`))) return;
    set(st, b.take);
    c.refresh();
  },
  bigkite: async (c) => {
    await c.say('It is red, and as big as a mainsail, and it has a long tail of rags with a knot in it for every year. The string hangs down to the cloud and lies there in loops. There isn\'t a hand on the end.');
    if (!(await c.ask('Pick up the string?'))) return;
    if ((await c.battle('bigkite')) !== 'win') return;
    set(c.st, 'beat_kite');
    c.refresh();
    await c.say('It comes down like a leaf, and lies on its face. Juno sits by it, and winds up all of the string, and doesn\'t cut any. When she lets it go it goes up quite quietly. The board in Loft will pay for this.');
  },
  thunderhead: async (c) => {
    await c.say('It is purple, and it is muttering. You catch "and ANOTHER thing", and "in front of EVERYBODY", and the name of a village that has not been there for two hundred years.');
    if (!(await c.ask('Ask it what the matter is?'))) return;
    if ((await c.battle('thunderhead')) !== 'win') return;
    set(c.st, 'beat_thunder');
    c.refresh();
    await c.say('It rains. It rains for a good ten minutes, and gets it all out, and after that it is only a small white cloud and rather embarrassed. The board in Loft will pay for this.');
  },

  // ------------------------------------------------------------------ the Hanging Gardens
  gardenArrive: async (c) => {
    set(c.st, 'saw_hang');
    await c.say('They were the palace\'s roof gardens. When the roof came off they went up with it, and nobody has told them where to stop.');
    await c.say('There is a kite tied up on nearly every one. They all pull the same way. No: there are two sorts. Some of them want to go left or right, and some of them want to go up or down.');
    await c.say('They can only go where it\'s blowing. So if we want to come BACK...', 'Teo');
    await c.say('Then we find a vane, and turn it round. It\'s just tacking, with vegetables.', 'Maris');
  },
  weathercock: async (c) => {
    if (!has(c.st, 'saw_cock')) {
      set(c.st, 'saw_cock');
      await c.say('It is iron, and gold leaf, and stands on one leg on a spike. As you come up over the edge of the roof the light swings across it, and its whole chest fills.');
      await c.say('UP! EVERYBODY UP! IT IS NOON! IT IS NOON! IT IS NOON!', 'The Weathercock');
      await c.say('It\'s been saying that for four hundred and forty-two days?', 'Juno');
      await c.say('Not all the time. It went quiet when that cloud went over. It started again when the light came back.', 'Smudge');
      await c.say('It\'s not being cruel. It really does think that we\'ve overslept.', 'Teo');
    }
    if (!(await c.ask('Go up to it?'))) return;
    if ((await c.battle('weathercock')) !== 'win') return;
    set(c.st, 'beat_cock');
    c.refresh();
    await c.say('It winds down with a squeak. For the first time since the sun stopped, there isn\'t any wind.');
    await c.say('Up. ...Is anybody up?', 'The Weathercock');
    await c.say('Everybody\'s up. You did it. You can stop now.', 'Maris');
    await c.say('Oh, good. I did wonder. I couldn\'t see.', 'The Weathercock');
    await c.say('Teo oils it, from the can that Sorrel gave you for the lamps. Then all four of you lean on the tail, and it swings round to the north. A long way below there is a sound like a carpet being unrolled.');
    await c.say('It puts its head under its iron wing. It was made with a wing that does that. It had never had a chance to find out.');
    if (!(await c.ask('There is just enough breeze left to float down to the clouds on. Go now?'))) return;
    await c.fadeOut(600);
    return c.warp('cloudroad', 23, 19, 'up');
  },

  // ------------------------------------------------------------------ the palace
  noonArrive: async (c) => {
    set(c.st, 'saw_noon');
    await c.say('The doors open by themselves. They have no handles. They are only drawings of doors, but nobody has told them that.');
    await c.say('It is all gold, and it is all wrong. The table has a top, with a loaf on it, but there are no legs under it. The loaf is only the top of a loaf.');
    await c.say('There are people. They have splendid hats. They turn round to look at you, and between the hat and the collar there isn\'t anything at all.');
    await c.say('It only knows what things look like from ABOVE.', 'Teo');
    await c.say('...It\'s never seen anybody\'s face. Not unless they looked up.', 'Smudge');
    if (has(c.st, 'met_hal9') || has(c.st, 'beat_like')) return;
    // the only one here who knows what is upstairs: she isn't to be walked past
    await c.say('One of them has got a face. She is sitting at the table. She stands up so fast that the chair goes over, and makes no noise.');
    return CH9.halcyon9(c);
  },
  halcyon9: async (c) => {
    const { st } = c;
    if (has(st, 'met_hal9')) return c.say('It\'s in the throne room, two floors up. The gongs are for the footmen: strike one, and half of them bow, and change places with the other half. I have drunk eleven cups of nothing. Do be quick.', 'Halcyon');
    await c.say('Smudge! Oh, you came, you... mind the chair. It hasn\'t got a seat. I\'ve been sort of leaning.', 'Halcyon');
    await c.say('Are you all right? Did it hurt you?', 'Maris');
    await c.say('Hurt me? It has been doing its very best. It gave me my own house back, the whole of it, out of its own head. It keeps on asking if there\'s anything that I need. It just hasn\'t any idea what people have INSIDE.', 'Halcyon');
    await c.say('So come on. The door\'s open. Pim\'s out there. He\'s got your pudding.', 'Juno');
    await c.say('She gets up, and takes Juno\'s arm, and walks out of the front door with her. And Juno is standing on the step, holding on to nothing. Halcyon is at the table.');
    await c.say('You see? Every time. I walk out, and it looks for me, and this is where it\'s used to seeing me. So this is where I am.', 'Halcyon');
    await c.say('How does it look for you? What does it look AT?', 'Teo');
    await c.say('Up in the throne room. It has a sort of picture. It made it out of four hundred days of the top of my head. I think that it likes it better than me. It never puts its arm down.', 'Halcyon');
    await c.say('Then we\'ll go up there, and introduce ourselves.', 'Maris');
    await c.say('Do be kind to it. All of it. It\'s only that nobody ever stayed. They look up for a second, and then they sneeze.', 'Halcyon');
    set(st, 'met_hal9');
    c.refresh();
  },
  likeness: async (c) => {
    if (!has(c.st, 'saw_like')) {
      set(c.st, 'saw_like');
      await c.say('She is on the throne, with one hand up. She is twice as tall as Halcyon and made of solid light. The parting in the hair is perfect. The crown is perfect. Under it there is a smooth gold oval, with nothing on it.');
      await c.say('It never saw her face.', 'Juno');
      await c.say('She had her head down. She was so tired. That\'s all it ever got to see.', 'Smudge');
      await c.say('It is very bright in here. There is a little shade behind each of the pillars, and none anywhere else, and when Smudge steps into one of them it gets smaller.');
      await c.say('There\'s only so much of it. When we\'ve stood in it, it\'s gone.', 'Smudge');
    }
    if (!(await c.ask('Go up to the throne?'))) return;
    if ((await c.battle('likeness')) !== 'win') return;
    set(c.st, 'beat_like');
    c.refresh();
    return finale(c);
  },
  halAfter: sunDown,
  likeAfter: (c) => c.say('She has a face now. Smudge drew it. It is a little bit wonky, and she keeps on touching it, to see if it is still there.'),
  ch9After: async (c) => {
    await c.say('She walks out of the front door on Juno\'s arm, over the step and down the road, and this time all of her gets there.');
    await c.say('Pim is waiting with the cold box. He has polished the spoon. His hands are shaking.');
    await c.say('It\'s only a bit of... I made it the day before you did it. You said you\'d have it afterwards.', 'Pim');
    await c.say('She sits down on the cloud, in front of everybody, and eats the whole of it. Then she looks into the box, to see if there is any more.');
    await c.say('A long way over your heads somebody clears their throat. It is like a hillside clearing its throat.');
    await c.say('WILL IT BE SOON', 'The Noon');
    await c.say('When you\'re ready. We\'ll come and tell you. Have a rest.', 'Maris');
    await c.say('I DO NOT KNOW HOW TO DO THAT EITHER', 'The Noon');
    await c.say('You just stop looking for a bit.', 'Smudge');
    await c.say('It thinks about it. Then, for about as long as it takes to breathe in, all of the sky goes the color of a peach.');
    addItem(c.st, 'strongtonic', 3);
    await c.say('End of chapter 9. When you are ready to walk the sun down, talk to Halcyon, on the front step. There is no hurry: the board in Loft may have something on it, Mrs. Odd is still a few short, and the Moon will take you up or down whenever you ask her.');
  },
};

/** The Noon, the party, and what nobody had told it. */
async function finale(c: Ctx) {
  const { st } = c;
  await c.say('It cracks all the way down, and the light runs out of it, and what is left on the steps of the throne is a small plain gold girl with her hand in the air and nothing on her face.');
  c.music(null);
  c.shake();
  c.flash(0xffffff);
  await c.say('YOU BROKE HER', 'The Noon');
  await c.say('The roof isn\'t there. There is only the light, all the way up. It is like standing in front of an oven, if the oven were very upset.');
  await c.say('SHE NEVER PUT HER ARM DOWN. SHE NEVER LOOKED AWAY. EVERYBODY LOOKS AWAY', 'The Noon');
  await c.say('It hurts to look at you! That isn\'t the same as not wanting to!', 'Juno');
  await c.say('IT DOES', 'The Noon');
  await c.say('It has honestly never heard this before.');
  await c.say('Yes. A lot. We go cross-eyed. We do it anyway, most mornings.', 'Teo');
  await c.say('Smudge walks out into the middle of the floor, where there isn\'t anything to be behind. He gets fainter at every step. When he stops you can see the steps of the throne right through him.');
  await c.say('Hello.', 'Smudge');
  await c.say('WHO IS THAT. THERE IS NOBODY THERE', 'The Noon');
  await c.say('I\'m Smudge. I\'m a shadow. You\'ve never seen one. You couldn\'t have. Every time that you look at something, I\'m what\'s round the other side.', 'Smudge');
  await c.say('I have been behind every single thing that you have ever looked at. Since always. I know you ever so well. You just never knew that I was there.', 'Smudge');
  await c.say('...ALL THE TIME', 'The Noon');
  await c.say('All the time. So you weren\'t ever by yourself. Not once.', 'Smudge');
  await c.say('It dims. It doesn\'t mean to. It is what happens to it, instead of sitting down.');
  await c.say('WHEN I GO DOWN IT GOES DARK. I SEE IT COMING UP TO MEET ME. THERE IS NOTHING IN IT. AND ALL OF YOU ARE GLAD', 'The Noon');
  await c.say('You\'re AFRAID of it.', 'Maris');
  await c.say('IT IS ALWAYS EXACTLY WHERE I AM GOING', 'The Noon');
  await c.say('We\'ve just come from there. We went the whole way round to the back. It isn\'t empty. It\'s got a town in it.', 'Maris');
  await c.say('It\'s called Owlight. It has a net mender, and a lady with a lamp round, and an inn with a silly name. There\'s a girl called Tansy who can\'t remember what you look like, so she draws you every day. She draws you with a hat.', 'Juno');
  await c.say('There\'s a baby. She\'s never seen you. Her name\'s Morning.', 'Teo');
  await c.say('Nothing moves.');
  await c.say('Every day, at six, they get up in the pitch dark, and take their chairs down to the sand. And they sing. They\'ve always done it. You\'ve never heard it, because they stop as soon as you\'re up, and have their breakfast.', 'Smudge');
  await c.say('WHAT DO THEY SING', 'The Noon');
  await c.say('They all look at each other. Then Juno, who can\'t sing, and knows it, starts.');
  c.music('noonOwlight');
  await c.say('It is a good loud cheerful tune, a tune for buttering toast to. Teo has the low part. Maris only knows two of the verses, so she sings those ones twice. A thin gold voice comes in, from the steps of the throne, with no words to it, because it hasn\'t got a mouth.');
  await c.say('When it\'s over it is extremely quiet.');
  await c.say('THAT IS FOR ME?', 'The Noon');
  await c.say('It always was.', 'Smudge');
  await c.say('EVERY DAY', 'The Noon');
  await c.say('Four hundred and forty-two. They sang it this morning. They\'ll have looked at the sky for as long as it takes to count to a hundred. And then they\'ll have said "Maybe tomorrow", and folded up the chairs.', 'Maris');
  await c.say('I DID NOT COME', 'The Noon');
  await c.say('Nobody says that it\'s all right, because it isn\'t, quite. Smudge puts out his hand, flat, toward the light. You can hardly see it now.');
  await c.say('You could, though. That\'s the good thing about them. You still could.', 'Smudge');
  await c.wait(900);
  await c.say('I WOULD LIKE TO', 'The Noon');
  await c.wait(600);
  await c.say('I DO NOT REMEMBER HOW. IT IS A VERY LONG WAY DOWN. WHAT IF I FALL', 'The Noon');
  await c.say('Then we\'ll walk you.', 'Maris');
  await c.say('We\'ll walk you the whole way. One of us on each side. You needn\'t look at it until you get there.', 'Juno');
  await c.say('Smudge goes over to the gold girl on the steps, and gets the chalk out. He\'s got better at noses.');
  set(st, 'ch9_done');
  c.sfx('chest');
  await c.fadeOut(1400);
  for (const p of st.party) rest(p);
  return c.warp('cloudroad', 23, 9, 'down', 'ch9After');
}

interface Bounty { take: string; beat: string; paid: string; name: string; notice: string; gold: number; glass: number; charm?: string }
/** Notices say what a thing does, never what to do about it. */
export const BOUNTIES: Bounty[] = [
  { take: 'b_kite', beat: 'beat_kite', paid: 'paid_kite', name: 'The Kite', notice: 'THE KITE. On the clouds to the south-east. Somebody let go of it, and it has never got over that. It ties people together, two at a time, so that whatever happens to one of them happens to them both. The two Miss Fipps came home untied. They say that they did nothing special: they have always walked in step.', gold: 2700, glass: 4, charm: 'kitestring' },
  { take: 'b_thunder', beat: 'beat_thunder', paid: 'paid_thunder', name: 'The Thunderhead', notice: 'THE THUNDERHEAD. On the clouds to the south-west. It keeps a list. Whoever has done it the most harm is at the top, and it won\'t so much as look at anybody else until it has had its say.', gold: 2800, glass: 5 },
];
