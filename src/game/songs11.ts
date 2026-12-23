/** Later additions: Hearthwick's own tune, the Rimeglass Vault, and two more themes for fights with bosses (see battlesong.ts). */
import type { Song } from './audio';

/** Half a bar of galloping bass on each note. */
const gallop = (...notes: string[]) => notes.map((n) => `${n}:2 ${n}:1 ${n}:1 ${n}:2 ${n}:1 ${n}:1`).join(' ');

export const SONGS11: Record<string, Song> = {
  // Hearthwick: a dance for a long winter, played by the fire with the door shut
  hearthwick: {
    bpm: 110,
    loop: true,
    parts: {
      lead: 'd5:2 f#5:2 a5:4 g5:2 f#5:2 e5:4 | f#5:2 d5:2 e5:2 c#5:2 d5:8 | b4:2 d5:2 g5:4 f#5:2 e5:2 d5:4 | e5:4 c#5:4 a4:8 | d5:2 f#5:2 a5:4 b5:2 a5:2 f#5:4 | g5:2 f#5:2 e5:2 d5:2 b4:8 | g4:2 b4:2 d5:4 c#5:2 d5:2 e5:4 | d5:12 .:4',
      harm: 'f#4:8 e4:8 | d4:8 f#4:8 | g4:8 b4:8 | a4:8 e4:8 | f#4:8 d4:8 | b4:8 g4:8 | d4:8 g4:8 | f#4:12 .:4',
      bass: 'd3:4 a2:4 d3:4 a2:4 | b2:4 f#2:4 d3:4 a2:4 | g2:4 d3:4 g2:4 b2:4 | a2:4 e3:4 a2:4 e2:4 | d3:4 a2:4 f#2:4 a2:4 | g2:4 d3:4 e2:4 b2:4 | g2:4 b2:4 a2:4 e3:4 | d3:4 a2:4 d3:8',
      drum: 'k:4 h:2 h:2 s:4 h:4 | k:2 k:2 h:4 s:4 h:2 h:2',
    },
  },
  // the Rimeglass Vault and the frozen chapel: drops falling off ice, a long way apart
  rimeglass: {
    bpm: 68,
    loop: true,
    parts: {
      lead: 'e5:2 b5:2 g5:2 b5:2 e6:4 .:4 | d6:4 b5:4 a5:8 | c5:2 g5:2 e5:2 g5:2 c6:4 .:4 | b5:4 a5:4 f#5:8 | e5:2 b5:2 g5:2 b5:2 e6:4 d6:4 | c6:4 b5:4 g5:8 | a5:4 g5:4 f#5:4 d#5:4 | e5:12 .:4',
      harm: 'g4:16 | f#4:16 | e4:16 | d#4:16 | g4:16 | e4:16 | c4:8 b3:8 | g4:12 .:4',
      bass: 'e2:16 | b2:16 | c3:16 | b2:16 | e2:16 | a2:16 | f#2:8 b2:8 | e2:12 .:4',
    },
  },
  // the bosses of the story from the Long Night on
  nightboss: {
    bpm: 156,
    loop: true,
    parts: {
      lead: 'd5:3 d5:1 f5:2 a5:2 bb5:4 a5:4 | g5:3 f5:1 e5:2 f5:2 d5:8 | d5:3 d5:1 f5:2 a5:2 c6:4 bb5:4 | a5:12 g#5:4 | bb5:3 a5:1 g5:2 f5:2 g5:4 bb5:4 | a5:3 g5:1 f5:2 e5:2 f5:4 a5:4 | eb5:4 g5:4 bb5:4 d6:4 | c#6:8 a5:8',
      harm: 'a4:2 f4:2 d4:2 f4:2 bb4:2 f4:2 d4:2 f4:2 | bb4:2 g4:2 d4:2 g4:2 a4:2 f4:2 d4:2 f4:2 | a4:2 f4:2 d4:2 f4:2 g4:2 e4:2 c4:2 e4:2 | a4:2 e4:2 c#4:2 e4:2 a4:2 e4:2 b3:2 e4:2 | d4:4 g4:4 bb4:4 g4:4 | c4:4 f4:4 a4:4 f4:4 | bb3:4 eb4:4 g4:4 eb4:4 | e4:4 a4:4 c#5:4 e4:4',
      bass: [['d2', 'bb1'], ['g2', 'd2'], ['d2', 'c2'], ['a1', 'a1'], ['g1', 'g2'], ['f1', 'f2'], ['eb2', 'eb2'], ['a1', 'a2']].map((b) => gallop(...b)).join(' | '),
      drum: 'k:2 h:1 h:1 s:2 k:2 k:2 h:1 h:1 s:2 h:2 | k:2 h:1 h:1 s:2 k:2 k:2 s:2 s:1 s:1 s:2',
    },
  },
  // bounties, and whatever the party went looking for by itself: horns, and something running
  hunt: {
    bpm: 164,
    loop: true,
    parts: {
      lead: 'e5:4 b5:6 a5:2 g5:4 | f#5:2 g5:2 a5:4 e5:8 | e5:4 b5:6 d6:2 c6:4 | b5:16 | c6:4 b5:2 a5:2 g5:4 e5:4 | d5:2 e5:2 f#5:4 a5:4 g5:4 | c5:4 e5:4 a5:4 c6:4 | b5:8 d#5:8',
      harm: 'e4:2 .:2 g4:2 .:2 b4:2 .:2 g4:2 .:2 | d4:2 .:2 f#4:2 .:2 g4:2 .:2 e4:2 .:2 | e4:2 .:2 g4:2 .:2 a4:2 .:2 e4:2 .:2 | f#4:2 .:2 b4:2 .:2 d#5:2 .:2 b4:2 .:2 | e4:8 g4:8 | f#4:8 a4:8 | e4:8 a4:8 | f#4:4 a4:4 b4:4 f#4:4',
      bass: 'e2:4 e2:2 e2:2 b2:4 b2:2 b2:2 | d2:4 d2:2 d2:2 e2:4 e2:2 e2:2 | e2:4 e2:2 e2:2 a2:4 a2:2 a2:2 | b2:4 b2:2 b2:2 b1:4 b1:2 b1:2 | c2:4 c2:2 c2:2 c3:4 c3:2 c3:2 | d2:4 d2:2 d2:2 d3:4 d3:2 d3:2 | a1:4 a1:2 a1:2 a2:4 a2:2 a2:2 | b1:4 b1:2 b1:2 b2:4 b2:2 b2:2',
      drum: 'k:4 s:2 k:2 k:2 k:2 s:4 | k:4 s:2 k:2 k:2 s:2 s:2 s:2',
    },
  },
};
