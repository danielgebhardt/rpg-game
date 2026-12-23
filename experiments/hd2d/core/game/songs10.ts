/** Chapter 10's music: the last evening, the hollow, the Dreaming, the two halves of the last battle, and the morning. */
import type { Song } from './audio';

export const SONGS10: Record<string, Song> = {
  // the last evening: the title's tune, slower, as people sing it round a fire
  vigil: {
    bpm: 72,
    loop: true,
    parts: {
      lead: 'g4:4 c5:4 e5:6 d5:2 | c5:4 a4:4 g4:8 | a4:4 c5:4 d5:4 e5:4 | d5:12 .:4 | g4:4 c5:4 e5:6 g5:2 | f5:4 e5:4 d5:4 c5:4 | a4:4 c5:4 b4:4 d5:4 | c5:12 .:4',
      harm: 'e4:16 | f4:8 e4:8 | f4:16 | g4:12 .:4 | e4:16 | a4:8 f4:8 | f4:8 g4:8 | e4:12 .:4',
      bass: 'c3:8 g3:8 | f2:8 c3:8 | f2:8 a2:8 | g2:16 | c3:8 g3:8 | a2:8 f2:8 | f2:8 g2:8 | c3:12 .:4',
    },
  },
  // under the well: a slow heartbeat, and a tune that keeps starting to be the lullaby
  hollow: {
    bpm: 60,
    loop: true,
    parts: {
      lead: '.:8 e4:4 f4:4 | g4:8 .:8 | .:8 e4:4 f#4:4 | a4:4 g#4:4 e4:8 | .:8 c5:4 b4:4 | g4:8 e4:8 | f4:4 e4:4 d#4:8 | e4:12 .:4',
      harm: 'b3:16 | c4:16 | b3:16 | c4:16 | e4:16 | c4:16 | a3:8 b3:8 | b3:12 .:4',
      bass: 'e2:4 e2:2 .:10 | c2:4 c2:2 .:10 | e2:4 e2:2 .:10 | a2:4 a2:2 .:10 | a2:4 a2:2 .:10 | c2:4 c2:2 .:10 | f2:4 f2:2 .:2 b2:4 b2:2 .:2 | e2:4 e2:2 .:10',
      drum: 'k:2 .:2 k:2 .:10 | k:2 .:2 k:2 .:10',
    },
  },
  // Old Brindle: the village's own tune, very slow, with the sun gone out of it
  oldbrindle: {
    bpm: 62,
    loop: true,
    parts: {
      lead: 'c5:4 ab4:2 c5:2 f5:4 e5:2 f5:2 | db5:4 bb4:2 db5:2 f5:8 | e5:4 c5:2 e5:2 g5:4 f5:2 e5:2 | f5:8 c5:4 .:4 | db5:4 f5:2 ab5:2 g5:4 f5:4 | db5:4 c5:2 bb4:2 c5:8 | e5:2 f5:2 g5:4 e5:4 c5:4 | f5:12 .:4',
      harm: 'ab4:16 | f4:16 | g4:16 | ab4:12 .:4 | f4:16 | f4:16 | g4:8 e4:8 | ab4:12 .:4',
      bass: 'f2:8 .:8 | bb2:8 .:8 | c3:8 .:8 | f2:8 .:8 | db3:8 .:8 | bb2:8 .:8 | c3:8 .:8 | f2:8 .:8',
    },
  },
  // the Dreaming: too sweet, and the last bar of every line leans the wrong way
  dreaming: {
    bpm: 84,
    loop: true,
    parts: {
      lead: 'e5:2 g5:2 b5:4 a5:4 g5:4 | f#5:4 d5:4 b4:8 | c5:2 e5:2 g5:4 f#5:4 e5:4 | d#5:12 .:4 | e5:2 g5:2 b5:4 a5:4 g5:4 | a5:4 f#5:4 d5:8 | c5:4 e5:4 bb4:4 d5:4 | e5:12 .:4',
      harm: 'g4:4 b4:4 g4:4 b4:4 | f#4:4 b4:4 f#4:4 b4:4 | e4:4 g4:4 e4:4 g4:4 | f#4:4 a4:4 f#4:8 | g4:4 b4:4 g4:4 b4:4 | f#4:4 a4:4 f#4:4 a4:4 | e4:4 g4:4 f4:4 bb4:4 | g4:12 .:4',
      bass: 'e3:16 | b2:16 | c3:16 | b2:16 | e3:16 | d3:16 | c3:8 bb2:8 | e3:12 .:4',
      drum: 'h:4 .:4 h:4 .:4 | h:4 .:4 h:4 .:4',
    },
  },
  // the Umbral Wyrm, awake
  wyrm: {
    bpm: 152,
    loop: true,
    parts: {
      lead: 'e5:4 f5:2 e5:2 b4:4 e5:4 | g5:4 f5:2 e5:2 d#5:8 | c5:4 e5:2 c5:2 a4:4 c5:4 | b4:4 d#5:4 f#5:8 | e5:4 f5:2 e5:2 b5:4 a5:4 | g5:4 e5:4 c6:8 | bb5:4 a5:4 g5:4 f5:4 | d#5:4 f#5:4 b5:8',
      harm: 'e4:2 b4:2 e4:2 b4:2 e4:2 b4:2 e4:2 b4:2 | e4:2 b4:2 e4:2 b4:2 d#4:2 b4:2 d#4:2 b4:2 | c4:2 a4:2 c4:2 a4:2 c4:2 a4:2 c4:2 a4:2 | b3:2 f#4:2 b3:2 f#4:2 b3:2 a4:2 b3:2 a4:2 | e4:2 b4:2 e4:2 b4:2 e4:2 b4:2 e4:2 b4:2 | e4:2 c5:2 e4:2 c5:2 e4:2 c5:2 e4:2 c5:2 | d4:2 bb4:2 d4:2 bb4:2 c4:2 a4:2 c4:2 a4:2 | b3:2 a4:2 b3:2 a4:2 b3:2 a4:2 b3:2 a4:2',
      bass: 'e2:2 e2:2 e3:2 e2:2 e2:2 e2:2 f2:2 e2:2 | e2:2 e2:2 e3:2 e2:2 b2:2 b2:2 a2:2 g2:2 | a2:2 a2:2 a3:2 a2:2 a2:2 a2:2 c3:2 a2:2 | b2:2 b2:2 b3:2 b2:2 b2:2 a2:2 g2:2 f#2:2 | e2:2 e2:2 e3:2 e2:2 e2:2 e2:2 f2:2 e2:2 | c3:2 c3:2 c4:2 c3:2 c3:2 c3:2 b2:2 a2:2 | bb2:2 bb2:2 bb3:2 bb2:2 f2:2 f2:2 f3:2 f2:2 | b2:2 b2:2 b3:2 b2:2 b2:2 b2:2 f#2:2 d#2:2',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 h:2 s:2 h:2 k:2 k:2 s:2 s:2',
    },
  },
  // the Lights of Aldmere: the title tune again, with everybody in it
  townlights: {
    bpm: 140,
    loop: true,
    parts: {
      lead: 'g4:4 c5:4 e5:4 g5:4 | f5:6 e5:2 d5:8 | e5:4 d5:4 c5:4 a4:4 | g4:8 b4:4 d5:4 | a4:4 c5:4 f5:4 a5:4 | g5:6 f5:2 e5:4 g5:4 | a5:4 g5:4 f5:4 d5:4 | e5:8 g5:8 | c6:6 b5:2 a5:4 g5:4 | a5:6 g5:2 e5:8 | f5:4 a5:4 g5:4 e5:4 | d5:8 g5:8 | c6:6 b5:2 a5:4 g5:4 | a5:4 b5:4 c6:8 | f5:4 e5:4 d5:4 b4:4 | c5:12 .:4',
      harm: 'e4:4 g4:4 e4:4 g4:4 | a4:4 f4:4 b4:4 g4:4 | a4:4 e4:4 f4:4 c4:4 | d4:4 g4:4 d4:4 g4:4 | f4:4 a4:4 f4:4 c5:4 | e4:4 c5:4 g4:4 c5:4 | f4:4 c5:4 a4:4 f4:4 | g4:4 c5:4 b4:4 d5:4 | e5:8 c5:8 | c5:8 c5:8 | a4:8 c5:8 | b4:8 b4:8 | e5:8 c5:8 | c5:4 d5:4 e5:8 | a4:8 g4:8 | e4:12 .:4',
      bass: 'c3:2 c3:2 g3:2 c3:2 c3:2 c3:2 g3:2 c3:2 | f2:2 f2:2 c3:2 f2:2 g2:2 g2:2 d3:2 g2:2 | a2:2 a2:2 e3:2 a2:2 f2:2 f2:2 c3:2 f2:2 | g2:2 g2:2 d3:2 g2:2 g2:2 a2:2 b2:2 g2:2 | f2:2 f2:2 c3:2 f2:2 f2:2 f2:2 c3:2 f2:2 | c3:2 c3:2 g3:2 c3:2 e3:2 e3:2 b3:2 e3:2 | f2:2 f2:2 c3:2 f2:2 d3:2 d3:2 a3:2 d3:2 | c3:2 c3:2 g3:2 c3:2 g2:2 g2:2 b2:2 d3:2 | a2:2 a2:2 e3:2 a2:2 f2:2 f2:2 c3:2 f2:2 | f2:2 f2:2 c3:2 f2:2 a2:2 a2:2 e3:2 a2:2 | f2:2 f2:2 c3:2 f2:2 c3:2 c3:2 g3:2 c3:2 | g2:2 g2:2 d3:2 g2:2 g2:2 a2:2 b2:2 g2:2 | a2:2 a2:2 e3:2 a2:2 f2:2 f2:2 c3:2 f2:2 | f2:2 f2:2 g2:2 g2:2 a2:2 a2:2 a2:2 a2:2 | d3:2 d3:2 d3:2 d3:2 g2:2 g2:2 g2:2 g2:2 | c3:12 .:4',
      drum: 'k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2 | k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2',
    },
  },
  // the morning, and the credits
  daybreak: {
    bpm: 92,
    loop: true,
    parts: {
      lead: 'c5:4 e5:4 g5:8 | a5:4 g5:4 e5:8 | f5:4 e5:4 d5:4 c5:4 | d5:12 .:4 | c5:4 e5:4 g5:8 | c6:6 b5:2 a5:8 | g5:4 f5:4 e5:4 d5:4 | c5:12 .:4 | a5:6 g5:2 f5:4 a5:4 | g5:6 f5:2 e5:8 | f5:4 a5:4 c6:4 a5:4 | g5:12 .:4 | a5:6 g5:2 f5:4 a5:4 | g5:4 e5:4 c5:8 | d5:4 f5:4 e5:4 d5:4 | c5:12 .:4',
      harm: 'c4:2 g4:2 e4:2 g4:2 c4:2 g4:2 e4:2 g4:2 | f4:2 c5:2 a4:2 c5:2 c4:2 g4:2 e4:2 g4:2 | f4:2 a4:2 c5:2 a4:2 f4:2 a4:2 c5:2 a4:2 | g4:2 b4:2 d5:2 b4:2 g4:8 | c4:2 g4:2 e4:2 g4:2 c4:2 g4:2 e4:2 g4:2 | a4:2 c5:2 e5:2 c5:2 f4:2 a4:2 c5:2 a4:2 | c4:2 g4:2 e4:2 g4:2 g4:2 b4:2 g4:2 b4:2 | c4:2 e4:2 g4:2 e4:2 c4:8 | f4:2 a4:2 c5:2 a4:2 f4:2 a4:2 c5:2 a4:2 | e4:2 g4:2 c5:2 g4:2 e4:2 g4:2 c5:2 g4:2 | f4:2 a4:2 c5:2 a4:2 f4:2 a4:2 c5:2 a4:2 | g4:2 b4:2 d5:2 b4:2 g4:8 | f4:2 a4:2 c5:2 a4:2 f4:2 a4:2 c5:2 a4:2 | e4:2 g4:2 c5:2 g4:2 a4:2 c5:2 a4:2 e4:2 | f4:2 a4:2 f4:2 a4:2 g4:2 b4:2 g4:2 b4:2 | c4:2 e4:2 g4:2 e4:2 c4:8',
      bass: 'c3:16 | f2:8 c3:8 | f2:16 | g2:16 | c3:16 | a2:8 f2:8 | c3:8 g2:8 | c3:16 | f2:16 | c3:16 | f2:16 | g2:16 | f2:16 | c3:8 a2:8 | d3:8 g2:8 | c3:16',
      drum: '.:4 h:4 .:4 h:4 | .:4 h:4 .:4 h:4',
    },
  },
};
