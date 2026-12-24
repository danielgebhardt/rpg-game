/** Chapter 1. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { CALLINGS, type CallingId } from '../data/callings';
import { CHARMS } from '../data/charms';
import { ITEMS } from '../data/items';
import { the } from '../menudata';
import { addItem, has, newHero, rest, set } from '../rules/state';
import { waitHere } from './ch10';
import { WAIT_HERE, type Ctx, type Script } from './ctx';
import { playTalk, talkName, talksFor } from './talks';

export const got = async (c: Ctx, id: string, n = 1) => {
  addItem(c.st, id, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? `${n} x ` : ''}${ITEMS[id].name}.`);
};
/** A charm, and what it does: there are few enough that each is worth a sentence. */
export const charm = async (c: Ctx, id: string) => {
  const first = !Object.keys(c.st.charms).length;
  c.st.charms[id] = 1;
  c.sfx('chest');
  await c.say(`Received ${the(CHARMS[id].name)}. ${CHARMS[id].rule(CHARMS[id].power[0])}`);
  if (first) await c.say('It is a charm. Each hero can carry one: choose who under Charms in the menu. Sea glass makes a charm stronger, at a campfire.');
};
export const teach = async (c: Ctx, id: CallingId, from: string) => {
  if (c.st.callings.includes(id)) return;
  c.st.callings.push(id);
  c.sfx('levelup');
  await c.say(`${from} has taught you the ${CALLINGS[id].name} calling. You can switch to it at any campfire.`);
};
/** Different lines as the chapter goes on: the first whose flag is set speaks. */
export const by = (c: Ctx, who: string | undefined, lines: [string, string][], otherwise: string) => c.say(lines.find(([f]) => has(c.st, f))?.[1] ?? otherwise, who);

/** Rafe's coffee, from Pim, wherever that is by now. Says whether that was what the visit was about. */
export async function pimCoffee(c: Ctx): Promise<boolean> {
  const { st } = c;
  if (!has(st, 'rafe_asleep') || st.inv.coffee || has(st, 'letter_back')) return false;
  await c.say('Coffee to wake somebody who\'s been asleep for a year? Give me a minute. Stand back from the pot.', 'Pim');
  await got(c, 'coffee');
  return true;
}

