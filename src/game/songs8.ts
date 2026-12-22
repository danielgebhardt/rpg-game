/** Chapter 8's music: the Vesper Vale and Candlemere, Vesperholt, the nursery's lullaby, and the crypts. */
import type { Song } from './audio';

export const SONGS8: Record<string, Song> = {
  // the vale: a slow autumn dance that never quite resolves
  vesper: {
    bpm: 88,
    loop: true,
    parts: {
      lead: 'd5:6 e5:2 f5:4 a5:4 | g5:4 f5:4 e5:8 | c5:6 d5:2 e5:4 g5:4 | f5:4 e5:4 d5:8 | bb4:4 d5:4 f5:4 e5:4 | d5:4 c5:4 a4:8 | g4:4 bb4:4 a4:4 c#5:4 | d5:12 .:4',
      harm: 'a4:16 | c5:16 | g4:16 | a4:16 | f4:16 | f4:16 | d4:8 e4:8 | f4:12 .:4',
      bass: 'd2:4 a2:4 d3:4 a2:4 | c3:4 g3:4 c3:4 g2:4 | a2:4 e3:4 a3:4 e3:4 | d2:4 a2:4 d3:8 | bb2:4 f3:4 bb2:4 f3:4 | f2:4 c3:4 f3:4 c3:4 | g2:4 d3:4 a2:4 e3:4 | d2:12 .:4',
      drum: 'k:8 h:4 h:4 | .:8 h:4 h:4',
    },
  },
  // the manor: a music box waltz with the third beat missing
  manor: {
    bpm: 96,
    loop: true,
    parts: {
      lead: 'e5:2 .:2 b4:2 .:2 g5:2 .:2 f#5:4 | e5:2 .:2 c5:2 .:2 a4:8 | d#5:2 .:2 f#5:2 .:2 a5:2 .:2 g5:4 | f#5:4 d#5:4 b4:8 | c5:2 .:2 e5:2 .:2 a5:2 .:2 g5:4 | f#5:2 .:2 e5:2 .:2 d5:8 | c5:4 a4:4 f#4:4 b4:4 | e5:10 .:6',
      harm: '.:4 g4:4 .:4 g4:4 | .:4 e4:4 .:4 e4:4 | .:4 f#4:4 .:4 f#4:4 | .:4 f#4:4 .:4 a4:4 | .:4 e4:4 .:4 e4:4 | .:4 f#4:4 .:4 f#4:4 | .:4 e4:4 .:4 d#4:4 | g4:10 .:6',
      bass: 'e2:8 b2:8 | a2:8 e2:8 | b2:8 f#2:8 | b2:8 d#3:8 | a2:8 c3:8 | d3:8 a2:8 | a2:8 b2:8 | e2:10 .:6',
      drum: 'h:4 .:4 h:4 .:4 | h:4 .:4 h:4 k:4',
    },
  },
  // the nursery and the white tree: the rhyme, sung very low
  nursery: {
    bpm: 72,
    loop: true,
    parts: {
      lead: 'g4:4 a4:4 b4:4 d5:4 | e5:6 d5:2 b4:8 | c5:4 b4:4 a4:4 g4:4 | a4:12 .:4 | g4:4 a4:4 b4:4 d5:4 | g5:6 e5:2 d5:8 | c5:4 b4:4 a4:4 f#4:4 | g4:12 .:4',
      harm: 'd4:16 | e4:16 | e4:16 | f#4:12 .:4 | d4:16 | b4:16 | e4:8 d4:8 | b3:12 .:4',
      bass: 'g2:8 d3:8 | c3:8 g3:8 | a2:8 e3:8 | d3:12 .:4 | g2:8 d3:8 | e3:8 g3:8 | a2:8 d3:8 | g2:12 .:4',
    },
  },
  // under the hill: a tolling fifth, and something breathing on the off beat
  crypt: {
    bpm: 66,
    loop: true,
    parts: {
      lead: 'c5:8 g4:8 | .:4 ab4:4 g4:8 | eb5:8 d5:8 | .:4 c5:4 b4:8 | c5:8 eb5:8 | f5:4 eb5:4 d5:8 | ab4:4 g4:4 f4:4 b4:4 | c5:12 .:4',
      harm: 'eb4:16 | c4:16 | g4:16 | d4:16 | g4:16 | ab4:16 | c4:8 d4:8 | eb4:12 .:4',
      bass: 'c2:16 | ab2:16 | c2:16 | g2:16 | c2:16 | f2:16 | ab2:8 g2:8 | c2:12 .:4',
      drum: 'k:16 | .:8 k:2 k:2 .:4',
    },
  },
};
