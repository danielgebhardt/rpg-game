/** Chapter 3. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { lookUp } from './ch10';
import { HEROES, type HeroId } from '../data/heroes';
import { has, newHero, rest, set, type Hero } from '../rules/state';
import { by, charm, got, teach, pimCoffee } from './ch1';
import { hallaChair, seatStatue } from './chair';
import type { Ctx, Script } from './ctx';
import { board, type Bounty } from './kit';
import { sailRound } from './ch8';

const joins = async (c: Ctx, id: HeroId, gear: Hero['gear']) => {
  if (c.st.party.some((h) => h.id === id)) return;
  const d = HEROES[id];
  const level = Math.max(...c.st.party.map((h) => h.level));
  const cp = Math.round(Math.max(...c.st.party.flatMap((h) => Object.values(h.cp))) * 0.7);
  c.st.party.push(newHero(id, level, { [d.main]: cp, [d.second]: Math.round(cp / 2) }, gear));
  c.sfx('levelup');
  c.refresh();
  await c.say(`${d.name} joins the party!`);
  await c.say(`${d.talent.name}: ${d.talent.desc}`);
};
/** What it costs to put the harbor back up. */
export const REBUILD = { hb_kitchen: 500, hb_forge: 1200, hb_clock: 2000 } as const;
async function rebuild(c: Ctx, flag: keyof typeof REBUILD, who: string, ask: string) {
  if (!(await c.ask(`${ask} ${REBUILD[flag]} gold?`, who))) return false;
  if (c.st.gold < REBUILD[flag]) {
    await c.say('That\'s not quite enough. Don\'t worry, it\'ll still be a ruin when you come back.', who);
    return false;
  }
  c.st.gold -= REBUILD[flag];
  await c.fadeOut(500);
  set(c.st, flag);
  c.sfx('inn');
  c.refresh();
  await c.fadeIn(700);
  return true;
}

