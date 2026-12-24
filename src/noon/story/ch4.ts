/** Chapter 4. SPOILERS: the owner is playing this without knowing the story; don't quote it to them. */
import { notice } from '../../data/notice';
import { lookUp } from './ch10';
import { has, rest, set } from '../rules/state';
import { by, charm, got } from './ch1';
import { invite } from './invite';
import type { Ctx, Script } from './ctx';

/** Where the salt cart goes, and what has to have happened first. */
const STOPS = [
  { map: 'oldharbour', name: 'The Old Harbour', x: 20, y: 8, dir: 'down' }, { map: 'flats', name: 'The Glass Flats', x: 31, y: 38, dir: 'up' },
  { map: 'orchard', name: 'The Tall Orchard', x: 24, y: 41, dir: 'up', from: 'ch4_done' }, { map: 'avenue', name: 'The Long Avenue', x: 23, y: 46, dir: 'up', from: 'saw_avenue' },
] as const;
const dunnGo = async (c: Ctx) => {
  const stops = STOPS.filter((s) => s.map !== c.st.map && (!('from' in s) || has(c.st, s.from)));
  const s = stops[await c.choose([...stops.map((s) => s.name), 'Stay here'], 'Griff')];
  if (!s) return c.say('Suit yourself. The mule could do with a sit down.', 'Griff');
  set(c.st, 'ch4_start');
  return c.warp(s.map, s.x, s.y, s.dir);
};

