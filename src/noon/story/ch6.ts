/** Chapter 6. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { notice } from '../../data/notice';
import { has, rest, set } from '../rules/state';
import { by, charm, got, teach } from './ch1';
import { invite } from './invite';
import type { Ctx, Script } from './ctx';

const VOTES = ['vote_a', 'vote_b', 'vote_c'];
const votes = (c: Ctx) => VOTES.filter((v) => has(c.st, v)).length;
const HID = ['hid_a', 'hid_b', 'hid_c'];
const hidden = (c: Ctx) => 3 - HID.filter((v) => has(c.st, v)).length;
/** A stone in the bowl. The last one opens the way down. */
async function vote(c: Ctx, flag: string) {
  set(c.st, flag);
  c.sfx('chest');
  c.refresh();
  const n = votes(c);
  await c.say(n === 3 ? 'That is three white stones. Tarry will be waiting, in the middle of Ennelos.' : `That is ${n === 1 ? 'one white stone' : 'two white stones'} for the bowl. Three would do it.`);
}
const found = (flag: string, line: string) => async (c: Ctx) => {
  await c.say(line);
  await c.say('Found you.', 'Smudge');
  set(c.st, flag);
  c.sfx('chest');
  c.refresh();
  const n = hidden(c);
  await c.say(n ? `It runs home to Ennelos, as fast as a cloud over a field. ${n === 1 ? 'One is' : 'Two are'} still hiding.` : 'It runs home to Ennelos. That is all three of them. Miss Umber will want to know.');
};