export const CH3: Record<string, Script> = {
  // ------------------------------------------------------------------ ashore
  junoDeck: async (c) => {
    await c.say('A rowboat has tied up alongside. The guard from the cutter is standing on deck, holding a tall gold helmet under one arm as if it might go off.');
    await c.say('It was me who came. So you can come ashore.', 'Guard');
    await c.say('You wrote "nothing" on the list.', 'Maris');
    await c.say('I looked under a bench and I saw a frightened person. That isn\'t on the list. The list has "loose shadow, one", and "bring to Meridian House".', 'Guard');
    await c.say('What happens at Meridian House?', 'Smudge');
    await c.say('They\'re kept safe. ...I\'ve been told they\'re kept safe. I\'ve brought eleven of them. I\'ve never been let past the front hall.', 'Guard');
    await c.say('Eleven.', 'Smudge');
    await c.say('I go off duty in ten minutes. It\'s always noon, so it\'s always ten minutes. There\'s an old harbor, around the point, under the sea wall. It\'s the only shade left in Solenne and nobody\'s allowed in it. I\'ll row you there.', 'Guard');
    if (!(await c.ask('Go ashore with the guard?'))) return c.say('I\'ll wait. I\'m quite good at standing.', 'Guard');
    set(c.st, 'ch3_start');
    for (const p of c.st.party) rest(p);
    await c.warp('oldharbour', 17, 30, 'up');
  },
  harbourArrive: async (c) => {
    set(c.st, 'saw_harbour');
    await c.say('The wall goes up like a cliff, and under it, cool and blue and wide, is a real shadow.');
    await c.say('Oh. Oh, that\'s better. I\'ve got feet again.', 'Smudge');
    await c.say('This was the harbor before the Empress built the new one. My gran sold eels here. Then the sun stopped, and shade was put on the list of things to declare, and they shut the gate.', 'Guard');
    await c.say('What\'s your name? I keep thinking of you as the helmet.', 'Maris');
    await c.say('Juno. So does everybody. I have to be back at my post. If you need something in the city, I\'m in the square, by the statue. I\'ll have to pretend I don\'t know you.', 'Juno');
    await c.say('We\'ll be out in the bay if you need us. Pim\'s already looking at that broken kitchen as if it had winked at him.', 'Bram');
    await c.say('Maris? Something\'s ticking. Up by the arch.', 'Smudge');
  },
  bramDock3: async (c) => {
    if (!has(c.st, 'teo_joined')) await c.say('All my life I\'ve wanted to see Solenne. Nobody told me to bring a hat.', 'Bram');
    const round = has(c.st, 'ch7_done');
    const r = await c.choose(['Stay here', 'To the ship', 'To Halfway', 'To Port Wyn', ...(round ? [has(c.st, 'ch8_start') ? 'To the Dark Coast' : 'Round the back of the world'] : [])], 'Bram');
    if (r === 4) return sailRound(c);
    if (r === 1) return c.warp('helping', 10, 15, 'up');
    if (r === 2) return c.warp('halfway', 16, 26, 'up');
    if (r === 3) return c.warp('portwyn', 22, 26, 'up');
  },
  notYet3: async (c) => {
    await c.say('It\'s pitch dark in there, and wet, and it goes in three directions.', 'Maris');
    await c.say('The ticking isn\'t coming from in there, though. It\'s behind us. Over by the rubble.', 'Smudge');
    await c.warp('oldharbour', 30, 7, 'down');
  },
  teoMeet: async (c) => {
    await c.say('A young man is sitting on the ground in the shade, surrounded by clocks. There is one in each of his pockets. They are all ticking, and none of them together.');
    await c.say('Don\'t step on Tuesday.', 'Teo');
    await c.say('...Which one is Tuesday?', 'Maris');
    await c.say('The brass one. I keep them all going, to count the days. If I stop winding them, nobody in Solenne will know how long it\'s been. It\'s been four hundred and twelve days. People come down here and ask me. They whisper it. "Is it my birthday yet?"', 'Teo');
    await c.say('Clocks have to be declared.', 'Smudge');
    await c.say('Clocks have to be STOPPED. Master Ysolt wouldn\'t stop hers. So they took her to Meridian House, to look after the only one that\'s allowed. I was in the cellar. I should have... I was in the cellar.', 'Teo');
    await c.say('They take shadows to Meridian House, too.', 'Smudge');
    await c.say('Then we\'re going to the same place.', 'Maris');
    await c.say('The gate\'s watched. But the cisterns run from that arch to the cellar under our shop. I know every sluice in there.', 'Teo');
    set(c.st, 'teo_joined');
    await joins(c, 'teo', { weapon: 'tuningrod', armor: 'sailcoat' });
    await c.say('He winds one more clock, and puts it carefully in the shade. Then he picks it up again and takes it with him.');
  },
  cisternArrive: async (c) => {
    set(c.st, 'saw_cistern');
    await c.say('This is where the city keeps its water, now that none falls. The channels can be drained. There\'s a sluice in each of the big tanks.', 'Teo');
    await c.say('It\'s dark. I\'d forgotten what it\'s like to be the same as the room.', 'Smudge');
  },
  shopArrive: async (c) => {
    set(c.st, 'saw_shop');
    await c.say('Nine clocks on the walls, and every one of them says twelve.');
    await c.say('They made her stop them herself. One at a time. She said good night to each of them.', 'Teo');
    await c.say('Teo. We\'ll start them again.', 'Maris');
    await c.say('Meridian House is at the top of the square. You can\'t miss it. It\'s the only building with a shadow. They had to paint it on.', 'Teo');
  },
  theClocks: (c) => c.say('A great clock as tall as the wall. Someone has tied its hands in place with a ribbon.'),
  orderBook: (c) => c.say('"For Mrs. Aldo: one alarm clock. Mr. Aldo wants it quieter. Mrs. Aldo wants it louder."'),

  // ------------------------------------------------------------------ the city
  solenneArrive: async (c) => {
    set(c.st, 'saw_solenne');
    await c.say('White walls, gold roofs, and light on everything, from every side. Nobody is hurrying. Nobody casts a shadow.');
    await c.say('It\'s beautiful.', 'Maris');
    await c.say('It is. That\'s what makes it so hard to complain about.', 'Teo');
    await c.say('I\'m walking exactly under you. Please don\'t jump.', 'Smudge');
  },
  junoCity: async (c) => {
    if (has(c.st, 'juno_city')) return c.say('Go on up to the door. I\'m right behind you. I\'m only off duty for ten minutes.', 'Juno');
    await c.say('Move along, please. ...Keep looking at the statue.', 'Juno');
    await c.say('We need to get into Meridian House. They\'ve got Teo\'s master, and your eleven shadows.', 'Maris');
    await c.say('Nobody goes in without a guard.', 'Juno');
    await c.say('You\'re a guard.', 'Smudge');
    await c.say('...', 'Juno');
    await c.say('I keep thinking about the last one. It was a little one. It kept hold of my hand all the way up the steps, and then the door shut, and I went and had lunch.', 'Juno');
    await c.say('It\'s always lunch.', 'Teo');
    await c.say('Yes. It is. All right. I\'m bringing in a prisoner. Somebody look guilty.', 'Juno');
    set(c.st, 'juno_city');
  },
  meridianDoor: async (c) => {
    if (!has(c.st, 'juno_city')) return c.say('Meridian House is closed to visitors. Guards and declared items only. Have a bright day.', 'Door Guard');
    await c.say('Prisoner for the Registry. Loose shadow, one.', 'Juno');
    await c.say('I\'ll take that from here.', '???');
    await c.say('A captain comes down the steps in armor so bright that it hurts to look at him. Two guards come with him.');
    await c.say('Captain Aurel. I thought I\'d see this one all the way in, sir.', 'Juno');
    await c.say('You never have before. You\'ve brought me twelve, Juno, and never asked one question. It\'s why you\'re my best. Take its hand, and put it through the door.', 'Aurel');
    await c.say('Smudge holds out a hand. It is shaking a little at the edges.');
    await c.say('It\'s all right. You were kind about the bench.', 'Smudge');
    await c.say('Juno looks at the hand for a long time. Then she takes off the helmet, and puts it down on the step, very quietly, the way you would put down a sleeping cat.');
    await c.say('I\'ve finished my lunch, sir.', 'Juno');
    set(c.st, 'juno_joined');
    await joins(c, 'juno', { weapon: 'guardsword', armor: 'guardplate' });
    await c.say('Pick that up.', 'Aurel');
    await c.say('He never comes out from behind his men. Keep that in mind.', 'Juno');
    if ((await c.battle('aurel')) !== 'win') return;
    set(c.st, 'beat_aurel');
    set(c.st, 'north_open');
    c.refresh();
    await c.say('You don\'t know what you\'re letting in. You\'re too young to remember it. SHE isn\'t.', 'Aurel');
    await c.say('He goes, with as much dignity as a man can who has lost a boot. His men look at the helmet on the step. One of them quietly puts her own beside it.');
    await c.say('We\'ll open the harbor gate. It\'s stuck, we\'ll say. It\'s been stuck open for years.', 'Door Guard');
    await c.say('I don\'t have a plan. I\'ve never been without a post before. Where do you want me?', 'Juno');
    await c.say('In front, if that\'s all right.', 'Maris');
    await c.say('...Yes. That\'s exactly where I want to be.', 'Juno');
  },
  crier: (c) => by(c, 'Crier', [
    ['ch6_done', 'Hear ye. It is a quarter past seven. ...I said that very quietly, didn\'t I? I don\'t know where I get it from.'],
    ['ch3_done', 'HEAR YE! It is... I\'m told I may now say it is "about four". ABOUT FOUR!'],
    ['beat_aurel', 'Hear ye! It is noon, and nothing happened on the steps of Meridian House, and everybody saw it!'],
  ], 'Hear ye! It is noon! ...It\'s not a difficult job. I used to have hours to learn.'),
  fruitSeller: async (c) => {
    if (has(c.st, 'ch3_done')) return c.say('A peach fell off my stall and it had gone SOFT. Four hundred days and one finally went soft! I cried.', 'Fruit Seller');
    await c.say('Peaches! Picked at noon! They never ripen, they never spoil. They don\'t taste of much, either. You need an evening, for a peach.', 'Fruit Seller');
  },
  hatSeller: (c) => c.say('Hats are legal up to two inches of brim. Past that it\'s a building.', 'Hat Seller'),
  noble: (c) => by(c, 'Lady', [
    ['ch3_done', 'I heard a clock strike. I had forgotten it makes one sit up straight.'],
  ], 'Her Radiance did it for us, you know. No more dark. No more nights. My mother lost two brothers in the Long Night. So one doesn\'t like to say that one is tired.'),
  sweeper: (c) => c.say(has(c.st, 'ch6_done') ? 'Look at that! One leaf. ONE. It blew in from the orchard. I\'m not going to sweep it up until tomorrow.' : 'No leaves. Haven\'t had a leaf since it stopped. I sweep because I like the noise.', 'Sweeper'),
  sleepless: async (c) => {
    if (await lookUp(c, 'oldgent')) return;
    return by(c, 'Old Man', [
      ['ch3_done', 'I slept! Four hours! I dreamed about soup! It was wonderful soup!'],
    ], 'Curtains have to be declared, and then they take them. I sleep with a bucket on my head. My wife says good night to the bucket.');
  },
  gateGuard: (c) => by(c, 'Guard', [
    ['north_open', 'It\'s stuck open. We\'ve all agreed.'],
  ], 'Nothing past here but the old harbor, and that\'s shut. It\'s all shade down there. You could catch your death.'),
  guardhouse: (c) => by(c, 'Guard', [
    ['ch3_done', 'There are fourteen helmets on that step now. Nobody\'s said a word. It\'s getting hard to find the door.'],
    ['beat_aurel', 'Is it true she just put it down? You can just DO that?'],
  ], 'Double shifts. They\'re all double shifts. There isn\'t a night shift anymore, so they had to put it somewhere.'),
  statue: async (c) => {
    if (has(c.st, 'chair_made') && !has(c.st, 'chair_done')) return seatStatue(c);
    if (has(c.st, 'chair_done')) return c.say('HALCYON, WHO KEPT THE NIGHT OUT. There is a chair behind her, now. From some sides it looks as if she has only just stood up. From others it looks as if she is about to sit down.');
    await c.say('HALCYON, WHO KEPT THE NIGHT OUT. She is young, and holds up both hands, as if she were stopping a door from closing.');
  },
  goldWell: (c) => c.say('The water is very low, and as warm as tea.'),
  store3: async (c) => {
    if (!has(c.st, 'saw_store3')) {
      set(c.st, 'saw_store3');
      await c.say('Welcome to The Golden Hour! It\'s the only one we have, so we take care of it.', 'Shopkeeper');
    }
    await c.shop('solenne');
  },

  // ------------------------------------------------------------------ the small shadow
  cupboard: (c) => by(c, undefined, [['lio_found', 'The cupboard is ajar. Somebody inside is being told a story.']], 'A cupboard, with a pillow in it, and a plate of crumbs.'),
  lio: async (c) => {
    const { st } = c;
    if (has(st, 'lio_found') && !has(st, 'lio_done')) {
      await c.say('The small shadow lets go of your hand, goes across the floor like spilled ink, and fits itself against her feet as if it had never been anywhere.');
      await c.say('It came BACK. I said I was sorry. I said it wasn\'t really in the way.', 'Lio');
      await c.say('It says it was only hiding. It says you\'re very bad at counting to a hundred.', 'Smudge');
      await c.say('You can have this. It\'s for when we go out. But we\'re going to stay in, now, and be a rabbit on the wall.', 'Lio');
      set(st, 'lio_done');
      await charm(c, 'parasol');
      return got(c, 'seaglass', 2);
    }
    if (has(st, 'lio_done')) return c.say('This is a rabbit. And this is a dog. And this is a rabbit being friends with a dog.', 'Lio');
    if (has(st, 'lio_quest')) return c.say('It likes dark corners. And water. It doesn\'t like being called.', 'Lio');
    await c.say('I\'m not allowed to say.', 'Lio');
    await c.say('You don\'t have to. I can see there\'s a cupboard.', 'Smudge');
    await c.say(has(st, 'ch10_done') ? '...My shadow came off. When it went bright. And everybody else\'s came home, and mine didn\'t. I\'d kept it in there. I gave it cookies. But then the guards came to count, and it got scared, and it went down the drain.' : '...My shadow came off. When it went bright. I didn\'t tell. I kept it in there and gave it cookies. But then the guards came to count, and it got scared, and it went down the drain.', 'Lio');
    if (!(await c.ask('Will you look for it? It\'s only small.', 'Lio'))) return;
    set(st, 'lio_quest');
    c.refresh();
  },
  lioMum: (c) => by(c, 'Lio\'s Mother', [
    ['lio_done', 'I have made up a second bed. It doesn\'t use it, but it likes to be asked.'],
    ['ch10_done', 'There is something in the cupboard. There ought to be. We leave it open at night, in case.'],
    ['lio_quest', 'If they find out we didn\'t declare it... Please. Be quick, and don\'t tell me.'],
  ], 'There is nothing in the cupboard.'),
  lioShade: async (c) => {
    await c.say('Something very small has folded itself into the corner where the wall is wettest.');
    await c.say('Hello. I\'m Smudge. I\'m hiding as well. Do you want to do it together?', 'Smudge');
    await c.say('It thinks about this. Then it holds up one finger, to show it knows somebody about that tall.');
    await c.say('Lio sent us. She\'s still counting.', 'Maris');
    set(c.st, 'lio_found');
    c.sfx('chest');
    c.refresh();
    await c.say('It takes hold of Smudge\'s sleeve. It weighs nothing at all.');
  },

  // ------------------------------------------------------------------ the Old Harbor, put back up
  harbourWell: (c) => c.say('Cold, and deep, and so dark you can see a star in it.'),
  harbourFolk: (c) => by(c, 'Eel Seller', [
    ['hb_clock', 'It struck five and I went home. I WENT HOME. I\'d forgotten that was what it was for.'],
    ['hb_kitchen', 'There\'s a smell of bread. Down here! We\'ve all come out to stand in it.'],
    ['north_open', 'Gate\'s open. People are coming down to sit in the shade. They bring chairs.'],
  ], 'Three hundred of us used to live down here. Now it\'s nine. We don\'t declare ourselves.'),
  harbourBoy: (c) => by(c, 'Nico', [
    ['ch3_done', 'Is she really coming down here? The EMPRESS? Should I wash?'],
  ], 'I know a game. You stand in the sun for as long as you can, and then you come in here and go "Ahhh".'),
  penHome: (c) => c.say('We heard there was shade, dear. All forty-one of us came. We\'re taking up hardly any room.', 'Penumbra'),
  halla: async (c) => {
    if (!has(c.st, 'teo_joined')) return c.say('That was a forge, once. I was a smith, once. It\'s too hot up in the city to light a fire, and there\'s no roof on it down here.', 'Halla');
    await c.say('Give me a roof and a chimney and I\'ll make you something that isn\'t gold. Gold\'s a terrible metal. It\'s only good for being looked at.', 'Halla');
    if (!(await rebuild(c, 'hb_forge', 'Halla', 'Put the forge back up for'))) return;
    await c.say('Listen to that. Now THAT\'S a good noise. Come and see what I\'ve got.', 'Halla');
  },
  forge: async (c) => {
    if (await hallaChair(c)) return;
    await c.shop('forge');
  },
  kitchen: async (c) => {
    if (has(c.st, 'met_thimble')) await c.say(has(c.st, 'ch10_done') ? 'He\'s gone home to his own oven. He left me the ladle. He KISSED the ladle.' : 'He heard the word "dinner", and he was off up the road with a pan. I\'m looking after the stove. He said, "Don\'t think. Just stir."', 'Deckhand');
    else if (await pimCoffee(c)) return;
    else await c.say('The Third Helping! Sit down. Not there, that\'s wet.', 'Pim');
    await c.shop('kitchen');
  },
  board3: async (c) => {
    const { st } = c;
    const kitchen = async () => {
      const cook = has(st, 'met_thimble') ? 'Deckhand' : 'Pim';
      if (await rebuild(c, 'hb_kitchen', cook, 'Four walls, an oven and a door that shuts, for')) await c.say(cook === 'Pim' ? 'I\'m calling it The Third Helping. Come and eat!' : 'It has to be called The Third Helping. He wrote it down for me. I\'m not allowed to change anything.', cook);
    };
    const clock = async () => {
      if (!has(st, 'teo_joined')) return c.say('A tower with no clock in it. Whoever wrote the notice has crossed out "clock" and written "hope".');
      if (await rebuild(c, 'hb_clock', 'Teo', 'We could put a clock back in the tower. A real one, that strikes. For')) {
        await c.say('It strikes three. All along the wall people stop, and look up, and count it on their fingers.');
        await c.say('They\'ll hear it in the city.', 'Teo');
        await c.say('Good.', 'Juno');
        await charm(c, 'brasspin');
      }
    };
    await board(c, BOUNTIES, {
      title: 'THE OLD HARBOR',
      purse: 'The purse is under the board, in a sock.',
      empty: 'The board says: "GONE FISHING. BACK AT SIX." Somebody has underlined "six" three times.',
      more: [
        ...(has(st, 'hb_kitchen') ? [] : [{ name: 'Repairs: the kitchen', pick: kitchen }]),
        ...(has(st, 'hb_clock') ? [] : [{ name: 'Repairs: the clock tower', pick: clock }]),
      ],
    });
  },

  drain: async (c) => {
    await c.say('The water is going around, and around, and in the middle of it there is nothing at all. The nothing has teeth.');
    if (!(await c.ask('Climb down to it?'))) return;
    if ((await c.battle('drain')) !== 'win') return;
    set(c.st, 'beat_drain');
    c.refresh();
    await c.say('It goes down itself, with a long rude noise. The board in the Old Harbor will pay for this.');
  },
  taxman: async (c) => {
    await c.say('A brass engine stands in the yard, clicking. A roll of paper comes out of it, with your names at the top.');
    if (!(await c.ask('Dispute the bill?'))) return;
    if ((await c.battle('taxman')) !== 'win') return;
    set(c.st, 'beat_taxman');
    c.refresh();
    await c.say('It prints one last line: "ERROR IN YOUR FAVOR." The board in the Old Harbor will pay for this.');
  },

  // ------------------------------------------------------------------ Meridian House
  engine: async (c) => {
    if (!has(c.st, 'saw_engine')) {
      set(c.st, 'saw_engine');
      await c.say('It fills the whole end of the room. Both of its hands are nailed to twelve, and it is ticking, very slowly, against the nails.');
      await c.say('That\'s not telling the time. That\'s telling it off.', 'Teo');
      await c.say('Under it the floor is burned white, in a ring, except where the pillars stand.', undefined);
      await c.say('It strikes. Listen to it. It\'s counting something, and it isn\'t hours.', 'Smudge');
    }
    if (!(await c.ask('Stop the One Clock?'))) return;
    if ((await c.battle('engine')) !== 'win') return;
    set(c.st, 'beat_engine');
    c.flash(0xfff4c0);
    c.refresh();
    await c.say('The nails fly out. For one moment both hands go around and around like a dog let off a leash, and then it stops, and it is only a clock, and it is ten to four.');
    await c.say('All through the building, one after another, lids are coming off jars.');
  },
  meridianArrive: async (c) => {
    set(c.st, 'saw_meridian');
    await c.say('This is as far as I ever got. They gave me a glass of water, over there.', 'Juno');
    await c.say('Can you hear that? One clock. Very slow. It sounds like someone being told off.', 'Teo');
  },
  jars: (c) => by(c, undefined, [['beat_engine', 'Empty jars, with their lids off.']], 'Shelves and shelves of glass jars. In each one something small and dark is going around and around. The labels are very neat.'),
  ledger: (c) => c.say('"Declared this noon: umbrellas, 6. Curtains, 14. Shadows, 9. Lullabies, 1."'),
  clerk: (c) => by(c, 'Clerk', [
    ['beat_engine', 'I opened them. I opened all of them. I don\'t know what I\'m going to write down.'],
  ], 'Do you have an appointment? No? Nobody ever does. I\'ve been waiting a year to say this to someone: the shutters are on levers, the levers are in the wrong rooms, and I have been stuck here since lunch.'),
  ysolt: async (c) => {
    if (!has(c.st, 'beat_engine')) return c.say('Teo? You should be in the cellar! Mind the great hand, boy, mind it when it gets to twelve! It only sees what\'s lit!', 'Ysolt');
    await c.say('You\'ve let my clocks run down, I suppose.', 'Ysolt');
    await c.say('No, Master. I kept them all. I kept every day.', 'Teo');
    await c.say('...Did you. Did you, now. Come here.', 'Ysolt');
    await c.say('It takes some time. It is the first time in four hundred and twelve days that anyone in the room has minded how much.');
    await c.say('It wasn\'t a clock at all, that thing. It was a nail. The sun is held up there by three long threads, tied down at three towers, and this only kept the count of them. One tower on the Glass Flats. One in the Tall Orchard. One down in the Undershade.', 'Ysolt');
    await c.say('And if somebody untied them?', 'Maris');
    c.shake();
    c.music('noonGold');
    await c.say('Then it would get dark.', 'The Bells');
    await c.say('Every bell in the city has spoken at once, very softly, in a woman\'s voice.');
    await c.say('Good noon. I am Halcyon. Please don\'t be frightened, I\'m only talking. Captain Aurel says you were very rude to him. I expect it did him good.', 'Halcyon');
    await c.say('You\'ve got people in JARS.', 'Juno');
    await c.say('I did. I was told they were comfortable. From now on I\'ll ask better questions. You see, I do listen, Juno.', 'Halcyon');
    await c.say('She knows my name.', 'Juno');
    await c.say('I know all your names. You came to ask me to let the sun go down. Everyone who asks me that is too young to have seen the last time it didn\'t come up.', 'Halcyon');
    await c.say('So I won\'t stop you. Go and see my towers. See what is living under them, and what it was before. Then come and have dinner with me, and tell me honestly if you would still do it.', 'Halcyon');
    await c.say('The bells stop. Far below, in the square, a lot of people are looking up.');
    await c.say('...I was all ready to hate her.', 'Maris');
    await c.fadeOut(700);
    set(c.st, 'ch3_done');
    for (const p of c.st.party) rest(p);
    await c.warp('oldharbour', 13, 17, 'right', 'ch3End');
  },
  ch3End: async (c) => {
    await c.say('They come down through the open gate all that afternoon: a hundred small shadows, holding hands in pairs, and Master Ysolt at the front with a lantern that is not lit.');
    await c.say('Three towers. I\'ve got charts for the Flats and the Orchard. The Undershade isn\'t on any chart. There\'s just a blank space, and the word "no".', 'Bram');
    await c.say('I\'d like to put a question to all of you. She said "would you still do it". What if we wouldn\'t?', 'Teo');
    await c.say('Then at least we\'ll have gone and looked. That\'s more than anyone else did.', 'Maris');
    await c.say('Sit down, all of you. If you\'re going to walk around out there, you\'ll need to know how to use the light, and not just hide from it. I\'ve been locked in a room with it for a year. We\'ve come to an understanding.', 'Ysolt');
    await teach(c, 'sunwright', 'Ysolt');
    c.sfx('inn');
    await c.say('End of chapter 3. A salt cart stands by the harbor gate, ready for the road. The harbor still has room for repairs, and the board has work.');
  },
  ysoltHome: (c) => c.say('Fourteen of these are slow, and one is a barometer. He\'s done very well. Don\'t tell him.', 'Ysolt'),
};

export const BOUNTIES: Bounty[] = [
  { take: 'b_drain', beat: 'beat_drain', paid: 'paid_drain', name: 'The Drain', notice: 'THE DRAIN. In the far tank of the second cistern. We thought it was a drain. It bites, and whatever it takes out of you, it keeps, and looks the better for it.', gold: 450, glass: 3 },
  { take: 'b_taxman', beat: 'beat_taxman', paid: 'paid_taxman', name: 'The Collector', notice: 'THE COLLECTOR. In the yard at the south-east of the city. An engine for taking what is owed. It takes your time as well as your money, and there is interest: the longer it stands there, the more you owe.', gold: 500, glass: 3, charm: 'receipt' },
];
