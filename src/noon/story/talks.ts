/**
 * Campfire talks: three for each pair of heroes. The first teaches the two of them a duet (data/skills.ts, `pair`), the second
 * lets them do it with somebody else's turn in between, the third lets them do it twice in a battle. SPOILERS: the owner is playing this without knowing the story.
 */
import { HEROES, type HeroId } from '../data/heroes';
import { SKILLS } from '../data/skills';
import { DUET_RULES, duetId, duetRank, has, set, type NoonState } from '../rules/state';
import type { Ctx } from './ctx';

type Line = [text: string, who?: HeroId];
export interface Talk { pair: [HeroId, HeroId]; rank: 1 | 2 | 3; title: string; from: string; lines: Line[]; /** the same talk, had after the ending */ late?: Line[] }

const talk = (a: HeroId, b: HeroId, rank: Talk['rank'], title: string, from: string, lines: Line[], late?: Line[]): Talk => ({ pair: [a, b], rank, title, from, lines, late });
/** What is said, which depends on whether what they are waiting for has already come. */
export const talkLines = (st: NoonState, t: Talk) => (t.late && has(st, 'ch10_done') ? t.late : t.lines);
const [M, J, T, S] = ['maris', 'juno', 'teo', 'smudge'] as HeroId[];

export const TALKS: Talk[] = [
  // ------------------------------------------------------------------ Maris and Smudge
  talk(M, S, 1, 'The Shape of a Dog', 'landed', [
    ['Maris holds up both hands to the fire, and hooks two of her fingers. On the ground behind her there is a dog.'],
    ['...Who is THAT?', S],
    ['It\'s only my hands. Grandad does a better one. His barks.', M],
    ['Smudge walks round the dog, very slowly, and looks at it from the other side.'],
    ['It hasn\'t got anybody in it.', S],
    ['No. It\'s a trick. It goes when I put my hands down.', M],
    ['Can you do a long thing? With a point? If you made the shape, and I got inside it...', S],
    ['She does him a spear. It takes her three tries. And then the spear gets up off the ground, and goes round the back of the woodpile, and knocks over the kettle from behind.'],
    ['Again!', M],
  ]),
  talk(M, S, 2, 'Navigator\'s Marks', 'thread_1', [
    ['How do you always know where we are?', S],
    ['I don\'t. I know where we WERE. Then I know how fast, and which way, and for how long. And I draw a line, and I say, well, then we must be about there.', M],
    ['What if you\'re wrong?', S],
    ['Then I\'m wrong by a bit, and at the next headland I put it right. You only get properly lost if you won\'t put the first mark down.', M],
    ['Smudge thinks about this for a while.'],
    ['The first thing that I remember is a wet cave, and you saying "hello?".', S],
    ['That\'s a good mark.', M],
    ['I\'ve been counting from there.', S],
  ]),
  talk(M, S, 3, 'The Other Side of the Fire', 'thread_3', [
    ['They have sat here for some time, and neither of them has said anything, and it has been very comfortable.'],
    ['When it\'s over there\'ll be evenings. And I shall have somewhere to go in them.', S],
    ['I know.', M],
    ['All of that sky. I\'ve wanted it for so long, and I didn\'t even know what it was. And now sometimes I think about it, and I think, yes, but who\'ll say "mind your head".', S],
    ['Maris puts another stick on the fire. It takes her longer than a stick ought to.'],
    ['You taught me to walk on nothing. I\'m not going to forget how, just because you\'re out. Shadows come home in the morning. That\'s the whole point of them.', M],
    ['Do they come home to the same place?', S],
    ['The good ones do.', M],
  ], [
    ['They have sat here for some time, and neither of them has said anything, and it has been very comfortable.'],
    ['I go out, now. In the evenings. I\'ve got somewhere to go.', S],
    ['I know. I leave the lamp in the window. Then I remember that it\'s no use to you, and I leave it there.', M],
    ['The first night, I got right up over the sea, and I was so big that I couldn\'t feel my feet. And I thought, it\'s wonderful. And who\'s going to say "mind your head".', S],
    ['Maris puts another stick on the fire. It takes her longer than a stick ought to.'],
    ['You taught me to walk on nothing. I\'m not going to forget how, just because you\'re out.', M],
    ['I do come home to the same place. Have you noticed? I could go anywhere.', S],
    ['I\'ve noticed. ...Mind your head.', M],
    ['There isn\'t anything over it. He ducks anyway.'],
  ]),
  // ------------------------------------------------------------------ Maris and Teo
  talk(M, T, 1, 'Two Kinds of Late', 'juno_joined', [
    ['Your almanac says that the sun rises at four minutes to six.', T],
    ['It does. At Port Wyn. In spring.', M],
    ['And over in Solenne? The same morning?', T],
    ['Nearly an hour before. It gets there first. So your noon\'s not our noon. If you know what time it is at home, and you can see what time it is where you are, then the difference tells you how far you\'ve come.', M],
    ['Teo has stopped winding the watch that he was winding.'],
    ['You use clocks to find out where things ARE?', T],
    ['You use them to find out when people had their lunch.', M],
    ['He takes out two watches, and sets one of them by her almanac, and gives it to her. They look at each other, over the fire, and count to three. They are exactly together.'],
    ['Oh, we can DO something with that.', M],
  ]),
  talk(M, T, 2, 'The One That\'s Wrong', 'thread_2', [
    ['Teo has laid out all of his watches on a cloth. He is listening to them one at a time.'],
    ['That one\'s eleven minutes fast.', M],
    ['I know. I don\'t touch that one.', T],
    ['Why not?', M],
    ['It was the first that I ever put back together. Master Ysolt said, "Well, it goes", and I was so proud that I couldn\'t eat. Then I heard her, that night, get up and come down and listen to it. And she laughed. And she left it wrong.', T],
    ['Maris leans over, and listens to it too.'],
    ['Grandad sails half a point off from what I tell him. He thinks that I don\'t notice. He says that it\'s for the current.', M],
    ['Is there a current?', T],
    ['There\'s never a current.', M],
  ]),
  talk(M, T, 3, 'What Time It Is Now', 'saw_song', [
    ['I\'ve been asked what time it is by every single person that I\'ve ever met. It\'s how they say hello to me. And you never have.', T],
    ['I always want to. I thought that you might be sick of it.', M],
    ['I WAS sick of it. For four hundred days I was the only person who knew. It\'s a horrible thing to be the only one who knows. You\'d think that it would make you feel clever.', T],
    ['Four minutes late on Monday. Nine on Tuesday. I must have worked it out twenty times. I kept hoping that I\'d just got it wrong.', M],
    ['...Yes. That. Exactly that.', T],
    ['She holds out her hand, flat, over the fire. After a moment he puts the watch in it: the fast one.'],
    ['Look after it for me. Until there\'s a morning. I\'d like somebody else to know, as well.', T],
  ], [
    ['Nobody\'s asked me what time it is for a week. They look out of the window.', T],
    ['Do you mind?', M],
    ['I thought that I might. For four hundred days I was the only person who knew. It\'s a horrible thing to be the only one who knows. You\'d think that it would make you feel clever.', T],
    ['Four minutes late on Monday. Nine on Tuesday. I must have worked it out twenty times. I kept hoping that I\'d just got it wrong.', M],
    ['...Yes. That. Exactly that.', T],
    ['She holds out her hand, flat, over the fire. After a moment he puts a watch in it: the fast one.'],
    ['You have it. It\'s always been wrong. I\'d like to have somebody to be wrong with.', T],
  ]),
  // ------------------------------------------------------------------ Maris and Juno
  talk(M, J, 1, 'Boots', 'ch3_done', [
    ['Juno is doing something to her boots with a rag and a small tin. She has done one of them already. You could shave in it.'],
    ['You know that nobody\'s going to inspect them.', M],
    ['I know. That\'s what\'s so strange. I keep on listening for the footsteps.', J],
    ['Do you miss it?', M],
    ['I miss being told that I\'d done it right. ...You never look behind you, when you walk. I noticed that. It drives me up the wall. Anything could be there.', J],
    ['You\'re there.', M],
    ['Juno stops rubbing.'],
    ['...Well, then. If you\'re going to run at things, run at them on my left. I\'ll have my shield on that side. We\'ll hit it together, and it\'ll only see the one of us.', J],
  ]),
  talk(M, J, 2, 'A Different Post', 'saw_orchard', [
    ['Can I ask you something? When you took the helmet off. Did you know that you were going to?', M],
    ['No. I\'d been given an order. I had my mouth open to say "yes, sir".', J],
    ['And?', M],
    ['And there was that hand, held out, with the edges shaking. And I thought, I\'ve said "yes, sir" eleven times on those steps, and I\'ve never once asked what I was saying it TO.', J],
    ['I always think that you\'re so sure.', M],
    ['I stand up straight. People mix up the two. You do it too, you know. You put your chin out. I\'ve seen you do it to weather.', J],
    ['Maris tries not to put her chin out, and finds that it was out already.'],
  ]),
  talk(M, J, 3, 'Off Duty', 'dinner_done', [
    ['I sat down to dinner with the Empress of Solenne. I\'ve stood behind that door for four years. I know what every one of them has for breakfast. I\'d never seen the ROOM.', J],
    ['What did you think of it?', M],
    ['I thought that somebody should have been standing next to her. Not in front. Next to.', J],
    ['It\'s what I want to do. After. I don\'t know what you\'d call it. A guard who asks people if they\'re all right.', J],
    ['A friend?', M],
    ['Is that what that is? I thought that you had to apply.', J],
    ['Maris laughs so hard that she has to put down her cup. And after a moment Juno, who was quite serious, does too.'],
  ], [
    ['I sat down to dinner with the Empress of Solenne, that time. I\'d stood behind that door for four years. I knew what every one of them had for breakfast. I\'d never seen the ROOM.', J],
    ['What did you think of it?', M],
    ['I thought that somebody should have been standing next to her. Not in front. Next to.', J],
    ['So I\'ve been doing it. On my days off. I go up, and we sit on the step. I don\'t know what you\'d call it. A guard who asks people if they\'re all right.', J],
    ['A friend?', M],
    ['Is that what that is? I thought that you had to apply.', J],
    ['Maris laughs so hard that she has to put down her cup. And after a moment Juno, who was quite serious, does too.'],
  ]),
  // ------------------------------------------------------------------ Juno and Teo
  talk(J, T, 1, 'The Changing of the Guard', 'saw_flats', [
    ['Eight hours on, eight off, eight asleep. It was the only thing that anyone in the barracks still counted. We did it by how much our feet hurt.', J],
    ['And how did you know when it was time to change over?', T],
    ['You\'d hear the next one coming. Same boots, same step. And you\'d get such a feeling in your chest. You didn\'t even have to like them.', J],
    ['Teo gets up. He walks away from the fire, and turns round, and marches back. He is dreadful at it. He has got the wrong arm.'],
    ['You are relieved, Guard Juno.', T],
    ['She has stood up without meaning to. She has saluted.'],
    ['...Do that again. When one of them\'s about to fall over. Just walk up, and say that.', J],
  ]),
  talk(J, T, 2, 'The Cellar', 'met_ennelos', [
    ['I was in the cellar. When they came for her. I\'ve said that to a lot of people, now. I keep on thinking that if I say it enough then one of them will be angry with me.', T],
    ['Who was on the door?', J],
    ['Two guards. I only heard the boots.', T],
    ['Juno looks at the fire for a long time.'],
    ['It wasn\'t me. I looked it up in the roster, that same night. I had to know. I was on the east gate. It could just as well have been.', J],
    ['...What would you have done?', T],
    ['Then? I\'d have held the door open for her, and thought that I was being kind.', J],
    ['Neither of them says that it\'s all right. But he moves up, so that there is room on the log.'],
  ]),
  talk(J, T, 3, 'Lunch', 'met_moon', [
    ['What do you want to do first? When it\'s all ticking again?', T],
    ['Breakfast. A proper one. With the sun coming in sideways. And then to be hungry again, a few hours after, and have it be a different meal.', J],
    ['You\'ve thought about this.', T],
    ['I had a year of lunch, Teo. I\'ve got a LIST.', J],
    ['It turns out that she has. It is in her helmet. It goes on over the page. At the bottom it says "MIDNIGHT: something on toast, with somebody", and somebody has begun to write a name there, and rubbed it out.'],
    ['...I\'m generally up at midnight. There\'s a lot that needs winding.', T],
    ['I like toast.', J],
  ], [
    ['Did you do all of it? The list?', T],
    ['Breakfast. A proper one, with the sun coming in sideways. And then I was hungry again, a few hours after, and it was a DIFFERENT MEAL. I had to go and stand in the garden.', J],
    ['You\'d thought about that for some time.', T],
    ['I had a year of lunch, Teo. It goes on over the page.', J],
    ['It does. It is in her helmet. Nearly all of it has been crossed out. At the bottom it says "MIDNIGHT: something on toast, with somebody", and somebody has begun to write a name there, and rubbed it out, and written it in again.'],
    ['...I\'m generally up at midnight. There\'s a lot that needs winding.', T],
    ['I\'ll bring the toast.', J],
  ]),
  // ------------------------------------------------------------------ Juno and Smudge
  talk(J, S, 1, 'How to Loom', 'saw_flats', [
    ['Do me.', S],
    ['Do you what?', J],
    ['Stand there. Like you do. I\'ll do your shadow.', S],
    ['Juno stands up by the fire, with her feet apart. Smudge lies down at her heels, and stretches, and gets it wrong, and gets it right.'],
    ['You\'re so BIG. Is it always like this? I could look over a wall!', S],
    ['It\'s mostly the helmet.', J],
    ['Put your arm up. The one with the sword. Slowly. Now, I\'ll go a bit later than you. Whoever it is, they\'ll duck YOU.', S],
    ['She brings it down. And then, half a breath after that, it comes down again.'],
    ['That\'s not fair at all. I like it.', J],
  ]),
  talk(J, S, 2, 'Nothing to Declare', 'ch6_done', [
    ['You had a list. That first day, when your boat came up next to ours. I was under the bench.', S],
    ['I wrote down everything that I saw. It was my job.', J],
    ['You wrote down "nothing".', S],
    ['Juno doesn\'t say anything.'],
    ['You looked straight at me. For ages. And THEN you wrote "nothing".', S],
    ['It was a very bright day. There was only an inch of you. A person could easily have missed it.', J],
    ['Smudge lies back, with his arms behind his head, and looks extremely pleased.'],
    ['You were rotten at it. You were the worst guard in the whole of Solenne.', S],
    ['Thank you.', J],
  ]),
  talk(J, S, 3, 'Next to Her', 'ch7_done', [
    ['Do you think that she\'s frightened? Up there?', J],
    ['A bit. She\'s had a sleep, though. I can feel that. It\'s like when your foot stops hurting, and you hadn\'t noticed that it was.', S],
    ['Four years I stood outside her door. She used to say "good night" to it. To the DOOR. I wasn\'t allowed to answer.', J],
    ['What would you have said?', S],
    ['Good night, I expect.', J],
    ['She said it every night. I was there, on the other side, getting ready to go out. She always waited, for a second, after.', S],
    ['Juno gets up, and walks round the fire to where there is nothing to look at. When she comes back her voice is quite ordinary.'],
    ['Then we\'ll go and say it to her face.', J],
  ], [
    ['Is she all right, do you think? In the evenings? With a door of her own?', J],
    ['She leaves the curtains open. I went by. She was asleep, with her mouth open, and Tarry was asleep on the wall.', S],
    ['Four years I stood outside her door. She used to say "good night" to it. To the DOOR. I wasn\'t allowed to answer.', J],
    ['What would you have said?', S],
    ['Good night, I expect.', J],
    ['She said it every night. I was there, on the other side, getting ready to go out. She always waited, for a second, after.', S],
    ['Juno gets up, and walks round the fire to where there is nothing to look at. When she comes back her voice is quite ordinary.'],
    ['I said it to her last week. To her face. She went and had to find a handkerchief. So did I.', J],
  ]),
  // ------------------------------------------------------------------ Teo and Smudge
  talk(T, S, 1, 'A Clock with No Works', 'ch3_done', [
    ['Hold still.', T],
    ['Teo has pushed a stick into the ground, and is making Smudge lie down next to it. He puts a pebble by his head. He waits. Then he puts down another one.'],
    ['What am I doing?', S],
    ['You\'re telling the time. That is all that a clock is, really. We only put the wheels in for when it\'s cloudy. You\'re the first one that there ever was.', T],
    ['Nobody\'s ever said that I was the FIRST of anything.', S],
    ['What happens if you go round quicker? Right round, all twelve of them?', T],
    ['Smudge tries it. The pebbles go flying. Somewhere in the dark something yelps, and is suddenly very late for something.'],
    ['...Good grief. Don\'t ever do that in the shop.', T],
  ]),
  talk(T, S, 2, 'Quiet Ones', 'beat_sunshade', [
    ['It doesn\'t bother you that I don\'t talk much, does it?', T],
    ['You talk all the time. You say what o\'clock it is. You said "half past, near enough" to a cow.', S],
    ['That isn\'t talking. That\'s only what comes out.', T],
    ['It\'s nice. When it was dark, in the cisterns, I could hear you ticking. I could tell that somebody was there.', S],
    ['Teo takes out one of the watches, and stops it, and looks at it, and starts it again.'],
    ['I could make you one. A little one. You wouldn\'t have to wear it. You could just know that it was going.', T],
    ['Would it be right?', S],
    ['It would be yours. We could decide.', T],
  ]),
  talk(T, S, 3, 'Quarter to Eight', 'beat_dark', [
    ['It was quarter to eight for about a minute. I\'d waited so long for it. And do you know what I did? I looked at my WATCH.', T],
    ['I looked at everybody\'s feet. They all had somebody.', S],
    ['I shan\'t look at it next time.', T],
    ['Yes you will.', S],
    ['...Yes I will. But then I\'ll look up.', T],
    ['I\'ll do it with you. I\'ll be the hand, and you say the number. And we\'ll go round to eight, and we won\'t stop, and it\'ll just be night. Quite an ordinary one.', S],
    ['The fire has burned down to red. Teo says the number, very quietly, for practice.'],
  ], [
    ['It was quarter to eight yesterday. Did you see? It went straight through it. It didn\'t even slow down.', T],
    ['You were looking at your watch.', S],
    ['I was looking at my watch. And then I looked up.', T],
    ['I looked at everybody\'s feet. They went longer, and longer, and then they all let go. It\'s like when school comes out.', S],
    ['Shall we do it? You be the hand, and I\'ll say the number.', T],
    ['And we go round to eight, and we don\'t stop.', S],
    ['The fire has burned down to red. Teo says the number, out loud, and it is right.'],
  ]),
];