export const CH6: Record<string, Script> = {
  // ------------------------------------------------------------------ the way down
  underDown: async (c) => {
    if (!has(c.st, 'ch6_start')) {
      if (has(c.st, 'pen_done')) await c.say('There you are, dears. I\'ve walked all the way from the harbor. It\'s so much easier, now that there are shadows to walk on.', 'Penumbra');
      else {
        await c.say('Somebody is standing just where the shade begins. She hasn\'t got anybody attached.');
        await c.say(has(c.st, 'pen_met') ? 'There you are, dears. I couldn\'t go on lying in that cave and being frightened. I\'ve walked all the way. It\'s so much easier, now that there are shadows to walk on.' : 'Don\'t be alarmed, dears. I\'m Penumbra. I washed up on your side of the sea, with a lot of others, and I\'ve walked all the way back. It\'s so much easier, now that there are shadows to walk on.', 'Penumbra');
      }
      await c.say('The Grandfather\'s shadow lies right across the orchard, as long as a street. This is the end of it. The ground here is a different color from the rest.');
      await c.say('You wanted the third tower. It\'s in the Undershade. That\'s where the rest of us went.', 'Penumbra');
      await c.say(has(c.st, 'pen_done') ? 'The rest? There were forty-one of you.' : 'How many of you ARE there?', 'Maris');
      await c.say('Forty-one that washed up on YOUR side of the sea. Dear, there\'s a whole city.', 'Penumbra');
      await c.say('...', 'Smudge');
      await c.say('How do we get down?', 'Juno');
      await c.say('How does anybody? You find a long enough shadow, and you go to the end of it, and you don\'t stop.', 'Penumbra');
    }
    if (!(await c.ask('Go down to the Undershade?', 'Penumbra'))) return c.say('It isn\'t going anywhere. It\'s only getting longer.', 'Penumbra');
    set(c.st, 'ch6_start');
    return c.warp('under', 26, 40, 'up');
  },
  underUp: async (c) => {
    if (!(await c.ask('Back up to the orchard, dears? Mind the last step. It\'s the ground.', 'Penumbra'))) return;
    return c.warp('orchard', 28, 41, 'left');
  },
  underArrive: async (c) => {
    set(c.st, 'saw_under');
    await c.say('It is like walking down into cold tea. Then it is under you, and you are standing in it, and it is a country.');
    await c.say('Great pale mushrooms, as tall as elms. Black pools without a ripple. A light that comes from no particular place, the blue of the inside of a shell.');
    await c.say('Which way is up?', 'Teo');
    await c.say('It hasn\'t really got one. This is what\'s behind everything. When the noon came down, this is where the dark went, to get out of its way.', 'Penumbra');
    await c.say('I can hear everybody\'s feet. I can hear them all walking about, up there, over our heads.', 'Smudge');
    await c.say('Are you all right?', 'Maris');
    await c.say('I\'m the same color as the ground. I\'ve never been anywhere where I MATCHED.', 'Smudge');
  },
  underSign: (c) => c.say('The sign has no board. Its shadow does. It says: "WEST: ENNELOS. EAST: THE STILL WATER. NORTH: NO."'),
  fisher6: (c) => by(c, 'Fisher', [
    ['ch6_done', 'He\'s started fishing in the evenings again, him upstairs. So I go up for that. Then I come back down and tell the fish about it.'],
  ], 'I\'m the shadow of a man who fishes off the harbor wall. He\'s never caught anything. I\'ve caught nine. They\'re only the shadows of fish, but it\'s the principle.'),
  doorshade: async (c) => {
    if (has(c.st, 'ch6_done')) return c.say('I went up to have a look. He was asleep on the doorstep, with his mouth open. He looked so tired. I lay down flat, so that he\'d be more comfortable.', 'Doorkeeper');
    if (has(c.st, 'nadir_open')) return c.say('Tarry says you may. So you may. It\'s not locked. It never was. It\'s only that nobody ever came OUT.', 'Doorkeeper');
    await c.say('No. I\'m sorry. I\'m the shadow of the guard on the door of Meridian House, and I know just how this goes. Nobody goes in without a guard.', 'Doorkeeper');
    await c.say('I\'m a guard.', 'Juno');
    await c.say('...It isn\'t meant to work a second time. No. You go and ask in Ennelos.', 'Doorkeeper');
  },
  nadirShut: (c) => by(c, 'Maris', [
    ['met_ennelos', 'Three white stones. We said that we\'d ask, so we\'ll ask.'],
  ], 'Somebody lives down here. I\'d like to know who, before we go pulling at things.'),

  // ------------------------------------------------------------------ Ennelos
  ennelosArrive: async (c) => {
    set(c.st, 'saw_ennelos');
    await c.say('A square, and a wide street, and houses with pointed roofs. You know this street. The hat shop ought to be on the other side.');
    await c.say('It\'s Solenne. It\'s Solenne, the wrong way round.', 'Teo');
    await c.say('There are lamps lit in the windows, and people going in and out with baskets. None of them are quite as thick as they should be. One by one they notice you, and stop.');
    await c.say('They aren\'t looking at us.', 'Juno');
    await c.say('They are looking at Smudge. An old one takes his hat off.');
    await c.say('Hello. Have I got something on me?', 'Smudge');
    await c.say('Nobody says anything. In the middle of the square is a plinth, for a statue. The statue isn\'t on it. She is sitting on the step.');
  },
  tarry: async (c) => {
    const { st } = c;
    if (await invite(c, 'tarry')) return;
    if (has(st, 'chair_done')) {
      if (has(st, 'chair_thanks')) return c.say('I go up at nine, and I sit. Children climb on me. At night I come home, and I sit HERE, for a change.', 'Tarry');
      await c.say('I was standing there, this morning, with my hands up. And I felt something against the backs of my knees.', 'Tarry');
      await c.say('She doesn\'t say anything for a while. It is hard to tell, with someone so dark, but you think that she is smiling.');
      await c.say('Tell your smith that it is exactly the right height. I\'ve made you one as well. It\'s only to put in a pocket.', 'Tarry');
      set(st, 'chair_thanks');
      await charm(c, 'sparechair');
      return got(c, 'seaglass', 3);
    }
    if (has(st, 'chair_quest')) return c.say('It doesn\'t have to be a grand one. I expect that a stool would do.', 'Tarry');
    if (has(st, 'ch6_done')) {
      await c.say(has(st, 'ch7_done') ? 'We did have a week of it. We all went up, every evening, for an hour. The fruit seller\'s shadow lay on the peaches, and they got SWEETER. He\'s been unbearable.' : 'We went up. All of us, this evening, for an hour, to see. The fruit seller\'s shadow lay on the peaches, and they got SWEETER. He\'s been unbearable.', 'Tarry');
      await c.say('Did you?', 'Smudge');
      await c.say('I did my hour. It\'s only that she\'s made of stone, dear, mine is. She doesn\'t get tired, so she\'s never thought about it. Both hands up, from morning until night.', 'Tarry');
      await c.say('Somebody could move her.', 'Maris');
      await c.say('She\'s eleven tons. I\'ve looked into it. No. But I did wonder... if there was a chair behind her. If it was bronze, and it cast a good strong shadow. I could lean.', 'Tarry');
      if (!(await c.ask('It\'s a foolish thing to ask for. Would you see if anyone could make one?', 'Tarry'))) return;
      set(st, 'chair_quest');
      return c.say('Halla could. In the Old Harbour. She\'d do it just for the noise.', 'Juno');
    }
    if (has(st, 'nadir_open')) return c.say('Go on down, then. I\'ll follow you, when I can make myself. It\'s a great many stairs, and I\'ve only ever done standing.', 'Tarry');
    if (votes(c) === 3) return moot(c);
    if (has(st, 'met_ennelos')) return c.say(`${['No stones', 'One stone', 'Two stones'][votes(c)]} so far. Ask Second: he's by the east gate, not standing in front of anybody. Ask Miss Umber, by the school. And somebody ought to ask old Dwindle, if you can get to him. He's gone to live on the island in the Still Water, east of here.`, 'Tarry');
    await c.say('Do sit down. I always say it. You can\'t think how nice it is to be able to.', 'Tarry');
    await c.say('I\'m Tarry. I belong to the statue, in the square, upstairs. Fifteen years, with both hands in the air. Then one day it was noon, and I came off, and I put them DOWN.', 'Tarry');
    await c.say('You all came off at noon.', 'Maris');
    await c.say('Everyone in Solenne who had a shadow. There was a tug, and we were falling, and then we were here. It was dreadful, for about a week. And then somebody opened a shop.', 'Tarry');
    await c.say('That\'s the crier\'s shadow. He whispers. He says that it\'s such a relief. That\'s the sweeper\'s. She makes a mess. We\'d never been asked what we LIKED, you see.', 'Tarry');
    await c.say('We\'ve come to untie the third thread.', 'Teo');
    await c.say('I know, dear. It\'s been getting longer in here all week. And when the sun goes low, we\'ll go back on. Won\'t we? Every one of us, by the heels.', 'Tarry');
    await c.say('...I hadn\'t thought. I only thought about finding mine.', 'Smudge');
    await c.say('It isn\'t up to me. I\'m only the one who sits in the middle. We have a bowl. Black stones for no, and white for yes, and it\'s all been black. But there are three that the others listen to. If all three of them gave you a white one, I wouldn\'t stand in your way. I\'d much rather not stand at all.', 'Tarry');
    await c.say('Second, by the east gate. Miss Umber, by the school. And old Dwindle, out at the Still Water. Go and ask them. Nobody\'s ever asked us anything.', 'Tarry');
    set(st, 'met_ennelos');
    c.refresh();
  },

  // ------------------------------------------------------------------ the first stone
  second: async (c) => {
    const { st } = c;
    if (has(st, 'ch6_done')) return c.say('He was sitting on the steps, polishing. I came up behind him and I thought: I know something about you that you don\'t. I know you\'ve got a brave side. It\'s me.', 'Second');
    if (has(st, 'vote_a')) return c.say('I keep on standing in front of things. That gate. A cabbage. It gets easier.', 'Second');
    if (has(st, 'beat_snuffer')) {
      await c.say('The lamps are lit. All the way along the north road. I went out to look. I went FIRST.', 'Second');
      await c.say('How was it?', 'Juno');
      await c.say('Dreadful. I\'d like to do it again.', 'Second');
      await c.say('You know him. The one upstairs. You\'ve fought him. If I went back, do you think that he\'d ever let me go in front? Even once?', 'Second');
      await c.say('When the sun\'s behind him, you\'ll be in front of him all the way home. He won\'t have any say in it.', 'Juno');
      await c.say('...Every evening?', 'Second');
      await c.say('Every single evening.', 'Juno');
      await c.say('He thinks about it, and stands a little straighter, and holds something out to you. It is a small white stone. Then he takes off his coat, and holds that out as well.');
      await got(c, 'captaincoat');
      return vote(c, 'vote_a');
    }
    if (has(st, 'second_quest')) return c.say('It\'s up in the north-east corner, past the pools. You can\'t miss it. It\'s where you can\'t see anything.', 'Second');
    if (!has(st, 'met_ennelos')) return c.say('Oh! Sorry. Am I in your way? I\'ll go behind something.', 'Second');
    await c.say('He is the shadow of a tall man in armor. He is trying to stand behind a lamp post.');
    await c.say('I know that outline. You\'re Captain Aurel\'s.', 'Juno');
    await c.say('They call me Second. He always goes behind his men, and I always go behind him. I\'ve seen a great deal of backs.', 'Second');
    await c.say('You want a stone. They all think I\'m brave, because of the shape. I\'m not. There\'s a thing out there that\'s been putting out the lamps on the north road, one at a time. It leans over them. And everybody said "Second will see to it". And I said that I would. That was in the spring.', 'Second');
    if (!(await c.ask('If you got rid of it, I could go and light the lamps. I think I could do that part. Would you?', 'Second'))) return;
    set(st, 'second_quest');
    await c.say('It doesn\'t mind being hit. I\'ve watched people try. They creep up on it in the dark, and it doesn\'t so much as turn round.', 'Second');
  },
  snuffer: async (c) => {
    await c.say('It is as tall as a steeple, and it has a brass cone where its head should be. It is bending over a lamp, quite gently, as if it were going to tell it a secret.');
    if (!has(c.st, 'saw_snuffer')) {
      set(c.st, 'saw_snuffer');
      await c.say('It isn\'t even looking at us.', 'Teo');
      await c.say('It doesn\'t think much of the dark. It\'s in it all day long.', 'Smudge');
    }
    if (!(await c.ask('Tap it on the shoulder?'))) return;
    if ((await c.battle('snuffer')) !== 'win') return;
    set(c.st, 'beat_snuffer');
    c.refresh();
    await c.say('It folds up, joint after joint, into something the size of a walking stick, and goes out. All the way along the road, very faintly, you can smell smoke.');
    await c.say(has(c.st, 'second_quest') ? 'Second ought to hear about this.' : 'Somebody in Ennelos will be glad of that. The tall one, by the gate, keeps looking this way.', 'Maris');
  },

  // ------------------------------------------------------------------ the second stone
  umber: async (c) => {
    const { st } = c;
    if (has(st, 'ch6_done')) return c.say('They went up at six and were back at eight, and they were FILTHY. It seems that they\'d been trees. I\'ve set an essay on it.', 'Miss Umber');
    if (has(st, 'vote_b')) return c.say('Eleven, twelve, thirteen. All here. I count them every ten minutes. I expect I\'ll stop.', 'Miss Umber');
    if (has(st, 'hide_quest')) {
      if (hidden(c)) return c.say(`${hidden(c) === 1 ? 'One' : hidden(c) === 2 ? 'Two' : 'Three'} still out. One is fond of rocks, one always goes as far as there is to go, and one can't resist an island.`, 'Miss Umber');
      await c.say('All three of them are lined up against the wall. Miss Umber looks them over, one after another, and does something to the smallest one\'s collar.');
      await c.say('A year. You hid for a YEAR.', 'Miss Umber');
      await c.say('Nobody said "come out". You have to say it.', 'Small Shadow');
      await c.say('It\'s true. You do.', 'Teo');
      await c.say('...Yes. I suppose you do. I\'ve been thinking about that. We all came down here and hid, and it was a very good game, and nobody has ever said "come out, come out, it\'s time for tea".', 'Miss Umber');
      await c.say('I should like them to have a tea time. One can\'t have it without an evening. I\'ve tried.', 'Miss Umber');
      return vote(c, 'vote_b');
    }
    if (!has(st, 'met_ennelos')) return c.say('Thirteen on the register and ten in the room. If you see any small shadows, they are late.', 'Miss Umber');
    await c.say('I teach the children\'s shadows. Reading, and sums, and rabbits. If you\'ve come about the stone, I can\'t think about it now. I\'m three short.', 'Miss Umber');
    await c.say('They were playing hide and seek when it went bright. They came down here, and went on playing. They\'re very good at it. They\'ve been hidden ever since.', 'Miss Umber');
    await c.say('You couldn\'t find them?', 'Maris');
    await c.say('My dear, they are shadows. In the DARK.', 'Miss Umber');
    if (!(await c.ask('You brought one of us down with you. It might see what I can\'t. Would you look?', 'Miss Umber'))) return;
    set(st, 'hide_quest');
    c.refresh();
    await c.say('I\'m very good at this. I hid on a whole beach, once.', 'Smudge');
  },
  hiderA: found('hid_a', 'The shadow of this rock has got ears. When you look at it, it holds its breath.'),
  hiderB: found('hid_b', 'There is nothing behind this rock, in the last corner of the last field. The nothing has got the giggles.'),
  hiderC: found('hid_c', 'A small shadow is lying quite flat on the island, being a pool. It is the only pool here with elbows.'),
  hidersHome: (c) => by(c, 'Small Shadow', [
    ['ch6_done', 'I was a TREE! You just stand next to one and wait until it\'s late!'],
  ], 'Count to a hundred. No, count to a hundred PROPERLY.'),
  schoolbook: (c) => c.say('A copy book, in very small writing. "I must not be longer than Miss Umber. I must not be longer than Miss Umber. I must not be"'),

  // ------------------------------------------------------------------ the third stone
  stillArrive: async (c) => {
    set(c.st, 'saw_still');
    await c.say('Water, as flat and as black as a slate. There\'s an island out in the middle of it, with one lamp on it, and somebody sitting beside the lamp.');
    await c.say('It isn\'t deep. It isn\'t anything. Nothing\'s ever fallen in.', 'Smudge');
  },
  dwindle: async (c) => {
    const { st } = c;
    if (has(st, 'ch6_done')) return c.say('I went up last night. When it\'s dark you can\'t tell whose is whose. I was a whole hillside. I think that he\'d have liked it.', 'Dwindle');
    if (has(st, 'vote_c')) return c.say('I thought I\'d sit in the square, for a bit. It\'s a good square. He used to feed the birds in it, only the other way round.', 'Dwindle');
    if (!has(st, 'met_ennelos')) return c.say('I\'m waiting for somebody. He\'s late. It\'s all right. Go on.', 'Dwindle');
    await c.say('He is very thin. You can see the lamp straight through him. He is sitting the way an old man sits, with both hands on a stick, but there isn\'t a stick.');
    await c.say('You\'ll be after a stone. They sent somebody last month, as well. I hadn\'t made up my mind.', 'Dwindle');
    await c.say('About the evening?', 'Maris');
    await c.say('About whether it\'s any of my business. The rest of them have got somebody to go back to. They grumble, but they have. Mine died.', 'Dwindle');
    await c.say('...', 'Smudge');
    await c.say('It was in the winter before it all stopped. I went into the ground with him. I thought, well, that\'s that. And then it went bright, and I came off, the same as anybody. So here I am. I don\'t know what I\'m the shadow OF.', 'Dwindle');
    await c.say('Smudge sits down next to him. It takes a long time before anybody says anything.');
    await c.say('What did you do at night? Before?', 'Smudge');
    await c.say('How do you mean?', 'Dwindle');
    await c.say('When he put the lamp out and went to sleep. There wasn\'t any light. So he hadn\'t got a shadow. So where were you?', 'Smudge');
    await c.say('...', 'Dwindle');
    await c.say('I was out.', 'Dwindle');
    await c.say('He says it as if he had found it in a coat pocket.');
    await c.say('We were ALL out. That\'s what the night IS. It\'s everybody\'s shadow, let off. We used to go up over the roofs. We used to be so big that you couldn\'t see across. I\'d forgotten. How could I forget that?', 'Dwindle');
    await c.say('It\'s been noon for a very long time.', 'Smudge');
    await c.say('They think that she set us free. She didn\'t. She gave us the days off, and she took the nights. ...We were never only THEIRS. We did a day\'s work, and then we went home, and home was the whole sky.', 'Dwindle');
    await c.say('So it doesn\'t matter that he\'s gone. There\'s still the night. There\'s still room in it.', 'Smudge');
    await c.say('He looks at Smudge, then, properly, for the first time. He looks for quite a while. He seems about to say something else, and doesn\'t.');
    await c.say('You give them that. And you tell them what I said. I\'ll come and say it myself, if you\'ll give me an arm.', 'Dwindle');
    return vote(c, 'vote_c');
  },

  // ------------------------------------------------------------------ people about the place
  crier6: (c) => by(c, 'Crier\'s Shadow', [
    ['ch6_done', 'Hear ye, if you like. It\'s a quarter past seven, and it\'s very pretty. That\'s all.'],
    ['nadir_open', 'Hear ye. Only if it\'s convenient. It was three white ones.'],
  ], 'Hear ye. ...Sorry. Was that too loud?'),
  fruit6: (c) => by(c, 'Fruit Seller\'s Shadow', [
    ['ch6_done', 'Ripe! All it needed was somebody to lie down next to them and be patient!'],
  ], 'Shadows of peaches. They don\'t taste of anything, but they\'re very cooling, and you can carry a hundred.'),
  sweep6: (c) => by(c, 'Sweeper\'s Shadow', [
    ['ch6_done', 'She\'s got ONE leaf up there, and she\'s frightened to touch it. I\'ve got two bags of them. I\'ll take her some.'],
  ], 'I drop things. Paper, mostly. I drop one, and I walk away from it. You can\'t think what it does for me.'),
  catShade: (c) => c.say('Ssh. There\'s a cat\'s shadow here somewhere, and it\'s asleep. The cat isn\'t. The cat\'s been awake for a year. It\'s a very cross cat.', 'Little Shadow'),
  lady6: (c) => by(c, 'Lady\'s Shadow', [
    ['ch6_done', 'She yawned. In COMPANY. I was so proud of her.'],
  ], 'She stands up straight all day long, and I lie on the floor. We were neither of us consulted. I must say, I think that I got the better half of it.'),
  shutHouse: (c) => c.say('Nobody is in. There is a note on the door: "Gone to look at the ceiling."'),
  ennWell: (c) => c.say('You look down it, and see the sky: a very small round piece, a long way below, and blue.'),
  store6: async (c) => {
    if (!has(c.st, 'saw_store6')) {
      set(c.st, 'saw_store6');
      await c.say('Everything in here is only half there. So it\'s half price. Then I doubled the prices, so as to make a living.', 'Shopkeeper');
    }
    await c.shop('ennelos');
  },

  // ------------------------------------------------------------------ the board
  board6: async (c) => {
    const { st } = c;
    for (const b of BOUNTIES) {
      if (!has(st, b.beat) || has(st, b.paid)) continue;
      set(st, b.paid);
      st.gold += b.gold;
      c.sfx('chest');
      await c.say(`${b.name}: done! There is a hat under the board, and the hat is full. Received ${b.gold} gold.`);
      await got(c, 'seaglass', b.glass);
      if (b.charm) await charm(c, b.charm);
    }
    const open = BOUNTIES.filter((b) => !has(st, b.beat));
    if (!open.length) return c.say('The board says: "LOST: one glove. FOUND: the shadow of one glove." Somebody has drawn an arrow between them.');
    const r = await c.choose([...open.map((b) => notice(b.name, has(st, b.take) ? 'Taken' : 'New')), 'Leave it'], 'ENNELOS');
    const b = open[r];
    if (!b) return;
    await c.say(b.notice);
    if (has(st, b.take)) return;
    if (!(await c.ask(`${b.gold} gold, sea glass${b.charm ? ' and a charm' : ''}. Take it on?`))) return;
    set(st, b.take);
    c.refresh();
  },
  player6: async (c) => {
    const { st } = c;
    if (has(st, 'beat_play')) {
      if (st.callings.includes('understudy')) return c.say('We open tonight! We don\'t know when tonight is. But we open.', 'Player');
      await c.say('It bowed! Did you see? It bowed, and it went off on the PROPER side. A year I\'ve been trying to get it to do that.', 'Player');
      await c.say('You\'ve a gift, all of you. You\'ve been copied by the best. Let me show you how it\'s done.', 'Player');
      return teach(c, 'understudy', 'The Player');
    }
    if (has(st, 'b_play')) return c.say('It\'s up there now, being all of us at once. Don\'t show it anything that you wouldn\'t like to have done to you.', 'Player');
    return c.say('We can\'t rehearse. Something\'s got onto the stage, and it does everybody\'s part. There\'s a notice about it on the board, by the east road.', 'Player');
  },
  understudy: async (c) => {
    await c.say('It is wearing nine hats and has no face. When you step up onto the stage, so does it. When Maris lifts her chin, so does it.');
    if (!(await c.ask('Take the stage?'))) return;
    if ((await c.battle('understudy')) !== 'win') return;
    set(c.st, 'beat_play');
    c.refresh();
    await c.say('It stands quite still, with nobody left to be. Then it takes off all of its hats, one by one, and bows. The board in Ennelos will pay for this.');
  },
  inkwell: async (c) => {
    await c.say('Something has been knocked over here, and has not stopped spilling. The dark runs toward it across the floor, a little at a time, and doesn\'t come out again.');
    if (!(await c.ask('Go closer?'))) return;
    if ((await c.battle('inkwell')) !== 'win') return;
    set(c.st, 'beat_ink');
    c.refresh();
    await c.say('It dries. There is a full stop on the floor, about the size of a cart. The board in Ennelos will pay for this.');
  },

  // ------------------------------------------------------------------ the Nadir
  nadirArrive: async (c) => {
    set(c.st, 'saw_nadir');
    await c.say('The stairs go down. The walls go down. There are windows, and outside the windows there is sky, but it is under them.');
    await c.say('It\'s a tower. They\'ve only built it the other way. It\'s Meridian House\'s shadow.', 'Teo');
    await c.say('There\'s light on the floor and I can\'t see any lamps.', 'Juno');
    await c.say('The bright thread comes down through the middle of everything, and goes on, through a floor that seems to have another floor hanging underneath it.');
  },
  mirrorArrive: async (c) => {
    set(c.st, 'saw_mirror');
    await c.say('It is the same room. It is the same room, upside down, and you are standing on what you would have called the ceiling.');
    await c.say('The levers don\'t do anything. I pulled one, upstairs, and nothing moved.', 'Juno');
    await c.say('Something did, though. I heard it. It was under our feet.', 'Smudge');
    await c.say('...Oh, that\'s nice. That\'s very nice. It\'s one clock with two faces. You wind it from the back.', 'Teo');
  },
  sunshade: async (c) => {
    if (!has(c.st, 'saw_sunshade')) {
      set(c.st, 'saw_sunshade');
      await c.say('At the bottom of the tower there is a round black hole in the air, with a ring of cold fire about it. It turns, slowly, the wrong way.');
      await c.say('What is that? What casts a shadow like that?', 'Maris');
      await c.say('The sun hasn\'t got a shadow. That\'s the first thing you learn. It\'s the only thing there is that hasn\'t.', 'Smudge');
      await c.say('It has if you nail it down for long enough.', 'Juno');
      await c.say('My watch has stopped. No. It\'s going back. It ticks, and then the ticks go home again, last one first.', 'Teo');
    }
    if (!(await c.ask('Walk up to it?'))) return;
    if ((await c.battle('sunshade')) !== 'win') return;
    set(c.st, 'beat_sunshade');
    c.flash(0x8060ff);
    c.refresh();
    await c.say('The ring breaks. The black goes in, and in, to the size of a plate, and a coin, and a freckle, and then there is only the floor.');
    await c.say('Somebody is coming down the last of the stairs, one at a time, holding on to the wall.');
  },
  theKnot: async (c) => {
    if (!has(c.st, 'beat_sunshade')) return;
    await c.say('Four hundred and six stairs. I sat down on every one of them.', 'Tarry');
    await c.say('Where\'s the knot? There was a post, at the other two. There was something to untie it FROM.', 'Teo');
    await c.say('The thread comes down through the roof of the world, as thin as a hair and too bright to look at. It goes round and round on the floor, and it is tied, very tight, about a pair of footprints.');
    await c.say('They are small, and quite dark. There is nobody standing in them.');
    await c.say('I thought it might be you. When you came into the square I thought, that\'s my face. I\'ve had it carved over me for fifteen years. I ought to know the back of it.', 'Tarry');
    await c.say('What do you mean?', 'Smudge');
    await c.say('I\'m only the shadow of a stone that looks like her, dear.', 'Tarry');
    await c.say('Nobody moves. Then Smudge goes across the floor, very slowly, the way you would go up to a horse, and puts one foot in one footprint, and the other foot in the other.');
    await c.say('They fit.');
    c.shake();
    c.music(null);
    await c.say('The edges of Smudge go up, and up, like ink climbing a page, until there is a tall woman\'s shadow on the wall of the tower, with both hands lifted, as if she were stopping a door from closing.');
    await c.say('Smudge. ...Smudge?', 'Maris');
    await c.say('I had a person. It got so bright that there was nowhere for me to be. I looked up, and there was only sea.', 'Smudge');
    await c.say('It was HER. I\'m the Empress\'s. I\'m Halcyon\'s shadow.', 'Smudge');
    await c.say('And from a long way up, not out of any bell, but quite close by, as if she were kneeling down to look under a bed:');
    await c.say('...There you are.', 'Halcyon');
    await c.say('You have to stand under it, to tie it. Right under, with no shadow at all. I had one. So I asked them for the scissors.', 'Halcyon');
    await c.say('It hurt.', 'Smudge');
    await c.say('Yes. It hurt me as well. I look down, you know, every noon. It\'s the one place that you ought to be. I\'ve looked four hundred and thirty times.', 'Halcyon');
    await c.say('You could have LOOKED for me.', 'Smudge');
    await c.say('I was holding up the sun.', 'Halcyon');
    await c.say('Nobody can think of anything to say to that. The thread hums.');
    await c.say('I can\'t undo that one. I tied it so that I couldn\'t. There is only one pair of hands that it knows, besides mine. If you like, you can leave it, Smudge. I would never ask you to come back. That\'s a good name. Who gave you that?', 'Halcyon');
    await c.say('Maris did.', 'Smudge');
    await c.say('Whatever you do, it\'s all right. You don\'t have to be anybody\'s.', 'Maris');
    await c.say('I know. I worked it out. You do a day\'s work, and then you go home, and home\'s the whole sky.', 'Smudge');
    await c.say('She hasn\'t had a night off either. She\'s so TIRED, Maris. I can feel it from here. I\'m the only one who could.', 'Smudge');
    await c.say('The tall shadow bends down. It takes one end of the knot in each hand.');
    await c.fadeOut(1000);
    c.shake();
    await c.say('It comes undone like a lace, on a shoe that you have been wanting to take off all day.');
    set(c.st, 'thread_3');
    set(c.st, 'ch6_done');
    for (const p of c.st.party) rest(p);
    await c.warp('orchard', 26, 41, 'left', 'ch6End');
  },
  ch6End: async (c) => {
    await c.say('You come up at the end of a very long shadow, and there isn\'t any gold left in the light. It\'s red. It lies along the ground, and every blade of grass has a stripe behind it as long as a road.');
    await c.say('All over the orchard, down the road, and away across the Flats toward Solenne, dark shapes are coming up out of the ground. They stretch, and look about, and go to find somebody\'s heels.');
    await c.say('Quarter past seven.', 'Teo');
    await c.say('It\'s right on the edge. It\'s sitting on the edge of the sea. Why doesn\'t it go in?', 'Juno');
    await c.say('We\'ve untied all three of them. There isn\'t anything left holding it up.', 'Maris');
    await c.say('Yes there is.', 'Smudge');
    await c.say('Smudge is small again, and back to the usual shape, and is looking west, with one hand held up a little, as if it had gone to sleep.');
    await c.say('She\'s doing it by hand.', 'Smudge');
    await c.say('Then every bell in the empire speaks, not loudly. There is a noise behind it, like somebody breathing very carefully.');
    await c.say('I did promise you dinner. I think that you had better come now. I should so like not to be on my own.', 'Halcyon');
    await c.say('End of chapter 6. A carriage is waiting on the orchard road. Penumbra will take you up and down whenever you like, Ennelos still has a board, and Tarry has something that she would like to ask.');
  },
};
async function moot(c: Ctx) {
  const { st } = c;
  await c.say('Smudge puts the three white stones into the bowl, one after another. It\'s very quiet in the square. A great many people have come out to not make any noise.');
  await c.say('I\'m no good at this. I only know one thing, and Dwindle had to help me to remember it.', 'Smudge');
  await c.say('We think that she let us go. But we used to go every night. We\'d do our day, and lie about on the grass, and be tall at tea time, and then it would get dark, and we\'d be OFF. All of us together, over the roofs. You remember. You must.', 'Smudge');
  await c.say('It isn\'t going back to being somebody\'s feet. It\'s getting the sky back.', 'Smudge');
  await c.say('For a while nothing happens. Then somebody at the back, very softly, says "I was a harbor, once". And someone else says "I was all of Tanner Street". And then everybody is talking.');
  await c.say('There\'s the sound of a stone going into the bowl. And then another. It goes on for some time, like rain. They\'re white.');
  await c.say('Well. I shall miss sitting down. ...No, never mind that, dear. It was a very good speech. The way is open.', 'Tarry');
  await c.say('She looks as if she would like to say something more. She is looking at Smudge\'s hands.');
  set(st, 'nadir_open');
  c.refresh();
}

interface Bounty { take: string; beat: string; paid: string; name: string; notice: string; gold: number; glass: number; charm?: string }
/** Notices say what a thing does, never what to do about it. */
export const BOUNTIES: Bounty[] = [
  { take: 'b_play', beat: 'beat_play', paid: 'paid_play', name: 'The Understudy', notice: 'THE UNDERSTUDY. On the stage of the Playhouse. It watches, and then it does what you did. Our tenor sang at it, and it sang back. Our swordsman drew his sword. Our nurse bandaged it, out of pity, and it has been in the best of health ever since.', gold: 1400, glass: 4 },
  { take: 'b_ink', beat: 'beat_ink', paid: 'paid_ink', name: 'The Inkwell', notice: 'THE INKWELL. In the east hall of the Still Water. It drinks whatever is standing in the dark. Three spell casters have gone in after it. They came out quite well, but they can\'t remember any spells.', gold: 1500, glass: 4, charm: 'inkwell' },
];
