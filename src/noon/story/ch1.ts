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
  await c.say(`${from} has taught you the ${CALLINGS[id].name} calling. Take it up at any campfire.`);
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
    await c.say('These days they are mostly just tired of it.');
    await c.fadeIn(900);
    await c.say('Nine o\'clock. And not so much as a gray bit.', 'Maris');
    await c.say('Clock\'s fast.', 'Bram');
    await c.say('All four of them, Grandad?', 'Maris');
    await c.say('They talk to each other. One gets an idea.', 'Bram');
    await c.say('I worked the almanac again. Sunrise was four minutes late on Monday. Nine on Tuesday. This morning it is two hours and still counting.', 'Maris');
    await c.say('...', 'Bram');
    await c.say('I sailed by that almanac for fifty years. It was never wrong by the width of a biscuit. Take it to Tobin, up at the chapel. He rings the hours. If the hours have come loose, he\'ll have noticed.', 'Bram');
    await got(c, 'almanac');
    set(c.st, 'started');
    c.toast('Quests are in the menu');
  },
  bram: (c) => by(c, 'Bram', [
    ['smudge', 'Your friend is standing where my shadow goes. No, stay, stay. I wasn\'t using it.'],
    ['met_tobin', 'Orrin and I shared a boat once. He is the only man I know who apologizes to lamps.'],
  ], 'The chapel is up the hill, with the big door. Take the hook. The gulls have been peculiar.'),
  bookshelf: (c) => c.say('"Tides, and How to Be Polite to Them." "The Wreck of the Sensible Decision." A gap where the almanac goes.'),
  mags: (c) => by(c, 'Mags', [
    ['ch1_done', 'I hung the washing out and it dried! I stood there and watched it like a play.'],
  ], 'I have hung out washing three days running and brought it all in wet. It is not damp, you understand. It has just not been told it is day.'),
  boy: (c) => by(c, 'Pip', [
    ['smudge', 'Your shadow waved at me. Mine never waves at me.'],
  ], 'If morning doesn\'t come, there\'s no school. I asked. They said they would "look into it".'),
  dockhand: (c) => by(c, 'Dockhand', [
    ['ch1_done', 'The Second Helping needs a new mast before she goes anywhere. Bram says a few days. Bram said that about the last mast.'],
  ], 'Nobody is sailing. You steer by the sun in the morning, and in the morning there isn\'t one.'),
  farmer: async (c) => {
    if (has(c.st, 'rooster_done')) return c.say('He crowed at breakfast. He crowed at lunch. I think he is catching up.', 'Hobb');
    if (has(c.st, 'got_rooster')) {
      await c.say('Admiral! Where has he been?', 'Hobb');
      await c.say(has(c.st, 'ch10_done') ? 'On the headland, looking east. He wouldn\'t take his eyes off it.' : 'On the headland, looking east. He seemed cross about it.', 'Maris');
      await c.say('He has pride, that\'s his trouble. He won\'t announce a thing he can\'t see. Here. My wife made this for the roof, but it suits you better.', 'Hobb');
      addItem(c.st, 'rooster', -1);
      set(c.st, 'rooster_done');
      return charm(c, 'tinrooster');
    }
    await c.say('You haven\'t seen a rooster? Big fellow. Answers to Admiral. Doesn\'t answer, more like.', 'Hobb');
    await c.say(has(c.st, 'ch10_done') ? 'He did the whole of the first morning, from the roof of the harbor office. And then he walked out. North, toward the headland. I think that he wants one all to himself. I found one feather, and it looked very pleased.' : 'He gave up crowing on Tuesday, and on Wednesday he walked out. North, toward the headland. I found one feather, and it looked disappointed.', 'Hobb');
    set(c.st, 'rooster_quest');
  },
  admiral: async (c) => {
    await c.say(has(c.st, 'ch10_done') ? 'A rooster stands at the edge of the grass, keeping an eye on the sun. He has crowed at it. He would like it to know that he can do it again.' : 'A rooster stands at the edge of the grass, staring at where the sun ought to be.');
    if (!(await c.ask('Pick him up?'))) return;
    set(c.st, 'got_rooster');
    set(c.st, 'rooster_quest');
    c.refresh();
    await got(c, 'rooster');
  },
  watch: (c) => by(c, 'Watch', [
    ['ch1_done', 'The road\'s quieter. The gulls have gone back to only stealing chips.'],
    ['met_tobin', 'Road\'s open, mind yourself. You can see what\'s out there before it sees you, so use that. Come up behind and you\'ll have the first word.'],
  ], 'Headland\'s that way. I can\'t let you wander up it in the dark without somebody saying so. Somebody sensible. Tobin, say.'),
  notYet: async (c) => {
    await c.say('I should see Tobin first. The chapel has the big door, west of here.', 'Maris');
    await c.warp('portwyn', 22, 3, 'down');
  },
  lockedHouse: (c) => c.say('Shutters closed, and somebody snoring. As far as they know it is still the middle of the night.'),
  well: (c) => c.say('You can see stars in the bottom of it. At half past nine in the morning.'),
  nell: async (c) => {
    const { st } = c;
    if (has(st, 'pinch_done')) return c.say('I went and looked at the spot where he used to sit. It is a very good spot. I may sit in it.', 'Nell');
    if (has(st, 'beat_oldpinch')) {
      await c.say('You never. Old Pinch? Thirty years I have been leaving that crab alone, and he has never once returned the favor.', 'Nell');
      set(st, 'pinch_done');
      st.gold += 120;
      c.sfx('chest');
      await c.say('Received 120 gold.');
      await got(c, 'crabplate');
      return got(c, 'seaglass', 2);
    }
    if (has(st, 'pinch_quest')) return c.say('East beach, and he\'ll be asleep. When that big claw goes up, it comes down on somebody. I\'d take a friend.', 'Nell');
    await c.say('I\'d be out with the pots, but Old Pinch has come up on the east beach. Size of a rowing boat. He had one, once.', 'Nell');
    await c.say(has(st, 'ch1_done') ? 'He used to come up for an hour before dawn and be gone. Then it was before dawn all morning, and he got used to it, and he is not leaving.' : 'He used to come up for an hour before dawn and be gone. Now it is before dawn all morning, and he is not leaving.', 'Nell');
    if (!(await c.ask('Shift him, and there\'s a hundred and twenty gold in it. What do you say?', 'Nell'))) return;
    set(st, 'pinch_quest');
    await c.say('Take a friend. He\'s not polite about numbers, but he can only pinch one of you at a time.', 'Nell');
  },
  oldpinch: async (c) => {
    await c.say('A boulder on the sand opens one eye.');
    if (!(await c.ask('Wake Old Pinch?'))) return;
    if ((await c.battle('oldpinch')) !== 'win') return;
    set(c.st, 'beat_oldpinch');
    c.refresh();
    await c.say('The crab gives you a long look, unscrews something, sets it on the sand, and walks into the sea.');
    await charm(c, 'pinchclaw');
  },
  tobin: async (c) => {
    const { st } = c;
    if (has(st, 'met_tobin')) {
      return by(c, 'Tobin', [
        ['ch1_done', 'I rang seven this morning, and the sun came up in the middle of it. Everyone clapped. I had to pretend it was me.'],
        ['smudge', 'Hello. I don\'t believe we\'ve met. ...No, there\'s no need to hide behind her, I have known much stranger, and one of them was a very good friend of mine.'],
      ], 'Orrin first, then worry. In that order. I have tried it the other way round.');
    }
    await c.say('Maris! I rang seven o\'clock at seven o\'clock, and nobody came. Then I looked out of the window, and I wouldn\'t have come either.', 'Tobin');
    await c.say('Grandad says to show you this.', 'Maris');
    await c.say('...So it isn\'t only the bell. Late, and later. Not like the last time, though. I remember the last time. That was a door slamming. This is more like someone moving the furniture.', 'Tobin');
    await c.say('Orrin keeps a log, up at the headland light. Not the old one out in the bay, there\'s nobody in that but fish. Every sunrise, to the minute, for thirty years. He sends it down on Wednesdays, and this Wednesday he didn\'t.', 'Tobin');
    await c.say('Would you look in on him? I\'d come, but if I leave the bell to itself, there\'ll be no hours left at all.', 'Tobin');
    set(st, 'met_tobin');
    await got(c, 'tonic', 3);
    await c.say('And take this with you. It\'s not a thing you carry, exactly. It\'s mostly knowing where to put your hands.', 'Tobin');
    await teach(c, 'cleric', 'Tobin');
  },
  ringer: async (c) => {
    if (has(c.st, 'clapper_done')) return c.say('Listen to her! That is a bell with something to say.', 'Idony');
    if (c.st.inv.clapper) {
      await c.say('That\'s the clapper from the old storm bell! She went into the bay before I was born. Where was she?', 'Idony');
      await c.say('In a cave, being sat on by a jellyfish.', 'Maris');
      await c.say('Then she has patience. So must you. A bellringer doesn\'t play a tune, you know. She only decides who goes next.', 'Idony');
      addItem(c.st, 'clapper', -1);
      set(c.st, 'clapper_done');
      await charm(c, 'copperbell');
      return teach(c, 'bellringer', 'Idony');
    }
    set(c.st, 'clapper_quest');
    await c.say('We\'ve two bells and one clapper. The other went down with the storm bell, somewhere under the headland. Tobin says you can\'t miss what you\'ve never heard. I can.', 'Idony');
  },
  store: async (c) => {
    if (!has(c.st, 'saw_store')) {
      set(c.st, 'saw_store');
      await c.say('Open all night! It wasn\'t meant to be a boast.', 'Dunn');
    }
    await c.shop('portwyn');
  },
  baker: async (c) => {
    if (await pimCoffee(c)) return;
    await by(c, 'Pim', [['ch10_done', 'She had SECONDS. I\'ve written it over the oven. And look, there\'s a morning, and it\'s got bread in it! I\'ll never complain about getting up again. Not until Tuesday.'], ['ch1_done', 'Bread at bread time! I cried in the dough. It\'s saltier, but people like it.']], 'I bake for the morning. I have baked for this one three times.');
    if (!(await c.ask('A bed is 10 gold. Stay a while?', 'Pim'))) return;
    if (c.st.gold < 10) return c.say('Oh, love. Sit by the fire, then. I won\'t tell the book.', 'Pim').then(() => sleep(c));
    c.st.gold -= 10;
    await sleep(c);
  },
  /** the bed, once Pim has gone to sea */
  guestMinds: async (c) => {
    await c.say(has(c.st, 'ch8_done') ? 'I have learned to make bread. I\'d like that made clear to somebody.' : 'I came for one night. I\'ve been left in CHARGE.', 'Guest');
    if (!(await c.ask('It\'s 10 gold for a bed. It says so on the wall. Stay a while?', 'Guest'))) return;
    if (c.st.gold < 10) return c.say('Then I shouldn\'t think that it matters. I haven\'t paid, either.', 'Guest').then(() => sleep(c));
    c.st.gold -= 10;
    await sleep(c);
  },
  guest: (c) => c.say('I came for one night. I\'d like that made clear to somebody.', 'Guest'),

  headlandArrive: async (c) => {
    set(c.st, 'saw_headland');
    await c.say('The lighthouse is lit. It is always lit. But that is not the color of a lamp.', 'Maris');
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
    await c.say('Barred from the inside. There is a note, held on with a fish hook.');
    await c.say('"Gone up. Don\'t come up. If the door is shut, I shut it. O."');
    if (!has(c.st, 'light_locked')) {
      set(c.st, 'light_locked');
      await c.say('He goes crabbing in the caves in his slippers. Nobody walks round by the road in slippers. There\'s a back stair.', 'Maris');
      await c.say('West beach, then.', 'Maris');
    }
  },
  pool: (c) => c.say('Deep, black, and in the way. The far side has a ladder. The only thing that crosses it is the shadow of a pillar.'),
  smudgeMeet: async (c) => {
    await c.say('There is a shadow on the rock. There is nobody in front of it.');
    await c.say('Hello?', 'Maris');
    await c.say('Oh, good. You can see me. Are you using that lantern?', 'The shadow');
    await c.say('I... yes?', 'Maris');
    await c.say('Then could you stand a little to the left. Thank you. That\'s much better. I was getting terribly thin.', 'The shadow');
    await c.say('Where\'s the rest of you?', 'Maris');
    await c.say('That is what I would like to know. I had a person. I was attached to them, in every sense. Then it got bright. So bright there was nowhere for me to be, and when I looked up there was only sea.', 'The shadow');
    await c.say('What were they called?', 'Maris');
    await c.say('I never needed to call them. They were always right there.', 'The shadow');
    await c.say('...', 'Maris');
    await c.say('There\'s a lighthouse at the top of these caves with the wrong light in it. I\'m going up. You could come. There\'s bound to be somebody up there who knows about light.', 'Maris');
    await c.say('I\'m called Maris. I can\'t keep saying "you, on the wall".', 'Maris');
    await c.say('The sea called me something, when I washed up. It was mostly "shh". What do I look like?', 'The shadow');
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
    await c.say('You were stuck at the pool? That\'s only water. Look, there\'s a perfectly good shadow across it. Hold on to me, and don\'t think about it too hard.', 'Smudge');
  },
  unbar: async (c) => {
    if (has(c.st, 'light_open')) return;
    if (!(await c.ask('Crates, a chair and a boathook, holding the front door shut. Clear them away?'))) return;
    set(c.st, 'light_open');
    c.sfx('door');
    c.refresh();
    await c.say('Now there is a short way in. And out.', 'Maris');
  },
  leverFirst: async (c) => {
    if (has(c.st, 'saw_lever')) return;
    set(c.st, 'saw_lever');
    await c.say('Overhead, a shutter swings across a window. Somewhere a shadow moves off one gap and settles on another.');
    await c.say('It\'s like doors, for me.', 'Smudge');
  },
  log1: (c) => c.say('Orrin\'s log. "Mon. Sunrise 4 min late. Wrote to nobody. Tue. 9 min. Checked the clock. Checked the other clock. Wed. Did not check the clocks."'),
  log2: (c) => c.say('Orrin\'s log. "The beam goes out to sea, that is what it is for. Last night something came in along it. It is very fond of the lamp. I have moved my bed downstairs."'),
  lamp: (c) => has(c.st, 'beat_wickmoth') ? c.say('Just a lamp again. It looks relieved.') : c.say('Too bright to look at.'),
  wickmoth: async (c) => {
    const again = has(c.st, 'saw_wickmoth');
    if (!again) {
      set(c.st, 'saw_wickmoth');
      await c.say('It goes round the lamp, and round. Its wings are like church windows, and they are on fire, a little, at the edges.');
      await c.say('Maris? I know that light. That isn\'t the lamp\'s. That\'s what it was like. Before the sea.', 'Smudge');
      await c.say('Is it going to hurt us?', 'Maris');
      await c.say('It hasn\'t looked at me once. I came up the stairs right behind you, and it only looked at you.', 'Smudge');
    }
    if (!(await c.ask(again ? 'The Wickmoth is still circling. Step into the lamp room?' : 'Step into the lamp room?'))) return;
    if ((await c.battle('wickmoth')) !== 'win') return;
    set(c.st, 'beat_wickmoth');
    c.flash(0xfff4d0);
    c.refresh();
    await c.say('The moth folds up like a letter, and what is left of it is a pinch of warm ash.');
    await c.say('Is it gone? I\'ve been in the oil locker since Wednesday. I can\'t recommend it.', 'Orrin');
  },
  orrin: async (c) => {
    if (has(c.st, 'ch1_done')) return c.say('6:41 this morning. I wrote it down twice.', 'Orrin');
    await c.say('It isn\'t my lamp that\'s wrong. Look here. This lens has thirty years of soot on it, and there is one clean line burned through. Straight as a ruler. South by south-east.', 'Orrin');
    await c.say('That isn\'t light going out. That\'s light coming in.', 'Maris');
    await c.say('From over the edge of the sea. I\'ve sat up here four nights looking down that line. There\'s a glow at the end of it, and it doesn\'t set.', 'Orrin');
    await c.say('What\'s over there?', 'Maris');
    await c.say('Solenne. The empire. It was always sunny, they said, the sailors. The further south you went the longer the days got, and longer again every time they came home. More than a year they\'ve been telling me that. I thought they meant the weather.', 'Orrin');
    await c.say('My person is there.', 'Smudge');
    await c.say('You remember?', 'Maris');
    await c.say('No. But it\'s the only place I\'ve ever heard of with nowhere for me to be.', 'Smudge');
    await c.say('...Sunrise is late here because it is being kept somewhere else. And we\'re only the last to notice.', 'Maris');
    await c.say('Then somebody is keeping it.', 'Orrin');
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
  await c.say('You wake up rested. It is hard to say when.');
}
