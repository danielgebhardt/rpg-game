/**
 * Bonds: at campfires, pairs of heroes talk. Each talk raises that pair's Bond by one rank (a flag,
 * `bond:<a>-<b>:<rank>`). Rank 1 teaches the pair their Dawn Art and each later rank strengthens it (`artAt`).
 * Talks open as the story moves on.
 */
import { TALKS8 } from './bonds8';
import { TALKS9 } from './bonds9';
import { TALKS10 } from './bonds10';
import { hasFlag, type GameState } from '../game/state';
import type { MapDef } from './maps';
import { SKILLS, type Skill } from './skills';

export type Pair = [string, string];

export interface BondTalk {
  pair: Pair;
  rank: number;
  title: string;
  /** story flag that opens this talk */
  after: string;
  lines: [who: string, text: string][];
  /** what they say instead when the story has moved on since (the first whose `when` holds, as in `hasFlag`) */
  or?: { when: string; lines: [who: string, text: string][] }[];
}

/** The lines of a talk as the story stands: some are read long after they were first open. */
export const talkLines = (st: GameState, t: BondTalk) => t.or?.find((o) => hasFlag(st, o.when))?.lines ?? t.lines;

/** Every pair of the four heroes, and the Dawn Art their first bond teaches. */
export const PAIRS: { pair: Pair; art: string }[] = [
  { pair: ['kael', 'lyra'], art: 'dawnbreaker' },
  { pair: ['lyra', 'tobin'], art: 'radiance' },
  { pair: ['kael', 'vex'], art: 'crossfang' },
  { pair: ['tobin', 'vex'], art: 'secondchance' },
  { pair: ['lyra', 'vex'], art: 'wildfire' },
  { pair: ['kael', 'tobin'], art: 'aegis' },
];

export const pairKey = (p: Pair) => `${p[0]}-${p[1]}`;
export const bondFlag = (p: Pair, rank: number) => `bond:${pairKey(p)}:${rank}`;
export const bondRank = (st: GameState, p: Pair) => {
  let r = 0;
  while (hasFlag(st, bondFlag(p, r + 1))) r++;
  return r;
};