export const CH1: Record<string, Script> = {
  intro: async (c) => {
    await c.say('It has been twenty years since the Long Night. In Port Wyn, people stopped being afraid of the dark a long time ago.');
    await c.say('This morning, though, the dark is in no hurry to leave.');
    await c.fadeIn(900);
    await c.say('Nine o\'clock, and the sky hasn\'t even turned gray yet.', 'Maris');
    await c.say('The clock\'s fast.', 'Bram');
    await c.say('All four of them, Grandad?', 'Maris');
    await c.say('They talk to each other. One gets an idea, and the others go along with it.', 'Bram');
    await c.say('I checked the almanac again. Sunrise was four minutes late on Monday, and nine minutes late on Tuesday. This morning it\'s two hours late, and there\'s still no sign of it.', 'Maris');
    await c.say('...', 'Bram');
    await c.say('I sailed by that almanac for fifty years. It was never off by so much as a minute. Take it to Tobin, up at the chapel. He rings the bell every hour. If something\'s wrong with the time, he\'ll have noticed.', 'Bram');
    await got(c, 'almanac');
    set(c.st, 'started');
    c.toast('Quests are in the menu');
  },
  bram: (c) => by(c, 'Bram', [
    ['smudge', 'Your friend is standing where my shadow goes. No, stay, stay. I wasn\'t using that spot.'],
    ['met_tobin', 'Orrin and I used to share a boat. He\'s the only man I know who says sorry to a lamp before he puts it out.'],
  ], 'The chapel\'s up the hill, the building with the big door. And take your boat hook. The gulls have been acting strange.'),
  bookshelf: (c) => c.say('"Tides, and How to Be Polite to Them." "The Wreck of the Sensible Decision." There is a gap where the almanac goes.'),
  mags: (c) => by(c, 'Mags', [
    ['ch1_done', 'I hung my washing out, and it dried! I stood there and watched the whole thing, like a show.'],
  ], 'I\'ve hung my washing out three days in a row, and every time I\'ve brought it in wet. You can\'t dry a shirt in the dark. I\'ve tried asking it nicely.'),
  boy: (c) => by(c, 'Pip', [
    ['smudge', 'Your shadow waved at me. Mine never waves at me.'],
  ], 'If morning doesn\'t come, there\'s no school. I asked. They said they would "look into it".'),
  dockhand: (c) => by(c, 'Dockhand', [
    ['ch1_done', 'The Second Helping needs a new mast before she goes anywhere. Bram says it\'ll take a few days. He said that about the last mast, too.'],
  ], 'Nobody\'s sailing. We steer by the morning sun, and this morning there isn\'t one.'),
  farmer: async (c) => {
    if (has(c.st, 'rooster_done')) return c.say('He crowed at breakfast, and he crowed at lunch. I think he\'s making up for lost time.', 'Hobb');
    if (has(c.st, 'got_rooster')) {
      await c.say('Admiral! Where has he been?', 'Hobb');
      await c.say(has(c.st, 'ch10_done') ? 'On the headland, looking east. He wouldn\'t take his eyes off it.' : 'On the headland, looking east. He didn\'t look happy about it.', 'Maris');
      await c.say('That\'s his trouble: he\'s proud. He won\'t crow for a sunrise he can\'t see. Here, my wife made this for our roof, but I\'d like you to have it.', 'Hobb');
      addItem(c.st, 'rooster', -1);
      set(c.st, 'rooster_done');
      return charm(c, 'tinrooster');
    }
    await c.say('You haven\'t seen a rooster, have you? Big fellow. His name\'s Admiral. Not that he comes when you call him.', 'Hobb');
    await c.say(has(c.st, 'ch10_done') ? 'He crowed all through the first morning, from the roof of the harbor office. Then he walked out. North, toward the headland. I think he wants a sunrise all to himself. All I found was one feather, and it looked very pleased with itself.' : 'He gave up crowing on Tuesday, and on Wednesday he walked out. North, toward the headland. All I found was one feather, and even that looked disappointed.', 'Hobb');
    set(c.st, 'rooster_quest');
  },
  admiral: async (c) => {
    await c.say(has(c.st, 'ch10_done') ? 'A rooster stands at the edge of the grass, keeping an eye on the sun. He has crowed at it. He would like it to know he can do it again.' : 'A rooster stands at the edge of the grass, staring at where the sun ought to be.');
    if (!(await c.ask('Pick him up?'))) return;
    set(c.st, 'got_rooster');
    set(c.st, 'rooster_quest');
    c.refresh();
    await got(c, 'rooster');
  },
  watch: (c) => by(c, 'Watch', [
    ['ch1_done', 'The road\'s quieter. The gulls are back to just stealing people\'s lunch.'],
    ['met_tobin', 'The road\'s open, but be careful. You can see what\'s out there before it sees you, so use that. Sneak up from behind, and you\'ll get the first move.'],
  ], 'This road goes up to the headland. I can\'t let you go there in the dark unless somebody sensible says it\'s all right. Somebody like Tobin.'),
  notYet: async (c) => {
    await c.say('I should see Tobin first. He\'s in the chapel, west of here. It\'s the building with the big door.', 'Maris');
    await c.warp('portwyn', 22, 3, 'down');
  },
  lockedHouse: (c) => c.say('The shutters are closed, and somebody is snoring. As far as they know, it\'s still the middle of the night.'),
  well: (c) => c.say('You can see stars in the bottom of it, at half past nine in the morning.'),
  nell: async (c) => {
    const { st } = c;
    if (has(st, 'pinch_done')) return c.say('I went and looked at the spot where that crab used to sit. It\'s a very good spot. I might sit there myself.', 'Nell');
    if (has(st, 'beat_oldpinch')) {
      await c.say('You beat Old Pinch? I\'ve left that crab alone for thirty years, and he has never once returned the favor.', 'Nell');
      set(st, 'pinch_done');
      st.gold += 120;
      c.sfx('chest');
      await c.say('Received 120 gold.');
      await got(c, 'crabplate');
      return got(c, 'seaglass', 2);
    }
    if (has(st, 'pinch_quest')) return c.say('He\'s on the east beach, probably asleep. When that big claw goes up, it\'s about to come down on somebody. I\'d take a friend.', 'Nell');
    await c.say('I\'d be out checking my crab pots, but Old Pinch has moved onto the east beach. He\'s a crab the size of a rowboat. I know, because he sat on mine.', 'Nell');
    await c.say(has(st, 'ch1_done') ? 'He used to come up for an hour before dawn, and then leave. Then the dark went on all morning, and he got used to it, and now he won\'t go.' : 'He used to come up for an hour before dawn, and then leave. But the sun won\'t come up, so he won\'t go.', 'Nell');
    if (!(await c.ask('Get rid of him, and I\'ll give you a hundred and twenty gold. What do you say?', 'Nell'))) return;
    set(st, 'pinch_quest');
    await c.say('Take a friend. He\'s strong, but he can only pinch one of you at a time.', 'Nell');
  },
  oldpinch: async (c) => {
    await c.say('A boulder on the sand opens one eye.');
    if (!(await c.ask('Wake Old Pinch?'))) return;
    if ((await c.battle('oldpinch')) !== 'win') return;
    set(c.st, 'beat_oldpinch');
    c.refresh();
    await c.say('The crab gives you a long look, takes off its smaller claw, sets it down on the sand, and walks into the sea.');
    await charm(c, 'pinchclaw');
  },
  tobin: async (c) => {
    const { st } = c;
    if (has(st, 'met_tobin')) {
      return by(c, 'Tobin', [
        ['ch1_done', 'I was ringing the bell this morning, and the sun came up right in the middle of it. Everyone clapped. I let them think it was me.'],
        ['smudge', 'Hello. I don\'t believe we\'ve met. ...No, there\'s no need to hide behind her. I\'ve met much stranger people than you, and one of them was a very good friend of mine.'],
      ], 'Go and see Orrin first, and worry after that. I\'ve tried it the other way around, and it doesn\'t help.');
    }
    await c.say('Maris! I rang the seven o\'clock bell, and nobody came. Then I looked out the window and saw how dark it was. I wouldn\'t have come either.', 'Tobin');
    await c.say('Grandad told me to show you this.', 'Maris');
    await c.say('...So it isn\'t my bell that\'s wrong. The sun is late, and it\'s getting later. It isn\'t like the last time, though. I remember the last time. That was like a door slamming. This is like somebody closing one very slowly, and hoping we won\'t notice.', 'Tobin');
    await c.say('Orrin keeps the lighthouse up on the headland. Not the old one out in the bay, there\'s nobody in that but fish. He has written down every sunrise, to the minute, for thirty years. He sends me his log every Wednesday, and this Wednesday he didn\'t.', 'Tobin');
    await c.say('Would you go and check on him? I\'d come along, but without the bell, nobody would know what time it is at all.', 'Tobin');
    set(st, 'met_tobin');
    await got(c, 'tonic', 3);
    await c.say('And let me teach you a little healing before you go. It isn\'t difficult. It\'s mostly knowing where to put your hands.', 'Tobin');
    await teach(c, 'cleric', 'Tobin');
  },
  ringer: async (c) => {
    if (has(c.st, 'clapper_done')) return c.say('Listen to her! That is a bell with something to say.', 'Idony');
    if (c.st.inv.clapper) {
      await c.say('That\'s the clapper from the old storm bell! It fell into the bay before I was born. Where was it?', 'Idony');
      await c.say('In a cave. A jellyfish was sitting on it.', 'Maris');
      await c.say('Then it has learned to be patient, and so must you. A bellringer doesn\'t play the tune, you know. She only decides who goes next.', 'Idony');
      addItem(c.st, 'clapper', -1);
      set(c.st, 'clapper_done');
      await charm(c, 'copperbell');
      return teach(c, 'bellringer', 'Idony');
    }
    set(c.st, 'clapper_quest');
    await c.say('We have two bells, but only one of them rings. The storm bell lost its clapper in the bay, and it must have washed up somewhere under the headland. Tobin says you can\'t miss a sound you\'ve never heard. I do.', 'Idony');
  },
  store: async (c) => {
    if (!has(c.st, 'saw_store')) {
      set(c.st, 'saw_store');
      await c.say('The sign says "Open all night". I never meant a night this long!', 'Dunn');
    }
    await c.shop('portwyn');
  },
  baker: async (c) => {
    if (await pimCoffee(c)) return;
    await by(c, 'Pim', [['ch10_done', 'She had SECONDS. I\'ve written it over the oven. And look, there\'s a morning, and there\'s bread in it! I\'ll never complain about getting up again. Not until Tuesday.'], ['ch1_done', 'Bread at bread time! I cried in the dough. It\'s saltier, but people like it.']], 'I bake the bread for breakfast. I\'ve baked it three times today, and it still isn\'t morning.');
    if (!(await c.ask('A bed is 10 gold. Stay a while?', 'Pim'))) return;
    if (c.st.gold < 10) return c.say('Oh, love. Sit by the fire, then. We\'ll call it a gift.', 'Pim').then(() => sleep(c));
    c.st.gold -= 10;
    await sleep(c);
  },
  /** the bed, once Pim has gone to sea */
  guestMinds: async (c) => {
    await c.say(has(c.st, 'ch8_done') ? 'I came for one night. Now I know how to make BREAD.' : 'I came for one night. I\'ve been left in CHARGE.', 'Guest');
    if (!(await c.ask('It\'s 10 gold for a bed. It says so on the wall. Stay a while?', 'Guest'))) return;
    if (c.st.gold < 10) return c.say('Oh, never mind, then. I haven\'t paid, either.', 'Guest').then(() => sleep(c));
    c.st.gold -= 10;
    await sleep(c);
  },
  guest: (c) => c.say('I only paid for one night. But if the sun doesn\'t come up, it\'s still the same night, isn\'t it?', 'Guest'),

  headlandArrive: async (c) => {
    set(c.st, 'saw_headland');
    await c.say('The lighthouse is lit. It always is. But no lamp I know is that color.', 'Maris');
  },
  campfire: async (c) => {
    for (;;) {
      const talks = talksFor(c.st);
      const r = await c.camp(talks.map((t) => ({ name: talkName(t), title: t.title })));
      if (r === WAIT_HERE) return waitHere(c);
      if (r < 0) return;
      await playTalk(c, talks[r]);
    }
  },
  /** the door from outside, before it is unbarred */
  lightDoor: async (c) => {
    await c.say('The door is barred from the inside. A note is pinned to it with a fish hook.');
    await c.say('"Gone up to the lamp. Don\'t follow me. If the door is shut, it\'s because I shut it. Orrin."');
    if (!has(c.st, 'light_locked')) {
      set(c.st, 'light_locked');
      await c.say('Orrin goes crabbing in the caves in his slippers. He wouldn\'t walk all the way around by the road in slippers. There must be a back way in.', 'Maris');
      await c.say('The caves are on the west beach. I\'ll try there.', 'Maris');
    }
  },
  pool: (c) => c.say('The pool is deep and black, and it blocks the way. There is a ladder on the far side. The only thing that reaches across is the shadow of a pillar.'),
  smudgeMeet: async (c) => {
    await c.say('There is a shadow on the rock, but there is nobody here to cast it.');
    await c.say('Hello?', 'Maris');
    await c.say('Oh, good. You can see me. Are you using that lantern?', 'The shadow');
    await c.say('I... yes?', 'Maris');
    await c.say('Then could you stand a little to the left? Thank you. That\'s much better. Shadows go terribly thin when the light\'s in the wrong place.', 'The shadow');
    await c.say('You\'re a shadow. So where\'s the person you belong to?', 'Maris');
    await c.say('I\'ve lost them. I was somebody\'s shadow, joined on at the feet, like any other. Then everything went bright, so bright that there was no room for a shadow, and I came off. When I looked up, there was only sea.', 'The shadow');
    await c.say('Who were they? Don\'t you know their name?', 'Maris');
    await c.say('I never needed to know it. They were always right there.', 'The shadow');
    await c.say('...', 'Maris');
    await c.say('There\'s a lighthouse at the top of these caves and something\'s wrong with its light. I\'m going up to look. Come with me. The keeper knows all about light. Maybe he can help you find your person.', 'Maris');
    await c.say('I\'m Maris. What\'s your name? I can\'t keep calling you "you, on the wall".', 'Maris');
    await c.say('I don\'t think I have one. The sea called me something when I washed up, but it was mostly "shh". What do I look like?', 'The shadow');
    await c.say('Honestly? A smudge.', 'Maris');
    await c.say('Smudge. Oh, I like that. That sounds like someone.', 'Smudge');
    const m = c.st.party[0];
    const h = newHero('smudge', m.level, { mage: 20 });
    c.st.party.push(h);
    if (!c.st.callings.includes('mage')) c.st.callings.push('mage');
    set(c.st, 'smudge');
    for (const p of c.st.party) rest(p);
    c.refresh();
    c.sfx('levelup');
    await c.say('Smudge joined the party! Everyone feels rested.');
    await c.say('The pool stopped you? But there\'s a perfectly good shadow lying across it! We can walk on that. Hold on to me, and don\'t think about it too hard.', 'Smudge');
  },
  unbar: async (c) => {
    if (has(c.st, 'light_open')) return;
    if (!(await c.ask('Crates, a chair and a boat hook are holding the front door shut. Clear them away?'))) return;
    set(c.st, 'light_open');
    c.sfx('door');
    c.refresh();
    await c.say('There. Now we can use the front door.', 'Maris');
  },
  leverFirst: async (c) => {
    if (has(c.st, 'saw_lever')) return;
    set(c.st, 'saw_lever');
    await c.say('Overhead, a shutter swings across a window. Its shadow slides off one gap in the floor and settles over another.');
    await c.say('So the levers move the shadows, and we can walk on the shadows. I like this place.', 'Smudge');
  },
  log1: (c) => c.say('Orrin\'s log. "Mon. Sunrise 4 min late. Told nobody. Tue. 9 min late. Checked the clock. Checked the other clock. Wed. Did not check the clocks."'),
  log2: (c) => c.say('Orrin\'s log. "My light shines out to sea, so that ships can follow it in. Last night something else followed it in. It is very fond of the lamp. I have moved my bed downstairs."'),
  lamp: (c) => has(c.st, 'beat_wickmoth') ? c.say('Just a lamp again. It looks relieved.') : c.say('Too bright to look at.'),
  wickmoth: async (c) => {
    const again = has(c.st, 'saw_wickmoth');
    if (!again) {
      set(c.st, 'saw_wickmoth');
      await c.say('An enormous moth is circling the lamp, around and around. Its wings are like church windows, and they are burning a little at the edges.');
      await c.say('Maris? I know that light on its wings. It isn\'t from the lamp. It\'s the bright light I told you about, from before the sea.', 'Smudge');
      await c.say('Is it going to hurt us?', 'Maris');
      await c.say('It hasn\'t looked at me once. I came up the stairs right behind you, and it only looked at you.', 'Smudge');
    }
    if (!(await c.ask(again ? 'The Wickmoth is still circling. Step into the lamp room?' : 'Step into the lamp room?'))) return;
    if ((await c.battle('wickmoth')) !== 'win') return;
    set(c.st, 'beat_wickmoth');
    c.flash(0xfff4d0);
    c.refresh();
    await c.say('The moth folds up like a letter, and what is left of it is a pinch of warm ash.');
    await c.say('Is it gone? I\'ve been hiding in the oil closet since Wednesday. I don\'t recommend it.', 'Orrin');
  },
  orrin: async (c) => {
    if (has(c.st, 'ch1_done')) return c.say('6:41 this morning. I wrote it down twice.', 'Orrin');
    await c.say('There\'s nothing wrong with my lamp. Look here. This lens has thirty years of soot on it, and something has burned one clean line through it, straight as a ruler. It points south by south-east.', 'Orrin');
    await c.say('So that wasn\'t your light going out. It was another light coming in.', 'Maris');
    await c.say('From past the edge of the sea. Before the moth came, I sat up here at night and looked along that line. There\'s a glow at the end of it, and it never goes out.', 'Orrin');
    await c.say('What\'s over there?', 'Maris');
    await c.say('Solenne, the empire. For more than a year, sailors have been telling me that the days are longer down there, and that they get longer every time. "It\'s always sunny in Solenne," they said. I thought they meant the weather.', 'Orrin');
    await c.say('My person is there.', 'Smudge');
    await c.say('You remember?', 'Maris');
    await c.say('No. But if it\'s always bright there, there\'s no room for a shadow. That\'s just what happened to me.', 'Smudge');
    await c.say('...Sunrise is late here because the sun is being kept over there. And we\'re just the last ones to notice.', 'Maris');
    await c.say('If it\'s being kept, then somebody is keeping it.', 'Orrin');
    set(c.st, 'ch1_done');
    await c.fadeOut(900);
    await c.warp('portwyn', 22, 24, 'down', 'ch1End');
  },
  ch1End: async (c) => {
    for (const p of c.st.party) rest(p);
    await c.say('The sun comes up over Port Wyn at eleven minutes to ten. People come out of their houses to look at it.');
    await c.say('South by south-east. That\'s three weeks, in a good ship.', 'Bram');
    await c.say('Do we have a good ship?', 'Maris');
    await c.say('We have a ship. She needs a mast, a cook, and somebody to tell her she\'s young. Give me a few days.', 'Bram');
    await c.say('You\'re not going to say I\'m too young?', 'Maris');
    await c.say('I was going to say take a hat.', 'Bram');
    c.sfx('inn');
    await c.say('End of chapter 1. When you are ready to sail, find Bram on the south jetty. Finish anything left undone first, or come back for it later.');
  },
};

export async function sleep(c: Ctx) {
  await c.fadeOut(500);
  c.sfx('inn');
  for (const p of c.st.party) rest(p);
  await c.wait(1200);
  await c.fadeIn(500);
  await c.say('You wake up rested. It\'s hard to say how long you slept.');
}