export const CH4: Record<string, Script> = {
  dunnCart: async (c) => {
    if (!has(c.st, 'ch4_start')) {
      await c.say('You\'ll be the ones asking about the Flats. I\'m Griff. I take salt in and bring glass out, and I don\'t have opinions about either.', 'Griff');
      await c.say('How far is it?', 'Maris');
      await c.say('Half a day. It\'s always half a day, now.', 'Griff');
    }
    return dunnGo(c);
  },
  dunnBack: dunnGo,

  // ------------------------------------------------------------------ the Glass Flats
  flatsArrive: async (c) => {
    set(c.st, 'saw_flats');
    await c.say('White ground, as flat as a table, all the way to the edge of the sky. Something out in the middle of it is too bright to look at.');
    await c.say('That\'s the tower. All lenses. It holds the sun by the scruff of its neck.', 'Griff');
    await c.say('What was here before?', 'Teo');
    await c.say('The sea was. Twice a day, and then it\'d go away again. You ask them in Sill. It\'s west, where the road bends. I just do salt.', 'Griff');
    await c.say('There isn\'t any shade at all. I\'m going to be very thin until teatime.', 'Smudge');
    await c.say('Walk behind me. I\'m wide.', 'Juno');
  },
  flatsSign: (c) => c.say('NORTH: THE TOWER OF LENSES. WEST: SILL, FOR GLASS. SOUTH: DON\'T. Somebody has scratched under it: "HIGH WATER", and a line, well above your head.'),
  raker: (c) => by(c, 'Salt Raker', [
    ['ch4_done', 'I\'ve moved my hut up onto the tower steps. Best view I ever had. I\'ve got NEIGHBORS.'],
  ], 'You don\'t rake at the edges. You used to listen while you raked, see, and you\'d rake toward home. I still do. Four hundred days, and I\'ve never once raked away from home.'),

  // ------------------------------------------------------------------ Sill
  sillArrive: async (c) => {
    set(c.st, 'saw_sill');
    await c.say('Two rows of new houses, a kiln as long as a ship, and children everywhere, running. Every window is the green of deep water.');
    await c.say('There\'s no Sill in the almanac.', 'Maris');
    await c.say('There wouldn\'t be. Look at the walls. The mortar\'s hardly dry. The whole town\'s younger than my last pair of boots.', 'Juno');
  },
  oda: async (c) => {
    const { st } = c;
    if (await invite(c, 'oda')) return;
    if (has(st, 'ch4_done')) return c.say('Ten past six, your boy says, when we get one. I\'ve swept the tower steps, all the way up, and I\'ve told everybody which one is theirs. My mother never saw it from ABOVE in her life.', 'Oda');
    if (has(st, 'met_sill')) return c.say('Go and look, then. It\'s north, over the ford. And come back and say it to my face, whichever it is.', 'Oda');
    await c.say('You\'ve come about the tower. You\'ve all got the look. I\'m Oda. That\'s my kiln, and this is my town, and I\'d like you to see it before you say anything.', 'Oda');
    await c.say('It\'s a lovely town.', 'Maris');
    await c.say('It is. Do you know how old the oldest house is? Four hundred days. Before that this was the Reach. The tide came in over it every evening, in the dark, nine miles, faster than a horse.', 'Oda');
    await c.say('We raked salt between the tides. We slept on stilts. I had two brothers and a husband, and I\'ve a good stretch of flat gray nothing to put flowers on.', 'Oda');
    await c.say('Then the sun stopped, and the evening didn\'t come, and neither did the water. We waited a week before anybody dared to unpack.', 'Oda');
    await c.say('...', 'Smudge');
    await c.say('My granddaughter is seven. She\'s stopped sleeping with her boots on. So. You\'ve come to put the evening back.', 'Oda');
    await c.say('I don\'t know. We\'ve come to look.', 'Maris');
    await c.say('Hm. Well, that\'s the first honest thing anyone\'s said about it in this town, and I include myself. Take this. The door won\'t open to anyone it can\'t see through.', 'Oda');
    set(st, 'met_sill');
    c.refresh();
    await got(c, 'smokedglass');
    await c.say('It\'s a piece of dark glass. You could look at the sun through it, if you were the sort.', 'Teo');
  },
  tideTable: async (c) => {
    await c.say('A long table with a scorched top. Under a pile of tongs is a board covered in chalk marks, in rows, in a great many different hands.');
    if (has(c.st, 'saw_tides')) return c.say('Every tide there ever was, and nobody to add them up.', 'Teo');
    set(c.st, 'saw_tides');
    await c.say('These are times. Somebody\'s written down every tide. "Early." "Late." "Took the Marrens\' boat." This goes back sixty years.', 'Teo');
    await c.say('My almanac has the moon in it. Every day for a hundred years.', 'Maris');
    await c.say('...Has it.', 'Teo');
    await c.say('He gets out a pencil, sits down on the floor, and is no use to anybody for some time.');
  },
  jory: async (c) => {
    if (await lookUp(c, 'jory')) return;
    return by(c, 'Jory', [
      ['ch4_done', 'I\'m going to ring it! I\'m the one who rings it! Two hours before, then one hour, then like MAD. I\'m only allowed to practice with a sock on.'],
      ['met_sill', 'I\'m going to be a tide watcher when I grow up. There isn\'t a tide. It\'s a very easy job.'],
    ], 'If you put your ear on the ground you can hear it. Down under. It isn\'t gone. Nobody believes me.');
  },
  pip4: (c) => by(c, 'Bee', [
    ['ch4_done', 'I put my boots by the door. Not ON. Just by the door.'],
  ], 'Granny says I may go as far as the last house. It keeps getting further away. They keep building more!'),
  kilnman: (c) => by(c, 'Kiln Hand', [
    ['ch4_done', 'We\'re building the next street up the tower stairs. Every house gets a window that looks down.'],
  ], 'The ground did half the work. It baked. You dig up a slab, you warm it through, and there\'s your window.'),
  packer: (c) => c.say('Straw, glass, straw, glass, straw. If you ever get to glass, glass, you\'ve made a noise.', 'Packer'),
  blower: (c) => by(c, 'Glassblower', [
    ['ch4_done', 'I\'m making the bell. Glass, a yard across. They\'ll hear it in Solenne, or it\'ll break, and they\'ll hear THAT in Solenne.'],
  ], 'You breathe out, and it stays. That\'s all it is. I\'ve got the last thing my dad ever breathed out up on that shelf. It\'s a jug.'),
  sillWell: (c) => c.say('Salt, all the way down. A very long way down, something moves, in and out, like someone asleep.'),
  store4: async (c) => {
    if (!has(c.st, 'saw_store4')) {
      set(c.st, 'saw_store4');
      await c.say('Everything here got broken once and came out better. That goes for me as well.', 'Shopkeeper');
    }
    await c.shop('sill');
  },

  // ------------------------------------------------------------------ Tamsin's son
  tamsin: async (c) => {
    const { st } = c;
    if (has(st, 'tam_done')) return c.say('I put the lantern in the window. It isn\'t lit. It just likes to look out.', 'Tamsin');
    if (has(st, 'tam_found')) {
      await c.say('You put the lantern into her hands. She doesn\'t look at it. She knows it by the dent.');
      await c.say('He\'d got it lit, then.', 'Tamsin');
      await c.say('He was holding it up. We think there were others behind him, and he was showing them the way. They\'d nearly got to the high rocks.', 'Maris');
      await c.say('...He would. He\'d never go in front of anybody through a door, that boy. He\'d hold it.', 'Tamsin');
      await c.say('It let go of him, at the end. The water did. I asked it, and it was sorry. I didn\'t know that water could be.', 'Smudge');
      await c.say('She holds the lantern for a while longer. Then she goes indoors, and comes back with a small brass thing with a bubble in it.');
      await c.say('It\'s for telling if you\'re level. You hold still and wait for it. I haven\'t been able to use it in twenty years.', 'Tamsin');
      set(st, 'tam_done');
      await charm(c, 'level');
      return got(c, 'seaglass', 3);
    }
    if (has(st, 'tam_quest')) return c.say('The cave\'s over the ford and east. I\'ve been as far as the mouth of it. It\'s only two steps more. I\'ve never managed the two steps.', 'Tamsin');
    await c.say('They say it\'s all still in there. When the ground turned to glass it kept whatever it had. You can see boats, and carts. You can see people\'s hats.', 'Tamsin');
    await c.say('My son went out to call the rakers in. Twenty years ago last... well. It\'d be last winter, if there\'d been one. He had a lantern with a dent in the side.', 'Tamsin');
    if (!(await c.ask('I don\'t want him back. I know how things are. I\'d only like to know where. Would you look?', 'Tamsin'))) return;
    set(st, 'tam_quest');
    c.refresh();
  },
  inTheGlass: async (c) => {
    const { st } = c;
    if (!has(st, 'beat_undertow')) return c.say('There is something in the wall. The water in here won\'t let you near enough to see.');
    if (has(st, 'tam_found')) return c.say('The glass is clear, and quite empty now, and the light goes a long way in.');
    await c.say('Deep in the glass, as if the wave had been told to wait, a young man stands with one arm up. In his hand is a lantern with a dent in the side.');
    if (!has(st, 'tam_quest')) return c.say('Somebody in Sill will know who that is.', 'Juno');
    await c.say('He\'s holding it for somebody. Look at his feet. He\'s facing the wrong way to be running.', 'Juno');
    await c.say('The glass goes soft, just there, and just for a moment. The lantern is on the ground. There isn\'t anybody in the wall.');
    set(st, 'tam_found');
    c.sfx('chest');
    c.refresh();
  },
  undertow: async (c) => {
    await c.say('The far end of the cave is full of water, standing up. It has been in here since the last tide. It goes in, and out, and in, and every time it comes in it comes in low.');
    if (!(await c.ask('Go up to it?'))) return;
    if ((await c.battle('undertow')) !== 'win') return;
    set(c.st, 'beat_undertow');
    c.refresh();
    await c.say('It lies down, all at once, and runs away between the stones, the way the sea does on an ordinary morning.');
    await c.say('It wasn\'t angry. It\'d missed its turn to go home.', 'Smudge');
  },

  // ------------------------------------------------------------------ the board
  board4: async (c) => {
    const { st } = c;
    for (const b of BOUNTIES) {
      if (!has(st, b.beat) || has(st, b.paid)) continue;
      set(st, b.paid);
      st.gold += b.gold;
      c.sfx('chest');
      await c.say(`${b.name}: done! There's a jar on a string behind the board. Received ${b.gold} gold.`);
      await got(c, 'seaglass', b.glass);
      if (b.charm) await charm(c, b.charm);
    }
    const open = BOUNTIES.filter((b) => !has(st, b.beat));
    if (!open.length) return c.say('The board says: "WANTED: MORE WALL. WE HAVE RUN OUT OF PLACES TO PUT WINDOWS."');
    const r = await c.choose([...open.map((b) => notice(b.name, has(st, b.take) ? 'Taken' : 'New')), 'Leave it'], 'SILL');
    const b = open[r];
    if (!b) return;
    await c.say(b.notice);
    if (has(st, b.take)) return;
    if (!(await c.ask(`${b.gold} gold, sea glass${b.charm ? ' and a charm' : ''}. Take it on?`))) return;
    set(st, b.take);
    c.refresh();
  },
  dustdevil: async (c) => {
    await c.say('A pillar of salt and splinters is spinning on the spot. It\'s in no hurry at all. Yet.');
    if (!(await c.ask('Pick a fight with the weather?'))) return;
    if ((await c.battle('dustdevil')) !== 'win') return;
    set(c.st, 'beat_devil');
    c.refresh();
    await c.say('It drops everything it was carrying: one hat, nine spoons and a very surprised hen. The board in Sill will pay for this.');
  },
  thornglass: async (c) => {
    await c.say('It looks like a hedge made of windows, until it breathes. Every spine has a tiny, very bright sun on the end.');
    if (!(await c.ask('Go closer?'))) return;
    if ((await c.battle('thornglass')) !== 'win') return;
    set(c.st, 'beat_thorn');
    c.refresh();
    await c.say('It rolls itself up and tinkles away over the edge of the world. The board in Sill will pay for this.');
  },

  // ------------------------------------------------------------------ the tower of lenses
  towerShut: (c) => c.say('A door of clear glass, with no handle. It seems to be looking for something behind you. Perhaps they know about it in Sill.'),
  ftowerArrive: async (c) => {
    set(c.st, 'saw_ftower');
    await c.say('Maris holds up the smoked glass. The door looks at it, and at them, and opens.');
    await c.say('It\'s hot. It\'s like standing in somebody\'s eye.', 'Teo');
    await c.say('No guards. Nobody\'d dare to come in here, and nobody in Sill would want to.', 'Juno');
  },
  beamsArrive: async (c) => {
    set(c.st, 'saw_beams');
    await c.say('The floor stops. Across the gap goes a beam of light as thick as a cart, and inside it the air has gone hard, and shines.');
    await c.say('The light bakes it. Take the light off, and it\'s only air again. The levers must turn the mirrors.', 'Teo');
    await c.say('So it\'s a bridge. It\'s the other way round from all my bridges.', 'Smudge');
    await c.say('Can you walk on it?', 'Maris');
    await c.say('I\'m a shadow, standing on some light. I expect that one of us ought to be embarrassed.', 'Smudge');
  },
  burning: async (c) => {
    if (!has(c.st, 'saw_burning')) {
      set(c.st, 'saw_burning');
      await c.say('A lens as big as a mill wheel hangs in the middle of the room, in a ring of brass arms. Behind it a single bright thread goes straight up through the roof.');
      await c.say('It\'s turning over. See? One side, then the other. There\'s a dark side to it. I didn\'t think there would be.', 'Smudge');
      await c.say('And when it stops to think, get out from in front of it. I\'ve seen what a boy with a reading glass can do to an ant.', 'Juno');
    }
    if (!(await c.ask('Walk up to the lens?'))) return;
    if ((await c.battle('burningglass')) !== 'win') return;
    set(c.st, 'beat_glass');
    c.flash(0xffffff);
    c.refresh();
    await c.say('A crack runs across it from side to side, and for the first time in four hundred days it is a little less bright in here than outside.');
    await c.say('There are feet on the stairs. A good many of them.', 'Juno');
  },
  odaTop: async (c) => {
    if (!has(c.st, 'beat_glass')) return;
    await c.say('I said come back and say it to my face. Then I thought, she might be too kind to. So I\'ve brought my face.', 'Oda');
    await c.say('Behind her on the stairs is all of Sill. Some of them are holding their boots.');
    await c.say('That\'s the thread, there. If I untie it the sun will start to come down. Not all the way. There are two more. But it\'s the end of noon. And one day, there\'ll be an evening.', 'Maris');
    await c.say('And the water.', 'Oda');
    await c.say('Yes. I won\'t tell you it isn\'t so.', 'Maris');
    await c.say('I could tell you WHEN.', 'Teo');
    await c.say('Everybody looks at him. He has chalk on his nose, and four sheets of paper.');
    await c.say('You wrote down every tide for sixty years, and she\'s got the moon in a book. It isn\'t wild at all. It\'s only a clock, a big one. It was never once late. You just couldn\'t hear it strike.', 'Teo');
    await c.say('If there was a bell. Two hours before. You\'d have time to finish your supper.', 'Teo');
    await c.say('And walk where? There\'s nothing high for nine miles.', 'Oda');
    await c.say('Nobody says anything. Then a very small girl at the front looks down at the floor of the tower, and stamps on it, to see.');
    await c.say('...Bee. Oh, you clever girl.', 'Oda');
    await c.say('She built the only high ground on the Reach, and she never even noticed. All she wanted it for was to hold up the sun.', 'Juno');
    await c.say('We could keep the town. We could have the evening AND keep the town.', 'Oda');
    await c.say('She puts one hand on the thread, next to yours. It hums.');
    await c.say('I haven\'t sat down and watched a sunset since I was married. Go on, then. Together. Before I think about it.', 'Oda');
    await c.fadeOut(900);
    c.shake();
    await c.say('It comes undone as easily as a shoelace.');
    set(c.st, 'thread_1');
    set(c.st, 'ch4_done');
    for (const p of c.st.party) rest(p);
    await c.warp('flats', 24, 4, 'down', 'ch4End');
  },
  ch4End: async (c) => {
    await c.say('The shadows move. All across the Flats, from every stone and every hut, something thin and blue slides out along the ground, about as long as a hand.');
    await c.say('OH. Oh, look at me. I\'ve got a SLANT.', 'Smudge');
    await c.say('About three o\'clock. Ten past.', 'Teo');
    await c.say('It is very quiet. Then a long way off, a bell that nobody is ringing speaks, in a woman\'s voice, and she sounds tired.');
    await c.say('I felt that. It was like a tooth.', 'Halcyon');
    await c.say('You went and asked them. I didn\'t. I was so sure that I knew what they\'d say. ...The orchard is harder, Maris. The people in the orchard have already said thank you.', 'Halcyon');
    await c.say('She could have stopped us.', 'Juno');
    await c.say('She\'s counting on somebody else to.', 'Teo');
    await c.say('End of chapter 4. Griff\'s cart knows the way to the orchard. Sill still has a board, and somebody there may still be waiting for news.');
  },
};

interface Bounty { take: string; beat: string; paid: string; name: string; notice: string; gold: number; glass: number; charm?: string }
/** Notices say what a thing does, never what to do about it. */
export const BOUNTIES: Bounty[] = [
  { take: 'b_devil', beat: 'beat_devil', paid: 'paid_devil', name: 'The Dust Devil', notice: 'THE DUST DEVIL. On the flats, away to the south-west. Throw a stone at it and it comes round quicker. Throw another and it comes round quicker still. We have stopped throwing stones.', gold: 800, glass: 3 },
  { take: 'b_thorn', beat: 'beat_thorn', paid: 'paid_thorn', name: 'Old Thornglass', notice: 'OLD THORNGLASS. North of the ford, in the far west. It never seems to do much. But everyone who has gone out and hit it, in broad daylight, has come home with sunburn.', gold: 900, glass: 3, charm: 'glasseye' },
];