export const TALKS: BondTalk[] = [
  {
    pair: ['kael', 'lyra'],
    rank: 1,
    title: 'The Sun Ring',
    after: 'chapter3_done',
    lines: [
      ['Lyra', 'You keep turning that sword over. You\'ve done it every night since Old Hal talked to you.'],
      ['Kael', 'The sun in a ring. Mother had it put on the hilt. She said it was my father\'s mark, and that was all she ever said.'],
      ['Lyra', 'At least you have a mark. The Elder found me on her doorstep in a basket. No name, no note. Just a baby who set the blanket smouldering.'],
      ['Kael', '...You set your blanket on fire?'],
      ['Lyra', 'I was a very talented baby.'],
      ['Kael', 'Ha! Lyra, whatever we find up that road, about my father... I\'m glad it\'s you beside me.'],
      ['Lyra', 'Then let\'s make it worth finding. Hold your blade up. No, like this. My fire, your edge.'],
    ],
    or: [
      {
        when: 'aldric_grave',
        lines: [
          ['Lyra', 'You keep turning that sword over. You did it the whole way back from the white tree.'],
          ['Kael', 'The sun in a ring. Mother had it put on the hilt. She said it was my father\'s mark, and that was all she ever said. I used to think she was angry with him.'],
          ['Lyra', 'And I used to think nobody knew where I came from. I just set a blanket smouldering on a doorstep, and there I was.'],
          ['Kael', '...You set your blanket on fire?'],
          ['Lyra', 'I was a very talented baby. Your father must have ridden the whole way with a bucket.'],
          ['Kael', 'Ha! I\'m glad it was him who carried you. And I\'m glad it\'s you beside me.'],
          ['Lyra', 'Then let\'s do something with it. Hold your blade up. No, like this. My fire, your edge.'],
        ],
      },
      {
        when: '!hal_told',
        lines: [
          ['Lyra', 'You keep turning that sword over. You\'ve done it every night since we landed here.'],
          ['Kael', 'The sun in a ring. Mother had it put on the hilt. She said it was my father\'s mark, and that was all she ever said.'],
          ['Lyra', 'At least you have a mark. The Elder found me on her doorstep in a basket. No name, no note. Just a baby who set the blanket smouldering.'],
          ['Kael', '...You set your blanket on fire?'],
          ['Lyra', 'I was a very talented baby.'],
          ['Kael', 'Ha! Lyra, wherever my father went, and whatever we find up that road... I\'m glad it\'s you beside me.'],
          ['Lyra', 'Then let\'s make it worth finding. Hold your blade up. No, like this. My fire, your edge.'],
        ],
      },
    ],
  },
  {
    pair: ['lyra', 'tobin'],
    rank: 1,
    title: 'Warm Hands',
    after: 'chapter3_done',
    lines: [
      ['Tobin', 'Lyra, can I ask something strange? When you cast, does the shard... hum at you?'],
      ['Lyra', 'Hum? It sings. Like it\'s happy to see me. I thought that was just me being dramatic.'],
      ['Tobin', 'When I pray, my hands go warm, and the light comes. But near you it comes faster. As if it\'s already awake.'],
      ['Lyra', 'Maybe the light likes company. Here. Put your hands over mine.'],
      ['Tobin', 'Oh! It\'s so bright. It doesn\'t hurt at all.'],
      ['Lyra', 'Your light and my fire. I think we just found something new, Tobin.'],
    ],
  },
  {
    pair: ['kael', 'vex'],
    rank: 1,
    title: 'Back to Back',
    after: 'beat_rockworm',
    lines: [
      ['Vex', 'You charged that worm head-first. Again. Do you ever look before you swing?'],
      ['Kael', 'You were behind it. I knew you\'d be behind it.'],
      ['Vex', 'You can\'t know that. People don\'t know that about me. I\'m a thief, Kael. Thieves run.'],
      ['Kael', 'You didn\'t run in the tower, or the caldera, or down here. I stopped counting the times you didn\'t.'],
      ['Vex', '...Fine. Next time, you go high and I go low. Same heartbeat. Try to keep up.'],
      ['Kael', 'Same heartbeat.'],
    ],
  },
  {
    pair: ['tobin', 'vex'],
    rank: 1,
    title: 'Nine Hundred Crowns',
    after: 'beat_rockworm',
    lines: [
      ['Tobin', 'Vex? I\'ve been saving my share of the gold. It\'s not much. Two hundred and twelve crowns.'],
      ['Vex', 'What are you talking about?'],
      ['Tobin', 'For the Black Gull. The debt. You don\'t have to tell me why you owe it. I just don\'t want them to hurt you.'],
      ['Vex', 'You... Tobin. Put your purse away before I steal it out of pure embarrassment.'],
      ['Vex', 'I owe them because I wouldn\'t carry a package for them. Found out what was in it. People. Children. I tipped it into the harbour and let them go.'],
      ['Tobin', 'Then it isn\'t a debt. It\'s a medal.'],
      ['Vex', 'Gods, you\'re soft. ...Thanks. If I ever go down, you\'d better be there to drag me back up.'],
      ['Tobin', 'Always. And you\'ll do the same for me.'],
    ],
    or: [
      {
        when: 'vex_debt_paid',
        lines: [
          ['Tobin', 'Vex? Before we met Captain Merrow, I had been saving my share of the gold. Two hundred and twelve crowns.'],
          ['Vex', 'What for?'],
          ['Tobin', 'For the Black Gull. For your debt. Then you paid it, in your own way, and I did not know what to do with the purse.'],
          ['Vex', 'You... Tobin. Put it away before I steal it out of pure embarrassment.'],
          ['Vex', 'You heard Merrow, but I never told you myself. They gave me a package to carry. I found out what was in it. People. Children. I tipped it into the harbour and let them go.'],
          ['Tobin', 'Then it was never a debt. It was a medal.'],
          ['Vex', 'Gods, you\'re soft. ...Thanks. If I ever go down, you\'d better be there to drag me back up.'],
          ['Tobin', 'Always. And you\'ll do the same for me.'],
        ],
      },
    ],
  },
  {
    pair: ['lyra', 'vex'],
    rank: 1,
    title: 'Smoke and Sparks',
    after: 'met_greyfen',
    lines: [
      ['Vex', 'Hey, firebrand. Can you do that thing with the sparks again? The little one.'],
      ['Lyra', 'This? Why?'],
      ['Vex', 'Because if I throw a smoke ball through it, the whole cloud goes up like a festival. I tested it on a hay cart once.'],
      ['Lyra', 'You set fire to a hay cart?!'],
      ['Vex', 'An empty one. Mostly empty. The farmer was very fast for his age.'],
      ['Lyra', 'That is horrible. Show me.'],
      ['Vex', 'Now we\'re talking.'],
    ],
  },
  {
    pair: ['kael', 'tobin'],
    rank: 1,
    title: 'The Shield',
    after: 'met_greyfen',
    lines: [
      ['Tobin', 'Kael, I froze. In the mine, when that knight came at Lyra. I just froze.'],
      ['Kael', 'And then you healed all three of us before I could blink.'],
      ['Tobin', 'After. I was too scared to do anything brave first.'],
      ['Kael', 'Tobin, I\'m scared every time. I go first because my legs move before my head catches up. That\'s not braver. That\'s just faster.'],
      ['Tobin', 'Then... what if you stand in front, and I stand right behind you, and I don\'t let anything through?'],
      ['Kael', 'A wall with a prayer behind it. I like that.'],
    ],
  },
  // chapter 6: the split pairs, alone together at the campfires of the north and the south
  {
    pair: ['kael', 'tobin'],
    rank: 2,
    title: 'Cold Hands',
    after: 'frostmarch_seen',
    lines: [
      ['Kael', 'You\'re shaking. Here, take my cloak. No, take it. I run hot.'],
      ['Tobin', 'It isn\'t the cold. Well. It\'s a bit the cold. Kael, when the others were here I could hide behind Lyra\'s fire and Vex\'s knives. Now it\'s just me between you and the ground.'],
      ['Kael', 'And you\'ve kept me off it every single time.'],
      ['Tobin', 'Every single time so far.'],
      ['Kael', 'That\'s all any of us get, Tobin. So far. Now eat something. Your hands are blue.'],
    ],
    or: [
      {
        when: 'chapter6_done',
        lines: [
          ['Kael', 'You\'re rubbing your hands again. We\'re miles from the snow.'],
          ['Tobin', 'I know. I keep thinking about the Frostmarch. With the others there I could hide behind Lyra\'s fire and Vex\'s knives. Up there it was just me between you and the ground.'],
          ['Kael', 'And you kept me off it every single time.'],
          ['Tobin', 'Every single time so far.'],
          ['Kael', 'That\'s all any of us get, Tobin. So far. Now eat something. I never thanked you for coming north. So: thank you.'],
        ],
      },
    ],
  },
  {
    pair: ['lyra', 'vex'],
    rank: 2,
    title: 'Salt and Ash',
    after: 'saltmere_seen',
    lines: [
      ['Vex', 'So. Just us. The fire-witch and the thief.'],
      ['Lyra', 'Is that what you think of us? I think of us as the clever ones.'],
      ['Vex', 'Ha. I grew up here, you know. On these docks. I swore I\'d never come back.'],
      ['Lyra', 'And now you\'re back with a shard-hunting fire-witch. Is it as bad as you remember?'],
      ['Vex', '...No. It\'s smaller. Everything\'s smaller when you\'ve got somebody to watch your back.'],
    ],
    or: [
      {
        when: 'chapter6_done',
        lines: [
          ['Vex', 'You never told them, did you? What I was like in Tidewell. I kept waiting for you to do the voice.'],
          ['Lyra', 'You went quiet for two whole streets. I thought it was private.'],
          ['Vex', '...I grew up there, you know. On those docks. I swore I\'d never go back.'],
          ['Lyra', 'And then you went back with a shard-hunting fire-witch. Was it as bad as you remembered?'],
          ['Vex', 'No. It was smaller. Everything\'s smaller when you\'ve got somebody to watch your back.'],
        ],
      },
    ],
  },
  // chapter 7: the four pairs the split kept apart
  {
    pair: ['kael', 'lyra'],
    rank: 2,
    title: 'Look Up',
    after: 'cullet_met',
    lines: [
      ['Kael', 'I kept turning round to tell you things. Up north. I\'d see a frozen waterfall and turn round, and it was Tobin.'],
      ['Lyra', 'Poor Tobin.'],
      ['Kael', 'He was very nice about it.'],
      ['Lyra', 'I saved you a page. In the Archive. It had a drawing of a man falling off a horse, and I thought: Kael would like that.'],
      ['Kael', '...Because I like horses?'],
      ['Lyra', 'Yes. Let\'s say it was the horses.'],
      ['Kael', 'Don\'t go to the bottom of the sea without me again.'],
      ['Lyra', 'Then don\'t you go where I can\'t see your fire.'],
    ],
  },
  {
    pair: ['lyra', 'tobin'],
    rank: 2,
    title: 'What the Light Is For',
    after: 'met_ansa',
    lines: [
      ['Tobin', 'Ansa says fire doesn\'t burn you. I went back through my whole memory. She\'s right. You take the kettle off with your hands.'],
      ['Lyra', 'I thought everyone was just being dainty about kettles.'],
      ['Tobin', 'Are you frightened? Of what it might mean?'],
      ['Lyra', 'A bit. What if I\'m not... what if I\'m something, Tobin, and not someone?'],
      ['Tobin', 'You stayed up three nights with me when I had the fever at Port Wyn. You read to me. You did all the voices. Somethings don\'t do the voices.'],
      ['Lyra', '...I did do all the voices.'],
      ['Tobin', 'The innkeeper complained.'],
    ],
  },
  {
    pair: ['kael', 'vex'],
    rank: 2,
    title: 'Holding the Rope',
    after: 'reforged',
    lines: [
      ['Vex', 'You know what I hated, down in that Archive? Nobody walked in front. I kept looking for your big stupid back.'],
      ['Kael', 'I missed having someone tell me the floor was a trap.'],
      ['Vex', 'How many did you step on?'],
      ['Kael', 'Tobin counted eleven.'],
      ['Vex', 'Eleven! I leave you alone for a WEEK...'],
      ['Kael', 'Vex. When this is done, when there\'s nothing left to rob or run from. Stay? In Brindle. There\'s a room over the smithy.'],
      ['Vex', '...Is there anything worth stealing in Brindle?'],
      ['Kael', 'No.'],
      ['Vex', 'I\'ll think about it.'],
    ],
  },
  {
    pair: ['tobin', 'vex'],
    rank: 2,
    title: 'Two Kinds of Brave',
    after: 'forge_seen',
    lines: [
      ['Vex', 'Teach me the thing you do. With your hands.'],
      ['Tobin', 'Healing? You have to believe in Saint Aldine.'],
      ['Vex', 'What if I believe in you, and you believe in her? Does it work second-hand?'],
      ['Tobin', 'I don\'t think anyone has ever asked. Here. Think of someone you want to be all right.'],
      ['Vex', '...'],
      ['Tobin', 'Vex! Your thumb! It glowed! It did, just then!'],
      ['Vex', 'It did not. That was the fire. ...Did it really?'],
      ['Tobin', 'Who were you thinking of?'],
      ['Vex', 'Nobody. Eat your soup.'],
    ],
  },
  ...TALKS8,
  ...TALKS9,
  ...TALKS10,
];

