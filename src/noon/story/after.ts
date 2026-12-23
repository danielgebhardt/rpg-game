/** What people say once the days go round again. SPOILERS. */
import { has, set } from '../rules/state';
import type { Script } from './ctx';

/** People with nothing else to talk about: from then on, this is what they say. */
const NOW: Record<string, [text: string, who: string]> = {
  mags: ['I put the lamp out at bedtime. I blew on it and it went dark, and I stood there, and I thought, well, isn\'t that NICE.', 'Mags'],
  boy: ['I waited up for the dark! And then I missed it. I was asleep.', 'Boy'],
  dockhand: ['Tide at six, tide at six-forty, tide at seven-twenty. It\'s all over the place. It\'s beautiful.', 'Dockhand'],
  farmer: ['They\'re growing. I went to bed and I got up, and they\'d GROWN. Do you know how long I\'ve been looking at those beans?', 'Farmer'],
  watch: ['All\'s well. I said it at nine and I said it at ten, and it was a different thing each time.', 'Watchman'],
  gardener: ['Shade in the morning, sun after lunch. I\'ve had to move every single pot. I\'ve never been so happy.', 'Gardener'],
  lamplighter: ['I light them, and then somebody has to put them out. That\'s TWO jobs. I\'ve asked Benna for a hat.', 'Lamplighter'],
  lineKid: ['There\'s no line. I keep on jumping over it anyway. In case it\'s shy.', 'Girl'],
  crier: ['EIGHT O\'CLOCK! ...And ALL\'S... It\'s eight o\'clock! It wasn\'t eight o\'clock an hour ago!', 'Crier'],
  fruitSeller: ['Peaches are over. OVER! There\'s going to be a thing called autumn, and I\'ve got nothing in for it!', 'Fruit Seller'],
  hatSeller: ['Nobody\'s buying a brim. It\'s all nightcaps. I sold forty nightcaps before lunch.', 'Hat Seller'],
  noble: ['One dines at eight now. By CANDLES. One\'s neighbors look so much better.', 'Noble'],
  sweeper: ['There was a leaf. On the ground, by itself. It had gone yellow. I left it where it was, for people to see.', 'Sweeper'],
  gateGuard: ['We shut it at night and we open it in the morning. It turns out that\'s what a gate is.', 'Guard'],
  harbourFolk: ['I overslept! Me! I was LATE for something!', 'Dockwoman'],
  kilnman: ['You can see the kiln glow, now, from right across the Flats. It looks like somebody\'s in.', 'Kiln Hand'],
  blower: ['It rang, and it didn\'t break. They heard it in Solenne. They rang one BACK.', 'Glassblower'],
  reader: ['I finished the book. The light went, and I put it down, and I had to wait until tomorrow to find out. I\'ve never enjoyed a book so much.', 'Visitor'],
  bedMan: ['Lights out at nine, Wenna says. I said, you and whose sun? And out he went. I laughed until I had to have the drops.', 'Old Man'],
  cook5: ['Porridge. It\'s a MORNING thing. I\'d forgotten that there were morning things!', 'Cook'],
  laundry: ['Dry by four, and in by dusk, and it smells of outside. I put my whole face in it.', 'Laundress'],
  lampboy: ['There\'s nine hundred lamps in that house, and I\'ve lit them all, and I went and stood on the lawn. You should go and stand on the lawn.', 'Lamp Boy'],
  corrie: ['I put a lamp on it, and I flew it at night! And something up there waved!', 'Corrie'],
  posy: ['He winked at me again. He does it on purpose now.', 'Posy'],
};
/** People who may still want something: they say this once, and then go on as before. */
const ONCE: Record<string, [text: string, who: string]> = {
  nell: ['The fish are up at dawn. I\'d forgotten that I have to be, too. ...I didn\'t say I minded.', 'Nell'],
  oda: ['It came in, and we all sat on the steps, and it went out again. There were boats on it by the morning. BOATS. Where had they been keeping boats?', 'Oda'],
  ilse: ['I\'ve done nine since. This one\'s the bit just BEFORE it gets light. It hasn\'t got a name. Rowan says that it\'s gray. Forty years, and he says it\'s gray.', 'Ilse'],
  wenna: ['All of them slept through. All at the same time. I went and sat out here by myself, and had a biscuit.', 'Wenna'],
  odalys: ['We have had to find something else to vote about. It has been suggested that we knock the wall down.', 'Odalys'],
  benna: ['She means the wall between our two desks.', 'Benna'],
  ebba: ['He comes up on the last verse, now. Every time. He waits round the corner for it. We\'ve been putting in extra verses, to see.', 'Ebba'],
  tansy: ['Did you SEE him? I\'d got the hat right!', 'Tansy'],
  thimble: ['She comes down to the kitchen for her tea. She washes up the cup. I have to go out of the room.', 'Thimble'],
  fettle: ['The wind drops, at sunset. I never knew that. It just has a bit of a sit down.', 'Fettle'],
  hobbBack: ['Every morning. EVERY morning. Right under my window. I wouldn\'t change it for anything.', 'Lubbock'],
};

/** Puts the new words in front of the old scripts. */
export function afterwards(all: Record<string, Script>): Record<string, Script> {
  const out = { ...all };
  for (const [id, line] of Object.entries({ ...NOW, ...ONCE })) {
    const before = all[id];
    if (!before) throw new Error(`nobody says ${id}`);
    out[id] = async (c) => {
      if (!has(c.st, 'ch10_done') || (id in ONCE && has(c.st, `now:${id}`))) return before(c);
      set(c.st, `now:${id}`);
      await c.say(line[0], line[1]);
    };
  }
  return out;
}