const key = (t: Talk) => `${duetId(...t.pair)}:${t.rank}`;
export const talkFlag = (t: Talk) => `talk:${key(t)}`;
/** What there is to talk about now: at most one for each pair, once both of them are here and the story has got that far. */
export const talksFor = (st: NoonState) => TALKS.filter((t) => t.pair.every((id) => st.party.some((h) => h.id === id)) && has(st, t.from) && t.rank === duetRank(st, ...t.pair) + 1);
export const talkName = (t: Talk) => `${HEROES[t.pair[0]].name} and ${HEROES[t.pair[1]].name}`;

export async function playTalk(c: Ctx, t: Talk) {
  for (const [text, who] of talkLines(c.st, t)) await c.say(text, who && HEROES[who].name);
  set(c.st, talkFlag(t));
  c.sfx('levelup');
  const [a, b] = t.pair.map((id) => HEROES[id].name);
  const { name } = SKILLS[duetId(...t.pair)];
  if (t.rank === 1) {
    await c.say(`${a} and ${b} have learned a duet: ${name}! ${SKILLS[duetId(...t.pair)].desc}`);
    if (TALKS.filter((x) => has(c.st, talkFlag(x))).length === 1) await c.say('A duet is one move by two heroes. It can be done when the other one\'s turn comes right after, on the strip at the top, and it uses up both of those turns. Both of them pay its MP, and each pair can do theirs once in a battle. Wait is a good way to bring two turns together.');
  } else await c.say(`${name}: ${DUET_RULES[t.rank]}`);
}