/** Talks the party can have right now: both heroes present, story far enough along, earlier ranks done. */
export function talksOpen(st: GameState) {
  const ids = new Set(st.party.map((h) => h.id));
  return TALKS.filter((t) => ids.has(t.pair[0]) && ids.has(t.pair[1]) && hasFlag(st, t.after) && bondRank(st, t.pair) === t.rank - 1);
}

/** The campfires of a map; each shows a "!" while there is a talk to have. */
export const campfiresOf = (m: MapDef) => (m.objects ?? []).filter((o) => o.script === 'campfire').map(({ x, y }) => ({ x, y }));

/**
 * What a Dawn Art deals and heals at Bond ranks 1 to 4. At rank 1 the magic ones are worth less than the two turns they
 * take by chapter 9, so they grow the most; Crossfang and the heals start out strong.
 */
const MAGIC = [1, 1.4, 1.7, 2];
const STEADY = [1, 1.25, 1.25, 1.5];
const ART_POWER: Record<string, number[]> = { dawnbreaker: MAGIC, radiance: MAGIC, wildfire: MAGIC, crossfang: STEADY, aegis: STEADY, secondchance: STEADY };

/** What the third talk adds to each Dawn Art besides power. `adds` finishes the details line, `said` the line at the campfire. */
const ART_GIFT: Record<string, { gives: Partial<Skill>; adds: string; said: string }> = {
  dawnbreaker: { gives: { party: { status: 'atkUp' } }, adds: 'raises the party\'s ATK by 40%', said: 'also raises the whole party\'s ATK by 40% for 4 rounds' },
  radiance: { gives: { party: { heal: 0.25 } }, adds: 'heals the party by 25% of max HP', said: 'also heals the whole party by 25% of max HP' },
  crossfang: { gives: { hits: 5 }, adds: 'a fifth blow', said: 'strikes five blows instead of four' },
  secondchance: { gives: { party: { status: 'cure' } }, adds: 'cures poison, sleep and doom', said: 'also cures poison, sleep and doom' },
  wildfire: { gives: { chance: 1 }, adds: 'the poison never fails', said: 'poisons every foe it hits, without fail' },
  aegis: { gives: { status: 'frostUp' }, adds: 'cuts damage by 40%, not 25%', said: 'cuts damage taken by 40% instead of 25%' },
};

