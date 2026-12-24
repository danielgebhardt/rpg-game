/**
 * Who minds the house while its owner is away: from chapter 9 many of the people the party knows are at the camp below
 * Duskhold, and from chapter 10 in Brindle, so their own copies are hidden at home and one of these stands there.
 * scripts: `stand:<id>` in src/game/later.ts.
 */
import type { Dir } from './maps';

export interface StandIn {
  id: string;
  name: string;
  map: string;
  x: number;
  y: number;
  look: string;
  dir: Dir;
  /** when they are there (as in `hasFlag`): the same moment the owner leaves */
  showIf: string;
  night: string;
  /** what they say once everyone has gone on to Brindle, if `night` no longer fits (chapter 10) */
  eve?: string;
  dawn: string;
  /** what they keep going: the chapel's healing, or a shop */
  heals?: boolean;
  shop?: string;
}

export const STAND_INS: StandIn[] = [
  { id: 'novice', name: 'Chapel novice', map: 'wyn_chapel', x: 5, y: 3, look: 'priest', dir: 'down', showIf: 'ch10_start', heals: true, night: 'Sister Odile has gone to Brindle with a bag of knitting. She said to keep the doors open, so I have. Sit down, you look done in.', dawn: 'She wrote that the singing is dreadful and she isn\'t coming back till it stops. I\'ve opened all the windows. Sit in the sun a minute.' },
  { id: 'harbourmate', name: 'Bram\'s first mate', map: 'harbour_house', x: 4, y: 3, look: 'sailor', dir: 'down', showIf: 'ch10_start', night: 'Bram\'s gone inland. INLAND. I\'ve never known him go further than he could smell salt. He left me the lamps to trim, and a list.', dawn: 'Eleven ships out on the morning tide, and I waved to every one. It isn\'t on his list. I\'ve added it.' },
  { id: 'niece', name: 'Marra\'s niece', map: 'cinder_hall', x: 5, y: 3, look: 'woman', dir: 'down', showIf: 'ch9_start', night: 'Aunt Marra took the wagons north herself. She told the goats to behave and she told me to mind the goats.', dawn: 'The whole hall smells of bread. We opened the shutters, and there\'s a painting on that wall. Nobody knew. It\'s of a sunrise.' },
  { id: 'clerk', name: 'The Reeve\'s clerk', map: 'greyfen_hall', x: 5, y: 3, look: 'man', dir: 'down', showIf: 'ch9_start', night: 'The Reeve is with the camp. He took a cooking pot, a map and the good chair. I\'m to write down anything that happens. So far, you.', eve: 'The Reeve has gone on from the camp to Brindle, and the good chair with him. I wrote that down. Then I wrote down that I was worried, and crossed it out.', dawn: 'I am writing it down. "Sun came up." It doesn\'t look like enough, somehow. I\'ve underlined it.' },
  { id: 'lampsister', name: 'Young lamplighter', map: 'lantern_hall', x: 5, y: 3, look: 'lamplighter', dir: 'down', showIf: 'ch9_start', night: 'The Warden went south with every lamp we could spare. I\'m keeping the first flame till she\'s back. I haven\'t blinked much.', eve: 'The Warden is in Brindle, down by some well. When her light turns, I\'m to open this shutter as wide as it goes. I\'ve been practising.', dawn: 'The first flame\'s still lit. You can hardly see it, with the sun coming in. I sat with it anyway, so it wouldn\'t feel left out.' },
  { id: 'thanebrother', name: 'The Thane\'s brother', map: 'hw_hall', x: 5, y: 3, look: 'man', dir: 'down', showIf: 'ch10_start', night: 'My sister rode out in a snowstorm to stand in a field with strangers. She\'d want me to say she wasn\'t worried. She was.', dawn: 'It\'s melting through the roof. I\'ve put out nine buckets, and I have never been so happy to be rained on.' },
  { id: 'pellboy', name: 'Pell\'s apprentice', map: 'tw_hall', x: 5, y: 3, look: 'boy', dir: 'down', showIf: 'ch10_start', night: 'The Archivist took one blank book and left me all the full ones. I\'m on the second shelf. It\'s mostly about eels.', dawn: 'They\'re fishing whole shelves out of the Archive, and the pages are DRYING. I\'m going to need a bigger house.' },
  { id: 'forgegirl', name: 'Ansa\'s apprentice', map: 'cu_forge', x: 5, y: 3, look: 'girl', dir: 'down', showIf: 'ch9_start', night: 'She took half the fire away in a bucket and told me to look after the other half. It keeps asking for her. It spits at me.', dawn: 'The fire went up like a cat hearing its name when the sun came in. We\'ve been friends since. I made a spoon!' },
  { id: 'rosegirl', name: 'Hesper\'s neighbour', map: 'cm_house', x: 5, y: 3, look: 'woman', dir: 'down', showIf: 'ch10_start+glass_reward', night: 'Hesper\'s gone to see her baby. That\'s what she said. I\'m to talk to the rose while I water it. I didn\'t know what to say, so I told it about my knees.', dawn: 'It\'s got six buds on it. SIX. I don\'t think it was my knees that did it, but I shan\'t stop.' },
  { id: 'campclerk', name: 'Camp captain', map: 'll_command', x: 5, y: 3, look: 'guard', dir: 'down', showIf: 'ch10_start', night: 'They\'ve all gone on to Brindle with you. We\'re holding the road behind them. Nothing comes down it while we\'re here.', dawn: 'Orders are to pack up. I\'ve packed the orders. The rest can wait until we\'ve had another look at that sky.' },
  { id: 'forgelad', name: 'Ansa\'s striker', map: 'll_forge', x: 2, y: 3, look: 'boy', dir: 'down', showIf: 'ch10_start', shop: 'lastDawn', night: 'Ansa\'s gone with the others, but she left her best work and the prices. She said if I give a discount she\'ll hear about it.', dawn: 'It\'s still the best she ever made, and it still costs what it costs. I did ask. She sent a gull back that just said NO.' },
  // Hilde goes home to Garrick once the story is told
  { id: 'hildelad', name: 'Hilde\'s apprentice', map: 'lantern_smith', x: 2, y: 3, look: 'boy', dir: 'down', showIf: 'game_clear', shop: 'lanternSmith', night: 'Hilde\'s out. I\'m minding the forge.', dawn: 'Hilde\'s gone home with the hammer, and she left me the forge! And a spoon to hit things with, till I can afford a hammer.' },
];