const artPower = (art: string, rank: number) => ART_POWER[art][Math.max(0, Math.min(rank, 4) - 1)];
const more = (mul: number) => `${Math.round(mul * 100 - 100)}% stronger`;

/** A Dawn Art as strong as a pair at this Bond rank makes it. */
export function artAt(art: string, rank: number): Skill {
  const sk = SKILLS[art];
  const mul = artPower(art, rank);
  if (mul === 1) return sk;
  const gift = rank >= 3 ? ART_GIFT[art] : undefined;
  const adds = `${more(mul)}${gift ? `, ${gift.adds}` : ''}`;
  return { ...sk, ...gift?.gives, mul, bond: { rank, adds } };
}

/** A skill as this party knows it: a Dawn Art at its pair's Bond rank, anything else as it is. */
export function skillFor(st: GameState, id: string): Skill {
  const p = PAIRS.find((q) => q.art === id);
  return p ? artAt(id, bondRank(st, p.pair)) : SKILLS[id];
}

/** What a talk of this rank just did for the pair's Dawn Art, said at the campfire (nothing for the first, which teaches it). */
export function artGrowth(art: string, rank: number): string[] {
  if (rank < 2) return [];
  const { name } = SKILLS[art];
  const mul = artPower(art, rank);
  const says = mul > artPower(art, rank - 1) ? [`Their Dawn Art ${name} is now ${more(mul)}${rank > 2 ? ' than when they learned it' : ''}!`] : [];
  if (rank === 3) says.push(`${name} now ${ART_GIFT[art].said}!`);
  return says;
}

/** Dawn Arts a hero knows: their pairs at rank 1 or more, with the partner in the party. */
export function heroArts(st: GameState, heroId: string): string[] {
  const ids = new Set(st.party.map((h) => h.id));
  return PAIRS.filter(({ pair }) => pair.includes(heroId) && ids.has(pair[0]) && ids.has(pair[1]) && bondRank(st, pair) >= 1).map((p) => p.art);
}
